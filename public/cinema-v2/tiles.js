// Cinema street detail. Anonymous OpenFreeMap requests add vectors to the bundled atlas.
function createDetailLayer(invalidate){
 const origin='https://tiles.openfreemap.org',rad=Math.PI/180,cache=new Map();
 let template='',timer=0,pending=null,cameraKey='',status='idle',disposed=false,nextRetry=0;
 // Map the visible orthographic corners back to Web Mercator, wrapping at the date line.
 function coverage(project,{lon,lat,w,h,radius}){
  let west=lon,east=lon,south=lat,north=lat;
  for(const x of [0,w/2,w])for(const y of [0,h/2,h]){
   const point=project.invert([x,y]);
   if(!point||!Number.isFinite(point[0]+point[1]))continue;
   const longitude=lon+((point[0]-lon+540)%360)-180;
   west=Math.min(west,longitude);east=Math.max(east,longitude);
   south=Math.min(south,point[1]);north=Math.max(north,point[1]);
  }
  if(south>85.0511||north< -85.0511)return [];
  // Clamp Mercator latitude to the last valid tile at either pole.
  function row(latitude,n){
   const angle=Math.min(85.0511,Math.max(-85.0511,latitude))*rad;
   return Math.floor((1-Math.asinh(Math.tan(angle))/Math.PI)*n/2);
  }
  const target=Math.round(Math.log2(2*Math.PI*radius*Math.cos(lat*rad)/480));
  for(let z=Math.min(14,target);z>=4;z--){
   const n=2**z,left=Math.floor((west+180)*n/360),right=Math.floor((east+180)*n/360);
   const top=row(north,n),bottom=row(south,n);
   if((right-left+1)*(bottom-top+1)>12)continue;
   const tiles=[];
   for(let x=left;x<=right;x++)for(let y=top;y<=bottom;y++){
    const wrap=(x+n)%n;
    tiles.push({x:wrap,y,z,key:z+'/'+wrap+'/'+y,dist:Math.hypot(x+.5-(lon+180)*n/360,y-row(lat,n))});
   }
   return tiles.sort(/* Request central tiles first. */ (a,b)=>a.dist-b.dist);
  }
  return [];
 }
 // Restrict both metadata and tiles to the public, versioned vector service.
 async function request(url,signal){
  if(new URL(url).origin!==origin)throw Error('Invalid tile origin');
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',redirect:'error'});
  if(!response.ok)throw Error('Tile unavailable');
  return response;
 }
 // Pick the geometry class independently of the theme's neutral presentation.
 function symbol(layer,properties,type,z){
  const c=properties.class;
  if(layer==='boundary'){
   const level=Number(properties.admin_level);
   if(Number(properties.maritime)===1||level<2||level>10||!Number.isFinite(level))return '';
   return level<=2?'country':level<=5?'region':level<=6?'county':'city';
  }
  if(layer==='water')return type===3?'water':'';
  if(layer==='waterway')return type===2?'river':'';
  if(layer==='building')return type===3?'buildings':'';
  if(layer==='park')return type===3?'parks':'';
  if(layer==='place')return type===1?'place':'';
  if(layer==='transportation_name')return type===2&&z>=12?'street':'';
  if(type!==2)return '';
  if(['motorway','trunk','primary'].includes(c))return 'arterial';
  if(['secondary','tertiary'].includes(c))return 'avenue';
  if(['minor','service','living_street'].includes(c))return 'road';
  return ['path','track'].includes(c)&&z>=14?'path':'';
 }
 // Convert the numeric tile coordinates once, preserving subpixel accuracy at any scale.
 function decode(bytes,{x,y,z}){
  if(bytes[0]===31&&bytes[1]===139)bytes=Cartography.gunzipSync(bytes);
  const {layers}=new Cartography.VectorTile(new Cartography.PbfReader(bytes)),n=2**z;
  const groups=Object.create(null),labels=[];
  for(const name of ['park','water','waterway','building','transportation','boundary','place','transportation_name']){
   const layer=layers[name];
   if(!layer)continue;
   for(let i=0;i<layer.length;i++){
    const feature=layer.feature(i),p=feature.properties,kind=symbol(name,p,feature.type,z);
    if(!kind)continue;
    const e=feature.extent;
    // Invert a Mercator sample inside this tile, including its edge buffer.
    function location(point){
     return [(x+point.x/e)*360/n-180,Math.atan(Math.sinh(Math.PI*(1-2*(y+point.y/e)/n)))/rad];
    }
    const lines=feature.loadGeometry();
    if(kind==='place'||kind==='street'){
     if(!p.name||!lines[0]?.length)continue;
     const line=lines[0],a=line[0],b=line[line.length-1];
     const weight=kind==='street'?5:['city','town','village','suburb'].indexOf(p.class);
     if(kind==='street'&&Math.hypot(a.x-b.x,a.y-b.y)<e/18)continue;
     const pos=line.length===2?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:line[Math.floor(line.length/2)];
     labels.push({location:location(pos),en:p['name:en']||p.name,zh:p['name:zh-Hans']||p['name:zh']||p.name,priority:weight<0?4:weight});
    }else{
     const group=groups[kind]??=[];
     for(const line of lines)if(line.length>1)group.push(line.map(location));
    }
   }
  }
  return {groups,labels};
 }
 // Resolve the active dataset on demand and load a bounded set of visible tiles.
 async function load(tiles){
  const job=new AbortController(),signal=job.signal;
  pending=job;
  const timeout=setTimeout(/* Release network resources if a server stalls. */ ()=>job.abort(),11000);
  try{
   if(!template){
    const index=await (await request(origin+'/planet',signal)).json();
    const url=index.tiles?.[0];
    if(typeof url!=='string'||!/^https:\/\/tiles\.openfreemap\.org\/planet\/[\w.-]+\/\{z\}\/\{x\}\/\{y\}\.pbf$/.test(url))throw Error('Unknown tile pattern');
    template=url;
   }
   const queue=tiles.filter(/* Reuse previously decoded vectors. */ t=>!cache.has(t.key));
   // Limit parallel requests and avoid decoding addresses from stale frames.
   async function worker(){
    while(queue.length&&!signal.aborted){
     const tile=queue.shift();
     try{
      const url=template.replace('{z}',tile.z).replace('{x}',tile.x).replace('{y}',tile.y);
      const bytes=await (await request(url,signal)).arrayBuffer();
      if(signal.aborted||disposed)return;
      cache.set(tile.key,decode(new Uint8Array(bytes),tile));
      if(cache.size>22)cache.delete(cache.keys().next().value);
     }catch{
      if(signal.aborted)return;
     }
    }
   }
   await Promise.all([worker(),worker(),worker()]);
  }catch{
   // Network access is optional. The application's vector globe remains available.
  }finally{
   clearTimeout(timeout);
   if(pending===job&&!disposed){
    pending=null;
    status=tiles.every(/* Require a complete viewport for the ready indicator. */ t=>cache.has(t.key))?'ready':'offline';
    if(status==='offline'){template='';nextRetry=Date.now()+15000}
    invalidate();
   }
  }
 }
 // Stop delayed or in-flight downloads when the user moves the map or leaves the view.
 function cancel(){
  clearTimeout(timer);
  pending?.abort();pending=null;
 }
 // Draw decoded paths in map coordinates so projection and zoom never enlarge a bitmap.
 function render(ctx,project,visible,k){
  const names=[],seen=new Set(),lang=typeof language==='function'&&language()==='zh'?'zh':'en';
  const scale=Math.min(3.5,Math.max(.7,Math.sqrt(k/1800)));
  ctx.save();
  ctx.lineJoin='round';ctx.lineCap='round';
  // Group equal symbols in one canvas path per tile to reduce paint operations.
  function paint(kind,color,width=0,dash=[]){
   ctx.setLineDash(dash);
   if(width){ctx.strokeStyle=color;ctx.lineWidth=width}else ctx.fillStyle=color;
   for(const tile of visible){
    const paths=tile.groups[kind];
    if(!paths)continue;
    ctx.beginPath();
    for(const path of paths){
     const start=project(path[0]);
     ctx.moveTo(start[0],start[1]);
     for(let i=1;i<path.length;i++){
      const p=project(path[i]);
      ctx.lineTo(p[0],p[1]);
     }
     if(!width)ctx.closePath();
    }
    if(width)ctx.stroke();else ctx.fill('nonzero');
   }
  }
  paint('parks','#f1f1f1');paint('water','#d9d9d9');paint('river','#d3d3d3',1.4*scale);
  if(k>2000)paint('buildings','#e8e8e8');
  paint('path','#cdcdcd',.5*scale,[2,2]);paint('road','#e0e0e0',.9*scale);
  paint('avenue','#cfcfcf',1.25*scale);paint('arterial','#bdbdbd',1.9*scale);
  paint('city','#818181',1.1,[4,3]);paint('county','#8f8f8f',1,[7,3,1,3]);
  paint('region','#636363',1.25,[7,3]);paint('country','#424242',1.5);
  ctx.restore();
  for(const tile of visible)for(const item of tile.labels){
   if(item.priority===5&&k<1150)continue;
   const name=item[lang],key=name+'|'+item.location.join(',');
   if(!seen.has(key)){names.push(item);seen.add(key)}
  }
  names.sort(/* Reserve label space for cities before neighborhoods and streets. */ (a,b)=>a.priority-b.priority);
  return names.map(/* Expose only coordinates and the selected language. */ item=>[...item.location,item[lang]]);
 }
 // Schedule new work only after the camera settles. Cached results draw immediately.
 function draw(ctx,project,camera){
  const {lon,lat,k,w,h,radius}=camera;
  if(disposed||k<65){
   if(cameraKey)cancel();
   cameraKey='';status='idle';return {status,labels:[]};
  }
  const key=[lon,lat,k,w,h,radius].join('|'),tiles=coverage(project,camera),visible=[];
  for(const t of tiles){
   const item=cache.get(t.key);
   if(item){cache.delete(t.key);cache.set(t.key,item);visible.push(item)}
  }
  if(cameraKey!==key||status==='offline'&&Date.now()>=nextRetry){
   cancel();cameraKey=key;
   if(!tiles.length)status='offline';
   else if(visible.length===tiles.length)status='ready';
   else if(Date.now()<nextRetry)status='offline';
   else{
    status='loading';
    timer=setTimeout(/* Debounce drag and zoom gestures. */ ()=>load(tiles),180);
   }
  }
  return {status,labels:visible.length?render(ctx,project,visible,k):[]};
 }
 // Dispose of both the tile cache and the camera's pending work.
 function destroy(){
  disposed=true;cancel();cache.clear();
 }
 return {draw,destroy};
}
