# Life-KB · 生活知识块库

把摄影、时间、运动、健身、护肤、每日安排、团建聚会、美食探店、社交、旅行、吃喝、玩乐、购物、过年、考试周、朋友圈动态、微信聊天、学习、生活……拆成一块块**能查、能改、能复用**的 `block`。

- 线上预览：https://sincuyang.github.io/life-kb/
- 纯文字导出：https://sincuyang.github.io/life-kb/full-overview.txt

**现在的内容**：**469 个 block**。摄影 72 · 时间 63 · 运动 15 · 健身 20 · 护肤 21 · 每日安排 19 · 团建聚会 16 · 美食探店 18 · 过年 18 · 考试周 17 · 朋友圈动态 18 · 微信聊天 21 · 购物 17 · 学习 25 · 社交 29 · 旅行 29 · 吃喝 26 · 玩乐 25；生活待填。已把「吃喝玩乐」拆成 `food`（吃喝）与 `play`（玩乐）两个 domain。

## Life-KB 2.0 · 个人知识库 + 个人管理 Dashboard

- **2.0 首页**：https://sincuyang.github.io/life-kb/dashboard/
- **旧知识库首页**：https://sincuyang.github.io/life-kb/ （原 469 卡、搜索、domain 筛选保持不变）
- **新增模块**：重要事项 + 提醒、个人时间线 Timeline、学业管理、求职管理、数据统计、JSON 备份/恢复、设置
- **个人数据存储**：只存当前浏览器 `localStorage` 的 `life-kb:v2:db`（`schemaVersion: 2`）；不写入 `data/`，**不要提交含个人数据的备份 JSON 到公开仓库**。数据不跨设备同步。
- **路由**：`/dashboard/` · `/tasks/` · `/timeline/` · `/me/` · `/me/academics/` · `/me/jobs/` · `/me/stats/` · `/me/backup/` · `/me/settings/`
- **注意**：旧 `/time/` 是只读的时间知识页（校历 / 倒计时 / ICS）；2.0 的**个人时间线**是 `/timeline/`，两者独立。
- **旧时间线自动带入**：`/timeline/` 与 Dashboard 时间线预览会合并旧 `/time/` 的来源事件（25 个：假期 14、考试 3、学期 / 报到 6、招聘批次 2），构建时由 `scripts/time-events.mjs` 的 `makeTimeEvents()` 映射为只读事件（`src/scripts/v2/legacy-time.mjs`）；带起止日期、来源知识块链接，可筛选 / 搜索 / 月历查看，但不写入 localStorage、不计入备份、不能编辑删除。你的个人事件仍单独存 localStorage。
- **提醒**：只在 Life-KB 2.0 页面打开时检查（每 30 秒 + 数据变更）；可在「设置」请求浏览器 Notification 权限。纯静态站没有后台服务，页面关闭后无法保证提醒。未来可接 Telegram / 邮件。
- **2.0 源码入口**：`src/layouts/AppShell.astro`（壳）、`src/pages/dashboard.astro`、`src/pages/tasks/index.astro`、`src/pages/timeline/index.astro`、`src/pages/me/*.astro`、`src/scripts/v2/store.mjs`（数据层/校验/迁移/导入导出）、`src/scripts/v2/reminders.mjs`、`src/styles/v2.css`（全部 `v2-` 前缀，不改旧 `global.css`）。
- 数据模型：`tasks`（待办/提醒/完成时间）、`timeline`（事件/关联事项）、`courses` + `settings.graduationRequiredCredits`（学业/毕业学分）、`jobs`（投递/笔试/面试/经验）、`settings`（提醒开关等）。「已逾期」由截止时间实时派生，不作为存储状态。

---

## 1. 一个 block = 一个 Markdown 文件

```
data/<domain_slug>/<section_slug>/<slug>.md
例：data/photo/styling/wardrobe-styles.md
```

```markdown
---
id: photo.styling.wardrobe.styles
domain: 摄影
domain_slug: photo
section: 服化道
section_slug: styling
type: table
title: 12 种风格库
tags: [服装, 风格]
status: published
version: 1
order: 4
created_at: 2026-12-22
updated_at: 2026-12-22
source: photo-styling-guide
---

| 风格 | 关键词 | 主色 | 常用材质 | 适拍光 |
|---|---|---|---|---|
...
```

