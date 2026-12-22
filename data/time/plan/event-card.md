---
id: time.plan.event-card
domain: 时间
domain_slug: time
section: 计划与复盘
section_slug: plan
type: template
title: 新增时间块模板（复制用）
tags:
- 时间
- 模板
status: published
version: 1
order: 60
created_at: '2026-12-22'
updated_at: '2026-12-22'
source: life-kb-time-seed
---

```
id: time.<section>.<slug>
type: list | table | template | checklist
title:
tags: [时间]
meta:
  kind: anchor | term | period | timepoint | recurring | milestone
  start: 2027-XX-XX
  end: 2027-XX-XX
  date_text: "…"
  precision: exact | month | range | estimated
  term: 2026-2027-1
  certainty: official | tentative | estimated
  source: "官网 URL"
  verified_at: 2026-12-22
  remind: [30, 7, 1]
  priority: P0 | P1 | P2
  next_action: "下一步"
  phases:
    - name: "报名"
      date_text: "9 月"
```

填完 → `node scripts/kb.mjs validate` → 更新 `public/full-overview.txt` → build → push。
