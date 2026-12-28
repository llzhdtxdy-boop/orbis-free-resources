# Orbis 免费资源（分类独立订阅）

本仓库按 Orbis 的书源、影视源、音源分开维护。**不要订阅根目录的 `index.json` 来安装资源**，请分别订阅下面对应的目录。

## 三个独立订阅地址

- **书源**：`https://raw.githubusercontent.com/llzhdtxdy-boop/orbis-free-resources/main/book/index.json`
- **影视源**：`https://raw.githubusercontent.com/llzhdtxdy-boop/orbis-free-resources/main/video/index.json`
- **音源**：`https://raw.githubusercontent.com/llzhdtxdy-boop/orbis-free-resources/main/music/index.json`

## 当前收录情况

### 书源
- Project Gutenberg 公版经典（示范连接器）。以来源标注及你所在地版权法律为准。
- 中文维基文库（公版与开放文本）：官方 SDK 检查及真实搜索、详情、章节、正文冒烟测试全部通过；安装包已发布。作品许可依各页面标注。

### 影视源
- Internet Archive 公版与开放许可影片连接器：已通过官方 SDK 四阶段真实接口冒烟测试并打包发布。只收录明确许可条目；测试跳过了整部影片下载，仍需在 Orbis 手机端做实际播放验收。此前已成功导入的影视源可继续保留。

### 音源
- Internet Archive 公版与开放许可音频连接器：已通过官方 SDK 四阶段真实接口冒烟测试并打包发布。仅收录明确标注支持许可的音频；测试跳过了完整音频下载，仍需在 Orbis 手机端做实际播放验收。
- OpenSubsonic / Navidrome 示范连接器。需要你有权访问的兼容音乐服务器及账号；它不是免账号的公共免费曲库。

## 在 Orbis 中导入

进入 Orbis 的「我的」→「来源管理」→「订阅源目录」→「仓库」，每次只粘贴一个类别对应的地址，分别订阅、分别管理。安装前请检查连接器请求的网络域名权限。

## 上游

示范连接器包由 Orbis 官方示例项目托管，本仓库只维护分类目录索引，不复制或重新托管插件包：
https://github.com/Hi-Orbis/orbis-connector-starter

示范连接器不保证长期更新或持续可用。资源版权及可访问性以实际来源和所在地法律为准。
