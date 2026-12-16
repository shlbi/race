// Build a pair of transparent, offset film surfaces for the scroll-controlled hero.
function contours(){
 let paths='';
 for(let i=0;i<19;i++){
  const y=180+i*11;
  paths+=`<path d="M-5 ${y} Q120 ${y+70} 190 ${y+10} T350 ${y-9} Q420 ${y+22} 505 ${y-45} T710 ${y-12} T910 ${y-40}"/>`;
 }
 return `<svg viewBox="0 0 900 460" preserveAspectRatio="none"><g fill="none" stroke="white" stroke-opacity=".46" stroke-width=".85">${paths}</g></svg>`;
}
// Compose a featured edition next to the turning film.
function feature(i,side,caption){
 const r=catalog[i];
 return `<section class="feature ${side}"><div class="eyebrow">${icon(side==='one'?'mountain':'flag',17)}${caption}</div><h2>${esc(r.short)}</h2><p>${esc(place(r))}<br>${esc(longDate(r))}</p>${btn('detail:'+i,'View race','whiteBtn')}</section>`;
}
// Cinema opens on a single loop, then makes room for the two featured races.
function cinema(){
 root.innerHTML=`<section id="story"><div class="stage">
 <div class="rig"><div class="layer back"></div><div class="frame"><video muted loop playsinline preload="auto" poster="${src('opening')}" src="${src('cinema')}"></video><video muted loop playsinline preload="metadata" class="secondStill" poster="${src('road10')}" src="${src('cityfilm')}"></video></div><div class="layer topo">${contours()}</div><div class="layer gridPlane"><svg viewBox="0 0 900 460" preserveAspectRatio="none"><path id="course" d="M70 350 C195 340 150 210 360 270 S361 83 540 127 S650 280 819 90" fill="none" stroke="#fff" stroke-width="2.3" stroke-dasharray="8 5"/><g fill="white"><circle cx="70" cy="350" r="5"/><circle cx="819" cy="90" r="5"/></g></svg></div></div>
 <div class="intro"><h1>Find your next race.</h1>
 <form class="quick" id="quick">${icon('search',21)}<input aria-label="Search by race, city or country" placeholder="Race, city or country" autocomplete="off"><button type="submit" class="solid">Explore</button></form></div>
 <div class="filmBar"><div>${btn('play',icon('pause',16),'videoButton','Pause video')}<div class="timeBar"><i></i></div></div>${btn('scroll','Scroll to explore '+icon('move-down',17),'scrollBtn')}</div>
 ${feature(15,'one','Mountain running')}${feature(77,'two','City marathons')}
 </div></section>${homeSections()}`;
 const video=$('video');
 video.muted=true;
 video.addEventListener('timeupdate',/* Use actual media time for the progress line. */ ()=>{if(video.duration&&$('.timeBar i'))$('.timeBar i').style.transform='scaleX('+video.currentTime/video.duration+')'});
 video.addEventListener('play',playback);video.addEventListener('pause',playback);
 if(!motion.matches)video.play().catch(playback);else playback();
 $('#quick').onsubmit=/* Search locally without submitting or reloading the document. */ e=>{e.preventDefault();const term=$('#quick input').value;go('explore',/* Apply the opening search phrase after all old filters clear. */ ()=>query=term)};
 setupHome();updateScene();
}
// Reflect the media state in an accessible play or pause action.
function playback(){
 const v=$('video');if(!v)return;
 $('.videoButton').outerHTML=btn('play',icon(v.paused?'play':'pause',16),'videoButton',v.paused?'Play video':'Pause video');
}
const cap=/* Limit a motion fraction to the closed unit interval. */ x=>Math.max(0,Math.min(x,1));
// Ease each transition in either direction.
function ease(x){x=cap(x);return x*x*(3-2*x)}
// Bind every transformation to position, so reversing the scroll reassembles the film.
function updateScene(){
 if(view!=='home'||design||!$('#story'))return;
 const stage=$('.stage'),story=$('#story'),h=stage.offsetHeight;
 const p=cap(-story.getBoundingClientRect().top/(story.offsetHeight-h));
 const a=ease(p/.36),b=ease((p-.51)/.34),m=mobile.matches;
 const css=stage.style;
 const shade=Math.round(255-246*ease(p/.18));
 css.backgroundColor='rgb('+[shade,shade,shade].join(',')+')';
 const w=stage.clientWidth,headerHeight=$('.navLine').offsetHeight,gap=parseFloat(getComputedStyle(stage).getPropertyValue('--edge'));
 const sw=w-2*gap,sh=h-headerHeight-gap;
 const endWidth=m?w*.85:Math.min(w*.495,h*.94);
 const endHeight=m?Math.min(h*.33,w*.55):endWidth*.604;
 const rig=$('.rig');
 rig.style.width=sw+(endWidth-sw)*a+'px';rig.style.height=sh+(endHeight-sh)*a+'px';
 const x=m?0:(w*.193)*a*a*(1-2*b),y=(headerHeight-gap)/2*(1-a)+(m?-h*.155:0)*a;
 const tilt=motion.matches?0:(m?12:29)*a*a*(1-2*b);
 rig.style.transform=`translate3d(calc(-50% + ${x}px),calc(-50% + ${y}px),0) perspective(${Math.max(950,w*.95)}px) rotateY(${-tilt}deg) rotateX(${motion.matches?0:5*a}deg)`;
 rig.style.setProperty('--depth',((motion.matches?0:(m?16:52))*a)+'px');
 rig.style.setProperty('--layers',ease((p-.06)/.28));
 const second=$('.secondStill');
 second.style.opacity=b;
 if(!motion.matches&&p>.50&&b>0&&second.paused&&!$('video').paused)second.play().catch(/* Leave the city poster visible if playback is blocked. */ ()=>{});
 if((b===0||story.getBoundingClientRect().bottom<0)&&!second.paused)second.pause();
 const intro=1-ease(p/.135);
 for(const el of [$('.intro'),$('.filmBar')]){el.style.opacity=intro;el.inert=intro<.5}
 for(const [sel,visible] of [['.one',ease((p-.20)/.15)*(1-ease((p-.50)/.12))],['.two',ease((p-.71)/.15)]]){
  const el=$('.feature'+sel);el.style.opacity=visible;el.inert=visible<.6;el.style.transform='translateY('+((1-visible)*22)+'px)';
 }
}
window.addEventListener('scroll',/* Queue at most one perspective update per animation frame. */ ()=>{if(!sceneFrame)sceneFrame=requestAnimationFrame(/* Release the pending frame before calculating the new perspective. */ ()=>{sceneFrame=0;updateScene()})},{passive:true});
window.addEventListener('resize',updateScene);
// Let the runner interrupt the guided scroll at any point with a new gesture.
let travel=0;
// Stop the auto-scroll on the next user gesture.
function cancelTrip(){cancelAnimationFrame(travel);travel=0}
for(const name of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(name,cancelTrip,{passive:true});
// Land on the first legible race, even if the initiating control fades out.
function scrollToFeature(){
 const start=window.scrollY,begin=performance.now();
 const target=($('#story').offsetHeight-$('.stage').offsetHeight)*.415;
 if(motion.matches){window.scrollTo(0,target);return}
 // Move from the cover to the first fully legible feature.
 function tick(now){
  const fraction=cap((now-begin)/1050);
  window.scrollTo(0,start+(target-start)*ease(fraction));
  if(fraction<1)travel=requestAnimationFrame(tick);
 }
 travel=requestAnimationFrame(tick);
}
