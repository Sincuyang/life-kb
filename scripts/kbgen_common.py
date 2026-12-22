# -*- coding: utf-8 -*-
"""Shared writer for seeded life-kb domains."""
import json
from pathlib import Path
import yaml

ROOT = Path(r"C:\Users\34718\Documents\deepseek-harness\default-workspace\life-kb")
DATA = ROOT / "data"
DATE = "2026-12-22"


def write_blocks(domain_slug, blocks):
    """blocks: list of dict(section_slug, suffix, type, title, tags, body)."""
    tax = json.loads((ROOT / "schema" / "taxonomy.json").read_text(encoding="utf-8"))
    dom = next(d for d in tax["domains"] if d["slug"] == domain_slug)
    secs = {s["slug"]: s["name"] for s in dom["sections"]}
    written = 0
    for i, b in enumerate(blocks):
        sec = b["section_slug"]
        assert sec in secs, f"section {sec} not in taxonomy for {domain_slug}"
        bid = f"{domain_slug}.{sec}.{b['suffix']}"
        outdir = DATA / domain_slug / sec
        outdir.mkdir(parents=True, exist_ok=True)
        fname = b["suffix"].replace(".", "-") + ".md"
        meta = {
            "id": bid,
            "domain": dom["name"],
            "domain_slug": domain_slug,
            "section": secs[sec],
            "section_slug": sec,
            "type": b["type"],
            "title": b["title"],
            "tags": b.get("tags", []),
            "status": "published",
            "version": 1,
            "order": i,
            "created_at": DATE,
            "updated_at": DATE,
            "source": b.get("source", "life-kb-seed"),
        }
        if b.get("meta"):
            meta["meta"] = b["meta"]
        text = "---\n" + yaml.safe_dump(meta, allow_unicode=True, sort_keys=False, width=1000).strip() + "\n---\n\n" + b["body"].strip() + "\n"
        (outdir / fname).write_text(text, encoding="utf-8")
        written += 1
    print(f"{domain_slug}: wrote {written} blocks")
    return written
