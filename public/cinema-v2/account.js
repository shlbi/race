// WorldEndurance Cinema · A browser-only runner passport. No credentials or remote sessions.
const accountLabels={
 'My account':'我的账户','Runner account':'跑者账户','Runner passport':'跑者护照','Welcome back':'欢迎回来',
 'Try a sample profile':'体验示例档案','Create a local profile':'创建本地档案','Edit profile':'编辑档案',
 'Open local profile':'打开本地档案','Local profile':'本地档案','Log out':'退出登录','Back to login':'返回登录',
 'Plan races and track your best times with a local profile. Anyone using this browser can open it.':'使用本地档案安排比赛、记录最佳成绩。使用此浏览器的任何人都可以打开档案。',
 'Online sign-in':'在线登录','Email, phone or username':'邮箱、手机号或用户名','WeChat':'微信',
 'Forgot password?':'忘记密码？','Reset password':'重置密码','Email or phone registration':'使用邮箱或手机号注册',
 'Local profiles open without a password. Reset emails and text messages will be available when the account service is connected.':'本地档案无需密码即可打开。账户服务接通后，可通过邮件或短信重置密码。',
 'This feature isn’t ready yet':'此功能尚未开放',
 'Email and phone verification, password login and third-party sign-in need a connected account service. You can use a local profile now.':'邮箱和手机验证、密码登录及第三方登录需接通账户服务。现在可以使用本地档案。',
 'Race alerts':'赛事提醒','Live alerts for registration, date, location or fee changes need a connected account service. You can export your saved dates to your calendar now.':'报名、日期、地点和费用变更提醒需接通账户服务。现在可以把收藏的赛事日期导出到日历。',
 'Create your profile':'创建跑者档案','Choose a nickname for this browser. You can change it at any time.':'为此浏览器选择昵称，之后可随时修改。',
 'Nickname':'昵称','Runner handle':'跑者用户名','Use 2–24 letters, numbers or underscores.':'请使用 2 至 24 个字母、数字或下划线。',
 'Enter a nickname.':'请输入昵称。','Create profile':'创建档案','Save changes':'保存修改',
 'This browser already has a local profile. Open it to edit its details.':'此浏览器已有一个本地档案，打开即可编辑。',
 'The profile and times stay in this browser. Saved races and reviews are shared on this device, even after logout.':'档案和成绩保存在此浏览器中。退出后，使用此设备的其他人仍可查看收藏和评价。',
 'Storage is unavailable. Changes to your profile last only while this page is open.':'本地存储不可用。档案修改仅在本页面打开期间有效。',
 'Personal bests':'个人最佳成绩','Edit times':'编辑成绩','Record times':'记录成绩','Times updated':'成绩已更新',
 'Use minutes and seconds or hours, minutes and seconds. Leave a field blank to clear a time.':'请输入分、秒或时、分、秒。留空即可清除该项成绩。',
 'Enter a time like 24:35 or 1:47:12.':'请输入有效成绩，例如 24:35 或 1:47:12。','My reviews':'我的评价',
 'Half marathon':'半程马拉松','Marathon':'马拉松','Remove local profile':'移除本地档案','Remove this profile?':'要移除此档案吗？',
 'Your name and personal bests will be deleted from this browser. Your saved races and reviews will stay here.':'昵称和个人最佳成绩将从此浏览器中删除。收藏的赛事和评价会保留。',
 'This browser could not remove the saved profile.':'此浏览器无法移除已保存的档案。','Remove profile':'移除档案',
 'Back to profile':'返回档案'
};
const accountKey='we-cinema-passport-v1';
const accountDistances=['5K','10K','Half marathon','Marathon'];
const accountHandle=/^[\p{L}\p{N}_]{2,24}$/u;
let accountProfile=accountRead(),accountPersistent=true,accountStored=!!accountProfile;

// Accept only positive elapsed times and normalize seconds and minutes for display.
function accountTime(input){
 const match=/^(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)$/.exec(input.trim());
 if(!match)return '';
 const hours=Number(match[1]||0),minutes=Number(match[2]),seconds=Number(match[3]);
 if((match[1]&&minutes>=60)||!(hours||minutes||seconds))return '';
 const total=hours*60+minutes;
 return (total>=60?Math.floor(total/60)+':':'')+String(total%60).padStart(2,'0')+':'+match[3];
}

