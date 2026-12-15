// Fictional alerts, not a live notification provider or membership store.
const groups=new Map([
 ['44444444-4444-4444-8444-444444444444','Night Watch'],
 ['55555555-5555-4555-8555-555555555555','Game Night']
]);
export function makeSampleGroupAlerts(canReadGroup){
 const mutedByViewer=new Map([['owner',new Set()],['member',new Set()]]);
 const enabled=(view,id)=>mutedByViewer.has(view)&&groups.has(id)&&canReadGroup(view,id);
 function muted(view,id){
  return enabled(view,id)?mutedByViewer.get(view).has(id):null;
 }
 function setMuted(view,id,value){
  if(!enabled(view,id)||typeof value!=='boolean')return false;
  const ids=mutedByViewer.get(view);
  if(value)ids.add(id);else ids.delete(id);
  return true;
 }
 function list(view){
  return [...groups].flatMap(([id,name])=>muted(view,id)===false?[{
   id:'activity-group-'+id,text:'A sample update from '+name+'.',
   destination:'#group='+id,label:'Open '+name
  }]:[]);
 }
 return {muted,setMuted,list};
}

export function appendSampleGroupMute(panel,{view,group,alerts,currentView,onUpdate}){
 if(alerts.muted(view,group.id)===null)return;
 const doc=panel.ownerDocument,controls=doc.createElement('div');
 const button=Object.assign(doc.createElement('button'),{type:'button',className:'community-back',textContent:'Mute group alerts'});
 const status=Object.assign(doc.createElement('p'),{className:'status'});
 status.setAttribute('role','status');
 const draw=()=>{
  const muted=alerts.muted(view,group.id);
  button.disabled=muted===null;
  button.setAttribute('aria-pressed',String(muted===true));
  status.textContent=muted===null?'Group alerts unavailable.':
   muted?group.name+' alerts are muted in this preview. Group posts and Inbox are unchanged.':
    group.name+' alerts are on in this preview.';
 };
 button.onclick=()=>{
  if(!controls.isConnected||currentView()!==view)return;
  const previous=alerts.muted(view,group.id);
  if(previous!==null&&alerts.setMuted(view,group.id,!previous)){draw();onUpdate();}
 };
 controls.append(button,status);
 const heading=panel.querySelector('h2');
 if(heading)heading.after(controls);else panel.prepend(controls);
 draw();
}
