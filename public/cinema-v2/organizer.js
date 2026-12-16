// Cinema · Organizer guide, plan comparison, catalog claims and private listing drafts.
const organizerLabels={
 'For race organizers':'面向赛事主办方','Organizer guide':'主办指南','Organizer plans':'主办方方案',
 'Organizer Center':'主办方中心','Claim a race':'认领赛事','Find your race':'查找你的赛事',
 'Give runners the details they need to choose a distance, plan their trip and enter through your official site.':'让跑者了解距离和出行信息，并通过你的官方网站报名。',
 'From the first listing to race day':'从首次发布到比赛日',
 'Find the right edition':'找到相应届次','Match the name, city and race date. Start a new listing if the race is missing.':'核对赛事名称、城市和比赛日期。如果找不到赛事，可以新建赛事草稿。',
 'Identify your organization':'确认主办方身份','Use a public website that names your club, company or organizing committee.':'填写列有俱乐部、公司或组委会名称的公开网站。',
 'Connect your team to the race':'关联团队与赛事','A race claim needs separate evidence that your team manages that edition.':'认领赛事时需另行提供团队负责该届赛事的证明。',
 'Keep runners informed':'让跑者及时了解变化','List distances, dates and entry links in one place. Only mark registration open when the organizer confirms it.':'列明距离、日期和报名链接。仅在主办方明确确认后标注开放报名。',
 'Prepare verification':'准备身份核验','New race':'新建赛事','View plans':'查看方案',
 'Choose how to manage your listing':'选择赛事管理方式','Listing tools':'赛事管理工具','In development':'开发中','Proposed':'规划中',
 'Free Claim':'免费认领','Verified Organizer':'认证主办方','Growth & Featured':'增长与推广',
 'Claim an existing edition':'认领现有届次','Edit race and registration details':'编辑赛事和报名信息','Prepare bilingual listings':'准备双语赛事信息',
 'Organization identity review':'主办方身份审核','Verification badge':'认证标识','Edit history and priority review':'编辑记录和优先审核',
 'Clearly labeled promotions':'明确标注的推广内容','Campaign pages':'活动页面','Audience and conversion reports':'受众与转化报告',
 'Prepare a pilot brief':'准备试点计划','How placement works':'展示规则',
 'Sponsored listings carry a label. Payment cannot change organic rankings, verification, reviews or trust scores.':'赞助内容会明确标示。付费不会改变自然排名、认证、评价或信任评分。',
 'There is no checkout or paid placement in this preview.':'此预览不提供结账或付费推广功能。',
 'Search by race, city or country':'按赛事、城市或国家搜索','Check the city and date before choosing an edition.':'选择届次前请核对城市和日期。',
 'All editions':'全部届次','Upcoming races':'即将举办的赛事','Past editions':'往届赛事','More races':'更多赛事','Choose edition':'选择届次',
 'No matching editions':'没有匹配的届次','Try a shorter name or start a new listing.':'请缩短搜索词或新建赛事草稿。',
 'Your drafts':'你的草稿','Review a draft':'查看草稿','Drafts stay in this browser. Publishing, ownership checks and submissions are unavailable.':'草稿仅保存在此浏览器中。暂不支持发布、所有权核验或提交。',
 'Storage is unavailable. Drafts will be lost when you close or reload this page.':'无法使用本地存储。关闭或重新加载此页会丢失草稿。',
 'Race listing':'赛事信息','Race claim':'赛事认领','Organization verification':'主办方核验','Pilot brief':'试点计划',
 'Start with an existing race':'从已有赛事开始','Find a listing to claim, or add a race that is missing from the calendar.':'认领已有的赛事，或添加日历中缺失的赛事。',
 'Draft only. Nothing will be submitted.':'仅为草稿，不会提交任何信息。','Use public details only.':'请仅使用公开信息。',
 'Race name':'赛事名称','Chinese name (optional)':'中文名称（选填）','Race date':'比赛日期','City or town':'城市或城镇','Country or region':'国家或地区',
 'Sport':'运动类型','Distances':'距离','Official website':'官方网站','Registration link (optional)':'报名链接（选填）','Registration status':'报名状态',
 'Unknown':'未知','Open':'开放','Closed':'关闭','Sold out':'已满额','Organization name':'主办方名称','Organization website':'主办方网站','Organization type':'主办方类型',
 'Club':'俱乐部','Company':'公司','Organizing committee':'组委会','Other':'其他','Relationship to race':'与赛事的关系','Race organizer':'赛事主办方','Authorized partner':'授权合作方',
 'Public page naming your team':'列有团队名称的公开网页','Pilot goal':'试点目标','Race or series':'赛事或系列赛',
 'Prepare a race update':'准备更新赛事信息','Race update':'赛事更新','Save and review':'保存并预览','Edit draft':'编辑草稿','Delete draft':'删除草稿','Delete this draft?':'删除此草稿？','This will remove it from this browser.':'将从此浏览器删除这份草稿。','Keep draft':'保留草稿',
 'This edition already exists.':'该届赛事已存在。','Open existing draft':'打开现有草稿','Use a public http or https address without credentials.':'请填写不含登录凭据的公开 HTTP 或 HTTPS 地址。'
};

