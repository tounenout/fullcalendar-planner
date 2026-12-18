// Dates constatées sur Service-Public, calendrier scolaire 2026-2027 et 2027-2028.
// start: 1er jour de vacances; end: date de reprise, EXCLUE.
// Les périodes estivales dont la rentrée suivante n'est pas connue ne sont pas extrapolées.
export const schoolBreaks = [
  ['2026-10-17', '2026-11-02', 'Toussaint'],
  ['2026-12-19', '2027-01-04', 'Noël'],
  ['2027-02-20', '2027-03-08', 'Hiver – zone B'],
  ['2027-04-17', '2027-05-03', 'Printemps – zone B'],
  ['2027-07-03', '2027-09-02', 'Été 2027'],
  ['2027-10-23', '2027-11-08', 'Toussaint'],
  ['2027-12-18', '2028-01-03', 'Noël'],
  ['2028-02-05', '2028-02-21', 'Hiver – zone B'],
  ['2028-04-08', '2028-04-24', 'Printemps – zone B']
]
export const noSchoolExtra = new Map([
  ['2027-05-07', 'Pont scolaire (pas de classe)'],
  ['2028-05-26', 'Pont scolaire (pas de classe)'],
  ['2028-05-27', 'Pont scolaire (pas de classe)']
])
