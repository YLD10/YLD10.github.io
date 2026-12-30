# 三境 · Three Worlds

[Play in English](https://yld10.github.io/games/en/) · [English guide](docs/Play-in-English.md) · [进入中文合集](https://yld10.github.io/games/?lang=zh)

三款独立的中英双语单机网页游戏。各游戏可以独立启动。画面、音效、配乐、字体和程序由同一站点提供，无需登录。

[通用入口](https://yld10.github.io/games/)初次访问按浏览器首选语言显示，中文环境显示简体中文，其他语言环境显示英文。在合集、游戏标题页或设置中手动切换后，同一浏览器会记住选择。可以把游戏末尾带 `/en/` 的链接直接发给英语玩家。用 `?lang=zh` 或 `?lang=en` 可以指定当次访问的语言。

| 游戏 | 上手 | 长线目标 |
| --- | --- | --- |
| [烬关夜守](https://yld10.github.io/games/ember/) · [Emberwatch](https://yld10.github.io/games/ember/en/) | 先选守军，再点路边阵台。弯道能让弓手多射几轮。点守军升阶，点波次查看敌情 | 四域十六关，收齐远征与鏖战星印，挑战无尽 |
| [烟雨行商](https://yld10.github.io/games/river/) · [Silk & Sails](https://yld10.github.io/games/river/en/) | 在行会旁建茶园，接着建食肆，收市前查看预期投入和产出 | 完成十五章与六埠通商。积攒四时庆典景物，跨年自由经营 |
| [星隼·逆轨](https://yld10.github.io/games/nova/) · [Starfalcon](https://yld10.github.io/games/nova/en/) | 拖动或轻点飞行区，方向键也能移动。机身中央的青色圆点是受击位置 | 穿过四域十二关，搜救、研发、组合改装，挑战突围和无尽 |

## 操作

- 烬关夜守可直接拖动守军到阵台。数字键 1 至 6 选将，方向键选位置，回车确认。Q 主将技，W 凝霜，E 移军，F 切换倍速，空格开战或暂停。
- 烟雨行商支持拖动地图、滚轮与双指缩放。方向键平移，M 打开地块总览。一天结束前可以撤回最近八次操作。收市后时间前进一天。
- 星隼·逆轨用方向键或 WASD 移动，按住 Shift 微移。Q 相位，空格脉冲，P 暂停。改装弹窗可以用数字键 1 至 3 选取。
- Esc 返回或暂停。设置里可控制配乐、操作音效、全屏和存档。全屏按钮按浏览器能力显示。

## 首局与进阶

- 塔防选将后，金线显示道路在射程内的部分。首战从第二波起可尝试急袭，敌人出场速度提高 60%，生命提升 25%。本波不漏敌可多拿 45 军资。末波改为争夺永久烽印，常规难度和鏖战各有 16 枚。
- 经营看章节旁的行动按钮。地块总览会标记相邻增产的选址，建好后可看实际产出。首船返航后每天有一份特单，点选能预填目的地和装货量。补货前可以比较进货、运费和回款，买完再决定是否发船。每游戏日最多一单，返航时领钱。
- 飞行在受击前 0.18 秒内发动相位，可触发极限相位，每次最多额外获得 300 分和 20% 脉冲能量。触屏点卡片切换选择，点「装备」才生效。鼠标点击、数字键直接装备。首关结算可点「再战」补星。

## 存档与离线

中英文共用一份进度。切换时正在进行的战斗会暂停，水镇保留当天的建造与出航记录，旧版中文账目也可用英文查看。存档保存在当前浏览器的本机存储里。不同游戏使用独立的存档键，共享声音偏好。换浏览器、换设备或清除网站数据前，从设置导出文件。在目标设备进入同一款游戏，导入前先核对进度。导入会保留上一份本机备份。不同窗口发生进度冲突时，保留较新页面的存档，旧页面可以导出后刷新。

首次联网打开一款游戏后，在设置中确认离线内容已备齐。每款游戏都需要单独访问，准备完成后可断网切换中英文。断网时合集会区分「离线游玩」和「联网后可玩」。清理缓存后需重新联网加载。浏览器支持时可以从菜单单独添加到主屏幕。

## 代码与构建

源码在 `_trilogy/src`，静态发布目录为 `games/`。引擎独立处理状态转换和结算，渲染层负责场景及短时效果。每个游戏的 `engine.ts` 描述存档数据，`main.ts` 管理输入和页面切换，`world.ts` 定义内容，`paint.ts` 负责场景。`src/common/` 共享语言、音频、弹窗、存档、图标及绘制工具。

在 `_trilogy/` 执行以下命令。开发环境使用 Node.js 25，包版本固定在锁文件中。浏览器测试需要独立的 Chrome Headless Shell，在 `$HOME/.codex/bin/chrome-headless-shell` 查找。测试新建内存上下文，退出时关闭本次浏览器和本地服务器。

```sh
npm ci
npm run build
npm test
npm run smoke
TEST_LANG=en-US npm run smoke
node tests/languages.mjs
node tests/english.mjs
```

`npm run build` 执行 TypeScript 检查，生成合集与三个游戏的两套入口、样式、图标、安装清单和离线缓存清单。已有 WebP、MP3、预览图和字体文件即发行资产，构建不调用外部生成服务。换标题或画面后可以在构建完成后执行 `npm run previews`，用本地浏览器刷新中英文链接预览图。预览图只供分享使用，不计入游戏的离线下载。可在仓库根目录用 `python3 -m http.server 8080 --bind 127.0.0.1` 预览，访问 `http://127.0.0.1:8080/games/`。

| 检查 | 覆盖 |
| --- | --- |
| `node tests/languages.mjs` | 首选语言、手动切换、断网续玩、账目与原存档对照 |
| `node tests/loading.mjs` | 模拟图片请求无响应、临时服务异常、加载中返回和保留进度重试 |
| `node tests/panels.mjs` | 首次接管离线服务时延迟重复图片请求，验证插画与航线图首帧 |
| `node tests/library.mjs` | 单款直达、离线返回合集、双语封面、联网后增量下载与再次断网 |
| `node tests/links.mjs` | 关闭脚本核对中英链接卡、语言标记、预览图、跳转和页面标题 |
| `node tests/english.mjs` | 英文菜单、局内信息与弹窗的语言和排版 |
| `node tests/first-play.mjs` | 选址、首笔贸易、每日特单、急袭、烽印、触屏改选和确认 |
| `node tests/town-resolution.mjs` | 高清画面加载完成前先开局，验证选址、存档和离线重进 |
| `node tests/sizes.mjs` | 20 种尺寸的标题、关键操作按钮和游戏区域 |
| `node tests/ember-flow.mjs`、`node tests/river-flow.mjs`、`node tests/nova-flow.mjs` | 桌面、手机、小屏、横屏和平板尺寸下的操作与恢复 |
| `node tests/ember-long.mjs`、`node tests/nova-long.mjs` | 首关实时战斗与过关 |
| `node tests/extras.mjs`、`node tests/touch.mjs` | 换将、庆典、机库、双指施放、移出与取消 |
| `node tests/recovery.mjs`、`node tests/conflict.mjs` | 导出、错误文件、导入、恢复、断网、双窗口 |
| `node tests/install.mjs`、`node tests/lifecycle.mjs` | 安装清单、资源、音乐、页面离开与恢复 |
| `node tests/stress.mjs` | 仅在隔离上下文置入后期数据，检查满编、大额资源、密集弹幕 |

`TEST_LANG` 可为通用浏览器流程指定环境，如 `en-US` 和 `zh-CN`。`SITE` 可以指定自己的已部署合集入口，须以 `/games/` 结束。`OUTPUT_DIR` 可指定本机截图目录。画面实测与原生手机体验应分别记录。

[查看设计说明、参考与资源许可](docs/设计与资源.md)
