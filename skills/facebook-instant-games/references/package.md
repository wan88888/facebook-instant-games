# 生成用于后台测试的 ZIP

1. 选用本次正式导出目录。若只有静态网站或引擎目录里混有旧 ZIP、源码、密钥或开发文件，先在项目内准备干净的独立副本。仅收集运行所需文件，保留子路径和大小写。勿把工程根目录、历史构建、开发配置或访问凭据一起压缩。
2. 核对 `index.html` 引用的 SDK、游戏入口与关键资源，含引擎的加载器、WASM 和数据包。确认部署后不依赖本机开发服务器。检查 `fbapp-config.json`，有配置就合并并保留原有业务字段。首次接入可从下面的最小配置开始。按游戏需要在 `instant_games` 内选用 `orientation` 的 `PORTRAIT` 或 `LANDSCAPE`，保持与引擎一致。参见 [Meta 配置](https://developers.facebook.com/documentation/games/build/bundle-configuration)。

```json
{
  "instant_games": {
    "navigation_menu_version": "NAV_BAR"
  }
}
```

3. 优先使用项目已有的打包步骤，或直接调用本插件内置的 OhMyGame v3 命令（纯 Node 实现，无需 Python）：

```sh
# 仅校验导出目录（不写 ZIP）
omg facebook-instant-games check "build/facebook-web"

# 校验并打包 ZIP（默认输出到 .ohmygame/build/facebook-instant-game.zip，可通过 --output 指定项目内新路径）
omg facebook-instant-games pack "build/facebook-web" --output "facebook-instant/builds/v2/facebook.zip"
```

内置命令只检查并压缩已适配的目录，不改入口、不运行游戏：它会校验根级 `index.html` 与 `fbapp-config.json`（含 `instant_games.navigation_menu_version`）、拒绝符号链接 / 隐藏文件 / `node_modules` / 密钥与工程配置文件 / 根级旧 `.zip`，并生成带 CRC32 的确定性 DEFLATE ZIP。两个路径均相对项目根目录，输出必须在导出目录外；引擎附带旧 ZIP 时在副本中排除该文件，别删原包。

4. 新包按 [Quick Start](https://developers.facebook.com/documentation/games/build/quick-start) 放置根级 `index.html` 和 `fbapp-config.json`，避免多套外层目录。核实文件列表、大小及本次更改的脚本或资源。以当前后台限制为准。对已有后台验证结果的版本，按实际表现处理，勿因本地目录差异自动改包或判定不能上线。

交付时示例用语为“已生成 `facebook-instant/builds/v2/facebook.zip`（实际大小）。已接入激励视频。待后台验证，完成首局后点复活，确认看完只复活一次，取消后仍能继续操作。”只写本次确实完成的项目。
