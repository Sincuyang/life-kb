# -*- coding: utf-8 -*-
"""Migrate photo-styling-guide content into life-kb block files (Markdown + YAML frontmatter)."""
import json
from pathlib import Path
import yaml

WS = Path(r"C:\Users\34718\Documents\deepseek-harness\default-workspace")
SRC = WS / "photo-styling-guide" / "src" / "data"
OUT = WS / "life-kb" / "data" / "photo" / "styling"
OUT.mkdir(parents=True, exist_ok=True)

guide = json.loads((SRC / "guide.json").read_text(encoding="utf-8"))
acc = json.loads((SRC / "accessories.json").read_text(encoding="utf-8"))
shops = json.loads((SRC / "shops.json").read_text(encoding="utf-8"))
roles = json.loads((SRC / "roles.json").read_text(encoding="utf-8"))

DATE = "2026-12-22"
BLOCKS = []


def add(suffix, typ, title, tags, body):
    BLOCKS.append(dict(suffix=suffix, type=typ, title=title, tags=tags, body=body.strip()))


def fence(lines):
    return "```text\n" + "\n".join(lines) + "\n```"


# ---------------- overview ----------------
add("overview.workflow", "steps", "使用流程（7 步）", ["总览", "流程"],
    "\n".join(f"{i}. {w}" for i, w in enumerate(guide["workflow"], 1)))
add("overview.diagram", "text", "服化道总图", ["总览", "结构"], fence(guide["overview"]["diagram"]))
add("overview.notes", "list", "三条线要互相呼应", ["总览", "原则"],
    "\n".join("- " + n for n in guide["overview"]["notes"]))

# ---------------- wardrobe ----------------
wd = guide["wardrobe"]
cat_lines = [f"- **{c['label']}**：" + " · ".join(c["items"]) for c in wd["categories"]]
add("wardrobe.categories", "list", "服装品类", ["服装", "品类"], "\n".join(cat_lines))

st = ["| 风格 | 关键词 | 主色 | 常用材质 | 适拍光 |", "|---|---|---|---|---|"]
for s in wd["styles"]:
    st.append(f"| {s['name']} | {s['kw']} | {s['color']} | {s['mat']} | {s['light']} |")
add("wardrobe.styles", "table", "12 种风格库", ["服装", "风格"], "\n".join(st))

cl = list(wd["colorRules"])
cl += ["", "**现成配色卡**"] + ["- " + p for p in wd["palettes"]]
add("wardrobe.colors", "list", "上镜配色公式", ["服装", "颜色"], "\n".join(cl))

add("wardrobe.materials", "list", "材质：光的性格", ["服装", "材质"],
    "\n".join("- " + m for m in wd["materials"]) + "\n\n> 注意：" + wd["materialsNote"])

add("wardrobe.silhouettes", "list", "廓形", ["服装", "廓形"],
    "\n".join("- " + x for x in wd["silhouettes"]) + "\n\n**规则**：" + wd["silhouetteRule"])

add("wardrobe.layers", "list", "层次与配件", ["服装", "层次"],
    "\n".join("- " + x for x in wd["layers"]))

add("wardrobe.pose-match", "list", "和姿势 / 镜头的匹配", ["服装", "姿势"],
    "\n".join("- " + x for x in wd["poseMatch"]))

# ---------------- accessories ----------------
add("accessories.rules", "list", "佩戴规则", ["配饰", "规则"],
    "\n".join("- " + r for r in acc["rules"]))
for g in acc["groups"]:
    lines = []
    for it in g["items"]:
        lines.append(f"- **{it['label']}**：" + " · ".join(it["names"]))
    add("accessories." + g["id"], "list", g["title"], ["配饰", g["title"]], "\n".join(lines))

# ---------------- makeup ----------------
mk = guide["makeup"]
add("makeup.male", "steps", "男生素颜妆 6 步", ["妆发", "男生"],
    "**流程**：" + mk["maleFlow"] + "\n\n**要点**\n" + "\n".join("- " + n for n in mk["maleNotes"]))
add("makeup.female", "steps", "女生妆面结构", ["妆发", "女生"],
    "**流程**：" + mk["femaleFlow"] + "\n\n**要点**\n" + "\n".join("- " + n for n in mk["femaleNotes"]))
hair = ["**男生**：" + " · ".join(mk["hairMale"]),
        "", "**女生**：" + " · ".join(mk["hairFemale"]), "", "**按脸型 / 发量**"]
hair += ["- " + x for x in mk["hairFace"]]
add("makeup.hair", "list", "发型库（按脸型配）", ["妆发", "发型"], "\n".join(hair))
add("makeup.hair-steps", "steps", "头发造型步骤", ["妆发", "发型"],
    "\n".join(f"{i}. {s}" for i, s in enumerate(mk["hairSteps"], 1)))
add("makeup.details", "list", "细节（最容易被忽略）", ["妆发", "细节"],
    "\n".join("- " + x for x in mk["details"]))
add("makeup.kit", "list", "补妆包", ["妆发", "补妆"], " · ".join(mk["kit"]))
add("makeup.light", "list", "妆 × 光", ["妆发", "用光"],
    "\n".join("- " + x for x in mk["lightNotes"]))

# ---------------- props ----------------
pr = guide["props"]
add("props.handheld", "list", "手持 / 互动型道具", ["道具", "手持"],
    "\n".join("- " + x for x in pr["handheld"]))
add("props.furniture", "list", "家具 / 身体支撑型", ["道具", "家具"],
    " · ".join(pr["furniture"]))
add("props.scenes", "list", "场景 / 环境库", ["道具", "场景"],
    "\n".join("- " + x for x in pr["scenes"]))
