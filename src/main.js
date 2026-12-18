import { Calendar } from 'fullcalendar';
import multiMonthPlugin from 'fullcalendar/multimonth';
import interactionPlugin from 'fullcalendar/interaction';
import classicThemePlugin from 'fullcalendar/themes/classic';
import frLocale from 'fullcalendar/locales/fr';
import 'fullcalendar/skeleton.css';
import 'fullcalendar/themes/classic/theme.css';
import 'fullcalendar/themes/classic/palette.css';
import './style.css';

import { preferredTextColor } from './contrast.js';
import { holidaysForYear } from './holidays.js';
import { schoolBreaks, noSchoolExtra } from './school-zone-b.js';

const defaults = {
  conges: '#267d55',
  rtt: '#2563eb',
  vacances: '#ba5b16',
  autre: '#8256c5',
  weekend: '#e9eff7',
  holiday: '#ffe4e7',
  school: '#fff2c7'
};

const labels = {
  conges: 'Congés',
  rtt: 'RTT',
  vacances: 'Vacances personnelles',
  autre: 'Autre',
  weekend: 'Week-ends',
  holiday: 'Jours fériés',
  school: 'Vacances scolaires zone B'
};

const calendarColors = ['weekend', 'holiday', 'school'];
const eventColors = ['conges', 'rtt', 'vacances', 'autre'];
const storageKey = 'fullcalendar-planner-colors-v1';
const defaultToday = { color: '#3b82f6', width: 2 };
const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
const byId = (id) => document.getElementById(id);
const eventDialog = byId('event-dialog');
const settingsDialog = byId('settings-dialog');
const eventForm = byId('event-form');
const eventTitle = byId('event-title');
const eventCategory = byId('event-category');
const eventColor = byId('event-color');
const eventStart = byId('event-start');
const eventEnd = byId('event-end');
const holidayCache = new Map();

let selectedRange = null;
let editingEvent = null;

function isHex(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

// On garde la même clé et le même schéma que la v0.4.5.
function loadSettings() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  } catch {
    saved = {};
  }

  const colors = {};
  for (const [key, fallback] of Object.entries(defaults)) {
    colors[key] = isHex(saved[key]) ? saved[key] : fallback;
  }

  return {
    colors,
    theme: ['light', 'dark', 'auto'].includes(saved.theme) ? saved.theme : 'light',
    today: {
      color: isHex(saved.todayBorderColor) ? saved.todayBorderColor : defaultToday.color,
      width: [1, 2, 3].includes(Number(saved.todayBorderWidth))
        ? Number(saved.todayBorderWidth)
        : defaultToday.width
    }
  };
}

let settings = loadSettings();

