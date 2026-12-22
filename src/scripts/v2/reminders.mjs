// In-page reminders + optional browser Notification (only while a Life-KB 2.0 page is open).
import { loadDb, isTaskActive, fmtDateTime } from './store.mjs';
import { toast } from './ui.mjs';

const LOG_KEY = 'life-kb:v2:reminder-log';

function readLog() {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || '{}') || {}; } catch { return {}; }
}

function writeLog(log) {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch {}
}

/** Fire reminders whose reminder datetime has passed and aren't in the log yet. */
export function checkReminders() {
  const db = loadDb();
  if (db.settings && db.settings.reminders === false) return 0;
  const log = readLog();
  const now = Date.now();
  let fired = 0;

  for (const task of db.tasks) {
    if (!task.reminder || !isTaskActive(task)) continue;
    const remindMs = new Date(task.reminder).getTime();
    if (!Number.isFinite(remindMs) || remindMs > now) continue;
    const key = `${task.id}|${task.reminder}`;
    if (log[key]) continue;

    log[key] = new Date().toISOString();
    fired++;
    const deadline = task.dueDate ? ` · 截止 ${task.dueDate}${task.dueTime ? ' ' + task.dueTime : ''}` : '';
    const body = `${task.title}${deadline}`;
    toast('⏰ 提醒：' + body, { type: 'remind', timeout: 7000 });

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification('Life-KB 提醒', { body, tag: key });
        n.onclick = () => { window.focus(); n.close(); };
      } catch {}
    }
  }

  if (fired) writeLog(log);
  return fired;
}

let started = false;

export function startReminderLoop() {
  if (started) return;
  started = true;
  window.setTimeout(checkReminders, 900);
  window.setInterval(checkReminders, 30000);
  window.addEventListener('life-kb:dbchange', () => window.setTimeout(checkReminders, 400));
  window.addEventListener('storage', (e) => { if (e.key === 'life-kb:v2:db') window.setTimeout(checkReminders, 500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkReminders(); });
}

/** Ask for browser notification permission from a user click. */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return Notification.permission || 'denied'; }
}

export function notificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function testNotification() {
  if (!('Notification' in window)) { toast('此浏览器不支持系统通知', { type: 'warn' }); return false; }
  if (Notification.permission !== 'granted') { toast('请先授权浏览器通知', { type: 'warn' }); return false; }
  try { new Notification('Life-KB 测试通知', { body: '通知已授权，页面打开时会按提醒时间提醒你。' }); return true; }
  catch { toast('发送通知失败', { type: 'warn' }); return false; }
}

export function clearReminderLog() { try { localStorage.removeItem(LOG_KEY); } catch {} }

export function reminderLogCount() { return Object.keys(readLog()).length; }

export { fmtDateTime };
