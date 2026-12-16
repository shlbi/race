// Cinema · English and Simplified Chinese interface labels for the offline race guide.
// Keep catalog titles, user input, filter keys, event handlers and article prose intact.
const cinemaLocale=(/* Keep locale settings and translation state private. */ ()=>{
 const key='we-cinema-language';
 let current='en',started=false;
 try{if(localStorage.getItem(key)==='zh')current='zh'}catch{}
 if(/^\/zh(?:\/|$)/.test(location.pathname))current='zh';
 if(/^\/en(?:\/|$)/.test(location.pathname))current='en';
 const words=new Map(Object.entries({
  ...platformLabels,...partnersLabels,...accountLabels,...organizerLabels,
  'Course type':'赛道类型','Any course':'全部赛道','Max climb (m)':'最大爬升（米）','Claim this race':'认领这场赛事',
  'A climb limit excludes races without a published elevation gain. Check the organizer’s listing for certification, altitude and difficulty.':'设置爬升上限后，将隐藏未发布爬升数据的赛事。请在主办方页面确认认证、海拔和难度。',
  'Globe':'全球','Countries':'国家','Regions':'地区','Cities':'城市','Streets':'街道','Expand map':'展开地图','Exit full map':'退出全屏地图','Map credits':'地图来源','Map detail':'地图缩放','Search races or cities':'搜索赛事或城市',
  'WorldEndurance home':'WorldEndurance 首页','Home':'首页','Menu':'菜单','Open menu':'打开菜单','Close menu':'关闭菜单',
  'Main navigation':'主导航','Navigation':'导航','Races':'赛事','Planning':'参赛计划','Journal':'跑者专栏','Platform':'平台',
  'Race':'赛事','Create account':'创建账户','Log in':'登录','Log out':'退出登录','Saved':'已收藏','Find a race':'查找赛事','Explore':'探索',
  'Find your next race.':'找到你的下一场比赛。','Where to next?':'下一站，去哪儿？','Browse cities':'浏览城市',
  'Calendar':'日历','Discover':'发现','All races':'所有赛事','Global race map':'全球赛事地图','Race Match Studio':'赛事智能匹配',
  'Compare races':'对比赛事','Past reviews':'往届评价','Blog':'博客','Resources':'资源','About us':'关于我们',
  'Language':'语言','Change language':'切换语言','Switch language':'切换语言','Currency':'货币','Change currency':'切换货币',
  'Close':'关闭','Back':'返回','Next':'下一步','Previous':'上一步','Done':'完成','Continue':'继续','Cancel':'取消','Submit':'提交',
  'Search':'搜索','Clear search':'清空搜索','Search races':'搜索赛事','Search cities':'搜索城市','Choose a city':'选择城市',
  'Race, city or country':'赛事、城市或国家','Search race, city or country':'搜索赛事、城市或国家',
  'Search by race, city or country':'按赛事、城市或国家搜索','Search race or city':'搜索赛事或城市',
  'Select location':'选择地点','Race search':'搜索赛事','Suggested races':'推荐赛事','Browse results':'查看所有结果',
  'No cities found.':'未找到城市。','Try a city or a shorter race name.':'试试城市名或简短的赛事名称。',
  'Save':'收藏','Saved races':'收藏的赛事','Save race':'收藏赛事','Remove from saved':'取消收藏',
  'Saved on this device':'已收藏到这台设备','Removed from saved':'已取消收藏','Race saved':'已收藏赛事',
  'Your shortlist starts here':'收藏心仪的赛事','Tap the bookmark on a race to save it here.':'点击赛事上的书签，即可在这里查看。',
  'Export calendar':'导出日历','Add to calendar':'添加到日历','About the data':'数据说明','Learn more':'了解更多',
  'Pause video':'暂停视频','Play video':'播放视频','Pause':'暂停','Play':'播放','Scroll to explore':'向下滚动探索',
  'Mountain running':'山地跑','City marathons':'城市马拉松','View race':'查看赛事','Races worth the trip':'值得远行的赛事',
  'Play gallery':'播放图库','Pause gallery':'暂停图库','Races around the world':'世界各地的赛事','Previous races':'上一组赛事','Next races':'下一组赛事',
  'Find a race that fits your season.':'找到适合你赛季安排的比赛。','Find my race':'匹配赛事',
  'Pick a distance, a date and a place. See what fits and where you might have to compromise.':'选好距离、日期和地点，看看哪些比赛符合心意，哪些条件需要取舍。',
  'Two starting lines. One weekend.':'同一个周末，两条起跑线。',
  'Look at distance, entry fees and registration side by side for up to three races.':'并排对比距离、报名费和报名状态，一次最多查看三场赛事。',
  'How did it feel on race day?':'还记得比赛那天的感受吗？','Browse past races':'查看往届赛事',
  'Look back at past editions and keep a note about the course, crowds and finish.':'回顾历届比赛，记下赛道、沿途的观众和冲线时的感受。',
  'Put your race on the map.':'让更多人发现你的赛事。',
  'Help runners find your event and get the details right before they register.':'让跑者找到你的比赛，在报名前了解准确的赛事信息。',
  'View all races':'查看全部赛事','View all':'查看全部','See all':'查看全部','Read more':'阅读全文','Back to top':'回到顶部',
  'Race map':'赛事地图','World race directory':'全球赛事目录','Race atlas':'赛事地图','Drag to rotate':'拖动旋转',
  'Select a city':'选择城市','Zoom in':'放大','Zoom out':'缩小','Reset globe':'重置地球仪',
  'Race globe. Drag or use arrow keys to rotate. Plus and minus zoom. Tab to select a city.':'赛事地球仪。拖动或按方向键旋转，按加减键缩放，按 Tab 选择城市。',
  'Show all':'显示全部','Show more':'显示更多','Load more':'加载更多','Show more races':'显示更多赛事','No matching races':'未找到匹配的赛事',
  'Change your search or filter.':'请更换关键词或筛选条件。','Try a different city, expand your dates or clear the filters.':'试试其他城市、扩大日期范围，或清除筛选条件。',
  'All':'全部','Road':'公路跑','Road running':'公路跑','Trail':'越野跑','Trail running':'越野跑','Ultra':'超马','Ultramarathon':'超级马拉松',
  'Marathon':'马拉松','Half marathon':'半程马拉松','Triathlon':'铁人三项','Cycling':'骑行','Swimming':'游泳','Running':'跑步',
  'Grid':'网格','List':'列表','Timeline':'时间轴','Grid view':'网格视图','List view':'列表视图','Calendar view':'日历视图',
  'Timeline view':'时间轴视图','Race calendar':'赛事日历','Race timeline':'赛事时间轴','Results layout':'结果视图',
  'Soonest first':'日期从近到远','Latest first':'日期从远到近','Name A–Z':'名称 A–Z','Lowest price':'价格从低到高','Sort races':'赛事排序',
  'Discipline':'项目','Disciplines':'赛事项目','Sport':'运动项目','All sports':'全部项目','Country':'国家或地区','All countries':'所有国家和地区',
  'City':'城市','All cities':'全部城市','Distance':'距离','Any distance':'不限距离','Any':'不限','Month':'月份','Any month':'不限月份',
  'Filters':'筛选','Filter races':'筛选赛事','Advanced filters':'高级筛选','Clear':'清除','Clear day':'清除日期',
  'Clear all':'全部清除','Clear filters':'清除筛选','Apply filters':'应用筛选','Reset':'重置','Choose dates':'选择日期',
  'Race dates':'比赛日期','Dates':'日期','Any dates':'不限日期','This year':'今年','Next year':'明年','Today':'今天','Go to today':'回到今天',
  'This month':'本月','Next month':'下月','Previous month':'上月','Next 30 days':'未来 30 天','Next 90 days':'未来 90 天',
  'From':'从','To':'至','No races this month':'本月没有赛事','Price and source':'价格与来源','Min price':'最低价','Max price':'最高价',
  'Listing source':'赛事来源','All sources':'所有来源','Registration open at last check':'仅显示上次核实时可报名的赛事',
  'Open at last check':'上次核实时可报名','Closed at last check':'上次核实时已截止','Sold out at last check':'上次核实时已满额',
  'Check with organizer':'请向主办方确认','Unknown':'未知','Registration page':'报名页面','Event website':'赛事官网','Official website':'官方网站',
  'Date':'日期','Location':'地点','Registration':'报名状态','Organizer':'主办方','Source & verification':'来源与核实情况',
  'Price':'价格','Entry fee':'报名费','Source':'来源','Not listed':'未公布',
  'Main':'主菜单','By discipline':'按项目查找','Explore all races':'浏览全部赛事','Plan your season':'规划赛季','Popular destinations':'热门目的地',
  'Find a match':'寻找合适的赛事','Race journal':'赛事专栏','All articles':'全部文章','Featured story':'精选文章','From the archive':'往届回顾',
  'Reading list':'阅读清单','Race day':'比赛日','Destinations':'目的地','Running guides':'跑步指南','Read the journal':'阅读赛事专栏',
  'One start line, three countries':'一条起跑线，跑过三个国家',
  'How to pick a marathon when the whole world is on your list':'全世界都想跑，该选哪场马拉松？',
  'Twenty-two hours between 5Ks in Charlotte':'在夏洛特，相隔 22 小时的两场 5 公里赛',
  'What 73 kilometers in Chianti feel like on paper':'从路线图看基安蒂的 73 公里',
  'A spectator’s July from Edinburgh to London':'从爱丁堡到伦敦，七月观赛记',
  'January on the trails around Charlotte':'一月，在夏洛特周边跑山','Three cities seen from the water':'从水上看三座城市',
  'Fifty miles or 50K? Read the fine print in North Carolina':'50 英里还是 50 公里？北卡罗来纳州赛事报名须知',
  'Filter articles':'筛选文章','Read next':'下一篇','In this story':'文中提到的赛事','Organizers & partners':'主办方与合作伙伴',
  'For organizers':'主办方服务','Organizer Center':'主办方中心','Claim a race':'认领赛事','Data partnerships':'数据合作',
  'Partner API':'合作伙伴 API','Mission':'我们的使命','About':'关于我们','Opportunities':'合作机会',
  'Data sources':'数据来源','For race organizers':'赛事主办方服务','Popular regions':'热门地区','Plan a race':'参赛规划',
  'A single calendar for the world’s':'一本日历，尽览全球','endurance races.':'耐力赛事。','Elevation gain':'累计爬升','Race data':'赛事数据','Race editions':'赛事记录','Countries':'国家','Past editions':'往届赛事','Live race directory':'实时赛事目录','Course details':'赛道详情',
  'Copyright / DMCA':'版权 / DMCA','Display preferences':'显示偏好','Privacy':'隐私',
  'Add to comparison':'加入对比','Remove from comparison':'从对比中移除','Current comparison':'当前对比','Hide comparison shortcut':'隐藏对比快捷方式',
  'Replace a race':'替换赛事','View comparison':'查看对比','Change race':'更换赛事','Add a race':'添加赛事',
  'Find a race to compare':'查找要对比的赛事','Race, city or ID':'赛事、城市或编号','Select race':'选择赛事',
  'Try a different name or city.':'请尝试其他名称或城市。','Copy comparison':'复制对比结果','Comparison text':'对比内容','Comparison copied':'已复制对比结果',
  'Format':'参赛方式','In person':'线下','Elevation gain':'累计爬升','Checked':'核实日期','Spring marathons':'春季马拉松','Mountain ultras':'山地超马',
  'Autumn majors':'秋季大满贯赛事','Choose up to three events to see how they line up.':'最多选择三场赛事，逐项对比。',
  'Add a third race':'添加第三场赛事','Race comparison':'赛事对比','Event details':'赛事详情','Start with a pair':'从两场赛事开始',
  'Add one more race to see the comparison.':'再添加一场赛事即可查看对比。',
  'Entry details can change. Check the organizer’s page before booking travel.':'报名信息可能有变。预订行程前，请查看主办方网站。',
  'Over budget':'超出预算','Fee unlisted':'费用未公布','Unmet or unknown':'不符合或未知','Match':'匹配度','Choose a preference':'选择偏好',
  'On the trails':'去越野','A race in Japan':'去日本参赛','Start with an idea':'试试这些灵感','Your matches':'匹配的赛事','More matches':'更多匹配赛事',
  'No matches found':'没有匹配的赛事','Try another preference. Races without a listed fee cannot match a budget.':'请调整偏好。未公布费用的赛事无法匹配预算。',
  'Reset preferences':'重置偏好','Tell us what matters to you. See which races fit and why.':'根据你的偏好，查看适合的赛事和推荐理由。',
  'Preferences':'偏好设置','Any sport':'不限项目','Anywhere':'不限地点','Target month':'参赛月份','Maximum entry fee':'报名费上限',
  'No limit':'不限','Prefer open registration':'优先推荐可报名的赛事','How the score works':'如何计算匹配度',
  'Discipline earns 4 points, distance earns 3, and each other preference earns 2. A score of 100% means every selected preference matches.':'项目匹配得 4 分，距离匹配得 3 分，其他偏好每项得 2 分。匹配度为 100% 表示符合所有已选偏好。',
  'Unlisted details earn no points. Fees may use estimated exchange rates. Registration reflects the last source check.':'未公布的信息不计分。费用可能按估算汇率换算。报名状态以上次核实为准。',
  'Edit review':'编辑评价','Review race':'评价赛事','No reviews yet':'暂无评价','Open a finished race to add your first rating.':'选择一场已结束的赛事，留下你的第一条评价。',
  'Try another race or location.':'请尝试其他赛事或地点。','See all past races':'查看所有往届赛事','Past races & reviews':'往届赛事与评价',
  'Keep a private record of the races you finished. Reviews stay in this browser.':'记录你完赛的经历。评价仅保存在此浏览器中。',
  'Upcoming races':'即将举行的赛事','Search archive':'搜索往届赛事','All distances':'全部距离','Sort by':'排序方式','Most recent':'最新优先',
  'Oldest first':'最早优先','My highest rated':'我的评分从高到低','My reviews':'我的评价','Event source':'赛事来源','Your rating':'你的评分',
  'Race notes':'参赛笔记','What would you tell someone running it next year?':'你有什么建议想给明年参赛的跑者？',
  'Private to this browser. Nothing is posted publicly.':'仅保存在此浏览器中，不会公开发布。','Remove review':'删除评价','Save review':'保存评价',
  'Review saved in this browser':'评价已保存在此浏览器中','Review saved for this session':'评价仅保存在本次会话中',
  'Confirm removal':'确认删除','Review removed':'评价已删除','Removed for this session':'已在本次会话中移除',
  'Past edition':'往届赛事','Edition':'届次','My review':'我的评价','Back to article':'返回文章','check with organizer':'请向主办方确认',
  'Last checked':'上次核实','Source ID':'来源编号','Find your next race':'找到你的下一场比赛','Past races':'往届赛事',
  'Confirm dates and entry availability with the organizer. Images illustrate the sport. Pins show approximate locations.':'请向主办方确认赛事日期和报名情况。图片仅展示运动项目，地图标记为大致位置。',
  'Find my event':'查找我的赛事','Organizer plans':'主办方方案','Organizer guide':'主办方指南','Data services':'数据服务',
  'This preview uses a December 9, 2026 snapshot with 308 upcoming events in 66 countries and 130 past editions. Open a race to see its original listing and last check.':'本预览使用 2026 年 12 月 9 日的数据快照，包含 66 个国家和地区的 308 场待举办赛事及 130 场往届赛事。打开赛事即可查看原始页面和上次核实时间。',
  'Entry status stays unknown when the source gives only the date. Photos are illustrative. Map pins show approximate locations, including city centers from GeoNames. The journal contains original previews.':'来源仅提供日期时，报名状态显示为未知。照片仅供示意。地图标注大致位置，部分城市中心坐标来自 GeoNames。赛事专栏收录原创赛事前瞻。',
  'Live race directory':'实时赛事目录','Past events':'往届赛事','Our mission':'我们的使命','About WorldEndurance':'关于 WorldEndurance',
  'Saved races, comparisons, language settings and personal reviews are stored in this browser when storage is available. Clearing site data removes them.':'浏览器允许本地存储时，赛事收藏、对比、语言设置和个人评价将保存在此浏览器中。清除网站数据会移除这些内容。',
  'Converted fees use approximate rates from December 9, 2026. Check the original listing before paying.':'费用按 2026 年 12 月 9 日的估算汇率换算。付款前请查看原始赛事页面。','Apply':'应用',
  'Charlotte':'夏洛特','Tokyo':'东京','Boston':'波士顿','London':'伦敦','Berlin':'柏林','Chicago':'芝加哥','Cape Town':'开普敦',
  'New York':'纽约','New York City':'纽约市','Chamonix-Mont-Blanc':'霞慕尼勃朗峰','Wilmington':'威尔明顿','Paris':'巴黎','Sydney':'悉尼',
  'Shanghai':'上海','Xiamen':'厦门','Yangzhou':'扬州','Nanning':'南宁','Guangzhou':'广州','Osaka':'大阪','Hong Kong':'香港',
  'Toronto':'多伦多','Montreal':'蒙特利尔','Vancouver':'温哥华','Hanoi':'河内','Singapore':'新加坡','Tokyo, Japan':'日本东京',
  'Beijing':'北京','Shenzhen':'深圳','Seoul':'首尔','Taipei':'台北','Rome':'罗马','Barcelona':'巴塞罗那','Miami':'迈阿密',
  'Los Angeles':'洛杉矶','San Francisco':'旧金山','Portland':'波特兰','Ottawa':'渥太华','Durban':'德班','Dublin':'都柏林',
  'Amsterdam':'阿姆斯特丹','Zurich':'苏黎世','Madrid':'马德里','Vienna':'维也纳','Copenhagen':'哥本哈根','Prague':'布拉格',
  'Waxhaw':'瓦克斯霍','Courmayeur':'库马约尔','Hamburg':'汉堡','Edinburgh':'爱丁堡','Leeds':'利兹','George':'乔治',
  'Radda in Chianti':'基安蒂地区拉达','Yokohama':'横滨','Hitachinaka City':'常陆那珂市','Beppu City':'别府市',
  'Ehime':'爱媛','Nagoya':'名古屋','Shizuoka City':'静冈市','Kasumigaura':'霞浦','Nagano City':'长野市','Sapporo':'札幌',
  'Okayama':'冈山','Kobe':'神户','Kanazawa':'金泽','Tsukuba City':'筑波市','Hofu':'防府','Nara':'奈良','Yamanashi Prefecture':'山梨县'
 }));
 const protectedNames=new Set(),monthsZh=new Map(),daysZh=new Map();
 const originals=new WeakMap();
 const attributes=['title','placeholder','aria-label','aria-description','alt','label'];
 const ignored='script, style, noscript, code, pre, svg, [contenteditable], [translate="no"], [data-no-translate], .detailBody>p, .rtQuote, .jrText>p, #earth button';
 // Build exact calendar names from the same English locale as the directory.
 function dates(){
  for(let i=0;i<12;i++){
   const d=new Date(2026,i,1);
   for(const width of ['short','long'])monthsZh.set(d.toLocaleDateString('en-US',{month:width}),i+1+'月');
  }
  for(let i=0;i<7;i++){
   const d=new Date(2026,1,i+1),weekday='日一二三四五六'[i];
   for(const width of ['short','long']){
    const name=d.toLocaleDateString('en-US',{weekday:width});
    daysZh.set(name,'周'+weekday);
    words.set(name.slice(0,2),weekday);
   }
  }
 }
 // Match Chinese search terms as aliases without changing the original race identity or metadata.
 function prepareCatalog(){
  const names=new Intl.DisplayNames(['zh-Hans'],{type:'region'});
  for(const race of catalog){
   protectedNames.add(race.title);
   protectedNames.add(race.short);
   const region=country(race);
   words.set(region,names.of(race.country));
   const cityName=words.get(race.city)||race.city;
   const regionName=race.region||words.get(region);
   words.set(place(race),cityName===regionName?cityName:cityName+'，'+regionName);
   const aliases=[cityName,words.get(nearest(race)),words.get(region),words.get(race.sport)];
   for(const distance of (race.distances||'').split(','))aliases.push(words.get(distance.trim()));
   race.index+=' '+aliases.join(' ');
  }
 }
 // Convert only the date formats emitted by the race calendar, including multi-day editions.
 function localDate(text){
  if(daysZh.has(text))return daysZh.get(text);
  if(monthsZh.has(text))return monthsZh.get(text);
  const range=text.split(' – ');
  if(range.length===2&&localDate(range[0])!==range[0]){
   const end=range[1].match(/^(?:(\w+) )?(\d+), (\d{4})$/);
   if(end&&(!end[1]||monthsZh.has(end[1]))&&!range[0].match(/\d{4}$/))return end[3]+'年'+localDate(range[0])+'至'+(end[1]?monthsZh.get(end[1]):'')+end[2]+'日';
   return localDate(range[0])+'至'+localDate(range[1]);
  }
  const found=text.match(/^(?:(\w+), )?(\w+) (\d{1,4})(?:, (\d{2}|\d{4}))?$/);
  if(!found||!monthsZh.has(found[2])||(found[1]&&!daysZh.has(found[1])))return text;
  const [,weekday,month,day,year]=found;
  if(day.length===4)return day+'年'+monthsZh.get(month);
  return (year?(year.length===2?'20':'')+year+'年':'')+monthsZh.get(month)+day+'日'+(weekday?'（'+daysZh.get(weekday)+'）':'');
 }
 // Translate complete labels and the finite set of dynamic labels emitted by the interface.
 function phrase(text){
  if(protectedNames.has(text))return text;
  if(words.has(text))return words.get(text);
  if(/^\d+ countr(?:ies|y)$/.test(text))return text.split(' ')[0]+' 个国家和地区';
  if(text.includes(' · '))return text.split(' · ').map(phrase).join(' · ');
  if(text.includes(', ')&&/^(?:\d+(?:\.\d+)?[Kk]?|Half marathon|Marathon)(?:, (?:\d+(?:\.\d+)?[Kk]?|Half marathon|Marathon))+$/.test(text))return text.split(', ').map(phrase).join('、');
  if(text.includes(' & ')&&text.split(' & ').every(isKnown))return text.split(' & ').map(phrase).join(' 和 ');
  let m;
  if((m=text.match(/^Races in (.+)$/)))return phrase(m[1])+'的赛事';
  if((m=text.match(/^([A-Za-z]+ \d+, \d{4}), (\d+):(\d\d)\s*(AM|PM) UTC$/)))return localDate(m[1])+' '+String(+m[2]%12+(m[4]==='PM'?12:0)).padStart(2,'0')+':'+m[3]+' UTC';
  if((m=text.match(/^([\d,]+) races?(?: in (.+))?$/)))return (m[2]?phrase(m[2])+' · ':'')+m[1]+' 场赛事';
  if((m=text.match(/^([\d,]+) countr(?:y|ies)$/)))return m[1]+' 个国家和地区';
  if((m=text.match(/^([\d,]+) results?$/)))return m[1]+' 条结果';
  if((m=text.match(/^(\d+) of (\d+)$/)))return m[1]+' / '+m[2];
  if((m=text.match(/^(\d+) saved on this device$/)))return '本设备已收藏 '+m[1]+' 场赛事';
  if((m=text.match(/^(Filters|Min price|Max price|Maximum entry fee|Compare races) (\(.+\))$/)))return words.get(m[1])+' '+m[2];
  if((m=text.match(/^Choose a race to swap for (.+)\.$/)))return '选择要替换为 '+m[1]+' 的赛事。';
  if((m=text.match(/^(\d+) available races$/)))return m[1]+' 场可选赛事';
  if((m=text.match(/^Add race (\d+)$/)))return '添加第 '+m[1]+' 场赛事';
  if((m=text.match(/^(Show )?(\d+) match(?:es)?$/)))return (m[1]?'查看 ':'')+m[2]+' 场匹配赛事';
  if((m=text.match(/^(\d+) past races?$/)))return m[1]+' 场往届赛事';
  if((m=text.match(/^(\d+) out of 5$/)))return m[1]+' 分（满分 5 分）';
  if((m=text.match(/^(\d+) races? list a fee\. Setting a price excludes unlisted fees\.$/)))return m[1]+' 场赛事公布了费用。设置价格后将隐藏未公布费用的赛事。';
  if((m=text.match(/^(.+), (\d+ races?)$/)))return localDate(m[1])+'，'+phrase(m[2]);
  if((m=text.match(/^(Go to|From|Until|Remove) (.+)$/)))return ({'Go to':'前往',From:'始于',Until:'截至',Remove:'移除'})[m[1]]+' '+phrase(m[2]);
  if((m=text.match(/^Listing checked (.+)\. Confirm entry availability with the organizer\.$/)))return '上次核实于'+localDate(m[1])+'。请向主办方确认报名状态。';
  return localDate(text);
 }
 // Keep paired labels, such as two city choices, separate from free-form English.
 function isKnown(word){return words.has(word)}
 // Store exactly what was changed. A later render can reuse a node with different source text.
 function replace(node,attr='',fallback=''){
  const raw=attr?node.getAttribute(attr):node.data;
  const before=originals.get(node)?.[attr];
  let next;
  if(current==='en'){
   if(!before||before.output!==raw)return;
   next=before.input;
  }else{
   const source=raw??fallback;
   const clean=source.trim();
   if(!clean||before?.output===raw)return;
   const translated=/^races?$/.test(clean)&&node.parentElement?.matches('.dateCell b span')?'场赛事':phrase(clean);
   if(clean===translated)return;
   next=source.slice(0,source.indexOf(clean))+translated+source.slice(source.indexOf(clean)+clean.length);
   if(!originals.has(node))originals.set(node,{});
   originals.get(node)[attr]={input:raw,output:next};
  }
  if(!attr)node.data=next;
  else if(next===null)node.removeAttribute(attr);
  else node.setAttribute(attr,next);
  if(current==='en')delete originals.get(node)[attr];
 }
 // Keep all sixteen animation targets and remove only the English spaces between them.
 function statement(node){
  if(node.textContent!=='Race through a city you’ve never seen. Or find a starting line ten minutes from home.')return false;
  const parts=['跑过','一座','你','从未','去过','的','城市。','或是','找到','一条','离家','只有','十分钟','路程','的','起跑线。'];
  if(node.children.length!==parts.length)return false;
  let i=0;
  for(const part of node.childNodes){
   const text=part.nodeType===3?part:part.firstChild;
   const output=part.nodeType===3?'':parts[i++];
   originals.set(text,{'':{input:text.data,output}});
   text.data=output;
  }
  return true;
 }
 // Change visible labels only. Native options without explicit values use text as their form value.
 function visit(node){
  if(node.nodeType===3){
   if(node.parentElement?.matches('textarea'))return;
   if(node.parentElement?.matches('option:not([value])'))replace(node.parentElement,'label',node.parentElement.textContent);
   else replace(node);
   return;
  }
  if(node.nodeType!==1||node.matches(ignored))return;
  if(current==='zh'&&node.matches('.statementCopy h2')&&statement(node))return;
  for(const attr of attributes)if(node.hasAttribute(attr))replace(node,attr);
  if(node.matches('option:not([value])')){replace(node,'label',node.textContent);return}
  for(const child of node.childNodes)visit(child);
 }
 // Temporarily disconnect to prevent observing our own edits.
 function observe(){
  if(current!=='zh')return;
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
  const title=document.head?.querySelector('title');
  if(title)observer.observe(title,{childList:true,subtree:true,characterData:true});
 }
 // Translate inserted UI immediately and leave untouched subtrees alone.
 function changed(records){
  observer.disconnect();
  try{
   const nodes=new Set();
   for(const record of records){
    if(record.type==='childList')for(const node of record.addedNodes)nodes.add(node);
    else nodes.add(record.target);
   }
   for(const node of nodes){
    const el=node.nodeType===1?node:node.parentElement;
    if(node.isConnected&&el&&!el.closest(ignored))visit(node);
   }
  }finally{observe()}
 }
 const observer=new MutationObserver(changed);
 // Refresh standalone language labels while preserving any icons inside their buttons.
 function apply(){
  observer.disconnect();
  document.documentElement.lang=current==='zh'?'zh-Hans':'en';
  for(const button of document.querySelectorAll('[data-act="language"]')){
   const text=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);
   while(text.nextNode())if(/^(中文|English|EN|简体中文)$/.test(text.currentNode.data.trim()))text.currentNode.data=current==='zh'?'English':'中文';
  }
  try{
   const title=document.head?.querySelector('title');
   if(title)visit(title);
   visit(document.body);
  }finally{observe()}
 }
 // Initialize once after the first paint has been assembled.
 function start(){
  if(started)return;
  started=true;dates();prepareCatalog();apply();
 }
 // Resolve a localized city alias for searches without touching submitted option values.
 function cityAlias(name){return words.get(name)||name}
 // Persist a preference when storage is available, and still work in a sandboxed preview.
 function toggle(){
  current=current==='en'?'zh':'en';
  try{localStorage.setItem(key,current)}catch{}
  apply();
  return current;
 }
 // Return the current two-letter interface locale.
 function language(){return current}
 return {start,toggle,language,cityAlias};
})();
// Let navigation read the preference even before the first render.
function language(){return cinemaLocale.language()}
// Switch the current view without replacing its nodes, controls or focus.
function toggleLanguage(){return cinemaLocale.toggle()}
// Register dynamic view updates after application initialization.
function startLanguage(){cinemaLocale.start()}