- **id**：稳定的 dotted slug（`domain.section.slug`），不要复用、不要用顺序号
- **type**：`text | list | steps | table | checklist | template | link | quote`
- **status**：`draft | published | archived`（draft 也显示在预览页；archived 不显示）
- frontmatter 字段定义见 `schema/block.schema.json`
- domain / section 的合法值见 `schema/taxonomy.json`

## 2. 目录结构

```
life-kb/
├─ data/                      ← 所有 block（唯一内容源）
│  ├─ photo/styling/          72 个 block
│  ├─ time/                   63 个时间 block（8 个 section）
│  ├─ sport/ fitness/ skincare/ daily/  第 1 批：75 个 block
│  ├─ teamup/ foodhunt/ springfestival/ 第 2 批：52 个 block
│  ├─ shopping/               17 个 block
│  ├─ examweek/ moments/ wechat/ learning/  第 3 批：81 个 block
│  └─ social/ travel/ food/ play/ life/
├─ schema/
│  ├─ block.schema.json       block 字段定义
│  ├─ time-meta.schema.json   时间块 meta 字段定义
│  └─ taxonomy.json           domain → section 分类树
├─ scripts/
│  ├─ kb.mjs                  命令行：list/show/search/new/set/rm/validate/export/stats
│  ├─ kb-lib.mjs              共用：扫描、解析、校验、导出
│  ├─ migrate_photo_blocks.py 摄影服化道 → block 的一次性迁移脚本
│  └─ gen_*_blocks.py         各域 seed 生成脚本（sport / fitness / skincare / daily / time）
├─ src/
│  ├─ pages/index.astro       首页：domain 筛选 + 搜索 + block 卡片
│  ├─ pages/time.astro        时间线页：有起止日期的节点 + 全部时间块目录
│  ├─ pages/block/[id].astro  每个 block 的静态详情页
│  ├─ pages/dashboard.astro   2.0 Dashboard（/dashboard/）
│  ├─ pages/tasks/index.astro 重要事项（/tasks/）
│  ├─ pages/timeline/index.astro 个人时间线（/timeline/）
│  ├─ pages/me/*.astro        我的 / 学业 / 求职 / 统计 / 备份 / 设置
│  ├─ layouts/AppShell.astro  2.0 公共壳 + 底部五栏导航
│  ├─ scripts/v2/store.mjs    本地数据层（schemaVersion 2 / 校验 / 导出导入）
│  ├─ scripts/v2/reminders.mjs 页面内提醒 + Notification
│  └─ styles/global.css       1.x 样式；styles/v2.css 为 2.0 专用
├─ public/full-overview.txt   纯文字导出（彩蛋/附件）
├─ exports/full-overview.txt  同上（本地导出）
├─ docs/                      GitHub Pages 发布目录（dist 的副本）
└─ astro.config.mjs           base=/life-kb/
```

## 3. CLI（增删改查）

在 `life-kb` 目录里：

```powershell
node scripts/kb.mjs list --domain photo          # 查
node scripts/kb.mjs show photo.styling.wardrobe.styles
node scripts/kb.mjs search 贝雷帽

node scripts/kb.mjs new travel.itinerary.kyoto-3day --title "京都三日" --type list --tags 行程,京都
node scripts/kb.mjs set photo.styling.wardrobe.styles --status published --tags 服装,风格
node scripts/kb.mjs rm photo.styling.demo-test --yes

node scripts/kb.mjs validate                     # 校验（duplicate id、字段、type…）
node scripts/kb.mjs stats                        # 每个 domain / section 计数
node scripts/kb.mjs export                       # → exports/full-overview.txt
node scripts/kb.mjs export --out public/full-overview.txt
node scripts/kb.mjs taxonomy                     # 列出 domain / section
```

> `new` 会自动：按 id 前缀找 domain/section 名称、生成文件、分配 order、写日期与 v1。
> 正文用任意编辑器改 `.md` 的 body（VS Code / Obsidian 都行）。
> `set` 只改 frontmatter 字段，会把 `version` +1 并刷新 `updated_at`。

