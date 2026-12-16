// Cinema · Single-document page navigation, race detail sheets, provider links and local preferences.
let currencyCode='USD';
try{const stored=localStorage.getItem('we-currency');if(Object.hasOwn(fx.rates,stored))currencyCode=stored}catch{}
// Preserve missing prices. A fee that was never supplied cannot satisfy a budget.
function moneyValue(r){
 if(r.price==null||r.price===''||!fx.rates[r.currency]||!Number.isFinite(+r.price))return null;
 return r.price/fx.rates[r.currency]*fx.rates[currencyCode];
}
// Use the same cached exchange rates for the directory, race matcher and comparison.
function money(r){
 const amount=moneyValue(r);
 if(amount===null)return '';
 return (r.currency===currencyCode?'':'≈ ')+new Intl.NumberFormat(language()==='zh'?'zh-CN':'en-US',{style:'currency',currency:currencyCode,currencyDisplay:'code',minimumFractionDigits:0,maximumFractionDigits:2}).format(amount);
}
// Share the same illustration for a given race wherever it is listed.
function coverPicture(r){return '<img loading="lazy" alt="" src="'+src(r.photo)+'">'}
// Return a fact only when the provider has supplied its value.
function raceFact(ic,key,value){
 return value?'<div class="fact">'+icon(ic,21)+'<div><small>'+key+'</small><strong>'+esc(value)+'</strong></div></div>':'';
}
// Keep race status, entry status and source verification separate, especially for date-only listings.
function detail(i){
 const r=catalog[i],past=i>=UPCOMING;
 const availability=past?'Past edition':({open:'Open at last check',closed:'Closed at last check',sold_out:'Sold out at last check'})[r.status]||'Unknown · check with organizer';
 const register=!past&&r.status==='open'&&r.registerUrl;
 const entry='<a class="solid" rel="noopener noreferrer" target="_blank" href="'+esc(register||r.url)+'">'+(register?'Registration page':'Event website')+icon('upper',16)+'</a>';
 const desc=r.description?.startsWith('Listed in the Abbott')?'':r.description;
 const address=r.venue?r.venue+' · '+place(r):place(r);
 const checked=r.checkedAt?new Date(r.checkedAt).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC':'Unknown';
 const facts=raceFact('calendar-days','Date',longDate(r)+(r.time?' · '+r.time:''))+raceFact('map-pin','Location',address)+raceFact('ticket',past?'Edition':'Registration',availability)+raceFact('flag','Organizer',r.host)+raceFact('tickets','Entry fee',money(r))+raceFact('footprints','Format',r.format)+raceFact('mountain','Elevation gain',r.elevationGain?r.elevationGain.toLocaleString()+' m':'');
 const actions=past?btn('toolReview:'+i,icon('star',17)+'My review','outline'):saveBtn(i,'full')+compareBtn(i)+btn('download:'+i,icon('calendar-plus',19),'outline','Add to calendar');
 const related=past?'':btn('raceMap:'+i,icon('map-pin',16)+'Races in '+esc(r.city),'nearby');
 const source='<details><summary>Source &amp; verification</summary><p><a rel="noopener noreferrer" target="_blank" href="'+esc(r.sourceUrl||r.url)+'">'+esc(r.source)+icon('upper',14)+'</a></p><p>Last checked · '+esc(checked)+'</p>'+(r.sourceId?'<p>Source ID · '+esc(r.sourceId)+'</p>':'')+'<p>Confirm dates and entry availability with the organizer. Images illustrate the sport. Pins show approximate locations.</p>'+(past?'':btn('orgClaim:'+i,'Claim this race '+icon('arrow',14),'outline'))+'</details>';
 const article=activeDialog==='jrReader'?Number(modal.querySelector('[data-story]')?.dataset.story):-1;
 showDialog('detail','<div class="detailMedia"><img src="'+src(r.photo)+'" alt=""></div><div class="detailBody"><div class="eyebrow">'+esc(r.sport)+(r.distances?' · '+esc(r.distances):'')+'</div><h2>'+esc(r.title)+'</h2>'+(desc?'<p>'+esc(desc)+'</p>':'')+'<div class="facts">'+facts+'</div><div class="detailButtons">'+entry+actions+'</div><div class="saveMessage" role="status"></div><div class="related">'+related+(article>=0?btn('blogPost:'+article,icon('left',15)+'Back to article'):'')+'</div>'+source+'</div>',r.title);
 modal.querySelector('.close').focus({preventScroll:true});
}
// Show all supported currencies while keeping fees in their original denominations in the catalog.
function preferences(){
 showDialog('info','<h2>Display preferences</h2><label class="field">Currency<span><select id="currencyChoice">'+dirOptions(Object.keys(fx.rates),currencyCode)+icon('chevron-down',18)+'</select></span></label><p>Converted fees use approximate rates from December 9, 2026. Check the original listing before paying.</p>'+btn('currency','Apply','solid'),'Display preferences');
}
// Clear fee filters on currency change so old numbers do not acquire new units.
function changeCurrency(){
 const next=$('#currencyChoice').value;closeDialog();if(currencyCode===next)return;
 currencyCode=next;dirMin=dirMax='';
 try{localStorage.setItem('we-currency',next)}catch{}
 if(view==='match')matchView();
 else if(view==='compare')compareView();
 else refreshResults();
 all('.options span').forEach(/* Refresh the footer’s displayed currency. */ el=>el.textContent=next);
 toast('Currency · '+next);
}
const screens={home:cinema,explore,saved:showSaved,atlas,archive:archiveView,compare:compareView,match:matchView,blog:blogView,
 login:accountView,register:accountView,forgot:accountView,account:accountView,
 organizers:organizerView,plans:organizerView,center:organizerView,claim:organizerView,
 api:partnersView,data:partnersView,mission:platformView,about:platformView,
 opportunity:platformView,copyright:platformView,privacy:platformView,sources:platformView};
