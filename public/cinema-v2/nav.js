// Cinema navigation. One data model drives desktop menus, mobile accordions and the footer.
const raceTypes=[['Marathon','distance:Marathon'],['Half marathon','distance:Half marathon'],['Trail running','sport:Trail'],['Ultra','sport:Ultra'],['Triathlon','sport:Triathlon'],['Cycling','sport:Cycling']];
const regionLinks=[['United States','region:US'],['China','region:CN'],['Japan','region:JP'],['Spain','region:ES'],['Australia','region:AU'],['United Kingdom','region:GB']];
const navItems=[
 {title:'Races',groups:[['Find a race',[['All races','explore'],['Race calendar','calendar'],['Timeline','timeline'],['Global race map','atlas'],['Browse cities','city'],['Advanced filters','advanced']]],['By discipline',raceTypes]],image:'city4',action:'explore',alt:'Explore all races'},
 {title:'Planning',groups:[['Plan your season',[['Race Match Studio','match'],['Compare races','compare'],['Saved races','saved'],['Past reviews','archive']]],['Popular destinations',regionLinks]],image:'alpine4',action:'match',alt:'Find a match'},
 {title:'Journal',groups:[['Race journal',[['All articles','blog'],['Featured story','blogPost:0'],['From the archive','archive']]],['Reading list',[['Race day','blogPost:2'],['Destinations','blogPost:3'],['Running guides','blogPost:1']]]],image:'city0',action:'blog',alt:'Read the journal'},
 {title:'Platform',groups:[['Organizers & partners',[['For organizers','page:organizers'],['Organizer Center','page:center'],['Claim a race','page:claim'],['Data partnerships','page:data'],['Partner API','page:api']]],['WorldEndurance',[['Mission','page:mission'],['About','page:about'],['Opportunities','page:opportunity'],['Data sources','page:sources']]]],image:'cycle6',action:'page:organizers',alt:'For race organizers'}
];
let openPanel=-1, navDelay=0, previousY=0, changeY=0, downward=false;
const slimNav=matchMedia('(max-width: 910px)');
// Keep all account and service navigation inside the same document.
function accountButton(cls=''){
 const label=accountLabel();
 return btn('page:'+(label==='Log in'?'login':'account'),esc(label),cls+' accountEntry');
}
// Synchronize the header and phone drawer when a local profile changes.
function updateAccountLabel(){
 for(const el of all('.accountEntry')){
  const label=accountLabel();
  el.dataset.act='page:'+(label==='Log in'?'login':'account');el.textContent=label;
 }
}
// Render a navigation button whose action is handled by the shared router.
function navigationLink([label,key]){
 return btn(key,esc(label));
}
// Draw the custom W at both ends of the page.
function brand(markOnly=false){
 return btn('home','<svg aria-hidden="true" viewBox="0 0 46 30"><path d="M1 5h7l3 15L21 5h6l3 15 9-15h7L32 27h-7l-3-14-9 14H5Z" fill="currentColor"/></svg>'+(markOnly?'':'<b>WorldEndurance</b>'),'brand','WorldEndurance home');
}
// Put both columns and the contextual panoramic artwork inside a single hover region.
function megaContent(n){
 const data=navItems[n];
 return '<div class="megaContent"><div class="navColumns">'+data.groups.map(/* Build a menu column from its links. */ ([title,links])=>'<section><h3>'+title+'</h3>'+links.map(navigationLink).join('')+'</section>').join('')+'</div>'+btn(data.action,'<img alt="" src="'+src(data.image)+'">','megaPic',data.alt)+'</div>';
}
// Build the header once so bookmark changes cannot interrupt focus or menu animations.
function header(){
 const tabButtons=navItems.map(/* Connect each tab to the shared menu. */ (n,i)=>btn('nav:'+i,n.title,'navItem','','aria-controls="mega" aria-expanded="false"')).join('');
 mast.innerHTML='<div class="navLine">'+brand()+'<nav aria-label="Main">'+tabButtons+'</nav><div class="navRight">'+btn('language',language()==='en'?'中文':'English','localeBtn','', 'data-no-translate')+btn('search',icon('search',19),'searchBtn','Search races')+accountButton('logIn')+btn('saved',icon('bookmark',17)+'<span>Saved</span><i class="count"></i>','savedBtn','Saved races')+btn('drawer',icon('menu',22),'hamb','Menu','aria-controls="phoneLinks" aria-expanded="false"')+'</div></div><div id="mega" inert><div class="megaClip"></div></div><div id="phoneLinks" hidden>'+navItems.map(/* Show the first mobile group expanded. */ (n,i)=>'<details '+(i===0?'open':'')+'><summary>'+n.title+icon('chevron-down',20)+'</summary>'+megaContent(i)+'</details>').join('')+'<div class="drawerAccount">'+accountButton()+btn('page:register','Create account')+btn('language',language()==='en'?'中文':'English','localeBtn','','data-no-translate')+'</div></div>';
 updateSavedCount();
 all('.navItem').forEach(/* Wire hover and keyboard access for this tab. */ (el,i)=>{
  el.addEventListener('pointerenter',/* Open only on mouse hover over visible tabs. */ e=>{if(e.pointerType==='mouse'&&!mast.classList.contains('out'))openMega(i)});
  el.addEventListener('keydown',/* Move among tabs or into the active menu. */ e=>{
   if(e.key==='ArrowDown'){e.preventDefault();openMega(i);$('#mega .navColumns button, #mega .navColumns a')?.focus()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const j=(i+navItems.length+(e.key==='ArrowRight'?1:-1))%navItems.length;all('.navItem')[j].focus();openMega(j)}
  });
 });
 for(const sel of ['.navLine .brand','.navRight'])$(sel).addEventListener('pointerenter',/* Dismiss the menu over the logo or account area. */ e=>{if(e.pointerType==='mouse'&&openPanel!==-1&&e.clientX>1)closeMega()});
 $('#phoneLinks').querySelectorAll('details').forEach(/* Register each mobile accordion panel. */ item=>item.addEventListener('toggle',/* Allow only one expanded panel. */ ()=>{if(item.open)all('#phoneLinks details').forEach(/* Collapse the other groups. */ el=>{if(el!==item)el.open=false})}));
}
// Change only the counter when a runner saves a race.
function updateSavedCount(){
 if($('.navRight .count'))$('.navRight .count').textContent=saved.size||'';
}
// Show the bar immediately on upward scrolling or a pointer entering the top edge.
function revealNav(){
 mast.classList.remove('out');mast.removeAttribute('aria-hidden');
}
// Dismiss any open menu before moving the entire navigation out of view.
function hideNav(){
 if(mast.classList.contains('drawer')||modal.open||mast.matches(':focus-within:has(:focus-visible)'))return;
 closeMega();mast.classList.add('out');
}
// Keep one menu mounted across the pointer journey from label to illustration.
function openMega(n){
 if(slimNav.matches||modal.open)return;
 clearTimeout(navDelay);navDelay=0;revealNav();
 if(openPanel===n)return;
 openPanel=n;$('#mega').inert=false;
 $('.megaClip').innerHTML=megaContent(n);
 all('.navItem').forEach(/* Expose the active tab to assistive technology. */ (el,i)=>el.setAttribute('aria-expanded',i===n));
 mast.classList.add('expanded');
}
// Collapse menus without moving focus when the user is still moving between trigger buttons.
function closeMega(restore=false){
 clearTimeout(navDelay);navDelay=0;
 if(openPanel!==-1){
  const el=all('.navItem')[openPanel];el?.setAttribute('aria-expanded','false');
  openPanel=-1;mast.classList.remove('expanded');$('#mega').inert=true;
  if(restore)el?.focus({preventScroll:true});
 }
 if(mast.classList.contains('drawer'))toggleDrawer(false);
}
// A tap opens large accordion targets and prevents stray page scroll behind the menu.
function toggleDrawer(on=!mast.classList.contains('drawer')){
 revealNav();mast.classList.toggle('drawer',on);$('#phoneLinks').hidden=!on;
 const trigger=$('.navRight .hamb');trigger.setAttribute('aria-expanded',on);trigger.setAttribute('aria-label',on?'Close menu':'Menu');trigger.innerHTML=icon(on?'x':'menu',22);
 document.body.classList.toggle('menuLock',on);
 root.inert=on;
 if(on)$('#phoneLinks').scrollTop=0;
}
// Track direction with a small movement threshold to absorb touchpad jitter and overscroll.
function trackHeader(){
 const y=Math.min(Math.max(0,scrollY),Math.max(0,document.documentElement.scrollHeight-innerHeight));
 const delta=y-previousY;previousY=y;
 if(modal.open||document.body.classList.contains('menuLock'))return;
 if(y<=2){changeY=0;revealNav();return}
 if(!delta)return;
 if(downward!==(delta>0))changeY=0;
 downward=delta>0;changeY+=Math.abs(delta);
 if(changeY>6){if(downward)hideNav();else revealNav();changeY=0}
}
window.addEventListener('scroll',trackHeader,{passive:true});
window.addEventListener('pointermove',/* Reveal navigation near the top edge. */ e=>{
 if(e.pointerType==='mouse'&&e.clientY<25&&!modal.open){changeY=0;revealNav()}
},{passive:true});
// Respond to real movement beyond the panel, ignoring changes to the page under a stationary pointer.
document.addEventListener('pointermove',/* Allow a diagonal path from a tab to either column. */ e=>{
 if(openPanel===-1||e.pointerType!=='mouse')return;
 const panel=$('.megaContent');
 const bottom=Math.max(mast.getBoundingClientRect().bottom,panel?.getBoundingClientRect().bottom||0);
 if(mast.contains(e.target)||e.clientY<=bottom+6){clearTimeout(navDelay);navDelay=0;return}
 if(!navDelay)navDelay=setTimeout(closeMega,185);
},{passive:true});
mast.addEventListener('focusin',revealNav);
document.addEventListener('focusin',/* Close the menu when focus leaves the header. */ e=>{if(!mast.contains(e.target)&&openPanel!==-1)closeMega()});
document.addEventListener('pointerdown',/* Dismiss navigation on an outside press. */ e=>{if(!mast.contains(e.target))closeMega()});
document.addEventListener('keydown',/* Handle Escape and keyboard entry into the menu. */ e=>{
 if(modal.open)return;
 if(e.key==='Escape'){const drawer=mast.classList.contains('drawer');closeMega(true);if(drawer)$('.hamb').focus()}
 if(e.key==='Tab'&&openPanel>=0&&e.target.matches('.navItem')&&!e.shiftKey){e.preventDefault();$('#mega .navColumns button, #mega .navColumns a')?.focus()}
});
slimNav.addEventListener('change',/* Clear the menu when switching layouts. */ ()=>closeMega());
// Finish every page with the same five-column black end card.
function foot(){
 const cols=[['Disciplines',raceTypes],['Popular regions',regionLinks],['Plan a race',[['Race calendar','calendar'],['Global race map','atlas'],['Race Match Studio','match'],['Compare races','compare'],['Past reviews','archive'],['Saved races','saved']]],['Platform',[['For organizers','page:organizers'],['Organizer Center','page:center'],['Data partnerships','page:data'],['Partner API','page:api'],['Data sources','page:sources']]],['WorldEndurance',[['Journal','blog'],['Mission','page:mission'],['About','page:about'],['Opportunities','page:opportunity'],['Copyright / DMCA','page:copyright']]]];
 return `<footer class="endcard"><div class="footerNav">${brand(true)}${cols.map(/* Render one group of footer links. */ ([label,links])=>'<div><h3>'+label+'</h3>'+links.map(navigationLink).join('')+'</div>').join('')}</div><div class="signOff">A single calendar for the world’s<br>endurance races.</div><div class="footerBase"><div class="endActions">${btn('atlas',icon('globe',20),'','Global race map')}${btn('top',icon('up',20),'','Back to top')}</div><div class="legal"><div class="options">${btn('language',language()==='en'?'中文':'English','localeBtn','','data-no-translate')}${btn('preferences','Display preferences')}<span>${currencyCode}</span></div><div>© 2026 WorldEndurance &nbsp; ${btn('page:privacy','Privacy')} &nbsp; ${btn('page:copyright','Copyright / DMCA')}</div></div></div></footer>`;
}
