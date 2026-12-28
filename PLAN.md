# Orbis 免费资源建设计划

目标：免费优先、资源量尽可能大、稳定性优先；书源、影视源、音源始终独立维护。只接入公开合法、授权明确或用户有权访问的内容。

## 仓库结构

- `book/index.json`：书源订阅目录
- `video/index.json`：影视源订阅目录
- `music/index.json`：音源订阅目录
- 三类分别维护插件、版本、网络权限、校验值与更新记录。

## 阶段一：建立可用基线

### 书源
1. 保留 Project Gutenberg 连接器，作为英文公版书基线。
2. 评估中文公版书及开放获取馆藏，优先使用官方 API、OPDS 或稳定下载端点。
3. Open Library 仅用于书目发现/检索补充，不把它当作批量全文下载源；遵守其请求频率、缓存及 User-Agent 要求。
4. 每个来源单独测试搜索、详情、目录、正文/文件打开、封面和分页。

### 影视源
1. 先做公版电影与明确采用开放许可的影视目录。
2. 优先直接播放 Internet Archive / Wikimedia Commons 等合法来源提供的媒体文件。
3. 对版权状态不明确的影片只显示合法观看信息或官方平台链接，不抓取第三方盗播流。
4. 不添加需要绕过付费、登录限制、地区限制或 DRM 的地址。
5. 每条线路测试播放格式、Range 请求、字幕/音轨情况及链接有效性。

### 音源
1. 将公开有声书、开放许可录音与音乐库分开标记。
2. 保留 Internet Archive 公版音频连接器；逐条核对录音授权，不能只根据作品年代判断录音版权。
3. Navidrome / OpenSubsonic 作为个人音乐库连接器单独列出，明确需要自有服务器及账号。
4. 评估可直接播放的合法开放音乐目录，测试搜索、专辑、曲目、封面和播放地址。

## 阶段二：插件开发与打包

1. 以 Orbis 官方 Connector SDK 为准，使用对应 mediaType：novel、video、audio 或 music。
2. 每个插件独立 manifest、源代码、网络域名权限和测试样本。
3. 用官方 SDK 的 check、test、smoke、pack 与 market validate 流程验证。
4. 使用 GitHub Actions 自动打包 ZIP、计算 SHA-256、更新对应分类 index.json。
5. 不发布未经真机安装和播放/阅读验证的插件。

## 阶段三：验收标准

- Orbis 能分别订阅三个目录。
- 每个插件能成功安装，网络权限与实际请求域名一致。
- 搜索、详情、内容打开/播放均通过测试。
- 链接失效、版权不清或长期不稳定的来源下架，不用虚假资源数量充数。
- README 记录来源、限制、最后验证日期和故障状态。

## 当前状态（2026-12-28）

- 书源：Project Gutenberg 示范连接器保留；中文维基文库连接器已通过官方 SDK check、真实搜索/详情/章节/正文 smoke（《论语》正文提取 23 段），ZIP 已打包并写入独立书源目录。
- 影视源：Internet Archive 开放许可影片连接器已通过官方 SDK check 与真实搜索、详情、目录、播放解析 smoke（4/4），ZIP 与 SHA-256 已写入 video/index.json；完整流下载和手机端验收仍待做。
- 音源：Navidrome / OpenSubsonic 示范连接器保留（需要自有服务器）；Internet Archive 开放许可音频连接器已通过官方 SDK check 与真实搜索、详情、曲目、播放解析 smoke（4/4），ZIP 与 SHA-256 已写入 music/index.json；完整流下载和手机端验收仍待做。

## 参考

- Orbis Connector SDK：https://github.com/Hi-Orbis/orbis-connector-starter
- Open Library API 与使用限制：https://openlibrary.org/developers/api
- Gutendex API：https://gutendex.com/
