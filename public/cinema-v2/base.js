// Cinema · Shared race data, accessibility and dialog helpers.
const $=/* Find one element by selector. */ selector=>document.querySelector(selector);
const all=/* Snapshot all matching elements as an array. */ selector=>[...document.querySelectorAll(selector)];
const root=$('#main'),modal=$('#sheet'),mast=$('#mast');
const UPCOMING=308;
const cities=new Intl.DisplayNames(['en'],{type:'region'});
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width: 767px)');
let design=0,view='home',globe=null,toastClock,sceneFrame,activeDialog='',lastFocus;
let compact=false,month=0,day='',resultLimit=12,layout='grid',city='Charlotte';
let query='',sport='',distance='',period='',area='',onlyOpen=false;
let saved=new Set(),focusedCity='',atlasLimit=16;
const months=[...new Set(catalog.slice(0,UPCOMING).map(/* Group upcoming dates by year and month. */ e=>e.date.slice(0,7)))].sort();

const regionNames={US:'United States',GB:'United Kingdom'};
try{saved=new Set(JSON.parse(localStorage.getItem('we-study-saved')||'[]'))}catch{}
// Let the browser cache photos and stream video with byte ranges.
function src(key){return assets[key]||''}
// Encode catalog names and user-entered search terms in HTML contexts.
function esc(s){return String(s??'').replace(/[&<>"']/g,/* Escape an HTML metacharacter. */ c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
// Render a consistent stroke icon at the size required by its control.
function icon(name,size=18){return `<svg class="ico" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">${symbols[name]||''}</svg>`}
// Mark each real action for delegated mouse, keyboard and touch activation.
function btn(action,label,css='',title='',extra=''){
 return `<button type="button" data-act="${esc(action)}" class="${css}" ${title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':''} ${extra}>${label}</button>`;
}
// Local dates are date-only on purpose. Keep a time-zone shift from changing the race day.
function date(s,opts={month:'short',day:'numeric'}){return new Date(s+'T12:00:00').toLocaleDateString('en-US',opts)}
// Keep the year at the end of a range unless it crosses New Year's Day.
function longDate(r){
 const multi=r.endDate>r.date,sameYear=multi&&r.date.slice(0,4)===r.endDate.slice(0,4);
 const first=date(r.date,{weekday:'short',month:'short',day:'numeric',year:sameYear?undefined:'numeric'});
 const last=multi?date(r.endDate,{day:'numeric',month:r.date.slice(0,7)===r.endDate.slice(0,7)?undefined:'short',year:'numeric'}):'';
 return multi?first+' – '+(r.date.slice(0,7)===r.endDate.slice(0,7)?Number(r.endDate.slice(8))+', '+r.endDate.slice(0,4):last):first;
}
// Resolve two-letter country codes in the current display language.
function country(r){return regionNames[r.country]||cities.of(r.country)}
// Join the city to its available region.
function place(r){return r.city+', '+(r.region||country(r))}
// Group local suburbs around the nearest catalog hub.
function nearest(r){return r.city==='Waxhaw'?'Charlotte':r.city}
// Normalize accents and punctuation for searches.
function stripped(value){return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').trim()}
const labels={173:'Cape Town Marathon',15:'UTMB Mont-Blanc',130:'London Marathon',231:'Berlin Marathon',244:'Chicago Marathon',271:'New York City Marathon',2:'New Year’s Day 5K',6:'Charlotte 10 Miler'};
const photos={0:'city4',1:'alpine4',2:'road5',3:'trail8',4:'trail2',5:'swim7',6:'city10',7:'city3',8:'road0',9:'trail0',10:'city1',11:'city0',12:'trail1',13:'trail2',14:'alpine4',15:'trail0',16:'road9',17:'swim7',18:'cycle6',19:'cycle0',20:'track3',77:'road10',125:'city1',130:'city2',231:'city3',244:'city6',271:'city0',305:'sea4',306:'trail1',307:'trail8'};
const distanceNames=['5K','10K','Half marathon','Marathon','Ultra'];
const sportNames=['Road','Trail','Ultra','Cycling','Triathlon'];
// Give each edition a stable illustration and search vocabulary.
catalog.forEach(/* Index this edition and choose its display assets. */ (r,i)=>{
 r.i=i;r.short=labels[i]||r.title;
 r.photo=({231:'velocity',130:'gold',244:'ice'})[i]||photos[i]||(r.sport==='Cycling'?['cycle6','cycle0'][i%2]:r.sport==='Triathlon'?'swim7':['city0','city1','road0','road4','city4','city2','city3','road5','city10','road10','city6','shoe1','track4'][i%13]);
 r.index=stripped([r.title,r.short,place(r),country(r),r.country,r.sport,r.distances,r.host,r.venue].join(' '));
});
const ordered=catalog.slice(0,UPCOMING).sort(/* Sort editions by ISO race date. */ (a,b)=>a.date.localeCompare(b.date));
const cityChoices=['Charlotte','Tokyo','Boston','London','Berlin','Chicago','Cape Town','New York','Chamonix-Mont-Blanc','Wilmington'];
// Offer matching cities without showing the same location twice.
const places=[...new Set(ordered.map(/* Group nearby suburbs under their city. */ r=>nearest(r)))].sort();
// Test the area filter.
function near(r,where){return !where||nearest(r)===where||r.city===where}
// Match the selected distance against this edition.
function byDistance(r,target){
 if(!target)return true;
 if(target==='Ultra')return r.sport==='Ultra';
 return r.distances.split(',').some(/* Match one complete distance label. */ d=>d.trim().toLowerCase()===target.toLowerCase());
}
// Require all words in the search.
function byTerm(r){return stripped(query).split(/\s+/).every(/* Require this search word in the race index. */ t=>r.index.includes(t))}
// Show one timed acknowledgement.
function toast(message){
 clearTimeout(toastClock);$('#notice').textContent=message;$('#notice').classList.add('visible');
 toastClock=setTimeout(/* Dismiss the current notice. */ ()=>$('#notice').classList.remove('visible'),2300);
}
// Build a synchronized bookmark control.
function saveBtn(i,css=''){
 const selected=saved.has(i);
 return btn('save:'+i,icon('bookmark',18)+(css.includes('full')?(selected?'Saved':'Save race'):''),'mark '+css+(selected?' marked':''),selected?'Remove from saved':'Save race','aria-pressed="'+selected+'"');
}
// Persist the saved race and update any matching controls.
const savingRaces=new Set();
// Persist signed-in favorites before updating their visible state.
async function toggleSave(i){
 if(savingRaces.has(i))return;
 if(runner?.signedIn){
  savingRaces.add(i);
  try{
   const response=await fetch('/api/favorite',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:catalog[i].id,saved:!saved.has(i),alerts:false})});
   if(!response.ok)throw Error();
  }catch{toast('Could not update your saved races. Please try again.');return}
  finally{savingRaces.delete(i)}
 }
 saved.has(i)?saved.delete(i):saved.add(i);
 if(!runner?.signedIn)try{localStorage.setItem('we-study-saved',JSON.stringify([...saved]))}catch{}
 updateSavedCount();
 all('[data-act="save:'+i+'"]').forEach(/* Update every visible copy of this bookmark. */ el=>el.outerHTML=saveBtn(i,el.classList.contains('full')?'full':''));
 if(view==='saved')showSaved();
 if(modal.open){const msg=modal.querySelector('.saveMessage');if(msg)msg.textContent=saved.has(i)?(runner?.signedIn?'Saved to your account':'Saved on this device'):'Removed from saved'}
 else toast(saved.has(i)?'Race saved':'Removed from saved');
}
// Compose a race preview for the directory.
function tile(i){
 const r=catalog[i];
 return `<article class="tile"><button class="tileHit" data-act="detail:${i}"><div class="image">${coverPicture(r)}<span>${r.sport}</span></div><div class="tileCopy"><div class="sub">${esc(longDate(r))}</div><h3>${esc(r.short)}</h3><p>${esc(place(r))}${r.distances?' · '+esc(r.distances):''}</p></div></button>${saveBtn(i)}${compareBtn(i)}</article>`;
}
// Compose a compact event listing.
function row(i,style=''){
 const r=catalog[i];
 return `<article class="row ${style}"><button class="rowHit" data-act="detail:${i}"><div class="cover">${coverPicture(r)}</div><div class="rowCopy"><div class="sub">${esc(longDate(r))}</div><h3>${esc(r.short)}</h3><p>${esc(place(r))}</p><div class="tags"><span>${r.sport}</span>${r.distances?'<span>'+esc(r.distances)+'</span>':''}</div></div></button>${saveBtn(i)}${compareBtn(i)}</article>`;
}
// Give an empty collection a way back to discovery.
function empty(title,sub,action='reset',label='Clear filters'){
 return `<div class="empty">${icon(action==='explore'?'bookmark':'search',27)}<h3>${title}</h3><p>${sub}</p>${btn(action,label,'solid')}</div>`;
}
// Present the shared local shortlist.
function showSaved(){
 const items=ordered.filter(/* Keep bookmarked editions. */ r=>saved.has(r.i));
 
 root.innerHTML=`<div class="wrap directory saved"><h1>Saved races</h1>${items.length?`<div class="spread total"><p>${items.length} saved on this device</p>${btn('download:all',icon('calendar-plus',16)+'Export calendar','outline')}</div><div class="tiles">${items.map(/* Render a saved race card. */ r=>tile(r.i)).join('')}</div>`:empty('Your shortlist starts here','Tap the bookmark on a race to save it here.','explore','Find a race')}</div>${foot()}`;
}
// Native dialogs supply keyboard focus trapping and Escape dismissal.
function showDialog(type,body,title){
 closeMega();if(!modal.open)lastFocus=document.activeElement;
 activeDialog=type;
 modal.className=type;
 modal.setAttribute('aria-label',title);
 modal.innerHTML=btn('close',icon('x',19),'close','Close')+body;
 if(!modal.open)modal.showModal();
 document.body.classList.add('locked');
 modal.scrollTop=0;
 modal.querySelector('input[type="search"]')?.focus();
}
// Restore keyboard focus after dismissing the dialog.
function closeDialog(){
 modal.close();modal.innerHTML='';document.body.classList.remove('locked');activeDialog='';
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
modal.addEventListener('cancel',/* Route Escape through the shared focus cleanup. */ e=>{e.preventDefault();closeDialog()});
modal.addEventListener('click',/* Dismiss clicks outside the dialog bounds. */ e=>{
 if(e.target!==modal)return;
 const box=modal.getBoundingClientRect();
 if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)closeDialog();
});
// Search the embedded catalog or its cities.
function searchDialog(isCity=false){
 showDialog('lookup',`<h2>${isCity?'Choose a city':'Find a race'}</h2><label>${icon('search')}<input type="search" placeholder="${isCity?'Search cities':'Race, city or country'}" aria-label="Search"></label><div class="hits"></div>`,isCity?'Select location':'Race search');
 const input=modal.querySelector('input');
 // Match the text as the runner types inside the dialog.
 function renderHits(){
  const term=stripped(input.value);
  if(isCity){
   const choices=term?places.filter(/* Match the original city or its translated alias. */ c=>stripped(c).includes(term)||cinemaLocale.cityAlias(c).includes(term)):cityChoices;
   $('.hits').innerHTML=(!term?btn('place:',icon('earth')+'All cities','hit'):'')+choices.slice(0,16).map(/* Offer a direct city filter. */ c=>btn('place:'+c,icon('map-pin')+esc(c),'hit')).join('')||'<p>No cities found.</p>';
  }else{
   const hits=term?ordered.filter(/* Check each race against the full query. */ r=>term.split(/\s+/).every(/* Match a single search word. */ t=>r.index.includes(t))):[0,3,77,125,15].map(/* Resolve a suggested race by index. */ i=>catalog[i]);
   $('.hits').innerHTML='<p>'+(term?hits.length+' results':'Suggested races')+'</p>'+hits.slice(0,6).map(/* Open the matching edition from its preview. */ r=>btn('detail:'+r.i,'<img src="'+src(r.photo)+'" alt=""><span>'+esc(r.short)+'<small>'+esc(place(r))+' · '+date(r.date)+'</small></span>','hit')).join('')+(hits.length?btn('searchAll','Browse results','outline more'):'<p>Try a city or a shorter race name.</p>');
  }
 }
 input.oninput=renderHits;input.onkeydown=/* Choose the first result on Enter. */ e=>{if(e.key==='Enter')modal.querySelector('.hits button')?.click()};
 renderHits();
}
// Export all-day race dates in iCalendar format.
function download(key){
 const events=key==='all'?ordered.filter(/* Export only the saved editions. */ r=>saved.has(r.i)):[catalog[+key]];
 const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 const clean=/* Escape text fields for iCalendar. */ s=>s.replaceAll('\\','\\\\').replace(/[,;]/g,/* Prefix field separators with a backslash. */ x=>'\\'+x).replace(/\r?\n/g,'\\n');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WorldEndurance//Calendar//EN'];
 for(const r of events){
  const end=new Date((r.endDate||r.date)+'T00:00:00Z');end.setUTCDate(end.getUTCDate()+1);
  lines.push('BEGIN:VEVENT','UID:'+r.id+'@worldendurance.local','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+r.date.replaceAll('-',''),'DTEND;VALUE=DATE:'+end.toISOString().slice(0,10).replaceAll('-',''),'SUMMARY:'+clean(r.title),'LOCATION:'+clean(place(r)),'URL:'+r.url,'END:VEVENT');
 }
 lines.push('END:VCALENDAR','');
 const el=document.createElement('a');el.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));el.download=(key==='all'?'WorldEndurance':events[0].id)+'.ics';document.body.append(el);el.click();el.remove();setTimeout(/* Release the download URL after the browser has used it. */ ()=>URL.revokeObjectURL(el.href),10000);
}
