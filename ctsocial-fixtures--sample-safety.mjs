// Fictional contact relationships only. Separate from display/default settings.
const safetyPeople=Object.freeze({
  'sample-robin-art': 'Robin Vale · Art Club',
  'sample-robin-walk': 'Robin Vale · Walking Club'
});
const contactActors=Object.freeze({owner:'sample-meadow',member:'sample-robin-art'});
const contactPeers=['sample-meadow',...Object.keys(safetyPeople)];
const contactHighlights=Object.freeze({'sample-meadow':['Photography'],'sample-robin-art':['Photography'],'sample-robin-walk':['Photography']});
export function makeSampleSafety({visible=()=>true}={}){
  const blocked=new Map(),muted=new Set(),pairs=new Map(),recommend=new Set(['sample-robin-walk']),dismissed=new Set();
  const actor=view=>Object.hasOwn(contactActors,view)?contactActors[view]:null;
  const pair=(a,b)=>[a,b].sort().join('|');
  const edge=(a,b)=>a+'|'+b;
  const art='sample-robin-art',meadow='sample-meadow';
  pairs.set(pair(meadow,art),{state:'friend',rev:0});
  let sequence=0;
  const counterpart=(view,id)=>!!actor(view)&&contactPeers.includes(id)&&actor(view)!==id;
  const blockedEither=(a,b)=>blocked.has(edge(a,b))||blocked.has(edge(b,a));
  const canOpenProfile=(view,id)=>!actor(view)||!blockedEither(actor(view),id);
  const canRequest=(view,id)=>counterpart(view,id)&&canOpenProfile(view,id)&&visible(actor(view),id)&&visible(id,actor(view));
  function connection(view,id){
    if(!counterpart(view,id)||!canOpenProfile(view,id))return null;
    const a=actor(view),r=pairs.get(pair(a,id));
    if(!r)return {state:'none',rev:0};
    if(r.state==='friend'||r.state==='none')return {...r};
    if(!canRequest(view,id))return null;
    return {state:r.from===a?'sent':'received',rev:r.rev};
  }
  function request(view,id,action,revision){
    const current=connection(view,id),a=actor(view);
    if(!current||current.rev!==revision)return false;
    const key=pair(a,id);
    if(action==='send'&&current.state==='none'&&canRequest(view,id)){
      pairs.set(key,{state:'pending',from:a,rev:++sequence});return true;
    }
    if(action==='accept'&&current.state==='received'&&canRequest(view,id)){
      pairs.set(key,{state:'friend',rev:++sequence});return true;
    }
    if((action==='remove'&&current.state==='friend')||(action==='withdraw'&&current.state==='sent')||(action==='decline'&&current.state==='received')){
      pairs.set(key,{state:'none',rev:++sequence});return true;
    }
    return false;
  }
  function suggestionReason(view,id){
    const a=actor(view);
    if(!a||!recommend.has(a)||!canRequest(view,id)||!recommend.has(id)||pairs.has(pair(a,id)))return null;
    const common=contactHighlights[a]?.filter(x=>contactHighlights[id]?.includes(x))??[];
    return common.length?'Shared sample interest: '+common.join(', '):null;
  }
  return {
    actor, canRequest, connection, request,
    mayManage:counterpart,canOpenProfile,
    canOpenThread(view,peer){
      // Thread data supplies the original owner's counterpart, even when viewed from the other end.
      const a=actor(view);return a===art&&peer===art?!blockedEither(meadow,art):canOpenProfile(view,peer);
    },
    isMuted(view,peer){return !!actor(view)&&muted.has(edge(actor(view),peer));},
    stillFriends(view,id){return connection(view,id)?.state==='friend';},
    recommendationsEnabled:view=>!!actor(view)&&recommend.has(actor(view)),
    setRecommendations(view,enabled){
      const a=actor(view);if(!a||typeof enabled!=='boolean')return false;
      if(enabled)recommend.add(a);else recommend.delete(a);return true;
    },
    suggestions(view,ids){
      const a=actor(view);
      if(!a||!recommend.has(a))return [];
      return ids.flatMap(id=>{
        if(dismissed.has(edge(a,id)))return [];
        const reason=suggestionReason(view,id);
        return reason?[{id,reason}]:[];
      });
    },
    dismissSuggestion(view,id){
      if(!this.suggestions(view,[id]).length)return false;
      dismissed.add(edge(actor(view),id));return true;
    },
    restoreSuggestion(view,id){
      if(!suggestionReason(view,id))return false;
      return dismissed.delete(edge(actor(view),id));
    },
    setBlock(view,id,enabled){
      if(!counterpart(view,id)||typeof enabled!=='boolean')return false;
      const a=actor(view),key=edge(a,id);
      if(blocked.has(key)===enabled)return false;
      if(enabled){blocked.set(key,true);pairs.set(pair(a,id),{state:'none',rev:++sequence});}
      else blocked.delete(key);
      return true;
    },
    setMute(view,id,enabled){
      if(!counterpart(view,id)||typeof enabled!=='boolean')return false;
      const key=edge(actor(view),id);if(muted.has(key)===enabled)return false;
      if(enabled)muted.add(key);else muted.delete(key);return true;
    },
    entries(view){
      const a=actor(view);
      return !a?[]:contactPeers.filter(id=>id!==a).map(id=>({id,label:safetyPeople[id]??'Meadow Finch',blocked:blocked.has(edge(a,id)),muted:muted.has(edge(a,id))}));
    }
  };
}

