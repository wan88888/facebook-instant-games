// Facebook Instant Games export validator and deterministic ZIP packager for OhMyGame v3.
// Pure Node built-ins only (no Python dependency): validates prepared export directories
// against Meta Instant Games bundle rules and writes a deterministic DEFLATE ZIP archive.

import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

const DEFAULT_OUTPUT = ".ohmygame/build/facebook-instant-game.zip";
const VALID_NAV = new Set(["NAV_BAR", "NAV_FLOATING"]);
const SKIP_NAMES = new Set([".DS_Store", "__MACOSX"]);
const PRIVATE_NAMES = new Set(["node_modules", "package.json", "package-lock.json", "credentials.json", "ohmygame.json", "secrets.json", "project.private.config.json"]);
const PRIVATE_EXTS = new Set([".key", ".pem", ".p12", ".keystore", ".env"]);
const UPLOAD_HINT = "Upload at developers.facebook.com/apps › Instant Games › Web Hosting › Upload Version, then Stage for testing and Play.";

const formatBytes = (n) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1024 / 1024).toFixed(2)} MB`);
const formatList = (lines, most = 30) => [...lines.slice(0, most), ...(lines.length > most ? [`…and ${lines.length - most} more`] : [])].map((l) => `- ${l}`).join("\n");
const lexSort = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Resolve a clean project-relative path inside `realProject`, rejecting traversal and symlinks. */
async function resolveProjectPath(realProject, raw, { allowMissing, label }) {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed || /[\x00-\x1f]/.test(trimmed)) throw new Error(`${label} must be a project-relative path inside the project.`);
  if (/^[a-zA-Z]:|^[/\\]/.test(trimmed)) throw new Error(`${label} must be project-relative, not an absolute path: ${raw}`);
  const parts = [];
  for (const part of trimmed.replaceAll("\\", "/").replace(/\/+$/, "").split("/")) {
    if (part === "." && !parts.length) continue;
    if (!part || part === "." || part === ".." || part.includes(":")) throw new Error(`Use a clean project-relative path for ${label.toLowerCase()}: ${raw}`);
    parts.push(part);
  }
  if (!parts.length) throw new Error(`Use a dedicated subfolder or file inside the project for ${label.toLowerCase()}, not the project root.`);

  const rel = parts.join("/");
  let cur = realProject;
  for (const part of parts) {
    cur = path.join(cur, part);
    const info = await lstat(cur).catch((err) => (err?.code === "ENOENT" ? null : Promise.reject(err)));
    if (!info) {
      if (!allowMissing) throw new Error(`${label} not found in project: ${rel}`);
      break;
    }
    if (info.isSymbolicLink()) throw new Error(`Symlink in path: ${rel}`);
  }
  const abs = path.join(realProject, ...parts);
  if (!abs.startsWith(realProject + path.sep)) throw new Error(`Expected a path inside the project: ${raw}`);
  if (!allowMissing && (await realpath(abs).catch(() => null)) !== abs) throw new Error(`Symlink or alias in path: ${rel}`);
  return { rel, abs };
}

/** Recursively validate a prepared Facebook Instant Games export folder. */
async function inspectExport(projectRoot, folderInput) {
  const realProject = await realpath(projectRoot);
  const folder = await resolveProjectPath(realProject, folderInput, { allowMissing: false, label: "Export folder" });
  if (!(await lstat(folder.abs)).isDirectory()) throw new Error(`Export path is not a directory: ${folder.rel}`);

  const fileMap = new Map();
  const errors = [];
  const warnings = [];

  async function walk(dir) {
    const names = (await readdir(dir)).sort(lexSort);
    for (const name of names) {
      if (SKIP_NAMES.has(name)) continue;
      const abs = path.join(dir, name);
      const key = path.relative(folder.abs, abs).split(path.sep).join("/");
      const info = await lstat(abs).catch(() => null);
      if (!info) { errors.push(`Cannot inspect export path: ${key}`); continue; }
      if (info.isSymbolicLink() || name.includes("\\") || name.includes(":") || (await realpath(abs).catch(() => null)) !== abs) {
        errors.push(`Unsafe export path: ${key}`); continue;
      }
      const ext = path.extname(name).toLowerCase();
      if (name.startsWith(".") || PRIVATE_NAMES.has(name.toLowerCase()) || PRIVATE_EXTS.has(ext)) {
        errors.push(`Separate development or private files from the export: ${key}`); continue;
      }
      if (info.isDirectory()) await walk(abs);
      else if (!info.isFile() || (dir === folder.abs && ext === ".zip")) errors.push(`Use a clean game export without nested builds: ${key}`);
      else fileMap.set(key, { abs, size: info.size });
    }
  }
  await walk(folder.abs);

  for (const required of ["index.html", "fbapp-config.json"])
    if (!fileMap.get(required)?.size) errors.push(`Missing or empty file at export root: ${required}`);

  let navigationMenuVersion;
  let orientation;
  const configFile = fileMap.get("fbapp-config.json");
  if (configFile?.size) {
    try {
      const config = JSON.parse((await readFile(configFile.abs, "utf8")).replace(/^\uFEFF/, ""));
      const game = config && typeof config === "object" && !Array.isArray(config) ? config.instant_games : null;
      if (!game || typeof game !== "object" || Array.isArray(game) || !VALID_NAV.has(game.navigation_menu_version))
        errors.push('Check instant_games.navigation_menu_version in fbapp-config.json (must be "NAV_BAR" or "NAV_FLOATING").');
      else {
        navigationMenuVersion = game.navigation_menu_version;
        if (typeof game.orientation === "string" && game.orientation.trim()) orientation = game.orientation.trim();
      }
    } catch (err) {
      errors.push(`Invalid JSON in fbapp-config.json: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const indexFile = fileMap.get("index.html");
  if (indexFile?.size && !/fbinstant/i.test(await readFile(indexFile.abs, "utf8").catch(() => "")))
    warnings.push("index.html does not directly reference fbinstant; confirm FBInstant is loaded by your engine/bootstrap script before startup.");

  const files = [...fileMap.entries()].sort((a, b) => lexSort(a[0], b[0]));
  return { realProject, folder, files, totalBytes: files.reduce((s, [, m]) => s + m.size, 0), errors, warnings, navigationMenuVersion, orientation };
}

