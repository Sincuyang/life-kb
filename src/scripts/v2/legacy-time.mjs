// Build-time bridge: old /time/ dated events → read-only events in the 2.0 personal Timeline.
// These are NOT stored in localStorage and never mix with the user's own timeline records.
import { makeTimeEvents } from '../../../scripts/time-events.mjs';

const LEGACY_PRIORITY_TO_IMPORTANCE = { P0: '高', P1: '中', P2: '低' };

function legacyType(e) {
  if (e.category === 'holiday') return '假期';
  if (e.category === 'exam') return '考试';
  if (String(e.id).startsWith('time.career.')) return '求职';
  return '学业';
}

/**
 * Same dated events the old /time/ page shows in its agenda:
 * holiday, exam, term, registration and recruitment-period events.
 * Excludes the countdown anchor and the time overview block.
 */
export function legacyTimelineEvents(blocks, base) {
  return makeTimeEvents(blocks, base)
    .filter((e) => e.kind !== 'anchor' && e.id !== 'time.calendar.overview')
    .map((e) => ({
      id: 'legacy_' + e.id,
      title: e.title,
      date: e.start,
      endDate: e.end && e.end !== e.start ? e.end : '',
      type: legacyType(e),
      importance: LEGACY_PRIORITY_TO_IMPORTANCE[e.priority] || '低',
      description: e.date_text || '',
      dateText: e.date_text || '',
      taskId: '',
      readOnly: true,
      legacyId: e.id,
      sourceBlockId: e.blockId,
      sourceHref: e.href,
      sourceUrl: e.source || '',
      sourceLabel: e.source || '',
      certainty: e.certainty || '',
      priority: e.priority || 'P2',
      nextAction: e.next_action || '',
      category: e.category || 'other',
      kind: e.kind || '',
      createdAt: '',
      updatedAt: '',
    }));
}
