import { Calendar } from 'fullcalendar'
import multiMonthPlugin from 'fullcalendar/multimonth'
import interactionPlugin from 'fullcalendar/interaction'
import classicThemePlugin from 'fullcalendar/themes/classic'
import frLocale from 'fullcalendar/locales/fr'
import 'fullcalendar/skeleton.css'
import 'fullcalendar/themes/classic/theme.css'
import 'fullcalendar/themes/classic/palette.css'
import './style.css'
import {schoolBreaks,noSchoolExtra} from './school-zone-b.js'
import {holidaysForYear} from './holidays.js'

const defaults={conges:'#267d55',rtt:'#2563eb',vacances:'#ba5b16',autre:'#8256c5',weekend:'#e9eff7',holiday:'#ffe4e7',school:'#fff2c7'}
const labels={conges:'Congés',rtt:'RTT',vacances:'Vacances personnelles',autre:'Autre',weekend:'Week-ends',holiday:'Jours fériés',school:'Vacances scolaires zone B'}
const storageKey='fullcalendar-planner-colors-v1'
function readSettings(){try {const raw=JSON.parse(localStorage.getItem(storageKey)||'{}');return Object.fromEntries(Object.entries(defaults).map(([key,value])=>[key,/^#[0-9a-fA-F]{6}$/.test(raw[key])?raw[key]:value]))}catch{return {...defaults}}}
let colors=readSettings()
const eventDialog=document.getElementById('event-dialog'), eventForm=document.getElementById('event-form')
const eventTitle=document.getElementById('event-title'),eventCategory=document.getElementById('event-category'),eventColor=document.getElementById('event-color')
const settingsDialog=document.getElementById('settings-dialog'), settingsForm=document.getElementById('settings-form'),settingsColors=document.getElementById('settings-colors')
let pendingRange=null
const holidaysCache=new Map()
const iso=(date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
function dateUTC(str){return new Date(`${str}T12:00:00Z`)}
function moveDay(str,days){const d=dateUTC(str);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
const pretty=(str)=>new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(dateUTC(str))
function dayInfo(str,date){
  const yr=Number(str.slice(0,4))
  if(!holidaysCache.has(yr)) holidaysCache.set(yr,holidaysForYear(yr))
  const holiday=holidaysCache.get(yr).get(str)
  if(holiday)return {kind:'holiday',name:holiday}
  const school=schoolBreaks.find(([start,end])=>str>=start&&str<end)
  if(school)return {kind:'school',name:`Vacances scolaires : ${school[2]}`}
  if(noSchoolExtra.has(str))return {kind:'school',name:noSchoolExtra.get(str)}
  if(date.getDay()===0 || date.getDay()===6)return {kind:'weekend',name:'Week-end'}
  return {kind:'normal',name:''}
}
function decorateCell(info){
 const str=iso(info.date), detail=dayInfo(str,info.date)
 if(detail.kind==='normal')return
 info.el.style.setProperty('--day-custom-bg',colors[detail.kind])
 info.el.classList.add('custom-day')
 info.el.title=detail.name
}
function openCreation(start,end){
 if(!start||!end||end<=start||eventDialog.open)return
 pendingRange={start,end}
 eventForm.reset();document.getElementById('event-error').textContent=''
 const last=moveDay(end,-1)
 document.getElementById('selected-dates').textContent=start===last?pretty(start):`Du ${pretty(start)} au ${pretty(last)}`
 eventColor.value=colors[eventCategory.value]
 eventDialog.showModal();eventTitle.focus()
}
const calendar=new Calendar(document.getElementById('calendar'),{
 plugins:[multiMonthPlugin,interactionPlugin,classicThemePlugin],initialView:'multiMonthYear',locale:frLocale,firstDay:1,
 multiMonthMaxColumns:3,singleMonthMinWidth:280,fixedWeekCount:false,showNonCurrentDates:false,
 headerToolbar:{left:'prev,next today',center:'title',right:''},buttonText:{today:"Aujourd'hui"},
 selectable:true,selectMirror:true,editable:false,events:[],
 dateClick(info){openCreation(info.dateStr,moveDay(info.dateStr,1))},
 select(info){openCreation(info.startStr,info.endStr)},
 dayCellDidMount:decorateCell
})
eventCategory.addEventListener('change',()=>{eventColor.value=colors[eventCategory.value]})
eventForm.addEventListener('submit',e=>{
 e.preventDefault();if(!pendingRange)return
 const title=eventTitle.value.trim();if(!title){document.getElementById('event-error').textContent='Indique un intitulé.';return}
 const color=eventColor.value
 calendar.addEvent({title,start:pendingRange.start,end:pendingRange.end,allDay:true,backgroundColor:color,borderColor:color,extendedProps:{category:eventCategory.value}})
 eventDialog.close()
})
document.getElementById('event-cancel').addEventListener('click',()=>eventDialog.close())
eventDialog.addEventListener('close',()=>{pendingRange=null;calendar.unselect()})
function fillSettings(){
 settingsColors.replaceChildren()
 for(const [kind,label] of Object.entries(labels)){
  const row=document.createElement('div');row.className='setting-row'
  const text=document.createElement('label');text.htmlFor=`setting-${kind}`;text.textContent=label
  const input=document.createElement('input');input.type='color';input.id=`setting-${kind}`;input.name=kind;input.value=colors[kind]
  row.append(text,input);settingsColors.append(row)
 }
}
function refreshCalendarColors(){
 document.documentElement.style.setProperty('--weekend-color',colors.weekend)
 document.documentElement.style.setProperty('--holiday-color',colors.holiday)
 document.documentElement.style.setProperty('--school-color',colors.school)
 document.querySelectorAll('.fc .custom-day').forEach(cell=>{const kind=cell.classList.contains('kind-holiday')?'holiday':cell.classList.contains('kind-school')?'school':'weekend';cell.style.setProperty('--day-custom-bg',colors[kind])})
}
// garder la catégorie en classe pour une actualisation visuelle immédiate
function addClassToCell(info){decorateCell(info);const detail=dayInfo(iso(info.date),info.date);if(detail.kind!=='normal')info.el.classList.add(`kind-${detail.kind}`)}
calendar.setOption('dayCellDidMount',addClassToCell)
document.getElementById('settings-open').addEventListener('click',()=>{fillSettings();settingsDialog.showModal()})
document.getElementById('settings-cancel').addEventListener('click',()=>settingsDialog.close())
document.getElementById('settings-reset').addEventListener('click',()=>{for(const kind of Object.keys(defaults))document.getElementById(`setting-${kind}`).value=defaults[kind]})
settingsForm.addEventListener('submit',e=>{
 e.preventDefault();const updated={};for(const kind of Object.keys(defaults))updated[kind]=document.getElementById(`setting-${kind}`).value
 try{localStorage.setItem(storageKey,JSON.stringify(updated))}catch{alert('Impossible de conserver les préférences dans ce navigateur.')}
 colors=updated;refreshCalendarColors();settingsDialog.close()
})
calendar.render()
