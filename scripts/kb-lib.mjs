import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT =
  fs.existsSync(path.join(process.cwd(), 'schema', 'taxonomy.json'))
    ? process.cwd()
    : path.resolve(HERE, '..');
export const DATA_DIR = path.join(ROOT, 'data');
export const EXPORT_DIR = path.join(ROOT, 'exports');

export const BLOCK_TYPES = ['text', 'list', 'steps', 'table', 'checklist', 'template', 'link', 'quote'];
export const STATUSES = ['draft', 'published', 'archived'];
export const REQUIRED = ['id', 'domain', 'domain_slug', 'section', 'section_slug', 'type', 'title', 'tags', 'status', 'version', 'created_at', 'updated_at'];
export const TIME_KINDS = ['anchor', 'term', 'period', 'timepoint', 'recurring', 'milestone'];
export const TIME_CERTAINTY = ['official', 'tentative', 'estimated'];
export const TIME_PRECISIONS = ['exact', 'month', 'range', 'estimated'];
export const TIME_PRIORITIES = ['P0', 'P1', 'P2'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function loadTaxonomy() {
  const p = path.join(ROOT, 'schema', 'taxonomy.json');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name.startsWith('.')) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.toLowerCase().endsWith('.md') && !/^README/i.test(ent.name)) out.push(p);
  }
  return out;
}

/** Parse one .md file with YAML frontmatter → { ...frontmatter, body, file, rel } */
export function parseBlockFile(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`missing YAML frontmatter: ${path.relative(ROOT, file)}`);
  const data = YAML.parse(m[1]) || {};
  return { ...data, body: m[2].trim(), file, rel: path.relative(ROOT, file).replaceAll('\\', '/') };
}

/** Load all blocks, sorted by taxonomy order then frontmatter.order. */
export function loadBlocks({ includeArchived = false } = {}) {
  const blocks = walk(DATA_DIR).map(parseBlockFile);
  const tax = loadTaxonomy();
  const domOrder = new Map(tax.domains.map((d, i) => [d.slug, i]));
  const secOrder = new Map();
  for (const d of tax.domains) for (const s of d.sections || []) secOrder.set(d.slug + '/' + s.slug, s ? d.sections.indexOf(s) : 0);

  const out = blocks.filter((b) => includeArchived || b.status !== 'archived');
  out.sort((a, b) => {
    const da = domOrder.has(a.domain_slug) ? domOrder.get(a.domain_slug) : 999;
    const db = domOrder.has(b.domain_slug) ? domOrder.get(b.domain_slug) : 999;
    if (da !== db) return da - db;
    const sa = secOrder.get(a.domain_slug + '/' + a.section_slug) ?? 999;
    const sb = secOrder.get(b.domain_slug + '/' + b.section_slug) ?? 999;
    if (sa !== sb) return sa - sb;
    const oa = typeof a.order === 'number' ? a.order : 999999;
    const ob = typeof b.order === 'number' ? b.order : 999999;
    if (oa !== ob) return oa - ob;
    return String(a.id).localeCompare(String(b.id));
  });
  return out;
}

export function stringifyBlock(data, body) {
  const fm = YAML.stringify(data, { lineWidth: 0 }).trimEnd();
  return `---\n${fm}\n---\n\n${String(body).trim()}\n`;
}

