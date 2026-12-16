import {sampleProfileAudienceValid,sampleProfileAudienceLabel,appendSampleProfileAudiences,renderSampleChosenProfiles} from './ctsocial-fixtures--sample-settings.mjs?v=profile-settings-return-20261216';
// Offline profile setup. These are new draft prompts, not recovered legacy text.
const builderGroups=['Account basics','Introduce yourself','What you enjoy','Find your people'];
export function sampleBuilderQuestions(){
  return [
    ['name','Display name','name',true],['handle','Choose a username','handle',true],
    ['profile','Who can open your profile?','profile',true],['posts','Default audience for new posts','posts',true],
    ['rules','Agree to the sample community rules','check',true],
    ['bio','A little about you','long'],['town','Town or broad area','short'],['interests','Your main interests','long'],
    ['languages','Languages you like to use','short'],['hereFor','What brings you to Chatternet?','long'],
    ['music','Music you enjoy','short'],['film','Favourite films or shows','short'],['books','What you like to read','short'],
    ['games','Games you enjoy','short'],['sports','Sports or outdoor activities','short'],
    ['crafts','Creative projects or hobbies','short'],['food','Favourite food or cooking interests','short'],
    ['skill','A skill you’re learning','short'],['communities','Communities you’d like to find','short'],
    ['starter','A conversation starter','long']
  ].map(([id,label,type,required=false])=>({id,label,type,required}));
}
function builderLimit(type,id){return id==='town'?60:type==='long'?(id==='bio'?320:150):80;}
function cleanedBuilderValue(question,value){return typeof value==='string'?value.trim().slice(0,builderLimit(question.type,question.id)):'';}
export function validateSampleBuilder(draft,step=null,{editing=false}={}){
  const questions=sampleBuilderQuestions(), rows=step===null?questions:questions.slice(step*5,(step+1)*5);
  const errors={};
  for(const q of rows){
    if(!q.required||(editing&&q.id==='rules'))continue;
    const raw=draft[q.id];
    if(q.id==='name'&&(typeof raw!=='string'||!raw.trim()||raw.trim().length>40))errors[q.id]='Enter a display name up to 40 characters.';
    if(q.id==='handle'&&!(editing&&raw==='')&&(typeof raw!=='string'||!/^\w[\w-]{2,23}$/.test(raw.trim())))errors[q.id]='Use 3–24 letters, numbers, underscores or dashes.';
    if(q.id==='profile'&&!sampleProfileAudienceValid(raw))errors[q.id]='Choose who can open your profile.';
    if(q.id==='posts'&&!sampleProfileAudienceValid(raw))errors[q.id]='Choose a starting audience for new posts.';
    if(q.id==='rules'&&raw!==true)errors[q.id]='Confirm the sample rules before continuing.';
  }
  return errors;
}
export function makeSampleProfileBuilder(settings){
  let active=null,setupSaved=false,activeMode='setup';
  const owner='owner';
  function begin(view,mode=activeMode){
    if(view!==owner)return null;
    if(mode!==activeMode){active=null;activeMode=mode;}
    const useCurrent=setupSaved||mode==='edit';
    if(!active){
      const current=settings.read(view);
      active={draft:{name:current.profileName,handle:current.profileHandle??'',profile:useCurrent?current.profileAudience:'',profileSelected:[...current.profileSelected],posts:useCurrent?current.postAudience:'',postSelected:[...current.postSelected],rules:setupSaved,bio:current.profileBio,town:current.profileTown,interests:current.profileInterests},visible:{bio:current.bioVisible,town:current.townVisible,interests:current.interestsVisible}};
      for(const [id,row] of Object.entries(current.profileExtras??{})){active.draft[id]=row.value;active.visible[id]=row.visible;}
    }
    return {draft:{...active.draft,profileSelected:[...active.draft.profileSelected],postSelected:[...active.draft.postSelected]},visible:{...active.visible}};
  }
  function set(view,id,value,shown){
    if(!begin(view))return false;
    if(id==='profileSelected'||id==='postSelected'){active.draft[id]=Array.isArray(value)?[...value]:[];return true;}
    const question=sampleBuilderQuestions().find(row=>row.id===id);
    if(!question)return false;
    if(shown!==undefined&&!question.required)active.visible[id]=shown===true;
    if(value!==undefined)active.draft[id]=value;
    return true;
  }
  function finish(view){
    const state=begin(view);
    if(!state||Object.keys(validateSampleBuilder(state.draft,null,{editing:activeMode==='edit'})).length)return null;
    const {draft,visible}=state;
    const optional=Object.fromEntries(sampleBuilderQuestions().filter(x=>!x.required).map(q=>[q.id,{label:q.label,value:cleanedBuilderValue(q,draft[q.id]),visible:visible[q.id]===true}]));
    const extra=Object.fromEntries(Object.entries(optional).filter(([key,row])=>!['bio','town','interests'].includes(key)&&row.value));
    const saved=settings.save(view,{profileName:draft.name,profileHandle:draft.handle.trim().toLowerCase(),profileAudience:draft.profile,profileSelected:draft.profileSelected,
      postAudience:draft.posts,postSelected:draft.postSelected,profileBio:optional.bio.value,profileTown:optional.town.value,profileInterests:optional.interests.value,
      bioVisible:optional.bio.visible,townVisible:optional.town.visible,interestsVisible:optional.interests.visible,profileExtras:extra});
    if(saved){active=null;if(activeMode==='setup')setupSaved=true;}
    return saved;
  }
  return {begin,set,finish,clear(view){if(view===owner)active=null;}};
}
export function renderSampleProfileBuilder(target,state,{view,currentView,finish,editing=false}){
  const d=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const page=make('section');page.className='card';
  const heading=make('h2',editing?'Edit your 20 profile answers':'20-question profile setup');heading.tabIndex=-1;
  const back=Object.assign(make('a',editing?'Back to Settings':'Back to Profile'),{href:editing?'#settings':'#profile',className:'community-back'});
  if(!state.begin(view,editing?'edit':'setup')){page.append(make('h2','Profile questions unavailable'),back);target.replaceChildren(page);return;}
  if(editing)back.onclick=()=>state.clear(view);
  const content=make('div'),notice=make('p');notice.setAttribute('role','status');
  page.append(heading,make('p',editing?'Review or change the answers on your sample profile.':'Stage 2 of 2 · Profile questions. You can change your answers later in Settings.'),make('p',editing?'Edits stay in this preview. No account is created or updated. Your optional answers can stay blank or visible only to you.':'Fictional signup rehearsal. It builds a profile in this tab, but never creates an account. Five questions are required; the rest can be skipped.'),notice,content,back);
  const stillHere=()=>currentView()===view&&target.contains(page);
  let step=0;
  function draw(){
    const {draft,visible}=state.begin(view);
    content.replaceChildren();
    const sub=make('h3',step===4?'Review your profile':'Step '+(step+1)+' of 4 · '+builderGroups[step]);sub.tabIndex=-1;content.append(sub);
    if(step===4){
      content.append(make('p','Profile: '+draft.name+(draft.handle?' (@'+draft.handle+')':'')),make('p','Profile audience: '+sampleProfileAudienceLabel(draft.profile)+' · New post default: '+sampleProfileAudienceLabel(draft.posts)));
      for(const q of sampleBuilderQuestions().filter(q=>!q.required)){
        const answer=cleanedBuilderValue(q,draft[q.id]);if(answer)content.append(make('p',q.label+': '+answer+' · '+(visible[q.id]?'Show on profile':'Only me')));
      }
      if(editing)content.append(make('p','Only answers marked “Show on profile” can be seen by people allowed to open your profile.'));
      const apply=Object.assign(make('button',editing?'Save sample answers':'Save sample profile'),{type:'button'});
      apply.onclick=()=>{if(!stillHere())return;if(state.finish(view))finish();else notice.textContent='Could not save these answers. Check them and try again.';};
      content.append(apply);
    }else{
      const form=make('form');form.noValidate=true;
      const rows=sampleBuilderQuestions().slice(step*5,(step+1)*5);
      rows.forEach((q,index)=>{
        const area=make('div');area.className='profile-builder-field';
        if(editing&&q.id==='rules'){
          area.append(make('p','5. Community rules apply to everyone. No new agreement is needed to edit your profile.'));
          form.append(area);return;
        }
        const required=q.required&&!(editing&&q.id==='handle');
        const input=make(q.type==='profile'||q.type==='posts'?'select':q.type==='long'?'textarea':'input');
        input.id='signup-'+q.id;input.required=required;
        const label=Object.assign(make('label',String(step*5+index+1)+'. '+q.label+(required?' (required)':' (optional)')),{htmlFor:input.id});
        if(q.type==='check'){
          input.type='checkbox';input.checked=!!draft[q.id];
          area.append(input,label,make('p','Treat people with respect. Don’t post scams or expose someone else’s private information.'));
          input.onchange=()=>{if(stillHere())state.set(view,q.id,input.checked);};
        }else{
          if(q.type==='profile'||q.type==='posts'){
            appendSampleProfileAudiences(input,true);
            input.onchange=()=>{if(stillHere())state.set(view,q.id,input.value);};
          }else{
            input.maxLength=q.type==='name'?40:q.type==='handle'?24:builderLimit(q.type,q.id);
            if(q.type==='long')input.rows=3;
            input.oninput=()=>{if(stillHere())state.set(view,q.id,input.value);};
          }
          input.value=draft[q.id]??'';area.append(label,input);
          if(q.type==='profile'||q.type==='posts'){
            const selectedKey=q.type==='profile'?'profileSelected':'postSelected';
            const chooser=renderSampleChosenProfiles(d,draft[selectedKey],next=>{if(stillHere())state.set(view,selectedKey,next);},q.type==='profile'?'setup-chosen':'setup-post-chosen');
            chooser.hidden=input.value!=='Selected';area.append(chooser);
            input.onchange=()=>{if(stillHere()){state.set(view,q.id,input.value);chooser.hidden=input.value!=='Selected';}};
          }
        }
        if(!q.required){
          const show=Object.assign(make('input'),{type:'checkbox',id:input.id+'-visible',checked:visible[q.id]===true});
          const shown=Object.assign(make('label','Show '+q.label.toLowerCase()+' on profile'),{htmlFor:show.id});
          show.onchange=()=>{if(stillHere())state.set(view,q.id,undefined,show.checked);};
          area.append(show,shown);
        }
        form.append(area);
      });
      const next=Object.assign(make('button',step===3?'Review answers':'Next'),{type:'submit'});
      form.append(next);form.onsubmit=e=>{
        e.preventDefault();if(!stillHere())return;
        const errors=validateSampleBuilder(state.begin(view).draft,step,{editing});
        const first=Object.keys(errors)[0];
        if(first){notice.textContent=errors[first];d.getElementById('signup-'+first)?.focus();return;}
        step++;notice.textContent='';draw();content.querySelector('h3')?.focus();
      };
      content.append(form);
    }
    if(step>0){
      const previous=Object.assign(make('button','Previous step'),{type:'button'});
      previous.onclick=()=>{if(!stillHere())return;step--;notice.textContent='';draw();content.querySelector('h3')?.focus();};
      content.append(previous);
    }
  }
  target.replaceChildren(page);draw();
}
