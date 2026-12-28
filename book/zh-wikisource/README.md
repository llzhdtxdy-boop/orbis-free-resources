# 中文维基文库连接器

此目录保存连接器源代码。每次更新源代码后，GitHub Actions 会按 Orbis 官方 SDK 执行检查、联网冒烟测试并打包；只有构建成功后才会把 ZIP、SHA-256 和订阅条目写入 `book/index.json`。

上游：<https://zh.wikisource.org/>。连接器使用公开 MediaWiki API，不抓取登录内容、不绕过访问限制。作品授权以每个来源页面为准。
