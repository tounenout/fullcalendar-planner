import { Calendar } from 'fullcalendar';
import multiMonthPlugin from 'fullcalendar/multimonth';
import interactionPlugin from 'fullcalendar/interaction';
import classicThemePlugin from 'fullcalendar/themes/classic';
import frLocale from 'fullcalendar/locales/fr';
import 'fullcalendar/skeleton.css';
import 'fullcalendar/themes/classic/theme.css';
import 'fullcalendar/themes/classic/palette.css';
import './style.css';
import './month-header-fix.css';
import { preferredTextColor } from './contrast.js';
import { holidaysForYear } from './holidays.js';
import { schoolBreaks, noSchoolExtra } from './school-zone-b.js';

const defaults = {
  conges: '#267d55', rtt: '#2563eb', vacances: '#ba5b16', autre: '#8256c5',
  weekend: '#e9eff7', holiday: '#ffe4e7', school: '#fff2c7',
  theme: 'light', todayBorderColor: '#3b82f6', todayBorderWidth: 2
};
const labels = {
  conges: 'Congés', rtt: 'RTT', vacances: 'Vacances personnelles', autre: 'Autre',
  weekend: 'Week-ends', holiday: 'Jours fériés', school: 'Vacances scolaires zone B'
};
const calendarColors = ['weekend', 'holiday', 'school'];
const eventColors = ['conges', 'rtt', 'vacances', 'autre'];
const colorKeys = [...calendarColors, ...eventColors];
const storageKey = 'fullcalendar-planner-colors-v1';
const byId = (id) => document.getElementById(id);
const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
let settings = { ...defaults };
let currentId = null;
let selectedRange = null;
let busy = false;
const holidayCache = new Map();

function notice(message, failed = false) {
  const el = byId('status');
  el.textContent = message;
  el.classList.toggle('status-error', failed);
}
function isHex(value) { return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value); }
function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')].join('-');
}
function moveDay(str, days) {
  const d = new Date(`${str}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function validDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(`${str}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}
function readable(str) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long',
    year: 'numeric', timeZone: 'UTC' }).format(new Date(`${str}T12:00:00Z`));
}
function readableRange(start, exclusiveEnd) {
  return start === moveDay(exclusiveEnd, -1) ? readable(start)
    : `Du ${readable(start)} au ${readable(moveDay(exclusiveEnd, -1))}`;
}
async function api(path, method = 'GET', payload) {
  const options = { method, headers: {} };
  if (payload !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(payload);
  }
  const response = await fetch(path, options);
  let body;
  try { body = await response.json(); } catch { throw Error('Réponse API invalide'); }
  if (!response.ok) throw Error(body.error || `Erreur HTTP ${response.status}`);
  return body;
}
function applyTheme() {
  const theme = settings.theme === 'auto'
    ? (themeQuery.matches ? 'dark' : 'light') : settings.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}