function applyTheme() {
  const theme = settings.theme === 'auto'
    ? (themeQuery.matches ? 'dark' : 'light')
    : settings.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

themeQuery.addEventListener('change', () => {
  if (settings.theme === 'auto') applyTheme();
});
applyTheme();

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function moveDay(dateString, offset) {
  const date = new Date(`${dateString}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readableDate(value) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(`${value}T12:00:00Z`));
}

function readableRange(start, exclusiveEnd) {
  const lastDay = moveDay(exclusiveEnd, -1);
  return lastDay === start
    ? readableDate(start)
    : `Du ${readableDate(start)} au ${readableDate(lastDay)}`;
}

function dayCategory(date) {
  const key = dateKey(date);
  const year = date.getFullYear();
  if (!holidayCache.has(year)) holidayCache.set(year, holidaysForYear(year));

  const holiday = holidayCache.get(year).get(key);
  if (holiday) return { kind: 'holiday', title: holiday };

  const vacation = schoolBreaks.find(([start, end]) => key >= start && key < end);
  if (vacation) return { kind: 'school', title: `Vacances : ${vacation[2]}` };
  if (noSchoolExtra.has(key)) return { kind: 'school', title: noSchoolExtra.get(key) };
  if ([0, 6].includes(date.getDay())) return { kind: 'weekend', title: 'Week-end' };
  return { kind: 'normal', title: '' };
}

function paintCell(cell) {
  const category = cell.dataset.plannerKind;
  if (category && settings.colors[category]) {
    const background = settings.colors[category];
    cell.style.setProperty('--day-custom-bg', background);
    cell.style.setProperty('--day-text-color', preferredTextColor(background));
  }

  if (cell.classList.contains('planner-today')) {
    cell.style.setProperty('--today-border-color', settings.today.color);
    cell.style.setProperty('--today-border-width', `${settings.today.width}px`);
  }
}

function decorateDay(info) {
  const { kind, title } = dayCategory(info.date);
  info.el.classList.add('planner-day-cell');
  if (kind !== 'normal') {
    info.el.classList.add('planner-colored-day');
    info.el.dataset.plannerKind = kind;
    info.el.title = title;
  }
  if (info.isToday) info.el.classList.add('planner-today');
  paintCell(info.el);
}

function refreshVisualSettings() {
  document.querySelectorAll('.planner-day-cell').forEach(paintCell);
  for (const kind of calendarColors) {
    byId(`legend-${kind}`).style.backgroundColor = settings.colors[kind];
  }
}

function openCreation(start, exclusiveEnd) {
  if (eventDialog.open || !start || !exclusiveEnd || exclusiveEnd <= start) return;

  selectedRange = { start, end: exclusiveEnd };
  editingEvent = null;
  eventForm.reset();
  byId('event-delete').hidden = true;
  byId('event-heading').textContent = 'Nouveau bloc';
  byId('event-save').textContent = 'Créer le bloc';
  byId('event-error').textContent = '';
  byId('selected-dates').textContent = readableRange(start, exclusiveEnd);
  eventStart.value = start;
  eventEnd.value = moveDay(exclusiveEnd, -1);
  eventColor.value = settings.colors[eventCategory.value];
  eventDialog.showModal();
  eventTitle.focus();
}

function openEdition(event) {
  if (eventDialog.open) return;

  editingEvent = event;
  selectedRange = null;
  eventForm.reset();
  byId('event-delete').hidden = false;
  byId('event-heading').textContent = 'Modifier le bloc';
  byId('event-save').textContent = 'Enregistrer';
  byId('event-error').textContent = '';

  const start = event.startStr;
  const end = event.endStr || moveDay(start, 1);
  byId('selected-dates').textContent = readableRange(start, end);
  eventTitle.value = event.title;
  eventCategory.value = eventColors.includes(event.extendedProps.category)
    ? event.extendedProps.category
    : 'autre';
  eventColor.value = isHex(event.color)
    ? event.color
    : settings.colors[eventCategory.value];
  eventStart.value = start;
  eventEnd.value = moveDay(end, -1);
  eventDialog.showModal();
  eventTitle.focus();
}

const calendar = new Calendar(byId('calendar'), {
  plugins: [multiMonthPlugin, interactionPlugin, classicThemePlugin],
  initialView: 'multiMonthYear',
  locale: frLocale,
  firstDay: 1,
  multiMonthMaxColumns: 3,
  singleMonthMinWidth: 280,
  fixedWeekCount: false,
  showNonCurrentDates: false,
  headerToolbar: { left: 'prev,next today', center: 'title', right: '' },
  buttonText: { today: "Aujourd'hui" },
  selectable: true,
  selectMirror: true,
  editable: true,
  eventStartEditable: true,
  eventDurationEditable: true,
  eventResizableFromStart: true,
  dayMaxEvents: 2,
  events: [],
  dayCellDidMount: decorateDay,
  dayHeaderDidMount(info) {
    info.el.classList.add('planner-weekday-header');
  },
  dayCellTopInnerClass(info) {
    return info.isToday ? 'planner-today-number' : '';
  },
  dateClick(info) {
    openCreation(info.dateStr, moveDay(info.dateStr, 1));
  },
  select(info) {
    openCreation(info.startStr, info.endStr);
  },
  eventClick(info) {
    info.jsEvent.preventDefault();
    openEdition(info.event);
  }
});

eventCategory.addEventListener('change', () => {
  eventColor.value = settings.colors[eventCategory.value];
});

eventForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = eventTitle.value.trim();
  const start = eventStart.value;
  const inclusiveEnd = eventEnd.value;
  const error = byId('event-error');

  if (!title) {
    error.textContent = 'Indique un intitulé.';
    return;
  }
  if (!isValidDate(start) || !isValidDate(inclusiveEnd) || inclusiveEnd < start) {
    error.textContent = 'La date de fin doit être valide et postérieure ou égale au début.';
    return;
  }

  const exclusiveEnd = moveDay(inclusiveEnd, 1);
  if (editingEvent) {
    editingEvent.setDates(start, exclusiveEnd, { allDay: true });
    editingEvent.setProp('title', title);
    editingEvent.setProp('color', eventColor.value);
    editingEvent.setProp('contrastColor', preferredTextColor(eventColor.value));
    editingEvent.setExtendedProp('category', eventCategory.value);
  } else if (selectedRange) {
    calendar.addEvent({
      title,
      start,
      end: exclusiveEnd,
      allDay: true,
      color: eventColor.value,
      contrastColor: preferredTextColor(eventColor.value),
      extendedProps: { category: eventCategory.value }
    });
  }
  eventDialog.close();
});

byId('event-delete').addEventListener('click', () => {
  if (!editingEvent) return;
  if (!window.confirm(`Supprimer le bloc « ${editingEvent.title} » ?`)) return;
  editingEvent.remove();
  eventDialog.close();
});

byId('event-cancel').addEventListener('click', () => eventDialog.close());
eventDialog.addEventListener('close', () => {
  selectedRange = null;
  editingEvent = null;
  calendar.unselect();
});

// Les trois sections servent seulement à organiser l’affichage.
// Toutes les valeurs restent enregistrées ensemble, comme en v0.4.5.
function addColorRows(containerId, keys) {
  const container = byId(containerId);
  container.replaceChildren();

  for (const kind of keys) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const label = document.createElement('label');
    label.htmlFor = `settings-${kind}`;
    label.textContent = labels[kind];
    const input = document.createElement('input');
    input.type = 'color';
    input.id = `settings-${kind}`;
    input.value = settings.colors[kind];
    row.append(label, input);
    container.append(row);
  }
}

function showSettings() {
  byId('theme-mode').value = settings.theme;
  byId('today-border-color').value = settings.today.color;
  byId('today-border-width').value = String(settings.today.width);
  addColorRows('calendar-colors', calendarColors);
  addColorRows('event-colors', eventColors);
  settingsDialog.showModal();
}

byId('settings-open').addEventListener('click', showSettings);
byId('settings-cancel').addEventListener('click', () => settingsDialog.close());

byId('settings-reset').addEventListener('click', () => {
  for (const [kind, color] of Object.entries(defaults)) {
    byId(`settings-${kind}`).value = color;
  }
  byId('theme-mode').value = 'light';
  byId('today-border-color').value = defaultToday.color;
  byId('today-border-width').value = String(defaultToday.width);
});

byId('settings-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const colors = {};
  for (const kind of Object.keys(defaults)) {
    colors[kind] = byId(`settings-${kind}`).value;
  }

  const today = {
    color: byId('today-border-color').value,
    width: Number(byId('today-border-width').value)
  };
  const theme = byId('theme-mode').value;

  try {
    localStorage.setItem(storageKey, JSON.stringify({
      ...colors,
      theme,
      todayBorderColor: today.color,
      todayBorderWidth: today.width
    }));
    settings = { colors, today, theme };
    applyTheme();
    refreshVisualSettings();
    settingsDialog.close();
  } catch {
    window.alert('Impossible d’enregistrer les préférences dans ce navigateur.');
  }
});

calendar.render();
refreshVisualSettings();
