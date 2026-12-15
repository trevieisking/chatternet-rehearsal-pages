// Fictional capability restrictions. Not authentication or hosted enforcement.
const adminSampleAccounts=Object.freeze({
  'sample-meadow':{view:'owner',name:'Meadow Finch',context:'Community garden'},
  'sample-robin-art':{view:'member',name:'Robin Vale',context:'Art Club'}
});
const adminCapabilities=Object.freeze({
  posting:'Posting and comments',
  messaging:'Sending messages',
  media:'Adding media to posts and galleries',
  groups:'Creating and editing groups',
  events:'Creating and editing events',
  activities:'Creating polls and quizzes',
  market:'Selling on Chattermarket',
  dating:'Publishing and matching in Dating'
});
export function makeSampleAdminControls(now=()=>new Date()){
  const accounts=new Map(Object.entries(adminSampleAccounts).map(([id,row])=>[id,{...row,revision:0,restricted:new Set()}]));
  const byView=new Map([...accounts].map(([id,row])=>[row.view,id]));
  const history=[];
  const allowed=(view,key)=>Object.hasOwn(adminCapabilities,key)&&byView.has(view)&&!accounts.get(byView.get(view)).restricted.has(key);
  const rows=actor=>actor==='moderator'?[...accounts].map(([id,{name,context,revision,restricted}])=>({id,name,context,revision,restricted:[...restricted]})):[];
  function change(actor,id,expected,keys,reason){
    const row=accounts.get(id),note=typeof reason==='string'?reason.trim():'';
    if(actor!=='moderator'||!row||expected!==row.revision||!Array.isArray(keys)||keys.some(key=>!Object.hasOwn(adminCapabilities,key))||new Set(keys).size!==keys.length||note.length<3||note.length>240)return false;
    const before=[...row.restricted],after=Object.keys(adminCapabilities).filter(key=>keys.includes(key));
    const changed=Object.keys(adminCapabilities).filter(key=>before.includes(key)!==after.includes(key));
    if(!changed.length)return false;
    const at=now().toISOString();
    row.restricted=new Set(after);row.revision++;
    history.push({actor:'sample-site-moderator',id,revision:row.revision,at,note,restricted:changed.filter(k=>after.includes(k)),restored:changed.filter(k=>!after.includes(k))});
    return true;
  }
  return {allowed,rows,change,history:actor=>actor==='moderator'?history.map(x=>({...x,restricted:[...x.restricted],restored:[...x.restored]})).reverse():[],
    notices:view=>byView.has(view)?[...accounts.get(byView.get(view)).restricted].map(key=>adminCapabilities[key]):[]};
}
export function gateSampleMutations(state,controls,rules){
  return {...state,...Object.fromEntries(Object.entries(rules).map(([method,rule])=>{
    const {keys,deny=false,recheck,applies=()=>true}=Array.isArray(rule)?{keys:rule}:rule;
    return [method,(view,...args)=>{
      const pass=()=>!applies(...args)||keys.every(key=>controls.allowed(view,key));
      if(!pass())return deny;
      if(recheck){
        const i=recheck-1,supplied=args[i];
        args[i]=()=>pass()&&(typeof supplied!=='function'||supplied());
      }
      return state[method](view,...args);
    }];
  }))};
}
export function renderSampleAdminControls(target,state,actor,currentView,onChange){
  const doc=target.ownerDocument;
  const node=(tag,text='',attrs={})=>Object.assign(doc.createElement(tag),{textContent:text,...attrs});
  if(actor!=='moderator'){
    target.replaceChildren(node('h2','Admin unavailable',{tabIndex:-1}),node('p','Only the fictional moderator can manage restrictions.'));return;
  }
  const section=node('section','',{className:'card'});
  const title=node('h2','Account restrictions',{tabIndex:-1});
  const status=node('p');status.setAttribute('role','status');
  const choose=node('select','',{id:'admin-account-choice'});
  const panel=node('div');
  for(const row of state.rows(actor))choose.append(node('option',row.name+' · '+row.context,{value:row.id}));
  section.append(title,node('p','Fictional accounts only. Tick what this member cannot do. Clear a tick to restore that permission. Existing content and safety tools are not removed.'),
    node('label','Choose a sample account',{htmlFor:choose.id}),choose,status,panel,node('a','Back to Admin',{href:'#admin',className:'community-back'}));
  function draw(){
    const row=state.rows(currentView()).find(x=>x.id===choose.value);
    if(!row){panel.replaceChildren();return;}
    const form=node('form','',{className:'profile-builder-field'}),set=node('fieldset');
    set.append(node('legend','Restrict for '+row.name+' · '+row.context));
    const checks=Object.entries(adminCapabilities).map(([key,label])=>{
      const check=node('input','',{type:'checkbox',value:key,checked:row.restricted.includes(key)});
      const line=node('label');line.append(check,doc.createTextNode(' '+label));set.append(node('div'));
      set.lastElementChild.append(line);return check;
    });
    const reason=node('textarea','',{id:'admin-restriction-reason',required:true,minLength:3,maxLength:240,rows:2});
    const save=node('button','Save restrictions for '+row.name,{type:'submit',className:'primary'});
    form.append(set,node('label','Reason for this change',{htmlFor:reason.id}),reason,save);
    form.onsubmit=event=>{
      event.preventDefault();
      if(!form.isConnected||choose.value!==row.id||currentView()!==actor)return;
      if(!state.change(currentView(),row.id,row.revision,checks.filter(c=>c.checked).map(c=>c.value),reason.value)){
        status.textContent='No change saved. Change a permission and enter a reason, or reopen the account if it changed.';return;
      }
      status.textContent='Restrictions saved for '+row.name+' · '+row.context+'.';draw();onChange?.();panel.querySelector('button')?.focus();
    };
    const history=node('ul');
    for(const record of state.history(actor).filter(r=>r.id===row.id)){
      const line=[record.restricted.length?'Restricted: '+record.restricted.map(k=>adminCapabilities[k]).join(', '):'',record.restored.length?'Restored: '+record.restored.map(k=>adminCapabilities[k]).join(', '):''].filter(Boolean).join('. ');
      history.append(node('li',new Date(record.at).toLocaleString()+' · Sample moderator · '+line+'. Reason: '+record.note));
    }
    panel.replaceChildren(form,node('h3','Decision history'),history.children.length?history:node('p','No restriction changes yet.'));
  }
  choose.onchange=()=>{status.textContent='';draw();};
  target.replaceChildren(section);draw();
}
