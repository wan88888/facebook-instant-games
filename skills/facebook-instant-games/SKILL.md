---
name: facebook-instant-games
description: 接入 Facebook Instant Games（Facebook 即时游戏、FBInstant）SDK，适配游戏、构建 ZIP，并指导开发者后台验证和实际报错修复。Adapts and packages Facebook Instant Games and guides App Dashboard testing.
---

# Facebook Instant Games

按用户的语言和范围执行。要求适配并打包时直接完成下列流程。只咨询、只检查或只验证时不改工程。已有 ZIP 或后台版本要测试时直接到第 4 步，保留原包。别启动模拟器、注入故障、自动审查历史包或预测审核结果。

## 1. 选定游戏和构建入口

识别当前引擎版本、启动场景、发布模板、编译脚本及已有 Facebook 配置。复用已知 App ID、方向、广告位和 SDK 启动逻辑。纯本地打包无需索取 App ID。只在目标选择有歧义且影响操作时询问。保留其他平台和普通网页的启动路径。

## 2. 接入 SDK，适配玩法

按[接入说明](references/integration.md)在可维护的源码、平台模板或构建步骤中完成修改。只有编译产物时，在独立副本中适配。让 FBInstant 初始化和启动各有一个调用方，接入真实资源进度、暂停恢复、音频、触控和画面方向。按需求把存档、广告、分享等接到实际游戏事件。只放入 SDK 脚本不算功能已接通。

## 3. 用原引擎导出，交付 ZIP

使用项目已有的正式构建任务。Creator 优先使用匹配版本的 Facebook Instant Games 目标，Unity 用 WebGL，Godot 用 Web，LayaAir、Phaser、Three.js 与其他 HTML5 游戏使用已编译的网页目录。OhMyGame 网页项目可用宿主网页导出。排除开发服务器入口，静态项目只收集运行文件。

按[打包说明](references/package.md)校验并生成新的 ZIP：使用插件内置命令 `omg facebook-instant-games check <export>` 做只读检查，或运行 `omg facebook-instant-games pack <export> [--output <zip>]` 校验并输出确定性 ZIP（纯 Node 实现，无需 Python）；也可直接复用本次构建已满足要求的引擎 ZIP。失败就定位首个实际阻碍并修正，不能交付旧包冒充新包。给出 ZIP 路径、大小、接入的功能和这次需验证的操作。

## 4. 在 Facebook 开发者后台验证

引导用户进入 [App Dashboard](https://developers.facebook.com/apps/)，核对应用，打开 Instant Games → Web Hosting。新包用 Upload Version 上传，处理完成后选择该版本的 Stage for testing，再点 Play。已上传时从当前状态继续，已设为测试版就直接运行。用有权限的账号验证进入首局和本次变更，涉及触控、切后台或广告时补测目标手机。参见 [Meta 测试说明](https://developers.facebook.com/documentation/games/build/game-testing)。

默认由用户手工操作后台。构建和验证请求不授权代上传、切换测试版本、送审或发布。只有明确委托某个操作且有相应工具时，才核对目标应用与版本并执行该步。登录由用户完成，不收集凭据。操作结果不明先查状态，不重复提交。

未实测就写“待后台验证”。根据后台结果、用户反馈或具体报错给出结论。出错时围绕该版本和复现步骤修正，再打新包复测对应路径。已验证正常就结束。
