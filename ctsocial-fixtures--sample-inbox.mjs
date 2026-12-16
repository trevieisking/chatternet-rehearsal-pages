import {sampleMediaArt} from './ctsocial-fixtures--sample-media-art.mjs';
import {readBlogImage} from './ctsocial-fixtures--sample-blogs.mjs';
import {makeSampleInboxRecorder} from './ctsocial-fixtures--sample-inbox-recorder.mjs';
import {sampleInboxVoice} from './ctsocial-fixtures--sample-inbox-voice.mjs';
// Fictional Inbox: exact thread and per-view scope. No other data or transport.
const inboxThreads={
  'sample-thread-art':{peerId:'sample-robin-art',title:'Robin Vale',context:'Art Club',messages:[{id:'sample-art-message-1',from:'Robin Vale',text:'I found the perfect purple for the community poster.',sentAt:'2026-12-10T18:42:00Z'},{id:'sample-art-message-2',from:'Robin Vale',voiceId:sampleInboxVoice.id,transcript:sampleInboxVoice.transcript,sentAt:'2026-12-11T09:15:00Z'}]},
  'sample-thread-walk':{peerId:'sample-robin-walk',title:'Robin Vale',context:'Walking Club',messages:[{id:'sample-walk-message-1',from:'Robin Vale',text:'Shall we try the woodland trail next Saturday?',sentAt:'2026-12-11T17:25:00Z'}]}
};
const inboxScope={owner:['sample-thread-art','sample-thread-walk'],member:['sample-thread-art']};
export function sampleInboxRoute(hash){
  if(hash==='#messages')hash='#inbox';
  else hash=hash.replace(/&mode=page$/,'');
  if(hash==='#inbox')return {kind:'list'};
  if(hash==='#inbox-drafts')return {kind:'list',draftsOnly:true};
  if(hash==='#inbox-unread')return {kind:'list',unreadOnly:true};
  if(hash==='#inbox-archived')return {kind:'list',archived:true};
  if(hash==='#inbox-starred')return {kind:'starred'};
  if(hash==='#outbox')return {kind:'outbox'};
  if(!hash.startsWith('#inbox='))return null;
  const match=/^#inbox=(sample-thread-[a-z]+)(?:&from=(outbox|unread|starred|drafts))?(?:&message=(sample-reply-[1-9][0-9]{0,5}))?$/.exec(hash);
  if(!match||(match[3]&&match[2]!=='outbox'))return {kind:'thread',id:null};
  const route={kind:'thread',id:match[1]};
  if(match[2])route.from=match[2];
  if(match[3])route.messageId=match[3];
  return route;
}
const maxDraftAudio=10*1024*1024;
const editWindowMs=15*60*1000;
const maxReplyText=10_000;
const sampleAttachmentDrafts=Object.freeze({
  video:Object.freeze({kind:'video',id:'sample-video-garden',name:'Community garden sample video'}),
  document:Object.freeze({kind:'document',id:'sample-art-agenda',name:'Sample Art Club agenda.txt'})
});
const gardenPhoto=Object.freeze({src:sampleMediaArt['sample-photo-garden'],alt:'Fictional garden picture with purple flowers.'});
async function checkedDraftAudio(file){
  if(!(file instanceof Blob)||file.size<12||file.size>maxDraftAudio)return null;
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const bits=(start,end)=>String.fromCharCode(...bytes.slice(start,end));
  if(bits(0,4)==='RIFF'&&bits(8,12)==='WAVE')return 'audio/wav';
  if(bits(0,3)==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224&&(bytes[1]&6)===2))return 'audio/mpeg';
  return null;
}
function inboxSearchTerms(value){
  return (typeof value==='string'?value:'').trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function matchesInboxConversation(title,context,query){
  const label=(title+' '+context).toLowerCase();
  return inboxSearchTerms(query).every(term=>label.includes(term));
}

export function matchesInboxMessage(message,query){
  const terms=inboxSearchTerms(query);
  if(!terms.length)return true;
  if(message?.voiceId||typeof message?.text!=='string')return false;
  const text=message.text.toLowerCase();
  return terms.every(term=>text.includes(term));
}

export function inboxAudioTime(seconds){
  if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0)return null;
  const total=Math.floor(seconds);
  return Math.floor(total/60)+':'+String(total%60).padStart(2,'0');
}

const inboxDayFormat=new Intl.DateTimeFormat('en-GB',{
  weekday:'long',day:'numeric',month:'long',year:'numeric'
});
export function inboxMessageDay(sentAt){
  const date=new Date(sentAt??NaN);
  if(!Number.isFinite(date.getTime()))return null;
  return String(date.getFullYear()).padStart(4,'0')+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
}
const inboxDateFormats=Object.fromEntries(['12','24'].map(clock=>[clock,new Intl.DateTimeFormat('en-GB',{
  day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',
  hourCycle:clock==='12'?'h12':'h23',timeZoneName:'short'
})]));

function latestMessageInstant(thread){
  return thread.messages.reduce((latest,message)=>{
    const instant=Date.parse(message.sentAt);
    return Number.isFinite(instant)?Math.max(latest,instant):latest;
  },-Infinity);
}
function inboxOrder(a,b){
  if(a.pinned!==b.pinned)return Number(b.pinned)-Number(a.pinned);
  if(a.pinned)return 0;
  const aTime=latestMessageInstant(a),bTime=latestMessageInstant(b);
  return aTime===bTime?(a.id<b.id?-1:a.id>b.id?1:0):bTime-aTime;
}