// Read just the profile fields this preview accepts, ignoring damaged or outdated values.
function accountRead(){
 const state=runnerRead(accountKey,null);
 if(typeof state?.nickname!=='string'||!state.nickname.trim()||typeof state.handle!=='string'||!accountHandle.test(state.handle))return null;
 const times=accountDistances.map(/* Keep one valid mark per distance. */ (_,i)=>accountTime(String(state.times?.[i]||'')));
 return {nickname:state.nickname.trim().slice(0,40),handle:state.handle,active:state.active===true,times};
}

// Supply the same label to the desktop header and mobile menu.
function accountLabel(){return accountProfile?.active?'My account':'Log in'}

// Save the open or closed state of this local profile. It grants no privileges.
function accountStore(profile){
 accountProfile=profile;
 accountPersistent=runnerWrite(accountKey,profile);
 if(accountPersistent)accountStored=true;
 updateAccountLabel();
}

// Explain which features are local and which need the future account service.
function accountUnavailable(alerts){
 const title=alerts?'Race alerts':'This feature isn’t ready yet';
 const copy=alerts?'Live alerts for registration, date, location or fee changes need a connected account service. You can export your saved dates to your calendar now.':'Email and phone verification, password login and third-party sign-in need a connected account service. You can use a local profile now.';
 const action=alerts?(saved.size?btn('download:all',icon('calendar-plus')+'Export calendar','solid'):btn('explore','Find a race','solid')):btn('close','Done','solid');
 showDialog('info','<h2>'+title+'</h2><p>'+copy+'</p>'+action,title);
}

// Let visitors reopen their local profile without asking them for credentials.
function accountLogin(){
 const resume=accountProfile?'<span>Open local profile</span><span data-no-translate>@'+esc(accountProfile.handle)+'</span>':'Try a sample profile';
 return `<h1>Welcome back</h1>
 <p>Plan races and track your best times with a local profile. Anyone using this browser can open it.</p>
 <div class="acButtons">${btn('acctOpen',resume+icon('arrow-right',17),'solid')}
 ${accountProfile?'':btn('page:register','Create a local profile','outline')}</div>
 <div class="acDivider">Online sign-in</div>
 <div class="acButtons">${btn('acctEmail',icon('mail',17)+'Continue with email','outline')}
 <div class="acProviders">${btn('acctService:google','Google','outline')}${btn('acctService:wechat','WeChat','outline')}${btn('acctService:qq','QQ','outline')}</div></div>
 ${btn('page:forgot','Forgot password?','acLink')}`;
}

// Keep password recovery on-site and clearly explain why an email cannot be sent.
function accountForgot(){
 return `<h1>Reset password</h1>
 <p>Local profiles open without a password. Reset emails and text messages will be available when the account service is connected.</p>
 <div class="acButtons">${btn('page:login',icon('arrow-left',17)+'Back to login','solid')}
 ${accountProfile?'':btn('page:register','Create a local profile','outline')}</div>`;
}

// Use a nickname and a local handle to personalize the single passport on this device.
function accountRegistration(){
 if(accountProfile&&!accountProfile.active)return '<h1>Local profile</h1><p>This browser already has a local profile. Open it to edit its details.</p><div class="acButtons">'+btn('acctOpen','Open local profile','solid')+'</div>';
 const previous=accountProfile;
 return `<h1>${previous?'Edit profile':'Create your profile'}</h1>
 <p>Choose a nickname for this browser. You can change it at any time.</p>
 <form id="acProfile" class="acForm" autocomplete="off">
 <label>Nickname<input name="nickname" type="text" maxlength="40" required placeholder="Alex" value="${esc(previous?.nickname)}"></label>
 <label>Runner handle<input name="handle" type="text" minlength="2" maxlength="24" required autocapitalize="none" spellcheck="false" aria-describedby="acHelp" placeholder="alex_runs" value="${esc(previous?.handle)}"></label>
 <small id="acHelp">Use 2–24 letters, numbers or underscores.</small>
 <button type="submit" class="solid">${previous?'Save changes':'Create profile'}${icon('arrow-right',17)}</button>
 ${previous?'':btn('acctService:register','Email or phone registration','outline')}</form>
 ${previous?btn('page:account','Back to profile','acLink'):btn('page:login','Back to login','acLink')}`;
}

