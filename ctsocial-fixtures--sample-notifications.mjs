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
    markUnread(view,id,prefs={},activityRows=[]){
      if(!['owner','member'].includes(view)||!visible(view,prefs,activityRows).some(n=>n.id===id))return false;
      return seen.get(view)?.delete(id)??false;
    },
    list(view,inboxThreads,prefs={},activityRows=[]){
      if(!['owner','member'].includes(view))return {activities:[],unreadMessages:0,archivedUnreadMessages:0,eligible:false};
      const unread=prefs.messageAlerts===false?[]:inboxThreads.filter(t=>t.unread&&!t.muted);
      return {
        eligible:true,
        activities:visible(view,prefs,activityRows).map(n=>({...n,unread:unseen(view,n.id)})),
        unreadMessages:unread.length,archivedUnreadMessages:unread.filter(t=>t.archived).length
      };
    },
    markRead(view,id,prefs={},activityRows=[]){
      if(!['owner','member'].includes(view)||!visible(view,prefs,activityRows).some(n=>n.id===id)||!unseen(view,id))return false;
      if(!seen.has(view))seen.set(view,new Set());
      seen.get(view).add(id);return true;
    },
    markActivityRead(view,prefs={},activityRows=[]){
      if(!['owner','member'].includes(view))return 0;
      const ids=visible(view,prefs,activityRows).map(n=>n.id).filter(id=>unseen(view,id));
      if(!ids.length)return 0;
      if(!seen.has(view))seen.set(view,new Set());
      for(const id of ids)seen.get(view).add(id);
      return new Set(ids).size;
    }
  };
}
export function renderSampleNotifications(slot,summary,{openInbox,openActivity,markRead,markUnread,markActivityRead,activityFilter='unread',setActivityFilter,feedback=''}){
  const d=slot.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const status=make('p');
  status.setAttribute('role','status');
  const unreadActivity=summary.activities.filter(n=>n.unread);
  const count=unreadActivity.length+(summary.unreadMessages>0?1:0);
  status.textContent=!summary.eligible?'Notifications aren’t available in this sample view.':
    count===0?'No unread alerts are shown.':count+' unread '+(count===1?'alert':'alerts');
  if(feedback)status.textContent=feedback+' '+status.textContent;
  slot.replaceChildren(status);
  if(summary.unreadMessages){
    const messages=make('section');messages.setAttribute('aria-labelledby','notice-inbox-heading');
    const heading=make('h3','Inbox alerts');heading.id='notice-inbox-heading';
    const links=make('div');links.className='sample-notice-actions';
    const archived=summary.archivedUnreadMessages??0;
    const message=make('p',summary.unreadMessages+' unread '+(summary.unreadMessages===1?'conversation':'conversations')+
      (archived?' · '+archived+' archived.':' in Inbox.'));
    const link=Object.assign(make('a','Open Inbox'),{href:'#inbox'});
    link.addEventListener('click',openInbox);
    links.append(link);
    if(archived){
      const archiveLink=Object.assign(make('a','Open Archived'),{href:'#inbox-archived'});
      archiveLink.addEventListener('click',openInbox);
      links.append(archiveLink);
    }
    messages.append(heading,message,links);slot.append(messages);
  }
  if(summary.activities.length){
    const activity=make('section');activity.setAttribute('aria-labelledby','notice-activity-heading');
    const heading=make('h3','Community activity');heading.id='notice-activity-heading';
    slot.append(activity);
    const controls=make('div');controls.setAttribute('role','group');controls.setAttribute('aria-label','Community activity filter');
    for(const [mode,label] of [['unread','Unread'],['all','All']]){
      const button=Object.assign(make('button',label),{type:'button'});
      button.dataset.activityFilter=mode;button.setAttribute('aria-pressed',String(mode===activityFilter));
      button.onclick=()=>setActivityFilter?.(mode);
      controls.append(button);
    }
    controls.className='sample-notice-actions';activity.append(heading,controls);
    if(unreadActivity.length){
      const markAll=Object.assign(make('button','Mark all activity read'),{type:'button'});
      markAll.addEventListener('click',markActivityRead);
      const bulk=make('div');bulk.className='sample-notice-bulk';
      bulk.append(markAll,make('p','This won’t mark Inbox conversations as read.'));activity.append(bulk);
    }
    const rows=activityFilter==='all'?summary.activities:unreadActivity;
    if(!rows.length){activity.append(make('p','No unread community activity.'));return;}
    const list=make('ul');list.setAttribute('aria-label','Community activity');
    for(const notification of rows){
      const item=make('li');
      const link=Object.assign(make('a',notification.label),{href:notification.destination});
      link.dataset.sampleActivityId=notification.id;
      if(openActivity)link.addEventListener('click',event=>openActivity(event,notification.id));
      const read=Object.assign(make('button','Mark read'),{type:'button'});
      read.setAttribute('aria-label','Mark read: '+notification.text);
      read.dataset.sampleMarkRead=notification.id;
      read.addEventListener('click',()=>markRead(notification.id));
      const actions=make('div');actions.className='sample-notice-actions';actions.append(link);
      item.append(make('p',notification.text),actions);
      if(notification.unread)actions.append(read);
      else{
        const unread=Object.assign(make('button','Mark unread'),{type:'button'});
        unread.setAttribute('aria-label','Mark unread: '+notification.text);
        unread.addEventListener('click',()=>markUnread(notification.id));
        actions.append(make('small','Read'),unread);
      }
      list.append(item);
    }
    activity.append(list);
  }
}
