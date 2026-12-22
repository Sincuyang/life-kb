/**
 * Pure helpers for the time dashboard: turn time blocks → dated events,
 * classify them, build the 大四 semester timeline, and export .ics.
 */

export const CATEGORY_LABELS = { holiday: '假期', exam: '考试', thesis: '毕业论文', other: '其他' };

export const SEMESTER_BUCKETS = [
  { key: 't1', label: '大四上', sub: '2026 秋 · 08-28 注册 → 01-15', start: '2026-08-28', end: '2027-01-15' },
  { key: 'winter', label: '寒假', sub: '01-16 → 02-25', start: '2027-01-16', end: '2027-02-25' },
  { key: 't2', label: '大四下', sub: '2027 春 · 02-26 → 07-09', start: '2027-02-26', end: '2027-07-09' },
  { key: 'summer', label: '暑假', sub: '07-10 → 08-26', start: '2027-07-10', end: '2027-08-26' },
];

export function dayNum(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function addDays(iso, n) {
  const ms = Date.UTC(...iso.slice(0, 10).split('-').map((x, i) => (i === 1 ? Number(x) - 1 : Number(x)))) + n * 86400000;
  const d = new Date(ms);
  return d.toISOString().slice(0, 10);
}

export function overlapDays(aStart, aEnd, bStart, bEnd) {
  const lo = Math.max(dayNum(aStart), dayNum(bStart));
  const hi = Math.min(dayNum(aEnd || aStart), dayNum(bEnd || bStart));
  return Math.max(0, hi - lo + 1);
}

export function categoryOfBlock(b) {
  if (b.section_slug === 'holiday') return 'holiday';
  if (b.section_slug === 'exam') return 'exam';
  if ((b.title || '').includes('毕业论文') || /thesis/.test(b.id || '')) return 'thesis';
  return 'other';
}

/** One block → dated event(s). Phases with exact `start` become extra events. */
export function makeTimeEvents(blocks, base) {
  const out = [];
  // milestone.semester-start duplicates calendar.registration phases — keep only the latter.
  const skipPhases = new Set(['time.milestone.semester-start']);

  for (const b of blocks) {
    if (b.domain_slug !== 'time' || !b.meta) continue;
    const m = b.meta;
    const category = categoryOfBlock(b);
    const common = {
      blockId: b.id,
      href: `${base}block/${b.id}/`,
      category,
      categoryLabel: CATEGORY_LABELS[category],
      kind: m.kind,
      certainty: m.certainty,
      priority: m.priority || 'P2',
      next_action: m.next_action || '',
      source: m.source || '',
    };

    if (m.start) {
      out.push({
        ...common,
        id: b.id,
        title: b.title,
        start: m.start.slice(0, 10),
        end: (m.end || m.start).slice(0, 10),
        date_text: m.date_text || '',
      });
    }

    if (!skipPhases.has(b.id) && Array.isArray(m.phases)) {
      m.phases.forEach((p, i) => {
        if (!p.start) return;
        const ps = p.start.slice(0, 10);
        const pe = (p.end || p.start).slice(0, 10);
        // skip a phase identical to the block-level event (e.g. 初试/笔试)
        if (m.start && ps === m.start.slice(0, 10) && pe === (m.end || m.start).slice(0, 10)) return;
        out.push({
          ...common,
          id: `${b.id}--phase-${i}`,
          title: p.name ? `${b.title} · ${p.name}` : b.title,
          start: ps,
          end: pe,
          date_text: p.date_text || '',
        });
      });
    }
  }
  return out;
}

function bucketForRange(start, end) {
  let best = null;
  let bestDays = 0;
  for (const b of SEMESTER_BUCKETS) {
    const d = overlapDays(start, end || start, b.start, b.end);
    if (d > bestDays) { best = b.key; bestDays = d; }
  }
  return best;
}

function bucketsFromText(text) {
  const out = [];
  if (/大四上/.test(text)) out.push('t1');
  if (/大四下/.test(text)) out.push('t2');
  if (/寒假/.test(text)) out.push('winter');
  if (/暑假/.test(text)) out.push('summer');
  if (/毕业/.test(text) || /2027[-年]\s*0?6/.test(text)) out.push('t2');
  return [...new Set(out)];
}

/** 大四时间轴：dated events mapped by overlap + text-only blocks matched by date_text. */
export function makeSemesterTimeline(blocks, events, base = '/life-kb/') {
  const buckets = SEMESTER_BUCKETS.map((b) => ({ ...b, items: [] }));
  const byKey = Object.fromEntries(buckets.map((b) => [b.key, b]));
  const skipIds = new Set(['time.overview.anchor', 'time.calendar.overview', 'time.calendar.week-now']);
  const seen = new Set();

  for (const e of events) {
    if (skipIds.has(e.blockId) || e.kind === 'anchor') continue;
    const key = bucketForRange(e.start, e.end);
    if (!key) continue;
    const uid = key + '|' + e.id;
    if (seen.has(uid)) continue;
    seen.add(uid);
    byKey[key].items.push({
      id: e.id,
      blockId: e.blockId,
      title: e.title,
      dateLabel: e.date_text || (e.start === e.end ? e.start.slice(5).replace('-', '.') : e.start.slice(5).replace('-', '.') + ' → ' + e.end.slice(5).replace('-', '.')),
      start: e.start,
      priority: e.priority,
      certainty: e.certainty,
      href: e.href,
    });
  }

  // Blocks without any exact date but whose date_text says 大四上/大四下…
  for (const b of blocks) {
    if (!b.meta) continue;
    if (['overview', 'plan'].includes(b.section_slug)) continue;
    const hasDated = b.meta.start || (b.meta.phases || []).some((p) => p.start);
    if (hasDated) continue;
    const text = b.meta.date_text || '';
    const keys = bucketsFromText(text);
    for (const key of keys) {
      const uid = key + '|' + b.id;
      if (seen.has(uid)) continue;
      seen.add(uid);
      byKey[key].items.push({
        id: b.id, blockId: b.id, title: b.title, dateLabel: text,
        start: '', priority: b.meta.priority || 'P2', certainty: b.meta.certainty,
        href: `${base}block/${b.id}/`,
      });
    }
  }

  for (const b of buckets) {
    b.items.sort((a, c) => {
      if (a.start && c.start) return a.start.localeCompare(c.start);
      if (a.start) return -1;
      if (c.start) return 1;
      return 0;
    });
  }
  return buckets;
}

// ============================================================
// .ics export
// ============================================================

function icsEsc(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function icsDate(iso) {
  return iso.slice(0, 10).replaceAll('-', '');
}

function icsStamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

/** RFC 5545 line folding (75 octets, continuation lines start with a space). */
function foldLine(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const chunks = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = chunks.length === 0 ? 75 : 74; // continuation adds a leading space
    if (bytes + n > limit) { chunks.push(cur); cur = ch; bytes = n; }
    else { cur += ch; bytes += n; }
  }
  if (cur) chunks.push(cur);
  return chunks.map((c, i) => (i === 0 ? c : ' ' + c)).join('\r\n');
}

export function buildICS(events, opts = {}) {
  const site = opts.site || 'https://sincuyang.github.io';
  const dtstamp = icsStamp(opts.now || new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Life-KB//Time Timeline//ZH-CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Life-KB 时间线（2026-2027 大四）',
    'X-WR-TIMEZONE:Asia/Shanghai',
  ];

  for (const e of events) {
    if (!e.start) continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${e.id}@life-kb`);
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART;VALUE=DATE:${icsDate(e.start)}`);
    lines.push(`DTEND;VALUE=DATE:${icsDate(addDays(e.end || e.start, 1))}`);
    lines.push(`SUMMARY:${icsEsc(e.title)}`);
    const desc = [
      e.date_text ? `时间：${e.date_text}` : '',
      e.next_action ? `下一步：${e.next_action}` : '',
      e.source ? `来源：${e.source}` : '',
      `Life-KB：${site}${e.href}`,
    ].filter(Boolean).join('\n');
    lines.push(`DESCRIPTION:${icsEsc(desc)}`);
    lines.push(`CATEGORIES:${icsEsc(e.categoryLabel || '其他')}`);
    lines.push(`URL:${site}${e.href}`);
    lines.push(`PRIORITY:${e.priority === 'P0' ? 1 : e.priority === 'P1' ? 5 : 9}`);
    if (e.priority === 'P0' || e.priority === 'P1') {
      const triggers = e.priority === 'P0' ? ['-P7D', '-P1D'] : ['-P1D'];
      for (const tr of triggers) {
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push(`DESCRIPTION:${icsEsc(e.title)}`);
        lines.push(`TRIGGER:${tr}`);
        lines.push('END:VALARM');
      }
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}
