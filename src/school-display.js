import './school-display.css';
/* V0.7.2: légende dynamique et visibilité des vacances scolaires.
   Extension autonome à charger après school-ui.js. */
const KEY='fullcalendar-planner-school-visible-v072';
const $=id=>document.getElementById(id);
let visible=localStorage.getItem(KEY)!=='false';
let zone='B';
let busy=false;
function updateLegend(){
  const legend=$('legend-school');
  if(!legend)return;
  const item=legend.closest('span');
  if(!item)return;
  let text=item.querySelector('.school-legend-label');
  if(!text){
    // Conserver la pastille colorée existante, remplacer uniquement le texte.
    for(const node of [...item.childNodes])if(node.nodeType===Node.TEXT_NODE)node.remove();
    text=document.createElement('span');text.className='school-legend-label';item.append(text);
  }
  text.textContent=`Vacances scolaires · Zone ${zone}`;
  item.hidden=!visible;
  item.style.display=visible?'inline-flex':'none';
}
function updateVisibility(){
  document.documentElement.classList.toggle('school-hidden',!visible);
  updateLegend();
}
async function readZone(){
  const response=await fetch('/api/school/config',{cache:'no-store'});
  if(!response.ok)throw Error('Configuration scolaire inaccessible');
  const config=await response.json();
  if(['A','B','C'].includes(config.zone))zone=config.zone;
  updateVisibility();
}
function insertControl(){
  const panel=$('school-panel');
  if(!panel||$('school-visible'))return false;
  const row=document.createElement('div');row.className='setting-row';
  const label=document.createElement('label');label.htmlFor='school-visible';label.textContent='Afficher les vacances scolaires';
  const input=document.createElement('input');input.type='checkbox';input.id='school-visible';input.checked=visible;
  input.style.width='20px';input.style.height='20px';input.style.accentColor='var(--primary)';
  input.addEventListener('change',()=>{
    visible=input.checked;
    localStorage.setItem(KEY,String(visible));
    updateVisibility();
  });
  row.append(label,input);
  const zoneRow=$('school-zone')?.closest('.setting-row');
  if(zoneRow)zoneRow.before(row);else panel.prepend(row);
  $('school-zone')?.addEventListener('change',event=>{
    if(['A','B','C'].includes(event.target.value))zone=event.target.value;
    updateLegend();
    // Reprendre la valeur persistée après la mise à jour de l'API.
    setTimeout(()=>readZone().catch(()=>{}),300);
  });
  return true;
}
function start(){
  updateVisibility();
  insertControl();
  $('settings-open')?.addEventListener('click',()=>{
    insertControl();readZone().catch(()=>{});
  });
  const panel=$('settings-dialog');
  if(panel)new MutationObserver(()=>insertControl()).observe(panel,{childList:true,subtree:true});
  readZone().catch(()=>{});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