const pageTitles={home:'Find your next race',explore:'All races',saved:'Saved races',atlas:'Global race map',match:'Race Match Studio',archive:'Past races',compare:'Compare races',blog:'Race journal',
 login:'Log in',register:'Create account',forgot:'Reset password',account:'My account',
 organizers:'For organizers',plans:'Organizer plans',center:'Organizer Center',claim:'Claim a race',
 api:'Partner API',data:'Data partnerships',mission:'Mission',about:'About',
 opportunity:'Opportunities',copyright:'Copyright / DMCA',privacy:'Privacy',sources:'Data sources'};
let ready=false;
// Capture a directory's filters and position so Back can restore the exact view.
function snapshot(){
 return {view,y:scrollY,filters:{currencyCode,query,sport,distance,period,area,day,focusedCity,nation,dirStart,dirEnd,dirMin,dirMax,dirSource,dirCourse,dirClimb,onlyOpen,month,resultLimit,atlasLimit,dirSort,layout}};
}
// Restore application-owned history entries without touching unrecognized browser state.
function restoreFilters(s){
 ({query,sport,distance,period,area,day,focusedCity,nation,dirStart,dirEnd,dirMin,dirMax,dirSource,dirCourse,dirClimb,onlyOpen,month,resultLimit,atlasLimit,dirSort,layout}=s);
 if(s.currencyCode!==currencyCode)dirMin=dirMax='';
}
// Render a destination in the same offline document and retire the previous animation when necessary.
function go(next,configure,back=null){
 if(!Object.hasOwn(screens,next))return;
 if(ready&&!back){try{history.replaceState(snapshot(),'')}catch{}}
 if(modal.open)closeDialog();
 closeMega();revealNav();stopHome();globe?.destroy();globe=null;
 view=next;reset();if(configure)configure();if(back)restoreFilters(back.filters);
 document.body.className='cinema page-'+view;
 document.title='WorldEndurance · '+pageTitles[view];
 root.replaceChildren();window.scrollTo({top:0,behavior:'instant'});
 screens[view]();
 if(!back){try{if(ready)history.pushState(snapshot(),'',cinemaPath(next));else history.replaceState(snapshot(),'')}catch{}}
 if(ready)root.focus({preventScroll:true});
 if(back){window.scrollTo({top:back.y,behavior:'instant'});updateScene();queueSheets()}
 ready=true;
}
// Keep the active directory filters when moving directly from the results to the map.
function showMap(control){
 const current=control.closest('.dirHeading')?snapshot().filters:null;
 go('atlas',/* Apply the same criteria to pins and listings. */ ()=>{if(current)restoreFilters(current)});

}
// Route named button actions, including those generated after filters or menus change.
function handleAction(e){
 const control=e.target.closest('[data-act]');if(!control||control.disabled)return;
 const [key,...rest]=control.dataset.act.split(':'),value=rest.join(':');
 if(key==='nav'){openMega(+value);return}
 if(key==='drawer'){toggleDrawer();return}
 if(mast.contains(control))closeMega();
 if(key.startsWith('org')){organizerAction(key,value,control);return}
 if(key.startsWith('acct')){accountAction(key,value,control);return}
 if(key.startsWith('partner')){partnersAction(key,value,control);return}
 if(key.startsWith('platform')){platformAction(key,value,control);return}
 if(key.startsWith('tool')){toolAction(key,value,control);return}
 if(key.startsWith('blog')&&key!=='blog'){blogAction(key,value,control);return}
 switch(key){
 case 'home':case 'saved':case 'match':case 'explore':case 'compare':case 'archive':case 'blog':go(key);break;
 case 'timeline':case 'calendar':go('explore',/* Choose the view requested in the main navigation. */ ()=>layout=key);break;
 case 'advanced':go('explore');filterDialog();break;
 case 'language':toggleLanguage();globe?.redraw();break;
 case 'preferences':preferences();break;
 case 'currency':changeCurrency();break;
 case 'page':go(value);break;
 case 'top':window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});break;
 case 'search':searchDialog();break;
 case 'searchAll':{const term=modal.querySelector('input').value;go('explore',/* Carry the search dialog text into the full directory. */ ()=>query=term);break}
 case 'city':searchDialog(true);break;
 case 'place':go('explore',/* Open the city selected in the destination gallery. */ ()=>area=value);break;
 case 'distance':go('explore',/* Filter on distance independently of discipline. */ ()=>distance=value);break;
 case 'region':go('explore',/* Use the stored country code for the selected region. */ ()=>nation=value);break;
 case 'sport':if(control.closest('.navColumns,.footerNav'))go('explore',/* Apply the sport after clearing the previous filters. */ ()=>sport=value);else directoryAction(key,value,control);break;
 case 'save':toggleSave(+value);break;
 case 'detail':detail(+value);break;
 case 'close':closeDialog();break;
 case 'download':download(value);break;
 case 'atlas':showMap(control);break;
 case 'raceMap':go('atlas',/* Keep the state or region to disambiguate names on the map. */ ()=>{area=catalog[+value].city;nation=catalog[+value].country;focusedCity=atlasLabel(catalog[+value])});break;
 case 'zoom':globe?.zoom(+value);break;
 case 'mapLevel':globe?.preset(value);break;
 case 'mapPin':focusPointOnMap(value);break;
 case 'mapExpand':expandMap();break;
 case 'mapCredit':mapCredits();break;
 case 'clearMap':reset();$('#atlasSearch').value='';mapContent();break;
 case 'recenter':focusedCity='';mapContent(true);globe?.preset('world');break;
 case 'moreMap':atlasLimit+=16;mapContent(true,true);break;
 case 'mapsport':sport=value;focusedCity='';atlasLimit=16;mapContent();break;
 case 'schedule':layout=value;day='';updatePreview();break;
 case 'scheduleAll':{const selected={layout,month,day};go('explore',/* Continue from the selected calendar day in the full directory. */ ()=>{({layout,month,day}=selected)});break}
 case 'spin':toggleSpin();break;
 case 'rail':slideRail(+value);break;
 case 'play':{const film=$('video');if(film.paused)film.play().catch(playback);else film.pause();break}
 case 'scroll':scrollToFeature();break;
 default:
  if(directoryAction(key,value,control)&&view==='home')updatePreview();

 }
}
document.addEventListener('click',handleAction);
window.addEventListener('popstate',/* Restore page state only for entries created by this document. */ event=>{if(event.state?.view)go(event.state.view,null,event.state)});
if('scrollRestoration' in history)history.scrollRestoration='manual';
// Preserve previously shared paths and give each Cinema screen a reloadable URL.
const cinemaRoutes={
 '':'home',events:'explore','events/map':'atlas','events/past':'archive',
 'events/compare':'compare','events/recommend':'match',passport:'account',
 organizer:'center','organizer/certification':'claim','organizers/plans':'plans',
 'data/api':'api',coverage:'sources',search:'explore',profile:'account',
 'partner/request':'data','copyright/request':'copyright',journal:'blog',
 calendar:'explore',timeline:'explore',map:'atlas',races:'explore',
 'organizer/billing':'center','organizer/campaigns':'center','organizer/promotion':'center'
};
// Keep the current language when navigating between pages.
function cinemaPath(screen){
 const slug=screen==='explore'&&['calendar','timeline'].includes(layout)?layout:
   Object.keys(cinemaRoutes).find(/* Prefer the first canonical route. */ key=>cinemaRoutes[key]===screen)??screen;
 return '/'+language()+(slug?'/'+slug:'');
}
// Open the requested view on a direct visit, including bookmarks from the previous app.
function openCinema(){
 const path=location.pathname.replace(/^\/(?:en|zh)(?=\/|$)/,'').replace(/^\/|\/$/g,'');
 const params=new URLSearchParams(location.search);
 const screen=Object.hasOwn(cinemaRoutes,path)?cinemaRoutes[path]:Object.hasOwn(screens,path)?path:null;
 const race=!screen&&/^events\/[^/]+$/.test(path);
 header();
 go(screen||(race?'explore':'home'),/* Restore the requested directory layout and filters. */ ()=>{
  if(path==='calendar'||path==='timeline')layout=path;
  query=params.get('q')||params.get('query')||'';
  sport=params.get('sport')||'';
  distance=params.get('distance')||'';
 });
 startLanguage();
 if(race){
  const index=catalog.findIndex(/* Match stable IDs even after the catalog order changes. */ r=>encodeURIComponent(r.id)===path.slice(7));
  if(index>=0)detail(index);else toast('Race unavailable. Try searching by name.');
 }
}
let runner=null;
// Match server records by ID without shifting the artwork and saved race indexes.
async function loadCinema(){
 const [profile,listing]=await Promise.allSettled(['/api/me','/api/catalog'].map(
  /* Bound startup delay when the service is unavailable. */
  async url=>{
   const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(2500)});
   if(response.ok)return response.json();
  }
 ));
 runner=profile.value;
 if(runner?.signedIn){
  const ids=new Set(runner.favorites.map(/* Read the saved race ID. */ item=>item.race));
  saved=new Set();
  for(const race of catalog)if(ids.has(race.id))saved.add(race.i);
 }
 if(listing.value?.mode!=='snapshot'&&Array.isArray(listing.value?.races)){
  const latest=new Map(listing.value.races.map(/* Look up server updates by stable ID. */ race=>[race.id,race]));
  for(const race of catalog){
   const current=latest.get(race.id);
   if(!current)continue;
   race.status=current.status||'unknown';
   race.checkedAt=current.checkedAt||null;
   race.price=current.price;race.currency=current.currency;
  }
 }
 openCinema();
}
loadCinema();
