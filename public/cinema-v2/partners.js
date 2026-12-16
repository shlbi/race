// Cinema · Partner information, pilot briefs and an offline example of the read-only race API.
const partnerFields=['id','title','date','endDate','city','country','sport','distances','status','source','checkedAt','url'];
const partnerProducts=[
 ['search','Race search','Help a runner find their next start by place, discipline or date. Show the source beside each result.'],
 ['calendar-range','Scheduled datasets','Keep a regional calendar current with regular deliveries for the races and dates you cover.'],
 ['data','Market research','Compare the number of events by month and destination when planning coverage or sponsorships.'],
 ['compass','AI assistants','Give training and travel assistants a race date to work with and a source the runner can check.']
];
let partnerRows=[],partnerQuery={},partnerIndex=0,partnerIndividual=false;
// Create an action for downloading a file without leaving the current page.
function partnerDownload(label,action){
 return btn(action,'<svg class="ico" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>'+label,'outline');
}
// Put the product overview beside an illustration of a course across a mountain.
function partnerOverview(){
 const countries=new Set(),sources=new Set();
 for(const r of catalog){countries.add(r.country);sources.add(r.source)}
 const stats=[[catalog.length,'Race editions'],[countries.size,'Countries'],[sources.size,'Sources']];
 let totals='',services='';
 for(const [count,label] of stats)totals+='<div><dt>'+label+'</dt><dd>'+count+'</dd></div>';
 for(const [glyph,label,copy] of partnerProducts)services+='<article><div>'+icon(glyph,24)+'</div><h3>'+label+'</h3><p>'+copy+'</p></article>';
 return `<section class="wpPartners">
 <div class="wpHero"><div>
 <div class="wpTag">Data partnerships</div>
 <h1>Race data for your product.</h1>
 <p>Build a training plan, a race calendar or a travel guide with dates, locations and entry details from the same source.</p>
 <div class="wpActions">${btn('partnerPilot','Request pilot access'+icon('arrow',16),'solid')}${btn('page:api','Explore the API','outline')}</div>
 </div><img src="${src('relief')}" alt=""></div>
 <div class="wpMetrics"><div><strong>Inside this preview</strong>${btn('page:sources','Data sources'+icon('arrow',15))}</div><dl>${totals}</dl></div>
 <section class="wpBlock"><h2>How partners use the data</h2><div class="wpServices">${services}</div></section>
 <section class="wpBlock wpSplit"><div><h2>Start with a pilot.</h2><p>Each request goes through a manual review. Tell us which races you need, how often the data should change and who will use it.</p><div class="wpActions">${btn('partnerPilot','Prepare a request'+icon('arrow',16),'solid')}</div></div>
 <div class="wpSteps"><article><h3>Agree on coverage</h3><p>Review a sample export and decide which countries, disciplines and event fields your team needs.</p></article>
 <article><h3>Test the integration</h3><p>Use a scoped key with a versioned, read-only schema. Check your request limits and the last verification date on each race.</p></article>
 <article><h3>Review the results</h3><p>Share gaps with the integration team and agree on update frequency, support and service levels.</p></article></div>
 </section></section>`;
}
// Only include public listing fields in responses, never local runner preferences or internal indexes.
function partnerRecord(r){
 const record={};
 for(const name of partnerFields)if(r[name]!=null)record[name]=r[name];
 return record;
}
// Keep the local query example and its downloadable schema aligned.
function partnerContract(){
 const fields={};
 for(const name of partnerFields)fields[name]={type:'string'};
 fields.date.format=fields.endDate.format='date';fields.checkedAt.format='date-time';fields.url.format='uri';
 const spec={
  openapi:'3.1.0',info:{title:'WorldEndurance Partner API',version:'1.0.0',description:'Read-only example for partner integration planning.'},
  servers:[{url:'/api/partner/v1'}],security:[{partnerKey:[]}],
  components:{securitySchemes:{partnerKey:{type:'http',scheme:'bearer'}},schemas:{Event:{type:'object',properties:fields,required:['id','title','date','country','source']}}},
  paths:{}
 };
 const ref={$ref:'#/components/schemas/Event'};
 const common=['q','keyword','country','event_type','start_date','end_date','registration_status','updated_since','min_lat','max_lat','min_lng','max_lng'];
 for(const [path,summary] of [['/events','Search races'],['/events/{id}','Get a race'],['/events/export','Export races']]){
  const detail=path.endsWith('{id}'),exporting=path.endsWith('export');
  const params=detail?['id']:[...common,...(exporting?['format']:['page','per_page'])];
  const parameters=[];
  for(const name of params){
   let schema={type:'string'};
   if(name==='per_page'||name==='page')schema={type:'integer',minimum:1};
   if(name==='per_page')schema.maximum=100;
   if(name.endsWith('_date'))schema.format='date';
   if(name==='updated_since')schema.format='date-time';
   if(name.endsWith('_lat')||name.endsWith('_lng'))schema={type:'number'};
   if(name==='format')schema.enum=['json','csv'];
   parameters.push({name,in:detail?'path':'query',required:detail,schema});
  }
  const properties={data:detail?ref:{type:'array',items:ref}};
  if(exporting)properties.data.maxItems=5000;
  if(!exporting&&!detail)properties.meta={type:'object',properties:{total:{type:'integer'},page:{type:'integer'},last_page:{type:'integer'}}};
  const content={'application/json':{schema:{type:'object',properties}}};
  if(exporting)content['text/csv']={schema:{type:'string'}};
  const headers={'X-Request-Id':{schema:{type:'string'}},'X-RateLimit-Limit':{schema:{type:'integer'}},'X-RateLimit-Remaining':{schema:{type:'integer'}}};
  const responses={200:{description:'Permitted race records',headers,content},401:{description:'Key required'},403:{description:'Access denied'},404:{description:'Race unavailable'},429:{description:'Quota reached'}};
  spec.paths[path]={get:{summary,parameters,responses,'x-required-scope':exporting?'dataset.export':'events.read'}};
 }
 return spec;
}
// Name and release each generated browser download immediately after use.
function partnerFile(name,content,type){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
 a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(/* Allow the download to start before releasing its URL. */ ()=>URL.revokeObjectURL(a.href),2000);
}
// Quote CSV cells and prevent a spreadsheet from evaluating an event name as a formula.
function partnerCell(value){
 let raw=String(value??'');
 if(/^[\s]*[=+@-]/.test(raw))raw="'"+raw;
 return '"'+raw.replaceAll('"','""')+'"';
}
// Export all filtered records rather than just the item on the current sample page.
function partnerExport(format){
 if(!partnerRows.length)return;
 const rows=partnerRows.slice(0,5000).map(partnerRecord);
 if(format==='csv'){
  const lines=[partnerFields.join(',')];
  for(const r of rows)lines.push(partnerFields.map(/* Keep column order stable for every edition. */ name=>partnerCell(r[name])).join(','));
  partnerFile('race-sample.csv','\ufeff'+lines.join('\r\n')+'\r\n','text/csv');
 }else partnerFile('race-sample.json',JSON.stringify({data:rows},null,2),'application/json');
}
// Build country and discipline options from the entire preview, including the archive.
function partnerFilters(){
 const codes=new Map();
 for(const r of catalog)codes.set(r.country,country(r));
 const countries=[...codes].sort(/* Alphabetize by display name. */ (a,b)=>a[1].localeCompare(b[1]));
 let regions='',types='';
 for(const [id,label] of countries)regions+='<option value="'+esc(id)+'">'+esc(label)+'</option>';
 for(const kind of sportNames)types+='<option value="'+kind.toLowerCase()+'">'+kind+'</option>';
 return `<form class="wpFilters" id="wpQuery"><h2>Try a query</h2>
 <p>Run a local search on the sample catalog. No key is required.</p>
 <div class="wpFields">
 <label class="wpWide">Keyword<input type="search" name="q" placeholder="Race, city or country" maxlength="100" autocomplete="off"></label>
 <label>Country<select name="country"><option value="">All countries</option>${regions}</select></label>
 <label>Discipline<select name="event_type"><option value="">All disciplines</option>${types}</select></label>
 <label>From<input type="date" name="start_date"></label><label>To<input type="date" name="end_date"></label>
 <details class="wpWide"><summary>More parameters</summary>
 <div class="wpFields">
 <label>Registration<select name="registration_status"><option value="">Any status</option><option value="open">Open at last check</option><option value="closed">Closed at last check</option><option value="unknown">Unknown</option></select></label>
 <label>Checked since<input type="date" name="updated_since"></label>
 <label>Min latitude<input type="number" name="min_lat" min="-90" max="90" step="any" placeholder="−90"></label>
 <label>Max latitude<input type="number" name="max_lat" min="-90" max="90" step="any" placeholder="90"></label>
 <label>Min longitude<input type="number" name="min_lng" min="-180" max="180" step="any" placeholder="−180"></label>
 <label>Max longitude<input type="number" name="max_lng" min="-180" max="180" step="any" placeholder="180"></label>
 </div></details></div>
 <div class="wpActions"><button class="solid" type="submit">Run query${icon('arrow',16)}</button>${btn('partnerReset','Reset','outline')}</div>
 </form>`;
}
// Show authentication, scope and error handling alongside a fully offline API explorer.
function partnerDocs(){
 const routes=[
  ['/events','Search races','Filter by country, sport, date, registration or geographic bounds. Use the last check time to request recent updates.'],
  ['/events/{id}','Get one race','Use a race ID from a search to retrieve the event, its source and the last verification time.'],
  ['/events/export?format=json|csv','Export races','Download up to 5,000 authorized events in a single JSON or CSV file.']
 ];
 let reference='';
 for(const [path,title,copy] of routes)reference+='<article><div><span>GET</span><code>/api/partner/v1'+path+'</code></div><h3>'+title+'</h3><p>'+copy+'</p></article>';
 return `<section class="wpPartners wpDocs">
 <div class="wpTag">Read-only beta</div>
 <div class="wpHead"><h1>Partner API</h1><div class="wpActions">${partnerDownload('OpenAPI 3.1 JSON','partnerSpec')}${btn('partnerPilot','Request access'+icon('arrow',16),'solid')}</div></div>
 <div class="wpPlay">${partnerFilters()}<div id="wpOutput" class="wpOutput"></div></div>
 <section class="wpBlock wpSplit"><div><h2>API reference</h2><p>Each endpoint returns only the published race fields permitted by your key.</p>${btn('page:data','Data partnerships'+icon('arrow',16),'outline')}</div><div class="wpSteps wpRoutes">${reference}</div></section>
 <section class="wpBlock wpSplit"><div><h2>Authentication</h2><p>Approved partners receive a key that is displayed once. Keep sandbox and production keys separate and use them only from a server.</p><code class="wpToken">Authorization: Bearer &lt;PARTNER_KEY&gt;</code></div>
 <div class="wpSteps"><article><h3>Permissions</h3><p><code>events.read</code> <span>allows search and lookup.</span><br><code>dataset.export</code> <span>allows file downloads.</span></p></article>
 <article><h3>Usage and auditing</h3><p>Use the request ID to trace a call. Check quota headers before scheduling another sync. Administrators can review the request log.</p></article>
 <article><h3>Data boundaries</h3><p>Runner accounts, private notes, unpublished events and internal credentials stay outside the feed.</p></article>
 </div></section></section>`;
}
// Check inclusive ranges while preserving unknown registration and unavailable coordinates.
function partnerIncludes(r,params){
 if(params.q&&!r.index.includes(stripped(params.q)))return false;
 if(params.country&&params.country!==r.country)return false;
 if(params.event_type&&params.event_type!==r.sport.toLowerCase())return false;
 if(params.registration_status&&r.status!==params.registration_status)return false;
 if(params.start_date&&(r.endDate||r.date)<params.start_date)return false;
 if(params.end_date&&r.date>params.end_date)return false;
 if(params.updated_since&&!(Date.parse(r.checkedAt)>=Date.parse(params.updated_since)))return false;
 for(const [key,v] of [['lat',r.lat],['lng',r.lon]]){
  const min=params['min_'+key],max=params['max_'+key];
  if((min||max)&&(!Number.isFinite(v)||(min&&v<+min)||(max&&v>+max)))return false;
 }
 return true;
}
// Run the query locally and reset pagination on every change to the submitted criteria.
function partnerSearch(){
 const form=$('#wpQuery'),params={};
 for(const [key,value] of new FormData(form))if(value.trim())params[key]=value.trim();
 for(const [a,b] of [['start_date','end_date'],['min_lat','max_lat'],['min_lng','max_lng']]){
  if(params[a]&&params[b]&&(a==='start_date'?params[a]>params[b]:+params[a]>+params[b])){
   [params[a],params[b]]=[params[b],params[a]];
   form.elements[a].value=params[a];form.elements[b].value=params[b];
  }
 }
 if(params.updated_since)params.updated_since+='T00:00:00Z';
 partnerQuery=params;partnerIndex=0;partnerIndividual=false;
 partnerRows=catalog.filter(/* Apply only the submitted filters. */ r=>partnerIncludes(r,params))
  .sort(/* Display future races first, then historical editions from newest to oldest. */ (a,b)=>a.i<UPCOMING?(b.i<UPCOMING?a.date.localeCompare(b.date):-1):(b.i<UPCOMING?1:b.date.localeCompare(a.date)));
 renderPartnerResult();
}
// Show a single race per page with a toggle between search and event response shapes.
function renderPartnerResult(){
 const r=partnerRows[partnerIndex],count=partnerRows.length;
 const queryString=new URLSearchParams({...partnerQuery,page:partnerIndex+1,per_page:1}).toString();
 const detail=partnerIndividual&&r;
 const path='/api/partner/v1/events'+(detail?'/'+encodeURIComponent(r.id):'?'+queryString);
 const result=detail?{data:partnerRecord(r)}:{data:r?[partnerRecord(r)]:[],meta:{page:partnerIndex+1,total:count,last_page:count}};
 const position=count?(partnerIndex+1)+' / '+count:'0 / 0';
 const nav=btn('partnerStep:-1',icon('chevron-left',16),'','Previous result',partnerIndex?'':'disabled')+'<span aria-live="polite">'+position+'</span>'+btn('partnerStep:1',icon('chevron-right',16),'','Next result',partnerIndex+1<count?'':'disabled');
 const actions=r?btn('partnerToggle',detail?'Search response':'Event detail')+btn('detail:'+r.i,'View race'+icon('arrow',14)):'<span>No matches found</span>';
 $('#wpOutput').innerHTML='<div class="wpResultHead"><span>Sample response</span><div>'+nav+'</div></div>'+
 '<code class="wpPath" data-no-translate>GET '+esc(path)+'</code><pre tabindex="0" data-no-translate>'+esc(JSON.stringify(result,null,2))+'</pre>'+
 '<div class="wpDownloads"><div>'+actions+'</div><div>'+(r?partnerDownload('JSON','partnerExport:json')+partnerDownload('CSV','partnerExport:csv'):'')+'</div></div>';
}
// Prepare an editable local application document without sending personal information anywhere.
function partnerPilot(){
 let options='';
 for(const [,label] of partnerProducts)options+='<option value="'+esc(label)+'">'+label+'</option>';
 showDialog('wpPilot','<h2>Request pilot access</h2><p>Prepare a brief for manual review. This preview downloads your draft without submitting it.</p>'+
 '<form id="wpBrief"><div class="wpFields"><label class="wpWide">Organization<input name="company" required maxlength="120" autocomplete="organization"></label>'+
 '<label class="wpWide">Product<select name="product">'+options+'</select></label><label class="wpWide">Markets and disciplines<input name="markets" required maxlength="180" placeholder="Japan, road marathons"></label>'+
 '<label class="wpWide">How will you use the data?<textarea rows="4" name="goal" placeholder="Describe the feature and how often you need updates." required maxlength="1800"></textarea></label></div>'+
 '<div class="wpActions"><button class="solid" type="submit">Download brief</button>'+btn('close','Cancel','outline')+'</div><p role="status"></p></form>','Request pilot access');
 const form=$('#wpBrief');
 form.onsubmit=/* Save a readable text brief and leave it open for further edits. */ e=>{
  e.preventDefault();
  const values=new FormData(form);
  const lines=['WorldEndurance · Data partnership request',''];
  for(const entry of form.querySelectorAll('label')){
   const value=String(values.get(entry.querySelector('[name]').name)||'').trim();
   if(!value){form.querySelector('[role=status]').textContent='Complete all fields before downloading.';return}
   lines.push(entry.firstChild.textContent,value,'');
  }
  partnerFile('pilot-request.txt',lines.join('\n'),'text/plain');
  form.querySelector('[role=status]').textContent='Download requested. Nothing was submitted.';
 };
}
// Route both destinations and initialize the example without contacting any server.
function partnersView(){
 root.innerHTML=(view==='api'?partnerDocs():partnerOverview())+foot();
 if(view!=='api')return;
 $('#wpQuery').onsubmit=/* Reveal the result when the mobile layout places it below the form. */ e=>{
  e.preventDefault();partnerSearch();
  if(matchMedia('(max-width:930px)').matches)$('#wpOutput').scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
 };
 partnerSearch();
}
// Handle all partner-only buttons through the existing shared app event dispatcher.
function partnersAction(key,value,control){
 switch(key){
  case 'partnerPilot':partnerPilot();break;
  case 'partnerSpec':partnerFile('openapi.json',JSON.stringify(partnerContract(),null,2),'application/json');break;
  case 'partnerExport':partnerExport(value);break;
  case 'partnerReset':$('#wpQuery').reset();partnerSearch();break;
  case 'partnerStep':partnerIndex=Math.max(0,Math.min(partnerRows.length-1,partnerIndex+Number(value)));renderPartnerResult();break;
  case 'partnerToggle':partnerIndividual=!partnerIndividual;renderPartnerResult();break;
 }
 if(control&&!control.isConnected){
  const same=$('#wpOutput [data-act="'+control.dataset.act+'"]:not(:disabled)');
  (same||$('#wpOutput pre'))?.focus({preventScroll:true});
 }
}
// Keep partner-only labels with their source UI. Do not translate example requests or response data.
const partnersLabels={
 'Race data for your product.':'为你的产品提供赛事数据。',
 'Build a training plan, a race calendar or a travel guide with dates, locations and entry details from the same source.':'通过统一的日期、地点和报名信息，制作训练计划、赛事日历或旅行指南。',
 'Request pilot access':'申请试用','Explore the API':'探索 API','Inside this preview':'预览数据概况','Race editions':'赛事记录','Sources':'数据来源',
 'How partners use the data':'合作伙伴如何使用数据','Race search':'赛事搜索','Scheduled datasets':'定期数据集','Market research':'市场研究','AI assistants':'AI 助手',
 'Help a runner find their next start by place, discipline or date. Show the source beside each result.':'按地点、项目或日期寻找下一场比赛，并在每条结果旁显示来源。',
 'Keep a regional calendar current with regular deliveries for the races and dates you cover.':'根据所需的赛事和日期定期接收数据，更新地区赛事日历。',
 'Compare the number of events by month and destination when planning coverage or sponsorships.':'按月份和目的地比较赛事数量，为报道或赞助制定计划。',
 'Give training and travel assistants a race date to work with and a source the runner can check.':'为训练和旅行助手提供比赛日期与可供跑者核实的数据来源。',
 'Start with a pilot.':'从试用开始。','Prepare a request':'准备申请',
 'Each request goes through a manual review. Tell us which races you need, how often the data should change and who will use it.':'所有申请均由人工审核。请说明所需赛事、数据更新频率和使用对象。',
 'Agree on coverage':'确定覆盖范围','Test the integration':'测试集成效果','Review the results':'评估结果',
 'Review a sample export and decide which countries, disciplines and event fields your team needs.':'查看导出样本，确定团队所需的国家、项目和赛事字段。',
 'Use a scoped key with a versioned, read-only schema. Check your request limits and the last verification date on each race.':'使用限定权限的密钥和带版本号的只读数据结构，查看请求限额及每场比赛的最后核验日期。',
 'Share gaps with the integration team and agree on update frequency, support and service levels.':'与集成团队反馈信息缺口，商定更新频率、支持和服务级别。',
 'Read-only beta':'只读测试版','Request access':'申请访问','Try a query':'试用查询',
 'Run a local search on the sample catalog. No key is required.':'在本地搜索示例目录，无需密钥。','Keyword':'关键词','All disciplines':'所有项目','More parameters':'更多参数',
 'Any status':'所有状态','Open at last check':'上次核验时可报名','Closed at last check':'上次核验时报名已关闭','Checked since':'核验起始日期','Min latitude':'最低纬度','Max latitude':'最高纬度','Min longitude':'最低经度','Max longitude':'最高经度',
 'Run query':'执行查询','API reference':'API 参考文档','Each endpoint returns only the published race fields permitted by your key.':'各接口只返回你的密钥获准访问的已发布赛事字段。',
 'Search races':'搜索赛事','Get one race':'获取单场赛事','Export races':'导出赛事',
 'Filter by country, sport, date, registration or geographic bounds. Use the last check time to request recent updates.':'可按国家、项目、日期、报名状态或地理范围筛选。按上次核验时间获取近期更新。',
 'Use a race ID from a search to retrieve the event, its source and the last verification time.':'使用搜索结果中的赛事 ID 获取赛事、数据来源和上次核验时间。',
 'Download up to 5,000 authorized events in a single JSON or CSV file.':'一次可下载最多 5,000 条获授权的赛事记录，格式为 JSON 或 CSV。',
 'Authentication':'身份验证','Approved partners receive a key that is displayed once. Keep sandbox and production keys separate and use them only from a server.':'审核通过后，密钥只显示一次。请区分沙盒和生产环境的密钥，并仅在服务器端使用。',
 'Permissions':'权限','allows search and lookup.':'允许搜索和查询。','allows file downloads.':'允许下载文件。','Usage and auditing':'用量和审计',
 'Use the request ID to trace a call. Check quota headers before scheduling another sync. Administrators can review the request log.':'可通过请求 ID 追踪调用。安排下一次同步前请检查响应头中的配额。管理员可查看请求日志。',
 'Data boundaries':'数据范围','Runner accounts, private notes, unpublished events and internal credentials stay outside the feed.':'不含跑者账户、私人笔记、未发布赛事或内部凭据。',
 'Previous result':'上一条','Next result':'下一条','Search response':'搜索结果','Event detail':'赛事详情','Sample response':'响应示例','No matches found':'未找到匹配结果',
 'Prepare a brief for manual review. This preview downloads your draft without submitting it.':'准备一份人工审核用的申请。本预览只下载草稿，不会提交。',
 'Organization':'机构名称','Product':'产品','Markets and disciplines':'目标市场与项目','Japan, road marathons':'日本、公路马拉松',
 'How will you use the data?':'你打算如何使用数据？','Describe the feature and how often you need updates.':'请描述功能和所需的更新频率。',
 'Download brief':'下载申请','Complete all fields before downloading.':'下载前请填写所有字段。','Download requested. Nothing was submitted.':'已请求下载，尚未提交任何内容。'
};
