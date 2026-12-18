import { Calendar } from 'fullcalendar';
import multiMonthPlugin from 'fullcalendar/multimonth';
import interactionPlugin from 'fullcalendar/interaction';
import classicThemePlugin from 'fullcalendar/themes/classic';
import frLocale from 'fullcalendar/locales/fr';
import 'fullcalendar/skeleton.css';
import 'fullcalendar/themes/classic/theme.css';
import 'fullcalendar/themes/classic/palette.css';
import './style.css';

import { holidaysForYear } from './holidays.js';
import { schoolBreaks, noSchoolExtra } from './school-zone-b.js';

const defaultColors = {
  conges: '#267d55',
  rtt: '#2563eb',
  vacances: '#ba5b16',
  autre: '#8256c5',
  weekend: '#e9eff7',
  holiday: '#ffe4e7',
  school: '#fff2c7'
};

const colorLabels = {
  conges: 'Congés',
  rtt: 'RTT',
  vacances: 'Vacances personnelles',
  autre: 'Autre',
  weekend: 'Week-ends',
  holiday: 'Jours fériés',
  school: 'Vacances scolaires zone B'
};

const storageKey = 'fullcalendar-planner-colors-v1';
const defaultToday = { borderColor: '#3b82f6', borderWidth: 2 };
const themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
const eventDialog = document.getElementById('event-dialog');
const eventForm = document.getElementById('event-form');
const eventTitle = document.getElementById('event-title');
const eventCategory = document.getElementById('event-category');
const eventColor = document.getElementById('event-color');
const eventStart = document.getElementById('event-start');
const eventEnd = document.getElementById('event-end');
const eventDeleteButton = document.getElementById('event-delete');
const settingsDialog = document.getElementById('settings-dialog');
const settingsForm = document.getElementById('settings-form');
const settingsColors = document.getElementById('settings-colors');
const holidayCache = new Map();

let selectedRange = null;
let editingEvent = null;
let settings = loadSettings();

function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

// Compatibilité avec les réglages enregistrés par les versions précédentes.
function loadSettings() {
  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  } catch {
    saved = {};
  }

  const colors = {};
  for (const [name, fallback] of Object.entries(defaultColors)) {
    colors[name] = isHexColor(saved[name]) ? saved[name] : fallback;
  }

  return {
    colors,
    theme: ['light', 'dark', 'auto'].includes(saved.theme) ? saved.theme : 'light',
    today: {
      borderColor: isHexColor(saved.todayBorderColor)
        ? saved.todayBorderColor
        : defaultToday.borderColor,
      borderWidth: [1, 2, 3].includes(Number(saved.todayBorderWidth))
        ? Number(saved.todayBorderWidth)
        : defaultToday.borderWidth
    }
  };
}

function applyTheme() {
  const effectiveTheme = settings.theme === 'auto'
    ? (themeQuery.matches ? 'dark' : 'light')
    : settings.theme;

  document.documentElement.dataset.theme = effectiveTheme;
  document.documentElement.style.colorScheme = effectiveTheme;
}

themeQuery.addEventListener('change', () => {
  if (settings.theme === 'auto') applyTheme();
});

// Appliquer immédiatement le thème avant le rendu de FullCalendar.
applyTheme();

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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

function readableDate(dateString) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(`${dateString}T12:00:00Z`));
}

function readableRange(start, exclusiveEnd) {
  const lastDay = moveDay(exclusiveEnd, -1);
  return start === lastDay
    ? readableDate(start)
    : `Du ${readableDate(start)} au ${readableDate(lastDay)}`;
}

// Priorité des fonds : férié, vacances scolaires, week-end.
function dayCategory(date) {
  const key = dateKey(date);
  const year = Number(key.slice(0, 4));

  if (!holidayCache.has(year)) {
    holidayCache.set(year, holidaysForYear(year));
  }

  const holiday = holidayCache.get(year).get(key);
  if (holiday) return { kind: 'holiday', label: holiday };

  const school = schoolBreaks.find(([start, end]) => key >= start && key < end);
  if (school) return { kind: 'school', label: `Vacances scolaires : ${school[2]}` };

  if (noSchoolExtra.has(key)) {
    return { kind: 'school', label: noSchoolExtra.get(key) };
  }

  if ([0, 6].includes(date.getDay())) {
    return { kind: 'weekend', label: 'Week-end' };
  }

  return { kind: 'normal', label: '' };
}

function decorateDay(info) {
  const cell = info.el;
  const { kind, label } = dayCategory(info.date);
  cell.classList.add('planner-day-cell');

  if (kind !== 'normal') {
    cell.classList.add('planner-colored-day');
    cell.dataset.plannerKind = kind;
    cell.style.setProperty('--day-custom-bg', settings.colors[kind]);
    cell.title = label;
  }

  if (info.isToday) {
    cell.classList.add('planner-today');
    cell.style.setProperty('--today-border-color', settings.today.borderColor);
    cell.style.setProperty('--today-border-width', `${settings.today.borderWidth}px`);
  }
}

