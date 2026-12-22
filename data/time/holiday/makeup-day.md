---
id: time.holiday.makeup-day
domain: 时间
domain_slug: time
section: 假期
section_slug: holiday
type: list
title: 调休 / 补课 / 值班
tags:
- 假期
- 调休
status: published
version: 1
order: 20
created_at: '2026-12-22'
updated_at: '2026-12-22'
source: life-kb-time-seed
meta:
  kind: period
  certainty: tentative
  audience:
  - 广东工业大学 2023级 计算机科学与技术
  verified_at: '2026-12-22'
  date_text: 以学校调休 / 补课通知为准
  source: 学校教务处 / 学院通知
  remind:
  - 14
  - 3
  priority: P2
  next_action: 看到调课通知就立刻记进日历
---

- 节假日连休后，周末可能需要补课 / 上班。
- 调休日期以学校教务处、学院通知为准；不要只按“星期一至星期五”排课。
- 记录方法：在对应假期 block 的 `meta.phases` 里加一条「补课」；或单独新建 `time.holiday.makeup-YYYYMMDD`。
- 提前在手机日历上标出补课日。
