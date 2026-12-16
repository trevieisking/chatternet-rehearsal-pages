import {readBlogImage} from './ctsocial-fixtures--sample-blogs.mjs';
import {validSamplePostPicture} from './ctsocial-fixtures--sample-post-picture.mjs';
// Two invented groups rehearse membership without modifying any recovered group.
const lifecycleGroups=Object.freeze([
  Object.freeze({id:'77777777-7777-4777-8777-777777777777',name:'Garden Club',privacy:'public',mode:'join',owner:'owner',about:'We plan what to grow and look after the sample community beds together.',description:'A sample group for community growing.',post:'Garden Club members: choose what to plant in the shared beds.'}),
  Object.freeze({id:'88888888-8888-4888-8888-888888888888',name:'Photo Walks',privacy:'private',mode:'request',owner:'owner',about:'We share photography tips and plan small sample photo walks together.',description:'A sample request-only photography group.',post:'Photo Walks members: meet at the courtyard fountain for the sample walk.'})
]);
const lifecyclePeople=Object.freeze({member:'Active group member',pending:'Pending group applicant',blocked:'Group-blocked sample viewer'});
const presetGroupRules=['Be respectful','No spam or advertising','Keep posts on topic','Protect other members’ privacy','No harassment or hate','Ask before sharing someone else’s work'];
const presetJoinQuestions=['Why would you like to join this group?','What interests you most about this group?','How did you hear about us?'];
function groupTextOptions(picked,custom,options,max){
  if(!Array.isArray(picked)||picked.some(x=>!options.includes(x))||!Array.isArray(custom)||custom.some(x=>typeof x!=='string'||x.trim().length>180))return null;
  const select=[...new Set(picked)],typed=[...new Set(custom.map(x=>x.trim()).filter(x=>x&&!select.includes(x)))];
  if(select.length+typed.length>max)return null;
  return {select,typed,all:[...select,...typed]};
}
export function makeSampleGroupLifecycle(mayReadOwner=()=>true){
  const groups=new Map(lifecycleGroups.map(g=>[g.id,{...g,cover:null}]));
  const entries=new Map(lifecycleGroups.map(g=>[g.id,new Map()])), applications=new Map(lifecycleGroups.map(g=>[g.id,new Map()]));
  let next=0;
  const leaveListeners=new Set();
  const get=id=>groups.get(id)??null;
  const canCreate=view=>['owner','member'].includes(view);
  const canManage=(view,id)=>!!get(id)&&get(id).owner===view;
  function saveGroup(view,input,id=null){
    if(!input||(id?!canManage(view,id):!canCreate(view) || groups.size>=22))return null;
    const previous=get(id),mode=previous?.mode??input.mode;
    const rules=groupTextOptions(input.rulePresets??previous?.rules?.select??[],input.customRules??previous?.rules?.typed??[],presetGroupRules,8);
    const questions=groupTextOptions(input.questionPresets??previous?.questions?.select??[],input.customQuestions??previous?.questions?.typed??[],presetJoinQuestions,6);
    if(!rules||!questions||mode==='join'&&questions.all.length)return null;
    const name=typeof input.name==='string'?input.name.trim():'';
    const about=typeof input.about==='string'?input.about.trim():'';
    const description=typeof input.description==='string'?input.description.trim():'';
    const alt=typeof input.cover?.alt==='string'?input.cover.alt.trim():'';
    const cover=input.cover?{src:input.cover.src,alt:!alt||alt==='Cover image for '+previous?.name?'Cover image for '+name:alt}:null;
    if(!['join','request'].includes(mode)||!name||name.length>60||!about||about.length>700||description.length>130||cover&&!validSamplePostPicture(cover))return null;
    const key=id??('99999999-9999-4999-8999-'+String(++next).padStart(12,'0'));
    groups.set(key,{id:key,name,about,description,cover,mode,privacy:mode==='join'?'public':'private',owner:view,post:previous?.post??'',rules,questions});
    if(!id){entries.set(key,new Map());applications.set(key,new Map());}
    else if(JSON.stringify(rules.all)!==JSON.stringify(previous.rules?.all??[])||JSON.stringify(questions.all)!==JSON.stringify(previous.questions?.all??[])){
      for(const [who,role] of entries.get(key))if(role==='pending'){entries.get(key).set(who,'resubmit');applications.get(key).delete(who);}
    }
    return key;
  }
  const allowed=view=>view==='owner'||Object.hasOwn(lifecyclePeople,view);
  function status(view,id){
    if(!allowed(view)||!get(id))return null;
    return canManage(view,id)?'owner':entries.get(id).get(view)??'visitor';
  }
  function change(view,id,action,input={}){
    if(!allowed(view))return false;
    const group=get(id),previous=status(view,id);
    if(!group)return false;
    const members=entries.get(id);
    if(['join','request'].includes(action)&&group.rules?.all?.length&&input?.agreed!==true)return false;
    if(action==='join'&&group.mode==='join'&&previous==='visitor')members.set(view,'active');
    else if(action==='request'&&group.mode==='request'&&['visitor','declined','resubmit'].includes(previous)){
      const questions=group.questions?.all??[],answers=input?.answers??[];
      if(!Array.isArray(answers)||answers.length!==questions.length||answers.some(x=>typeof x!=='string'||!x.trim()||x.trim().length>350))return false;
      applications.get(id).set(view,questions.map((question,i)=>({question,answer:answers[i].trim()})));
      members.set(view,'pending');
    }
    else if(action==='cancel'&&['pending','resubmit'].includes(previous)){members.delete(view);applications.get(id).delete(view);}
    else if(action==='leave'&&previous==='active'){
      members.delete(view);
      for(const listener of leaveListeners)listener(view,id);
    }
    else return false;
    return true;
  }
  function decide(view,id,applicant,action){
    if(!canManage(view,id)||get(id)?.mode!=='request'||status(applicant,id)!=='pending'||!['approve','decline'].includes(action))return false;
    entries.get(id).set(applicant,action==='approve'?'active':'declined');applications.get(id).delete(applicant);return true;
  }
  function groupProjection(view,id){
    const group=get(id),role=status(view,id);
    if(!group||!role)return null;
    const isMember=['active','owner'].includes(role);
    const visible=(isMember||group.mode==='join')&&(role==='owner'||mayReadOwner(view,group.owner));
    const {post,about,cover,owner,rules,questions,...metadata}=group;
    return {...metadata,role,rules:[...(rules?.all??[])],questions:[...(questions?.all??[])],
      ...(role==='owner'?{rulePresets:[...(rules?.select??[])],customRules:[...(rules?.typed??[])],questionPresets:[...(questions?.select??[])],customQuestions:[...(questions?.typed??[])]}:{}),about:visible?about:'',cover:visible&&cover?{...cover}:null,posts:post&&isMember&&(role==='owner'||mayReadOwner(view,owner))?[post]:[]};
  }
  function extendFeed(view,result){
    if(result?.state!=='ready'||!allowed(view))return result;
    const opened=[...groups.values()].map(g=>groupProjection(view,g.id)).filter(g=>['active','owner'].includes(g.role));
    return {...result,groups:[...result.groups,...opened.map(({id,name,description,privacy})=>({id,name,description,privacy}))],posts:[...result.posts,...opened.flatMap(group=>
      group.posts.map(text=>({id:'sample-group-welcome-'+group.id,groupId:group.id,text,own:false,reactionCount:0,comments:[]})))]};
  }
  const requests=(view,id)=>canManage(view,id)&&get(id)?.mode==='request'?[...entries.get(id)].filter(([,state])=>state==='pending').map(([who])=>({id:who,label:lifecyclePeople[who]??'Group owner sample view',answers:(applications.get(id).get(who)??[]).map(row=>({...row}))})):[];
  function groupRoster(view,id){
    if(!['owner','active'].includes(status(view,id)))return [];
    const owner=get(id).owner;
    const name=actor=>lifecyclePeople[actor]??'Group owner sample view';
    return [{view:owner,label:name(owner),role:'owner'},...[...entries.get(id)].filter(([,role])=>role==='active').map(([actor])=>({view:actor,label:name(actor),role:'member'}))];
  }
  return {status,change,decide,onMembershipLeave:listener=>leaveListeners.add(listener),groupProjection,extendFeed,requests,canCreate,canManage,saveGroup,groupRoster,groupOwner:id=>get(id)?.owner,has:id=>!!get(id),list:view=>[...groups.values()].map(g=>groupProjection(view,g.id)).filter(Boolean)};
}
export function mountSampleGroupDiscovery(target,state,view){
  const doc=target.ownerDocument;
  if(state.canCreate(view)){
    const link=doc.createElement('a');link.className='community-back';link.href='#group-new';link.textContent='Create group';
    const heading=target.querySelector('h2');heading?.after(link);
  }
  for(const group of state.list(view)){
    const area=target.querySelector(group.role==='active'||group.role==='owner'?'[aria-labelledby="my-groups-heading"]':'[aria-labelledby="discover-groups-heading"]');
    if(!area)continue;
    let list=area.querySelector('ul');
    if(!list){area.querySelector('p')?.remove();list=doc.createElement('ul');area.append(list);}
    const item=doc.createElement('li'),link=doc.createElement('a'),text=doc.createElement('small');
    link.href='#group='+group.id+'&from=groups';link.textContent=group.name;
    link.dataset.groupOrigin='groups:'+group.id;
    const labels={owner:'You manage this group',active:'Joined',pending:'Request pending',declined:'Request declined',resubmit:'Request needs updating',visitor:group.mode==='join'?'Open to join':'Request to join'};
    item.dataset.sampleGroupRole=group.role;
    text.textContent=labels[group.role];item.append(link,text);list.append(item);
  }
}
// Filter only group rows already visible in the fixture's two directory sections.
export function mountSampleGroupDirectoryFilters(target,{query='',scope='all',save=()=>{}}={}){
  const doc=target.ownerDocument,make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const mine=target.querySelector('[aria-labelledby="my-groups-heading"]');
  const discover=target.querySelector('[aria-labelledby="discover-groups-heading"]');
  if(!mine||!discover)return;
  const panel=make('section');panel.className='groups-filter';
  panel.setAttribute('aria-label','Find groups');
  const label=Object.assign(make('label','Search groups'),{htmlFor:'groups-search'});
  const input=Object.assign(make('input'),{type:'search',id:'groups-search',maxLength:100,value:query});
  input.placeholder='Group name or description';
  input.setAttribute('aria-describedby','groups-filter-status');
  const clear=Object.assign(make('button','Clear group search'),{type:'button'});
  const row=make('div');row.className='groups-filter-search';row.append(input,clear);
  const choose=make('div');choose.className='groups-filter-scopes';
  choose.setAttribute('role','group');choose.setAttribute('aria-label','Groups to show');
  const scopes=[['all','All groups'],['joined','Joined'],['discover','Discover'],['requests','My requests']];
  const controls=new Map();
  for(const [value,title] of scopes){
    const b=Object.assign(make('button',title),{type:'button'});
    b.onclick=()=>{scope=value;draw();};controls.set(value,b);choose.append(b);
  }
  const status=make('p');status.id='groups-filter-status';status.setAttribute('role','status');
  const feed=Object.assign(make('a','See posts from my groups'),{href:'#my-group-posts',className:'community-back'});
  panel.append(label,row,choose,status,feed);
  mine.before(panel);
  function draw(){
    const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const sections=[['joined',mine],['discover',discover]];
    let hits=0;
    const requests=scope==='requests';
    const discoverTitle=discover.querySelector('#discover-groups-heading');
    if(discoverTitle)discoverTitle.textContent=requests?'Your group requests':'Discover';
    for(const [side,section] of sections){
      section.hidden=scope!=='all'&&(requests?side!=='discover':scope!==side);
      const rows=[...section.querySelectorAll(':scope > ul > li')];
      let visible=0;
      for(const entry of rows){
        const source=entry.textContent.toLowerCase();
        const requested=['pending','declined','resubmit'].includes(entry.dataset.sampleGroupRole);
        entry.hidden=(requests&&!requested)||(terms.length>0&&!terms.every(term=>source.includes(term)));
        if(!entry.hidden)visible++;
      }
      let empty=section.querySelector('[data-groups-filter-empty]');
      if(!empty){empty=make('p','No matching groups in this section.');empty.dataset.groupsFilterEmpty='';section.append(empty);}
      empty.textContent=requests?(terms.length?'No matching requests.':'You have no group requests in this preview.'):'No matching groups in this section.';
      empty.hidden=(!requests&&terms.length===0)||visible>0;
      const baseline=section.querySelector(':scope > p:not([data-groups-filter-empty])');
      if(baseline)baseline.hidden=requests||terms.length>0;
      if(!section.hidden)hits+=visible;
    }
    for(const [value,b] of controls)b.setAttribute('aria-pressed',String(scope===value));
    status.textContent=hits+' '+(terms.length?'matching ':'')+(requests?(hits===1?'request':'requests'):(hits===1?'group':'groups'))+'.';
    clear.disabled=!input.value;
    save(input.value,scope);
  }
  input.addEventListener('input',draw);
  clear.onclick=()=>{input.value='';draw();input.focus();};
  draw();
}
export function renderSampleGroupLifecycle(target,state,view,id,{currentView,from,workspaceLinks=null}){
  const doc=target.ownerDocument,make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const page=make('section');page.className='card';
  const title=make('h2');title.tabIndex=-1;
  const status=make('p');status.setAttribute('role','status');
  const membership=make('section');
  membership.className='group-membership-strip';
  membership.setAttribute('aria-label','Group membership');
  const body=make('div');
  const back=Object.assign(make('a',from==='home'?'Back to Home':from==='feed'?'Back to Feed':from==='my-group-posts'?'Back to My group posts':'Back to Groups'),{href:from==='home'?'#home':from==='feed'?'#feed':from==='my-group-posts'?'#my-group-posts':'#groups',className:'community-back'});
  page.append(title,status,membership,body,back);
  function action(label,onClick){
    const b=make('button',label);b.type='button';b.onclick=()=>{if(target.contains(b)&&currentView()===view)onClick();};return b;
  }
  function draw(message=''){
    const row=state.groupProjection(view,id);
    body.replaceChildren();membership.replaceChildren();membership.hidden=!row;status.textContent=message;
    body.classList.remove('group-overview-layout');page.classList.remove('group-custom-theme','group-overview-page');
    for(const key of ['layout','menu','placement','tabColor','menuColor'])delete page.dataset[key];
    for(const key of ['accent','link','text','background'])page.style.removeProperty('--group-custom-'+key);
    title.textContent=row?.name??'Group unavailable';
    if(!row){body.append(make('p','This group isn’t available in this sample view.'));return;}
    if(row.cover){
      const cover=make('img');cover.className='sample-group-cover';cover.src=row.cover.src;cover.alt=row.cover.alt;body.append(cover);
    }
    if(row.description)body.append(make('p',row.description));
    const workspaceNav=workspaceLinks?.(doc,body,view,id,page);
    body.append(make('p','Fictional group. Actions stay in this preview.'));
    if(row.about)body.append(make('h3','About us'),make('p',row.about));
    const labels={visitor:row.mode==='join'?'Not joined':'Not a member',owner:'Group owner',active:'Member',pending:'Request pending',declined:'Request declined',resubmit:'Rules or questions changed. Send a new request.'};
    membership.append(make('p',labels[row.role]));
    if(state.canManage(view,id))membership.append(Object.assign(make('a','Manage group'),{href:'#group-edit='+id,className:'community-back'}));
    if(row.rules.length){
      const list=make('ul');for(const rule of row.rules)list.append(make('li',rule));
      body.append(make('h3','Group rules'),list);
    }
    const primary={visitor:row.mode==='join'?['join','Join group','You joined this sample group.']:['request','Request to join','Request sent for group-owner review.'],pending:['cancel','Cancel request','Your request was cancelled.'],declined:['request','Request to join again','New request sent.'],resubmit:['request','Update join request','New request sent.']};
    if(primary[row.role]){
      const [key,label,text]=primary[row.role];
      if(['join','request'].includes(key)&&(row.rules.length||row.questions.length)){
        const form=make('form');form.className='profile-builder-field';
        form.append(make('h3',key==='request'?'Join questions':'Before joining'));
        if(key==='request'&&row.questions.length)form.append(make('p','Your answers are shown only to this group’s owner for review. Don’t include sensitive personal details.'));
        const inputs=row.questions.map((prompt,index)=>{
          const answer=make('textarea');answer.id='group-join-answer-'+index;answer.rows=2;answer.maxLength=350;answer.required=true;
          const label=Object.assign(make('label',prompt),{htmlFor:answer.id});form.append(label,answer);return answer;
        });
        const agree=Object.assign(make('input'),{type:'checkbox',id:'agree-group-rules',required:row.rules.length>0});
        if(row.rules.length)form.append(agree,Object.assign(make('label','I agree to the group rules.'),{htmlFor:agree.id}));
        const submit=make('button',label);submit.type='submit';form.append(submit);
        form.onsubmit=e=>{
          e.preventDefault();
          if(currentView()!==view||!target.contains(form))return;
          if(state.change(view,id,key,{answers:inputs.map(x=>x.value),agreed:agree.checked})){draw(text);title.focus();}
          else status.textContent='Answer the questions and agree to the rules where required.';
        };
        body.append(form);
      }else membership.append(action(label,()=>{if(state.change(view,id,key)){draw(text);title.focus();}}));
    }
    if(row.role==='active'){
      const controls=make('div');controls.className='group-membership-leave';membership.append(controls);
      controls.append(action('Leave group',()=>{
        const stay=action('Stay in group',()=>{draw();title.focus();});
        controls.replaceChildren(make('p','Leave this sample group? You’ll lose access to member posts and give up any places you booked at its events.'),
          action('Confirm leave',()=>{if(state.change(view,id,'leave')){draw('You left this sample group.');title.focus();}}),stay);
        stay.focus();
      }));
    }
    if(row.role==='owner'&&row.mode==='request'){
      const box=make('section');box.append(make('h3','Membership requests'));
      const requests=state.requests(view,id);
      if(!requests.length)box.append(make('p','No pending requests.'));
      for(const request of requests){
        const card=make('article');card.className='card';card.append(make('h4',request.label));
        if(request.answers.length){
          const qa=make('dl');
          for(const response of request.answers)qa.append(make('dt',response.question),make('dd',response.answer));
          card.append(qa);
        }
        for(const key of ['approve','decline']){
          const verb=key==='approve'?'Approve':'Decline';
          const btn=action(verb,()=>{if(state.decide(view,id,request.id,key)){draw(verb+'d: '+request.label+'.');title.focus();}});
          btn.setAttribute('aria-label',verb+' request: '+request.label);card.append(btn);
        }
        box.append(card);
      }
      body.append(box);
    }
    if(row.posts.length){
      body.append(make('h3','Members-only posts'));
      for(const post of row.posts){const article=make('article');article.className='card';article.append(make('p',post));body.append(article);}
    }else{
      body.append(make('p',['active','owner'].includes(row.role)?'No member posts are available in this view.':'Member posts are hidden until you join or your request is approved.'));
    }
    if(workspaceNav){
      const overview=make('div');overview.className='group-overview-content';
      for(const child of Array.from(body.children))if(child!==workspaceNav)overview.append(child);
      body.classList.add('group-overview-layout');body.replaceChildren(workspaceNav,overview);
    }
  }
  target.replaceChildren(page);draw();
}


