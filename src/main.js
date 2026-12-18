import { Calendar } from 'fullcalendar';
import multiMonthPlugin from 'fullcalendar/multimonth';
import interactionPlugin from 'fullcalendar/interaction';
import classicThemePlugin from 'fullcalendar/themes/classic';
import frLocale from 'fullcalendar/locales/fr';
import 'fullcalendar/skeleton.css';
import 'fullcalendar/themes/classic/theme.css';
import 'fullcalendar/themes/classic/palette.css';
import './style.css';

import { schoolBreaks, noSchoolExtra } from './school-zone-b.js';
import { holidaysForYear } from './holidays.js';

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

const eventDialog = document.getElementById('event-dialog');
const eventForm = document.getElementById('event-form');
const eventTitle = document.getElementById('event-title');
const eventCategory = document.getElementById('event-category');
const eventColor = document.getElementById('event-color');
const settingsDialog = document.getElementById('settings-dialog');
const settingsForm = document.getElementById('settings-form');
const settingsColors = document.getElementById('settings-colors');

let selectedRange = null;
const holidayCache = new Map();

function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

// Les anciens réglages de la V0.3 sont repris automatiquement.
function loadSettings() {
  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  } catch {
    saved = {};
  }

  const colors = {};

  for (const [key, fallback] of Object.entries(defaultColors)) {
    colors[key] = isHexColor(saved[key]) ? saved[key] : fallback;
  }

  return {
    colors,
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

let settings = loadSettings();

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

function readableDate(dateString) {
  const date = new Date(`${dateString}T12:00:00Z`);
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(date);
}

// Priorité : férié, puis vacances scolaires, puis week-end.
function getDayCategory(date) {
  const key = dateKey(date);
  const year = Number(key.slice(0, 4));

  if (!holidayCache.has(year)) {
    holidayCache.set(year, holidaysForYear(year));
  }

  const holiday = holidayCache.get(year).get(key);
  if (holiday) return { kind: 'holiday', description: holiday };

  const schoolBreak = schoolBreaks.find(([start, end]) => key >= start && key < end);
  if (schoolBreak) {
    return { kind: 'school', description: `Vacances scolaires : ${schoolBreak[2]}` };
  }

  if (noSchoolExtra.has(key)) {
    return { kind: 'school', description: noSchoolExtra.get(key) };
  }

  if (date.getDay() === 0 || date.getDay() === 6) {
    return { kind: 'weekend', description: 'Week-end' };
  }

  return { kind: 'normal', description: '' };
}

// FullCalendar fournit info.isToday : pas besoin d'inventer une date du jour.
function decorateDay(info) {
  const { kind, description } = getDayCategory(info.date);
  const cell = info.el;

  if (kind !== 'normal') {
    cell.classList.add('planner-colored-day');
    cell.style.setProperty('--day-custom-bg', settings.colors[kind]);
    cell.dataset.plannerKind = kind;
    cell.title = description;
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
    if (kind && settings.colors[kind]) {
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

function openEventDialog(start, end) {
  if (!start || !end || end <= start || eventDialog.open) return;

  selectedRange = { start, end };
  eventForm.reset();
  document.getElementById('event-error').textContent = '';

  const lastDay = moveDay(end, -1);
  document.getElementById('selected-dates').textContent = start === lastDay
    ? readableDate(start)
    : `Du ${readableDate(start)} au ${readableDate(lastDay)}`;

  eventColor.value = settings.colors[eventCategory.value];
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
  editable: false,
  events: [],
  dayCellDidMount: decorateDay,
  dayCellTopInnerClass(info) {
    return info.isToday ? 'planner-today-number' : '';
  },
  dateClick(info) {
    openEventDialog(info.dateStr, moveDay(info.dateStr, 1));
  },
  select(info) {
    openEventDialog(info.startStr, info.endStr);
  }
});

eventCategory.addEventListener('change', () => {
  eventColor.value = settings.colors[eventCategory.value];
});

eventForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!selectedRange) return;

  const title = eventTitle.value.trim();
  if (!title) {
    document.getElementById('event-error').textContent = 'Indique un intitulé.';
    return;
  }

  calendar.addEvent({
    title,
    start: selectedRange.start,
    end: selectedRange.end, // Date exclusive dans FullCalendar.
    allDay: true,
    backgroundColor: eventColor.value,
    borderColor: eventColor.value,
    extendedProps: {
      category: eventCategory.value
    }
  });

  eventDialog.close();
});

document.getElementById('event-cancel').addEventListener('click', () => eventDialog.close());
eventDialog.addEventListener('close', () => {
  selectedRange = null;
  calendar.unselect();
});

function showSettings() {
  settingsColors.replaceChildren();

  for (const [kind, label] of Object.entries(colorLabels)) {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const text = document.createElement('label');
    text.htmlFor = `settings-${kind}`;
    text.textContent = label;

    const input = document.createElement('input');
    input.type = 'color';
    input.id = `settings-${kind}`;
    input.value = settings.colors[kind];

    row.append(text, input);
    settingsColors.append(row);
  }

  document.getElementById('today-border-color').value = settings.today.borderColor;
  document.getElementById('today-border-width').value = String(settings.today.borderWidth);
  settingsDialog.showModal();
}

document.getElementById('settings-open').addEventListener('click', showSettings);
document.getElementById('settings-cancel').addEventListener('click', () => settingsDialog.close());

document.getElementById('settings-reset').addEventListener('click', () => {
  for (const [kind, value] of Object.entries(defaultColors)) {
    document.getElementById(`settings-${kind}`).value = value;
  }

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

  const saved = {
    ...colors, // Format compatible avec les versions précédentes.
    todayBorderColor: today.borderColor,
    todayBorderWidth: today.borderWidth
  };

  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
    settings = { colors, today };
    refreshVisualSettings();
    settingsDialog.close();
  } catch {
    window.alert('Impossible d’enregistrer les préférences dans ce navigateur.');
  }
});

calendar.render();
refreshVisualSettings();
