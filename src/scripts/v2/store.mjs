// Life-KB 2.0 · browser-local data store
// No backend. Data lives only in the current browser's localStorage.

export const DB_KEY = 'life-kb:v2:db';
export const SCHEMA_VERSION = 2;

export const TASK_CATEGORIES = ['考试', '作业', '学业', '求职', '工作', '生活', '消费', '旅行', '其他'];
export const TASK_PRIORITIES = ['紧急', '重要', '普通'];
export const TASK_STATUSES = ['待办', '进行中', '已完成', '已取消'];
export const TIMELINE_TYPES = ['考试', '学业', '求职', '实习', '项目', '生活', '假期', '其他'];
export const IMPORTANCES = ['高', '中', '低'];
export const COURSE_TYPES = ['必修', '选修', '公选', '实践', '其他'];
export const EXAM_TYPES = ['无', '正考', '补考', '重修'];
export const JOB_STATUSES = ['待投递', '已投递', '笔试', '一面', '二面', 'HR面', '已录用', '未通过', '已放弃'];

export const DEFAULT_SETTINGS = { graduationRequiredCredits: 0, reminders: true };
export const PRIORITY_ORDER = { '紧急': 0, '重要': 1, '普通': 2 };
export const IMPORTANCE_ORDER = { '高': 0, '中': 1, '低': 2 };

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function uid(prefix = 'item') {
  const raw = globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
  return prefix + '_' + raw.replaceAll('-', '');
}

export function nowIso() { return new Date().toISOString(); }

export function pad2(n) { return String(n).padStart(2, '0'); }

export function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function localDateTimeStr(d = new Date()) {
  return `${localDateStr(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function parseDateOnly(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
}

export function parseDateTime(s) {
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/** calendar-day difference from today's local date: future > 0, today = 0, past < 0 */
export function daysFromToday(dateStr) {
  const d = parseDateOnly(dateStr);
  const t = parseDateOnly(localDateStr());
  if (!d || !t) return null;
  return Math.round((d.getTime() - t.getTime()) / 86400000);
}

export function fmtDate(s) {
  const d = parseDateOnly(s);
  return d ? `${d.getMonth() + 1}月${d.getDate()}日` : '';
}

export function fmtDateShort(s) {
  const d = parseDateOnly(s);
  return d ? `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}` : '';
}

export function fmtDateTime(s) {
  const d = parseDateTime(s);
  if (!d) return s ? String(s) : '';
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function fmtDateTimeShort(s) {
  const d = parseDateTime(s);
  if (!d) return '';
  return `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function weekdayCN(d = new Date()) {
  return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()];
}

function obj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function str(v) { return v == null ? '' : String(v); }

function normalizeTask(t) {
  return {
    ...t,
    id: str(t.id) || uid('task'),
    title: str(t.title),
    desc: str(t.desc),
    startDate: str(t.startDate),
    dueDate: str(t.dueDate),
    dueTime: str(t.dueTime),
    category: TASK_CATEGORIES.includes(t.category) ? t.category : '其他',
    priority: TASK_PRIORITIES.includes(t.priority) ? t.priority : '普通',
    status: TASK_STATUSES.includes(t.status) ? t.status : '待办',
    reminder: str(t.reminder),
    notes: str(t.notes),
    createdAt: str(t.createdAt),
    updatedAt: str(t.updatedAt),
    completedAt: str(t.completedAt),
  };
}

function normalizeTimelineEvent(e) {
  return {
    ...e,
    id: str(e.id) || uid('tl'),
    title: str(e.title),
    date: str(e.date),
    type: TIMELINE_TYPES.includes(e.type) ? e.type : '其他',
    importance: IMPORTANCES.includes(e.importance) ? e.importance : '中',
    description: str(e.description),
    taskId: str(e.taskId),
    createdAt: str(e.createdAt),
    updatedAt: str(e.updatedAt),
  };
}

function normalizeCourse(c) {
  const credits = Number(c.credits);
  return {
    ...c,
    id: str(c.id) || uid('course'),
    name: str(c.name),
    type: COURSE_TYPES.includes(c.type) ? c.type : '其他',
    credits: Number.isFinite(credits) ? credits : 0,
    grade: str(c.grade),
    passed: c.passed === true || c.passed === 'yes' || c.passed === 1 || c.passed === 'true',
    examDate: str(c.examDate),
    examType: EXAM_TYPES.includes(c.examType) ? c.examType : '无',
    notes: str(c.notes),
    createdAt: str(c.createdAt),
    updatedAt: str(c.updatedAt),
  };
}

function normalizeJob(j) {
  return {
    ...j,
    id: str(j.id) || uid('job'),
    company: str(j.company),
    position: str(j.position),
    city: str(j.city),
    batch: str(j.batch),
    applyDate: str(j.applyDate),
    resume: str(j.resume),
    status: JOB_STATUSES.includes(j.status) ? j.status : '待投递',
    writtenDate: str(j.writtenDate),
    interviewDate: str(j.interviewDate),
    result: str(j.result),
    questions: str(j.questions),
    experience: str(j.experience),
    notes: str(j.notes),
    createdAt: str(j.createdAt),
    updatedAt: str(j.updatedAt),
  };
}

