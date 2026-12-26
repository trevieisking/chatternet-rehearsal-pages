// Offline examples. The already-eligible Group result is the access boundary.
const gameNight='55555555-5555-4555-8555-555555555555';
const nightWatch='44444444-4444-4444-8444-444444444444';
const eventExamples=[
  {id:'sample-community-welcome',title:'Community Welcome',start:'2026-12-18T18:30:00Z',location:'Online · sample meeting',groupId:null,description:'A relaxed introduction for people exploring the community.'},
  {id:'sample-coop-evening',title:'Co-op Game Evening',start:'2026-12-19T19:00:00Z',location:'Online · sample games room',groupId:gameNight,description:'Bring a favourite co-op game to share with Game Night.'},
  {id:'sample-night-walk',title:'Night Watch Winter Walk',start:'2026-12-20T17:15:00Z',location:'Fictional meeting point · lantern gate',groupId:nightWatch,description:'A short evening walk for the Night Watch group.'}
];
export function sampleEventsRoute(hash){
  if(hash==='#events')return {kind:'events'};
  if(!hash.startsWith('#event='))return null;
  const match=/^#event=(sample-(?:[a-z-]+|hosted-event-[1-9][0-9]*))(&from=home)?$/.exec(hash);
  return {kind:'event',id:match?.[1]??null,from:match?.[2]?'home':undefined};
}
// RFC 5545 text escaping and UTF-8 line folding. No provider is contacted.
const calendarText=value=>String(value??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/([,;])/g,'\\$1');
function foldCalendarLine(line){
  const encoder=new TextEncoder();
  const rows=[];
  let part='',bytes=0;
  for(const char of line){
    const size=encoder.encode(char).length;
    if(bytes+size>75){rows.push(part);part=' ';bytes=1;}
    part+=char;bytes+=size;
  }
  rows.push(part);return rows.join('\r\n');
}
function sampleEventCalendar(item,now){
  const stamp=date=>new Date(date).toISOString().replace(/[-:]|\.\d{3}/g,'');
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Chatterfriends//Chatternet Preview//EN','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT','UID:'+item.id+(item.hosted&&item.groupId?'-'+item.groupId:'')+'@chatternet-preview.invalid','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(item.start),
    ...(item.end?['DTEND:'+stamp(item.end)]:[]),...(item.hosted?['SEQUENCE:'+item.revision]:[]),
    'SUMMARY:'+calendarText(item.title),'LOCATION:'+calendarText(item.location),'DESCRIPTION:'+calendarText(item.description),
    ...((item.groupId||item.audience==='only-me')?['CLASS:PRIVATE']:[]),'END:VEVENT','END:VCALENDAR'
  ].map(foldCalendarLine).join('\r\n')+'\r\n';
}
export function makeSampleEvents(memberships=()=>new Set(),now=()=>new Date(),canReadHost=()=>true,group=null){
  const going=new Map(),hosted=new Map();let next=0;
  const rsvps=view=>{if(!going.has(view))going.set(view,new Set());return going.get(view);};
  const eventText=(value,max)=>typeof value==='string'&&value.trim().length<=max?value.trim():'';
  function parseUTC(value){
    if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))return null;
    const date=new Date(value+':00Z');
    return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,16)===value?date.toISOString():null;
  }
  function setup(input){
    const title=eventText(input?.title,100),location=eventText(input?.location,140),description=eventText(input?.description,1200);
    const start=parseUTC(input?.start),end=input?.end?parseUTC(input.end):null;
    if(!title||!start||(input?.end&&(!end||end<=start))||typeof input?.location!=='string'||input.location.trim().length>140||
       typeof input?.description!=='string'||input.description.trim().length>1200)return null;
    const raw=input?.capacity??'';
    if(typeof raw!=='string'||(raw&&!/^[1-9][0-9]{0,2}$/.test(raw)))return null;
    return {title,location,description,start,end,capacity:raw?Number(raw):null};
  }
  const isParticipant=view=>group?group.canAccess(view):['owner','member'].includes(view);
  const groupFor=(result,id)=>result?.state==='ready'?result.groups.find(g=>g.id===id):null;
  const canHost=(view,result)=>result?.state==='ready'&&isParticipant(view)&&(!group||group.canManage(view));
  const canSeeHosted=(view,row)=>isParticipant(view)&&(row.host===view||((row.audience==='community'||row.audience==='group')&&canReadHost(view,row.host)));
  function countRSVP(row){return [...going].filter(([view,items])=>canSeeHosted(view,row)&&items.has(row.id)).length;}
  function list(result,view){
    if(result?.state!=='ready')return [];
    const examples=(group?[]:eventExamples).flatMap(event=>{
      const group=groupFor(result,event.groupId);
      return event.groupId&&!group?[]:[{...event,groupName:group?.name??null}];
    });
    const created=[...hosted.values()].filter(row=>canSeeHosted(view,row)).map(row=>{
      const {host,...item}=row;
      return {...item,owned:host===view,count:countRSVP(row)};
    });
    return [...examples,...created].sort((a,b)=>a.start.localeCompare(b.start));
  }
  const event=(result,id,view)=>list(result,view).find(x=>x.id===id)??null;
  function create(view,result,input){
    if(group?.canWrite&&!group.canWrite(view))return null;
    if(!canHost(view,result)||(!group&&!['only-me','community'].includes(input?.audience))||[...hosted.values()].filter(row=>row.host===view).length>=30)return null;
    const fields=setup(input);if(!fields)return null;
    const id=group?group.nextId():'sample-hosted-event-'+(++next);
    hosted.set(id,{...fields,id,host:view,audience:group?'group':input.audience,hosted:true,groupId:group?.id??null,cancelled:false,revision:0,scheduleChanged:false});
    return id;
  }
  function update(view,result,id,input){
    if(group?.canWrite&&!group.canWrite(view))return false;
    const row=hosted.get(id);
    if(!canHost(view,result)||row?.host!==view||row.cancelled)return false;
    const fields=setup(input);
    if(!fields||(fields.capacity!==null&&fields.capacity<countRSVP(row)))return false;
    const scheduleChanged=row.start!==fields.start||row.end!==fields.end||row.location!==fields.location;
    Object.assign(row,fields,{scheduleChanged:row.scheduleChanged||scheduleChanged,revision:row.revision+1});return true;
  }
  function cancel(view,result,id){
    const row=hosted.get(id);
    if(!canHost(view,result)||row?.host!==view||row.cancelled)return false;
    row.cancelled=true;row.revision++;return true;
  }
  function canRespond(view,result,id){
    const item=event(result,id,view);
    return !!(isParticipant(view)&&item&&!item.cancelled&&(Boolean(group)||!item.groupId||memberships(view).has(item.groupId)));
  }
  return {
    list,event,canRespond,isParticipant,canHost,create,update,cancel,
    forgetGroupRSVPs(view){return Boolean(group&&going.delete(view));},
    calendar(view,result,id){
      const selected=view==='signedOut'?null:event(result,id,view);
      return selected&&!selected.cancelled?sampleEventCalendar(selected,now()):null;
    },
    going(view,result,id){return !!(canRespond(view,result,id)&&rsvps(view).has(id));},
    toggle(view,result,id){
      if(!canRespond(view,result,id))return null;
      if(rsvps(view).has(id)){rsvps(view).delete(id);return false;}
      const item=event(result,id,view);
      if(item.capacity&&item.count>=item.capacity)return null;
      rsvps(view).add(id);return true;
    }
  };
}

