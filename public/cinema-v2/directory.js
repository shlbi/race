// Cinema · A shared catalog powers the grid, chronological list, timeline, calendar and race globe.
let nation='',dirStart='',dirEnd='',dirMin='',dirMax='',dirSource='',dirCourse='',dirClimb='',dirSort='first';
const dirModes=[['grid','Grid','grid-2x2'],['list','List','list'],['timeline','Timeline','clock-3'],['calendar','Calendar','calendar-days']];
const dirDisciplines=[['All races','',''],['Road','Road',''],['Marathon','','Marathon'],['Half marathon','','Half marathon'],['Trail','Trail',''],['Ultra','Ultra',''],['Triathlon','Triathlon',''],['Cycling','Cycling','']];
const dirDateOptions=[['all','Any dates'],['this','This month'],['next','Next month'],['30','Next 30 days'],['90','Next 90 days'],['year','This year']];

// Get the current local calendar day for presets without a UTC date shift.
function dirISO(d){
 return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
// Translate relative date shortcuts into inclusive bounds.
function dirDates(key){
 const now=new Date(),y=now.getFullYear(),m=now.getMonth();
 if(key==='this'||key==='next'){
  const start=m+Number(key==='next');
  return [dirISO(new Date(y,start,1)),dirISO(new Date(y,start+1,0))];
 }
 if(key==='30'||key==='90')return [dirISO(now),dirISO(new Date(y,m,now.getDate()+Number(key)-1))];
 if(key==='year')return [y+'-01-01',y+'-12-31'];
 return ['',''];
}
// Retain entries that pass the same predicates regardless of the selected presentation.
function matches(r){
 if((sport&&r.sport!==sport)||!byDistance(r,distance)||!byTerm(r)||!near(r,area))return false;
 if((nation&&r.country!==nation)||(period&&!r.date.startsWith(period))||(dirStart&&r.date<dirStart)||(dirEnd&&r.date>dirEnd))return false;
 if((onlyOpen&&r.status!=='open')||(dirSource&&r.source!==dirSource))return false;
 if(dirCourse&&r.sport!==dirCourse)return false;
 if(dirClimb!==''&&(r.elevationGain==null||Number(r.elevationGain)>Number(dirClimb)))return false;
 if(dirMin!==''||dirMax!==''){
  const value=moneyValue(r);
  if(!Number.isFinite(value)||(dirMin!==''&&value<+dirMin)||(dirMax!==''&&value>+dirMax))return false;
 }
 return true;
}
// Clear catalog criteria, view state and globe selection together.
function reset(){
 query=sport=distance=period=area=day=focusedCity=nation=dirStart=dirEnd=dirMin=dirMax=dirSource=dirCourse=dirClimb='';
 onlyOpen=false;month=0;resultLimit=12;atlasLimit=16;dirSort='first';layout='grid';
}
// Sort an independent copy of results, leaving the shared date-ordered list intact.
function dirSorted(items){
 if(dirSort==='last')return items.sort(/* Put later race dates first. */(a,b)=>b.date.localeCompare(a.date));
 if(dirSort==='name')return items.sort(/* Sort by the displayed race name. */(a,b)=>a.short.localeCompare(b.short));
 if(dirSort==='price')return items.sort(/* Move unknown fees to the end and break ties by date. */(a,b)=>(moneyValue(a)??Infinity)-(moneyValue(b)??Infinity)||a.date.localeCompare(b.date));
 return items;
}
// Format singular and plural counts in the same way across views.
function dirCount(n){
 return n+' '+(n===1?'race':'races');
}
// Use localized country names for visible entries and country codes for filtering.
function dirCountries(){
 return [...new Set(ordered.map(/* Collect represented country codes. */r=>r.country))].map(/* Pair each code with its localized name. */code=>[code,country({country:code})]).sort(/* Order countries by their display names. */(a,b)=>a[1].localeCompare(b[1]));
}
// Generate native, keyboard-accessible select choices from labels or code/label pairs.
function dirOptions(choices,selected){
 return choices.map(/* Render a choice and preserve the current selection. */choice=>{
  const [code,title]=Array.isArray(choice)?choice:[choice,choice];
  return '<option value="'+esc(code)+'"'+(selected===code?' selected':'')+'>'+esc(title)+'</option>';
 }).join('');
}
// Limit the city menu to the selected country. Include named suburbs when a deep link requested one.
function dirCities(code){
 const entries=ordered.filter(/* Limit city choices to the chosen country. */r=>!code||r.country===code);
 const options=new Set(entries.map(nearest));
 if(area&&entries.some(/* Keep a selected suburb when its races are available. */r=>r.city===area))options.add(area);
 return [...options].sort(/* List place names alphabetically. */(a,b)=>a.localeCompare(b));
}
// Turn a selected range into a brief label for the search bar.
function dirWhen(){
 if(period)return date(period+'-01',{month:'short',year:'numeric'});
 if(!dirStart&&!dirEnd)return 'Any dates';
 const opts={month:'short',day:'numeric',year:'2-digit'};
 if(dirStart===dirEnd)return date(dirStart,opts);
 if(!dirStart)return 'Until '+date(dirEnd,opts);
 if(!dirEnd)return 'From '+date(dirStart,opts);
 return date(dirStart,opts)+' – '+date(dirEnd,opts);
}
// Change only the replaceable parts of the search controls so typing never costs focus.
function dirToolbar(){
 const count=Number(!!dirCourse)+Number(dirClimb!=='')+Number(!!area)+Number(!!distance)+Number(onlyOpen)+Number(!!dirSource)+Number(dirMin!==''||dirMax!=='');
 $('#dirWhen').textContent=dirWhen();
 $('#dirCountry').value=nation;
 $('#dirFilters').textContent='Filters'+(count?' ('+count+')':'');
 $('#dirClearSearch').hidden=!query;
 const selected=dirDisciplines.findIndex(/* Match the active sport and distance to a shortcut. */([,s,d])=>s===sport&&d===distance);
 $('#dirTypes').innerHTML=dirDisciplines.map(/* Mark the selected discipline tab. */([label],i)=>btn('dirType:'+i,label,'dirTab','','aria-pressed="'+(selected===i)+'"')).join('');
 const entries=[['area',area],['nation',nation&&country({country:nation})],['period',(period||dirStart||dirEnd)&&dirWhen()],['distance',distance],['onlyOpen',onlyOpen?'Open at last check':''],['source',dirSource],['course',dirCourse],['climb',dirClimb!==''?'≤ '+dirClimb+' m':'']];
 if(dirMin!==''||dirMax!=='')entries.push(['price',currencyCode+' '+(dirMin!==''?dirMin:'0')+(dirMax!==''?' – '+dirMax:'+')]);
 if(sport&&selected<0)entries.unshift(['sport',sport]);
 const tags=entries.filter(/* Exclude inactive criteria. */([,v])=>v).map(/* Add a removal button for each active filter. */([key,v])=>btn('remove:'+key,esc(v)+icon('x',14),'dirTag','Remove '+v)).join('');
 $('#dirActive').innerHTML=tags+((tags||query||sport)?btn('clearFilters','Clear all','dirClear'):'');
}
// Create the search page and keep the field active while results update below it.
function explore(){
 root.innerHTML=`<section class="wrap directory dir">
  <div class="dirHeading"><h1 id="dirTitle">Find a race</h1><div>${btn('atlas',icon('earth',18)+'Race map','outline','Race map')}${btn('compare',icon('scale',18)+'Compare races','outline','Compare races')}</div></div>
  <div class="dirSearch">
   <label class="dirQuery">${icon('search',20)}<input id="find" type="search" autocomplete="off" aria-label="Search race, city or country" placeholder="Search race, city or country" value="${esc(query)}">${btn('dirClearQuery',icon('x',16),'','Clear search','id="dirClearSearch"')}</label>
   <label class="dirCountry">${icon('map-pin',18)}<select id="dirCountry" aria-label="Country">${dirOptions([['','All countries'],...dirCountries()],nation)}</select>${icon('chevron-down',15)}</label>
   ${btn('dirWhen',icon('calendar-days',18)+'<span id="dirWhen"></span>'+icon('chevron-down',15),'dirDates','Choose dates')}
   ${btn('filters',icon('sliders-horizontal',17)+'<span id="dirFilters">Filters</span>','dirFilterTrigger')}
  </div>
  <div id="dirTypes" role="group" aria-label="Disciplines"></div><div id="dirActive"></div><div id="result"></div>
 </section>${foot()}`;
 $('#find').oninput=/* Apply each edit to the race search. */e=>{query=e.target.value;dirChanged()};
 $('#find').onkeydown=/* Dismiss the keyboard when the runner presses Enter. */e=>{if(e.key==='Enter')e.target.blur()};
 $('#dirCountry').onchange=/* Clear a city that falls outside the new country. */e=>{
  nation=e.target.value;
  if(area&&!dirCities(nation).includes(area))area='';
  dirChanged();
 };
 results();
}
// Reset pagination and date focus when the criteria themselves change.
function dirChanged(){
 resultLimit=12;day=focusedCity='';atlasLimit=16;month=0;refreshResults();
}
// Share the active filters between map and directory without rebuilding the whole screen.
function refreshResults(){
 if(view==='atlas')mapContent();
 else if(view==='explore'||view==='calendar')results();
}
// Preserve the race order within each month and add a readable date rail.
function dirTimeline(items){
 let prev='',out='';
 for(const race of items){
  if(prev.slice(0,7)!==race.date.slice(0,7)){
   if(prev)out+='</div></div></section>';
   out+='<section class="dirMonth"><h3>'+date(race.date,{month:'long',year:'numeric'})+'</h3><div>';
  }else if(prev!==race.date)out+='</div>';
  if(prev!==race.date)out+='<div class="dirDay"><time datetime="'+race.date+'">'+date(race.date,{day:'numeric',month:'short'})+'<small>'+date(race.date,{weekday:'long'})+'</small></time>';
  out+=row(race.i,'dirEvent');
  prev=race.date;
 }
 return out?'<div class="dirTimeline">'+out+'</div></div></section></div>':'';
}
// Render a Sunday-first calendar and label every selectable day with its race count.
function monthGrid(items,mini=false){
 const y=months[month],first=new Date(y+'-01T12:00:00'),today=dirISO(new Date());
 const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
 const counts=new Map();
 for(const item of items)counts.set(item.date,(counts.get(item.date)||0)+1);
 const cells=Array.from({length:count},/* Render one calendar day with its race count. */(_,index)=>{
  const d=y+'-'+String(index+1).padStart(2,'0'),n=counts.get(d)||0;
  const text=n?(mini?'<i></i>':'<b>'+n+'<span>'+(n===1?' race':' races')+'</span></b>'):'';
  return btn('day:'+d,'<span>'+(index+1)+'</span>'+text,'dateCell '+(day===d?'selected ':'')+(n?'hasEvent ':'')+(today===d?'dirToday':''),date(d,{month:'long',day:'numeric'})+', '+dirCount(n),n?'aria-pressed="'+(day===d)+'"':'disabled');
 }).join('');
 return `<div class="monthGrid ${mini?'miniGrid':''}"><div class="monthTitle"><h3>${date(y+'-01',{month:'long',year:'numeric'})}</h3><div>${btn('month:-1',icon('chevron-left',17),'','Previous month',month===0?'disabled':'')}${btn('dirToday','Today','dirTodayBtn','Go to today')}${btn('month:1',icon('chevron-right',17),'','Next month',month>=months.length-1?'disabled':'')}</div></div><div class="week">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(/* Format the weekday headings. */t=>'<b>'+t+'</b>').join('')}${'<span></span>'.repeat(first.getDay())}${cells}</div></div>`;
}
// Pair the month grid with the day's starts and keep excluded months reachable.
function calendar(items=ordered.filter(matches),preview=false){
 const matchesNow=items.filter(/* Keep races on the selected day or within the visible month. */r=>r.date.startsWith(day||months[month]));
 const label=day?date(day,{weekday:'short',month:'long',day:'numeric'}):date(months[month]+'-01',{month:'long'});
 const next=items.find(/* Find the next month with a matching race. */r=>r.date.slice(0,7)>months[month])||items[0];
 const alternate=next?btn('dirJump:'+months.indexOf(next.date.slice(0,7)),'Go to '+date(next.date,{month:'long',year:'numeric'}),'outline'):'';
 const none='<div class="empty"><h3>No races this month</h3>'+alternate+'</div>';
 return '<div class="calLayout">'+monthGrid(items)+'<section><div class="spread"><h3>'+label+' · '+dirCount(matchesNow.length)+'</h3>'+(day?btn('day:','Clear day '+icon('x',14),'outline'):'')+'</div>'+(matchesNow.slice(0,preview?4:matchesNow.length).map(/* Render each start beside the calendar. */r=>row(r.i)).join('')||none)+'</section></div>';
}
// Keep all four views synchronized, choosing the first matching month on a fresh query.
function results(keepMonth=false){
 if(!$('#result'))return;
 dirToolbar();
 const items=ordered.filter(matches);
 const chronological=layout==='timeline'||layout==='calendar';
 if(layout==='calendar'&&!keepMonth&&items.length&&!items.some(/* Check for matches before leaving the displayed month. */r=>r.date.startsWith(months[month])))month=Math.max(0,months.indexOf(items[0].date.slice(0,7)));
 if(!chronological)dirSorted(items);
 const visible=items.slice(0,resultLimit);
 const modePicker=dirModes.map(/* Build each layout switch with its current state. */([key,title,glyph])=>btn('layout:'+key,icon(glyph,16)+'<span>'+title+'</span>',layout===key?'picked':'',title+' view','aria-pressed="'+(layout===key)+'"')).join('');
 const sort=chronological?'':'<label class="dirSort"><select id="dirSort" aria-label="Sort races">'+dirOptions([['first','Soonest first'],['last','Latest first'],['name','Name A–Z'],['price','Lowest price']],dirSort)+'</select>'+icon('chevron-down',15)+'</label>';
 $('#dirTitle').textContent=layout==='calendar'?'Race calendar':layout==='timeline'?'Race timeline':'Find a race';
 const tools='<div class="dirControls"><span aria-live="polite" aria-atomic="true">'+dirCount(items.length)+'</span>'+sort+'<div class="layouts" role="group" aria-label="Results layout">'+modePicker+'</div></div>';
 let content;
 if(!items.length)content=empty('No matching races','Try a different city, expand your dates or clear the filters.');
 else if(layout==='calendar')content=calendar(items);
 else {
  content=layout==='timeline'?dirTimeline(visible):'<div class="'+(layout==='grid'?'tiles':'rowList')+'">'+visible.map(/* Render the appropriate race card or list row. */r=>layout==='grid'?tile(r.i):row(r.i)).join('')+'</div>';
  if(visible.length<items.length)content+='<div class="dirMore">'+btn('more','Show more races '+icon('chevron-down',16),'outline')+'<span>'+visible.length+' of '+items.length+'</span></div>';
 }
 $('#result').innerHTML=tools+content;
 if($('#dirSort'))$('#dirSort').onchange=/* Reorder the results and restore keyboard focus. */e=>{dirSort=e.target.value;resultLimit=12;results();$('#dirSort')?.focus({preventScroll:true})};
}
// Pair a field label with a native selector in the advanced filter sheet.
function dirSelect(name,title,options,selected,any){
 return '<label class="field">'+title+'<span><select name="'+name+'">'+dirOptions([['',any],...options],selected)+'</select>'+icon('chevron-down',16)+'</span></label>';
}
// Calendar presets and direct date typing both update the same two date inputs.
function dirPreset(key){
 const form=$('#criteria');
 if(!form)return;
 const [start,end]=dirDates(key);
 form.elements.start.value=start;form.elements.end.value=end;dirSyncPreset();
}
// Highlight matching presets after manual edits too.
function dirSyncPreset(){
 const inputs=$('#criteria').elements;
 for(const option of all('#criteria [data-act^="dirPreset:"]')){
  const [start,end]=dirDates(option.dataset.act.split(':')[1]);
  option.setAttribute('aria-pressed',String(start===inputs.start.value&&end===inputs.end.value));
 }
}
// Normalize reverse bounds and keep all date and price filters inclusive.
function dirReadRange(a,b,numeric=false){
 return a!==''&&b!==''&&(numeric?+a>+b:a>b)?[b,a]:[a,b];
}
// Build an advanced filter form from real catalog values, including source and known entry fees.
function filterDialog(focusDates=false){
 const sources=[...new Set(ordered.map(/* Gather source names for the filter menu. */r=>r.source).filter(Boolean))].sort();
 const presets=dirDateOptions.map(/* Offer a shortcut for each common date range. */([key,text])=>btn('dirPreset:'+key,text,'dirPreset')).join('');
 const priceInfo=ordered.filter(/* Count only races with a known fee. */r=>Number.isFinite(moneyValue(r))).length;
 const when=period?new Date(period+'-01T12:00:00'):null;
 const start=when?period+'-01':dirStart;
 const end=when?dirISO(new Date(when.getFullYear(),when.getMonth()+1,0)):dirEnd;
 const form=`<h2>Filter races</h2><form id="criteria">
 <fieldset class="dirDateSet"><legend>Race dates</legend><div class="dirPresets">${presets}</div>
 <div class="dirFields"><label>From<input name="start" type="date" value="${esc(start)}"></label><label>To<input name="end" type="date" value="${esc(end)}"></label></div></fieldset>
 <div class="dirFields dirSelects">${dirSelect('nation','Country',dirCountries(),nation,'All countries')}${dirSelect('area','City',dirCities(nation),area,'All cities')}${dirSelect('sport','Sport',sportNames,sport,'All sports')}${dirSelect('distance','Distance',distanceNames,distance,'Any distance')}</div>
 <label class="dirEntry"><input type="checkbox" name="open" ${onlyOpen?'checked':''}>Registration open at last check</label>
 <details ${dirMin!==''||dirMax!==''||dirSource?'open':''}><summary>Price and source</summary>
 <div class="dirFields"><label>Min price (${esc(currencyCode)})<input type="number" step="any" inputmode="decimal" name="minimum" min="0" placeholder="Any" value="${esc(dirMin)}"></label><label>Max price (${esc(currencyCode)})<input type="number" step="any" inputmode="decimal" name="maximum" min="0" placeholder="Any" value="${esc(dirMax)}"></label></div>
 <p class="dirFeeNote">${dirCount(priceInfo)} list a fee. Setting a price excludes unlisted fees.</p>
 ${dirSelect('source','Listing source',sources,dirSource,'All sources')}</details>
 <details class="providerDetails" ${dirCourse||dirClimb!==''?'open':''}><summary>Course details</summary><div class="dirFields">${dirSelect('course','Course type',['Road','Trail'],dirCourse,'Any course')}<label>Max climb (m)<input type="number" name="climb" min="0" step="any" placeholder="Any" value="${esc(dirClimb)}"></label></div>
 <p class="dirFeeNote">A climb limit excludes races without a published elevation gain. Check the organizer’s listing for certification, altitude and difficulty.</p></details>
 <div class="spread">${btn('clearFilters','Clear all','dirClear')}<button type="submit" class="solid">Apply filters</button></div></form>`;
 showDialog('filters dirSheet',form,'Filter races');
 const panel=$('#criteria'),inputs=panel.elements;
 inputs.nation.onchange=/* Repopulate cities when the country changes. */()=>{
  const options=dirCities(inputs.nation.value);
  inputs.area.innerHTML=dirOptions([['','All cities'],...options],inputs.area.value);
 };
 dirSyncPreset();
 inputs.start.onchange=inputs.end.onchange=dirSyncPreset;
 if(focusDates===true)inputs.start.focus({preventScroll:true});
 panel.onsubmit=/* Commit the selected filters and normalize their bounds. */e=>{
  e.preventDefault();
  sport=inputs.sport.value;distance=inputs.distance.value;area=inputs.area.value;nation=inputs.nation.value;dirSource=inputs.source.value;dirCourse=inputs.course.value;dirClimb=inputs.climb.value;onlyOpen=inputs.open.checked;period='';
  [dirStart,dirEnd]=dirReadRange(inputs.start.value,inputs.end.value);
  [dirMin,dirMax]=dirReadRange(inputs.minimum.value,inputs.maximum.value,true);
  closeDialog();dirChanged();
 };
}
// Remove a single selected criterion without disturbing the others.
function dirRemove(key){
 switch(key){
 case '0':case 'area':area='';break;
 case '1':case 'period':period=dirStart=dirEnd='';break;
 case '2':case 'distance':distance='';break;
 case '3':case 'onlyOpen':onlyOpen=false;break;
 case 'nation':nation='';break;
 case 'price':dirMin=dirMax='';break;
 case 'source':dirSource='';break;
 case 'course':dirCourse='';break;
 case 'climb':dirClimb='';break;
 case 'sport':sport='';break;
 }
 dirChanged();
}
// Handled actions return true, leaving all other destinations to the main router.
function directoryAction(key,value,node){
 const focused=node&&document.activeElement===node;
 switch(key){
 case 'filters':filterDialog();break;
 case 'dirWhen':filterDialog(true);break;
 case 'dirPreset':dirPreset(value);break;
 case 'clearFilters':case 'reset':{
  if(modal.open)closeDialog();
  const previousLayout=layout;reset();layout=previousLayout;
  if($('#find'))$('#find').value='';
  if($('#atlasSearch'))$('#atlasSearch').value='';
  refreshResults();break;
 }
 case 'dirClearQuery':query='';$('#find').value='';dirChanged();$('#find').focus();break;
 case 'sport':sport=value;dirChanged();break;
 case 'dirType':[,sport,distance]=dirDisciplines[+value];dirChanged();break;
 case 'layout':layout=value;day='';results();break;
 case 'remove':dirRemove(value);break;
 case 'more':resultLimit+=12;results();break;
 case 'day':day=day===value?'':value;results(true);break;
 case 'month':month=Math.min(months.length-1,Math.max(0,month+Number(value)));day='';results(true);break;
 case 'dirJump':month=+value;day='';results(true);break;
 case 'dirToday':{
  const today=dirISO(new Date()),selected=months.indexOf(today.slice(0,7));
  month=selected>=0?selected:today<months[0]?0:months.length-1;
  day=ordered.some(/* Select today only when a matching race starts today. */r=>r.date===today&&matches(r))?today:'';
  results(true);break;
 }
 default:return false;
 }
 if(focused&&!node.isConnected&&!modal.open){
  const next=all('.dir [data-act]').find(/* Find the replacement control after a results update. */el=>el.dataset.act===node.dataset.act);
  if(next&&!next.disabled)next.focus({preventScroll:true});
 }
 return true;
}
