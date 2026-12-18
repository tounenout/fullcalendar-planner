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
const eventStart = document.getElementById('event-start');
const eventEnd = document.getElementById('event-end');
const eventDeleteButton = document.getElementById('event-delete');
const settingsDialog = document.getElementById('settings-dialog');
const settingsForm = document.getElementById('settings-form');
const settingsColors = document.getElementById('settings-colors');

const holidayCache = new Map();
let selectedRange = null;
let editingEvent = null;

function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

// Conservation du format de préférences introduit en V0.3.x.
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

// Validation robuste des dates au format AAAA-MM-JJ, sans changer de fuseau.
function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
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

function readableRange(start, exclusiveEnd) {
  const finalDay = moveDay(exclusiveEnd, -1);
  return start === finalDay
    ? readableDate(start)
    : `Du ${readableDate(start)} au ${readableDate(finalDay)}`;
}

function eventDates(event) {
  // Pour un événement sur une seule journée, une fin peut être implicite.
  const start = event.startStr;
  const end = event.endStr || moveDay(start, 1);
  return { start, end };
}

// Les fonds n'ont aucun lien avec les événements modifiables.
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

function decorateDay(info) {
  const { kind, description } = getDayCategory(info.date);
  const cell = info.el;

  if (kind !== 'normal') {
    cell.classList.add('planner-colored-day');
    cell.dataset.plannerKind = kind;
    cell.style.setProperty('--day-custom-bg', settings.colors[kind]);
    cell.title = description;
  }

  if (info.isToday) {
    cell.classList.add('planner-today');
    cell.style.setProperty('--today-border-color', settings.today.borderColor);
    cell.style.setProperty('--today-border-width', `${settings.today.borderWidth}px`);
  }
}

function refreshVisualSettings() {
  for (const cell of document.querySelectorAll('.planner-colored-day')) {
    const kind = cell.dataset.plannerKind;
    if (settings.colors[kind]) {
      cell.style.setProperty('--day-custom-bg', settings.colors[kind]);
    }
  }

  for (const cell of document.querySelectorAll('.planner-today')) {
    cell.style.setProperty('--today-border-color', settings.today.borderColor);
    cell.style.setProperty('--today-border-width', `${settings.today.borderWidth}px`);
  }

  for (const kind of ['weekend', 'holiday', 'school']) {
    document.getElementById(`legend-${kind}`).style.backgroundColor = settings.colors[kind];
  }
}

function openCreation(start, end) {
  if (!start || !end || end <= start || eventDialog.open) return;

  selectedRange = { start, end };
  editingEvent = null;
  eventForm.reset();
  eventDeleteButton.hidden = true;
  document.getElementById('event-heading').textContent = 'Nouveau bloc';
  document.getElementById('event-save').textContent = 'Créer le bloc';
  document.getElementById('event-error').textContent = '';
  document.getElementById('selected-dates').textContent = readableRange(start, end);
  // La date de fin affichée est INCLUSE pour l'utilisateur.
  eventStart.value = start;
  eventEnd.value = moveDay(end, -1);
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
  const { start, end } = eventDates(event);
  document.getElementById('selected-dates').textContent = readableRange(start, end);
  eventTitle.value = event.title;
  const category = event.extendedProps.category;
  eventCategory.value = Object.hasOwn(settings.colors, category) ? category : 'autre';
  // Dans FullCalendar v7, la couleur de l'événement est event.color.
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
  events: [],
  dayCellDidMount: decorateDay,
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
  },
  eventDrop(info) {
    // FullCalendar gère le déplacement en mémoire. Rien à sauvegarder en V0.4.
    // Le premier véritable test sera le comportement dans la vue multiMonthYear.
  },
  eventResize(info) {
    // Même principe pour le redimensionnement.
  }
});

eventCategory.addEventListener('change', () => {
  eventColor.value = settings.colors[eventCategory.value];
});

eventForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const title = eventTitle.value.trim();
  if (!title) {
    document.getElementById('event-error').textContent = 'Indique un intitulé.';
    eventTitle.focus();
    return;
  }

  // Contrôler les dates saisies avant de créer ou modifier un bloc.
  const start = eventStart.value;
  const inclusiveEnd = eventEnd.value;
  const startIsValid = isValidISODate(start);
  const endIsValid = isValidISODate(inclusiveEnd);

  if (!startIsValid || !endIsValid || inclusiveEnd < start) {
    document.getElementById('event-error').textContent =
      'Vérifie les dates : la fin doit être égale ou postérieure au début.';
    return;
  }

  // FullCalendar attend une fin EXCLUSIVE, soit le lendemain de la date choisie.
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

  const answer = window.confirm(`Supprimer le bloc « ${editingEvent.title} » ?`);
  if (!answer) return;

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
  for (const [kind, color] of Object.entries(defaultColors)) {
    document.getElementById(`settings-${kind}`).value = color;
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
    ...colors,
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