// Display errors in the active language and clear them as soon as the field changes.
function accountInvalid(field,message){
 field.setCustomValidity(language()==='zh'?accountLabels[message]:message);
 field.oninput=/* Allow the browser to validate the corrected input on the next submit. */ ()=>field.setCustomValidity('');
 field.reportValidity();
}

// Keep form values entirely local and preserve existing times during edits.
function accountSave(event){
 event.preventDefault();
 const fields=event.currentTarget.elements;
 const nickname=fields.nickname.value.trim(),handle=fields.handle.value.trim();
 if(!nickname)return accountInvalid(fields.nickname,'Enter a nickname.');
 if(!accountHandle.test(handle))return accountInvalid(fields.handle,'Use 2–24 letters, numbers or underscores.');
 accountStore({nickname,handle,active:true,times:accountProfile?.times||[]});
 go('account');
}

// Print each distance in a fixed position, including those with no recorded result.
function accountMarks(){
 return accountDistances.map(/* Keep time labels and personal results in separate nodes. */ (label,i)=>`<div><dt>${label}</dt><dd>${esc(accountProfile.times[i]||'—')}</dd></div>`).join('');
}

// Show device-wide race shortcuts alongside the local profile's personal records.
function accountPassport(){
 const count=ordered.filter(/* Count valid upcoming bookmarks in this catalog. */ r=>saved.has(r.i)).length;
 const reviews=Object.keys(runnerReviews()).length;
 return `<h1 data-no-translate>${esc(accountProfile.nickname)}</h1>
 <div class="acHandle"><span data-no-translate>@${esc(accountProfile.handle)}</span>${btn('page:register','Edit profile','acLink')}</div>
 <div class="acStats">
 ${btn('saved',icon('bookmark',18)+'<span>Saved races</span><b>'+count+'</b>'+icon('chevron-right',16))}
 ${btn('acctNotes',icon('star',18)+'<span>My reviews</span><b>'+reviews+'</b>'+icon('chevron-right',16))}
 </div>
 <div class="acActions">${count?btn('download:all',icon('calendar-plus',16)+'Export calendar','outline'):btn('explore',icon('search',16)+'Find a race','outline')}${btn('acctService:alerts','Race alerts','outline')}</div>
 <div class="acTimes"><div><h2>Personal bests</h2>${btn('acctTimes',accountProfile.times.some(Boolean)?'Edit times':'Record times','acLink')}</div>
 <dl>${accountMarks()}</dl></div>
 <p class="acNote">The profile and times stay in this browser. Saved races and reviews are shared on this device, even after logout.</p>
 <div class="acActions">${btn('acctExit','Log out','outline')}${btn('acctForget','Remove local profile','acLink')}</div>`;
}

// Edit elapsed time strings without using the browser's time-of-day input.
function accountEditTimes(){
 const fields=accountDistances.map(/* Label each editable mark with its distance. */ (label,i)=>`<label>${label}<input name="mark${i}" maxlength="8" placeholder="${i<2?'24:35':'1:47:12'}" value="${esc(accountProfile.times[i])}" type="text" autocomplete="off" aria-describedby="acHint"></label>`).join('');
 showDialog('acEditor','<h2>Personal bests</h2><p id="acHint">Use minutes and seconds or hours, minutes and seconds. Leave a field blank to clear a time.</p><form class="acForm" id="acTimes">'+fields+'<button class="solid" type="submit">Save changes</button></form>','Personal bests');
 const form=$('#acTimes');
 form.onsubmit=/* Save all distances together so invalid edits cannot erase earlier marks. */ event=>{
  event.preventDefault();
  const times=[];
  for(let i=0;i<accountDistances.length;i++){
   const field=form.elements['mark'+i],value=field.value.trim(),time=accountTime(value);
   if(value&&!time)return accountInvalid(field,'Enter a time like 24:35 or 1:47:12.');
   times.push(time);
  }
  accountStore({...accountProfile,times});
  closeDialog();
  accountView();
  $('.acTimes button').focus({preventScroll:true});
  if(accountPersistent)toast('Times updated');
 };
 form.elements.mark0.focus();
}