function refreshVisualSettings() {
  document.querySelectorAll('.planner-colored-day').forEach((cell) => {
    const kind = cell.dataset.plannerKind;
    if (settings.colors[kind]) {
      cell.style.setProperty('--day-custom-bg', settings.colors[kind]);
    }
  });

  document.querySelectorAll('.planner-today').forEach((cell) => {
    cell.style.setProperty('--today-border-color', settings.today.borderColor);
    cell.style.setProperty('--today-border-width', `${settings.today.borderWidth}px`);
  });

  for (const kind of ['weekend', 'holiday', 'school']) {
    document.getElementById(`legend-${kind}`).style.backgroundColor = settings.colors[kind];
  }
}

function openCreation(start, exclusiveEnd) {
  if (eventDialog.open || !start || !exclusiveEnd || exclusiveEnd <= start) return;

  selectedRange = { start, end: exclusiveEnd };
  editingEvent = null;
  eventForm.reset();
  eventDeleteButton.hidden = true;
  document.getElementById('event-heading').textContent = 'Nouveau bloc';
  document.getElementById('event-save').textContent = 'Créer le bloc';
  document.getElementById('event-error').textContent = '';
  document.getElementById('selected-dates').textContent = readableRange(start, exclusiveEnd);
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
  eventDeleteButton.hidden = false;
  document.getElementById('event-heading').textContent = 'Modifier le bloc';
  document.getElementById('event-save').textContent = 'Enregistrer';
  document.getElementById('event-error').textContent = '';

  const start = event.startStr;
  const end = event.endStr || moveDay(start, 1);
  document.getElementById('selected-dates').textContent = readableRange(start, end);
  eventTitle.value = event.title;
  eventCategory.value = Object.hasOwn(defaultColors, event.extendedProps.category)
    ? event.extendedProps.category
    : 'autre';
  eventColor.value = isHexColor(event.color)
    ? event.color
    : settings.colors[eventCategory.value];
  eventStart.value = start;
  eventEnd.value = moveDay(end, -1);
  eventDialog.showModal();
  eventTitle.focus();
}

const calendar = new Calendar(document.getElementById('calendar'), {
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
  const error = document.getElementById('event-error');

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
    editingEvent.setExtendedProp('category', eventCategory.value);
  } else if (selectedRange) {
    calendar.addEvent({
      title,
      start,
      end: exclusiveEnd,
      allDay: true,
      color: eventColor.value,
      extendedProps: { category: eventCategory.value }
    });
  }

  eventDialog.close();
});

eventDeleteButton.addEventListener('click', () => {
  if (!editingEvent) return;
  if (!window.confirm(`Supprimer le bloc « ${editingEvent.title} » ?`)) return;
  editingEvent.remove();
  eventDialog.close();
});

document.getElementById('event-cancel').addEventListener('click', () => eventDialog.close());
eventDialog.addEventListener('close', () => {
  selectedRange = null;
  editingEvent = null;
  calendar.unselect();
});

function showSettings() {
  settingsColors.replaceChildren();
  document.getElementById('theme-mode').value = settings.theme;

  for (const [kind, label] of Object.entries(colorLabels)) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const text = document.createElement('label');
    text.htmlFor = `settings-${kind}`;
    text.textContent = label;
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.id = `settings-${kind}`;
    picker.value = settings.colors[kind];
    row.append(text, picker);
    settingsColors.append(row);
  }

  document.getElementById('today-border-color').value = settings.today.borderColor;
  document.getElementById('today-border-width').value = String(settings.today.borderWidth);
  settingsDialog.showModal();
}

document.getElementById('settings-open').addEventListener('click', showSettings);
document.getElementById('settings-cancel').addEventListener('click', () => settingsDialog.close());
document.getElementById('settings-reset').addEventListener('click', () => {
  for (const [kind, color] of Object.entries(defaultColors)) {
    document.getElementById(`settings-${kind}`).value = color;
  }
  document.getElementById('theme-mode').value = 'light';
  document.getElementById('today-border-color').value = defaultToday.borderColor;
  document.getElementById('today-border-width').value = String(defaultToday.borderWidth);
});

settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const colors = {};
  for (const kind of Object.keys(defaultColors)) {
    colors[kind] = document.getElementById(`settings-${kind}`).value;
  }

  const today = {
    borderColor: document.getElementById('today-border-color').value,
    borderWidth: Number(document.getElementById('today-border-width').value)
  };
  const theme = document.getElementById('theme-mode').value;

  try {
    localStorage.setItem(storageKey, JSON.stringify({
      ...colors,
      theme,
      todayBorderColor: today.borderColor,
      todayBorderWidth: today.borderWidth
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
