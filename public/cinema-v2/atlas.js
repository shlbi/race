// Cinema · Geographic race directory and camera controls.
// Rounded city centers for records without coordinates. These are atlas labels, never course starts.
const atlasCenters=new Map([
 ['US:NC:Waxhaw',[34.94,-80.74]],                 // USGS 2406844
 ['US:NC:Ophir',[35.48,-79.98]],                  // Ophir community, Montgomery County
 ['FR::Chamonix-Mont-Blanc',[45.92,6.86]],         // BnF 15274315
 ['IT::Courmayeur',[45.79,6.97]],                 // GeoNames 6540318
 ['UY::Punta del Este',[-34.97,-54.95]],          // Maldonado geographic feature -908402
 ['FR::Villard-de-Lans',[45.07,5.55]],            // Commune 38548
 ['IT::Radda in Chianti',[43.49,11.37]]           // Comune di Radda in Chianti, historic center
]);

// Distinguish cities with the same name and two separate races filed under the state of Queensland.
function atlasLabel(r){
 if(r.city==='Newport')return r.city+', '+r.country;
 if(r.city==='Wilmington'&&r.country==='US')return r.city+', '+(r.id==='wmm-bdde9fc7fc3bf2d'?'DE':'NC');
 if(r.id==='wmm-99d57b14ed2c445')return 'Gold Coast';
 if(r.id==='wmm-0e0d4ebf9eb1b08')return 'Sunshine Coast';
 return r.city;
}

// Reject missing or out-of-range coordinates without rejecting valid points on either axis.
function atlasValid(lat,lon){
 return Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&(lat!==0||lon!==0);
}

// Resolve a point for display only, leaving the original catalog entry intact.
function atlasLocation(r){
 // The supplied Gold Coast point falls in northern Queensland. Use the city's Southport event location.
 // https://www.whatsongoldcoast.au/All-events/ASICS-Gold-Coast-Marathon-686f44c2f61039fc10083f34
 if(r.id==='wmm-99d57b14ed2c445')return [-27.97,153.42];
 if(atlasValid(r.lat,r.lon))return [r.lat,r.lon];
 return atlasCenters.get([r.country,r.region||'',r.city].join(':'));
}

