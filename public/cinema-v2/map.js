// Cinema · A high-DPI orthographic globe redrawn from geographic coordinates at every zoom.
const geoCache=new Map(),rad=Math.PI/180;
// Form component bounds to avoid projecting entire continents for a local view.
function geoPart(geom,p){
 let w=180,e=-180,s=90,n=-90;
 for(const line of geom.type==='Polygon'?geom.coordinates:[geom.coordinates]){
  for(const [x,y] of line){w=Math.min(w,x);e=Math.max(e,x);s=Math.min(s,y);n=Math.max(n,y)}
 }
 return {geom,p,w,e,s,n};
}
// Unpack a single vector layer once and separate distant islands for view culling.
function geoLayer(name){
 if(geoCache.has(name))return geoCache.get(name);
 const raw=Uint8Array.from(atob(terrain[name]),/* Reconstitute a compressed byte. */ v=>v.charCodeAt(0));
 const data=JSON.parse(Cartography.strFromU8(Cartography.gunzipSync(raw)));
 let parts=data;
 if(name!=='names'){
  const features=data.objects?Cartography.feature(data,Object.values(data.objects)[0]).features:data.features;
  parts=[];
  for(const {geometry:g,properties:p} of features){
   if(!g)continue;
   if(g.type.startsWith('Multi')){
    for(const coords of g.coordinates)parts.push(geoPart({type:g.type.slice(5),coordinates:coords},p));
   }else parts.push(geoPart(g,p));
  }
 }
 geoCache.set(name,parts);return parts;
}
// Clamp the camera and opacity ranges.
function geoClamp(n,lo,hi){return Math.max(lo,Math.min(hi,n))}
// Wrap longitude along the shortest path across the date line.
function geoWrap(n){return ((n+180)%360+360)%360-180}
// Convert pixels to the nearest readable scale at the center of the view.
function geoScale(radius){
 const distance=100*6371/radius,unit=10**Math.floor(Math.log10(distance));
 const km=unit*(distance/unit>=5?5:distance/unit>=2?2:1);
 const bar=$('#mapScale');
 bar.style.width=(km*radius/6371)+'px';
 const label=km>=1?km+' km':Math.round(km*1000)+' m';
 if(bar.textContent!==label)bar.innerHTML='<span>'+label+'</span>';
}
// Compose the land, lakes and borders with the optional street layer.
function geoDraw(ctx,project,cam,detail){
 const {w,h,k,lat,lon,radius:r}=cam,cx=w/2,cy=h/2;
 const angle=Math.asin(Math.min(1,Math.hypot(w,h)/(2*r)))/rad;
 const north=lat+angle+0.35,south=lat-angle-0.35;
 const east=north>=90||south<=-90?180:Math.asin(Math.min(1,Math.sin(angle*rad)/Math.cos(lat*rad)))/rad+0.35;
 // Include parts crossing the wrap seam on either side of the active longitude.
 function visible(q){
  if(q.n<south||q.s>north)return false;
  return Math.abs(geoWrap((q.w+q.e)/2-lon))<=east+(q.e-q.w)/2;
 }
 const path=Cartography.geoPath(project,ctx);
 // Share a single paint operation among the visible features in a layer.
 function trace(layer,fill,stroke,width,dash=[]){
  ctx.beginPath();
  for(const q of layer)if(visible(q))path(q.geom);
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  if(stroke){ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();ctx.setLineDash([])}
 }
 ctx.clearRect(0,0,w,h);ctx.save();
 if(k<2.7){
  ctx.fillStyle='#dededb';ctx.shadowColor='rgba(34,33,30,.15)';ctx.shadowBlur=Math.min(r*.13,48);ctx.shadowOffsetY=r*.063;
  ctx.beginPath();ctx.arc(cx,cy,r,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.shadowColor='transparent';ctx.clip();
 }else{ctx.fillStyle='#dededb';ctx.fillRect(0,0,w,h)}
 if(k<3.1){
  ctx.beginPath();path(Cartography.geoGraticule10());ctx.strokeStyle='#c8c8c5';ctx.lineWidth=.45;ctx.stroke();
 }
 const countries=geoLayer(k<3.8?'outer':'world');
 trace(countries,'#fcfcfa','#aaa9a6',k<1.6?.62:k<25?.95:1.45);
 if(k>3.6)trace(geoLayer('lakes'),'#dededb','#cececa',.45);
 const vector=detail.draw(ctx,project,cam);
 if(k>2.5)trace(geoLayer('lines'),null,k<5?'#c7c6c3':'#999896',k<5?.55:k<45?.8:1.1,k<20?[]:[6,3]);
 const places=[];
 if(k>48){
  for(const layer of ['municipal','international']){
   const local=geoLayer(layer).filter(visible);
   trace(local,'rgba(55,53,50,.033)',k<90?'#aaa9a5':'#636361',k<90?.65:1.1,[4,2.4]);
   if(k>=96)for(const q of local)places.push([(q.w+q.e)/2,(q.n+q.s)/2,q.p.name]);
  }
 }
 if(k<2.7){
  const shade=ctx.createRadialGradient(cx-r*.22,cy-r*.36,0,cx,cy,r);
  shade.addColorStop(0,'rgba(255,255,255,.5)');shade.addColorStop(.58,'rgba(255,255,255,0)');
  shade.addColorStop(.88,'rgba(43,41,38,.048)');shade.addColorStop(.992,'rgba(56,54,51,.18)');shade.addColorStop(1,'rgba(255,255,255,.41)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 }
 ctx.restore();
 const labels=[];
 if(k>=1.65&&k<55){
  for(const q of countries){
   const p=q.p;
   if(visible(q)&&p.LABEL_X!=null&&Math.log2(k*4)>=p.MIN_LABEL)labels.push([+p.LABEL_X,+p.LABEL_Y,p.NAME,'country']);
  }
 }
 if(k>4){
  const names=geoLayer('names');
  if(k<180)for(const [x,y,name,min] of names.states)if(Math.abs(y-lat)<angle&&Math.log2(k*2.7)>=min&&Math.abs(geoWrap(x-lon))<east)labels.push([x,y,name,'state']);
  for(const p of places)labels.push(p);
  for(const p of vector.labels)labels.push(p);
  for(const [x,y,name,pop] of names.places)if(Math.abs(y-lat)<angle&&Math.abs(geoWrap(x-lon))<east&&pop>1500000/k)labels.push([x,y,name]);
 }
 return {labels,status:vector.status};
}
// Lay out collision-free destination labels and retain a hit target for each marker.
function geoLabels(ctx,project,cam,points,labels,selected,hovered){
 const {w,h,k,lon,lat}=cam,small=w<540,pins=[],used=[],names=new Set(),hits=[];
 const size=small?11:13;
 const obstacles=[[0,0,small?262:355,small?50:69],[w-70,0,w,70],[w-69,h-157,w,h],[0,h-56,k>=65?310:120,h]];
 // Avoid markers on the far side of the planet or outside the map.
 function pos(x,y){
  if(Cartography.geoDistance([lon,lat],[x,y])>=Math.PI/2-.003)return;
  const [a,b]=project([x,y]);if(a>=0&&b>=0&&a<w&&b<h)return [a,b];
 }
 // Test a proposed label against both UI controls and higher-priority labels.
 function fits(x,y,x2,y2){
  if(x<4||x2>w-4||y<4||y2>h-4)return false;
  for(const box of [...obstacles,...used])if(box[0]<x2&&box[2]>x&&box[1]<y2&&box[3]>y)return false;
  return true;
 }
 // Preserve localized city names without translating the underlying point IDs.
 function local(s){return language()==='zh'?cinemaLocale.cityAlias(s):s}
 for(const point of points){
  const xy=pos(point.lon,point.lat);
  if(xy)pins.push({...point,x:xy[0],y:xy[1],rank:point.id===selected?4:point.active?2:1});
 }
 pins.sort(/* Give selected locations first choice of space. */ (a,b)=>b.rank-a.rank);
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
 for(const p of pins){
  const {x,y,rank}=p,major=rank>=2||k>9,hot=rank>=4||p.id===hovered;
  if(!fits(x-5,y-5,x+5,y+5)&&rank<4)continue;
  const r=rank>=4?7:major?5:3.6;
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=major?'#121212':'#585855';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=major?1.9:1.25;ctx.stroke();
  used.push([x-r-1,y-r-1,x+r+1,y+r+1]);hits.push([x-10,y-10,x+10,y+10,p]);
  if(!major&&pins.length>6)continue;
  if(names.size>=(small?3:6)&&k<3&&rank<4)continue;
  ctx.font='540 '+size+'px Geist,sans-serif';
  const text=local(p.label),width=Math.ceil(ctx.measureText(text).width)+20,height=small?24:29;
  const choices=[[x-width/2,y-height-11],[x+11,y-height/2],[x-width-11,y-height/2],[x-width/2,y+11]];
  for(const [left,top] of choices){
   if(!fits(left-3,top-3,left+width+3,top+height+3))continue;
   used.push([left-4,top-3,left+width+4,top+height+3]);names.add(p.label.toLowerCase());
   hits.push([left,top,left+width,top+height,p,true]);
   ctx.beginPath();ctx.roundRect(left,top,width,height,7);
   ctx.shadowColor='rgba(0,0,0,.18)';ctx.shadowBlur=9;ctx.shadowOffsetY=2;
   ctx.fillStyle=hot?'#161616':'#fff';ctx.fill();ctx.shadowColor='transparent';ctx.shadowBlur=ctx.shadowOffsetY=0;
   ctx.fillStyle=hot?'white':'#161616';ctx.fillText(text,left+width/2,top+height/2+.45);break;
  }
 }
 for(const [x,y,name,type] of labels){
  if(!name||names.has(name.toLowerCase()))continue;
  const xy=pos(x,y);if(!xy)continue;
  const [a,b]=xy,country=type==='country',state=type==='state',label=country?local(name).toUpperCase():local(name);
  const font=country?13:state?12:11.5;
  ctx.font=(country?'580 ':state?'530 ':'470 ')+font+'px Geist,sans-serif';
  const span=ctx.measureText(label).width/2+6;
  if(!fits(a-span,b-10,a+span,b+10))continue;
  used.push([a-span-8,b-14,a+span+8,b+14]);names.add(name.toLowerCase());
  ctx.lineWidth=3;ctx.strokeStyle='#ffffffd9';ctx.strokeText(label,a,b);ctx.fillStyle=country?'#383835':state?'#585855':'#555551';ctx.fillText(label,a,b);
 }
 // Draw transient captions last so hovering cannot move any hit targets.
 const hover=hits.find(/* Retrieve the hovered marker without reordering the pin layout. */ h=>h[4].id===hovered)?.[4];
 if(hover&&!names.has(hover.label.toLowerCase())){
  const title=local(hover.label);
  ctx.font='540 '+size+'px Geist,sans-serif';
  const width=ctx.measureText(title).width+18,center=geoClamp(hover.x,width/2+4,w-width/2-4),top=hover.y<45?hover.y+12:hover.y-39;
  ctx.fillStyle='#171717';ctx.beginPath();ctx.roundRect(center-width/2,top,width,27,7);ctx.fill();
  ctx.fillStyle='white';ctx.fillText(title,center,top+13.5);
 }
 ctx.restore();return hits;
}
// Mount a scale-independent camera with cursor zoom, two-finger pinch and keyboard access.
function mountGlobe(container,onSelect){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.tabIndex=0;canvas.setAttribute('aria-label','World race map. Drag to rotate, use arrows to pan, plus and minus to zoom, Home to reset.');
 canvas.setAttribute('role','application');container.replaceChildren(canvas);
 const project=Cartography.geoOrthographic().clipAngle(90).precision(.35);
 const origin={lon:-39,lat:34,k:1},cam={...origin,w:0,h:0,radius:0};
 const abort=new AbortController(),pointers=new Map(),layer=createDetailLayer(redraw);
 let pressedPoint=null,frame=0,travel=null,points=[],hits=[],hovered='',selected='',press=null,ratio=1;
 // Set the projection and clipping rectangle before drawing or inverse projection.
 function sync(){
  const {w,h,k,lon,lat}=cam;
  cam.radius=Math.min(w*.431,h*(w<540?.36:.403))*k;
  project.rotate([-lon,-lat]).translate([w/2,h/2]).scale(cam.radius).clipExtent([[0,0],[w,h]]);
 }
 // Keep the control state and attribution synchronized with the visible layers.
 function describe(status){
  const mode=cam.k<3?'world':cam.k<65?'region':cam.k<1000?'city':'street';
  for(const el of all('.mapModes button')){
   const flag=String(el.dataset.act==='mapLevel:'+mode);
   if(el.getAttribute('aria-pressed')!==flag)el.setAttribute('aria-pressed',flag);
  }
  const note=$('#mapNote'),zh=language()==='zh';
  const value=status==='offline'?(zh?'离线地图 · 街道数据不可用':'Street detail unavailable'):status==='loading'?(zh?'正在加载街道…':'Loading streets…'):'';
  if(note.textContent!==value)note.textContent=value;
  $('.omt').hidden=cam.k<65;
  $('.mapControls button:nth-child(2)').disabled=cam.k<=1;
  $('.mapControls button:first-child').disabled=cam.k>=40000;
  geoScale(cam.radius);
 }
 // Advance smooth flight in logarithmic zoom space and project a fresh frame.
 function render(time){
  frame=0;if(!cam.w||!cam.h||abort.signal.aborted)return;
  if(travel){
   const t=geoClamp((time-travel.start)/travel.duration,0,1),s=t*t*(3-2*t);
   const {from,to}=travel;
   cam.lat=from.lat+(to.lat-from.lat)*s;
   cam.lon=geoWrap(from.lon+geoWrap(to.lon-from.lon)*s);
   cam.k=from.k*(to.k/from.k)**s;
   if(t===1){Object.assign(cam,to);travel=null}else redraw();
  }
  sync();
  const {labels,status}=geoDraw(ctx,project,cam,layer);
  hits=geoLabels(ctx,project,cam,points,labels,selected,hovered);describe(status);
 }
 // Coalesce high frequency drag events and asynchronous tile arrivals.
 function redraw(){if(!frame&&!abort.signal.aborted)frame=requestAnimationFrame(render)}
 // Increase raster sampling for high-density screens without scaling an existing image.
 function resize(){
  const {width,height}=container.getBoundingClientRect();
  cam.w=width;cam.h=height;if(!width||!height)return;
  ratio=geoClamp(window.devicePixelRatio||1,1.5,2.5);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);sync();redraw();
 }
 // Fly to a geographic destination and keep its pin in the foreground.
 function focus(lat,lon,k,id=''){
  const to={lat:geoClamp(lat,-89.98,89.98),lon:geoWrap(lon),k:geoClamp(k,1,40000)};
  selected=id;hovered='';travel=null;
  if(!motion.matches&&(to.lat!==cam.lat||to.lon!==cam.lon||to.k!==cam.k)){
   travel={from:{...cam},to,start:performance.now(),duration:Math.abs(to.lat-cam.lat)>3||Math.abs(Math.log(to.k/cam.k))>1?660:260};
  }else Object.assign(cam,to);
  redraw();
 }
 // A preset follows a selected marker, or the map center after manual navigation.
 function preset(level){
  if(level==='world'){focus(origin.lat,origin.lon,1,focusedCity);return}
  const k={region:14,city:260,street:1850}[level];if(!k)return;
  let point=points.find(/* Prioritize explicit selections. */ p=>p.id===selected);
  if(!point&&cam.k<=1.1&&cam.lon===origin.lon&&cam.lat===origin.lat)point=points.find(/* Give an untouched globe a land destination. */ p=>p.label==='Charlotte')||points[0];
  focus(point?.lat??cam.lat,point?.lon??cam.lon,k,point?.id||'');
 }
 // Recalculate the geographic point under the pointer, including at the globe edge.
 function anchor(x,y){
  if(Math.hypot(x-cam.w/2,y-cam.h/2)>cam.radius*.998)return null;
  return project.invert([x,y]);
 }
 // Preserve the location beneath the pointer while zooming the sphere.
 function zoom(factor,x=cam.w/2,y=cam.h/2){
  travel=null;sync();
  const a=anchor(x,y);
  cam.k=geoClamp(cam.k*factor,1,40000);sync();
  const b=anchor(x,y);
  if(a&&b){
   cam.lat=geoClamp(cam.lat+a[1]-b[1],-89.98,89.98);sync();
   const c=anchor(x,y);if(c)cam.lon=geoWrap(cam.lon+a[0]-c[0]);
  }
  sync();redraw();
 }
 // Pan in angular units so drags stay proportional at street level.
 function drag(dx,dy){
  travel=null;hovered='';selected='';
  cam.lon=geoWrap(cam.lon-dx/(cam.radius*rad*Math.max(.05,Math.cos(cam.lat*rad))));
  cam.lat=geoClamp(cam.lat+dy/(cam.radius*rad),-89.98,89.98);sync();redraw();
 }
 // Use CSS pixels for both mouse and touchscreen positions.
 function relative(e){
  const rect=canvas.getBoundingClientRect();
  return [e.clientX-rect.left,e.clientY-rect.top];
 }
 // Find the topmost painted marker, including its caption.
 function at([x,y]){
  let closest,dist=mobile.matches?15:10;
  for(const [x0,y0,x1,y1,p,caption] of hits){
   if(caption){if(x>=x0&&x<=x1&&y>=y0&&y<=y1)return p;continue}
   const d=Math.hypot(x-p.x,y-p.y);
   if(d<dist){dist=d;closest=p}
  }
  return closest;
 }
 // Measure the center and span of up to two simultaneous touches.
 function fingers(){
  const [a,b]=pointers.values();
  if(!b)return [...a,0];
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
 }
 // Bind temporary canvas listeners to a single lifetime.
 function listen(type,fn){canvas.addEventListener(type,fn,{signal:abort.signal,passive:false})}
 listen('pointerdown',/* Capture the gesture even if it ends outside the globe. */ e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);const xy=relative(e);pointers.set(e.pointerId,xy);
  press=pointers.size===1?xy:null;pressedPoint=press?at(xy):null;canvas.style.cursor='grabbing';travel=null;
 });
 listen('pointermove',/* Distinguish hovering, single-pointer rotation and pinch zoom. */ e=>{
  const xy=relative(e);
  if(!pointers.has(e.pointerId)){
   const hit=at(xy),label=hit?.id||'';
   canvas.style.cursor=hit?'pointer':'grab';
   if(hovered!==label){hovered=label;redraw()}return;
  }
  const [x,y,d]=fingers();pointers.set(e.pointerId,xy);
  const [nx,ny,nd]=fingers();
  if(press&&Math.hypot(nx-press[0],ny-press[1])<4)return;
  press=null;drag(nx-x,ny-y);if(d&&nd)zoom(nd/d,nx,ny);
 });
 // Finish a gesture or release all state on touch interruption.
 function release(e){
  if(!pointers.has(e.pointerId))return;
  const hit=press&&e.type==='pointerup'?pressedPoint:null;pressedPoint=null;
  pointers.delete(e.pointerId);press=null;canvas.style.cursor='grab';
  if(hit)onSelect(hit.index);
 }
 listen('pointerup',release);listen('pointercancel',release);listen('lostpointercapture',release);
 listen('pointerleave',/* Remove the hover highlight after moving onto the controls. */ ()=>{if(hovered){hovered='';redraw()}});
 listen('wheel',/* Normalize trackpads and line-based mouse wheels. */ e=>{
  e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?300:1);
  zoom(Math.exp(-geoClamp(delta,-220,220)*(e.ctrlKey?.012:.0037)),...relative(e));
 });
 listen('dblclick',/* Zoom into the indicated land or sea area. */ e=>{if(!at(relative(e)))zoom(2,...relative(e))});
 listen('keydown',/* Provide keyboard equivalents for the camera controls. */ e=>{
  if(e.key==='Home')preset('world');
  else if(['+','='].includes(e.key))zoom(2);
  else if(e.key==='-')zoom(.5);
  else if(e.key==='ArrowLeft')drag(54,0);
  else if(e.key==='ArrowRight')drag(-54,0);
  else if(e.key==='ArrowDown')drag(0,-54);
  else if(e.key==='ArrowUp')drag(0,54);
  else return;
  e.preventDefault();
 });
 document.addEventListener('keydown',/* Restore the directory after using the full map. */ e=>{
  if(e.key==='Escape'&&!modal.open&&$('.atlas.expanded'))expandMap();
 },{signal:abort.signal});
 // Refresh positions without replacing the map canvas or pending data cache.
 function setPoints(next){points=next;hovered=selected='';redraw()}
 // Cancel requests and listeners when the directory changes.
 function destroy(){abort.abort();observer.disconnect();cancelAnimationFrame(frame);layer.destroy();canvas.remove()}
 const observer=new ResizeObserver(resize);observer.observe(container);resize();
 return {setPoints,focus,zoom,preset,redraw,destroy};
}