## 时间模块（time）

- 8 个 section：总览 / 校历 / 假期 / 学业节点 / 关键考试 / 升学求职 / 个人节点 / 计划与复盘
- 一个事件一个 block；报名 / 笔试 / 出分 / 面试等放进 `meta.phases`
- `meta` 字段（详见 `schema/time-meta.schema.json`）：
  `kind` · `start` · `end` · `date_text` · `precision` · `term` · `certainty` · `source` · `verified_at` · `remind` · `priority` · `next_action` · `phases`
- `certainty`: `official`（官方校历）/ `tentative`（待公告）/ `estimated`（预估）
- 校历来源：广东工业大学教务处《2026-2027 学年度教学日历》
  https://jwc.gdut.edu.cn/info/1199/4396.htm
- 时间线页：https://sincuyang.github.io/life-kb/time/

### 时间线页的交互（v1）

- **关键倒计时**：考研初试 / 国考 / 广东省考 / 寒假 / 春季学期 / 暑假，按设备当天实时计算；已过显示「已过 N 天」
- **今天 / 未来 7 天 / 未来 30 天**：点 tab 切换，窗口 = 与 [今天, 今天+N] 有交集的事件（含进行中）
- **大四时间轴**：按 2026-2027 学年切成 大四上 / 寒假 / 大四下 / 暑假 四段
- **筛选**：全部 / 假期 / 考试 / 毕业论文（显示 N / 63）
- **P0 红色**：倒计时卡、agenda 事件、时间轴、目录里的 P0 都有红色边/徽标
- **一键导出 .ics**：`public/time.ics`（25 个带日期事件；P0 有提前 7 天 + 1 天闹钟，P1 提前 1 天）
  → https://sincuyang.github.io/life-kb/time.ics
- 生成脚本：`scripts/time-events.mjs`（事件展开 / 分类 / 学期分桶 / ICS）+ `scripts/build_time_ics.mjs`
- `npm run build` 会先跑 `prebuild` 自动生成 `public/time.ics`；也可 `npm run time:ics` 单独跑
- 数据更新：`scripts/gen_time_blocks.py` 生成 63 个时间块（2027 放假与考研/国考/省考日期已写入）

### 新增一个分类（domain / section）

编辑 `schema/taxonomy.json`，在 `domains` 里加：

```json
{ "slug": "travel", "name": "旅行", "sections": [ { "slug": "itinerary", "name": "行程" } ] }
```

然后直接 `kb new travel.itinerary.xxx` 即可。**以后加分类不用动网页代码。**

## 4. 构建 & 发布

```powershell
npm install
node scripts/kb.mjs validate
node scripts/kb.mjs export --out public/full-overview.txt
npm run build                  # dist/：480 页（旧 471 页 + 9 个 2.0 页面）
# 发布：把 dist 内容同步到 docs/ 后 push（GitHub Pages 从 docs/ 发布）
robocopy dist docs /MIR
git add -A; git commit -m "..."; git push
```

- 构建产物必须包含 `docs/.nojekyll`（否则 GitHub Pages 的 Jekyll 会吞掉 `_astro/`）
- `astro.config.mjs` 的 `base: '/life-kb/'`；如果改仓库名要同步改这里
- 预览：`node node_modules/astro/astro.js preview --host 127.0.0.1 --port 4322` → http://127.0.0.1:4322/life-kb/

## 5. 路线

- Phase 1 ✅ 内容模型 + Git 文件 + CLI + Astro 预览站（本仓库当前的样子）
- Phase 2 继续填 `social / travel / food / shopping / learning / life` 的 block
- Phase 3 需要手机上直接增删改时：加 PocketBase（SQLite + 自带 Admin 后台 + REST），
  把 `.md` 用脚本导进去，Astro 改为读 API
- Phase 4 App：PWA → Capacitor 包 APK（复用这个站点，不重写 UI）
- **Life-KB 2.0 ✅**：新增 `/dashboard/` 与 `/tasks/` `/timeline/` `/me/*`；旧知识库、`/time/`、block 详情保持不动。
