// Private, standalone Apps Script. Never deploy as a web app.
const recipient='mohammad232fattahii@gmail.com';
function api_(path,data){
 const id=PropertiesService.getScriptProperties().getProperty('PROJECT_ID');
 if(!id||!/^[-a-z0-9]+$/.test(id))throw Error('Set PROJECT_ID');
 const response=UrlFetchApp.fetch('https://firestore.googleapis.com/v1/projects/'+id+'/databases/(default)/documents'+path,{
  method:'post',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},contentType:'application/json',payload:JSON.stringify(data),muteHttpExceptions:true
 });
 if(response.getResponseCode()!==200)throw Error('Firestore HTTP '+response.getResponseCode());
 return JSON.parse(response.getContentText());
}
function mark_(docs,ok,reason){
 const writes=docs.map(d=>{
  const fields={notificationSent:{booleanValue:ok},notificationError:{stringValue:reason}};
  const updateTransforms=[{fieldPath:'notificationAttempts',increment:{integerValue:'1'}},{fieldPath:'notificationLastAttempt',setToServerValue:'REQUEST_TIME'}];
  if(ok)updateTransforms.push({fieldPath:'notificationSentAt',setToServerValue:'REQUEST_TIME'});
  return {update:{name:d.name,fields},updateMask:{fieldPaths:Object.keys(fields)},currentDocument:{exists:true},updateTransforms};
 });
 api_(':commit',{writes});
}
function notifyTeachers(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{
  const props=PropertiesService.getScriptProperties(),key='delivered_'+props.getProperty('PROJECT_ID');
  const last=props.getProperty(key);
  if(last){mark_(JSON.parse(last),true,'');props.deleteProperty(key)}
  const docs=api_(':runQuery',{structuredQuery:{from:[{collectionId:'teachers'}],where:{fieldFilter:{field:{fieldPath:'notificationSent'},op:'EQUAL',value:{booleanValue:false}}},limit:25}}).filter(row=>row.document).map(row=>row.document);
  // Retire already-reviewed rows without sending mail or touching approval fields.
  const closed=docs.filter(d=>d.fields.status?.stringValue!=='pending'||d.fields.approved?.booleanValue!==false);
  if(closed.length)api_(':commit',{writes:closed.map(d=>({update:{name:d.name,fields:{}},updateMask:{fieldPaths:['notificationSent']},currentDocument:{updateTime:d.updateTime}}))});
  const pending=docs.filter(d=>!closed.includes(d));if(!pending.length)return;
  if(MailApp.getRemainingDailyQuota()<1){mark_(pending,false,'quota');console.warn('Quota exhausted');return}
  try{
   MailApp.sendEmail(recipient,'My Classes • '+pending.length+' درخواست جدید','درخواست ثبت‌نام جدید دارید. برای مشاهده و تصمیم‌گیری وارد تنظیمات ← مدیریت معلمان شوید. اطلاعات تماس متقاضیان احراز نشده است.');
  }catch(e){mark_(pending,false,'mail');throw Error('Mail delivery failed')}
  props.setProperty(key,JSON.stringify(pending.map(d=>({name:d.name}))));
  mark_(pending,true,'');props.deleteProperty(key);
 }finally{lock.releaseLock()}
}
