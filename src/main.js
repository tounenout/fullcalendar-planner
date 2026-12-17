import { Calendar } from 'fullcalendar'
import multiMonthPlugin from 'fullcalendar/multimonth'
import classicThemePlugin from 'fullcalendar/themes/classic'
import frLocale from 'fullcalendar/locales/fr'
import 'fullcalendar/skeleton.css'
import 'fullcalendar/themes/classic/theme.css'
import 'fullcalendar/themes/classic/palette.css'
import './style.css'

const calendarEl = document.getElementById('calendar')
const calendar = new Calendar(calendarEl, {
  plugins: [multiMonthPlugin, classicThemePlugin],
  initialView: 'multiMonthYear',
  locale: frLocale,
  firstDay: 1,
  multiMonthMaxColumns: 3,
  singleMonthMinWidth: 280,
  fixedWeekCount: false,
  showNonCurrentDates: false,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: ''
  },
  buttonText: { today: "Aujourd'hui" },
  events: [] // V0.1 : affichage seulement, sans données persistées.
})

calendar.render()
