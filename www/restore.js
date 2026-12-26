// Manual import only. Do not read any file before the user selects it.
let restoreOpen=false;
function parseBackup(text){
 const j=JSON.parse(text.replace(/^\uFEFF/,''));
 const groups=Array.isArray(j)?[j,[],[]]:['classes','private','bank'].map(k=>Object.hasOwn(j,k)?j[k]:[]);
 for(const rows of groups){
  if(!Array.isArray(rows))throw Error('Invalid list');
  const ids=new Set();
  for(const item of rows){
   if(typeof item?.id!=='string'||!/^[-\w]{1,160}$/.test(item.id)||item.id in Object.prototype||ids.has(item.id)||item.deleted)throw Error('Invalid or duplicate ID');
   ids.add(item.id);
  }
 }
 if(!groups.some(rows=>rows.length))throw Error('Empty backup');
 return [groups[0].map(norm),groups[1].map(normP),groups[2]];
}
function commitRestore(groups,replace){
 const keys=[LS,LSP,'classmgr.v2q','classmgr.del'],kinds=['classes','privates','bank'];
 const old=[S.classes,P,Q,T],before=keys.map(k=>localStorage.getItem(k));
 const now=Date.now();let added=0,skipped=0;
 let deletes=T.slice();
 const next=groups.map((rows,i)=>{
  const current=new Map(old[i].map(x=>[x.id,x])),map=replace?new Map():new Map(current);
  const restored=new Set();
  for(const x of rows){
   if(map.has(x.id)){skipped++;continue}
   map.set(x.id,{...x,u:now});restored.add(x.id);added++;
  }
  deletes=deletes.filter(t=>t.k!==kinds[i]||!restored.has(t.id));
  if(replace)for(const id of current.keys())if(!map.has(id))deletes.push({k:kinds[i],id,u:now});
  return [...map.values()];
 });
 if(!added)return {added,skipped};
 next.push(deletes);
 const raw=next.map(x=>JSON.stringify(x));
 const safety=JSON.stringify({classes:S.classes,private:P,bank:Q,deletions:T});
 localStorage.setItem('mc.beforeRestore',safety);
 if(localStorage.getItem('mc.beforeRestore')!==safety)throw Error('Snapshot failed');
 try{
  keys.forEach((k,i)=>localStorage.setItem(k,raw[i]));
  if(keys.some((k,i)=>localStorage.getItem(k)!==raw[i]))throw Error('Storage check failed');
  [S.classes,P,Q,T]=next;render();
 }catch(err){
  [S.classes,P,Q,T]=old;
  keys.forEach(k=>localStorage.removeItem(k));
  keys.forEach((k,i)=>{if(before[i]!==null)localStorage.setItem(k,before[i])});
  render();throw err;
 }
 return {added,skipped};
}
function openRestore(){
 if(restoreOpen||!plusUnlocked)return;
 const d=document.createElement('dialog');d.id='mcRestore';d.dir=document.documentElement.dir||'auto';
 d.style.cssText='color:#edf2fa;background:#171e26;border:1px solid #687588;border-radius:20px;padding:20px;width:min(92vw,410px);max-height:90dvh;overflow:auto';
 d.innerHTML=`<h2>${tx('Restore backup','بازیابی پشتیبان')}</h2><input type="file" style="max-width:100%"><p role="status" style="white-space:pre-line"></p><section hidden><select class="full"><option value="merge">${tx('Merge · keep existing IDs','ادغام؛ حفظ موارد موجود')}</option><option value="replace">${tx('Replace all · includes cloud deletions','جایگزینی کامل؛ شامل حذف ابری')}</option></select><button class="btn full">${tx('Restore','بازیابی')}</button></section><button class="btn full ghost" id="undoMC">${tx('Preview previous local snapshot','پیش‌نمایش نسخه قبل از بازیابی')}</button><button class="btn full ghost" id="closeMC">${tx('Close','بستن')}</button>`;
 document.body.append(d);const q=s=>d.querySelector(s),file=q('input'),status=q('p'),options=q('section'),undo=q('#undoMC');
 undo.hidden=!localStorage.getItem('mc.beforeRestore');let groups;
 d.onclose=()=>{restoreOpen=false;d.remove();scheduleSync()};q('#closeMC').onclick=()=>d.close();
 restoreOpen=true;d.showModal();
 async function preview(f){
  options.hidden=true;file.disabled=undo.disabled=true;status.textContent=tx('Reading…','در حال خواندن…');
  try{
   const text=f?await new Promise((resolve,reject)=>{
    const reader=new FileReader(),timer=setTimeout(()=>{reject(Error('Read timeout'));reader.abort()},20000);
    reader.onload=()=>resolve(reader.result);reader.onerror=reader.onabort=()=>reject(reader.error||Error('Read failed'));reader.onloadend=()=>clearTimeout(timer);reader.readAsText(f);
   }):localStorage.getItem('mc.beforeRestore');
   groups=parseBackup(text);const [c,p,b]=groups;
   status.textContent=tx(`${c.length} classes · ${c.reduce((n,x)=>n+x.students.length,0)} enrollments\n${p.length} private · ${b.length} questions`,`${c.length} کلاس · ${c.reduce((n,x)=>n+x.students.length,0)} ثبت‌نام\n${p.length} خصوصی · ${b.length} سؤال`);
   q('select').value='merge';options.hidden=false;
  }catch(e){status.textContent=tx('Cannot read backup: ','خطای خواندن پشتیبان: ')+e.message}
  finally{file.value='';file.disabled=undo.disabled=false}
 }
 file.onchange=()=>{if(file.files[0])preview(file.files[0])};undo.onclick=()=>preview(null);
 q('section button').onclick=()=>{
  if(syncing){status.textContent=tx('Sync running. Retry Restore shortly.','همگام‌سازی در حال اجراست؛ کمی بعد دوباره بازیابی را بزنید.');return}
  const replace=q('select').value==='replace';
  if(replace&&!confirm(tx('Replace all current lists? Missing records will be deleted on sync, including in the cloud.','تمام فهرست‌ها جایگزین شوند؟ موارد غایب هنگام همگام‌سازی از فضای ابری هم حذف خواهند شد.')))return;
  try{
   const {added,skipped}=commitRestore(groups,replace);
   status.textContent=tx(`Saved locally: ${added} · duplicates skipped: ${skipped}. Cloud sync is separate.`,`ذخیره محلی: ${added} · تکراری‌های ردشده: ${skipped}. همگام‌سازی ابری جداست.`);
   options.hidden=file.hidden=undo.hidden=true;
  }catch(e){status.textContent=tx('Restore failed: ','بازیابی ناموفق: ')+e.message}
 };
}