// Render the same race filters on the left and a responsive globe on the right.
function atlas(){
 const levels=[['world','Globe'],['region','Regions'],['city','Cities'],['street','Streets']];
 const modes=levels.map(/* Keep each preset available to touch and keyboard users. */ ([k,label])=>btn('mapLevel:'+k,label,'','','aria-pressed="'+(k==='world')+'"')).join('');
 root.innerHTML=`<section class="atlas"><div class="mapArea">
 <div id="earth"></div>
 <div class="mapModes" role="group" aria-label="Map detail">${modes}</div>
 ${btn('mapExpand',icon('maximize-2',17),'mapExpand','Expand map','aria-expanded="false"')}
 <div class="mapControls">${btn('zoom:2',icon('plus',19),'','Zoom in')}${btn('zoom:0.5',icon('minus',19),'','Zoom out')}${btn('recenter',icon('rotate-ccw',16),'','Reset globe')}</div>
 <div class="mapFoot"><span id="mapScale"></span><span id="mapNote"></span>
 <div>${btn('mapCredit','Map credits')}<span class="omt" hidden> · <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></span></div></div></div>
 <section class="atlasPanel"><div class="mapHeading"><h1>Race map</h1>
 <div class="mapSearch"><label>${icon('search',18)}<input id="atlasSearch" aria-label="Search races or cities" placeholder="Search races or cities" autocomplete="off"></label>${btn('filters',icon('sliders-horizontal',18),'outline','Filter races')}</div>
 <div id="mapSports" class="chipRow"></div><div class="mapStats" aria-live="polite"></div></div><div id="mapList"></div></section></section>`;
 $('#atlasSearch').value=query;
 $('#atlasSearch').oninput=/* Update markers while retaining focus in the search box. */ e=>{query=e.target.value;focusedCity='';atlasLimit=16;mapContent()};
 mapContent();
}
// Present local geography notices and links to the map providers.
function mapCredits(){
 const start=$('#credits').textContent.split('US municipal and census place boundaries')[1]||'';
 const sources=start.split('Natural Earth · Public domain')[0].split('Dependency licenses')[0];
 showDialog('info','<div class="mapSources"><h2>Map credits</h2><p>Race markers represent approximate locations. Confirm the start line with the organizer. Municipal outlines are available for selected destinations and may include districts and census places.</p><p>Country and regional boundaries, lakes and place names from Natural Earth. Local geometry from the US Census Bureau and the agencies below. Where available, street data comes from OpenFreeMap, OpenMapTiles and © OpenStreetMap contributors.</p><details><summary>Municipal data and licenses</summary><pre>'+esc('US municipal and census place boundaries'+sources)+'</pre></details></div>','Map credits');
}
// Allow an unobstructed view while keeping the header and zoom buttons reachable.
function expandMap(){
 const full=$('.atlas').classList.toggle('expanded'),control=$('.mapExpand');
 control.setAttribute('aria-expanded',String(full));
 control.setAttribute('aria-label',control.title=full?'Exit full map':'Expand map');
 control.innerHTML=icon(full?'x':'maximize-2',17);
 if(mobile.matches)window.scrollTo({top:0,behavior:'instant'});
}
// Focus the map without opening a race's detail sheet.
function focusPointOnMap(i){
 const r=catalog[+i];if(!r||!globe)return;
 const pair=atlasLocation(r);if(!pair)return;
 if($('.atlas.expanded'))expandMap();
 focusedCity=atlasLabel(r);atlasLimit=16;mapContent(true);
 globe.focus(pair[0],pair[1],260,focusedCity);
 if(mobile.matches)window.scrollTo({top:0,behavior:'instant'});
}
// Filter the map and the adjacent race results from the same list.
function mapContent(keepMap=false,more=false){
 const pool=ordered.filter(matches);
 const subset=focusedCity?pool.filter(/* Restrict results to the selected map label. */r=>atlasLabel(r)===focusedCity):pool;
 const featured=[125,130,77,15,244,231,17,271,305,0];
 const ranked=focusedCity||pool.length!==ordered.length?subset:[...featured.map(/* Resolve featured catalog positions. */i=>catalog[i]),...subset.filter(/* Avoid listing a featured race twice. */r=>!featured.includes(r.i))];
 $('#mapSports').innerHTML=['','Road','Trail','Ultra','Cycling','Triathlon'].map(/* Show each discipline and highlight the active one. */s=>btn('mapsport:'+s,s||'All','chip '+(s===sport?'chosen':''))).join('');
 const countryCount=new Set(subset.map(/* Count represented countries once. */ r=>r.country)).size;
 $('.mapStats').innerHTML=`<span>${subset.length} ${subset.length===1?'race':'races'}${focusedCity?' in '+esc(focusedCity):' · '+countryCount+(countryCount===1?' country':' countries')}</span>${focusedCity||pool.length!==ordered.length?btn('clearMap','Clear '+icon('x',14)):''}`;
 $('#mapList').innerHTML=ranked.slice(0,atlasLimit).map(/* Build a compact row for each visible race. */r=>row(r.i,'mapRow').replace('</article>',btn('mapPin:'+r.i,icon('locate-fixed',15),'mapLocate','Locate '+atlasLabel(r))+'</article>')).join('')+(ranked.length>atlasLimit?btn('moreMap','Load more','outline more'):'')||empty('No matching races','Change your search or filter.','clearMap','Show all');
 if(!more)$('#mapList').scrollTop=0;
 if(keepMap)return;
 const points=new Map();
 for(const r of (focusedCity?pool:ranked)){
  const label=atlasLabel(r),pair=atlasLocation(r);
  if(!pair||!atlasValid(...pair)||!label||points.has(label))continue;
  const [lat,lon]=pair;
  points.set(label,{id:label,lat,lon,label,index:r.i,active:['Boston','London','Charlotte','Tokyo','Cape Town','Chicago','Berlin','New York','Paris','Sydney','San Francisco','Rio de Janeiro','Lisbon','Marrakech','Mexico City'].includes(r.city)});
 }
 if(!globe)globe=mountGlobe($('#earth'),focusPointOnMap);
 globe.setPoints([...points.values()]);
 const first=points.get(focusedCity)||points.values().next().value;
 if(first&&(focusedCity||points.size===1))globe.focus(first.lat,first.lon,260,first.id);
 else if(first&&(area||nation||query||points.size<10))globe.focus(first.lat,first.lon,points.size<6?9:2);
 else globe.preset('world');
}
