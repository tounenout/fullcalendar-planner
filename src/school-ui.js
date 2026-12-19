import './school-ui.css';
/* FullCalendar Planner v0.7: school-zone management, imported by main.js. */
const el=id=>document.getElementById(id);
const fetchJSON=async(path,method='GET',body)=>{
  const response=await fetch(path,{method,headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||`HTTP ${response.status}`);
  return data;
};
let zone='B', periods=[], lastSync={}, busy=false, initialized=false;
const zoneLabel=z=>`Zone ${z}`;
const iso=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'');
const plusOne=v=>{const d=new Date(`${v}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);};
const setMessage=(text,error=false)=>{const node=el('school-message');if(node){node.textContent=text;node.style.color=error?'#e56a70':'';}};
const colorForSchool=()=>{const v=el('legend-school')?.style.backgroundColor||'';const m=v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);return m?'#'+[m[1],m[2],m[3]].map(x=>Number(x).toString(16).padStart(2,'0')).join(''):(/^#[0-9a-f]{6}$/i.test(v)?v:'#fff2c7');};
const textColor=hex=>{const m=(hex||'').match(/^#([\da-f]{6})$/i);if(!m)return '#17233c';const rgb=[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#17233c':'#ffffff';};
function paint() {
  const color=colorForSchool();
  const ranges=periods.filter(p=>iso(p.start)&&iso(p.end));
  document.querySelectorAll('#calendar [role="cell"][data-date]').forEach(cell=>{
    const day=cell.dataset.date;
    const found=ranges.find(p=>day>=p.start&&day<p.end);
    const previous=cell.dataset.plannerKind;
    if(previous==='holiday')return;
    if(found){
      cell.dataset.plannerKind='school';cell.dataset.schoolSource=found.source;
      cell.classList.add('planner-colored-day');
      cell.style.setProperty('--day-custom-bg',color);
      cell.style.setProperty('--day-text-color',textColor(color));
      cell.title=found.label;
    } else if(previous==='school') {
      delete cell.dataset.plannerKind;delete cell.dataset.schoolSource;
      cell.classList.remove('planner-colored-day');
      cell.style.removeProperty('--day-custom-bg');cell.style.removeProperty('--day-text-color');
      cell.title='';
    }
  });
}
function renderPeriods(){
  const parent=el('school-periods');if(!parent)return;
  parent.replaceChildren();
  const display=periods.filter(p=>p.end>=new Date().toISOString().slice(0,10)).slice(0,50);
  for(const p of display){
    const row=document.createElement('div');row.className='school-row';
    const info=document.createElement('span');info.textContent=`${p.label} : ${p.start} → ${p.end} (${p.source==='manual'?'manuel':'officiel'})`;
    row.append(info);
    if(p.source==='manual'){
      const edit=document.createElement('button');edit.type='button';edit.className='secondary';edit.textContent='Modifier';
      edit.addEventListener('click',()=>{
        const name=prompt('Nom de la période',p.label);if(name===null)return;
        const start=prompt('Début AAAA-MM-JJ',p.start);if(start===null)return;
        const end=prompt('Fin exclusive AAAA-MM-JJ',p.end);if(end===null)return;
        action(async()=>{await fetchJSON(`/api/school/periods/${encodeURIComponent(p.id)}`,'PUT',{label:name,start,end,zone});await reload();});
      });
      const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Supprimer';
      remove.addEventListener('click',()=>{if(confirm(`Supprimer « ${p.label} » ?`))action(async()=>{await fetchJSON(`/api/school/periods/${encodeURIComponent(p.id)}`,'DELETE');await reload();});});
      row.append(edit,remove);
    }
    parent.append(row);
  }
  if(!display.length)parent.textContent='Aucune période enregistrée pour cette zone.';
}
async function action(fn){
  if(busy)return;busy=true;setMessage('Mise à jour…');
  try{await fn();setMessage('Enregistré ✓');}catch(e){setMessage(e.message,true);}finally{busy=false;}
}
async function reload(){
  const [config,rows,status]=await Promise.all([fetchJSON('/api/school/config'),fetchJSON(`/api/school/periods?zone=${zone}`),fetchJSON('/api/school/status')]);
  zone=config.zone;periods=rows;lastSync=status;
  el('school-zone').value=zone;el('school-auto').checked=config.auto;
  const last=status[zone];el('school-last-sync').textContent=last?`Dernière synchro : ${new Date(last).toLocaleString('fr-FR')}`:'Aucune synchronisation pour cette zone';
  renderPeriods();paint();
}
function buildPanel(){
  const dialog=el('settings-dialog');if(!dialog||el('school-panel'))return false;
  const section=document.createElement('section');section.id='school-panel';section.className='settings-section';
  section.innerHTML=`<h3>🏫 Vacances scolaires</h3>
  <div class="setting-row"><label for="school-zone">Zone affichée</label><select id="school-zone"><option value="A">Zone A</option><option value="B">Zone B</option><option value="C">Zone C</option></select></div>
  <div class="setting-row"><label for="school-auto">Synchronisation automatique</label><input id="school-auto" type="checkbox" checked></div>
  <p id="school-last-sync" class="muted">Aucune synchronisation</p>
  <button type="button" id="school-sync" class="secondary">Synchroniser maintenant</button>
  <h4>Périodes enregistrées</h4><div id="school-periods"></div>
  <h4>Ajouter une période manuelle</h4>
  <div class="school-add"><input id="school-name" maxlength="100" placeholder="Nom" aria-label="Nom de la période"><label>Début<input id="school-start" type="date"></label><label>Fin incluse<input id="school-end" type="date"></label><button id="school-add" type="button" class="primary">Ajouter</button></div>
  <p id="school-message" class="muted" role="status" aria-live="polite"></p>`;
  const actions=dialog.querySelector('.settings-actions');
  actions?.parentElement.insertBefore(section,actions);
  el('school-zone').addEventListener('change',()=>action(async()=>{
    zone=el('school-zone').value;
    await fetchJSON('/api/school/config','PUT',{zone});await reload();
    if(!lastSync[zone]&&el('school-auto').checked)await syncZone();
  }));
  el('school-auto').addEventListener('change',()=>action(async()=>{await fetchJSON('/api/school/config','PUT',{auto:el('school-auto').checked});}));
  el('school-sync').addEventListener('click',()=>action(syncZone));
  el('school-add').addEventListener('click',()=>action(async()=>{
    const start=el('school-start').value,end=el('school-end').value;
    if(!iso(start)||!iso(end)||end<start)throw Error('Dates invalides');
    await fetchJSON('/api/school/periods','POST',{zone,label:el('school-name').value,start,end:plusOne(end)});
    el('school-name').value='';await reload();
  }));
  return true;
}
async function syncZone(){
  const result=await fetchJSON('/api/school/sync','POST',{zone});await reload();
  setMessage(`${result.count} périodes officielles synchronisées ✓`);
}
async function boot(){
  if(initialized||!buildPanel())return;
  initialized=true;
  try{
    const config=await fetchJSON('/api/school/config');zone=config.zone;
    await reload();
    if(config.auto){
      const last=lastSync[zone];
      if(!last||Date.now()-new Date(last).getTime()>7*86400000){
        try{await syncZone();}catch(e){setMessage(`Données locales conservées : ${e.message}`,true);}
      }
    }
  }catch(e){setMessage(`Vacances scolaires : ${e.message}`,true);}
  const calendar=el('calendar');
  if(calendar){
    let pending=false;
    new MutationObserver(()=>{
      if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;paint();});}
    }).observe(calendar,{childList:true,subtree:true});
  }
  el('settings-open')?.addEventListener('click',()=>{reload().catch(e=>setMessage(e.message,true));});
  el('settings-dialog')?.addEventListener('close',()=>requestAnimationFrame(paint));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
