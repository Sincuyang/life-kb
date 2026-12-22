#!/usr/bin/env node
/**
 * life-kb CLI — 查 / 增 / 改 / 删 / 校验 / 导出
 *   node scripts/kb.mjs <command> [args] [--flags]
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {
  ROOT, DATA_DIR, EXPORT_DIR, BLOCK_TYPES, STATUSES,
  loadBlocks, loadTaxonomy, validateBlocks, groupBlocks, exportText,
  stringifyBlock, today
} from './kb-lib.mjs';

function parseArgs(args) {
  const pos = [];
  const opt = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const kv = a.slice(2);
      if (kv.includes('=')) {
        const [k, ...v] = kv.split('=');
        opt[k] = v.join('=');
      } else if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
        opt[kv] = args[++i];
      } else {
        opt[kv] = true;
      }
    } else pos.push(a);
  }
  return { pos, opt };
}

const HELP = `life-kb CLI

用法（在 life-kb 目录）:
  node scripts/kb.mjs list [--domain photo] [--section styling] [--type list]
  node scripts/kb.mjs show <id>
  node scripts/kb.mjs search <关键词>
  node scripts/kb.mjs new <id> [--title "标题"] [--type list] [--tags a,b] [--status draft]
  node scripts/kb.mjs set <id> [--title "标题"] [--type table] [--tags a,b] [--status published]
  node scripts/kb.mjs rm <id> --yes
  node scripts/kb.mjs validate
  node scripts/kb.mjs stats
  node scripts/kb.mjs export [--out exports/full-overview.txt]
  node scripts/kb.mjs taxonomy

id 规则: <domain_slug>.<section_slug>.<slug>  (例: travel.itinerary.kyoto-3day)
新增 block 文件: data/<domain_slug>/<section_slug>/<slug>.md`;

function cmdList(pos, opt) {
  let bs = loadBlocks({ includeArchived: !!opt.all });
  if (opt.domain) bs = bs.filter((b) => b.domain_slug === opt.domain || b.domain === opt.domain);
  if (opt.section) bs = bs.filter((b) => b.section_slug === opt.section || b.section === opt.section);
  if (opt.type) bs = bs.filter((b) => b.type === opt.type);
  for (const b of bs) console.log(`${b.id}\t${b.type}\t${b.title}`);
  console.log(`\n${bs.length} blocks`);
}

function findOne(id) {
  const bs = loadBlocks({ includeArchived: true });
  const b = bs.find((x) => x.id === id) || bs.find((x) => x.id.startsWith(id + '.'));
  if (!b) { console.error(`not found: ${id}`); process.exit(1); }
  return b;
}

function cmdShow(id) {
  const b = findOne(id);
  console.log(`${b.title}  [${b.type}]  ${b.id}`);
  console.log(`${b.domain} › ${b.section} · v${b.version} · ${b.status} · updated ${b.updated_at}`);
  console.log('tags: ' + (b.tags || []).join(', '));
  console.log('file: ' + b.file);
  console.log('-'.repeat(64));
  console.log(b.body);
}

function cmdSearch(q) {
  if (!q) { console.error('usage: kb search <关键词>'); process.exit(1); }
  const qq = q.toLowerCase();
  const bs = loadBlocks().filter((b) =>
    [b.id, b.title, b.domain, b.section, (b.tags || []).join(' '), b.body].join(' ').toLowerCase().includes(qq)
  );
  for (const b of bs) console.log(`${b.id}\t${b.type}\t${b.title}`);
  console.log(`\n${bs.length} matches for "${q}"`);
}

function cmdNew(pos, opt) {
  const id = pos[0];
  if (!id) { console.error('usage: kb new <id> [--title ...] [--type list] [--tags a,b]'); process.exit(1); }
  if (!/^[a-z0-9]+(\.[a-z0-9-]+)+$/.test(id)) { console.error(`bad id: ${id} (use lowercase + dots, e.g. travel.itinerary.kyoto-3day)`); process.exit(1); }
  if (loadBlocks({ includeArchived: true }).some((b) => b.id === id)) { console.error(`id already exists: ${id}`); process.exit(1); }

  const tax = loadTaxonomy();
  const parts = id.split('.');
  const domain_slug = parts[0];
  const section_slug = parts[1];
  const dom = tax.domains.find((d) => d.slug === domain_slug);
  if (!dom) { console.error(`unknown domain_slug "${domain_slug}". Add it in schema/taxonomy.json first.`); process.exit(1); }
  const sec = (dom.sections || []).find((s) => s.slug === section_slug);
  if (!sec) { console.error(`unknown section_slug "${section_slug}" in domain "${domain_slug}". Add it in schema/taxonomy.json first.`); process.exit(1); }

  const type = opt.type || 'list';
  if (!BLOCK_TYPES.includes(type)) { console.error(`invalid --type; choose one of: ${BLOCK_TYPES.join(', ')}`); process.exit(1); }
  const status = opt.status || 'draft';
  if (!STATUSES.includes(status)) { console.error(`invalid --status; choose one of: ${STATUSES.join(', ')}`); process.exit(1); }
  const title = opt.title || `新 block — ${parts.slice(2).join('.')}`;
  const tags = opt.tags ? String(opt.tags).split(',').map((s) => s.trim()).filter(Boolean) : [];
  const all = loadBlocks({ includeArchived: true });
  const maxOrder = all.reduce((m, b) => Math.max(m, Number(b.order) || 0), 0);

  const slug = parts.slice(2).join('-');
  const dir = path.join(DATA_DIR, domain_slug, section_slug);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, slug + '.md');

  const meta = {
    id, domain: dom.name, domain_slug, section: sec.name, section_slug,
    type, title, tags, status, version: 1, order: maxOrder + 1,
    created_at: today(), updated_at: today(),
  };
  fs.writeFileSync(file, stringifyBlock(meta, '\n（在这里写内容）\n'), 'utf8');
  console.log('created ' + path.relative(ROOT, file));
  console.log('edit it, then run: node scripts/kb.mjs validate');
}

function cmdSet(pos, opt) {
  const id = pos[0];
  const b = findOne(id);
  const allowed = ['title', 'type', 'status', 'tags', 'section', 'section_slug', 'domain', 'domain_slug', 'order'];
  const changes = [];
  for (const k of allowed) {
    if (opt[k] === undefined) continue;
    if (k === 'tags') b.tags = String(opt[k]).split(',').map((s) => s.trim()).filter(Boolean);
    else if (k === 'order') b.order = Number(opt[k]);
    else if (k === 'type' && !BLOCK_TYPES.includes(opt[k])) { console.error(`invalid type ${opt[k]}`); process.exit(1); }
    else if (k === 'status' && !STATUSES.includes(opt[k])) { console.error(`invalid status ${opt[k]}`); process.exit(1); }
    else b[k] = opt[k];
    changes.push(k);
  }
  if (!changes.length) { console.error('no changes. flags: --title --type --status --tags'); process.exit(1); }
  b.version = (Number(b.version) || 1) + 1;
  b.updated_at = today();
  const { body, file, rel, ...meta } = b;
  fs.writeFileSync(file, stringifyBlock(meta, body), 'utf8');
  console.log('updated ' + id + ' (' + changes.join(', ') + ') → ' + path.relative(ROOT, file));
}

function cmdRm(pos, opt) {
  const id = pos[0];
  if (!id) { console.error('usage: kb rm <id> --yes'); process.exit(1); }
  const b = findOne(id);
  if (!opt.yes) { console.error(`refusing to delete ${b.id} — add --yes to confirm: node scripts/kb.mjs rm ${b.id} --yes`); process.exit(1); }
  fs.unlinkSync(b.file);
  console.log('removed ' + b.id + ' (' + path.relative(ROOT, b.file) + ')');
}

function cmdValidate() {
  const all = loadBlocks({ includeArchived: true });
  const { errors, warnings } = validateBlocks(all);
  for (const e of errors) console.log('ERROR  ' + e);
  for (const w of warnings) console.log('warn   ' + w);
  const types = {};
  for (const b of all) types[b.type] = (types[b.type] || 0) + 1;
  console.log(`\nvalidated ${all.length} blocks — ${errors.length} error(s), ${warnings.length} warning(s)`);
  console.log('types: ' + Object.entries(types).map(([k, v]) => `${k} ${v}`).join(' · '));
  if (errors.length) process.exit(1);
}

function cmdStats() {
  const bs = loadBlocks({ includeArchived: true });
  const groups = groupBlocks(bs);
  console.log('life-kb · ' + bs.length + ' blocks');
  for (const d of groups) {
    console.log(`\n${d.name} (${d.slug}) — ${d.blocks.length}`);
    for (const s of d.sections) console.log(`  ├ ${s.name} (${s.slug}) ${s.blocks.length}`);
  }
  const types = {};
  for (const b of bs) types[b.type] = (types[b.type] || 0) + 1;
  console.log('\ntypes: ' + JSON.stringify(types));
}

function cmdExport(pos, opt) {
  const out = path.resolve(ROOT, opt.out || path.join('exports', 'full-overview.txt'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const bs = loadBlocks();
  const text = exportText(bs);
  fs.writeFileSync(out, text, 'utf8');
  console.log(`exported ${bs.length} blocks → ${path.relative(ROOT, out)} (${text.length} chars)`);
}

function cmdTaxonomy() {
  const t = loadTaxonomy();
  for (const d of t.domains) {
    console.log(`${d.slug} · ${d.name} — ${(d.sections || []).map((s) => s.slug + ':' + s.name).join(' | ')}`);
  }
}

const cmd = process.argv[2] || 'help';
const { pos, opt } = parseArgs(process.argv.slice(3));

switch (cmd) {
  case 'list': cmdList(pos, opt); break;
  case 'show': cmdShow(pos[0]); break;
  case 'search': cmdSearch(pos[0]); break;
  case 'new': cmdNew(pos, opt); break;
  case 'set': cmdSet(pos, opt); break;
  case 'rm': cmdRm(pos, opt); break;
  case 'validate': cmdValidate(); break;
  case 'stats': cmdStats(); break;
  case 'export': cmdExport(pos, opt); break;
  case 'taxonomy': cmdTaxonomy(); break;
  case 'help': case '--help': case '-h': console.log(HELP); break;
  default: console.error(`unknown command: ${cmd}\n`); console.log(HELP); process.exit(1);
}
