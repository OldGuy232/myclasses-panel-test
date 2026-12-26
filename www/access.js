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
async function checkApproval(create=false){
 const path='/teachers/'+encodeURIComponent(AUTH.uid);
 try{const f=(await fbRoot('GET',path)).fields;return f.approved?.booleanValue===true&&f.email?.stringValue===AUTH.email}
 catch(e){if(!create||!String(e.message).startsWith('404'))throw e;
 await fbRoot('PATCH',path+'?currentDocument.exists=false',{fields:{email:{stringValue:AUTH.email},approved:{booleanValue:false}}});return false}
}
function requestTeacher(next){
 gateBackButton();const msg=$('#gateMsg');
 if(!lget('mc.owner',null)&&(lget(LS,[]).length||lget(LSP,[]).length)&&!lget('mc.lock',null)){
  msg.textContent=tx('Unlinked legacy data: back up and migrate on a clean device.','داده قدیمی بدون حساب و رمز دستگاه شناسایی شد. از نسخه قبلی پشتیبان بگیرید و روی دستگاه تازه بازیابی کنید.');return
 }
 if(!fbReady()){msg.textContent=tx('Firebase is not configured. Contact the administrator.','تنظیمات فایربیس وارد نشده است. با مدیر تماس بگیرید.');return}
 $('#door').innerHTML=`<form id="account"><label>${tx('Teacher email','ایمیل معلم')}</label><input type="email" required autocomplete="username" id="email"><label>${tx('Account password','رمز حساب')}</label><input type="password" required autocomplete="current-password" id="pass"><button class="btn full" type="submit">${tx('Sign in','ورود')}</button><button class="btn full ghost" id="register" type="submit">${tx('Create account','ثبت‌نام')}</button></form>`;
 $('#account').onsubmit=async e=>{
 e.preventDefault();const form=e.target;if(form.inert)return;form.inert=true;msg.textContent='…';
 try{
 await fbAuth(e.submitter?.id==='register'?'up':'in',$('#email').value.trim(),$('#pass').value);
 const user=(await identity('lookup',{idToken:AUTH.id})).users[0];AUTH.email=user.email;
 if(!user.emailVerified){await identity('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:AUTH.id});throw Error(tx('Verify the email we sent, then sign in again.','ایمیل تأیید را باز کنید و پس از تأیید دوباره وارد شوید.'))}
 if(!await checkApproval(true))throw Error(tx('Waiting for administrator approval. Sign in after approval.','در انتظار تأیید مدیر. پس از تأیید دوباره وارد شوید.'));
 const owner=lget('mc.owner',null);if(owner&&owner!==AUTH.uid)throw Error(tx('This device belongs to a different teacher.','این دستگاه به حساب معلم دیگری متصل است.'));
 msg.textContent='';next();
 }catch(err){AUTH=null;msg.textContent=err.message;form.inert=false}
 };
}
async function enterApproved(wrap){
 try{if(!await checkApproval())throw Error('Approval required');
 lset('mc.owner',AUTH.uid);if(lget('mc.owner',null)!==AUTH.uid)throw Error('Storage unavailable');
 wrap.remove();plusUnlocked=true;init();
 const recheck=async()=>{if(!plusUnlocked||document.hidden)return;try{if(!await checkApproval())leaveTeacher()}catch{leaveTeacher()}};
 setInterval(recheck,120000);document.addEventListener('visibilitychange',recheck);
 }catch(e){$('#gateMsg').textContent=e.message}
}