themeQuery.addEventListener('change', () => { if (settings.theme === 'auto') applyTheme(); });
function dayCategory(date) {
  const key = dateKey(date), year = date.getFullYear();
  if (!holidayCache.has(year)) holidayCache.set(year, holidaysForYear(year));
  const holiday = holidayCache.get(year).get(key);
  if (holiday) return ['holiday', holiday];
  const school = schoolBreaks.find(([start, end]) => key >= start && key < end);
  if (school) return ['school', `Vacances : ${school[2]}`];
  if (noSchoolExtra.has(key)) return ['school', noSchoolExtra.get(key)];
  if ([0, 6].includes(date.getDay())) return ['weekend', 'Week-end'];
  return [null, ''];
}
function paintCell(cell) {
  const kind = cell.dataset.plannerKind;
  if (kind) {
    cell.style.setProperty('--day-custom-bg', settings[kind]);
    cell.style.setProperty('--day-text-color', preferredTextColor(settings[kind]));
  }
  if (cell.classList.contains('planner-today')) {
    cell.style.setProperty('--today-border-color', settings.todayBorderColor);
    cell.style.setProperty('--today-border-width', `${settings.todayBorderWidth}px`);
  }
}
function decorateDay(info) {
  const [kind, title] = dayCategory(info.date);
  info.el.classList.add('planner-day-cell');
  if (kind) {
    info.el.classList.add('planner-colored-day');
    info.el.dataset.plannerKind = kind;
    info.el.title = title;
  }
  if (info.isToday) info.el.classList.add('planner-today');
  paintCell(info.el);
}
function repaint() {
  applyTheme();
  document.querySelectorAll('.planner-day-cell').forEach(paintCell);
  calendarColors.forEach(k => { byId(`legend-${k}`).style.backgroundColor = settings[k]; });
}
function eventPayload(ev) {
  return { title: ev.title, start: ev.startStr,
    end: ev.endStr || moveDay(ev.startStr, 1),
    category: ev.extendedProps.category || 'autre',
    color: isHex(ev.color) ? ev.color : settings.autre };
}
function eventInput(row) {
  return { id: row.id, title: row.title, start: row.start, end: row.end,
    allDay: true, color: row.color, contrastColor: preferredTextColor(row.color),
    extendedProps: { category: row.category } };
}
let calendar;
async function refreshEvents() {
  const rows = await api('/api/events');
  calendar.removeAllEvents();
  rows.forEach(row => calendar.addEvent(eventInput(row)));
}
async function updateMoved(info) {
  if (busy) { info.revert(); return; }
  busy = true;
  try {
    await api(`/api/events/${encodeURIComponent(info.event.id)}`, 'PUT', eventPayload(info.event));
    notice('Déplacement enregistré dans SQLite ✓');
  } catch (err) {
    info.revert(); notice(`Déplacement annulé : ${err.message}`, true);
  } finally { busy = false; }
}
function openCreation(start, end) {
  if (busy || byId('event-dialog').open || end <= start) return;
  currentId = null;
  selectedRange = { start, end };
  byId('event-form').reset();
  byId('event-delete').hidden = true;
  byId('event-heading').textContent = 'Nouveau bloc';
  byId('event-save').textContent = 'Créer le bloc';
  byId('event-error').textContent = '';
  byId('selected-dates').textContent = readableRange(start, end);
  byId('event-start').value = start;
  byId('event-end').value = moveDay(end, -1);
  byId('event-color').value = settings.conges;
  byId('event-dialog').showModal();
}
function openEdition(ev) {
  if (busy || byId('event-dialog').open) return;
  currentId = ev.id;
  selectedRange = null;
  byId('event-form').reset();
  byId('event-delete').hidden = false;
  byId('event-heading').textContent = 'Modifier le bloc';
  byId('event-save').textContent = 'Enregistrer';
  byId('event-error').textContent = '';
  const end = ev.endStr || moveDay(ev.startStr, 1);
  byId('selected-dates').textContent = readableRange(ev.startStr, end);
  byId('event-title').value = ev.title;
  const category = eventColors.includes(ev.extendedProps.category) ? ev.extendedProps.category : 'autre';
  byId('event-category').value = category;
  byId('event-color').value = isHex(ev.color) ? ev.color : settings[category];
  byId('event-start').value = ev.startStr;
  byId('event-end').value = moveDay(end, -1);
  byId('event-dialog').showModal();
}
function makeCalendar() {
  calendar = new Calendar(byId('calendar'), {
    plugins: [multiMonthPlugin, interactionPlugin, classicThemePlugin],
    initialView: 'multiMonthYear', locale: frLocale, firstDay: 1,
    multiMonthMaxColumns: 3, singleMonthMinWidth: 280,
    fixedWeekCount: false, showNonCurrentDates: false,
    headerToolbar: { left: 'prev,next today', center: 'title', right: '' },
    buttonText: { today: "Aujourd'hui" },
    selectable: true, selectMirror: true, editable: true,
    eventStartEditable: true, eventDurationEditable: true, eventResizableFromStart: true,
    dayMaxEvents: 2, events: [], dayCellDidMount: decorateDay,
    dayHeaderDidMount(info) { info.el.classList.add('planner-weekday-header'); },
    dayCellTopInnerClass(info) { return info.isToday ? 'planner-today-number' : ''; },
    dateClick(info) { openCreation(info.dateStr, moveDay(info.dateStr, 1)); },
    select(info) { openCreation(info.startStr, info.endStr); },
    eventClick(info) { info.jsEvent.preventDefault(); openEdition(info.event); },
    eventDrop: updateMoved, eventResize: updateMoved
  });
  calendar.render();
}
byId('event-category').addEventListener('change', () => {
  byId('event-color').value = settings[byId('event-category').value];
});
byId('event-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  const payload = {
    title: byId('event-title').value.trim(), start: byId('event-start').value,
    end: validDate(byId('event-end').value) ? moveDay(byId('event-end').value, 1) : '',
    category: byId('event-category').value, color: byId('event-color').value
  };
  if (!payload.title || !validDate(payload.start) || !validDate(payload.end) || payload.end <= payload.start) {
    byId('event-error').textContent = 'Vérifie le titre et les dates de début/fin.';
    return;
  }
  busy = true;
  try {
    await api(currentId ? `/api/events/${currentId}` : '/api/events', currentId ? 'PUT' : 'POST', payload);
    await refreshEvents();
    byId('event-dialog').close();
    notice('Bloc enregistré dans SQLite ✓');
  } catch (err) {
    byId('event-error').textContent = `Enregistrement impossible : ${err.message}`;
  } finally { busy = false; }
});
byId('event-delete').addEventListener('click', async () => {
  if (busy || !currentId || !window.confirm('Supprimer définitivement ce bloc ?')) return;
  busy = true;
  try {
    await api(`/api/events/${currentId}`, 'DELETE');
    await refreshEvents();
    byId('event-dialog').close();
    notice('Bloc supprimé de SQLite ✓');
  } catch (err) { byId('event-error').textContent = err.message; }
  finally { busy = false; }
});
byId('event-cancel').addEventListener('click', () => { if (!busy) byId('event-dialog').close(); });
byId('event-dialog').addEventListener('close', () => {
  currentId = null; selectedRange = null; calendar?.unselect();
});
function buildColorSection(containerId, keys) {
  const parent = byId(containerId);
  parent.replaceChildren();
  keys.forEach(k => {
    const row = document.createElement('div'); row.className = 'setting-row';
    const label = document.createElement('label'); label.htmlFor = `settings-${k}`; label.textContent = labels[k];
    const input = document.createElement('input'); input.id = `settings-${k}`;
    input.type = 'color'; input.value = settings[k];
    row.append(label, input); parent.append(row);
  });
}
byId('settings-open').addEventListener('click', () => {
  if (busy) return;
  byId('theme-mode').value = settings.theme;
  byId('today-border-color').value = settings.todayBorderColor;
  byId('today-border-width').value = String(settings.todayBorderWidth);
  buildColorSection('calendar-colors', calendarColors);
  buildColorSection('event-colors', eventColors);
  byId('settings-error').textContent = '';
  byId('settings-dialog').showModal();
});
byId('settings-cancel').addEventListener('click', () => { if (!busy) byId('settings-dialog').close(); });
byId('settings-reset').addEventListener('click', () => {
  colorKeys.forEach(k => { byId(`settings-${k}`).value = defaults[k]; });
  byId('theme-mode').value = defaults.theme;
  byId('today-border-color').value = defaults.todayBorderColor;
  byId('today-border-width').value = String(defaults.todayBorderWidth);
});
byId('settings-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  const saved = { theme: byId('theme-mode').value,
    todayBorderColor: byId('today-border-color').value,
    todayBorderWidth: Number(byId('today-border-width').value) };
  colorKeys.forEach(k => { saved[k] = byId(`settings-${k}`).value; });
  busy = true;
  try {
    await api('/api/settings', 'PUT', saved);
    settings = saved; repaint();
    byId('settings-dialog').close();
    notice('Paramètres enregistrés dans SQLite ✓');
  } catch (err) { byId('settings-error').textContent = err.message; }
  finally { busy = false; }
});
async function startup() {
  notice('Connexion à SQLite…');
  try {
    const fromServer = await api('/api/settings');
    if (Object.keys(fromServer).length === 0) {
      // Première migration des anciennes préférences du navigateur, si présentes.
      let local = {};
      try { local = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch { local = {}; }
      const migrated = { ...defaults };
      for (const k of Object.keys(defaults)) {
        const v = local[k];
        if (k === 'theme' && ['light', 'dark', 'auto'].includes(v)) migrated[k] = v;
        else if (k === 'todayBorderWidth' && [1, 2, 3].includes(v)) migrated[k] = v;
        else if (k !== 'theme' && k !== 'todayBorderWidth' && isHex(v)) migrated[k] = v;
      }
      await api('/api/settings', 'PUT', migrated);
      settings = migrated;
    } else { settings = { ...defaults, ...fromServer }; }
    repaint();
    await refreshEvents();
    notice('SQLite connecté. Modifications enregistrées automatiquement ✓');
  } catch (err) { notice(`Connexion SQLite indisponible : ${err.message}`, true); }
}
makeCalendar();
repaint();
startup();
