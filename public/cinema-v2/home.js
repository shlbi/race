// WorldEndurance Cinema · Homepage panels, race rail and scroll choreography.
const orbitRaces=[[77,'road10'],[10,'road0'],[125,'road9'],[271,'city0'],[130,'road4'],[231,'road5'],[244,'city3'],[15,'trail0'],[17,'swim7'],[18,'cycle6'],[173,'city4'],[306,'trail1']];
const railItems=[77,15,125,17,173,130,305,231,271,306,244,0];
const planCards=[
 ['compass','Race Match Studio','Find a race that fits your season.','Pick a distance, a date and a place. See what fits and where you might have to compromise.','match','Find my race','alpine4'],
 ['scale','Compare races','Two starting lines. One weekend.','Look at distance, entry fees and registration side by side for up to three races.','compare','Compare races','city6'],
 ['medal','Past reviews','How did it feel on race day?','Look back at past editions and keep a note about the course, crowds and finish.','archive','Browse past races','trail8']
];
let homeResize,homeFrame=0,panels=[],letterWords=[],resumeFilm=false;
// Use an independent orbit for each upright photograph. CSS keeps the track moving between scrolls.
function destinationOrbit(){
 const pictures=orbitRaces.map(/* Set a fixed phase and independent target size for each destination. */ ([i,key],n)=>btn('place:'+catalog[i].city,'<img alt="" src="'+src(key)+'">','orb',catalog[i].city,'style="--angle0:'+(n*30-10)+'deg;--size:'+[104,68,86][n%3]+'px"')).join('');
 return '<div class="orbit"><div class="orbitTrack">'+pictures+'</div><div class="orbitCenter"><h2>Where to next?</h2>'+btn('city','Browse cities','solid')+'</div>'+btn('spin',icon(motion.matches?'play':'pause',15),'orbitControl',motion.matches?'Play gallery':'Pause gallery')+'</div>';
}
// Give the motion control an explicit override even when the system requests reduced motion.
function toggleSpin(){
 const track=$('.orbitTrack'),paused=getComputedStyle(track).animationPlayState==='paused';
 track.style.animationPlayState=paused?'running':'paused';
 $('.orbitControl').outerHTML=btn('spin',icon(paused?'pause':'play',15),'orbitControl',paused?'Pause gallery':'Play gallery');
}
// Keep the featured events horizontally scrollable by touch, keyboard and arrow buttons.
function raceRail(){
 const cards=railItems.map(/* Build a direct race link for this stop on the carousel. */ i=>{
  const r=catalog[i];
  return btn('detail:'+i,'<div><img alt="" src="'+src(r.photo)+'"><span>'+esc(r.sport)+'</span></div><h3>'+esc(r.short)+'</h3><div><span>'+esc(place(r))+'<br>'+esc(longDate(r))+'</span>'+icon('upper',20)+'</div>','railCard');
 }).join('');
 return '<div class="railWrap"><div class="railTop"><h2>Races around the world</h2><div>'+btn('rail:-1',icon('left',18),'','Previous races')+btn('rail:1',icon('arrow',18),'','Next races')+'</div></div><div class="rail">'+cards+'</div></div>';
}
// Wrap at the ends of the rail to avoid a dead arrow.
function slideRail(direction){
 const el=$('.rail'),end=el.scrollWidth-el.clientWidth,current=el.scrollLeft;
 const pos=direction===1&&current>=end-2?0:direction===-1&&current<=2?end:current+direction*($('.railCard').offsetWidth+8);
 el.scrollTo({left:pos,behavior:motion.matches?'instant':'smooth'});
}
// Offer three synchronized previews without leaving the landing page.
function previewChooser(){
 const tabs=dirModes.slice(1).map(/* Reflect the active display mode in the selected tab. */ ([mode,label,glyph])=>btn('schedule:'+mode,icon(glyph,16)+'<span>'+label+'</span>',mode===layout?'picked':'',label+' view','aria-pressed="'+(mode===layout)+'"')).join('');
 return '<div class="layouts" role="group" aria-label="Results layout">'+tabs+'</div>'+btn('advanced',icon('sliders-horizontal',17),'outline','Filters');
}
// Display a compact calendar with the selected day's starts, or the next five races.
function updatePreview(){
 const box=$('#schedule');if(!box)return;
 const sample=ordered.slice(0,5);
 const calendarMode=layout==='calendar';
 box.dataset.layout=layout;
 for(const b of all('.scheduleNav .layouts button')){
  const selected=b.dataset.act==='schedule:'+layout;
  b.classList.toggle('picked',selected);b.setAttribute('aria-pressed',selected);
 }
 box.innerHTML=calendarMode?calendar(ordered,true):layout==='timeline'?dirTimeline(sample):sample.map(/* Use the catalog index to keep race actions consistent. */ r=>row(r.i)).join('');
}
// Turn local catalog totals into shortcuts to the map and past editions.
function numbers(){
 const items=[['explore',UPCOMING,'Upcoming races'],['atlas',new Set(ordered.map(/* Count distinct country codes across all upcoming races. */ r=>r.country)).size,'Countries'],['archive',catalog.length-UPCOMING,'Past editions']];
 return '<div class="numberRow">'+items.map(/* Link each count to the corresponding collection. */ ([action,count,label])=>btn(action,'<strong>'+count+'</strong><span>'+label+'</span>')).join('')+'</div>';
}
// Return one screen-sized section for each part of the runner's journey.
function homeSections(){
 if(layout==='grid')layout='list';
 const line='Race through a city you’ve never seen. Or find a starting line ten minutes from home.';
 const words=line.split(' ').map(/* Expose each word to the scroll-driven opacity change. */ word=>'<span>'+word+'</span>').join(' ');
 const tools=planCards.map(/* Keep the icon, explanation and destination together. */ ([ic,label,title,copy,action,cta,image])=>'<article class="choice"><div class="choiceInset"><div class="choiceIcon">'+icon(ic,30)+'</div><h3>'+title+'</h3><p>'+copy+'</p>'+btn(action,cta+icon('arrow',16),'outline')+'</div><img alt="" src="'+src(image)+'"></article>').join('');
 return '<section class="sheet statement"><div class="statementPhoto"><img src="'+src('trail2')+'" alt=""></div><div class="statementCopy"><h2>'+words+'</h2>'+numbers()+'<div>'+btn('atlas','Global race map '+icon('globe',17),'whiteBtn')+btn('explore','All races '+icon('arrow',18),'textBtn')+'</div></div></section>'+
 '<section class="sheet voyages">'+destinationOrbit()+raceRail()+'</section>'+
 '<section class="sheet plan"><div class="homeInner"><h2>Plan your season</h2><div class="planGrid">'+tools+'</div></div></section>'+
 '<section class="sheet calendarPreview"><div class="homeInner"><div class="railTop"><h2>Upcoming races</h2><div class="scheduleNav">'+previewChooser()+'</div></div><div class="upcomingList dir" id="schedule"></div>'+btn('scheduleAll','All races '+icon('arrow',18),'solid')+'</div></section>'+
 '<section class="sheet homeJournal">'+blogGrid()+'</section>'+
 '<section class="sheet platform"><div><h2>Put your race on the map.</h2><p>Help runners find your event and get the details right before they register.</p><div>'+btn('page:organizers','For organizers '+icon('arrow',17),'solid')+btn('page:data','Data partnerships '+icon('arrow',17),'textBtn')+'</div></div><img src="'+src('city1')+'" alt=""></section>'+foot();
}
// Pin long panels only after their last line has scrolled into view.
function sizeSheets(){
 const h=document.documentElement.clientHeight;
 for(const el of panels){
  const stop=el.classList.contains('voyages')?Math.min(h,$('.rail').offsetHeight+105):h;
  el.style.setProperty('--pin',Math.min(0,stop-el.offsetHeight)+'px');
 }
 queueSheets();
}
// Darken a receding sheet in proportion to how much of it the next one covers.
function updateSheets(){
 homeFrame=0;
 if(view!=='home'||!panels.length)return;
 const h=innerHeight,positions=panels.map(/* Read all panel positions before writing any styles. */ el=>el.getBoundingClientRect().top);
 positions.push($('.endcard').getBoundingClientRect().top);
 panels.forEach(/* Hide covered controls from keyboard users and dim the receding sheet. */ (el,i)=>{
  const over=cap(1-positions[i+1]/h);
  const covered=positions[i+1]<=0;
  if(el.inert!==covered)el.inert=covered;
  el.style.setProperty('--shade',(over*over*.64).toFixed(3));
 });
 const fraction=cap(1-positions[1]/h);
 letterWords.forEach(/* Stagger word visibility by its place in the line. */ (el,i)=>el.style.opacity=(.13+.87*cap((fraction-.08)*1.65*letterWords.length-i)).toFixed(3));
 const v=$('#story video');
 if(positions[1]<=0||document.hidden){
  if(v&&!v.paused){resumeFilm=true;v.pause()}
  $('.secondStill')?.pause();
 }else if(resumeFilm&&v){
  resumeFilm=false;v.play().then(updateScene).catch(playback);
 }
}
// Coalesce layout reads on the browser's animation clock.
function queueSheets(){
 if(!homeFrame&&view==='home')homeFrame=requestAnimationFrame(updateSheets);
}
// Recalculate panel positions after the fonts, media and screen dimensions settle.
function setupHome(){
 updatePreview();
 panels=all('#main > #story,#main > .sheet');letterWords=all('.statementCopy h2 span');
 homeResize=new ResizeObserver(sizeSheets);
 panels.forEach(/* Watch long content panels as their media and fonts settle. */ el=>homeResize.observe(el));sizeSheets();
}
// Detach observers when leaving the film for a tool or a listing.
function stopHome(){
 homeResize?.disconnect();cancelTrip();cancelAnimationFrame(homeFrame);homeFrame=0;
 panels=[];letterWords=[];resumeFilm=false;
 for(const v of all('#story video'))v.pause();
}
window.addEventListener('scroll',queueSheets,{passive:true});
window.addEventListener('resize',/* Recompute sticky offsets after a viewport or orientation change. */ ()=>{if(view==='home')sizeSheets()});
document.addEventListener('visibilitychange',queueSheets);