// Render every runner account destination within the same Cinema document.
function accountView(){
 const passport=view==='account'||view==='login'?accountProfile?.active:false;
 const render=passport?accountPassport:view==='register'?accountRegistration:view==='forgot'?accountForgot:accountLogin;
 const photo=passport?src('trail0'):view==='register'?src('city4'):src('gold');
 const warning=accountPersistent?'':'<p class="acWarning" role="status">Storage is unavailable. Changes to your profile last only while this page is open.</p>';
 root.innerHTML=`<section class="acPage${passport?' acPassport':''}">
 <div class="acBody"><div class="acKicker">${icon(passport?'medal':'footprints',16)}${passport||view==='register'?'Runner passport':'Runner account'}</div>
 ${warning}${runner?.signedIn?'<h1>Signed in</h1><div class="acButtons">'+btn('saved','Saved races','solid')+btn('acctSignout','Sign out','outline')+'</div>':render()}</div><div class="acFilm" aria-hidden="true"><img src="${photo}" alt=""></div>
 </section>${foot()}`;
 const form=$('#acProfile');
 if(form)form.onsubmit=accountSave;
}

// Dispatch local profile controls, keeping bookmarks and race reviews independent.
function accountAction(key,value,control){
 if(key==='acctEmail')return onlineLogin();
 if(key==='acctSignout')return onlineLogout();
 switch(key){
 case 'acctService':accountUnavailable(value==='alerts');break;
 case 'acctOpen':
  accountStore(accountProfile?{...accountProfile,active:true}:{nickname:'Alex',handle:'alex_runs',active:true,times:[]});
  go('account');break;
 case 'acctExit':accountStore({...accountProfile,active:false});go('login');break;
 case 'acctTimes':accountEditTimes();break;
 case 'acctNotes':go('archive',/* Open the reader's own reviews without leftover search filters. */ ()=>Object.assign(runnerArchive,{term:'',country:'',distance:'',mine:true,limit:12}));break;
 case 'acctForget':
  showDialog('info','<h2>Remove this profile?</h2><p>Your name and personal bests will be deleted from this browser. Your saved races and reviews will stay here.</p><div class="acActions">'+btn('close','Cancel','outline')+btn('acctRemove','Remove profile','solid')+'</div>','Remove this profile?');break;
 case 'acctRemove':
  try{localStorage.removeItem(accountKey)}catch{
   if(accountStored){closeDialog();toast('This browser could not remove the saved profile.');return}
  }
  accountStored=false;accountProfile=null;updateAccountLabel();go('login');break;
 }
}

// Use the existing Supabase email-code endpoints without exposing tokens to the page.
function onlineLogin(){
 showDialog('acEditor','<h2>Email sign-in</h2><form class="acForm"><label class="field">Email<input type="email" autocomplete="email" required maxlength="254"></label><p role="status"></p><button class="solid">Send code</button></form>','Email sign-in');
 const form=modal.querySelector('form'),input=form.querySelector('input'),button=form.querySelector('button'),status=form.querySelector('p');
 let email='';
 input.focus();
 // Exchange the emailed code for a server-managed session.
 form.onsubmit=async function submitEmail(event){
  event.preventDefault();
  if(button.disabled)return;
  button.disabled=true;
  const value=input.value.trim();
  try{
   const response=await fetch('/api/auth/'+(email?'verify':'code'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(email?{email,code:value}:{email:value})});
   if(!response.ok){
    status.textContent=response.status===429?'Please wait before trying again.':response.status===503?'Email sign-in is unavailable right now.':email?'Check your code and try again.':'Check your email address and try again.';
    return;
   }
   if(email){
    const target=new URLSearchParams(location.search).get('return_to');
    location.replace(target&&/^\/(en|zh)([/?#]|$)/.test(target)&&!target.includes('\\')?target:cinemaPath('saved'));
    return;
   }
   email=value;
   input.parentNode.firstChild.textContent='Verification code';
   input.type='text';input.inputMode='numeric';input.autocomplete='one-time-code';input.pattern='[0-9]{6,10}';input.maxLength=10;input.value='';
   status.textContent='Enter the code sent to '+email;button.textContent='Verify code';input.focus();
  }catch{status.textContent='Connection failed. Please try again.'}
  finally{button.disabled=false}
 };
}
// Clear the server session and reload with device-only bookmarks.
async function onlineLogout(){
 try{
  const response=await fetch('/api/auth/signout',{method:'POST',headers:{Accept:'application/json'}});
  if(response.ok){location.replace('/');return}
 }catch{}
 toast('Could not sign out. Please try again.');
}