export function makeSampleInbox(safety,{now=()=>Date.now()}={}){
  const unread={owner:new Set(inboxScope.owner),member:new Set(inboxScope.member)};
  const replies=new Map(),drafts=new Map(),audioDrafts=new Map(),photoDrafts=new Map(),attachmentDrafts=new Map(),replyTargets=new Map(),reactions=new Map(),recordings=new Map();
  const pinned={owner:new Set(),member:new Set()};
  const starred={owner:new Set(),member:new Set()};
  const archived={owner:new Set(),member:new Set()};let messageSeq=0;
  const authorized=(view,id)=>Object.hasOwn(inboxScope,view)&&inboxScope[view].includes(id)&&(!safety||safety.canOpenThread(view,inboxThreads[id].peerId));
  const counterpartId=(view,id)=>view==='member'?'sample-meadow':inboxThreads[id].peerId;
  function editable(view,id,messageId){
    if(view!=='owner'||!authorized(view,id))return null;
    const message=replies.get(id)?.find(row=>row.id===messageId);
    const elapsed=now()-Date.parse(message?.sentAt);
    return message&&!message.photo&&!message.voiceId&&elapsed>=0&&elapsed<=editWindowMs?message:null;
  }
  const hasDraft=(view,id)=>view==='owner'&&authorized(view,id)&&(Boolean(drafts.get(id)?.trim())||audioDrafts.has(id)||photoDrafts.has(id)||attachmentDrafts.has(id));
  function setSampleDraftAttachment(view,id,kind){
    if(view!=='owner'||!authorized(view,id)||!Object.hasOwn(sampleAttachmentDrafts,kind)||
      attachmentDrafts.has(id)||audioDrafts.has(id)||photoDrafts.has(id))return false;
    attachmentDrafts.set(id,sampleAttachmentDrafts[kind]);return true;
  }
  function removeDraftAttachment(view,id,kind){
    return view==='owner'&&authorized(view,id)&&attachmentDrafts.get(id)?.kind===kind&&attachmentDrafts.delete(id);
  }
  function thread(view,id){
    if(!authorized(view,id))return null;
    const {peerId,...row}=inboxThreads[id],copy={...row,id,muted:safety?.isMuted(view,counterpartId(view,id))??false,unread:unread[view].has(id),archived:archived[view].has(id),
      pinned:!archived[view].has(id)&&pinned[view].has(id),
      messages:[...row.messages,...(replies.get(id)??[]).filter(message=>view==='owner'||!message.localVoice)].map(({seq,...m})=>({...m}))};
    if(view==='member'){
      copy.title='Meadow Finch';
      copy.messages=copy.messages.map(m=>({...m,from:m.from==='Robin Vale'?'You':'Meadow Finch'}));
    }
    return copy;
  }
  return {
    dock(view){
      if(!Object.hasOwn(inboxScope,view))return [];
      return inboxScope[view].filter(id=>authorized(view,id)&&!archived[view].has(id)).map(id=>{
        const row=inboxThreads[id],peerId=counterpartId(view,id);
        return {id,peerId,title:view==='member'?'Meadow Finch':row.title,context:row.context,unread:unread[view].has(id),
          friend:id==='sample-thread-art'&&(safety?.stillFriends(view,peerId)??true)};
      });
    },
    hasSentReply(view,id,messageId){
      return view==='owner'&&authorized(view,id)&&Boolean(replies.get(id)?.some(message=>message.id===messageId));
    },
    outbox(view){
      if(view!=='owner')return [];
      return [...replies].filter(([id])=>authorized(view,id)).flatMap(([id,messages])=>
        messages.map(message=>({id,messageId:message.id,title:inboxThreads[id].title,context:inboxThreads[id].context,text:message.photo?'Sample photo':message.text,seq:message.seq,sentAt:message.sentAt,edited:message.edited===true})))
        .sort((a,b)=>b.seq-a.seq);
    },
    profileForThread(view,id){
      if(!authorized(view,id))return null;
      const peer=counterpartId(view,id);
      return (safety?.canOpenProfile?.(view,peer)??true)?peer:null;
    },
    threadForProfile(view,profileId){
      if(!Object.hasOwn(inboxScope,view)||!profileId||
         (safety&&!safety.canOpenProfile(view,profileId)))return null;
      const matches=inboxScope[view].filter(id=>{
        const counterpart=counterpartId(view,id);
        return counterpart===profileId&&authorized(view,id);
      });
      return matches.length===1?matches[0]:null;
    },
    canArchive(view){return Object.hasOwn(inboxScope,view);},
    list(view,{showArchived=false,all=false,unreadOnly=false,draftsOnly=false}={}){
      if(!Object.hasOwn(inboxScope,view))return [];
      const rows=inboxScope[view].map(id=>thread(view,id)).filter(t=>t&&(all||t.archived===showArchived)&&(!unreadOnly||t.unread)&&(!draftsOnly||hasDraft(view,t.id)));
      return all||showArchived?rows:rows.sort(inboxOrder);
    },
    archive(view,id,value){
      if(!authorized(view,id)||typeof value!=='boolean'||archived[view].has(id)===value)return false;
      if(value)archived[view].add(id);
      else archived[view].delete(id);
      return true;
    },
    pin(view,id,value){
      if(!authorized(view,id)||archived[view].has(id)||typeof value!=='boolean'||pinned[view].has(id)===value)return false;
      if(value)pinned[view].add(id);
      else pinned[view].delete(id);
      return true;
    },
    canMute(view,id){
      return authorized(view,id)&&typeof safety?.setMute==='function';
    },
    mute(view,id,value){
      return authorized(view,id)&&typeof value==='boolean'&&safety?.setMute?.(view,counterpartId(view,id),value)===true;
    },
    markUnread(view,id){
      if(!authorized(view,id)||archived[view].has(id)||unread[view].has(id))return false;
      unread[view].add(id);
      return true;
    },
    open(view,id){
      if(!authorized(view,id))return null;
      unread[view].delete(id);
      return thread(view,id);
    },
    voiceSource(view,id,voiceId){
      if(!authorized(view,id))return null;
      if(voiceId===sampleInboxVoice.id&&inboxThreads[id].messages.some(row=>row.voiceId===voiceId))return sampleInboxVoice.src;
      const saved=view==='owner'&&recordings.get(voiceId);
      return saved?.thread===id?saved.blob:null;
    },
    samplePhotoSource(view,id,messageId){
      return thread(view,id)?.messages.some(message=>message.id===messageId&&message.photo===true)?{...gardenPhoto}:null;
    },
    addSamplePhoto(view,id){
      if(view!=='owner'||!authorized(view,id)||attachmentDrafts.has(id)||(replies.get(id)?.length??0)>=30)return false;
      const seq=++messageSeq;
      replies.set(id,[...(replies.get(id)??[]),{id:'sample-reply-'+seq,from:'Meadow Finch',text:'',photo:true,seq,sentAt:new Date(now()).toISOString()}]);
      if(authorized('member',id))unread.member.add(id);
      return true;
    },
    draftPhoto(view,id){
      if(view!=='owner'||!authorized(view,id))return null;
      const item=photoDrafts.get(id);
      return item?{...item}:null;
    },
    async setDraftPhoto(view,id,file,stillHere,decode){
      const current=()=>view==='owner'&&authorized(view,id)&&!attachmentDrafts.has(id)&&typeof stillHere==='function'&&stillHere();
      if(!current()||!(file instanceof Blob)||typeof decode!=='function')return false;
      const image=await readBlogImage(file);
      if(!image||!current()||!await decode(image.src)||!current())return false;
      photoDrafts.set(id,{src:image.src,name:typeof file.name==='string'?file.name.slice(0,120):'Draft photo'});
      return true;
    },
    removeDraftPhoto(view,id){return view==='owner'&&authorized(view,id)&&photoDrafts.delete(id);},
    draftAttachment(view,id){
      return view==='owner'&&authorized(view,id)?attachmentDrafts.get(id)??null:null;
    },
    draftVideo(view,id){
      const item=view==='owner'&&authorized(view,id)&&attachmentDrafts.get(id);
      return item?.kind==='video'?item:null;
    },
    setSampleDraftAttachment,
    removeDraftAttachment,
    setSampleDraftVideo(view,id){return setSampleDraftAttachment(view,id,'video');},
    removeDraftVideo(view,id){return removeDraftAttachment(view,id,'video');},
    draftAudio(view,id){
      if(view!=='owner'||!authorized(view,id))return null;
      const item=audioDrafts.get(id);
      return item?{name:item.name,size:item.blob.size,recorded:item.recorded===true}:null;
    },
    draftAudioSource(view,id){
      return view==='owner'&&authorized(view,id)?audioDrafts.get(id)?.blob??null:null;
    },
    async setDraftAudio(view,id,file,stillHere){
      if(view!=='owner'||!authorized(view,id)||attachmentDrafts.has(id)||audioDrafts.get(id)?.recorded)return false;
      const mime=await checkedDraftAudio(file);
      if(!mime||!stillHere()||!authorized(view,id)||attachmentDrafts.has(id)||audioDrafts.get(id)?.recorded)return false;
      const name=typeof file.name==='string'?file.name.slice(0,120):'Audio draft';
      audioDrafts.set(id,{name,blob:file.slice(0,file.size,mime)});
      return true;
    },
    setRecordedDraftAudio(view,id,blob){
      if(view!=='owner'||!authorized(view,id)||audioDrafts.has(id)||attachmentDrafts.has(id)||
         !(blob instanceof Blob)||!blob.size||blob.size>maxDraftAudio||
         !/^(?:audio\/(?:webm|ogg|mp4|wav)|video\/(?:webm|mp4))(?:;|$)/i.test(blob.type))return false;
      audioDrafts.set(id,{name:'Recorded voice note',blob,recorded:true});
      return true;
    },
    addSampleVoiceNote(view,id){
      if(view!=='owner'||!authorized(view,id)||photoDrafts.has(id)||attachmentDrafts.has(id)||(replies.get(id)?.length??0)>=30)return false;
      const item=audioDrafts.get(id);
      if(!item?.recorded||[...recordings.values()].reduce((n,row)=>n+row.blob.size,0)+item.blob.size>maxDraftAudio)return false;
      const replyTo=replyTargets.get(id);
      if(replyTo&&!thread(view,id)?.messages.some(message=>message.id===replyTo))return false;
      const seq=++messageSeq,voiceId='sample-recorded-'+seq;
      recordings.set(voiceId,{thread:id,blob:item.blob});
      replies.set(id,[...(replies.get(id)??[]),{id:'sample-reply-'+seq,from:'Meadow Finch',text:'Voice note (preview only)',voiceId,localVoice:true,seq,sentAt:new Date(now()).toISOString(),...(replyTo?{replyTo}:{})}]);
      audioDrafts.delete(id);replyTargets.delete(id);
      return true;
    },
    clearPrivateRecordings(){
      recordings.clear();attachmentDrafts.clear();
      for(const [id,item] of audioDrafts)if(item.recorded)audioDrafts.delete(id);
      for(const [id,rows] of replies){
        const removed=rows.filter(row=>row.localVoice);
        if(!removed.length)continue;
        if(removed.some(row=>row.id===replyTargets.get(id)))replyTargets.delete(id);
        replies.set(id,rows.filter(row=>!row.localVoice));
      }
    },
    removeDraftAudio(view,id){return view==='owner'&&authorized(view,id)&&audioDrafts.delete(id);},
    hasDraft,
    draft(view,id){return view==='owner'&&authorized(view,id)?drafts.get(id)??'':'';},
    saveDraft(view,id,text){
      if(view==='owner'&&authorized(view,id)&&typeof text==='string')drafts.set(id,text);
    },
    starredThreads(view){
      if(!Object.hasOwn(inboxScope,view))return [];
      return inboxScope[view].flatMap(id=>{
        const value=thread(view,id);
        if(!value)return [];
        const count=value.messages.filter(message=>starred[view].has(id+'|'+message.id)).length;
        return count?[{id,title:value.title,context:value.context,count,archived:value.archived}]:[];
      });
    },
    peek(view,id){return thread(view,id);},
    isStarred(view,id,messageId){
      return Boolean(thread(view,id)?.messages.some(message=>message.id===messageId)&&starred[view].has(id+'|'+messageId));
    },
    setStar(view,id,messageId,enabled){
      if(typeof enabled!=='boolean'||!thread(view,id)?.messages.some(message=>message.id===messageId))return false;
      if(starred[view].has(id+'|'+messageId)===enabled)return false;
      if(enabled)starred[view].add(id+'|'+messageId);
      else starred[view].delete(id+'|'+messageId);
      return true;
    },
    reaction(view,id,messageId){
      if(!thread(view,id)?.messages.some(message=>message.id===messageId))return null;
      const actors=reactions.get(id)?.get(messageId);
      return {mine:actors?.has(view)??false,count:actors?.size??0};
    },
    setReaction(view,id,messageId,enabled){
      if(typeof enabled!=='boolean'||!thread(view,id)?.messages.some(message=>message.id===messageId))return false;
      let byMessage=reactions.get(id),actors=byMessage?.get(messageId);
      if((actors?.has(view)??false)===enabled)return false;
      if(enabled){
        if(!byMessage){byMessage=new Map();reactions.set(id,byMessage);}
        if(!actors){actors=new Set();byMessage.set(messageId,actors);}
        actors.add(view);
      }else{
        actors.delete(view);
        if(!actors.size)byMessage.delete(messageId);
        if(!byMessage.size)reactions.delete(id);
      }
      return true;
    },
    canEditReply(view,id,messageId){return Boolean(editable(view,id,messageId));},
    editReply(view,id,messageId,value){
      const message=editable(view,id,messageId);
      const text=typeof value==='string'?value.trim():'';
      if(!message||!text||value.length>maxReplyText||text===message.text)return false;
      message.text=text;message.edited=true;
      return true;
    },
    replyTarget(view,id){
      return view==='owner'&&authorized(view,id)?replyTargets.get(id)??null:null;
    },
    setReplyTarget(view,id,messageId){
      if(view!=='owner'||!authorized(view,id))return false;
      if(messageId===null){replyTargets.delete(id);return true;}
      if(!thread(view,id)?.messages.some(message=>message.id===messageId))return false;
      replyTargets.set(id,messageId);return true;
    },
    reply(view,id,value){
      const text=typeof value==='string'?value.trim():'';
      if(view!=='owner'||!authorized(view,id)||audioDrafts.has(id)||photoDrafts.has(id)||attachmentDrafts.has(id)||!text||value.length>maxReplyText||(replies.get(id)?.length??0)>=30)return false;
      const replyTo=replyTargets.get(id);
      if(replyTo&&!thread(view,id)?.messages.some(message=>message.id===replyTo))return false;
      const seq=++messageSeq;
      replies.set(id,[...(replies.get(id)??[]),{id:'sample-reply-'+seq,from:'Meadow Finch',text,seq,sentAt:new Date(now()).toISOString(),...(replyTo?{replyTo}:{})}]);
      drafts.delete(id);replyTargets.delete(id);
      if(authorized('member',id))unread.member.add(id);
      return true;
    }
  };
}