qt = ["| 道具 | 姿势 | 画面效果 |", "|---|---|---|"]
for r in pr["quickTable"]:
    qt.append(f"| {r['prop']} | {r['pose']} | {r['effect']} |")
add("props.quick-table", "table", "常见道具 → 姿势 → 画面效果", ["道具", "速查"], "\n".join(qt))
add("props.light", "list", "光影类道具", ["道具", "光影"],
    "\n".join("- " + x for x in pr["lightProps"]))
add("props.seasonal", "list", "氛围 / 季节 / 节庆", ["道具", "季节"],
    "\n".join("- " + x for x in pr["seasonal"]))
add("props.principles", "list", "选道具 5 原则", ["道具", "原则"],
    "\n".join("- " + x for x in pr["principles"]))
add("props.background", "list", "背景管理 / 置景", ["道具", "置景"],
    "\n".join("- " + x for x in pr["background"]))

# ---------------- shops ----------------
for g in shops["groups"]:
    rows = ["| 编号 | 店类 | 最出片的点位 | 适配风格 |", "|---|---|---|---|"]
    for s in g["shops"]:
        rows.append(f"| {s['no']:02d} | {s['name']} | {s['points']} | {s['styles']} |")
    add("shops." + g["id"], "table", g["title"], ["店铺", "场景"], "\n".join(rows))
add("shops.tips", "list", "进店前的 5 个问题", ["店铺", "礼仪"],
    "\n".join("- " + t for t in shops["tips"]))

# ---------------- lights / lens ----------------
lt = ["| 光线 | 时间 | 适合服化道 / 关键词 |", "|---|---|---|"]
for r in guide["lights"]["lightRows"]:
    lt.append(f"| {r['kind']} | {r['time']} | {r['fit']} |")
add("lights.table", "table", "搭配与光线的对应表", ["用光", "光线"], "\n".join(lt))

lens_lines = []
for r in guide["lights"]["lensRows"]:
    if r["effect"]:
        lens_lines.append(f"- **{r['focal']}**：{r['effect']}")
    else:
        lens_lines.append(f"- **{r['focal']}**")
add("lights.lens", "list", "镜头 / 焦距 × 造型", ["镜头", "焦距"], "\n".join(lens_lines))

# ---------------- plan ----------------
add("plan.person-card", "list", "人物档案卡（拍前先填）", ["方案卡", "人物"],
    "\n".join("- " + f for f in guide["plan"]["personFields"]))
add("plan.template", "template", "拍摄方案卡 v2 模板字段", ["方案卡", "模板"],
    "\n".join("- " + f for f in guide["plan"]["cardFields"]))
for i, ex in enumerate(guide["plan"]["examples"], 1):
    lines = [
        f"- **人物**：{ex['person']}",
        f"- **场景**：{ex.get('scene', '')}",
        f"- **服**：{ex['wear']}",
        f"- **化**：{ex['makeup']}",
        f"- **道**：{ex['props']}",
        f"- **光**：{ex['light']}",
        f"- **色**：{ex['color']}",
        f"- **姿**：{ex['poses']}",
    ]
    add(f"plan.example-{i}", "template", f"示例{ex['no']} {ex['name']}", ["方案卡", "示例"], "\n".join(lines))

# ---------------- roles ----------------
for r in roles:
    lines = [
        f"- **人物**：{r['person']}",
        f"- **服**：{r['wear']}",
        f"- **化**：{r['makeup']}",
        f"- **道**：{r['props']}",
        f"- **场景**：{r['scene']}",
        f"- **光**：{r['light']}",
        f"- **色**：{r['color']}",
        f"- **姿**：{r['poses']}",
    ]
    tags = list(r["tags"]) + ["角色"]
    add("roles." + r["id"], "list", f"{r['no']} {r['title']}", tags, "\n".join(lines))

# ---------------- checklist / mnemonic ----------------
ck = guide["checklist"]
cl_lines = ["### 行前 · 前一晚"] + ["- [ ] " + x for x in ck["eve"]]
cl_lines += ["", "### 现场 · 按顺序"] + ["- [ ] " + x for x in ck["onsite"]]
cl_lines += ["", "### 包里常备"] + ["- [ ] " + x for x in ck["pack"]]
add("checklist", "checklist", "出门前清单（按 服 / 化 / 道）", ["清单", "拍摄前"],
    "\n".join(cl_lines))
add("mnemonic", "quote", "一句话记忆", ["总览", "口诀"], "> " + guide["mnemonic"])

# ---------------- write files ----------------
for i, b in enumerate(BLOCKS):
    suffix = b["suffix"]
    bid = "photo.styling." + suffix
    fname = suffix.replace(".", "-") + ".md"
    meta = {
        "id": bid,
        "domain": "摄影",
        "domain_slug": "photo",
        "section": "服化道",
        "section_slug": "styling",
        "type": b["type"],
        "title": b["title"],
        "tags": b["tags"],
        "status": "published",
        "version": 1,
        "order": i,
        "created_at": DATE,
        "updated_at": DATE,
        "source": "photo-styling-guide",
    }
    fm = yaml.safe_dump(meta, allow_unicode=True, sort_keys=False, width=1000).strip()
    text = "---\n" + fm + "\n---\n\n" + b["body"] + "\n"
    (OUT / fname).write_text(text, encoding="utf-8")

print("wrote", len(BLOCKS), "blocks to", OUT)
from collections import Counter
print(Counter(b["type"] for b in BLOCKS))
print("last:", "photo.styling." + BLOCKS[-1]["suffix"])
