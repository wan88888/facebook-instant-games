# 更新日志

## 0.3.0

### OhMyGame v3 迁移与新能力

- 迁移至 OhMyGame v3 插件格式：根目录采用 `omg-plugin.json`，内联 `en` 与 `zh-CN` 多语言文案，移除旧版 v2 `.ohmygame-plugin/`、`locales/`、`package.json` 以及重复的 Python 打包脚本 `skills/facebook-instant-games/scripts/package.py`。
- 新增纯 Node 原生命令（单一规范实现，无需 Python 依赖）：
  - `omg facebook-instant-games check <folder>`：只读校验准备好的导出目录（核验根级 `index.html`、`fbapp-config.json`、`instant_games.navigation_menu_version`，拒绝符号链接、隐藏文件、`node_modules`、私密/开发文件与根级 `.zip`）。
  - `omg facebook-instant-games pack <folder> [--output <zip>]`：执行相同严格校验后生成带 CRC32 的确定性 DEFLATE ZIP，默认输出至 `.ohmygame/build/facebook-instant-game.zip`。
- 更新 `SKILL.md`、`references/package.md` 和 `README.md` 以对接 v3 命令和安装方式。

## 0.2.0

### 功能

- 在游戏项目中直接向 Agent 描述需求。插件通过一个 Skill 指导 Agent 接入 FBInstant、适配玩法并复用项目的构建流程。
- 提供 HTML5、Cocos Creator、Unity WebGL、Godot Web 等项目的导出指引。
- 可使用项目已有命令或随附的 Python 脚本打包。脚本会检查入口和配置，回读 ZIP，并防止覆盖已有文件。
- 生成新包后，Agent 会返回文件路径、大小和后台验证步骤。已有测试版可直接进入 Facebook 开发者后台验证。

### 使用变化

- 插件无需配置，不注册原生工具或快捷命令。Agent 按项目授权编辑文件和调用构建工具。
- 游戏通过官方 SDK 或工程已有的接入代码启动。依赖插件注入脚本的项目需要在游戏工程中完成 [SDK 接入](skills/facebook-instant-games/references/integration.md)。
- 上传测试包、设置测试版本、送审和发布由用户控制。