export function mountSampleInbox(doc,close,state,{threadAvatar=()=>null}={}){
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const dialog=make('dialog');
  dialog.className='sample-inbox';
  dialog.setAttribute('aria-labelledby','sample-inbox-title');
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  doc.body.append(dialog);
  let lastId=null,lastSentId=null,activeVoice=null,activeRecorder=null,searchView=null,query='';
  function stopPlayback(){activeVoice?.();}
  function cancelMedia(){
    stopPlayback();
    activeRecorder?.cancel();
    activeRecorder=null;
  }
  function clearClosedContent(){
    cancelMedia();
    dialog.replaceChildren();
    searchView=null;query='';lastId=null;lastSentId=null;
  }
  function dismiss(){
    if(dialog.open)dialog.close();
    clearClosedContent();
  }
  dialog.addEventListener('close',()=>{
    // The native close event is queued. Ignore it if a new Inbox has already opened.
    if(!dialog.open)clearClosedContent();
  });
  const isPage=()=>dialog.classList.contains('sample-messages-page');
  const pageHref=hash=>!isPage()?hash:hash==='#inbox'?'#messages':hash+'&mode=page';
  function setPage(host){
    if(host&&isPage()&&dialog.parentElement===host)return;
    if(!host&&!isPage())return;
    dismiss();
    dialog.classList.toggle('sample-messages-page',Boolean(host));
    if(host){dialog.setAttribute('role','region');host.replaceChildren(dialog);}
    else{dialog.removeAttribute('role');doc.body.append(dialog);}
  }
  function render(route,view,{restored=false,noticeText='',ownerName='Meadow Finch',onArchive=()=>{},canReply=true,undoArchiveId=null,clock='24',profileLink=()=>null,editedMessageId=null,canAttachPhoto=false}={}){
    cancelMedia();
    if(searchView!==view||!dialog.open){searchView=view;query='';lastId=null;lastSentId=null;}
    const button=(text)=>Object.assign(make('button',text),{type:'button'});
    const messageExpansions=new WeakMap(),revealForCopy=new WeakMap();
    function messageBody(text,id,card){
      const full=make('p',text);
      full.style.overflowWrap='anywhere';
      if(typeof text!=='string'||text.length<=360)return full;
      const characters=Array.from(text);
      if(characters.length<=360)return full;
      const snippet=characters.slice(0,360).join('');
      const wrapper=make('div'),preview=make('p',snippet.trimEnd()+'…');
      preview.style.overflowWrap='anywhere';
      full.id='sample-inbox-message-body-'+id;
      const toggle=button('Read more');
      toggle.setAttribute('aria-controls',full.id);
      let manuallyExpanded=false,searchExpanded=false;
      const paint=()=>{
        const expanded=manuallyExpanded||searchExpanded;
        full.hidden=!expanded;preview.hidden=expanded;
        toggle.textContent=expanded?'Read less':'Read more';
        toggle.setAttribute('aria-expanded',String(expanded));
      };
      toggle.onclick=()=>{
        if(!dialog.open||!dialog.contains(toggle))return;
        manuallyExpanded=!(manuallyExpanded||searchExpanded);
        searchExpanded=false;paint();
      };
      revealForCopy.set(card,()=>{manuallyExpanded=true;paint();return full;});
      messageExpansions.set(card,(query,visible)=>{
        searchExpanded=visible&&Boolean(query.trim())&&!matchesInboxMessage({text:snippet},query);
        paint();
      });
      paint();wrapper.append(preview,full,toggle);
      return wrapper;
    }
    function messageTime(sentAt){
      const date=new Date(sentAt??NaN);
      if(!Number.isFinite(date.getTime()))return make('small','Time unavailable');
      const time=Object.assign(make('time',(clock==='12'?inboxDateFormats['12']:inboxDateFormats['24']).format(date)),{dateTime:sentAt});
      const label=make('small');label.append(time);return label;
    }
    function audioControls(label,source,{compact=false}={}){
      const holder=make('div');
      if(compact)holder.className='sample-inbox-compact-audio';
      const start=button('Play '+label),pause=button('Pause '+label),stop=button('Stop '+label),slot=make('div');
      const status=make('p');status.setAttribute('role','status');
      const controls=make('div');controls.className='sample-inbox-actions';
      const progressRow=make('div');progressRow.className='sample-inbox-audio-progress';progressRow.hidden=true;
      const progress=Object.assign(make('input'),{type:'range',min:'0',max:'1',step:'0.1',value:'0',disabled:true});
      progress.setAttribute('aria-label','Playback position for '+label);
      const timeLabel=make('span');
      progressRow.append(progress,timeLabel);
      const speed=make('select');
      speed.setAttribute('aria-label','Playback speed for '+label);
      const speeds=[0.75,1,1.5,2];
      for(const rate of speeds){
        const option=Object.assign(make('option',rate+'×'),{value:String(rate)});
        speed.append(option);
      }
      speed.value='1';
      const rate=()=>speeds.includes(Number(speed.value))?Number(speed.value):1;
      const speedLabel=make('label','Speed ');
      speedLabel.append(speed);
      speed.addEventListener('change',()=>{
        if(!dialog.open||!dialog.contains(speed))return;
        const current=slot.querySelector('audio');
        if(current){
          current.playbackRate=rate();
          status.textContent=current.paused?label[0].toUpperCase()+label.slice(1)+' paused at '+rate()+'×.':'Playing '+label+' at '+rate()+'×.';
        }
      });
      if(compact){stop.classList.add('sample-inbox-audio-extra');speedLabel.classList.add('sample-inbox-audio-extra');}
      pause.hidden=stop.hidden=true;controls.append(start,pause,stop,speedLabel);holder.append(controls,progressRow,slot,status);
      start.onclick=()=>{
        if(!dialog.open||!dialog.contains(start))return;
        const src=source();
        if(!src){status.textContent='This audio is unavailable.';return;}
        stopPlayback();
        const audio=make('audio'),objectUrl=typeof src==='string'?null:URL.createObjectURL(src);
        audio.src=objectUrl??src;
        audio.playbackRate=rate();
        const cleanup=()=>{
          if(activeVoice!==cleanup)return;
          activeVoice=null;audio.pause();audio.removeAttribute('src');audio.load();
          if(objectUrl)URL.revokeObjectURL(objectUrl);
          slot.replaceChildren();pause.hidden=stop.hidden=true;start.hidden=false;
          progressRow.hidden=true;progress.disabled=true;progress.value='0';progress.removeAttribute('aria-valuetext');timeLabel.textContent='';
        };
        activeVoice=cleanup;start.hidden=true;pause.hidden=stop.hidden=false;pause.textContent='Pause '+label;slot.append(audio);
        const fail=()=>{
          if(activeVoice!==cleanup)return;
          cleanup();status.textContent='This audio could not play.';start.focus();
        };
        const progressUpdate=()=>{
          if(activeVoice!==cleanup)return;
          const duration=audio.duration,elapsed=audio.currentTime;
          if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(elapsed)){
            progress.disabled=true;progressRow.hidden=true;return;
          }
          const position=Math.min(duration,Math.max(0,elapsed));
          progress.max=String(duration);progress.value=String(position);
          progress.disabled=audio.seekable.length===0;
          const current=inboxAudioTime(position),total=inboxAudioTime(Math.ceil(duration));
          timeLabel.textContent=current+' / '+total;
          progress.setAttribute('aria-valuetext',current+' of '+total);
          progressRow.hidden=false;
        };
        progress.oninput=()=>{
          if(activeVoice!==cleanup||!dialog.open||!dialog.contains(progress)||progress.disabled||!audio.seekable.length)return;
          const target=Number(progress.value);
          if(!Number.isFinite(target)||!Number.isFinite(audio.duration))return;
          audio.currentTime=Math.min(Math.max(0,audio.duration-0.05),Math.max(0,target));
          progressUpdate();
        };
        for(const event of ['loadedmetadata','durationchange','progress','timeupdate','seeked','canplay'])audio.addEventListener(event,progressUpdate);
        progressUpdate();
        audio.addEventListener('error',fail);
        audio.addEventListener('play',()=>{
          if(activeVoice!==cleanup)return;
          pause.textContent='Pause '+label;
          status.textContent='Playing '+label+' at '+rate()+'×.';
        });
        audio.addEventListener('pause',()=>{
          if(activeVoice!==cleanup||audio.ended)return;
          pause.textContent='Resume '+label;
          status.textContent=label[0].toUpperCase()+label.slice(1)+' paused.';
        });
        pause.onclick=()=>{
          if(!dialog.open||activeVoice!==cleanup||!dialog.contains(pause))return;
          if(audio.paused)audio.play().catch(fail);
          else audio.pause();
        };
        audio.addEventListener('ended',()=>{
          if(activeVoice!==cleanup)return;
          const restore=doc.activeElement===stop||doc.activeElement===pause||doc.activeElement===progress;
          cleanup();status.textContent='Audio finished.';
          if(restore)start.focus();
        });
        stop.onclick=()=>{
          if(activeVoice!==cleanup)return;
          cleanup();status.textContent='Audio stopped.';start.focus();
        };
        status.textContent='Playing '+label+' at '+rate()+'×.';
        audio.play().catch(fail);pause.focus();
      };
      return holder;
    }
    const row=make('div');row.className='row';
    const sentMatch=!route.messageId||state.hasSentReply(view,route.id,route.messageId);
    const selected=route.kind==='thread'&&sentMatch?
      (route.from==='starred'||route.from==='outbox'||route.from==='drafts'?state.peek(view,route.id):state.open(view,route.id)):null;
    const list=state.list(view,{showArchived:!!route.archived,unreadOnly:route.kind==='list'&&!route.archived&&route.unreadOnly===true,draftsOnly:route.kind==='list'&&!route.archived&&route.draftsOnly===true});
    const title=make('h2',route.kind==='outbox'?'Outbox · Sent':route.kind==='starred'?'Starred messages':route.kind==='list'?(route.archived?'Archived conversations':route.unreadOnly?'Inbox · Unread':route.draftsOnly?'Inbox · Drafts':isPage()?'Messages':'Inbox'):selected?(view==='member'?ownerName:selected.title)+' · '+selected.context:'Conversation unavailable');
    title.id='sample-inbox-title';title.tabIndex=-1;
    if(selected)placeAvatar(title,selected.id);
    function placeAvatar(label,id){
      const avatar=threadAvatar(doc,view,id);
      if(!avatar)return;
      label.classList.add('sample-inbox-person');
      const name=make('span',label.textContent);
      label.replaceChildren(avatar,name);
    }
    const closeButton=button(isPage()?'Back to previous page':'Close Inbox');
    closeButton.addEventListener('click',close);
    const quickThread=Boolean(selected)&&!isPage();
    const quickComposer=quickThread&&view==='owner'&&canReply;
    let footer=null;
    row.append(title,closeButton);
    if(quickThread){
      const call=button('Call');
      call.disabled=true;
      call.title='Calls are not available in this preview.';
      call.setAttribute('aria-label','Call (not available in this preview)');
      row.insertBefore(call,closeButton);
    }
    const note=make('p','Sample messages only. Nothing is sent and refreshing clears changes.');
    const body=make('div');
    if(quickComposer)body.className='sample-inbox-scroll';
    let focus=title,afterRender=null;
    const archiveStatus=make('p',route.kind==='list'?noticeText:'');archiveStatus.setAttribute('role','status');
    function changeArchive(item){
      const done=button(item.archived?'Restore to Inbox':'Archive for me');
      done.onclick=()=>{
        if(!dialog.open||!dialog.contains(done)||!state.archive(view,item.id,!item.archived))return;
        const noticeText=item.archived?'Restored to your Inbox.':'Archived for you only. Nothing was deleted or marked as read.';
        render(route,view,{noticeText,ownerName,onArchive,clock,undoArchiveId:item.archived?null:item.id});
        onArchive();
      };
      return done;
    }
    if(['list','outbox','starred'].includes(route.kind)&&state.canArchive(view)){
      const nav=make('nav');nav.setAttribute('aria-label','Inbox folders');
      const active=route.kind==='outbox'?'#outbox':route.kind==='starred'?'#inbox-starred':route.archived?'#inbox-archived':'#inbox';
      for(const [label,href] of [['Inbox','#inbox'],['Outbox (Sent)','#outbox'],['Archived','#inbox-archived'],['Starred','#inbox-starred']]){
        const a=Object.assign(make('a',label),{href:pageHref(href),className:'community-back'});
        if(href===active)a.setAttribute('aria-current','page');
        nav.append(a);
      }
      body.append(nav,archiveStatus);
      if(route.kind==='list'&&!route.archived&&undoArchiveId){
        const undo=button('Undo archive');
        undo.onclick=()=>{
          if(!dialog.open||!dialog.contains(undo)||!state.archive(view,undoArchiveId,false))return;
          lastId=undoArchiveId;
          render(route,view,{restored:true,noticeText:'Archive undone. Chat restored to your Inbox.',ownerName,onArchive,clock});
          onArchive();
        };
        body.append(undo);
        focus=undo;
      }
    }
    if(route.kind==='starred'){
      const saved=state.starredThreads(view);
      if(!saved.length)body.append(make('p','No starred messages in this view.'));
      for(const item of saved){
        const card=make('div');card.className='card';
        const link=Object.assign(make('a',(view==='member'?ownerName:item.title)+' · '+item.context),{href:pageHref('#inbox='+item.id+'&from=starred'),className:'community-back'});
        link.addEventListener('click',()=>{lastId=item.id;});
        if(restored&&lastId===item.id)focus=link;
        card.append(link,make('p',item.count+' starred '+(item.count===1?'message':'messages')+(item.archived?' · Archived':'')));
        body.append(card);
      }
    }else if(route.kind==='outbox'){
      body.append(make('p','Only sample replies you added. Unsent drafts and incoming messages never appear here.'));
      const sent=state.outbox(view);
      if(!sent.length)body.append(make('p','No sent sample messages in this view.'));
      for(const message of sent){
        const card=make('article');card.className='card post';
        const entry=Object.assign(make('a',message.title+' · '+message.context),{href:pageHref('#inbox='+message.id+'&from=outbox&message='+message.messageId),className:'community-back'});
        entry.addEventListener('click',()=>{lastSentId=message.messageId;});
        if(restored&&message.messageId===lastSentId)focus=entry;
        card.append(entry,messageTime(message.sentAt),messageBody(message.text,message.messageId,card));
        if(message.edited)card.append(make('small','Edited'));body.append(card);
      }
    }else if(route.kind==='list'){
      if(state.canArchive(view)){
        if(route.archived)body.append(make('p','Only hidden from your Inbox. Archived messages can still show unread alerts.'));
        else{
          const filters=make('nav');filters.className='community-returns';filters.setAttribute('aria-label','Inbox filter');
          const modes=[['All','#inbox',!route.unreadOnly&&!route.draftsOnly],['Unread','#inbox-unread',route.unreadOnly]];
          if(view==='owner')modes.push(['Drafts','#inbox-drafts',route.draftsOnly]);
          for(const [label,href,active] of modes){
            const a=Object.assign(make('a',label),{href:pageHref(href),className:'community-back'});
            if(active)a.setAttribute('aria-current','page');
            filters.append(a);
          }
          body.append(filters);
        }
      }
      const results=make('div');
      const searchStatus=make('p');searchStatus.setAttribute('role','status');
      if(state.canArchive(view)){
        const searchWrap=make('div');searchWrap.className='sample-inbox-search';
        const search=Object.assign(make('input'),{type:'search',id:'sample-inbox-search',maxLength:100,value:query,placeholder:'Name or chat label'});
        const label=Object.assign(make('label','Find a conversation'),{htmlFor:search.id});
        const clear=button('Clear conversation search');
        clear.hidden=!query;
        searchWrap.append(label,search,clear);
        body.append(searchWrap,searchStatus);
        search.addEventListener('input',()=>{
          if(!dialog.open||!dialog.contains(search))return;
          query=search.value;
          clear.hidden=!query;
          fillResults(false);
        });
        clear.onclick=()=>{
          if(!dialog.open||!dialog.contains(clear)||!query)return;
          search.value='';query='';clear.hidden=true;
          fillResults(false);search.focus();
          searchStatus.textContent='Conversation search cleared.';
        };
      }
      body.append(results);
      function fillResults(restoreFocus){
        const searching=!!query.trim();
        const visible=list.filter(t=>matchesInboxConversation(view==='member'?ownerName:t.title,t.context,query));
        results.replaceChildren();
        searchStatus.textContent=searching
          ?(visible.length?visible.length+' matching '+(visible.length===1?'conversation':'conversations'):'No conversations match in this folder.')
          :'';
        if(!visible.length&&!searching)results.append(make('p',route.archived?'No archived conversations are available in this sample view.':
          route.unreadOnly&&state.canArchive(view)?'You’re caught up in your Inbox. Archived conversations are separate.':
          route.draftsOnly&&view==='owner'?'No unfinished replies in your Inbox.':'No conversations are available in this sample view.'));
        if(visible.length){
          const unreadCount=visible.filter(t=>t.unread).length;
          results.append(make('p',unreadCount+' unread '+(unreadCount===1?'conversation':'conversations')));
          for(const t of visible){
            const card=make('div');card.className='card';
            const link=Object.assign(make('a',(view==='member'?ownerName:t.title)+' · '+t.context),{href:pageHref('#inbox='+t.id+(route.unreadOnly?'&from=unread':route.draftsOnly?'&from=drafts':''))});
            placeAvatar(link,t.id);
            link.addEventListener('click',()=>{lastId=t.id;});
            if(restoreFocus&&lastId===t.id)focus=link;
            card.append(link,make('p',t.unread?'Unread':'Read'));
            if(t.pinned)card.append(make('p','Pinned'));
            if(state.hasDraft(view,t.id)){
              const draftMarker=make('span','Draft');draftMarker.className='sample-inbox-draft-marker';
              card.append(draftMarker);
            }
            const disclosure=make('details');disclosure.className='sample-inbox-options';
            disclosure.setAttribute('name','sample-inbox-options');
            const summary=make('summary','Chat options');
            summary.setAttribute('aria-label','Chat options: '+link.textContent);
            const actions=make('div');actions.className='sample-inbox-actions';
            disclosure.append(summary,actions);
            if(!route.archived){
              const pin=button(t.pinned?'Unpin chat':'Pin chat');
              pin.setAttribute('aria-label',pin.textContent+': '+link.textContent);
              pin.onclick=()=>{
                if(!dialog.open||!dialog.contains(pin)||!state.pin(view,t.id,!t.pinned))return;
                lastId=t.id;
                render(route,view,{restored:true,noticeText:t.pinned?'Chat unpinned.':'Pinned to the top of your Inbox.',ownerName,onArchive,clock});
              };
              actions.append(pin);
            }
            if(t.muted)card.append(make('p','Alerts muted'));
            if(!route.archived&&!t.unread){
              const mark=button('Mark as unread');
              mark.setAttribute('aria-label','Mark as unread: '+link.textContent);
              mark.onclick=()=>{
                if(!dialog.open||!dialog.contains(mark)||!state.markUnread(view,t.id))return;
                lastId=t.id;
                render(route,view,{restored:true,noticeText:'Marked as unread for you only.',ownerName,onArchive,clock});
                onArchive();
              };
              actions.append(mark);
            }
            if(state.canMute(view,t.id)){
              const mute=button(t.muted?'Unmute alerts':'Mute alerts');
              mute.setAttribute('aria-label',mute.textContent+': '+link.textContent);
              mute.onclick=()=>{
                if(!dialog.open||!dialog.contains(mute)||!state.mute(view,t.id,!t.muted))return;
                lastId=t.id;
                render(route,view,{restored:true,noticeText:t.muted?'Chat alerts unmuted.':'Chat alerts muted. Unread messages stay marked.',ownerName,onArchive,clock});
                onArchive();
              };
              actions.append(mute);
            }
            actions.append(changeArchive(t));
            card.append(disclosure);
            results.append(card);
          }
        }
      }
      fillResults(restored);
    }else{
      const backLabel=route.from==='drafts'?'Back to Drafts':route.from==='starred'?'Back to Starred':route.from==='outbox'?'Back to Outbox':route.from==='unread'?'Back to Unread':selected?.archived?'Back to Archived':'Back to Inbox';
      const backHref=route.from==='drafts'?'#inbox-drafts':route.from==='starred'?'#inbox-starred':route.from==='outbox'?'#outbox':route.from==='unread'?'#inbox-unread':selected?.archived?'#inbox-archived':'#inbox';
      const back=Object.assign(make('a',backLabel),{href:pageHref(backHref),className:'community-back'});
      const threadNav=make('div');threadNav.className='sample-inbox-thread-nav';
      threadNav.append(back);body.append(threadNav);
      if(!selected)body.append(make('p','This conversation is not available in this sample view.'));
      else{
        lastId=selected.id;
        const profile=profileLink(doc,view,selected.id);
        if(profile)body.append(profile);
        if(selected.archived)body.append(make('p','Archived for you only.'));

        const history=make('div');
        const tools=make('details');tools.className='sample-inbox-options';
        const searchWrap=make('div');searchWrap.className='sample-inbox-search';
        const search=Object.assign(make('input'),{type:'search',id:'sample-thread-search',maxLength:100,placeholder:'Words from a message'});
        const label=Object.assign(make('label','Find text in this chat'),{htmlFor:search.id});
        const matchStatus=make('p');matchStatus.setAttribute('role','status');
        const starredOnly=Object.assign(make('input'),{type:'checkbox'});
        const clearFilters=button('Clear chat filters');clearFilters.hidden=true;
        const starFilter=make('label');
        starFilter.append(starredOnly,doc.createTextNode(' Starred messages only'));
        const mediaFilters=make('fieldset');mediaFilters.className='sample-inbox-media-filter';
        mediaFilters.append(make('legend','Message type'));
        function mediaOption(value,text){
          const input=Object.assign(make('input'),{type:'radio',name:'sample-chat-message-type',value});
          const label=make('label');label.append(input,doc.createTextNode(' '+text));
          mediaFilters.append(label);return input;
        }
        const allTypes=mediaOption('all','All message types');
        const voicesOnly=mediaOption('voice','Voice notes only');
        const photosOnly=mediaOption('photo','Photos only');
        allTypes.checked=true;
        searchWrap.append(label,search,starFilter,mediaFilters,clearFilters,matchStatus);
        tools.append(make('summary','Search this chat'),searchWrap);
        const entries=[];
        const backToReply=button('Back to reply');backToReply.hidden=true;
        const jumpLatest=button('Jump to latest');
        const matchNav=make('div');matchNav.hidden=true;
        matchNav.setAttribute('role','group');matchNav.setAttribute('aria-label','Chat search matches');
        const previousMatch=button('Previous match'),nextMatch=button('Next match'),matchPosition=make('small');
        matchPosition.setAttribute('role','status');
        const focusMatch=button('Focus current match');focusMatch.hidden=true;
        matchNav.append(previousMatch,nextMatch,focusMatch,matchPosition);
        const matchLabels=new WeakMap();
        let matchCards=[],matchIndex=-1,markedMatch=null;
        function markMatch(card){
          if(markedMatch){matchLabels.get(markedMatch).hidden=true;markedMatch.removeAttribute('aria-current');}
          markedMatch=card;focusMatch.hidden=!card;
          if(card){matchLabels.get(card).hidden=false;card.setAttribute('aria-current','true');}
        }
        function setMatchNavigation(cards){
          markMatch(null);
          matchCards=cards;matchIndex=-1;matchNav.hidden=cards.length===0;
          previousMatch.hidden=cards.length<2;
          nextMatch.textContent=cards.length===1?'Go to match':'Next match';
          matchPosition.textContent=cards.length?cards.length+(cards.length===1?' match':' matches'):'';
        }
        function stepMatch(direction,control){
          if(!dialog.open||!dialog.contains(control)||matchNav.hidden||control.hidden||!matchCards.length)return;
          const count=matchCards.length;
          const next=matchIndex<0?(direction>0?0:count-1):(matchIndex+direction+count)%count;
          const card=matchCards[next];
          if(card.hidden||!dialog.contains(card))return;
          markMatch(card);
          if(!focusMessage(card,{focusCard:false})){markMatch(null);return;}
          matchIndex=next;matchPosition.textContent='Match '+(next+1)+' of '+count;
        }
        focusMatch.onclick=()=>{
          if(!dialog.open||!dialog.contains(focusMatch)||focusMatch.hidden||!markedMatch||markedMatch.hidden)return;
          focusMessage(markedMatch);
        };
        previousMatch.onclick=()=>stepMatch(-1,previousMatch);
        nextMatch.onclick=()=>stepMatch(1,nextMatch);
        let quoteOrigin=null;
        function clearQuoteOrigin(){quoteOrigin=null;backToReply.hidden=true;}
        const applySearch=()=>{
          if(!dialog.open||!dialog.contains(search))return;
          const onlyVoices=tools.open&&voicesOnly.checked,onlyPhotos=tools.open&&photosOnly.checked;
          const mediaOnly=onlyVoices||onlyPhotos;
          const query=tools.open&&!mediaOnly?search.value:'';
          const onlyStars=tools.open&&starredOnly.checked;
          const searching=!!query.trim()||onlyStars||mediaOnly;
          jumpLatest.textContent=searching?'Clear filters and jump to latest':'Jump to latest';
          search.disabled=mediaOnly;
          clearFilters.hidden=!(tools.open&&(search.value.trim()||onlyStars||mediaOnly));
          const matchedDays=new Set();
          const matching=[];
          for(const {card,message,divider} of entries){
            const visible=matchesInboxMessage(message,query)&&(!onlyVoices||Boolean(message.voiceId))&&(!onlyPhotos||message.photo===true)&&(!onlyStars||state.isStarred(view,selected.id,message.id));
            if(!visible&&card.querySelector('audio'))stopPlayback();
            card.hidden=!visible;
            messageExpansions.get(card)?.(query,visible);
            if(visible){matching.push(card);if(divider)matchedDays.add(divider);}
          }
          for(const {divider} of entries)if(divider)divider.hidden=!matchedDays.has(divider);
          setMatchNavigation(searching?matching:[]);
          const count=matching.length;
          const noun=onlyVoices?'voice note':onlyPhotos?'photo':'message';
          const none=mediaOnly?'No '+(onlyStars?'starred ':'')+noun+'s in this chat.':
            onlyStars?'No starred messages match in this chat.':'No text messages match in this chat.';
          matchStatus.textContent=searching?(count?count+' matching '+noun+(count===1?'':'s'):none):'';
        };
        function focusMessage(card,{clearSearch=false,focusCard=true}={}){
          if(!dialog.open||!dialog.contains(card))return false;
          if(clearSearch||card.hidden){
            search.value='';starredOnly.checked=false;allTypes.checked=true;tools.open=false;applySearch();
          }
          if(card.hidden)return false;
          if(focusCard){card.tabIndex=-1;card.focus({preventScroll:true});}
          const scrollPane=quickComposer?body:dialog;
          scrollPane.scrollTop+=card.getBoundingClientRect().top-scrollPane.getBoundingClientRect().top-threadNav.offsetHeight-18;
          return true;
        }
        backToReply.onclick=()=>{
          if(!dialog.open||!dialog.contains(backToReply)||!quoteOrigin)return;
          const origin=quoteOrigin;
          clearQuoteOrigin();
          if(focusMessage(origin.card)&&dialog.contains(origin.control))origin.control.focus({preventScroll:true});
        };
        search.addEventListener('input',applySearch);
        clearFilters.onclick=()=>{
          if(!dialog.open||!dialog.contains(clearFilters)||!tools.open||clearFilters.hidden)return;
          search.value='';starredOnly.checked=false;allTypes.checked=true;
          applySearch();search.focus();matchStatus.textContent='Chat filters cleared.';
        };
        if(route.from==='starred'){
          tools.open=true;starredOnly.checked=true;
          afterRender=applySearch;
        }
        starredOnly.addEventListener('change',applySearch);
        for(const option of [allTypes,voicesOnly,photosOnly])option.addEventListener('change',applySearch);
        tools.addEventListener('toggle',()=>{if(!tools.open){search.value='';starredOnly.checked=false;allTypes.checked=true;applySearch();}});
        const shared=make('details'),sharedSummary=make('summary','Shared media');
        shared.className='sample-inbox-options';shared.append(sharedSummary);
        body.append(tools,shared,history);
        const quoteText=message=>message.photo?'Photo':message.voiceId?'Voice note':(message.text?.length>160?message.text.slice(0,159)+'…':message.text??'Message unavailable');
        const quoteFor=id=>selected.messages.find(message=>message.id===id);
        let updateQuoteDraft=()=>{};
        let previousDay=null,divider=null,shrinkPhoto=null;
        for(const message of selected.messages){
          const day=inboxMessageDay(message.sentAt);
          if(day&&day!==previousDay){
            divider=make('h3');divider.className='sample-inbox-day';
            divider.append(Object.assign(make('time',inboxDayFormat.format(new Date(message.sentAt))),{dateTime:day}));
            history.append(divider);
            previousDay=day;
          }
          const card=make('article');card.className=quickThread?'post sample-chat-bubble':'card post';
          if(quickThread)card.dataset.side=(view==='owner'?message.from==='Meadow Finch':message.from==='You')?'outgoing':'incoming';
          card.append(make('strong',message.from==='Meadow Finch'?ownerName:message.from),messageTime(message.sentAt));
          if(message.replyTo){
            const quoted=quoteFor(message.replyTo);
            if(quoted){
              const quote=make('blockquote');quote.className='sample-inbox-message-quote';
              const openOriginal=button(quoteText(quoted));
              openOriginal.setAttribute('aria-label','Go to original message: '+openOriginal.textContent);
              openOriginal.onclick=()=>{
                if(!dialog.open||!dialog.contains(openOriginal))return;
                const original=entries.find(entry=>entry.message.id===message.replyTo);
                if(original){
                  quoteOrigin={card,control:openOriginal};backToReply.hidden=false;
                  if(!focusMessage(original.card))clearQuoteOrigin();
                }
              };
              quote.append(openOriginal);card.append(quote);
            }
          }
          if(message.localVoice){
            card.append(make('p','Voice note (preview only)'),
              audioControls('recorded voice note',()=>state.voiceSource(view,selected.id,message.voiceId),{compact:quickThread}));
          }else if(message.voiceId){
            const transcript=make('details');
            transcript.append(make('summary','Transcript'),make('p',message.transcript));
            const playback=audioControls('voice note',()=>state.voiceSource(view,selected.id,message.voiceId));
            playback.querySelector('button').textContent='Play sample voice note';
            card.append(make('p','Voice note · Synthetic sample'),playback,transcript);
          }else if(message.photo){
            const picture=state.samplePhotoSource(view,selected.id,message.id);
            if(picture){
              const figure=make('figure');figure.className='sample-chat-photo';
              const image=Object.assign(make('img'),{src:picture.src,alt:picture.alt,loading:'lazy'});
              const toggle=button('View larger');
              toggle.setAttribute('aria-label','View larger photo');
              toggle.setAttribute('aria-expanded','false');
              const collapse=()=>{
                figure.classList.remove('is-expanded');
                toggle.textContent='View larger';
                toggle.setAttribute('aria-label','View larger photo');
                toggle.setAttribute('aria-expanded','false');
                if(shrinkPhoto===collapse)shrinkPhoto=null;
              };
              const flip=()=>{
                if(!dialog.open||!dialog.contains(figure))return;
                if(shrinkPhoto===collapse){collapse();return;}
                if(!state.samplePhotoSource(view,selected.id,message.id))return;
                shrinkPhoto?.();shrinkPhoto=collapse;
                figure.classList.add('is-expanded');
                toggle.textContent='Show smaller';
                toggle.setAttribute('aria-label','Show smaller photo');
                toggle.setAttribute('aria-expanded','true');
              };
              toggle.onclick=flip;image.onclick=flip;
              figure.append(image,toggle);
              card.append(make('p','Sample photo'),figure);
            }else card.append(make('p','Photo unavailable.'));
          }else card.append(messageBody(message.text,message.id,card));
          const messageActions=make('div');messageActions.className='sample-inbox-actions';
          const initialReaction=state.reaction(view,selected.id,message.id);
          if(initialReaction){
            if(canReply){
              const react=button('👍');react.setAttribute('aria-label','Thumbs-up reaction');
              const updateReaction=summary=>{
                react.textContent=summary.count?'👍 '+summary.count:'👍';
                react.setAttribute('aria-pressed',String(summary.mine));
                react.title=summary.count+' '+(summary.count===1?'thumbs-up':'thumbs-ups');
                react.setAttribute('aria-description',react.title);
              };
              updateReaction(initialReaction);
              react.onclick=()=>{
                if(!dialog.open||!dialog.contains(react))return;
                const before=state.reaction(view,selected.id,message.id);
                if(before&&state.setReaction(view,selected.id,message.id,!before.mine)){
                  updateReaction(state.reaction(view,selected.id,message.id));
                }
              };
              messageActions.append(react);
            }else if(initialReaction.count){
              messageActions.append(make('span','👍 '+initialReaction.count));
            }
          }
          const star=button('☆');
          star.setAttribute('aria-label','Star message');
          star.title='Star for yourself';
          const drawStar=enabled=>{
            star.textContent=enabled?'★':'☆';
            star.setAttribute('aria-pressed',String(enabled));
            star.title=enabled?'Remove your star':'Star for yourself';
          };
          drawStar(state.isStarred(view,selected.id,message.id));
          star.onclick=()=>{
            if(!dialog.open||!dialog.contains(star))return;
            const enabled=!state.isStarred(view,selected.id,message.id);
            if(!state.setStar(view,selected.id,message.id,enabled))return;
            drawStar(enabled);
            if(tools.open&&starredOnly.checked){
              applySearch();
              if(card.hidden)starredOnly.focus();
            }
          };
          messageActions.append(star);
          if(typeof message.text==='string'&&!message.voiceId&&!message.photo){
            const copyText=button('Copy text');
            const copyStatus=make('span');copyStatus.setAttribute('role','status');
            const copyIsCurrent=()=>dialog.open&&dialog.contains(copyText)&&!card.hidden;
            copyText.onclick=async()=>{
              if(!copyIsCurrent())return;
              const latest=state.peek(view,selected.id)?.messages.find(item=>item.id===message.id);
              if(!latest||typeof latest.text!=='string'||latest.voiceId||latest.photo){copyStatus.textContent='This message is no longer available.';return;}
              try{
                await navigator.clipboard.writeText(latest.text);
                if(copyIsCurrent())copyStatus.textContent='Message copied.';
              }catch{
                if(!copyIsCurrent())return;
                const fullBody=revealForCopy.get(card)?.();
                if(fullBody&&card.contains(fullBody)){
                  copyStatus.textContent='Copy unavailable. The full message is shown so you can select and copy it.';
                  fullBody.tabIndex=-1;
                  fullBody.focus();
                }else copyStatus.textContent='Copy unavailable. You can select the text to copy it.';
              }
            };
            messageActions.append(copyText,copyStatus);
          }
          if(view==='owner'&&canReply){
            const replyTo=button('Reply to this message');
            replyTo.onclick=()=>{
              if(!dialog.open||!dialog.contains(replyTo)||!state.setReplyTarget(view,selected.id,message.id))return;
              updateQuoteDraft();
            };
            messageActions.append(replyTo);
          }
          if(messageActions.childElementCount)card.append(messageActions);
          if(message.edited)card.append(make('small','Edited'));
          if(view==='owner'&&canReply&&state.canEditReply(view,selected.id,message.id)){
            const studio=make('details');studio.className='sample-inbox-options';
            studio.setAttribute('name','sample-inbox-edit');
            const summary=make('summary','Edit sample reply');
            const form=make('form');form.className='composer';
            const input=Object.assign(make('textarea'),{id:'edit-'+message.id,required:true,rows:3,value:message.text});
            const label=Object.assign(make('label','Correct your reply'),{htmlFor:input.id});
            const save=Object.assign(button('Save correction'),{type:'submit'});
            const cancel=button('Cancel correction');
            const result=make('p');result.setAttribute('role','status');
            form.append(label,input,save,cancel,result);
            studio.append(summary,form);card.append(studio);
            studio.addEventListener('toggle',()=>{if(studio.open&&dialog.contains(input))input.focus();});
            cancel.onclick=()=>{studio.open=false;input.value=message.text;result.textContent='';summary.focus();};
            form.onsubmit=event=>{
              event.preventDefault();
              if(!dialog.open||!dialog.contains(form))return;
              if(!state.canEditReply(view,selected.id,message.id)){result.textContent='The 15-minute edit window has ended.';return;}
              if(input.value.length>maxReplyText){result.textContent='That edit is over the message limit. Shorten it before saving.';return;}
              if(!state.editReply(view,selected.id,message.id,input.value)){result.textContent='Enter a correction before saving.';return;}
              render(route,view,{restored:true,noticeText:'Correction saved in this preview.',ownerName,onArchive,clock,profileLink,canReply,canAttachPhoto,editedMessageId:message.id});
            };
          }
          if(message.id===editedMessageId){card.tabIndex=-1;focus=card;}
          const matchLabel=make('small','Current match');matchLabel.hidden=true;
          matchLabels.set(card,matchLabel);card.prepend(matchLabel);
          history.append(card);entries.push({card,message,divider:day?divider:null});
          if(route.messageId===message.id){
            lastSentId=message.id;
            afterRender=()=>focusMessage(card);
          }
        }
        const sharedList=make('ul');sharedList.setAttribute('aria-label','Media in this conversation');
        const sharedStatus=make('p');sharedStatus.setAttribute('role','status');
        const backToShared=button('Back to Shared media');backToShared.hidden=true;
        let sharedReturn=null;
        const mediaAvailable=message=>message.voiceId?Boolean(state.voiceSource(view,selected.id,message.voiceId)):
          message.photo===true&&Boolean(state.samplePhotoSource(view,selected.id,message.id));
        let voiceCount=0,photoCount=0;
        for(const {card,message} of entries.filter(entry=>mediaAvailable(entry.message))){
          const row=make('li');
          const jump=button(message.voiceId?'Go to voice note '+(++voiceCount):'Go to photo '+(++photoCount));
          jump.onclick=()=>{
            if(!dialog.open||!dialog.contains(jump))return;
            if(!mediaAvailable(message)){sharedStatus.textContent='This item is no longer available in this chat.';return;}
            stopPlayback();clearQuoteOrigin();shared.open=false;
            if(focusMessage(card,{clearSearch:true})){sharedReturn={jump,message};backToShared.hidden=false;}
          };
          row.append(jump,messageTime(message.sentAt));sharedList.append(row);
        }
        backToShared.onclick=()=>{
          if(!dialog.open||!dialog.contains(backToShared)||!sharedReturn||!mediaAvailable(sharedReturn.message))return;
          shared.open=true;const jump=sharedReturn.jump;sharedReturn=null;backToShared.hidden=true;jump.focus();
        };
        shared.append(sharedList.childElementCount?sharedList:make('p','No shared media in this conversation.'),sharedStatus);
        if(entries.length){
          jumpLatest.onclick=()=>{
            if(!dialog.open||!dialog.contains(jumpLatest))return;
            clearQuoteOrigin();
            focusMessage(entries.at(-1).card,{clearSearch:true});
          };
          threadNav.append(backToReply,backToShared,jumpLatest,matchNav);
        }
        if(view==='owner'&&!canReply)body.append(make('p','Sending messages is restricted for this sample account.'));
        if(view==='owner'&&canReply){
          const form=make('form');form.className='composer';
          const box=Object.assign(make('textarea'),{id:'sample-inbox-draft',required:true,rows:3,value:state.draft(view,selected.id)});
          const label=Object.assign(make('label','Draft a sample reply'),{htmlFor:box.id});
          const draftCount=Object.assign(make('small'),{id:'sample-inbox-draft-count'});
          box.setAttribute('aria-describedby',draftCount.id);
          const drawDraftCount=()=>{
            const length=box.value.length,extra=length-maxReplyText;
            draftCount.textContent=extra>0?extra.toLocaleString('en-GB')+' over the limit. Your full text is still in the draft.':length.toLocaleString('en-GB')+' / '+maxReplyText.toLocaleString('en-GB')+' characters';
            if(extra>0)box.setAttribute('aria-invalid','true');else box.removeAttribute('aria-invalid');
          };
          const quoteDraft=make('div');
          const drawQuoteDraft=()=>{
            const message=quoteFor(state.replyTarget(view,selected.id));
            quoteDraft.replaceChildren();
            if(!message)return;
            const cancelQuote=button('Cancel quoted reply');
            cancelQuote.onclick=()=>{
              if(!dialog.open||!dialog.contains(cancelQuote)||!state.setReplyTarget(view,selected.id,null))return;
              drawQuoteDraft();box.focus();
            };
            quoteDraft.append(make('p','Replying to'),make('blockquote',quoteText(message)),cancelQuote);
          };
          updateQuoteDraft=()=>{drawQuoteDraft();box.focus();};
          drawQuoteDraft();
          drawDraftCount();
          box.addEventListener('input',()=>{state.saveDraft(view,selected.id,box.value);drawDraftCount();});
          const submit=Object.assign(button('Add sample reply'),{type:'submit',className:'primary'});
          const status=make('p',noticeText);status.setAttribute('role','status');
          const draft=make('details');
          const badge=make('summary','Attach audio to draft');
          const file=Object.assign(make('input'),{type:'file',accept:'.mp3,.wav,audio/mpeg,audio/wav'});
          file.setAttribute('aria-label','Choose audio for this draft');
          const trySample=button('Use a sample audio file');
          const panel=make('div');
          const voiceDraft=make('div');voiceDraft.className='sample-chat-bubble sample-voice-draft';voiceDraft.dataset.side='outgoing';voiceDraft.hidden=true;
          const draftStatus=make('p');draftStatus.setAttribute('role','status');
          const record=button('Record voice note'),stopRecord=button('Stop recording'),discard=button('Discard recording');
          const recordStatus=make('p');recordStatus.setAttribute('role','status');
          stopRecord.hidden=discard.hidden=true;
          let photoEpoch=0,readingPhoto=false;
          const photoDetails=make('details');
          const photoBadge=make('summary','Attach photo to draft');
          const photoInput=Object.assign(make('input'),{type:'file',accept:'image/png,image/jpeg,image/webp'});
          photoInput.setAttribute('aria-label','Choose photo for this draft');
          photoInput.disabled=!canAttachPhoto;
          const photoPanel=make('div');
          const photoStatus=make('p');photoStatus.setAttribute('role','status');
          const addSamplePhoto=button('Add fictional garden picture');
          addSamplePhoto.onclick=()=>{
            if(!canAttachPhoto||!dialog.open||!dialog.contains(addSamplePhoto))return;
            if(!state.addSamplePhoto(view,selected.id)){photoStatus.textContent='Could not add the sample photo.';return;}
            render(route,view,{noticeText:'Fictional garden picture added. Nothing was uploaded or sent.',ownerName,onArchive,clock,profileLink,canAttachPhoto});
          };
          photoDetails.append(photoBadge,make('p','One PNG, JPG or WebP up to 2 MB. Preview only; nothing is uploaded.'),photoInput,photoPanel,photoStatus);
          if(canAttachPhoto)photoDetails.append(make('p','Test both sides of this chat with a built-in picture. This never uses the photo you chose.'),addSamplePhoto);
          const currentPhoto=()=>state.draftPhoto(view,selected.id);
          function showPhoto(){
            const photo=currentPhoto();
            photoBadge.textContent=photo?'Photo attached to draft':'Attach photo to draft';
            photoPanel.replaceChildren();
            if(photo){
              const img=Object.assign(make('img'),{src:photo.src,alt:'Draft photo preview',className:'sample-post-picture'});
              const remove=button('Remove draft photo');
              remove.onclick=()=>{
                if(!dialog.open||!dialog.contains(remove)||!state.removeDraftPhoto(view,selected.id))return;
                photoEpoch++;readingPhoto=false;photoInput.value='';showPhoto();
                if(canAttachPhoto){photoStatus.textContent='Photo removed. Your text draft is unchanged.';photoInput.focus();}
                else{photoDetails.remove();status.textContent='Photo removed. Your text draft is unchanged.';box.focus();}
              };
              photoPanel.append(make('p',photo.name),img,remove,make('p','Remove the photo to add a text-only sample reply.'));
            }
            syncControls(state.draftAudio(view,selected.id));
          }
          photoInput.onchange=async()=>{
            const photo=photoInput.files?.[0];
            if(!photo||!canAttachPhoto||!dialog.open||!dialog.contains(form))return;
            const epoch=++photoEpoch;readingPhoto=true;
            syncControls(state.draftAudio(view,selected.id));
            const stillHere=()=>dialog.open&&dialog.contains(form)&&epoch===photoEpoch;
            photoStatus.textContent='Reading photo…';
            try{
              const saved=await state.setDraftPhoto(view,selected.id,photo,stillHere,async src=>{
                const probe=make('img');probe.src=src;
                try{await probe.decode();return true;}catch{return false;}
              });
              if(stillHere())photoStatus.textContent=saved?'Photo attached to this draft only. Nothing was sent.':'Choose a PNG, JPG or WebP up to 2 MB.';
            }catch{if(stillHere())photoStatus.textContent='Could not read the photo.';}
            finally{if(stillHere()){readingPhoto=false;photoInput.value='';showPhoto();}}
          };
          const attachments=make('details');
          const sampleDraftCard=make('div');sampleDraftCard.className='sample-chat-bubble';sampleDraftCard.dataset.side='outgoing';sampleDraftCard.hidden=true;
          const addVideoSample=button('Use sample garden video'),addDocumentSample=button('Use sample agenda document');
          const currentAttachment=()=>state.draftAttachment(view,selected.id);
          function showSampleAttachment(){
            const item=currentAttachment();
            sampleDraftCard.replaceChildren();
            sampleDraftCard.hidden=!item;
            if(item){
              const remove=button('Remove draft '+item.kind);
              remove.onclick=()=>{
                if(!dialog.open||!dialog.contains(remove)||!state.removeDraftAttachment(view,selected.id,item.kind))return;
                showSampleAttachment();status.textContent=(item.kind==='video'?'Video':'Document')+' removed. Your text draft is unchanged.';box.focus();
              };
              sampleDraftCard.append(make('strong',item.name),make('p','Draft only. Remove the '+item.kind+' to add a text-only sample reply.'),remove);
            }
            syncControls(state.draftAudio(view,selected.id));
          }
          function addSampleAttachment(control,kind){
            if(!quickComposer||!canAttachPhoto||!dialog.open||!dialog.contains(control)||phase!=='idle'||checking||readingPhoto||
              !state.setSampleDraftAttachment(view,selected.id,kind))return;
            attachments.open=false;showSampleAttachment();status.textContent='Sample '+kind+' added to this draft only. Nothing was uploaded or sent.';
            sampleDraftCard.querySelector('button')?.focus();
          }
          addVideoSample.onclick=()=>addSampleAttachment(addVideoSample,'video');
          addDocumentSample.onclick=()=>addSampleAttachment(addDocumentSample,'document');
          const attachmentToggle=make('summary','+');
          attachmentToggle.setAttribute('aria-label','Add attachment');
          attachments.className='sample-inbox-attachments';
          let epoch=0,checking=false,phase='idle';
          function syncControls(item){
            const busy=phase!=='idle';
            const canSendVoice=quickComposer&&item?.recorded;
            if(quickComposer){
              box.required=!canSendVoice;
              submit.setAttribute('aria-label',canSendVoice?'Send sample voice note':'Add sample reply');
            }
            const staged=Boolean(currentAttachment());
            submit.disabled=checking||busy||!!item&&!canSendVoice||readingPhoto||!!currentPhoto()||staged;
            record.disabled=checking||busy||!!item||staged;
            addVideoSample.disabled=addDocumentSample.disabled=checking||busy||!!item||readingPhoto||!!currentPhoto()||staged;
            photoInput.disabled=!canAttachPhoto||staged;addSamplePhoto.disabled=staged;
            stopRecord.hidden=phase!=='recording';
            discard.hidden=!busy;
            file.disabled=trySample.disabled=busy||Boolean(canSendVoice)||staged;
          }
          const localRecorder=makeSampleInboxRecorder({
            media:doc.defaultView?.navigator.mediaDevices,Recorder:doc.defaultView?.MediaRecorder,
            onState:(next,message)=>{
              const prev=phase;
              phase=next;
              if(!dialog.open||!dialog.contains(form))return;
              recordStatus.textContent=message;showDraft();
              if(phase==='recording')stopRecord.focus();
              if(phase==='idle'&&prev!=='idle'){
                const saved=state.draftAudio(view,selected.id);
                (saved?(quickComposer&&saved.recorded?voiceDraft:panel).querySelector('button'):record)?.focus();
              }
            },
            onBlob:blob=>dialog.open&&dialog.contains(form)&&state.setRecordedDraftAudio(view,selected.id,blob)
          });
          activeRecorder=localRecorder;
          record.onclick=()=>{
            if(!dialog.open||!dialog.contains(form)||checking||currentAttachment()||state.draftAudio(view,selected.id))return;
            stopPlayback();localRecorder.start();
          };
          stopRecord.onclick=()=>localRecorder.stop();
          discard.onclick=()=>localRecorder.cancel(true);
          function showDraft(){
            const item=state.draftAudio(view,selected.id);
            const recording=quickComposer&&item?.recorded;
            badge.textContent=item&&!recording?'Audio attached to draft':'Attach audio to draft';
            syncControls(item);
            panel.replaceChildren();
            voiceDraft.replaceChildren();voiceDraft.hidden=!(quickComposer&&item);
            if(!item)return;
            const remove=button(recording?'Discard voice note':'Remove draft audio');
            remove.onclick=()=>{
              if(!dialog.contains(form)||!state.removeDraftAudio(view,selected.id))return;
              epoch++;checking=false;stopPlayback();showDraft();
              (quickComposer?recordStatus:draftStatus).textContent='Audio removed. Your text draft is unchanged.';(quickComposer?record:file).focus();
            };
            if(recording){
              voiceDraft.append(make('strong','Voice note draft'),
                audioControls('voice note draft',()=>state.draftAudioSource(view,selected.id),{compact:true}),
                remove);
            }else (quickComposer?voiceDraft:panel).append(make('p',item.name),
              audioControls('draft audio',()=>state.draftAudioSource(view,selected.id),{compact:quickComposer}),
              remove,make('p','Audio stays unsent. Remove it to add a text-only sample reply.'));
          }
          async function choose(chosen){
            if(!chosen)return;
            stopPlayback();
            const request=++epoch;checking=true;syncControls(state.draftAudio(view,selected.id));
            const stillHere=()=>dialog.open&&dialog.contains(form)&&request===epoch;
            draftStatus.textContent='Reading the audio file…';
            try{
              const saved=await state.setDraftAudio(view,selected.id,chosen,stillHere);
              if(!stillHere())return;
              if(saved){stopPlayback();draftStatus.textContent='Attached to this draft only. Nothing was sent.';}
              else draftStatus.textContent='Choose an MP3 or WAV file up to 10 MB.';
            }catch{if(stillHere())draftStatus.textContent='Could not read that audio file.';}
            finally{if(stillHere()){checking=false;file.value='';showDraft();}}
          }
          file.onchange=()=>choose(file.files?.[0]);
          trySample.onclick=()=>{
            const bytes=Uint8Array.from(atob(sampleInboxVoice.src.split(',')[1]),c=>c.charCodeAt(0));
            return choose(new File([bytes],'Art Club sample.mp3',{type:'audio/mpeg'}));
          };
          const recordingHint=make('p','Record up to 30 seconds. The microphone starts only if you allow it.');
          draft.append(badge,make('p','MP3 or WAV up to 10 MB. This plays the file as recorded and never uploads it.'),file,trySample);
          const initialAudio=state.draftAudio(view,selected.id);
          draft.open=Boolean(initialAudio&&!(quickComposer&&initialAudio.recorded));
          const showPhotoControls=canAttachPhoto||Boolean(currentPhoto());
          photoDetails.open=!!currentPhoto();
          if(quickComposer){
            const attachmentPanel=make('div');attachmentPanel.className='sample-inbox-attachment-options';
            if(showPhotoControls)attachmentPanel.append(photoDetails);
            if(canAttachPhoto)attachmentPanel.append(addVideoSample,addDocumentSample,make('p','Try one built-in attachment at a time. Uploads are off.'));
            else if(!showPhotoControls)attachmentPanel.append(make('p','Attachments are not available in this view.'));
            attachments.append(attachmentToggle,attachmentPanel);
            attachments.open=photoDetails.open;
            attachments.onkeydown=event=>{
              if(event.key!=='Escape'||!attachments.open)return;
              event.preventDefault();event.stopPropagation();
              attachments.open=false;attachmentToggle.focus();
            };
            footer=form;form.classList.add('sample-inbox-quick-composer');
            recordingHint.id='sample-inbox-record-hint';
            recordingHint.className='sample-inbox-visually-hidden';
            record.setAttribute('aria-label','Record voice note');
            record.setAttribute('aria-describedby',recordingHint.id);
            record.textContent='🎙';
            submit.setAttribute('aria-label','Add sample reply');
            submit.textContent='Send';
            box.rows=1;
            box.placeholder='Message';
            const bar=make('div');bar.className='sample-inbox-compose-bar';
            const controls=make('div');controls.className='sample-inbox-record-controls';
            controls.append(stopRecord,discard);
            label.classList.add('sample-inbox-visually-hidden');
            const textControl=make('div');textControl.className='sample-inbox-compose-text';textControl.append(label,box);
            bar.append(attachments,textControl,record,submit);
            form.append(quoteDraft,recordingHint,controls,recordStatus,voiceDraft,sampleDraftCard,bar,draftCount,status);
          }else{
            draft.append(recordingHint,record,stopRecord,discard,recordStatus,panel,draftStatus);
            form.append(quoteDraft,label,box,draftCount,draft,sampleDraftCard);
            if(showPhotoControls)form.append(photoDetails);
            form.append(submit,status);
          }
          showDraft();showSampleAttachment();
          if(showPhotoControls)showPhoto();
          form.addEventListener('submit',event=>{
            event.preventDefault();
            if(currentAttachment()){status.textContent='Draft attachments cannot be sent in this preview.';return;}
            if(readingPhoto||currentPhoto()){photoStatus.textContent='Draft photos cannot be sent in this preview.';return;}
            const item=state.draftAudio(view,selected.id),sendVoice=quickComposer&&item?.recorded;
            if(checking||phase!=='idle'||item&&!sendVoice){(quickComposer?recordStatus:draftStatus).textContent='Draft audio cannot be sent in this preview.';return;}
            if(sendVoice){
              if(!state.addSampleVoiceNote(view,selected.id)){status.textContent='Could not add your voice note. The draft is still here.';return;}
            }else{
              if(box.value.length>maxReplyText){status.textContent='Split or shorten the message before sending. Your draft has not been cut.';return;}
              if(!state.reply(view,selected.id,box.value)){status.textContent='Type a reply, or refresh if this sample conversation is full.';return;}
            }
            render(route,view,{noticeText:sendVoice?'Voice note added to this preview only. Nothing was sent.':'Sample reply added. It was not sent.',ownerName,onArchive,clock,profileLink,canReply,canAttachPhoto});
            if(quickComposer){
              const updated=dialog.querySelector('.sample-inbox-scroll');
              if(updated)updated.scrollTop=updated.scrollHeight;
              dialog.querySelector('#sample-inbox-draft')?.focus({preventScroll:true});
            }else dialog.querySelector('form [role="status"]')?.scrollIntoView({block:'nearest'});
          });
          if(!quickComposer)body.append(form);
        }else body.append(make('p','Read-only in this sample view.'));
      }
    }
    dialog.classList.toggle('sample-inbox-pinned',Boolean(footer));
    if(footer){
      const header=make('header');header.append(row,note);
      dialog.replaceChildren(header,body,footer);
    }else dialog.replaceChildren(row,note,body);
    if(!dialog.open){if(isPage())dialog.show();else dialog.showModal();}
    focus.focus();
    afterRender?.();
  }
  return {dialog,render,cancelMedia,dismiss,setPage};
}
