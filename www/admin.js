// The server authorizes every read and write, independently of this UI.
let adminEnabled=false,adminChecked=false;
async function discoverAdmin(retry=false){
 if(retry&&adminChecked)return;
 try{
  const d=await fbRoot('GET','/admins/'+encodeURIComponent(AUTH.uid));
  adminEnabled=d.fields?.enabled?.booleanValue===true&&d.fields?.email?.stringValue===AUTH.email;adminChecked=true;
  if(adminEnabled&&nav.tab==='settings')render();
 }catch(e){adminChecked=/^(404|403)/.test(e.message);adminEnabled=false}
}
async function verifyManager(){
 try{await identity('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:await fbToken()});alert('لینک را از ایمیل باز کنید و دوباره وارد شوید.')}
 catch(e){alert(e.message)}
}
function adminButton(){if(adminEnabled&&!AUTH?.verified)return '<button class="btn full" onclick="verifyManager()">ارسال لینک تأیید ایمیل مدیر</button>';return adminEnabled?'<button class="btn full" onclick="openAdmin()">◆ مدیریت معلمان</button>':''}
async function openAdmin(){
 if(!fbOn()||!adminEnabled||document.querySelector('#mcAdmin'))return;
 const dialog=document.createElement('dialog');dialog.id='mcAdmin';dialog.dir='rtl';
 dialog.style.cssText='width:min(94vw,540px);max-height:85dvh;overflow:auto;margin:auto;padding:16px;background:#151c28;color:#fafafa;border:1px solid #b09563;border-radius:22px';
 dialog.innerHTML=`<div class="row"><b class="sp" style="color:#edcf92">TITANIUM · مدیریت</b><button class="btn sm ghost" id="dismiss">بستن</button></div>
 <h2></h2><p>مالکیت ایمیل و موبایل را جداگانه بررسی کنید.</p>
 <input type="search" placeholder="نام، موبایل یا ایمیل" aria-label="جستجو">
 <div class="row"><select aria-label="وضعیت" class="sp"></select><button class="btn sm" id="refresh">تازه‌سازی</button></div><p role="status"></p><section></section>`;
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
 const q=s=>dialog.querySelector(s),filter=q('select'),search=q('input'),list=q('section'),msg=q('[role=status]');
 const labels={pending:'در انتظار',approved:'فعال',rejected:'ردشده',blocked:'مسدود',all:'همه'};
 for(const [v,title] of Object.entries(labels))filter.add(new Option(title,v));
 const value=(d,k)=>d.fields?.[k]?.stringValue||'';
 const status=d=>value(d,'status')==='revoked'?'blocked':value(d,'status')||(d.fields?.approved?.booleanValue?'approved':'pending');
 const fold=s=>s.toLowerCase().replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)%16);
 let docs=[],busy=false;
 function draw(){
  q('h2').textContent=docs.filter(d=>status(d)==='pending').length+' درخواست در انتظار';list.replaceChildren();
  for(const d of docs){
   const state=status(d),info=['name','email','phone'].map(k=>value(d,k));
   if((filter.value!=='all'&&state!==filter.value)||!fold(info.join(' ')).includes(fold(search.value.trim())))continue;
   const card=document.createElement('article');card.className='card';card.style.overflowWrap='anywhere';
   card.innerHTML=`<b>${esc(info[0]||'—')} · ${esc(labels[state]||state)}</b><p dir="ltr">${esc(info[1])}<br>${esc(info[2])}</p><p>ثبت: ${new Date(d.createTime).toLocaleString('fa-IR')}</p>`;
   if(d.name.split('/').pop()!==AUTH.uid){
    for(const [next,title] of Object.entries({approved:state==='pending'?'تأیید':'فعال‌سازی مجدد',rejected:'رد',blocked:'مسدودسازی'})){
     if(next===state)continue;
     const b=document.createElement('button');b.className='btn sm ghost';b.textContent=title;
     b.onclick=()=>{
      if(busy||!confirm(`${title} حساب ${info[1]}؟`))return;
      run(async()=>{
       const fields={approved:{booleanValue:next==='approved'},status:{stringValue:next},reviewedBy:{stringValue:AUTH.uid}};
       const result=await fbRoot('POST',':commit',{writes:[{update:{name:d.name,fields},updateMask:{fieldPaths:Object.keys(fields)},currentDocument:{updateTime:d.updateTime},updateTransforms:[{fieldPath:'reviewedAt',setToServerValue:'REQUEST_TIME'}]}]});
       Object.assign(d.fields,fields);d.updateTime=result.writeResults[0].updateTime;
       msg.textContent='وضعیت ذخیره شد: '+labels[next];draw();
      });
     };card.append(b);
    }
   }
   list.append(card);
  }
  if(!list.childElementCount)list.textContent='موردی پیدا نشد.';
 }
 async function run(task){
  if(busy)return;busy=true;msg.textContent='در حال ارتباط…';list.inert=true;
  try{await task()}catch(e){if(/^403/.test(e.message)){docs=[];draw();adminEnabled=false}msg.textContent='عملیات تأیید نشد؛ اتصال و مجوز را بررسی و تازه‌سازی کنید. '+e.message.slice(0,90)}
  finally{busy=false;list.inert=false}
 }
 function reload(){return run(async()=>{
  let after,rows=[];
  do{
   const structuredQuery={from:[{collectionId:'teachers'}],orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:100};
   if(after)structuredQuery.startAt={values:[{referenceValue:after}],before:false};
   const result=await fbRoot('POST',':runQuery',{structuredQuery});
   if(!dialog.open)return;
   const page=result.filter(r=>r.document).map(r=>r.document);
   rows.push(...page);after=page.length===100?page[99].name:null;
  }while(after);
  docs=rows.sort((a,b)=>b.createTime.localeCompare(a.createTime));msg.textContent='';draw();
 })}
 q('#dismiss').onclick=()=>dialog.close();q('#refresh').onclick=reload;filter.onchange=search.oninput=draw;await reload();
}