export function sampleSafetyProfile(doc,view,id,state,onChange){
  if(!state.mayManage(view,id))return null;
  const el=(tag,text)=>Object.assign(doc.createElement(tag),{textContent:text});
  const button=text=>Object.assign(el('button',text),{type:'button'});
  const panel=el('section','');
  panel.append(el('h3','Safety'),el('p','Applies only to these sample accounts. Refresh clears changes.'));
  const mute=button(state.isMuted(view,id)?'Unmute conversation alerts':'Mute conversation alerts');
  const block=button('Block this person');
  const actions=el('div','');actions.className='row';
  actions.append(mute,block);
  panel.append(actions);
  mute.addEventListener('click',()=>{
    const next=!state.isMuted(view,id);
    if(state.setMute(view,id,next)){
      mute.textContent=next?'Unmute conversation alerts':'Mute conversation alerts';
      onChange(next?'Conversation alerts muted. The conversation stays in Inbox.':'Conversation alerts unmuted.');
    }
  });
  block.addEventListener('click',()=>{
    const confirmation=el('p','Block '+(safetyPeople[id]??'Meadow Finch')+'? Both sample accounts will lose access to this conversation and each other’s profiles. Unblocking won’t add them back as a friend.');
    const confirm=button('Confirm block'),cancel=button('Cancel block');
    const box=el('div','');
    box.append(confirmation,confirm,cancel);
    actions.hidden=true;
    panel.append(box);
    cancel.addEventListener('click',()=>{box.remove();actions.hidden=false;block.focus();});
    confirm.addEventListener('click',()=>{
      if(state.setBlock(view,id,true))onChange('Person blocked in this sample. Manage blocks in Settings.',true);
    });
    confirm.focus();
  });
  return panel;
}

export function sampleSafetySettings(doc,view,state,onChange){
  if(!state.actor(view))return null;
  const make=(tag,text)=>Object.assign(doc.createElement(tag),{textContent:text});
  const section=make('section','');section.className='card';
  const heading=make('h2','Safety');heading.tabIndex=-1;
  const help=make('p','Manage sample blocks and muted Inbox alerts here. Restore defaults does not change these choices. Refresh clears all sample changes.');
  const list=make('ul','');
  const empty=make('p','No blocked people or muted conversations in this sample.');
  const note=make('p','');note.setAttribute('role','status');
  section.append(heading,help,list,empty,note);
  const draw=(returnId)=>{
    const rows=state.entries(view).filter(p=>p.blocked||p.muted);
    list.replaceChildren();list.hidden=!rows.length;empty.hidden=!!rows.length;
    let focus;
    for(const p of rows){
      const row=make('li','');row.append(make('p',p.label));
      const add=(label,kind,action,notice)=>{
        const b=Object.assign(make('button',label),{type:'button'});
        b.setAttribute('aria-label',label+' '+p.label);
        b.addEventListener('click',()=>{
          if(action(view,p.id,false)){
            note.textContent=notice;onChange();draw({id:p.id,kind});
          }
        });
        if(returnId?.id===p.id&&returnId.kind!==kind)focus=b;
        row.append(b);
      };
      if(p.blocked)add('Unblock','block',state.setBlock,'Person unblocked. They were not added back as a friend.');
      if(p.muted)add('Unmute alerts','mute',state.setMute,'Inbox alerts unmuted.');
      list.append(row);
    }
    if(returnId)(focus??heading).focus();
  };
  draw();
  return section;
}
