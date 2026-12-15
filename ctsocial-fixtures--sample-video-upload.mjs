// Offline upload UI contract. No browser file, provider, credentials or network.
const running=phase=>phase==='uploading'||phase==='processing';
export function makeSampleUpload({mayUse,onChange=()=>{}}){
  let current=null;
  let state=Object.freeze({phase:'idle',progress:0,scope:null});
  function set(phase,progress=state.progress,scope=state.scope){
    state=Object.freeze({phase,progress,scope});onChange(state);
  }
  const valid=scope=>scope&&(
    (scope.audience==='private'&&scope.groupId===null)
    ||(scope.audience==='group'&&typeof scope.groupId==='string'&&scope.groupId.length>0)
  )&&mayUse(scope);
  function start(scope){
    if(running(state.phase)||!valid(scope))return null;
    const scoped=Object.freeze({audience:scope.audience,groupId:scope.groupId});
    current=Object.freeze({scope:scoped});
    set('uploading',0,scoped);
    return current;
  }
  function cancel(){
    if(!current)return false;
    current=null;set('cancelled');return true;
  }
  function advance(attempt,event){
    if(!attempt||attempt!==current)return false;
    if(!valid(attempt.scope)){
      current=null;set('cancelled',0,null);return false;
    }
    if(!event||!running(state.phase))return false;
    if(event.kind==='progress'&&state.phase==='uploading'&&Number.isInteger(event.value)&&event.value>state.progress&&event.value<=100){
      set('uploading',event.value);return true;
    }
    if(event.kind==='processing'&&state.phase==='uploading'&&state.progress===100){set('processing');return true;}
    if(event.kind==='failed'){current=null;set('failed');return true;}
    if(event.kind==='ready'&&state.phase==='processing'){current=null;set('ready');return true;}
    return false;
  }
  return {start,cancel,advance,read:()=>state,retry:()=>state.phase==='failed'?start(state.scope):null};
}

export function mountSampleVideoUpload(target,groups,{mayUse}){
  const doc=target.ownerDocument;
  const el=(tag,text='',attrs={})=>Object.assign(doc.createElement(tag),{textContent:text,...attrs});
  const label=(text,input)=>el('label',text,{htmlFor:input.id});
  const action=(text,attrs={})=>el('button',text,{type:'button',className:'community-back',...attrs});
  const panel=el('section','',{className:'card'}),heading=el('h3','Try a sample video upload',{id:'sample-upload-title'});
  panel.setAttribute('aria-labelledby',heading.id);
  const form=el('form','',{className:'profile-builder-field'});
  const audience=el('select','',{id:'sample-upload-audience'});
  const group=el('select','',{id:'sample-upload-group'});
  audience.append(el('option','Only me',{value:'private'}));
  if(groups.length)audience.append(el('option','Members of a group',{value:'group'}));
  group.append(el('option','Choose a group',{value:''}),...groups.map(row=>el('option',row.name,{value:row.id})));
  const groupLabel=label('Choose the exact group',group);
  const simulateError=el('input','',{type:'checkbox',id:'sample-upload-failure'});
  const failChoice=el('div');failChoice.append(simulateError,label('Make the first attempt fail (demo)',simulateError));
  const begin=action('Start sample upload',{type:'submit',className:'primary'});
  const cancel=action('Cancel sample upload'),retry=action('Retry sample upload');
  const progress=el('progress','',{id:'sample-upload-progress',max:100,value:0,hidden:true});
  progress.setAttribute('aria-label','Sample upload progress');
  const status=el('p','Choose who could see the sample. Nothing will be shared.',{className:'status'});
  status.setAttribute('role','status');status.tabIndex=-1;
  form.append(label('Sample video audience',audience),audience,groupLabel,group,failChoice,begin,cancel,retry,progress,status);
  panel.append(heading,el('p','This rehearses uploading and processing with a pretend clip. No file is picked, uploaded or published.'),form);
  target.append(panel);
  let timer=null,disposed=false;
  const accessible=scope=>!disposed&&target.contains(panel)&&mayUse(scope);
  const nameOf=scope=>scope?.audience==='group'?'Group only: '+(groups.find(row=>row.id===scope.groupId)?.name??'Unavailable group'):'Only me';
  function update(state){
    if(disposed)return;
    const busy=running(state.phase),groupMode=audience.value==='group';
    groupLabel.hidden=group.hidden=!groupMode;
    audience.disabled=group.disabled=simulateError.disabled=begin.disabled=busy;
    const restoreFocus=!busy&&doc.activeElement===cancel;
    cancel.hidden=!busy;retry.hidden=state.phase!=='failed';
    progress.hidden=!busy;
    if(state.phase==='processing')progress.removeAttribute('value');else progress.value=state.progress;
    if(state.phase==='uploading')status.textContent='Uploading sample: '+state.progress+'% · '+nameOf(state.scope);
    if(state.phase==='processing')status.textContent='Processing sample · '+nameOf(state.scope);
    if(state.phase==='ready')status.textContent='Sample ready for review · '+nameOf(state.scope)+'. Nothing was shared.';
    if(state.phase==='failed')status.textContent='The pretend upload failed. Retry the same sample and audience.';
    if(state.phase==='cancelled')status.textContent='Sample upload cancelled. Nothing was shared.';
    if(restoreFocus)(state.phase==='failed'?retry:status).focus();
  }
  const upload=makeSampleUpload({mayUse:accessible,onChange:update});
  update(upload.read());
  audience.onchange=()=>update(upload.read());
  const stopTimer=()=>{if(timer!==null)clearTimeout(timer);timer=null;};
  function simulate(attempt,fail){
    const sequence=[{kind:'progress',value:28},{kind:'progress',value:62},
      ...(fail?[{kind:'failed'}]:[{kind:'progress',value:100},{kind:'processing'},{kind:'ready'}])];
    function next(){
      if(!sequence.length)return;
      const event=sequence.shift();
      timer=setTimeout(()=>{
        timer=null;
        if(upload.advance(attempt,event))next();
      },event.kind==='ready'?450:190);
    }
    next();
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if(!target.contains(panel))return;
    const scope={audience:audience.value,groupId:audience.value==='group'?group.value:null};
    const attempt=upload.start(scope);
    if(!attempt){status.textContent='Choose an available audience before starting.';if(!group.hidden)group.focus();return;}
    stopTimer();simulate(attempt,simulateError.checked);cancel.focus();
  };
  cancel.onclick=()=>{if(upload.cancel()){stopTimer();begin.focus();}};
  retry.onclick=()=>{
    const attempt=upload.retry();
    if(!attempt){status.textContent='That audience is no longer available. Choose an available audience.';return;}
    stopTimer();simulate(attempt,false);cancel.focus();
  };
  const stop=()=>{stopTimer();upload.cancel();};
  return {stop,dispose:()=>{disposed=true;stop();}};
}
