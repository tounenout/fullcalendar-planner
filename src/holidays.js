// France métropolitaine, régime général, hors particularités régionales.
function easterSunday(year) {
  // Algorithme de Meeus/Jones/Butcher, calendrier grégorien.
  const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3)
  const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k+7*7)%7,m=Math.floor((a+11*h+22*l)/451)
  const n=h+l-7*m+114,month=Math.floor(n/31),day=n%31+1
  return new Date(Date.UTC(year,month-1,day))
}
function addDays(date,days) {const d=new Date(date);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
export function holidaysForYear(year) {
  const fixed=[['01-01',"Jour de l'an"],['05-01','Fête du Travail'],['05-08','Victoire 1945'],['07-14','Fête nationale'],['08-15','Assomption'],['11-01','Toussaint'],['11-11','Armistice 1918'],['12-25','Noël']]
  const map=new Map(fixed.map(([date,name])=>[`${year}-${date}`,name]))
  const easter=easterSunday(year)
  for (const [offset,name] of [[1,'Lundi de Pâques'],[39,'Ascension'],[50,'Lundi de Pentecôte']]) map.set(addDays(easter,offset),name)
  return map
}
