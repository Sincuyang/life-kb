#!/usr/bin/env node
/** Build public/time.ics from time blocks (dated events). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBlocks } from './kb-lib.mjs';
import { makeTimeEvents, buildICS } from './time-events.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const blocks = loadBlocks().filter((b) => b.domain_slug === 'time');
const allEvents = makeTimeEvents(blocks, '/life-kb/');
// long baseline spans are not calendar entries
const skip = new Set(['time.overview.anchor', 'time.calendar.overview']);
const events = allEvents.filter((e) => !skip.has(e.blockId));
const ics = buildICS(events);
const out = path.join(ROOT, 'public', 'time.ics');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, ics, 'utf8');
console.log(`wrote public/time.ics — ${events.length} events, ${ics.length} chars, ${ics.split('\r\n').length} lines`);
