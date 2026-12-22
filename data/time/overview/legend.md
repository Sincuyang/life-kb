---
id: time.overview.legend
domain: 时间
domain_slug: time
section: 总览
section_slug: overview
type: table
title: 字段图例（时间块 meta）
tags:
- 总览
- 字段
status: published
version: 1
order: 3
created_at: '2026-12-22'
updated_at: '2026-12-22'
source: life-kb-time-seed
---

| 字段 | 可选值 | 意思 |
|---|---|---|
| kind | anchor / term / period / timepoint / recurring / milestone | 锚点 / 学期 / 区间 / 时点 / 周期 / 里程碑 |
| certainty | official / tentative / estimated | 官方已定 / 待定 / 预估 |
| priority | P0 / P1 / P2 | 硬截止 / 重要 / 了解即可 |
| precision | exact / month / range / estimated | 精确日 / 月 / 区间 / 预估 |
| remind | `[30, 7, 1]` | 提前几天提醒 |
| phases | `[{name, date_text, start, end, …}]` | 同一事件的多个时间点 |
| next_action | 一句话 | 你现在要做的下一步 |
| verified_at | 日期 | 哪天核对的来源 |
