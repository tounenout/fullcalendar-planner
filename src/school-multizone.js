import './school-multizone.css';

// FullCalendar Planner v0.8.0 : couche d'affichage multizone.
// Compatible avec les routes /api/school/* de v0.7.1.
const $ = id => document.getElementById(id);
const ZONES = ['A', 'B', 'C'];
const KEY = 'planner-school-multizone-v080';
const defaults = { zones: ['B'], base: '#b8b778' };
let config = defaults;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  config = {
    zones: Array.isArray(saved.zones) ? ZONES.filter(z => saved.zones.includes(z)) : ['B'],
    base: /^#[0-9a-f]{6}$/i.test(saved.base || '') ? saved.base : defaults.base
  };
  if (!config.zones.length) config.zones = ['B'];
} catch { config = { ...defaults }; }
let rows = { A: [], B: [], C: [] };
let refreshing = false;
let initialized = false;
const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0, s = 0, l = (max + min) / 2;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r: h = ((g - b) / d) % 6; break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return [((h + 360) % 360), s, l];
}
function hslToHex(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function palette(base) {
  const [h, s, l] = rgbToHsl(hexToRgb(base));
  // Les écarts de luminosité sont maintenus même pour une base très claire/foncée.
  const mid = Math.max(.38, Math.min(.62, l));
  const sat = Math.max(.25, Math.min(.65, s));
  return {
    A: hslToHex(h, sat, Math.min(.80, mid + .18)),
    B: hslToHex(h, sat, mid),
    C: hslToHex(h, sat, Math.max(.25, mid - .15)),
    overlap: hslToHex(h, Math.min(.78, sat + .12), .20)
  };
}
function save() { localStorage.setItem(KEY, JSON.stringify(config)); }
function teacherPeriod(label) { return /pr[eé][ -]?rentr[eé]e|enseignants?|professeurs?/i.test(label || ''); }
async function api(path, method = 'GET', body) {
  const res = await fetch(path, {
    method, cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || `HTTP ${res.status}`);
  return data;
}
function status(text, error = false) {
  const node = $('multi-status');
  if (node) { node.textContent = text; node.style.color = error ? '#ef7d7d' : ''; }
}
function legend() {
  const swatch = $('legend-school');
  const original = swatch?.closest('span');
  if (!original) return;
  original.style.display = 'none';
  let host = $('multi-school-legend');
  if (!host) {
    host = document.createElement('span'); host.id = 'multi-school-legend';
    host.className = 'multi-school-legend';
    original.after(host);
  }
  const enabled = $('school-visible')?.checked !== false && !document.documentElement.classList.contains('school-hidden');
  host.hidden = !enabled;
  host.style.display = enabled ? 'inline-flex' : 'none';
  if (!enabled) return;
  host.replaceChildren();
  const colors = palette(config.base);
  for (const zone of config.zones) addLegendItem(host, colors[zone], `Zone ${zone}`);
  if (config.zones.length > 1) addLegendItem(host, colors.overlap, 'Zones superposées');
}
function addLegendItem(host, color, label) {
  const item = document.createElement('span'); item.className = 'multi-school-legend-item';
  const square = document.createElement('i'); square.className = 'swatch'; square.style.backgroundColor = color;
  item.append(square, document.createTextNode(label)); host.append(item);
}
function findZones(day) {
  return config.zones.filter(zone => rows[zone].some(p =>
    !teacherPeriod(p.label) && day >= p.start && day < p.end));
}
function applyToCells() {
  const colors = palette(config.base);
  const enabled = $('school-visible')?.checked !== false && !document.documentElement.classList.contains('school-hidden');
  document.querySelectorAll('#calendar [role="cell"][data-date]').forEach(cell => {
    if (cell.dataset.plannerKind === 'holiday') return;
    const day = cell.dataset.date;
    const matches = enabled ? findZones(day) : [];
    if (matches.length) {
      const color = matches.length > 1 ? colors.overlap : colors[matches[0]];
      cell.dataset.plannerKind = 'school';
      cell.classList.add('planner-colored-day', 'multi-school-day');
      cell.style.setProperty('--day-custom-bg', color);
      cell.style.setProperty('--day-text-color', matches.length > 1 || matches[0] === 'C' ? '#ffffff' : '#17233c');
      cell.title = `Vacances scolaires : zone${matches.length > 1 ? 's' : ''} ${matches.join(', ')}`;
    } else {
      cell.classList.remove('multi-school-day');
      // Retirer seulement le marquage scolaire ; préserver les autres priorités.
      if (cell.dataset.plannerKind === 'school') {
        cell.classList.remove('planner-colored-day');
        cell.style.removeProperty('--day-custom-bg');
        cell.style.removeProperty('--day-text-color');
        cell.title = '';
        delete cell.dataset.plannerKind;
      }
    }
  });
  legend();
}
async function loadZone(zone) {
  let list = await api(`/api/school/periods?zone=${zone}`);
  // Première utilisation : synchroniser la zone absente, sans perdre les données locales en cas d'échec.
  if (!list.length) {
    try {
      await api('/api/school/sync', 'POST', { zone });
      list = await api(`/api/school/periods?zone=${zone}`);
    } catch (error) { status(`Zone ${zone} : ${error.message}`, true); }
  }
  rows[zone] = list.filter(p => !teacherPeriod(p.label));
}
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    await Promise.all(config.zones.map(loadZone));
    applyToCells();
    status(`Zones affichées : ${config.zones.join(', ')}`);
  } catch (error) { status(error.message, true); }
  finally { refreshing = false; }
}
function buildControls() {
  const panel = $('school-panel');
  if (!panel || $('multi-school-controls')) return;
  const section = document.createElement('div');
  section.id = 'multi-school-controls';
  section.className = 'multi-school-controls';
  const title = document.createElement('h4'); title.textContent = 'Affichage multizone';
  const hint = document.createElement('p'); hint.className = 'muted';
  hint.textContent = 'Sélectionne les zones à afficher et une seule couleur de base.';
  const checks = document.createElement('div'); checks.className = 'multi-school-checks';
  for (const zone of ZONES) {
    const label = document.createElement('label');
    const input = document.createElement('input'); input.type = 'checkbox';
    input.checked = config.zones.includes(zone);
    input.addEventListener('change', async () => {
      const selected = ZONES.filter(z => checks.querySelector(`[data-zone="${z}"]`)?.checked);
      if (!selected.length) { input.checked = true; status('Choisis au moins une zone.', true); return; }
      config.zones = selected; save(); await refresh();
    });
    input.dataset.zone = zone;
    label.append(input, document.createTextNode(` Zone ${zone}`)); checks.append(label);
  }
  const pickerLabel = document.createElement('label'); pickerLabel.htmlFor = 'multi-school-base';
  pickerLabel.textContent = 'Couleur de base : ';
  const picker = document.createElement('input'); picker.id = 'multi-school-base';
  picker.type = 'color'; picker.value = config.base;
  picker.addEventListener('input', () => { config.base = picker.value; save(); applyToCells(); });
  pickerLabel.append(picker);
  const message = document.createElement('p'); message.id = 'multi-status';
  message.className = 'muted'; message.setAttribute('role', 'status');
  section.append(title, hint, checks, pickerLabel, message);
  const zoneRow = $('school-zone')?.closest('.setting-row');
  if (zoneRow) zoneRow.after(section); else panel.append(section);
  // La zone principale de v0.7 reste utilisée pour les périodes manuelles.
}
function start() {
  if (initialized) return;
  initialized = true;
  buildControls();
  refresh();
  $('settings-open')?.addEventListener('click', () => { buildControls(); refresh(); });
  $('school-visible')?.addEventListener('change', applyToCells);
  const calendar = $('calendar');
  if (calendar) {
    let scheduled = false;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; applyToCells(); });
    }).observe(calendar, { childList: true, subtree: true });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