export function sampleGroupEditorRoute(hash){
  if(hash==='#group-new')return {id:null};
  if(!hash.startsWith('#group-edit='))return null;
  const match=/^#group-edit=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(hash);
  return {id:match?.[1]?.toLowerCase()??'invalid'};
}
export function renderSampleGroupEditor(target,state,view,id,{currentView,go}){
  const doc=target.ownerDocument,make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const page=make('section');page.className='card';
  const allowed=id?state.canManage(view,id):state.canCreate(view);
  const h=make('h2',allowed?(id?'Manage group':'Create group'):'Group editing unavailable');h.tabIndex=-1;
  const back=Object.assign(make('a','Back to Groups'),{href:'#groups',className:'community-back'});
  page.append(h);
  if(!allowed){page.append(make('p','Only the owner can edit a sample group.'),back);target.replaceChildren(page);return;}
  const current=id?state.groupProjection(view,id):null;
  const form=make('form');form.className='profile-builder-field';
  const label=(text,id)=>Object.assign(make('label',text),{htmlFor:id});
  const title=Object.assign(make('input'),{type:'text',id:'sample-group-title',maxLength:60,required:true,value:current?.name??''});
  const summary=Object.assign(make('input'),{type:'text',id:'sample-group-summary',maxLength:130,value:current?.description??''});
  const about=Object.assign(make('textarea'),{id:'sample-group-about',rows:5,maxLength:700,required:true,value:current?.about??''});
  const mode=Object.assign(make('select'),{id:'sample-group-mode'});
  mode.add(new Option('Open join','join'));mode.add(new Option('Owner approves requests','request'));
  mode.value=current?.mode??'join';
  const selectedMode=()=>current?.mode??mode.value;
  const policyNote=make('p');
  const readOnlyPolicy=make('p');
  function optionsBox(id,title,presets,saved,custom){
    const box=make('fieldset');box.className='sample-market-required';box.append(make('legend',title));
    const checks=[];
    for(const [index,text] of presets.entries()){
      const row=make('div'),input=Object.assign(make('input'),{type:'checkbox',id:id+'-'+index,checked:(saved??[]).includes(text)});
      row.append(input,label(text,input.id));checks.push([input,text]);box.append(row);
    }
    const typed=Object.assign(make('textarea'),{id:id+'-custom',rows:4,maxLength:1250,value:(custom??[]).join('\n')});
    box.append(label(id==='group-rules'?'Write your own rules, one per line':'Write your own questions, one per line',typed.id),typed);
    return {box,selected:()=>checks.filter(([check])=>check.checked).map(([,text])=>text),custom:()=>typed.value.split(/\r?\n/)};
  }
  const ruleBox=optionsBox('group-rules','Group rules',presetGroupRules,current?.rulePresets,current?.customRules);
  const questionBox=optionsBox('group-questions','Join questions for owner review',presetJoinQuestions,current?.questionPresets,current?.customQuestions);
  function updatePolicyFields(){
    const request=selectedMode()==='request';
    questionBox.box.hidden=!request;
    policyNote.textContent=request
      ?'The owner approves join requests. The cover, About us and group posts are members-only; the title and short Discover description can still be listed.'
      :'People can join without owner approval. The cover and About us can be shown before joining; group posts are still members-only.';
  }
  mode.onchange=updatePolicyFields;updatePolicyFields();
  const membership=make('fieldset');membership.className='sample-market-required';membership.append(make('legend','Membership'));
  if(current){
    readOnlyPolicy.textContent='Membership is set when a group is created and cannot be changed in this preview.';
    membership.append(make('p',selectedMode()==='request'?'Request to join':'Open join'),policyNote,readOnlyPolicy);
  }else{
    mode.setAttribute('aria-describedby','sample-group-policy-note');policyNote.id='sample-group-policy-note';
    membership.append(label('Membership policy',mode.id),mode,policyNote);
  }
  const file=Object.assign(make('input'),{type:'file',id:'sample-group-cover',accept:'image/png,image/jpeg,image/webp'});
  const save=Object.assign(make('button',id?'Save group changes':'Create sample group'),{type:'submit'});
  const notice=make('p');notice.setAttribute('role','status');
  const images=make('div');
  let chosen=current?.cover??null,reading=false;
  const here=()=>currentView()===view&&target.contains(page);
  function refreshCover(){
    images.replaceChildren();if(!chosen)return;
    const img=make('img');img.src=chosen.src;img.alt='Selected group cover preview';img.className='sample-group-cover';
    const remove=Object.assign(make('button','Remove cover image'),{type:'button'});
    remove.onclick=()=>{if(here()&&!reading){chosen=null;refreshCover();file.focus();}};
    images.append(img,remove);
  }
  file.onchange=async()=>{
    const selected=file.files?.[0];if(!selected||!here()||reading)return;
    reading=save.disabled=file.disabled=true;
    try{
      const candidate=await readBlogImage(selected);
      if(!here())return;
      if(!candidate){notice.textContent='Choose PNG, JPG or WebP up to 2 MB.';return;}
      const probe=make('img');probe.src=candidate.src;await probe.decode();
      if(!here())return;
      chosen=candidate;refreshCover();notice.textContent='Cover ready. Nothing was uploaded.';
    }catch{if(here())notice.textContent='That cover image could not be opened.';}
    finally{if(here()){reading=save.disabled=file.disabled=false;file.value='';}}
  };
  form.onsubmit=e=>{
    e.preventDefault();if(!here()||reading)return;
    const key=state.saveGroup(view,{name:title.value,description:summary.value,about:about.value,mode:selectedMode(),cover:chosen,rulePresets:ruleBox.selected(),customRules:ruleBox.custom(),
      questionPresets:selectedMode()==='request'?questionBox.selected():[],customQuestions:selectedMode()==='request'?questionBox.custom():[]},id);
    if(!key){notice.textContent='Check the title, About us and limits: up to eight rules and six questions, 180 characters each.';return;}
    go('#group='+key+'&from=groups');
  };
  form.append(label('Group title',title.id),title,label('Short description for Discover (optional)',summary.id),summary,
    label('About us',about.id),about,membership,
    ruleBox.box,questionBox.box,label('Group cover image (optional)',file.id),file,make('p','PNG, JPG or WebP up to 2 MB. Nothing uploads.'),images,save,notice);
  page.append(form,back);target.replaceChildren(page);refreshCover();
}