export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Return { errors, warnings } for a set of blocks. */
export function validateBlocks(blocks) {
  const tax = loadTaxonomy();
  const domSlugs = new Set(tax.domains.map((d) => d.slug));
  const sections = new Map();
  for (const d of tax.domains) for (const s of d.sections || []) sections.set(d.slug + '/' + s.slug, s);
  const errors = [];
  const warnings = [];
  const seen = new Map();

  blocks.forEach((b) => {
    const label = b.rel || b.id || '(unknown)';
    for (const r of REQUIRED) if (b[r] === undefined || b[r] === null || b[r] === '') errors.push(`${label}: missing required field "${r}"`);
    if (b.id) {
      if (!/^[a-z0-9]+(\.[a-z0-9-]+)+$/.test(b.id)) errors.push(`${label}: id does not match ^[a-z0-9]+(\\.[a-z0-9-]+)+$ → ${b.id}`);
      if (seen.has(b.id)) errors.push(`duplicate id: ${b.id} (${seen.get(b.id)} ↔ ${label})`);
      else seen.set(b.id, label);
      if (b.domain_slug && !b.id.startsWith(b.domain_slug + '.')) warnings.push(`${label}: id does not start with domain_slug (${b.domain_slug}).`);
    }
    if (!BLOCK_TYPES.includes(b.type)) errors.push(`${label}: invalid type "${b.type}"`);
    if (!STATUSES.includes(b.status)) errors.push(`${label}: invalid status "${b.status}"`);
    if (!Array.isArray(b.tags)) errors.push(`${label}: tags must be an array`);
    if (!Number.isInteger(b.version) || b.version < 1) errors.push(`${label}: version must be an integer ≥ 1`);
    for (const f of ['created_at', 'updated_at']) if (b[f] && !/^\d{4}-\d{2}-\d{2}$/.test(String(b[f]))) errors.push(`${label}: ${f} must be YYYY-MM-DD`);
    if (b.domain_slug && !domSlugs.has(b.domain_slug)) errors.push(`${label}: domain_slug "${b.domain_slug}" not in schema/taxonomy.json`);
    if (b.domain_slug && b.section_slug && !sections.has(b.domain_slug + '/' + b.section_slug)) warnings.push(`${label}: section_slug "${b.section_slug}" not in taxonomy (domain ${b.domain_slug})`);
    if (!String(b.body || '').trim()) errors.push(`${label}: body is empty`);

    // ---- time domain: meta validation (only for blocks that carry meta) ----
    if (b.domain_slug === 'time' && b.meta && typeof b.meta === 'object') {
      const m = b.meta;
      for (const k of ['kind', 'certainty', 'source', 'verified_at']) {
        if (!m[k]) errors.push(`${label}: time meta missing "${k}"`);
      }
      if (m.kind && !TIME_KINDS.includes(m.kind)) errors.push(`${label}: invalid time meta.kind "${m.kind}"`);
      if (m.certainty && !TIME_CERTAINTY.includes(m.certainty)) errors.push(`${label}: invalid time meta.certainty "${m.certainty}"`);
      if (m.precision && !TIME_PRECISIONS.includes(m.precision)) errors.push(`${label}: invalid time meta.precision "${m.precision}"`);
      if (m.priority && !TIME_PRIORITIES.includes(m.priority)) errors.push(`${label}: invalid time meta.priority "${m.priority}"`);
      for (const f of ['start', 'end', 'verified_at']) {
        if (m[f] && !ISO_DATE.test(String(m[f]).slice(0, 10))) errors.push(`${label}: time meta.${f} must start with YYYY-MM-DD`);
      }
      if (m.start && m.end && String(m.start).slice(0, 10) > String(m.end).slice(0, 10)) errors.push(`${label}: time meta.start is after end`);
      if (m.verified_at && ISO_DATE.test(String(m.verified_at)) && String(m.verified_at) > today()) warnings.push(`${label}: verified_at is in the future`);
      if (m.remind !== undefined && !(Array.isArray(m.remind) && m.remind.every((x) => Number.isInteger(x) && x >= 0))) errors.push(`${label}: time meta.remind must be an array of non-negative integers`);
      if (m.phases !== undefined) {
        if (!Array.isArray(m.phases)) errors.push(`${label}: time meta.phases must be an array`);
        else m.phases.forEach((p, i) => {
          if (!p || !p.name) errors.push(`${label}: phases[${i}] missing name`);
          for (const f of ['start', 'end']) if (p && p[f] && !ISO_DATE.test(String(p[f]).slice(0, 10))) errors.push(`${label}: phases[${i}].${f} must start with YYYY-MM-DD`);
          if (p && p.start && p.end && String(p.start).slice(0, 10) > String(p.end).slice(0, 10)) errors.push(`${label}: phases[${i}].start is after end`);
        });
      }
      if (m.certainty === 'official' && !/^https?:\/\//.test(String(m.source || '')) && !m.source) errors.push(`${label}: official time meta needs a source`);
    }
  });
  return { errors, warnings };
}

/** Group blocks by domain → section, in taxonomy order. */
export function groupBlocks(blocks) {
  const tax = loadTaxonomy();
  const map = new Map();
  for (const d of tax.domains) {
    map.set(d.slug, { slug: d.slug, name: d.name, sections: [], blocks: [] });
  }
  for (const b of blocks) {
    if (!map.has(b.domain_slug)) map.set(b.domain_slug, { slug: b.domain_slug, name: b.domain || b.domain_slug, sections: [], blocks: [] });
    map.get(b.domain_slug).blocks.push(b);
  }
  for (const d of map.values()) {
    const secs = new Map();
    for (const b of d.blocks) {
      if (!secs.has(b.section_slug)) secs.set(b.section_slug, { slug: b.section_slug, name: b.section || b.section_slug, blocks: [] });
      secs.get(b.section_slug).blocks.push(b);
    }
    d.sections = [...secs.values()];
  }
  return [...map.values()];
}

/** Plain-text full export. */
export function exportText(blocks, opts = {}) {
  const lines = [];
  lines.push('Life-KB 全览导出 · ' + today());
  lines.push('共 ' + blocks.length + ' 个 block');
  lines.push('='.repeat(64));
  const groups = groupBlocks(blocks);
  for (const d of groups) {
    if (!d.blocks.length) continue;
    for (const s of d.sections) {
      lines.push('');
      lines.push('#'.repeat(64));
      lines.push(`# ${d.name} › ${s.name}  (${s.blocks.length})`);
      lines.push('#'.repeat(64));
      for (const b of s.blocks) {
        lines.push('');
        lines.push(`## [${b.type}] ${b.title}`);
        lines.push(`id: ${b.id}  ·  v${b.version}  ·  ${b.updated_at}  ·  ${b.status}`);
        if (b.tags && b.tags.length) lines.push('tags: ' + b.tags.join(', '));
        lines.push('-'.repeat(64));
        lines.push(b.body);
      }
    }
  }
  return lines.join('\n') + '\n';
}