export function sampleEventTimeFormatter(clock='24'){
  const dateOptions={weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:clock==='12'?'h12':'h23'};
  const localFormat=new Intl.DateTimeFormat('en-GB',{...dateOptions,timeZoneName:'longOffset'});
  const utcFormat=new Intl.DateTimeFormat('en-GB',{...dateOptions,timeZone:'UTC'});
  return (start,utc=false)=>{
    const instant=new Date(start);
    return utc?utcFormat.format(instant)+' UTC':localFormat.formatToParts(instant).map(({type,value})=>
      type==='timeZoneName'?(value==='GMT'?'UTC+00:00':value.replace(/^GMT/,'UTC')):value).join('');
  };
}

export function renderSampleEvents(target,state,result,route,{view,clock='24',onSelect=()=>{},restoreId=null,eventFilters=null,current=()=>({view,result}),groupScope=null,groupName=null,calendarEnabled=true,hyperlocalBack=null}={}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const link=(label,href)=>Object.assign(make('a',label),{href,className:'community-back'});
  const heading=(label)=>Object.assign(make('h2',label),{tabIndex:-1});
  const labelEventTime=sampleEventTimeFormatter(clock);
  function dateLine(event,utc=false){
    return Object.assign(make('time',labelEventTime(event.start,utc)),{dateTime:event.start});
  }
  function appendAvailability(row,event){
    if(event.cancelled||!Number.isInteger(event.capacity)||event.capacity<1||!Number.isInteger(event.count))return;
    const count=Math.max(0,event.capacity-event.count);
    const capacity=make('p',count===0?'Full':count===1?'1 place left':count+' places left');
    capacity.className='status';
    row.append(capacity);
  }
  const screen=make('section');screen.className='card';
  const eventsHome=groupScope?'#group-section='+groupScope+'&events':'#events';
  const entryHref=id=>groupScope?eventsHome+'&'+id:'#event='+id;
  const addFeedBack=()=>{if(!groupScope)screen.append(link('Back to Feed','#feed'));};
  function editor(item=null){
    const host=make('div'),details=make('dialog'),label=item?'Edit event':'Create an event';details.className='feed-post-overlay questionnaire-overlay';details.setAttribute('aria-label',label);
    const launch=Object.assign(make('button',label),{type:'button'});launch.setAttribute('aria-haspopup','dialog');details.append(make('h2',label));
    if(groupScope){
      const scopeNote=make('p','');
      scopeNote.append(make('strong',groupName??'This group'),doc.createTextNode(' · Active group members only'));
      details.append(scopeNote);
    }
    const form=make('form');form.className='profile-builder-field';
    const feedback=make('p');feedback.setAttribute('role','status');
    const field=(labelText,key,type,max,required=false)=>{
      const element=make(type==='textarea'?'textarea':'input');
      element.id='host-event-'+key;
      if(type==='textarea')element.rows=4;else element.type=type;
      element.maxLength=max;element.required=required;
      form.append(Object.assign(make('label',labelText),{htmlFor:element.id}),element);
      return element;
    };
    const title=field('Event title','title','text',100,true);
    const start=field('Starts (UTC)','start','datetime-local',16,true),end=field('Ends (UTC, optional)','end','datetime-local',16);
    const locationField=field('Location (optional)','location','text',140),description=field('Event details (optional)','details','textarea',1200);
    const capacity=field('Maximum attendees (optional)','capacity','text',3);capacity.inputMode='numeric';
    const audience=make('select');audience.id='host-event-audience';
    audience.add(new Option('Only me','only-me'));audience.add(new Option('Chatternet community','community'));
    if(!item&&!groupScope)form.append(Object.assign(make('label','Who can see this event?'),{htmlFor:audience.id}),audience);
    if(item){
      title.value=item.title;start.value=item.start.slice(0,16);end.value=item.end?.slice(0,16)??'';
      locationField.value=item.location;description.value=item.description;capacity.value=item.capacity??'';
      form.append(make('p','Existing RSVPs stay if you edit. Previously downloaded calendar files won’t update automatically.'));
    }else form.append(make('p',groupScope?'All times are UTC. This event stays visible only to active members of this group.':'All times are UTC. Use a place name rather than anyone’s private address in a community event.'));
    const footer=make('div');footer.className='questionnaire-overlay-actions';
    const cancel=Object.assign(make('button','Cancel'),{type:'button'});cancel.onclick=()=>details.close();
    footer.append(cancel,Object.assign(make('button',item?'Save event changes':'Save event'),{type:'submit',className:'primary'}));form.append(feedback,footer);
    const reset=()=>{form.reset();feedback.textContent='';if(item){title.value=item.title;start.value=item.start.slice(0,16);end.value=item.end?.slice(0,16)??'';locationField.value=item.location;description.value=item.description;capacity.value=item.capacity??'';}};
    launch.onclick=()=>{if(target.contains(host)&&!details.open){reset();details.showModal();title.focus({preventScroll:true});}};
    details.onclose=()=>{reset();if(launch.isConnected)launch.focus({preventScroll:true});};
    form.onsubmit=e=>{
      e.preventDefault();if(!target.contains(form)||!details.open)return;
      const live=current();if(live.view!==view)return;
      const values={title:title.value,start:start.value,end:end.value,location:locationField.value,description:description.value,capacity:capacity.value,audience:audience.value};
      if(item){
        if(!state.update(view,live.result,item.id,values)){feedback.textContent='Check the date, times and capacity. Capacity cannot be below existing RSVPs.';return;}
        details.close();renderSampleEvents(target,state,live.result,route,{view,clock,onSelect,restoreId,current,groupScope,groupName,eventFilters,calendarEnabled,hyperlocalBack});
        const saved=target.querySelector('[data-event-update-note]');if(saved)saved.textContent='Event changes saved.';
      }else{
        const id=state.create(view,live.result,values);
        if(!id){feedback.textContent='Check the title, dates and capacity. The end must be after the start.';return;}
        details.close();onSelect(id);doc.location.hash=entryHref(id);
      }
    };
    details.append(form);host.append(launch,details);return host;
  }
  if(route.kind==='event'){
    const item=state.event(result,route.id,view);
    screen.append(heading(item?.title??'Event unavailable'));
    if(!item)screen.append(make('p','This event is not available in this sample view.'));
    else{
      const when=make('p');when.append(dateLine(item));
      if(item.end)when.append(doc.createTextNode(' to '),dateLine({start:item.end}));
      const utcWhen=make('p','UTC reference: ');utcWhen.append(dateLine(item,true));
      if(item.end)utcWhen.append(doc.createTextNode(' to '),dateLine({start:item.end},true));
      screen.append(when,utcWhen);
      if(item.location)screen.append(make('p',item.location));
      if(item.description)screen.append(make('p',item.description));
      if(item.hosted){
        const notes=make('p');notes.dataset.eventUpdateNote='';notes.setAttribute('role','status');
        screen.append(make('p',item.audience==='group'?'Group members only':item.audience==='only-me'?'Only me':'Chatternet community'),notes);
        if(item.cancelled)screen.append(make('p','Event cancelled. RSVPs and new calendar downloads are closed.'));
        else{
          if(item.scheduleChanged)screen.append(make('p','Time or location changed. If you saved a calendar copy, check the current details here.'));
          screen.append(make('p',item.count+' going'+(item.capacity?' · '+item.capacity+(item.capacity===1?' place':' places'):'')+'.'));
        }
        if(item.owned&&!item.cancelled){
          screen.append(editor(item));
          const controls=make('div'),cancel=Object.assign(make('button','Cancel event'),{type:'button'});
          cancel.onclick=()=>{
            if(!target.contains(controls))return;
            const dialog=make('dialog');dialog.className='feed-post-overlay questionnaire-overlay';dialog.setAttribute('aria-label','Cancel event');
            const footer=make('div');footer.className='questionnaire-overlay-actions';
            const confirm=Object.assign(make('button','Confirm event cancellation'),{type:'button'}),keep=Object.assign(make('button','Keep event'),{type:'button'});
            keep.onclick=()=>dialog.close();
            dialog.onclose=()=>{dialog.remove();if(cancel.isConnected)cancel.focus({preventScroll:true});};
            confirm.onclick=()=>{
              const live=current();
              if(dialog.open&&target.contains(controls)&&live.view===view&&state.cancel(view,live.result,item.id)){
                dialog.close();renderSampleEvents(target,state,live.result,route,{view,clock,onSelect,restoreId,current,groupScope,groupName,eventFilters,calendarEnabled,hyperlocalBack});
                target.querySelector('h2')?.focus();
              }
            };
            footer.append(keep,confirm);dialog.append(make('h2','Cancel event'),make('p','Cancel this event? It stays listed as cancelled, but nobody can RSVP or download a new calendar copy.'),footer);controls.append(dialog);dialog.showModal();keep.focus();
          };
          controls.append(cancel);screen.append(controls);
        }
      }
      if(item.groupId&&!groupScope)screen.append(link('Open '+item.groupName,'#group='+item.groupId+'&from=events'));
      const download=Object.assign(make('button','Download calendar file'),{type:'button'});
      const calendarStatus=make('p');calendarStatus.setAttribute('role','status');
      download.onclick=()=>{
        if(!target.contains(screen))return;
        const live=current();
        const payload=live.view===view&&live.calendarEnabled!==false?state.calendar(live.view,live.result,item.id):null;
        if(!payload){calendarStatus.textContent='This event is no longer available.';return;}
        const url=URL.createObjectURL(new Blob([payload],{type:'text/calendar;charset=utf-8'}));
        const anchor=Object.assign(make('a'),{href:url,download:item.id+'.ics'});
        try{screen.append(anchor);anchor.click();calendarStatus.textContent='Calendar file prepared. Import it into your calendar if you want.';}
        finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
      };
      if(!item.cancelled&&calendarEnabled)screen.append(download,calendarStatus);

      const status=make('p');status.setAttribute('role','status');
      const remaining=item.capacity?Math.max(0,item.capacity-item.count):null;
      const alreadyGoing=state.going(view,result,item.id);
      const mayRespond=state.canRespond(view,result,item.id);
      if(mayRespond&&remaining===0&&!alreadyGoing){
        screen.append(make('p','This sample event is full. No new RSVP can be made right now.'));
      }else if(mayRespond){
        if(remaining!==null)screen.append(make('p',remaining===1?'1 place left.':remaining+' places left.'));
        const rsvp=Object.assign(make('button'),{type:'button',className:'primary'});
        function draw(){
          const checked=state.going(view,result,item.id);
          rsvp.textContent='Going';
          rsvp.setAttribute('aria-pressed',String(checked));
          status.textContent=checked?'You’re going in this sample. Press Going again to undo.':'No RSVP yet.';
        }
        rsvp.addEventListener('click',()=>{
          if(!target.contains(screen))return;
          const live=current();if(live.view!==view)return;
          if(state.toggle(view,live.result,item.id)!==null){
            if(item.hosted){renderSampleEvents(target,state,live.result,route,{view,clock,onSelect,restoreId,current,groupScope,groupName,eventFilters,calendarEnabled,hyperlocalBack});target.querySelector('button[aria-pressed]')?.focus();}
            else draw();
          }else status.textContent='No space available for a new RSVP.';
        });
        draw();
        const actions=make('div');actions.className='row';actions.append(rsvp);
        screen.append(actions,status,make('p','Sample RSVP only. Nothing is sent or saved after refresh.'));
      }else if(item.cancelled){}
      else if(item.groupId&&state.isParticipant(view))screen.append(make('p','Join '+item.groupName+' to RSVP.'));
      else screen.append(make('p','RSVP is unavailable in this sample view.'));
    }
    if(item&&!groupScope&&hyperlocalBack)screen.append(link('Back to Hyperlocal',hyperlocalBack));
    screen.append(link(groupScope?'Back to group events':route.from==='home'?'Back to Home':'Back to Events',route.from==='home'&&!groupScope?'#home':eventsHome));
    if(route.from!=='home')addFeedBack();
    target.replaceChildren(screen);
    return null;
  }
  if(!groupScope)screen.append(heading('Events'));
  screen.append(make('p',groupScope?'Events for this group. Times are shown in your local time.':'Browse sample community and group events. Times are shown in your local time.'));
  let focus=null;
  const rows=state.list(result,view);
  if(state.canHost(view,result))screen.append(editor());
  if(eventFilters&&result.state==='ready'){
    const list=make('ul'),count=make('p');
    count.setAttribute('role','status');
    list.setAttribute('aria-label','Matching events');
    const search=Object.assign(make('input'),{type:'search',id:'event-search',maxLength:100,value:eventFilters.query});
    const label=Object.assign(make('label','Find an event'),{htmlFor:search.id});
    const scope=Object.assign(make('select'),{id:'event-scope'});
    for(const [value,name] of [['all','All events'],['going','I’m going'],['hosted','I’m hosting']])scope.add(new Option(name,value));
    scope.value=eventFilters.scope;
    const from=Object.assign(make('input'),{type:'date',id:'event-from',value:eventFilters.from??''});
    const through=Object.assign(make('input'),{type:'date',id:'event-through',value:eventFilters.through??''});
    const dateKey=instant=>{
      const local=new Date(instant);
      return [String(local.getFullYear()).padStart(4,'0'),String(local.getMonth()+1).padStart(2,'0'),String(local.getDate()).padStart(2,'0')].join('-');
    };
    const clear=Object.assign(make('button','Clear event filters'),{type:'button'});
    const dates=make('details');dates.className='event-date-range';
    const datesSummary=make('summary','Date range');
    dates.open=Boolean(from.value||through.value);
    function draw(){
      datesSummary.textContent=from.value||through.value?'Date range (active)':'Date range';
      const query=search.value.trim().toLocaleLowerCase('en-GB');
      const invalid=Boolean(from.value&&through.value&&from.value>through.value);
      from.setAttribute('aria-invalid',String(invalid));through.setAttribute('aria-invalid',String(invalid));
      if(invalid){
        list.replaceChildren();count.textContent='Choose an end date on or after the start date.';return;
      }
      const matched=rows.filter(item=>
        (!from.value||dateKey(item.start)>=from.value)&&(!through.value||dateKey(item.start)<=through.value)&&
        (scope.value==='all'||(scope.value==='going'&&state.going(view,result,item.id))||(scope.value==='hosted'&&item.owned))&&
        [item.title,item.groupName,item.location].some(text=>text?.toLocaleLowerCase('en-GB').includes(query)));
      list.replaceChildren();
      count.textContent=matched.length===0?'No matching events.':matched.length===1?'1 event shown.':matched.length+' events shown.';
      for(const item of matched){
        const row=make('li'),entry=link(item.title,entryHref(item.id));
        entry.addEventListener('click',()=>onSelect(item.id));if(restoreId===item.id)focus=entry;
        const detail=make('p');detail.append(dateLine(item),doc.createTextNode((item.location?' · '+item.location:'')+(item.cancelled?' · Cancelled':item.audience==='only-me'?' · Only me':'')));
        row.append(entry,detail);appendAvailability(row,item);
        if(state.going(view,result,item.id))row.append(make('p','You’re going in this sample.'));
        list.append(row);
      }
    }
    const controls=make('div');controls.className='profile-builder-field';controls.setAttribute('role','group');controls.setAttribute('aria-label','Filter events');
    const dateHint=Object.assign(make('p','Date filters use your local time and include both dates.'),{id:'event-date-help'});
    const fromLabel=Object.assign(make('label','From date'),{htmlFor:from.id});
    const throughLabel=Object.assign(make('label','Through date'),{htmlFor:through.id});
    from.setAttribute('aria-describedby',dateHint.id);through.setAttribute('aria-describedby',dateHint.id);
    const dateFields=make('div');dateFields.className='event-date-fields';
    for(const [inputLabel,input] of [[fromLabel,from],[throughLabel,through]]){
      const field=make('div');field.append(inputLabel,input);dateFields.append(field);
    }
    dates.append(datesSummary,dateHint,dateFields);
    dates.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&dates.open){event.preventDefault();event.stopPropagation();dates.open=false;datesSummary.focus();}
    });
    const dialog=make('dialog');dialog.className='feed-post-overlay questionnaire-overlay';dialog.setAttribute('aria-label','Filter events');
    const filter=Object.assign(make('button','Filter events'),{type:'button'});filter.setAttribute('aria-haspopup','dialog');
    const filterForm=make('form');filterForm.className='profile-builder-field';
    const filterFeedback=make('p');filterFeedback.setAttribute('role','status');
    const footer=make('div');footer.className='questionnaire-overlay-actions';
    const cancel=Object.assign(make('button','Cancel'),{type:'button'}),apply=Object.assign(make('button','Apply filters'),{type:'submit'});
    const reset=()=>{search.value=eventFilters.query;scope.value=eventFilters.scope;from.value=eventFilters.from??'';through.value=eventFilters.through??'';dates.open=Boolean(from.value||through.value);filterFeedback.textContent='';};
    filter.onclick=()=>{if(!dialog.open&&target.contains(screen)){reset();dialog.showModal();search.focus();}};
    cancel.onclick=()=>dialog.close();dialog.onclose=()=>{reset();if(filter.isConnected)filter.focus({preventScroll:true});};
    const update=()=>{Object.assign(eventFilters,{query:search.value,scope:scope.value,from:from.value,through:through.value});draw();filter.textContent=eventFilters.query||eventFilters.scope!=='all'||eventFilters.from||eventFilters.through?'Filter events (active)':'Filter events';};
    clear.onclick=()=>{search.value=from.value=through.value='';scope.value='all';dates.open=false;update();dialog.close();};
    filterForm.onsubmit=e=>{e.preventDefault();if(!dialog.open)return;if(from.value&&through.value&&from.value>through.value){filterFeedback.textContent='Choose an end date on or after the start date.';through.focus();return;}update();dialog.close();};
    controls.append(label,search,Object.assign(make('label','Events to show'),{htmlFor:scope.id}),scope,dates,filterFeedback);
    footer.append(clear,cancel,apply);filterForm.append(controls,footer);dialog.append(make('h2','Filter events'),filterForm);
    update();screen.append(filter,dialog,count,list);addFeedBack();target.replaceChildren(screen);return focus;
  }
  const own=rows.filter(row=>row.owned);
  if(own.length){
    const mine=make('details');mine.className='event-host-editor';
    mine.append(make('summary','My events ('+own.length+')'));
    const list=make('ul');
    for(const item of own){
      const line=make('li'),entry=link(item.title,entryHref(item.id));
      entry.addEventListener('click',()=>onSelect(item.id));line.append(entry,doc.createTextNode(' · '),dateLine(item),doc.createTextNode(item.cancelled?' · Cancelled':''));list.append(line);
    }
    mine.append(list);screen.append(mine);
  }
  if(result.state!=='ready')screen.append(make('p','Events are unavailable in this sample view.'));
  else if(!rows.length)screen.append(make('p','No events to show.'));
  else{
    const list=make('ul');
    for(const item of rows){
      const row=make('li');
      const entry=link(item.title,entryHref(item.id));
      entry.addEventListener('click',()=>onSelect(item.id));
      if(restoreId===item.id)focus=entry;
      const detail=make('p');detail.append(dateLine(item),doc.createTextNode((item.location?' · '+item.location:'')+(item.cancelled?' · Cancelled':item.audience==='only-me'?' · Only me':'')));
      row.append(entry,detail);appendAvailability(row,item);
      if(state.going(view,result,item.id))row.append(make('p','You’re going in this sample.'));
      list.append(row);
    }
    screen.append(list);
  }
  addFeedBack();
  target.replaceChildren(screen);
  return focus;
}

export function appendSampleGroupEvents(panel,events,result,group){
  const doc=panel.ownerDocument;
  const rows=events.list(result).filter(x=>x.groupId===group.id);
  if(!rows.length)return;
  const h=doc.createElement('h3');h.textContent='Group events';
  const list=doc.createElement('ul');
  for(const item of rows){
    const a=Object.assign(doc.createElement('a'),{href:'#event='+item.id,textContent:item.title});
    const li=doc.createElement('li');li.append(a);list.append(li);
  }
  panel.append(h,list);
}
