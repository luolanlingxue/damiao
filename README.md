# 大喵桌宠 DAMIAO

暖暖忙你的，有本喵陪着。暖暖系列大喵的 Windows 同人桌宠，提供键鼠互动、拖拽与靠边探头、时间约定、按键音色和钢琴小屋。

## 下载与使用

[下载 Windows x64 完整运行包](https://github.com/luolanlingxue/damiao/releases/latest/download/damiao-windows-x64.zip)

解压完整文件夹后运行 DAMIAO.exe。需要 Windows 10/11 x64、.NET Framework 4.8 和 Microsoft Edge WebView2 Runtime。首次启动仅显示桌宠，右键打开设置。

## 让 AI 助手帮你获取

> 帮我获取 https://github.com/luolanlingxue/damiao 的大喵桌宠。读取 product.json，下载最新 Windows 运行包到下载文件夹，核对 SHA-256 并完整解压，告诉我 DAMIAO.exe 的位置。启动前先征求我的确认。

需要能联网、下载和操作本地文件的助手。没有这些权限的聊天模型只能提供下载说明。

下载清单：[product.json](./product.json)。应下载 Releases 中的运行包，不必编译源码。

## 完整项目

- DAMIAO-App/：C# 宿主、前端动画、音频和资源、测试、构建脚本、WebView2 依赖。
- DAMIAO-Desktop/：可直接运行的桌面发行目录（含 EXE 与 DLL）。
- scripts/：下载、校验和解压脚本。

构建：在 Windows PowerShell 中执行 ./DAMIAO-App/build.ps1。自测：在仓库根目录运行 node --test DAMIAO-App/tests/*.test.cjs。

用户设置与闹钟等在首次运行时生成，仓库不包含开发者个人数据。全局键鼠事件用于实时动画，详见源码与 DAMIAO-App/README.md。

## 角色与第三方素材

大喵为暖暖系列既有角色，本项目是非官方同人桌宠，角色与相关美术权利属于原权利人。仓库提供代码与运行资源不代表对角色、音乐或第三方素材重新授权；第三方说明见 DAMIAO-App/third-party/。未另行授予整个项目的开源许可证。
