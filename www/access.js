const tx=(en,fa)=>document.documentElement.lang==='fa'?fa:en;
function validStudent(q){return /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(q.get('p')||'')&&/^AIza[\w-]{35}$/.test(q.get('k')||'')&&/^[a-z0-9]{20}$/.test(q.get('c')||'')}
function leaveTeacher(){plusUnlocked=false;AUTH=null;localStorage.removeItem('mc.remember');location.reload()}
function backMarkup(){return `<button type="button" class="back mcBack" onclick="if(!goBack())leaveTeacher()">‹ ${tx('Back','بازگشت')}</button>`}
function setupAccess(){
 const previous=lget('classmgr.auth',null);
 if(previous?.uid&&!lget('mc.owner',null))lset('mc.owner',previous.uid);
 localStorage.removeItem('classmgr.auth');
 const icon=$('#splash svg');if(icon)icon.outerHTML='<img class="mcBrand" src="mc.png" alt="MC">';
 for(const box of [$('#sin'),$('#sin2')])new MutationObserver(()=>{if(box.childElementCount&&!box.querySelector('.mcBack'))box.insertAdjacentHTML('afterbegin',backMarkup())}).observe(box,{childList:true});
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
}
function gateBackButton(){
 $('#teacher').hidden=$('#learner').hidden=true;
 $('#teacher').insertAdjacentHTML('beforebegin',`<button class="back" id="gateBack" onclick="location.reload()">‹ ${tx('Back','بازگشت')}</button>`);
}
function welcomeHome(){return `<section class="card mcHome"><img class="mcBrand" src="mc.png" alt="MC"><small>MY CLASSES · TITANIUM</small><h1>${tx('Welcome','خوش آمدید')}</h1><p>${tx('Start with a class or a private lesson. Your schedule will appear here.','یک کلاس یا جلسهٔ خصوصی بسازید تا برنامه‌تان اینجا نمایش داده شود.')}</p><button class="btn full" data-a="addClass">${tx('+ New class','کلاس جدید +')}</button><button class="btn full ghost" data-a="addP">${tx('+ Private lesson','جلسه خصوصی +')}</button></section>`}
async function identity(action,body){
 const res=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(FB.apiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!res.ok)throw Error('Firebase Auth: '+res.status);return res.json();
}
function teacherActive(f){return f?.approved?.booleanValue===true&&f.email?.stringValue===AUTH.email&&(!f.status||f.status.stringValue==='approved')}
async function checkApproval(){
 const f=(await fbRoot('GET','/teachers/'+encodeURIComponent(AUTH.uid))).fields;
 return teacherActive(f);
}
function mobileIR(raw){
 const n=raw.replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)%16)).replace(/[\s()-]/g,'').replace(/^\+98/,'0');
 if(!/^09[0-9]{9}$/.test(n))throw Error(tx('Enter an Iranian mobile number: 09xxxxxxxxx','شماره موبایل ایرانی معتبر وارد کنید.'));
 return n;
}
async function registerOrCheck(profile){
 const path='/teachers/'+encodeURIComponent(AUTH.uid);let f;
 try{f=(await fbRoot('GET',path)).fields}catch(err){if(!/^404\b/.test(err.message))throw err}
 if(teacherActive(f))return;
 if(f?.approved?.booleanValue || ['blocked','rejected','revoked','approved'].includes(f?.status?.stringValue))throw Error(tx('Access denied. Contact the administrator.','دسترسی فعال نیست؛ با مدیر تماس بگیرید.'));
 if(!f?.phone){
  if(!profile)return 'profile';
  const fields={notificationSent:{booleanValue:false},notificationAttempts:{integerValue:'0'},email:{stringValue:AUTH.email},approved:{booleanValue:false},status:{stringValue:'pending'},phone:{stringValue:profile.phone},name:{stringValue:profile.name}};
  await fbRoot('PATCH',path+'?currentDocument.exists='+!!f,{fields});
 }
 return 'pending';
}
function requestTeacher(next){
 gateBackButton();const msg=$('#gateMsg');
 if(!lget('mc.owner',null)&&(lget(LS,[]).length||lget(LSP,[]).length)&&!lget('mc.lock',null)){
  msg.textContent=tx('Unlinked legacy data: back up and migrate on a clean device.','داده قدیمی بدون حساب و رمز دستگاه شناسایی شد. از نسخه قبلی پشتیبان بگیرید و روی دستگاه تازه بازیابی کنید.');return
 }
 if(!fbReady()){msg.textContent=tx('Firebase is not configured. Contact the administrator.','تنظیمات فایربیس وارد نشده است. با مدیر تماس بگیرید.');return}
 $('#door').innerHTML=`<form id="account"><label>${tx('Teacher email','ایمیل معلم')}</label><input type="email" required autocomplete="username" id="email"><label>${tx('Account password','رمز حساب')}</label><input type="password" required autocomplete="current-password" id="pass"><button class="btn full" type="submit">${tx('Sign in','ورود')}</button><button class="btn full ghost" id="register" type="submit">${tx('Create account','ثبت‌نام')}</button></form>`;
 const form=$('#account'),submit=form.querySelector('button'),toggle=$('#register');
 toggle.type='button';let mode='in';
 function showMode(m){
  mode=m;$('#details')?.remove();
  if(m!=='in')submit.insertAdjacentHTML('beforebegin',`<div id="details"><label>${tx('Full name','نام و نام خانوادگی')}</label><input id="fullName" autocomplete="name" minlength="2" maxlength="80" required><label>${tx('Iranian mobile','شماره موبایل ایرانی')}</label><input type="tel" id="mobile" dir="ltr" placeholder="09123456789" autocomplete="tel" required><label>${tx('Confirm password','تکرار رمز')}</label><input type="password" id="confirmPass" required autocomplete="new-password"><p>${tx('Your name, email and phone will be shared with the administrator for review.','نام، ایمیل و موبایل برای بررسی در اختیار مدیر قرار می‌گیرد.')}</p></div>`);
  submit.textContent=m==='in'?tx('Sign in','ورود'):tx('Submit request','ارسال درخواست');
  toggle.textContent=m==='in'?tx('Create account','ثبت‌نام'):tx('Back to sign in','بازگشت به ورود');
  $('#pass').autocomplete=m==='up'?'new-password':'current-password';
 }
 toggle.onclick=()=>{msg.textContent='';showMode(mode==='in'?'up':'in')};
 $('#account').onsubmit=async e=>{
 e.preventDefault();const form=e.target;if(form.inert)return;form.inert=true;msg.textContent='…';
 try{
 const password=$('#pass').value;let profile;
 if(mode!=='in'){
  const name=$('#fullName').value.trim();
  if(name.length<2||password!==$('#confirmPass').value)throw Error(tx('Check name and password confirmation.','نام و تکرار رمز را بررسی کنید.'));
  profile={name,phone:mobileIR($('#mobile').value)};
 }
 await fbAuth(mode==='up'?'up':'in',$('#email').value.trim(),password);
 if(mode==='up')mode='complete'; // A failed Firestore write can be retried by signing in.
 const account=(await identity('lookup',{idToken:AUTH.id})).users[0];
 AUTH.email=account.email;AUTH.verified=account.emailVerified;
 const state=await registerOrCheck(profile);
 if(state==='profile'){showMode('complete');throw Error(tx('Complete your teacher profile to request approval.','برای ارسال درخواست مشخصات معلم را تکمیل کنید.'))}
 if(state==='pending'){showMode('in');$('#pass').value='';throw Error(tx('Request recorded. Sign in after administrator approval.','درخواست ثبت شد؛ پس از تأیید مدیر وارد شوید.'))}
 const owner=lget('mc.owner',null);if(owner&&owner!==AUTH.uid)throw Error(tx('This device belongs to a different teacher.','این دستگاه به حساب معلم دیگری متصل است.'));
 msg.textContent='';next();
 }catch(err){AUTH=null;msg.textContent=err.message;form.inert=false}
 };
}
async function enterApproved(wrap){
 try{if(!await checkApproval())throw Error('Approval required');
 lset('mc.owner',AUTH.uid);if(lget('mc.owner',null)!==AUTH.uid)throw Error('Storage unavailable');
 wrap.remove();plusUnlocked=true;init();discoverAdmin();
 const recheck=async()=>{if(!plusUnlocked||document.hidden||!navigator.onLine)return;try{if(!await checkApproval())leaveTeacher();else if(!adminEnabled)await discoverAdmin(true)}catch(e){if(/^(401|403|404)\b|Session expired/.test(e.message))leaveTeacher();else setSync('Offline · approval check pending')}};
 addEventListener('online',recheck);
 setInterval(recheck,300000);document.addEventListener('visibilitychange',recheck);
 }catch(e){$('#gateMsg').textContent=e.message}
}