/** Build a deterministic ZIP archive (1980-01-01 timestamps, UTF-8 names, DEFLATE when smaller). */
function zipOf(entries) {
  if (entries.length > 0xffff) throw new Error(`Export has ${entries.length} files, exceeding standard ZIP limit (65535).`);
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, body] of entries) {
    if (body.length > 0xffffffff) throw new Error(`File ${name} exceeds standard 4 GB ZIP limit.`);
    const packed = deflateRawSync(body);
    const deflated = packed.length < body.length;
    const data = deflated ? packed : body;
    const nameBytes = Buffer.from(name, "utf8");
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x0800, 6);
    header.writeUInt16LE(deflated ? 8 : 0, 8);
    header.writeUInt32LE(0x00210000, 10);
    header.writeUInt32LE(crc32(body), 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(body.length, 22);
    header.writeUInt16LE(nameBytes.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE((3 << 8) | 20, 4);
    header.copy(entry, 6, 4, 30);
    entry.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    entry.writeUInt32LE(offset, 42);
    locals.push(header, nameBytes, data);
    central.push(entry, nameBytes);
    offset += header.length + nameBytes.length + data.length;
    if (offset > 0xffffffff) throw new Error("Packed ZIP archive exceeds standard 4 GB ZIP limit.");
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

const folderProperty = { type: "string", minLength: 1, description: "Project-relative path to a prepared Facebook Instant Games export folder (e.g. build/facebook-web)" };
const reportMeta = (r) => ({ folder: r.folder.rel, files: r.files.length, bytes: r.totalBytes, navigationMenuVersion: r.navigationMenuVersion, ...(r.orientation ? { orientation: r.orientation } : {}), warnings: r.warnings });

export default [
  {
    name: "check",
    summary: "Validate a prepared Facebook Instant Games export folder without writing a ZIP",
    description:
      "Checks that index.html and fbapp-config.json exist and are non-empty at the export root, verifies instant_games.navigation_menu_version is NAV_BAR or NAV_FLOATING, and rejects symlinks, dotfiles, node_modules, private/development files, and root .zip archives.",
    risk: "read",
    scope: "project",
    positional: ["folder"],
    input: { type: "object", required: ["folder"], properties: { folder: folderProperty } },
    async run(input, host) {
      const report = await inspectExport(host.project, input.folder);
      if (report.errors.length) throw new Error(`Facebook Instant Games export check failed for ${report.folder.rel} (${report.errors.length} problem${report.errors.length === 1 ? "" : "s"}):\n${formatList(report.errors)}`);
      const details = [`nav=${report.navigationMenuVersion}`, ...(report.orientation ? [`orientation=${report.orientation}`] : [])].join(", ");
      const notes = report.warnings.length ? `\nNotes:\n${formatList(report.warnings)}` : "";
      return { text: `${report.folder.rel} is ready to pack: ${report.files.length} files (${formatBytes(report.totalBytes)}, ${details}).${notes}`, data: reportMeta(report) };
    },
  },
  {
    name: "pack",
    summary: "Validate a prepared Facebook Instant Games export folder and pack a deterministic ZIP",
    description: `Runs strict Facebook Instant Games export validation and writes a deterministic DEFLATE ZIP archive (default ${DEFAULT_OUTPUT}) ready to upload in Facebook App Dashboard › Instant Games › Web Hosting. Does not upload, stage, submit, or release.`,
    risk: "write",
    scope: "project",
    positional: ["folder"],
    input: {
      type: "object",
      required: ["folder"],
      properties: {
        folder: folderProperty,
        output: { type: "string", minLength: 1, default: DEFAULT_OUTPUT, description: `Project-relative .zip output path outside the export folder (default: ${DEFAULT_OUTPUT})` },
      },
    },
    examples: [
      { input: { folder: "build/facebook-web" }, about: "Validate and pack a prepared Facebook Instant Games export into the default ZIP path" },
      { input: { folder: "build/facebook-web", output: "facebook-instant/builds/v1/facebook.zip" }, about: "Pack a prepared Facebook Instant Games export to a custom project-relative ZIP path" },
    ],
    async run(input, host) {
      const report = await inspectExport(host.project, input.folder);
      if (report.errors.length) throw new Error(`Cannot pack ${report.folder.rel} (${report.errors.length} problem${report.errors.length === 1 ? "" : "s"}):\n${formatList(report.errors)}`);
      const out = await resolveProjectPath(report.realProject, input.output ?? DEFAULT_OUTPUT, { allowMissing: true, label: "Output ZIP" });
      if (!out.rel.toLowerCase().endsWith(".zip")) throw new Error(`Output path must end with .zip: ${out.rel}`);
      if (out.abs === report.folder.abs || out.abs.startsWith(report.folder.abs + path.sep)) throw new Error(`Output ZIP must be outside the export folder (${report.folder.rel}): ${out.rel}`);
      if ((await lstat(out.abs).catch(() => null))?.isDirectory()) throw new Error(`Output path is a directory: ${out.rel}`);
      host.progress(`Packing ${report.files.length} files from ${report.folder.rel}`);
      const loaded = [];
      for (const [key, meta] of report.files) {
        if (host.signal?.aborted) throw new Error("Cancelled.");
        loaded.push([key, await readFile(meta.abs)]);
      }
      const zip = zipOf(loaded);
      await host.write(out.rel, zip);
      const notes = report.warnings.length ? `\nNotes:\n${formatList(report.warnings)}` : "";
      return {
        text: `Packed ${loaded.length} files (${formatBytes(report.totalBytes)} source -> ${formatBytes(zip.length)} ZIP) into ${out.rel}.${notes}\n${UPLOAD_HINT}`,
        data: { ...reportMeta(report), output: out.rel, sourceBytes: report.totalBytes, bytes: zip.length },
      };
    },
  },
];
