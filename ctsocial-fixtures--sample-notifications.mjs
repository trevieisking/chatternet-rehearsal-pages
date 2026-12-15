// In-app sample events only. No push permission, email or delivery provider.
const activityExamples=[
  {id:'activity-welcome',text:'Your sample community welcome is ready.',destination:'#home',label:'Open Home'}
];
export function makeSampleNotifications(){
  const seen=new Map();
  const unseen=(view,id)=>!seen.get(view)?.has(id);
  const visible=(view,prefs,activityRows)=>prefs.activityAlerts===false?[]:[
    ...(view==='owner'?activityExamples:[]),...activityRows
  ];
  return {
    list(view,inboxThreads,prefs={},activityRows=[]){
      if(!['owner','member'].includes(view))return {activities:[],unreadMessages:0,archivedUnreadMessages:0,eligible:false};
      const unread=prefs.messageAlerts===false?[]:inboxThreads.filter(t=>t.unread&&!t.muted);
      return {
        eligible:true,
        activities:visible(view,prefs,activityRows).filter(n=>unseen(view,n.id)).map(n=>({...n})),
        unreadMessages:unread.length,archivedUnreadMessages:unread.filter(t=>t.archived).length
      };
    },
    markRead(view,id,prefs={},activityRows=[]){
      if(!['owner','member'].includes(view)||!visible(view,prefs,activityRows).some(n=>n.id===id)||!unseen(view,id))return false;
      if(!seen.has(view))seen.set(view,new Set());
      seen.get(view).add(id);return true;
    }
  };
}
export function renderSampleNotifications(slot,summary,{openInbox,markRead}){
  const d=slot.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const status=make('p');
  status.setAttribute('role','status');
  const count=summary.activities.length+(summary.unreadMessages>0?1:0);
  status.textContent=!summary.eligible?'Notifications aren’t available in this sample view.':
    count===0?'No unread alerts are shown.':count+' unread '+(count===1?'alert':'alerts');
  slot.replaceChildren(status);
  if(summary.unreadMessages){
    const archived=summary.archivedUnreadMessages??0;
    const message=make('p',summary.unreadMessages+' unread '+(summary.unreadMessages===1?'conversation':'conversations')+
      (archived?' · '+archived+' archived.':' in Inbox.'));
    const link=Object.assign(make('a','Open Inbox'),{href:'#inbox'});
    link.addEventListener('click',openInbox);
    slot.append(message,link);
    if(archived){
      const archiveLink=Object.assign(make('a','Open Archived'),{href:'#inbox-archived'});
      archiveLink.addEventListener('click',openInbox);
      slot.append(d.createTextNode(' · '),archiveLink);
    }
  }
  if(summary.activities.length){
    const list=make('ul');
    for(const notification of summary.activities){
      const item=make('li');
      const link=Object.assign(make('a',notification.label),{href:notification.destination});
      const read=Object.assign(make('button','Mark read'),{type:'button'});
      read.setAttribute('aria-label','Mark read: '+notification.text);
      read.addEventListener('click',()=>markRead(notification.id));
      item.append(make('p',notification.text),link,d.createTextNode(' '),read);
      list.append(item);
    }
    slot.append(list);
  }
}
