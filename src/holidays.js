// Jours fériés de France métropolitaine, régime général.
function easterSunday(year) {
  // Algorithme grégorien de Meeus/Jones/Butcher.
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const result = h + l - 7 * m + 114;
  return new Date(Date.UTC(year, Math.floor(result / 31) - 1, result % 31 + 1));
}

function shifted(date, offset) {
  const shiftedDate = new Date(date);
  shiftedDate.setUTCDate(date.getUTCDate() + offset);
  return shiftedDate.toISOString().slice(0, 10);
}

export function holidaysForYear(year) {
  const fixed = [
    ['01-01', "Jour de l'an"],
    ['05-01', 'Fête du Travail'],
    ['05-08', 'Victoire de 1945'],
    ['07-14', 'Fête nationale'],
    ['08-15', 'Assomption'],
    ['11-01', 'Toussaint'],
    ['11-11', 'Armistice de 1918'],
    ['12-25', 'Noël']
  ];

  const results = new Map(fixed.map(([date, name]) => [`${year}-${date}`, name]));
  const easter = easterSunday(year);

  for (const [offset, name] of [
    [1, 'Lundi de Pâques'],
    [39, 'Ascension'],
    [50, 'Lundi de Pentecôte']
  ]) {
    results.set(shifted(easter, offset), name);
  }

  return results;
}
