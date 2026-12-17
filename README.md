# Facebook Instant Games for OhMyGame

**0.3.0** · [更新日志](CHANGELOG.md) · [MIT](LICENSE) · [wan88888](https://github.com/wan88888)

在 OhMyGame 里说出需求，Agent 会接入 FBInstant、适配玩法，再用项目原有的引擎构建游戏，并通过内置的 `check` / `pack` 命令生成可上传到 Facebook 开发者后台测试的 ZIP。

> 给当前游戏接入 Facebook Instant Games SDK，保留普通网页版。适配暂停和音频恢复，构建 ZIP，告诉我在后台怎么验证。

完成后，Agent 会给出新 ZIP 的位置、大小、接入的功能和本次需要实测的操作。已有后台测试版本时，可以直接从验证开始。插件不会自动上传、切换测试版本、送审或发布。

## 安装和启用

适用于 OhMyGame v3（清单为根目录 `omg-plugin.json`）。可通过命令行或界面的 **插件（Plugins）** 页面安装：

| 来源 | 操作 |
| --- | --- |
| 命令行 / GitHub | 运行 `omg plugin add wan88888/facebook-instant-games`（指定版本可使用 `omg plugin add wan88888/facebook-instant-games@v0.3.0`）。 |
| 插件市场 | 市场收录后，在 **Plugins › Discover** 搜索 **Facebook Instant Games**，核对发布者 `wan88888`，点击安装。 |
| 本机目录 | 运行 `omg plugin add ./facebook-instant-games`（开发调试可用 `omg plugin dev ./facebook-instant-games`），目录根部包含 `omg-plugin.json`。 |

在游戏项目中星标（启用）本插件以激活随附的 Skill：

```sh
omg plugin star facebook-instant-games
```

插件无需配置密钥或外部程序。安装与开发细节见 [OhMyGame 插件文档](https://www.ohmygame.ai/zh/docs/plugins/)。

插件安装包与游戏 ZIP 用途不同。上传到 Facebook 的是插件为你游戏导出的 ZIP。

## 内置命令

本插件在 OhMyGame v3 中提供两个纯 Node 实现的内置命令（无需安装 Python）：

```sh
# 校验已准备好的导出目录（检查 index.html、fbapp-config.json、排除私密/开发文件与符号链接）
omg facebook-instant-games check build/facebook-web

# 校验并打包确定性 ZIP（默认输出 .ohmygame/build/facebook-instant-game.zip）
omg facebook-instant-games pack build/facebook-web
omg facebook-instant-games pack build/facebook-web --output facebook-instant/builds/v1/facebook.zip
```

## 引擎和构建环境

适用于 OhMyGame 通用项目、网页游戏和 Godot、Unity、Cocos Creator 等工程。需要从源码导出时，请使用与工程匹配的编辑器及导出工具；已有网页产物时可以直接指定目录。

| 游戏或引擎 | 接入与导出方式 |
| --- | --- |
| 静态 HTML5 | 收集入口、脚本和资源，在 Facebook 专用页面加载 FBInstant。 |
| Cocos Creator | 优先选用 Facebook Instant Games 构建目标，复用引擎的 SDK 启动流程。 |
| Unity | 使用 WebGL 导出，复用工程已有的 C# 桥接。 |
| Godot | 使用 Web 导出，保留加载器和数据文件。 |
| Phaser、LayaAir、Three.js 及其他网页游戏 | 使用已编译的网页目录或 OhMyGame 网页导出，保持资源相对路径。 |

优先复用项目的打包命令或本插件内置的 `omg facebook-instant-games check` / `omg facebook-instant-games pack` 命令（纯 Node 实现，无需 Python）。打包后请在目标应用中验证实际运行效果。

## 对话示例

| 你想做的事 | 可以直接发送 |
| --- | --- |
| 从已有导出生成测试包 | 把 `dist/` 的网页游戏适配到 Facebook Instant Games，在独立目录打包，保留原文件。 |
| 接入广告 | 把复活按钮接到已有 Facebook 激励视频广告位，播放成功只复活一次，取消后恢复游戏和音频。 |
| 更新已有项目 | 沿用 Facebook 的启动逻辑和横屏配置，重新构建 ZIP，给我文件路径，不上传。 |
| 验证已上传版本 | 游戏已上传到 Facebook，带我在手机上验证切后台后的音频和存档恢复，不重新构建。 |
| 修复实际问题 | Facebook 测试版在首局结束后卡住了。根据我提供的设备、复现步骤和脱敏日志修复，再打一个新包。 |

## 在 Facebook 后台验证

1. 打开 [App Dashboard](https://developers.facebook.com/apps/)，核对应用，进入 **Instant Games → Web Hosting**。
2. 新包选择 **Upload Version**。处理完成后，对该版本选择 **Stage for testing**。已有测试版可直接点 **Play**。
3. 用有测试权限的账号进入首局。按本次变更验证，比如切到后台再返回，检查音乐是否恢复、进度是否保留。触控和画面方向在目标手机上确认。

登录由你完成。不要在对话、代码或 ZIP 中放入密钥或访问令牌。详见 [Meta 测试指南](https://developers.facebook.com/documentation/games/build/game-testing)。

## 开发参考

[完整工作流程](skills/facebook-instant-games/SKILL.md) · [SDK 接入说明](skills/facebook-instant-games/references/integration.md) · [ZIP 目录与配置](skills/facebook-instant-games/references/package.md) · [图标授权](assets/NOTICE.md)

## English quick start

This community plugin for OhMyGame v3 guides the agent through FBInstant integration, gameplay adaptation, export validation, and deterministic ZIP packaging.

Install via CLI or **Plugins › Discover** (`wan88888`):

```sh
omg plugin add wan88888/facebook-instant-games
omg plugin star facebook-instant-games
```

Built-in commands (pure Node, no Python required):

```sh
omg facebook-instant-games check build/facebook-web
omg facebook-instant-games pack build/facebook-web --output facebook-instant/builds/v1/facebook.zip
```

Or ask the agent directly in your project:

> Integrate Facebook Instant Games into this game, preserve the regular web build, and give me a ZIP and a short dashboard test plan.

Use your engine’s Facebook Instant Games target or a compiled web export. Load FBInstant once and connect it to the game’s actual startup and lifecycle events. Verify gameplay in **Instant Games → Web Hosting**. The plugin does not automatically upload, submit, or release a build.

## 许可

插件代码和文档采用 [MIT 许可证](LICENSE)。原创图标按 [CC0 1.0](assets/NOTICE.md) 提供。本项目由社区维护，与 Meta 无官方隶属关系。
