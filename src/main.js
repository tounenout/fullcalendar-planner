import { Calendar } from 'fullcalendar'
import multiMonthPlugin from 'fullcalendar/multimonth'
import interactionPlugin from 'fullcalendar/interaction'
import classicThemePlugin from 'fullcalendar/themes/classic'
import frLocale from 'fullcalendar/locales/fr'
import 'fullcalendar/skeleton.css'
import 'fullcalendar/themes/classic/theme.css'
import 'fullcalendar/themes/classic/palette.css'
import './style.css'

const dialog = document.getElementById('event-dialog')
const form = document.getElementById('event-form')
const titleInput = document.getElementById('event-title')
const categoryInput = document.getElementById('event-category')
const selectedDates = document.getElementById('selected-dates')
const errorBox = document.getElementById('form-error')
const colors = {
  conges: '#267d55',
  rtt: '#2563eb',
  vacances: '#ba5b16',
  autre: '#8256c5'
}
let pendingRange = null

function nextDay(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + 1))
  return date.toISOString().slice(0, 10)
}

function prettyDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day)))
}

function previousDay(exclusiveEnd) {
  const [year, month, day] = exclusiveEnd.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10)
}

function openCreation(start, end) {
  if (!start || !end || end <= start) return
  pendingRange = { start, end }
  form.reset()
  errorBox.textContent = ''
  selectedDates.textContent = start === previousDay(end)
    ? prettyDate(start)
    : `Du ${prettyDate(start)} au ${prettyDate(previousDay(end))}`
  dialog.showModal()
  titleInput.focus()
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
  select(info) { openCreation(info.startStr, info.endStr) },
  dateClick(info) { openCreation(info.dateStr, nextDay(info.dateStr)) },
  editable: false,
  events: []
})

form.addEventListener('submit', (event) => {
  event.preventDefault()
  if (!pendingRange) return
  const title = titleInput.value.trim()
  if (!title) {
    errorBox.textContent = 'Donne un nom à ton bloc.'
    titleInput.focus()
    return
  }
  const category = categoryInput.value
  calendar.addEvent({
    title,
    start: pendingRange.start,
    end: pendingRange.end, // Date de fin exclusive, conformément à FullCalendar.
    allDay: true,
    backgroundColor: colors[category] || colors.autre,
    borderColor: colors[category] || colors.autre,
    extendedProps: { category }
  })
  pendingRange = null
  calendar.unselect()
  dialog.close()
})

document.getElementById('cancel-event').addEventListener('click', () => dialog.close())
dialog.addEventListener('close', () => {
  pendingRange = null
  calendar.unselect()
})

calendar.render()
