// WorldEndurance Cinema • local race matching, side-by-side comparison and post-race notes.
const runnerStore = { compare: 'we-cinema-shortlist-v1', reviews: 'we-cinema-notes-v1' };
const runnerPrefs = {sport:'',distance:'',country:'',month:'',fee:'',open:false,currency:''};
const runnerArchive = {term:'',country:'',distance:'',sort:'recent',mine:false,limit:12};
let runnerLimit=6, runnerExact=false, runnerChoices=null, runnerNotes=null;

// Handle file previews that disallow browser storage without breaking a session.
function runnerRead(key,fallback) {
 try {
  const raw=localStorage.getItem(key);
  if(raw) return JSON.parse(raw)??fallback;
 } catch {}
 return fallback;
}
// Return the persistence result so that the review confirmation is accurate.
function runnerWrite(key,data) {
 try {localStorage.setItem(key,JSON.stringify(data));return true} catch {return false}
}
// Resolve local IDs only when the catalog and its indices are available.
function runnerCompared() {
 if(!runnerChoices){
  const ids=runnerRead(runnerStore.compare,[]);
  const valid=new Map(ordered.map(/* Look up each current edition by its persistent race ID. */ r=>[r.id,r.i]));
  runnerChoices=Array.isArray(ids)?[...new Set(ids.map(/* Restore the slot by ID even if catalog order changed. */ id=>valid.get(id)).filter(Number.isInteger))].slice(0,3):[];
 }
 return runnerChoices;
}
// Expose the comparison count for navigation badges.
function compareCount(){return runnerCompared().length}
// Share the same toggle across race tiles, search results and the event panel.
function compareBtn(i) {
 const selected=runnerCompared().includes(i);
 return btn('toolToggle:'+i,icon(selected?'check':'scale',17),'compareBtn'+(selected?' selected':''),selected?'Remove from comparison':'Add to comparison','aria-pressed="'+selected+'"');
}
// Present a local link to the comparison after a selection without changing screens.
function runnerTray() {
 document.querySelector('#runnerTray')?.remove();
 if(!compareCount()||view==='compare'||document.querySelector('dialog[open]'))return;
 const tray=document.createElement('aside');
 tray.id='runnerTray';
 tray.setAttribute('aria-label','Current comparison');
 tray.innerHTML=btn('compare',icon('scale',18)+'Compare races ('+compareCount()+'/3)'+icon('chevron-right',16))+btn('toolHide',icon('x',16),'','Hide comparison shortcut');
 root.append(tray);
}
// Apply each change once, then update matching controls without replacing the focused button.
function runnerSet(indices,showTray=false){
 runnerChoices=[...new Set(indices)].filter(/* Accept only valid upcoming editions. */ i=>Number.isInteger(i)&&i>=0&&i<UPCOMING).slice(0,3);
 runnerWrite(runnerStore.compare,runnerChoices.map(/* Store stable IDs instead of array positions. */ i=>catalog[i].id));
 document.querySelectorAll('[data-act^="toolToggle:"]').forEach(/* Synchronize every visible toggle for the race. */ node=>{
  const selected=runnerChoices.includes(+node.dataset.act.split(':')[1]);
  node.classList.toggle('selected',selected);
  node.setAttribute('aria-pressed',String(selected));
  node.title=selected?'Remove from comparison':'Add to comparison';
  node.setAttribute('aria-label',node.title);
  node.innerHTML=icon(selected?'check':'scale',17);
 });
 document.querySelectorAll('[data-compare-count]').forEach(/* Hide the count when the comparison is empty. */ node=>node.textContent=compareCount()||'');
 document.querySelector('#runnerTray')?.remove();
 if(view==='compare')compareView();else if(showTray)runnerTray();
}
// Keep the three slots unique and offer deliberate replacement if full.
function runnerToggle(i){
 const selected=runnerCompared();
 if(selected.includes(i))runnerSet(selected.filter(/* Remove just the chosen race. */ k=>k!==i),true);
 else if(selected.length<3)runnerSet([...selected,i],true);
 else showDialog('lookup runnerReplace','<h2>Replace a race</h2><p>Choose a race to swap for '+esc(catalog[i].short)+'.</p>'+selected.map(/* Offer each occupied slot as a replacement target. */ (k,j)=>btn('toolSwap:'+j+'-'+i,esc(catalog[k].short)+icon('rotate-ccw',16),'hit menuItem')).join('')+btn('compare','View comparison','outline more'),'Replace a race');
}
// Search each free slot using a name, destination, provider ID or a saved bookmark.
function runnerChoose(slot) {
 const selected=runnerCompared();
 showDialog('lookup runnerPick','<h2>'+(slot<selected.length?'Change race':'Add a race')+'</h2><label>'+icon('search')+'<input type="search" aria-label="Find a race to compare" placeholder="Race, city or ID"></label><div id="runnerOptions" class="hits"></div>','Select race');
 const input=document.querySelector('.runnerPick input'),box=document.querySelector('#runnerOptions');
 // Keep the search field usable as matching editions change.
 function fillPicker(){
  const words=stripped(input.value).split(/\s+/);
  const matches=ordered.filter(/* Exclude races already in the comparison. */ r=>!selected.includes(r.i)&&words.every(/* Match each term against the race text or provider IDs. */ w=>(r.index+' '+stripped(r.id)+' '+(r.sourceId||'')).includes(w)));
  if(!input.value)matches.sort(/* Surface bookmarked races first in an empty search. */ (a,b)=>Number(saved.has(b.i))-Number(saved.has(a.i)));
  box.innerHTML='<p>'+(matches.length?matches.length+' available races':'Try a different name or city.')+'</p>'+matches.map(/* Select this result for the active slot. */ r=>btn('toolSwap:'+slot+'-'+r.i,
    '<img loading="lazy" src="'+src(r.photo)+'" alt=""><span>'+esc(r.short)+'<small>'+esc(place(r))+' · '+esc(date(r.date,{day:'numeric',month:'short',year:'numeric'}))+'</small></span>'+(saved.has(r.i)?icon('bookmark',16):''),'hit')).join('');
  box.scrollTop=0;
 }
 input.oninput=fillPicker;
 input.onkeydown=/* Use Enter to accept the first matching result. */ e=>{if(e.key==='Enter'){e.preventDefault();box.querySelector('button')?.click()}};
 fillPicker();
}
// Build a text comparison with organizer links for sharing without a hosted URL.
function runnerCopy(){
 const report=runnerCompared().map(/* Format one edition and its organizer link. */ i=>{
  const r=catalog[i];
  return [r.short,place(r)+' · '+longDate(r),[r.sport,r.distances].filter(Boolean).join(' · '),runnerStatus(r),r.url].join('\n');
 }).join('\n\n');
 // Let a runner manually copy the same text in offline file viewers.
 function manualCopy(){
  showDialog('runnerText','<h2>Copy comparison</h2><textarea aria-label="Comparison text" readonly>'+esc(report)+'</textarea>','Copy comparison');
  document.querySelector('.runnerText textarea').select();
 }
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(report).then(/* Confirm only after the clipboard write succeeds. */ ()=>toast('Comparison copied')).catch(manualCopy);
 else manualCopy();
}
// A date alone never implies open registration.
function runnerStatus(r){
 return ({open:'Open at last check',closed:'Closed at last check',sold_out:'Sold out at last check'})[r.status]||'Check with organizer';
}
// Pair each race photograph with a direct detail link and an independent removal control.
function runnerSlot(r,slot){
 if(!r)return btn('toolChoose:'+slot,icon('plus',23)+'Add a race','rtAdd','Add race '+(slot+1));
 return '<article class="rtSlot">'+btn('detail:'+r.i,'<img src="'+src(r.photo)+'" alt=""><strong>'+esc(r.short)+'</strong>','rtSlotPhoto')+
 btn('toolToggle:'+r.i,icon('x',17),'rtDrop','Remove '+r.short)+
 '<div>'+btn('toolChoose:'+slot,'Change race')+saveBtn(r.i)+'</div></article>';
}
// Lay out equal-width columns and let the matrix scroll as a unit on a narrow device.
function compareView(){
 document.querySelector('#runnerTray')?.remove();
 const selected=runnerCompared().map(/* Resolve current editions in slot order. */ i=>catalog[i]),n=selected.length;
 const fields=[
  ['Date',/* Include both dates for multi-day races. */ r=>longDate(r)],['Location',/* Show the city with its region or country. */ r=>place(r)],['Discipline',/* Use the listed sport. */ r=>r.sport],['Distance',/* Keep all offered distances. */ r=>r.distances],
  ['Registration',runnerStatus],['Entry fee',/* Leave unlisted fees blank. */ r=>r.price!=null?money(r):''],['Format',/* Show the provider’s participation format. */ r=>r.format],
  ['Elevation gain',/* Distinguish zero gain from missing elevation. */ r=>r.elevationGain!=null?r.elevationGain.toLocaleString()+' m':''],['Organizer',/* Name the organizer when available. */ r=>r.host],['Source',/* Identify the directory that supplied the race. */ r=>r.source],
  ['Checked',/* Keep the source check on its original calendar day. */ r=>r.checkedAt?date(r.checkedAt.slice(0,10),{month:'short',day:'numeric',year:'numeric'}):'']
 ];
 const rows=fields.filter(/* Omit elevation if no selected race lists it. */ ([name,format])=>name!=='Elevation gain'||selected.some(format)).map(/* Build one row per attribute. */ ([name,format])=>'<div class="rtCompareRow"><span>'+name+'</span>'+selected.map(/* Mark absent facts explicitly in each column. */ r=>'<div>'+(esc(format(r))||'<span>Not listed</span>')+'</div>').join('')+'</div>').join('');
 const actions=(n>=2?btn('toolCopy','Copy comparison','outline'):'')+(n?btn('toolClear','Clear all','outline'):'');
 const options=[['Spring marathons',125,130],['Mountain ultras',306,307],['Autumn majors',231,244]];
 const starters=options.map(/* Link a suggested pairing to its two race IDs. */ ([title,a,b])=>btn('toolPair:'+a+'-'+b,'<img src="'+src(catalog[a].photo)+'" alt=""><span><b>'+title+'</b><small>'+esc(catalog[a].city)+' &amp; '+esc(catalog[b].city)+'</small></span>'+icon('chevron-right',18),'rtPair')).join('');
 root.innerHTML='<section class="wrap runnerTools"><div class="rtHead"><div><h1>Compare races</h1><p>Choose up to three events to see how they line up.</p></div><div class="rtActions">'+actions+'</div></div>'+
 (n===2?btn('toolChoose:2',icon('plus',17)+'Add a third race','outline rtThird'):'')+
 '<div class="rtMatrix" tabindex="0" aria-label="Race comparison"><div class="rtSheet rtN'+n+'"><div class="rtSlots">'+Array.from({length:n===2?2:3},/* Render a race or an empty picker for this slot. */ (_,j)=>runnerSlot(selected[j],j)).join('')+'</div>'+
 (n>=2?rows+'<div class="rtCompareRow rtLinks"><span>Event details</span>'+selected.map(/* Open the corresponding edition from each column. */ r=>'<div>'+btn('detail:'+r.i,'View race '+icon('chevron-right',14),'outline')+'</div>').join('')+'</div>':'')+'</div></div>'+
 (n===0?'<h2 class="rtSubtitle">Start with a pair</h2><div class="rtPairs">'+starters+'</div>':n===1?'<p class="rtNote">Add one more race to see the comparison.</p>':'<p class="rtNote">Entry details can change. Check the organizer’s page before booking travel.</p>')+
 '</section>'+foot();
}
// Share the same native select layout between the archive and the ranking form.
function runnerSelect(field,label,options,value,any){
 return '<label class="rtSelect">'+label+'<span><select name="'+field+'">'+(any?'<option value="">'+any+'</option>':'')+options.map(/* Normalize labeled and plain options for the same picker. */ option=>{
  const [key,text]=Array.isArray(option)?option:[option,option];
  return '<option value="'+esc(key)+'"'+(key===value?' selected':'')+'>'+esc(text)+'</option>';
 }).join('')+'</select>'+icon('chevron-down',16)+'</span></label>';
}
// List only countries represented in the current dataset.
function runnerCountries(items){
 return [...new Map(items.map(/* Deduplicate destinations by country code. */ r=>[r.country,country(r)]))].sort(/* Alphabetize the displayed country names. */ (a,b)=>a[1].localeCompare(b[1]));
}
// Use race types and exact distance entries rather than matching “Marathon” inside “Half marathon”.
function runnerDistance(r,d){
 return (r.distances||'').split(',').some(/* Compare whole distance names without case differences. */ s=>s.trim().toLowerCase()===d.toLowerCase());
}
// Normalize the score over selected preferences only. Missing fields can never earn points.
function runnerRank(r,p){
 const actual=p.fee===''?null:moneyValue(r), hasFee=Number.isFinite(actual);
 const tests=[
  [p.sport,4,r.sport===p.sport,r.sport,'Discipline'],
  [p.distance,3,runnerDistance(r,p.distance),p.distance,'Distance'],
  [p.country,2,r.country===p.country,country(r),'Country'],
  [p.month,2,r.date.startsWith(p.month),p.month&&r.date.startsWith(p.month)?date(r.date,{month:'long',year:'numeric'}):'','Month'],
  [p.fee!=='',2,hasFee&&actual<=Number(p.fee),hasFee?money(r):'',hasFee?'Over budget':'Fee unlisted'],
  [p.open,2,r.status==='open','Open at last check',runnerStatus(r)]
 ].filter(/* Include only preferences the runner selected. */ item=>item[0]);
 const max=tests.reduce(/* Sum the available points. */ (sum,t)=>sum+t[1],0),points=tests.reduce(/* Award only the weights of passed tests. */ (sum,t)=>sum+(t[2]?t[1]:0),0);
 return {r,points,max,score:max?Math.round(points/max*100):null,yes:tests.filter(/* Keep met preferences. */ t=>t[2]).map(/* Show the matching race facts. */ t=>t[3]),no:tests.filter(/* Keep unmet or unknown preferences. */ t=>!t[2]).map(/* Explain the gaps in the score. */ t=>t[4])};
}
// A match score is always accompanied by the actual preferences that were met.
function runnerMatchCard({r,score,yes,no}){
 const reason=yes.length?'<div class="rtYes">'+icon('check',15)+esc(yes.join(' · '))+'</div>':'';
 const gap=no.length?'<div class="rtMiss">Unmet or unknown · '+esc(no.join(' · '))+'</div>':'';
 return '<article class="rtResult"><button data-act="detail:'+r.i+'"><img loading="lazy" src="'+src(r.photo)+'" alt=""><div><small>'+esc(longDate(r))+'</small><h3>'+esc(r.short)+'</h3><p>'+esc(place(r))+(r.distances?' · '+esc(r.distances):'')+'</p>'+reason+gap+'</div></button>'+
 '<div class="rtScore"><strong>'+score+'<span>%</span></strong><small>Match</small></div><div class="rtIconActions">'+compareBtn(r.i)+saveBtn(r.i)+'</div></article>';
}
// Render an actual race preview before any filters and rank selected preferences as they change.
function runnerMatches(){
 const box=document.querySelector('#rtResults'),p=runnerPrefs;
 if(!box)return;
 const hint=document.querySelector('#rtSummary');
 if(!p.sport&&!p.distance&&!p.country&&!p.month&&p.fee===''&&!p.open){
  hint.textContent='Choose a preference';
  const ideas=[['Spring marathons','Road · April 2027','road10'],['On the trails','Trail · United States','trail0'],['A race in Japan','Marathon · Japan','city2']];
  box.innerHTML='<h2>Start with an idea</h2><div class="rtIdeas">'+ideas.map(/* Make each photograph apply its preset. */ ([title,info,photo],i)=>btn('toolIdea:'+i,'<img src="'+src(photo)+'" alt=""><span><strong>'+title+'</strong><small>'+info+'</small></span>'+icon('chevron-right',23),'rtIdea')).join('')+'</div>';
  return;
 }
 const candidates=ordered.map(/* Score each race against current preferences. */ r=>runnerRank(r,p)).filter(/* Require at least one match. */ item=>item.points>0).sort(/* Break equal scores by earlier start date. */ (a,b)=>b.points-a.points||a.r.date.localeCompare(b.r.date));
 const exact=candidates.filter(/* Require every selected criterion to pass. */ item=>item.points===item.max);
 const ranked=runnerExact?exact:candidates;
 const filter=exact.length&&exact.length<candidates.length?'<label class="rtCheck"><input type="checkbox" id="rtExact" '+(runnerExact?'checked':'')+'>100% <span>Match</span></label>':'';
 const total=ranked.length+' '+(ranked.length===1?'match':'matches');
 hint.textContent='Show '+total;
 box.innerHTML='<div class="spread rtMatchTitle"><h2>Your matches</h2><div>'+filter+'<p aria-live="polite">'+total+'</p></div></div>'+
 (ranked.length?ranked.slice(0,runnerLimit).map(runnerMatchCard).join('')+
 (ranked.length>runnerLimit?btn('toolMoreMatches','More matches','outline more'):''):
 '<div class="empty"><h3>No matches found</h3><p>Try another preference. Races without a listed fee cannot match a budget.</p>'+btn('toolResetMatch','Reset preferences','solid')+'</div>');
 const toggle=box.querySelector('#rtExact');
 if(toggle)toggle.onchange=/* Toggle exact matches while preserving keyboard focus. */ ()=>{
  runnerExact=toggle.checked;runnerLimit=6;runnerMatches();
  box.querySelector('#rtExact')?.focus({preventScroll:true});
 };
}
// The default view deliberately starts without inferring the runner’s location or experience.
function matchView(){
 const p=runnerPrefs;
 if(p.currency!==currencyCode){p.currency=currencyCode;p.fee='';runnerExact=false}
 const periods=[...new Set(ordered.map(/* Use the year and month as a stable key. */ r=>r.date.slice(0,7)))].map(/* Present a readable month and year. */ m=>[m,date(m+'-01',{month:'long',year:'numeric'})]);
 root.innerHTML='<section class="wrap runnerTools"><div class="rtHead"><div><h1>Race Match Studio</h1><p>Tell us what matters to you. See which races fit and why.</p></div>'+btn('compare',icon('scale',17)+'Compare races','outline')+'</div>'+
 '<div class="rtStudio"><form id="rtPrefs"><div class="spread"><h2>Preferences</h2>'+btn('toolResetMatch','Reset','rtReset')+'</div><div class="rtFields">'+
 runnerSelect('sport','Discipline',['Road','Trail','Ultra','Triathlon','Cycling'],p.sport,'Any sport')+
 runnerSelect('distance','Distance',['5K','10K','Half marathon','Marathon','50K','100K','70.3 mi'],p.distance,'Any distance')+
 runnerSelect('country','Country',runnerCountries(ordered),p.country,'Anywhere')+
 runnerSelect('month','Target month',periods,p.month,'Any month')+
 '<label class="rtFee">Maximum entry fee ('+esc(currencyCode)+')<input type="number" inputmode="decimal" min="0" step="any" name="fee" placeholder="No limit" value="'+esc(p.fee)+'"></label>'+
 '<label class="rtCheck"><input type="checkbox" name="open" '+(p.open?'checked':'')+'>Prefer open registration</label></div><button id="rtSummary" class="solid" type="submit"></button>'+
 '<details><summary>How the score works</summary><p>Discipline earns 4 points, distance earns 3, and each other preference earns 2. A score of 100% means every selected preference matches.</p><p>Unlisted details earn no points. Fees may use estimated exchange rates. Registration reflects the last source check.</p></details></form>'+
 '<section id="rtResults" tabindex="-1"></section></div></section>'+foot();
 const form=document.querySelector('#rtPrefs');
 form.oninput=/* Rank races again as preferences change. */ ()=>{
  const data=new FormData(form);
  for(const field of ['sport','distance','country','month','fee'])p[field]=data.get(field)||'';
  p.open=data.has('open');runnerExact=false;runnerLimit=6;runnerMatches();
 };
 form.onsubmit=/* Bring the live results into view without submitting data. */ e=>{
  e.preventDefault();
  const box=document.querySelector('#rtResults');
  box.focus({preventScroll:true});box.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 runnerMatches();
}
// Limit archived entries to completed editions and never convert registration into a date label.
function runnerPast(){
 return catalog.slice(UPCOMING).filter(/* Exclude editions unfinished at the snapshot cutoff. */ r=>(r.endDate||r.date)<'2026-12-14').sort(/* Put the most recently completed races first. */ (a,b)=>(b.endDate||b.date).localeCompare(a.endDate||a.date));
}
// Parse and validate only local reviews that correspond to a real completed edition.
function runnerReviews(){
 if(!runnerNotes){
  const raw=runnerRead(runnerStore.reviews,{});
  runnerNotes=Object.create(null);
  for(const r of runnerPast()){
   const rec=raw[r.id];
   if(Number.isInteger(rec?.rating)&&rec.rating>=1&&rec.rating<=5)runnerNotes[r.id]={rating:rec.rating,note:String(rec.note||'').slice(0,1200)};
  }
 }
 return runnerNotes;
}
// Draw a small filled or hollow star with the same stroke and proportions as the other icons.
function runnerStar(filled=true){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" fill="'+(filled?'currentColor':'none')+'"><path d="M12 2.5l3 6.2 6.8 1-4.9 4.8 1.1 6.8-6-3.2-6 3.2 1.1-6.8-4.9-4.8 6.8-1z"/></svg>';
}
// Assemble one finished listing with the runner’s own rating if present.
function runnerHistoryCard(r){
 const record=runnerReviews()[r.id];
 const grade=record?'<div class="rtGrade">'+runnerStar()+record.rating+'/5</div>':'';
 return '<article class="rtHistory"><img loading="lazy" src="'+src(r.photo)+'" alt=""><div><small>'+esc(longDate(r))+'</small><h3>'+esc(r.short)+'</h3><p>'+esc(place(r))+' · '+esc(r.distances||r.sport)+'</p>'+
 (record?.note?'<p class="rtQuote" data-no-translate>'+esc(record.note)+'</p>':'')+'</div><div class="rtReviewActions">'+grade+btn('toolReview:'+r.i,record?'Edit review':'Review race','outline')+'</div></article>';
}
// Keep the search controls and keyboard position stable when narrowing the archive.
function runnerFilterArchive(){
 const p=runnerArchive,box=document.querySelector('#rtPastRows'),notes=runnerReviews();
 if(!box)return;
 const terms=stripped(p.term).split(/\s+/);
 const items=runnerPast().filter(/* Apply all selected archive filters. */ r=>(!p.country||r.country===p.country)&&(!p.distance||runnerDistance(r,p.distance))&&(!p.mine||notes[r.id])&&terms.every(/* Require every search term to match. */ t=>r.index.includes(t)));
 if(p.sort==='oldest')items.reverse();
 if(p.sort==='rated')items.sort(/* Rank personal ratings above unrated editions. */ (a,b)=>(notes[b.id]?.rating||0)-(notes[a.id]?.rating||0));
 document.querySelector('#rtPastCount').textContent=items.length+(items.length===1?' past race':' past races');
 box.innerHTML=items.slice(0,p.limit).map(runnerHistoryCard).join('')+(items.length>p.limit?btn('toolMorePast','Show more','outline more'):'')||
 '<div class="empty"><h3>'+(p.mine&&!Object.keys(notes).length?'No reviews yet':'No matching races')+'</h3><p>'+(p.mine?'Open a finished race to add your first rating.':'Try another race or location.')+'</p>'+btn('toolResetPast','See all past races','solid')+'</div>';
}
// Open the finished race collection with real fields and a private reviews filter.
function archiveView(){
 const p=runnerArchive,items=runnerPast();
 root.innerHTML='<section class="wrap runnerTools"><div class="rtHead"><div><h1>Past races &amp; reviews</h1><p>Keep a private record of the races you finished. Reviews stay in this browser.</p></div>'+btn('calendar',icon('calendar-days',16)+'Upcoming races','outline')+'</div>'+
 '<form id="rtArchive"><label class="rtSearch">Search archive<span>'+icon('search')+'<input name="term" type="search" placeholder="Race, city or country" value="'+esc(p.term)+'"></span></label>'+
 runnerSelect('country','Country',runnerCountries(items),p.country,'All countries')+
 runnerSelect('distance','Distance',['5K','Half marathon','Marathon'],p.distance,'All distances')+
 runnerSelect('sort','Sort by',[['recent','Most recent'],['oldest','Oldest first'],['rated','My highest rated']],p.sort,'')+'</form>'+
 '<div class="rtPastBar"><span id="rtPastCount" aria-live="polite"></span><label class="rtCheck"><input type="checkbox" id="rtMyReviews" '+(p.mine?'checked':'')+'>My reviews</label>'+btn('toolResetPast','Reset','rtReset')+'</div><div id="rtPastRows"></div></section>'+foot();
 const form=document.querySelector('#rtArchive');
 form.onsubmit=/* Keep archive searches within the current page. */ e=>e.preventDefault();
 form.oninput=/* Refresh the filtered archive without replacing its inputs. */ ()=>{
  const data=new FormData(form);
  for(const key of ['term','country','distance','sort'])p[key]=data.get(key)||'';
  p.limit=12;runnerFilterArchive();
 };
 document.querySelector('#rtMyReviews').onchange=/* Switch between all editions and reviewed races. */ e=>{p.mine=e.target.checked;p.limit=12;runnerFilterArchive()};
 runnerFilterArchive();
}
// Edit a single local review with accessible keyboard and pointer rating controls.
function runnerReview(i){
 const r=runnerPast().find(/* Allow reviews only for completed editions. */ item=>item.i===i);
 if(!r)return;
 const notes=runnerReviews(),prior=notes[r.id];
 const ratings=[1,2,3,4,5].map(/* Expose each star as a labeled rating option. */ n=>'<label><input type="radio" name="rating" value="'+n+'" aria-label="'+n+' out of 5" '+(n===prior?.rating?'checked':'')+' required>'+runnerStar(false)+'</label>').join('');
 showDialog('runnerReview','<div class="rtEdition">'+esc(longDate(r))+'</div><h2>'+esc(r.short)+'</h2><div class="rtOrigin">'+esc(place(r))+' · <a target="_blank" rel="noopener noreferrer" href="'+esc(r.sourceUrl||r.url)+'">Event source '+icon('external-link',14)+'</a></div>'+
 '<form id="rtNoteForm"><fieldset><legend>Your rating</legend>'+ratings+'</fieldset><label>Race notes<textarea name="note" maxlength="1200" rows="4" placeholder="What would you tell someone running it next year?">'+esc(prior?.note||'')+'</textarea></label>'+
 '<p>Private to this browser. Nothing is posted publicly.</p><div class="spread">'+(prior?btn('toolDelete:'+i,'Remove review','rtDelete'):btn('close','Cancel','outline'))+'<button type="submit" class="solid">Save review</button></div></form>',prior?'Edit review':'Review race');
 const form=document.querySelector('#rtNoteForm');
 form.onsubmit=/* Validate and save a private review in this browser. */ e=>{
  e.preventDefault();
  const data=new FormData(form),rating=Number(data.get('rating'));
  if(!Number.isInteger(rating)||rating<1||rating>5)return;
  notes[r.id]={rating,note:String(data.get('note')||'').trim().slice(0,1200)};
  const ok=runnerWrite(runnerStore.reviews,notes);
  closeDialog();runnerFilterArchive();toast(ok?'Review saved in this browser':'Review saved for this session');
 };
}
// Connect the tool-specific controls to the application's click dispatcher.
function toolAction(key,value,control){
 switch(key){
  case 'toolToggle':runnerToggle(+value);break;
  case 'toolHide':document.querySelector('#runnerTray')?.remove();break;
  case 'toolChoose':runnerChoose(+value);break;
  case 'toolSwap':{
   const [slot,i]=value.split('-').map(Number),ids=runnerCompared().slice();
   ids[Math.min(slot,ids.length)]=i;closeDialog();runnerSet(ids,true);break;
  }
  case 'toolPair':runnerSet(value.split('-').map(Number));break;
  case 'toolClear':runnerSet([]);break;
  case 'toolCopy':runnerCopy();break;
  case 'toolIdea':case 'toolResetMatch':{
   const preset=[{sport:'Road',distance:'Marathon',month:'2027-04'},{sport:'Trail',country:'US'},{distance:'Marathon',country:'JP'}][+value];
   Object.assign(runnerPrefs,{sport:'',country:'',distance:'',month:'',fee:'',open:false},key==='toolIdea'?preset:{});
   runnerExact=false;runnerLimit=6;matchView();
   if(key==='toolIdea'&&matchMedia('(max-width:767px)').matches)document.querySelector('#rtResults').scrollIntoView({block:'start'});
   break;
  }
  case 'toolMoreMatches':runnerLimit+=6;runnerMatches();break;
  case 'toolMorePast':runnerArchive.limit+=12;runnerFilterArchive();break;
  case 'toolResetPast':Object.assign(runnerArchive,{term:'',country:'',distance:'',sort:'recent',mine:false,limit:12});archiveView();break;
  case 'toolReview':runnerReview(+value);break;
  case 'toolDelete':{
   const r=catalog[+value],notes=runnerReviews();
   if(!notes[r.id])break;
   if(!control.dataset.confirm){control.dataset.confirm='yes';control.textContent='Confirm removal';break}
   delete notes[r.id];
   const ok=runnerWrite(runnerStore.reviews,notes);
   closeDialog();runnerFilterArchive();toast(ok?'Review removed':'Removed for this session');break;
  }
 }
}
