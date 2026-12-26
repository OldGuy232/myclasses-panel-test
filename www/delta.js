// Session-only cache. First pass and manual refresh include legacy json-only documents.
const deltaCache=new Map();
async function syncDelta(full){
 let changed=false;
 for(const [k,get,save,normalize] of [['classes',()=>S.classes,lsSave,norm],['privates',()=>P,lsSaveP,normP],['bank',()=>Q,lsSaveQ,x=>x]]){
  if(restoreOpen||!fbOn())throw Error('Sync paused');
  const prior=full?null:deltaCache.get(k),remote=new Map(prior?.remote);
  const query={from:[{collectionId:k}]};
  if(prior?.cursor)query.where={fieldFilter:{field:{fieldPath:'changedAt'},op:'GREATER_THAN_OR_EQUAL',value:{timestampValue:prior.cursor}}};
  const rows=await fbReq('POST',':runQuery',{structuredQuery:query});
  let cursor;
  for(const row of rows){
   if(row.readTime&&(!cursor||Date.parse(row.readTime)<Date.parse(cursor)))cursor=row.readTime;
   if(!row.document)continue;
   const d=row.document,x=JSON.parse(d.fields.json.stringValue);
   if(!x.id||String(x.id)!==d.name.split('/').pop())throw Error('Document ID mismatch');
   remote.set(x.id,{x,time:d.updateTime});
  }
  const local=new Map(get().map(x=>[x.id,x])),deleted=new Map(T.filter(t=>t.k===k).map(t=>[t.id,t]));
  for(const id of new Set([...local.keys(),...remote.keys(),...deleted.keys()])){
   if(restoreOpen||!fbOn())throw Error('Sync paused');
   const entry=remote.get(id),r=entry?.x,l=local.get(id),t=deleted.get(id);
   const lu=l?.u||0,ru=r?.u||0,tu=t?.u||0;
   let write,remove=false,replace=false;
   if(t&&tu>=lu&&tu>=ru){remove=true;if(!r?.deleted)write={id,deleted:true,u:tu}}
   else if(r?.deleted&&ru>=lu)remove=true;
   else if(l&&(!r||lu>ru))write=l;
   else if(r&&(!l||ru>lu))replace=true;
   const stamp=JSON.stringify(l);
   if(write){
    const name=`projects/${FB.projectId}/databases/(default)/documents/users/${AUTH.uid}/${k}/${id}`;
    const json=JSON.stringify(write);
    const result=await fbRoot('POST',':commit',{writes:[{update:{name,fields:{json:{stringValue:json}}},updateMask:{fieldPaths:['json']},updateTransforms:[{fieldPath:'changedAt',setToServerValue:'REQUEST_TIME'}],currentDocument:entry?{updateTime:entry.time}:{exists:false}}]}).catch(e=>{deltaCache.delete(k);throw e});
    remote.set(id,{x:JSON.parse(json),time:result.writeResults[0].updateTime});
   }
   if(restoreOpen||!fbOn())throw Error('Sync paused');
   const list=get(),i=list.findIndex(x=>x.id===id);
   if(JSON.stringify(list[i])!==stamp||T.find(a=>a.k===k&&a.id===id)!==t){scheduleSync();continue}
   if(remove&&i>=0){list.splice(i,1);save();changed=true}
   if(replace){list[i<0?list.length:i]=normalize(structuredClone(r));save();changed=true}
   if(t){T=T.filter(a=>a!==t);lset('classmgr.del',T)}
  }
  deltaCache.set(k,{remote,cursor});
 }
 return changed;
}