const orgTabs={organizers:'Organizer guide',center:'Organizer Center',claim:'Claim a race',plans:'Organizer plans'};
const orgTypes={listing:'Race listing',claim:'Race claim',profile:'Organization verification',pilot:'Pilot brief'};
const orgNotice='Drafts stay in this browser. Publishing, ownership checks and submissions are unavailable.';
const orgStorageKey='we-organizer-drafts-v1';
let orgStored=true;
const orgDrafts=orgRestore();

// Load public listing drafts defensively so blocked storage cannot break the rest of Cinema.
function orgRestore(){
 try{
  const records=JSON.parse(localStorage.getItem(orgStorageKey)||'[]');
  if(Array.isArray(records))return records.filter(/* Skip malformed or obsolete records. */ d=>d&&Object.hasOwn(orgTypes,d.kind)&&typeof d.id==='string'&&d.fields&&typeof d.fields==='object');
 }catch{orgStored=false}
 return [];
}
// Keep drafts in memory even if this browser denies writes.
function orgPersist(){
 try{localStorage.setItem(orgStorageKey,JSON.stringify(orgDrafts));orgStored=true}catch{orgStored=false}
 if(view==='center')organizerView();
 if(view==='claim')orgResults();
}
// Always distinguish a private draft from a reviewed or published change.
function orgDisclaimer(){
 return '<p class="orgNotice">'+orgNotice+'</p>'+(orgStored?'':'<p class="orgNotice" role="alert">Storage is unavailable. Drafts will be lost when you close or reload this page.</p>');
}
// Render the shared organizer navigation and one local route.
function organizerView(){
 const pages={organizers:orgGuide,plans:orgPlans,claim:orgSearch,center:orgCenter};
 const tabs=Object.entries(orgTabs).map(/* Identify the active page for keyboard and screen-reader users. */ ([name,title])=>btn('page:'+name,title,'','',view===name?'aria-current="page"':'')).join('');
 root.innerHTML='<section class="orgPage"><nav class="orgTabs" aria-label="For race organizers">'+tabs+'</nav>'+pages[view]()+'</section>'+foot();
 if(view==='claim'){
  $('#orgSearch').addEventListener('input',orgResults);
  $('#orgEditions').addEventListener('change',orgResults);
  orgResults();
 }
}
// Explain the two separate reviews and take organizers directly into each workflow.
function orgGuide(){
 const steps=[
  ['Find the right edition','Match the name, city and race date. Start a new listing if the race is missing.','page:claim','Find your race'],
  ['Identify your organization','Use a public website that names your club, company or organizing committee.','orgProfile','Prepare verification'],
  ['Connect your team to the race','A race claim needs separate evidence that your team manages that edition.','page:claim','Claim a race'],
  ['Keep runners informed','List distances, dates and entry links in one place. Only mark registration open when the organizer confirms it.','orgNew','New race']
 ];
 return `<div class="orgHero"><img alt="" src="${src('road10')}"><div><h1>For race organizers</h1>
  <p>Give runners the details they need to choose a distance, plan their trip and enter through your official site.</p>
  <div class="orgButtons">${btn('page:center','Organizer Center'+icon('arrow',16),'whiteBtn')}${btn('page:claim','Find your race','orgGlass')}</div></div></div>
  <div class="orgHeading"><h2>From the first listing to race day</h2>${btn('page:plans','View plans'+icon('arrow',16),'outline')}</div>
  <div class="orgSteps">${steps.map(/* Number the steps in the order organizers normally complete them. */ ([title,copy,action,label],i)=>`<article><span>0${i+1}</span><h3>${title}</h3><p>${copy}</p>${btn(action,label+icon('arrow',15))}</article>`).join('')}</div>${orgDisclaimer()}`;
}
// Distinguish the free listing workflow from future verification and advertising tools.
function orgPlans(){
 const plans=[
  ['Listing tools','Free Claim',['Claim an existing edition','Edit race and registration details','Prepare bilingual listings'],'page:claim','Claim a race'],
  ['In development','Verified Organizer',['Organization identity review','Verification badge','Edit history and priority review'],'orgProfile','Prepare verification'],
  ['Proposed','Growth & Featured',['Clearly labeled promotions','Campaign pages','Audience and conversion reports'],'orgPilot','Prepare a pilot brief']
 ];
 return `<h1>Organizer plans</h1><p>Choose how to manage your listing</p><div class="orgPlans">${plans.map(/* Show the status and scope of each option. */ ([status,title,items,action,label])=>`<article><small>${status}</small><h2>${title}</h2>
  <ul>${items.map(/* Give each feature a consistent line icon. */ item=>'<li>'+icon('check',16)+item+'</li>').join('')}</ul>
  ${btn(action,label+icon('arrow',16),action==='page:claim'?'whiteBtn':'outline')}</article>`).join('')}</div>
  <h3>How placement works</h3><p>Sponsored listings carry a label. Payment cannot change organic rankings, verification, reviews or trust scores.</p>
  <p>There is no checkout or paid placement in this preview.</p>${orgDisclaimer()}`;
}
// Let the organizer search both future and past editions without modifying runner filters.
function orgSearch(){
 return `<h1>Claim a race</h1><p>Check the city and date before choosing an edition.</p>
  <div class="orgFilters"><label>${icon('search',20)}<input type="search" id="orgSearch" placeholder="Search by race, city or country" aria-label="Search by race, city or country"></label>
  <select id="orgEditions" aria-label="All editions">${dirOptions([['all','All editions'],['future','Upcoming races'],['past','Past editions']],'all')}</select>
  ${btn('orgNew',icon('plus',17)+'New race','solid')}</div><div id="orgResults"></div>${orgDisclaimer()}`;
}
// Refresh matching rows in place while leaving the search field and cursor intact.
function orgResults(event,limit=10){
 const target=$('#orgResults'),term=stripped($('#orgSearch').value),scope=$('#orgEditions').value;
 const races=catalog.filter(/* Include only matching editions in the selected date range. */ r=>(scope==='all'||(r.i<UPCOMING)===(scope==='future'))&&(!term||r.index.includes(term)||r.date.includes(term)));
 const visible=races.slice(0,limit);
 target.innerHTML=visible.map(/* Identify each edition by title, location and date. */ r=>{
  const existing=orgDrafts.some(/* A second claim should reopen the draft for this exact edition. */ d=>d.kind==='claim'&&d.raceId===r.id);
  return btn('orgClaim:'+r.i,`${coverPicture(r)}<span><b>${esc(r.title)}</b><small>${esc(place(r))} · ${esc(longDate(r))}</small></span><span>${existing?'Open existing draft':'Choose edition'}</span>${icon('chevron-right')}`,'orgRow');
 }).join('')+(races.length>limit?btn('orgMore',icon('plus',16)+'More races','outline','',`data-limit="${limit}"`):'');
 if(!visible.length)target.innerHTML='<div class="orgBlank"><h3>No matching editions</h3><p>Try a shorter name or start a new listing.</p>'+btn('orgNew','New race','solid')+'</div>';
 if(limit>10)target.children[limit-10]?.focus({preventScroll:true});
}
// Use the catalog title for claims and public names for the other draft types.
function orgTitle(draft){
 const f=draft.fields;
 return f.title||draft.raceTitle||f.organization||orgTypes[draft.kind];
}
// Distinguish a proposed change to a catalog race from a brand new event.
function orgType(draft){return draft.kind==='listing'&&draft.raceId?'Race update':orgTypes[draft.kind]}
// Keep draft management separate from the public catalog.
function orgCenter(){
 const rows=orgDrafts.map(/* Show each draft's purpose before its user-provided name. */ (d,i)=>btn('orgReview:'+i,`<span class="orgGlyph">${icon(({claim:'flag',listing:'calendar-days',profile:'users',pilot:'star'})[d.kind],22)}</span><span><small>${orgType(d)}</small><b data-no-translate>${esc(orgTitle(d))}</b></span><span>Review a draft</span>${icon('chevron-right')}`,'orgRow')).join('');
 return `<h1>Organizer Center</h1>${orgDisclaimer()}
  <div class="orgButtons">${btn('orgNew',icon('plus',16)+'New race','solid')}${btn('page:claim','Claim a race','outline')}${btn('orgProfile','Prepare verification','outline')}</div>
  <div class="orgHeading"><h2>Your drafts</h2>${btn('page:plans','View plans'+icon('arrow',16))}</div>
  ${rows||`<div class="orgEmpty"><div><h3>Start with an existing race</h3><p>Find a listing to claim, or add a race that is missing from the calendar.</p>${btn('page:claim','Find your race'+icon('arrow',16),'solid')}</div><img src="${src('city4')}" alt=""></div>`}`;
}
// Use one field definition for both the editor and review to keep visible details in sync.
function orgFields(kind){
 const identity=[['organization','Organization name'],['website','Organization website','url']];
 if(kind==='profile')return [...identity,['type','Organization type',['Club','Company','Organizing committee','Other']]];
 if(kind==='pilot')return [...identity,['title','Race or series'],['goal','Pilot goal']];
 if(kind==='claim')return [...identity,['role','Relationship to race',['Race organizer','Authorized partner']],['evidence','Public page naming your team','url']];
 return [
  ['title','Race name'],['zh','Chinese name (optional)','text',true],['day','Race date','date'],['sport','Sport',sportNames],
  ['city','City or town'],['country','Country or region'],['distances','Distances'],['status','Registration status',['Unknown','Open','Closed','Sold out']],
  ['website','Official website','url'],['registration','Registration link (optional)','url',true]
 ];
}
// Show the exact catalog edition associated with a claim, even after a catalog refresh.
function orgEdition(draft){
 return draft.raceId?`<div class="orgEdition"><strong>${esc(draft.raceTitle)}</strong><p>${esc(draft.edition)}</p></div>`:'';
}
// Collect public details without accepting login credentials or posting data anywhere.
function orgEditor(kind,index=-1,race=null){
 const draft=orgDrafts[index]||{kind,id:kind+'-'+Date.now(),fields:{}};
 if(race){
  draft.raceId=race.id;draft.raceTitle=race.title;draft.edition=place(race)+' · '+longDate(race);
  if(kind==='listing'){
   const status=({open:'Open',closed:'Closed',sold_out:'Sold out'})[race.status]||'Unknown';
   draft.fields={title:race.title,day:race.date,sport:race.sport,city:race.city,country:country(race),distances:race.distances,status,website:race.url,registration:race.registerUrl};
  }
 }
 const profile=orgDrafts.find(/* Reuse the team's public data when preparing a claim or pilot. */ d=>d.kind==='profile');
 const fields=orgFields(kind).map(/* Restore only known fields and encode every value. */ ([name,label,type='text',optional=false])=>{
  const value=draft.fields[name]??(kind!=='listing'&&['organization','website'].includes(name)?profile?.fields[name]:'');
  const input=Array.isArray(type)?`<select name="${name}">${dirOptions(type,value||type[0])}</select>`:
   `<input name="${name}" type="${type}" value="${esc(value)}" maxlength="${type==='url'?1024:150}" ${type==='url'?'placeholder="https://"':type==='text'?'pattern=".*\\S.*"':''} ${optional?'':'required'}>`;
  return `<label class="${type==='url'||kind!=='listing'?'orgWide':''}">${label}${input}</label>`;
 }).join('');
 const title=orgType(draft);
 showDialog('orgSheet',`<h2>${title}</h2>${orgEdition(draft)}<p>Use public details only.</p>
  <form class="orgForm" autocomplete="off">${fields}<div class="orgWide" id="orgDuplicate" role="alert"></div>
  <div class="orgWide"><p>Draft only. Nothing will be submitted.</p><button type="submit" class="solid">Save and review${icon('arrow',16)}</button></div></form>`,title);
 const form=modal.querySelector('.orgForm');
 form.addEventListener('input',/* Remove stale validation and duplicate matches on edit. */ e=>{e.target.setCustomValidity('');$('#orgDuplicate').replaceChildren()});
 form.addEventListener('submit',/* Validate the current edition and save locally only. */ e=>{
  e.preventDefault();
  for(const input of form.querySelectorAll('input[type=url]')){
   if(!input.value)continue;
   const url=URL.canParse(input.value)?new URL(input.value):null;
   if(!url||!['https:','http:'].includes(url.protocol)||url.username||url.password){
    input.setCustomValidity('Use a public http or https address without credentials.');input.reportValidity();return;
   }
  }
  const values={};
  for(const [key,value] of new FormData(form))values[key]=value.trim();
  if(kind==='listing'){
   const title=stripped(values.title);
   const sameCity=/* Match the local city name before rejecting a same-day edition. */ city=>stripped(city)===stripped(values.city);
   const race=catalog.find(/* Match the full or short display name for the exact day. */ r=>r.id!==draft.raceId&&r.date===values.day&&sameCity(r.city)&&[stripped(r.title),stripped(r.short)].includes(title));
   const match=orgDrafts.findIndex(/* Avoid creating a second listing for the same edition in the same city. */ d=>d.kind==='listing'&&d.id!==draft.id&&d.fields.day===values.day&&sameCity(d.fields.city)&&stripped(d.fields.title)===title);
   if(race||match!==-1){
    $('#orgDuplicate').innerHTML='<p>This edition already exists.</p>'+(race?btn('orgClaim:'+race.i,'Claim a race','outline'):btn('orgReview:'+match,'Open existing draft','outline'));
    $('#orgDuplicate button').focus();return;
   }
  }
  draft.fields=values;
  if(index===-1){orgDrafts.unshift(draft);index=0}
  orgPersist();orgReview(index);
 });
}
// Review saved changes and show exactly what remains private.
function orgReview(index){
 const draft=orgDrafts[index];if(!draft)return;
 const rows=orgFields(draft.kind).map(/* Leave out unused optional fields. */ ([name,label,type])=>{
  const value=draft.fields[name];
  return value?`<div><dt>${label}</dt><dd ${Array.isArray(type)?'':'data-no-translate'}>${esc(value)}</dd></div>`:'';
 }).join('');
 const title=orgType(draft);
 const race=draft.kind==='claim'&&catalog.find(/* Match the claim to the current catalog. */ r=>r.id===draft.raceId);
 showDialog('orgSheet',`<h2>${title}</h2>${orgEdition(draft)}<dl>${rows}</dl>${orgDisclaimer()}
  ${race?btn('orgUpdate:'+race.i,'Prepare a race update'+icon('arrow',16),'outline'):''}
  <div class="orgButtons">${btn('orgEdit:'+index,'Edit draft','solid')}${btn('page:center','Organizer Center','outline')}${btn('orgDelete:'+index,'Delete draft','orgDelete')}</div>`,title);
}
// Keep every organizer action on this page, including claims launched from race detail.
function organizerAction(key,value,control){
 const index=Number(value),draft=orgDrafts[index];
 if(key==='orgMore'){orgResults(null,Number(control.dataset.limit)+10);return}
 if(key==='orgNew'){orgEditor('listing');return}
 if(key==='orgUpdate'){
  const race=catalog[index];if(!race)return;
  const match=orgDrafts.findIndex(/* One update per edition keeps repeated visits idempotent. */ d=>d.kind==='listing'&&d.raceId===race.id);
  if(match>=0)orgReview(match);else orgEditor('listing',-1,race);
  return;
 }
 if(key==='orgPilot'){orgEditor('pilot');return}
 if(key==='orgProfile'){
  const existing=orgDrafts.findIndex(/* Maintain a single public organization profile in this browser. */ d=>d.kind==='profile');
  orgEditor('profile',existing);return;
 }
 if(key==='orgClaim'){
  const race=catalog[index];if(!race)return;
  const match=orgDrafts.findIndex(/* Reopen an existing claim by permanent race ID. */ d=>d.kind==='claim'&&d.raceId===race.id);
  if(match>=0)orgReview(match);else orgEditor('claim',-1,race);
  return;
 }
 if(!draft)return;
 if(key==='orgReview')orgReview(index);
 if(key==='orgEdit')orgEditor(draft.kind,index);
 if(key==='orgDelete')showDialog('orgSheet','<h2>Delete this draft?</h2><strong data-no-translate>'+esc(orgTitle(draft))+'</strong><p>This will remove it from this browser.</p><div class="orgButtons">'+btn('orgRemove:'+index,'Delete draft','solid')+btn('orgReview:'+index,'Keep draft','outline')+'</div>','Delete this draft?');
 if(key==='orgRemove'){orgDrafts.splice(index,1);orgPersist();closeDialog()}
}