export function emptyDb() {
  return { schemaVersion: SCHEMA_VERSION, updatedAt: '', settings: { ...DEFAULT_SETTINGS }, tasks: [], timeline: [], courses: [], jobs: [] };
}

/** Accept raw DB or imported backup; validates version and fills defaults. */
export function normalizeDb(raw) {
  if (!obj(raw)) throw new Error('数据不是有效的 JSON 对象');
  const version = Number(raw.schemaVersion) || 1;
  if (version > SCHEMA_VERSION) throw new Error(`备份版本 ${version} 比当前应用（${SCHEMA_VERSION}）新，无法导入`);
  const db = emptyDb();
  db.updatedAt = str(raw.updatedAt);
  db.settings = { ...DEFAULT_SETTINGS, ...(obj(raw.settings) ? raw.settings : {}) };
  db.settings.graduationRequiredCredits = Number(db.settings.graduationRequiredCredits) || 0;
  db.settings.reminders = db.settings.reminders !== false;
  db.tasks = Array.isArray(raw.tasks) ? raw.tasks.filter(obj).map(normalizeTask) : [];
  db.timeline = Array.isArray(raw.timeline) ? raw.timeline.filter(obj).map(normalizeTimelineEvent) : [];
  db.courses = Array.isArray(raw.courses) ? raw.courses.filter(obj).map(normalizeCourse) : [];
  db.jobs = Array.isArray(raw.jobs) ? raw.jobs.filter(obj).map(normalizeJob) : [];
  db.schemaVersion = SCHEMA_VERSION;
  return db;
}

export function loadDb() {
  let raw = null;
  try {
    raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDb();
    return normalizeDb(JSON.parse(raw));
  } catch (err) {
    console.warn('[Life-KB 2.0] 读取本地数据失败：', err);
    try { if (raw) localStorage.setItem(DB_KEY + ':corrupt:' + Date.now(), raw); } catch {}
    try { localStorage.removeItem(DB_KEY); } catch {}
    return emptyDb();
  }
}

export function saveDb(db) {
  const next = { ...db, schemaVersion: SCHEMA_VERSION, updatedAt: nowIso() };
  localStorage.setItem(DB_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent('life-kb:dbchange', { detail: next }));
  return next;
}

export function exportBackup(db = loadDb()) {
  return JSON.stringify({ app: 'life-kb', kind: 'full-backup', schemaVersion: SCHEMA_VERSION, exportedAt: nowIso(), data: db }, null, 2);
}

/** Parse + validate a backup file (or raw DB object). */
export function parseBackup(text) {
  const objIn = JSON.parse(text);
  let raw = objIn;
  if (obj(objIn) && objIn.app === 'life-kb' && objIn.data) raw = objIn.data;
  return normalizeDb(raw);
}

export function isTaskActive(t) { return t.status === '待办' || t.status === '进行中'; }

export function taskDueDateTime(t) {
  if (!t.dueDate) return null;
  const time = /^\d{2}:\d{2}$/.test(t.dueTime || '') ? t.dueTime : '23:59';
  return parseDateTime(`${t.dueDate}T${time}`);
}

/** Stored status is 待办/进行中/已完成/已取消; 已逾期 is derived. */
export function displayTaskStatus(t) {
  if (isTaskActive(t)) {
    const due = taskDueDateTime(t);
    if (due && due.getTime() < Date.now()) return '已逾期';
  }
  return t.status || '待办';
}

export function taskTimeLabel(t) {
  const st = displayTaskStatus(t);
  if (!t.dueDate) return st === '已完成' || st === '已取消' ? st : '无截止日期';
  const dd = daysFromToday(t.dueDate);
  if (st === '已逾期') return dd < 0 ? `已逾期 ${-dd} 天` : '今天已逾期';
  if (dd === 0) return '今天截止';
  if (dd > 0) return `还有 ${dd} 天`;
  return '已逾期';
}

export function completedAtMs(t) { return parseDateTime(t.completedAt)?.getTime() || 0; }

export function ensureCompletedAt(t) {
  if (t.status === '已完成' && !t.completedAt) t.completedAt = nowIso();
  if (t.status !== '已完成' && t.completedAt) t.completedAt = '';
}

export function courseStatus(c) {
  if (c.passed) return '已通过';
  if (c.grade) return '未通过';
  return '待修';
}

export function isWithinNextDays(dateStr, days) {
  const d = parseDateOnly(dateStr);
  if (!d) return false;
  const today = parseDateOnly(localDateStr());
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  return diff >= 0 && diff <= days;
}

export function money(n) { return Number(n || 0).toLocaleString('zh-CN'); }
