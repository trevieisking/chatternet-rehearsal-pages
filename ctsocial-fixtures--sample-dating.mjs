// Fictional adult profiles. An opt-in rehearsal is not access to a live feature.
const datingAreas=['Harbour','Hilltown'];
const datingMoneyRule='Never ask someone in Dating for money, gifts or a subscription. Do not send money or follow a payment link a match gives you.';
const datingEvidenceRule='Use a private Dating report. Keep the screenshots that show the request and just enough surrounding messages to explain it. Cover unrelated personal details and don’t post the screenshots publicly.';
const datingReportReasons=[
  ['','Choose a reason'],['money','Asked me for money, a gift or a paid subscription'],
  ['spam','Spam or scam'],['harassment','Harassment'],['other','Other concern']
];
const datingQuestions=[['weekend','Ideal weekend',['Outdoors','At home','In town']],['plan','A first date',['Coffee','A walk','A show']]];
const datingHobbyGroups={
  'Outdoors':['Walking','Hiking','Camping','Cycling','Gardening','Birdwatching','Fishing','Kayaking','Sailing','Paddleboarding','Nature photography','Wildlife watching'],
  'Sport and fitness':['Running','Swimming','Yoga','Pilates','Weight training','Dance fitness','Climbing','Football','Rugby','Tennis','Badminton','Golf','Cricket','Skating'],
  'Arts and crafts':['Drawing','Painting','Digital art','Pottery','Knitting','Crochet','Sewing','Woodworking','Model making','Calligraphy','Jewellery making','Scrapbooking','Photography'],
  'Music and performance':['Live music','Singing','Playing guitar','Playing piano','Drumming','Music production','DJing','Songwriting','Dancing','Theatre','Musicals','Comedy'],
  'Food and drink':['Cooking','Baking','Bread making','Cake decorating','Trying new restaurants','Coffee','Tea tasting','Barbecuing','Growing vegetables','Food photography'],
  'Games and tech':['Video games','Board games','Card games','Puzzles','Crosswords','Chess','Tabletop roleplaying','Coding','Robotics','3D printing','Retro gaming','Escape rooms'],
  'Books and screen':['Reading','Writing fiction','Poetry','Audiobooks','Podcasts','Films','Documentaries','Animation','Comics','History','Book clubs','Filmmaking'],
  'Days out and downtime':['Travel','Museums','Art galleries','Volunteering','Dog walking','Pet care','Stargazing','Thrifting','Collecting','Learning languages','Car restoration','Home DIY']
};
const datingHobbySet=new Set(Object.values(datingHobbyGroups).flat());
function emptyDatingProfile(){return {area:'Harbour',age:null,bio:'',answers:{},portrait:'none',hobbies:[]};}
const sampleAdults=[
  {id:'maya',name:'Maya',age:34,interest:'Baking, long walks and puzzle nights.',reciprocal:true,area:'Harbour',hobbies:['Walking','Baking','Puzzles','Reading'],answers:{weekend:'Outdoors',plan:'A walk'},palette:['#ccebe3','#4a725d','#573c3a']},
  {id:'leo',name:'Leo',age:37,interest:'Old films, gardening and weekend bike rides.',reciprocal:false,area:'Harbour',hobbies:['Films','Gardening','Cycling','Photography'],answers:{weekend:'At home',plan:'Coffee'},palette:['#d9d9ff','#56689a','#46372c']},
  {id:'sam',name:'Sam',age:41,interest:'Art groups, music and trying new recipes.',reciprocal:true,area:'Harbour',hobbies:['Drawing','Live music','Cooking','Board games'],answers:{weekend:'In town',plan:'A show'},palette:['#eee0ff','#7b528d','#453845']},
  {id:'jules',name:'Jules',age:39,interest:'Live music and early morning walks.',reciprocal:true,area:'Hilltown',hobbies:['Live music','Walking','Stargazing','Coffee'],answers:{weekend:'Outdoors',plan:'A walk'},palette:['#d9eaf9','#426481','#443456']}
];
function datingPortrait(palette,variant=0){
  const [bg,shirt,hair]=palette;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360"><rect width="600" height="360" fill="'+bg+'"/><circle cx="'+(variant?140:445)+'" cy="120" r="90" fill="#fff" opacity=".42"/><path d="M0 315Q160 245 315 304T600 286V360H0Z" fill="#fff" opacity=".52"/><ellipse cx="300" cy="342" rx="115" ry="92" fill="'+shirt+'"/><ellipse cx="300" cy="157" rx="74" ry="83" fill="'+hair+'"/><ellipse cx="300" cy="167" rx="57" ry="66" fill="#d89e7c"/><path d="M240 157q10-94 68-71 42-2 55 71-35-6-52-38-20 30-71 38" fill="'+hair+'"/><path d="M273 167h5m43 0h5m-41 28q15 14 29 0" fill="none" stroke="#533831" stroke-width="4" stroke-linecap="round"/></svg>';
  return 'data:image/svg+xml,'+encodeURIComponent(svg);
}
export function sampleDatingRoute(hash){
  if(hash==='#dating')return {matches:false};
  if(hash==='#dating-matches')return {matches:true};
  if(hash==='#dating-profile')return {profile:true};
  return null;
}
export function makeSampleDating(queue=null){
  const views=new Map(),approvedHobbies=new Map();
  const hobbyKey=value=>value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  const builtInKeys=new Set([...datingHobbySet].map(hobbyKey));
  function hobbyGroups(){return Object.fromEntries(Object.entries(datingHobbyGroups).map(([group,names])=>[group,[...names,...[...approvedHobbies.values()].filter(x=>x.group===group).map(x=>x.name)]]));}
  function suggest(view,result,name,group){
    if(!queue||!active(view,result)||!Object.hasOwn(datingHobbyGroups,group)||typeof name!=='string')return null;
    name=name.normalize('NFKC').trim().replace(/\s+/g,' ');
    if(name.length<3||name.length>40||!/^\p{L}[\p{L}\p{N} &’'+-]*$/u.test(name))return null;
    const key=hobbyKey(name);if(builtInKeys.has(key)||approvedHobbies.has(key))return null;
    return queue.submit(view,'hobby',key,name,{text:'Category: '+group},status=>{
      if(status==='Approved')approvedHobbies.set(key,{name,group});return true;
    });
  }
  const eligible=(view,result)=>['owner','member'].includes(view)&&result?.state==='ready';
  function enable(view,result){
    if(!eligible(view,result))return false;
    if(!views.has(view))views.set(view,{enabled:true,choices:new Map(),blocked:new Set(),starters:new Map(),pastMatches:new Map(),profile:emptyDatingProfile()});
    else {views.get(view).enabled=true;views.get(view).paused=false;}
    return true;
  }
  function leave(view){
    const entry=views.get(view);if(!entry)return false;
    entry.enabled=false;entry.paused=false;entry.lastPass=null;entry.choices.clear();entry.starters.clear();entry.pastMatches.clear();entry.profile=emptyDatingProfile();entry.published=null;
    // Leaving ends the pairing for both people. Keep their separate safety blocks.
    for(const [other,state] of views)if(other!==view){
      state.choices.delete('sample-dating-'+view);
      state.starters.delete('sample-dating-'+view);
    }
    queue?.cancel(view,'dating',view);return true;
  }
  function active(view,result){return eligible(view,result)&&views.get(view)?.enabled===true;}
  function profile(view,result){
    if(!active(view,result))return null;
    const p=views.get(view).profile;return {...p,answers:{...p.answers},hobbies:[...p.hobbies]};
  }
  function save(view,result,input){
    if(!active(view,result)||!datingAreas.includes(input?.area))return false;
    const age=input.age==null||input.age===''?null:Number(input.age);
    if(age!==null&&(!Number.isInteger(age)||age<18||age>120))return false;
    const answers={};for(const [key,,options] of datingQuestions)if(options.includes(input.answers?.[key]))answers[key]=input.answers[key];
    const portrait=['none','lavender','mint'].includes(input.portrait)?input.portrait:'none';
    const allowed=new Set(Object.values(hobbyGroups()).flat());
    const hobbies=Array.isArray(input.hobbies)?[...new Set(input.hobbies.filter(x=>allowed.has(x)))]:[];
    const entry=views.get(view),next={area:input.area,age,hobbies,bio:String(input.bio??'').trim().slice(0,300),answers,portrait};
    const publicParts=p=>JSON.stringify([p.area,p.age,p.hobbies,p.bio,p.portrait]);
    if(publicParts(entry.profile)!==publicParts(next)){queue?.cancel(view,'dating',view);entry.published=null;}
    if(next.area!==entry.profile.area)entry.lastPass=null;
    entry.profile=next;
    return true;
  }
  function pause(view){const entry=views.get(view);if(!entry)return false;entry.enabled=false;entry.paused=true;entry.lastPass=null;return true;}
  const sampleName=view=>view==='owner'?'Sample owner':'Sample member';
  function submitProfile(view,result){
    const p=profile(view,result);
    if(!queue||!p||!p.age||!p.bio||p.portrait==='none')return null;
    const palette=p.portrait==='mint'?['#ccebe3','#4a725d','#573c3a']:['#eee0ff','#7b528d','#453845'];
    const name=sampleName(view)+' Dating profile';
    const shown={id:'sample-dating-'+view,name:sampleName(view),age:p.age,interest:p.bio,area:p.area,hobbies:p.hobbies,palette,answers:{},actor:view};
    return queue.submit(view,'dating',view,name,{text:p.age+' years · '+p.area+' · '+p.bio+(p.hobbies.length?' · '+p.hobbies.join(', '):''),photos:[{src:datingPortrait(palette),alt:'Fictional profile portrait'}]},status=>{
      const entry=views.get(view);
      if(!entry)return false;
      if(status==='Approved')entry.published=shown;
      return true;
    });
  }
  function people(view){
    return [...sampleAdults,...[...views.entries()].filter(([key,entry])=>
      key!==view&&entry.enabled&&entry.published&&!entry.blocked.has('sample-dating-'+view)
    ).map(([,entry])=>entry.published)];
  }
  function rows(view,result,matches=false){
    if(!active(view,result))return [];
    const entry=views.get(view);
    const shared=p=>p.hobbies.filter(hobby=>entry.profile.hobbies.includes(hobby));
    const score=p=>datingQuestions.reduce((sum,[key])=>sum+Number(!!entry.profile.answers[key]&&p.answers[key]===entry.profile.answers[key]),0);
    return people(view).filter(p=>!entry.blocked.has(p.id)&&
      (matches?entry.choices.get(p.id)==='match'&&(!p.actor||views.get(p.actor)?.choices.get('sample-dating-'+view)==='match'):p.area===entry.profile.area&&!entry.choices.has(p.id)))
      .sort((a,b)=>matches?0:shared(b).length-shared(a).length||score(b)-score(a))
      .map(p=>({id:p.id,name:p.name,age:p.age,interest:p.interest,area:p.area,hobbies:[...p.hobbies],common:shared(p),sameArea:p.area===entry.profile.area,requiresReview:!!p.actor&&!entry.published,portrait:datingPortrait(p.palette),extraPortrait:datingPortrait(p.palette,1)}));
  }
  function starterState(view,result,id){
    const person=rows(view,result,true).find(candidate=>candidate.id===id);
    if(!person)return null;
    const ideas=person.common.slice(0,2).map(hobby=>'I noticed we both picked “'+hobby+'”. What got you into it?');
    if(!ideas.length)ideas.push('Hi '+person.name+'! What’s something you’ve been enjoying lately?');
    return {ideas,draft:views.get(view).starters.get(id)??''};
  }
  function saveStarter(view,result,id,value){
    if(typeof value!=='string'||value.trim().length>280||!starterState(view,result,id))return false;
    const clean=value.trim(),drafts=views.get(view).starters;
    if(clean)drafts.set(id,clean);else drafts.delete(id);
    return true;
  }
  function pendingPass(view,result){
    if(!active(view,result))return null;
    const entry=views.get(view),id=entry.lastPass;
    if(!id||entry.choices.get(id)!=='pass'||entry.blocked.has(id))return null;
    return people(view).find(p=>p.id===id&&p.area===entry.profile.area)??null;
  }
  function undoPass(view,result,id){
    if(typeof id!=='string'||pendingPass(view,result)?.id!==id)return null;
    const entry=views.get(view);
    entry.lastPass=null;entry.choices.delete(id);return id;
  }
  function choose(view,result,id,action){
    if(!active(view,result))return null;
    const entry=views.get(view),person=people(view).find(x=>x.id===id);
    if(!person||entry.blocked.has(id))return null;
    const previous=entry.choices.get(id);
    const clearPairStarters=()=>{
      entry.starters.delete(id);
      if(person.actor)views.get(person.actor)?.starters.delete('sample-dating-'+view);
    };
    if(action==='block'){
      if((previous&&previous!=='match')||(!previous&&person.area!==entry.profile.area))return null;
      entry.lastPass=null;entry.choices.delete(id);entry.blocked.add(id);clearPairStarters();return action;
    }
    if(action==='unmatch'&&previous==='match'){
      entry.lastPass=null;entry.choices.set(id,'pass');
      const keepSafetyReference=(state,id,name)=>{
        state.pastMatches.delete(id);state.pastMatches.set(id,{id,name});
        // Keep only a small private list of prior matches, never their profiles or chats.
        if(state.pastMatches.size>12)state.pastMatches.delete(state.pastMatches.keys().next().value);
      };
      keepSafetyReference(entry,id,person.name);
      const other=person.actor?views.get(person.actor):null;
      if(other){
        other.choices.set('sample-dating-'+view,'pass');
        keepSafetyReference(other,'sample-dating-'+view,sampleName(view));
      }
      clearPairStarters();
      return 'unmatch';
    }
    if(previous||person.area!==entry.profile.area||!['like','pass'].includes(action))return null;
    if(person.actor&&action==='like'&&!entry.published)return null;
    const other=person.actor?views.get(person.actor):null;
    const mutual=other?other.choices.get('sample-dating-'+view)==='like':person.reciprocal;
    const state=action==='like'&&mutual?'match':action;
    if(other&&state==='match')other.choices.set('sample-dating-'+view,'match');
    entry.lastPass=state==='pass'?id:null;entry.choices.set(id,state);return state;
  }
  const pastMatches=(view,result)=>active(view,result)?[...views.get(view).pastMatches.values()].reverse().map(row=>({...row})):[];
  return {eligible,enable,leave,active,rows,choose,pastMatches,pendingPass:(view,result)=>pendingPass(view,result)?.id??null,undoPass,starterState,saveStarter,profile,save,pause,hobbyGroups,suggest,submitProfile,canPublish:!!queue,submissions:(view,kind)=>queue?.list(view,kind)??[],published:view=>!!views.get(view)?.published,paused:(view,result)=>eligible(view,result)&&views.get(view)?.paused===true};
}
export function renderSampleDating(target,state,result,route,{view,currentView}){
  const d=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const link=(text,href)=>Object.assign(make('a',text),{href,className:'community-back'});
  const button=text=>Object.assign(make('button',text),{type:'button'});
  const page=make('section');page.className='card';
  const heading=Object.assign(make('h2','Dating preview'),{tabIndex:-1});
  const status=make('p');status.setAttribute('role','status');
  const content=make('div');
  page.append(heading,make('p','Private rehearsal with fictional adult profiles. Dating is not open. No real contact, signup or payment.'),status,content);
  function reportControls(holder,person,allowed,isPast=false){
    const report=button(isPast?'Report past match':'Report sample profile');
    report.setAttribute('aria-label',(isPast?'Report past match: ':'Report sample profile: ')+person.name);
    report.setAttribute('aria-haspopup','dialog');
    const rehearsal=make('dialog'),reportTitle=make('h4','Practice report: '+person.name);
    const key=(isPast?'past-':'')+person.id;
    reportTitle.id='dating-report-title-'+key;
    rehearsal.setAttribute('aria-labelledby',reportTitle.id);
    const info=make('p','No payment or credits needed. Nothing is sent or saved in this fictional preview.');
    info.id='dating-report-info-'+key;rehearsal.setAttribute('aria-describedby',info.id);
    const form=make('form'),reason=make('select'),reasonLabel=make('label','Reason for practice report');
    reason.id='dating-report-reason-'+key;reasonLabel.htmlFor=reason.id;reason.required=true;
    for(const [value,label] of datingReportReasons){
      const option=make('option',label);option.value=value;reason.append(option);
    }
    const cancel=button('Cancel'),finish=make('button','Finish practice report');finish.type='submit';
    const reportHere=()=>currentView()===view&&target.contains(page)&&content.contains(holder)&&allowed();
    report.onclick=()=>{if(reportHere()&&!rehearsal.open){reason.value='';rehearsal.showModal();reason.focus();}};
    cancel.onclick=()=>rehearsal.close();
    rehearsal.onclose=()=>{reason.value='';if(reportHere())report.focus();};
    form.onsubmit=e=>{
      e.preventDefault();
      if(!rehearsal.open||!reportHere()||!datingReportReasons.some(([id])=>id&&id===reason.value))return;
      const wasMoney=reason.value==='money';
      rehearsal.close();
      status.textContent=wasMoney?'Money request practice report finished. Nothing was sent or saved.':
        'Practice report finished. Nothing was sent or saved, and this profile was not blocked.';
    };
    const evidence=make('div');
    evidence.hidden=true;
    evidence.append(make('p',datingEvidenceRule),make('p','You can report without a screenshot. This preview does not collect images.'));
    reason.onchange=()=>{evidence.hidden=reason.value!=='money';};
    report.addEventListener('click',()=>{evidence.hidden=true;});
    form.append(reasonLabel,reason,evidence,finish,cancel);
    rehearsal.append(reportTitle,info,make('p',isPast?'Reporting does not reopen the conversation.':'Reporting does not block this profile.'),form);
    return {report,rehearsal};
  }
  function draw(restoredId=null){
    content.replaceChildren();
    if(!state.eligible(view,result)){
      content.append(make('p','Dating isn’t available in this sample view.'));return;
    }
    if(!state.active(view,result)){
      const paused=state.paused(view,result);
      const start=button(paused?'Resume Dating preview':'Try fictional Dating');
      start.onclick=()=>{
        if(currentView()!==view||!target.contains(page)||!state.enable(view,result))return;
        draw();heading.focus();
      };
      const visibility=make('p',paused
        ? 'Your sample card is hidden while paused. Resuming can show it again if it was already approved.'
        : 'You can browse fictional profiles without showing a Dating card of your own. Your card can only appear to other sample daters after you submit it for review and it is approved.');
      visibility.id='dating-entry-visibility';
      const rule=make('p',datingMoneyRule);
      rule.id='dating-entry-money-rule';
      const safety=make('section');
      const safetyTitle=make('h3','Dating safety: no money requests');
      safetyTitle.id='dating-entry-safety-title';
      safety.setAttribute('aria-labelledby',safetyTitle.id);
      safety.append(safetyTitle,rule,make('p',datingEvidenceRule),make('p','Chatternet plans or credits are separate from payments to another user.'));
      start.setAttribute('aria-describedby',visibility.id+' '+rule.id);
      content.append(visibility,make('p','Your Dating card never appears on Feed or your regular profile.'),safety,start);
      return;
    }
    const menu=make('nav');menu.setAttribute('aria-label','Dating preview sections');
    for(const [label,href,selected] of [['Browse','#dating',!route.matches&&!route.profile],['Sample matches','#dating-matches',route.matches],['My Dating profile','#dating-profile',route.profile]]){
      const a=link(label,href);if(selected)a.setAttribute('aria-current','page');menu.append(a);
    }
    content.append(menu);
    if(route.profile){
      const profile=state.profile(view,result),form=make('form');form.className='dating-fields';
      function choice(label,value,opts){
        const wrap=make('label',label),select=make('select');select.id='dating-field-'+form.children.length;wrap.htmlFor=select.id;for(const [id,title] of opts){const opt=make('option',title);opt.value=id;select.append(opt);}
        select.value=value;form.append(wrap,select);return select;
      }
      const area=choice('Town or city',profile.area,datingAreas.map(x=>[x,x]));
      const ageLabel=make('label','Age (years)'),age=make('input');age.type='number';age.min='18';age.max='120';age.step='1';age.inputMode='numeric';age.id='dating-age';ageLabel.htmlFor=age.id;
      age.value=profile.age??'';age.setAttribute('aria-describedby','dating-age-hint');
      const ageHint=make('small','Optional in this sample. Your Dating card can show your age, never a date of birth.');ageHint.id='dating-age-hint';
      form.append(ageLabel,age,ageHint);
      const picture=choice('Profile picture (sample only)',profile.portrait,[['none','No picture'],['lavender','Lavender portrait'],['mint','Mint portrait']]);
      const ownImage=make('img');ownImage.className='dating-picture';ownImage.alt='Your selected fictional portrait';form.append(ownImage);
      function showOwnPicture(){
        ownImage.hidden=picture.value==='none';
        if(ownImage.hidden)ownImage.removeAttribute('src');else ownImage.src=datingPortrait(picture.value==='mint'?['#ccebe3','#4a725d','#573c3a']:['#eee0ff','#7b528d','#453845']);
      }
      picture.onchange=showOwnPicture;showOwnPicture();
      const bioLabel=make('label','About me (optional)'),bio=make('textarea');bio.rows=4;bio.maxLength=300;bio.value=profile.bio;
      bioLabel.append(bio);form.append(bioLabel,make('p','These optional answers only sort suggestions. They are not shown to other people.'));
      const fields=datingQuestions.map(([key,label,options])=>[key,choice(label,profile.answers[key]??'',[['','Skip'],...options.map(x=>[x,x])])]);
      const hobbySet=make('fieldset');hobbySet.className='dating-hobby-set';
      hobbySet.append(make('legend','Hobbies and interests'),make('p','Optional. The hobbies you choose can appear on your Dating card and help sort nearby suggestions.'));
      const searchLabel=make('label','Find a hobby'),search=make('input');search.type='search';search.id='dating-hobby-search';searchLabel.htmlFor=search.id;
      const counter=make('small');counter.setAttribute('role','status');
      const choices=make('div');choices.className='dating-hobby-list';choices.tabIndex=0;choices.setAttribute('role','region');choices.setAttribute('aria-label','Scrolling list of hobbies');
      const noHobbies=make('p','No hobbies match that search.');noHobbies.hidden=true;
      const picked=new Set(profile.hobbies),groups=[];
      for(const [group,names] of Object.entries(state.hobbyGroups())){
        const section=make('section');section.append(make('h4',group));
        const entries=names.map(name=>{
          const label=make('label',name),check=make('input');check.type='checkbox';check.checked=picked.has(name);
          check.onchange=()=>{if(check.checked)picked.add(name);else picked.delete(name);refreshHobbies();};
          label.prepend(check);section.append(label);return {label,name};
        });
        groups.push({section,entries});choices.append(section);
      }
      function refreshHobbies(){
        const query=search.value.trim().toLowerCase();let total=0;
        for(const {section,entries} of groups){
          let count=0;for(const {label,name} of entries){label.hidden=!name.toLowerCase().includes(query);if(!label.hidden)count++;}
          section.hidden=!count;total+=count;
        }
        noHobbies.hidden=!!total;counter.textContent=picked.size+' selected · '+total+' options';
      }
      search.oninput=()=>{choices.scrollTop=0;refreshHobbies();};refreshHobbies();
      hobbySet.append(searchLabel,search,counter,choices,noHobbies);form.append(hobbySet);
      const save=button('Save Dating profile');save.type='submit';form.append(save);
      const reviews=make('section');reviews.append(make('h3','Dating approvals'));
      const visibility=make('p'),history=make('ul');
      function drawReviewState(){
        visibility.textContent=state.published(view)
          ?'Your reviewed card can appear to other eligible sample viewers.'
          :'Your card is not visible to other sample viewers.';
        history.replaceChildren(...['dating','hobby'].flatMap(kind=>state.submissions(view,kind))
          .map(row=>make('li',row.label+' · '+row.status)));
      }
      form.onsubmit=e=>{
        e.preventDefault();
        if(currentView()!==view||!target.contains(page)||!state.save(view,result,{area:area.value,age:age.value,hobbies:[...picked],portrait:picture.value,bio:bio.value,answers:Object.fromEntries(fields.map(([key,el])=>[key,el.value]))}))return;
        if(state.canPublish)drawReviewState();
        status.textContent='Dating profile saved for this sample view. Open Browse to see your updated suggestions. Public profile changes need admin review.';
      };
      if(state.canPublish){
        const send=button('Submit saved Dating profile for review');
        send.onclick=()=>{
          if(currentView()!==view||!target.contains(page))return;
          const id=state.submitProfile(view,result);
          status.textContent=id?'Saved profile sent for sample admin review.':'Save an age, bio and sample picture first, or wait for your pending review.';
          if(id)draw();
        };
        reviews.append(visibility,send);
        const suggestForm=make('form');suggestForm.className='dating-fields';
        const hobbyLabel=make('label','New hobby or interest'),name=make('input');name.required=true;name.maxLength=40;name.id='dating-new-hobby';hobbyLabel.htmlFor=name.id;
        const categoryLabel=make('label','Existing hobby category'),category=make('select');category.id='dating-new-hobby-category';categoryLabel.htmlFor=category.id;
        for(const group of Object.keys(state.hobbyGroups()))category.add(new Option(group,group));
        const add=button('Suggest hobby for review');add.type='submit';
        suggestForm.append(hobbyLabel,name,categoryLabel,category,add);
        suggestForm.onsubmit=e=>{
          e.preventDefault();if(currentView()!==view||!target.contains(page))return;
          const id=state.suggest(view,result,name.value,category.value);
          status.textContent=id?'Hobby suggestion sent. It won’t be added until an admin approves.':'Use a new hobby name and an existing category. It may already exist or be awaiting review.';
          if(id){name.value='';drawReviewState();}
        };
        reviews.append(make('h4','Suggest a hobby'),suggestForm,history);drawReviewState();
      }
      const pause=button('Pause Dating preview');
      pause.onclick=()=>{if(currentView()!==view||!target.contains(page))return;state.pause(view);status.textContent='Dating paused. Your sample profile can be resumed.';draw();heading.focus();};
      const leave=button('Leave Dating preview'),departure=make('div');
      departure.append(leave);
      leave.onclick=()=>{
        if(currentView()!==view||!target.contains(page))return;
        const keep=button('Keep my sample profile'),confirm=button('Clear profile and leave');
        keep.onclick=()=>{departure.replaceChildren(leave);leave.focus();};
        confirm.onclick=()=>{
          if(currentView()!==view||!target.contains(confirm)||!state.leave(view))return;
          status.textContent='Left the preview and cleared your sample profile and matches. Blocks stay in place for this tab.';draw();heading.focus();
        };
        departure.replaceChildren(make('p','Leaving clears your sample profile, matches and private starters. Use Pause to keep them.'),keep,confirm);
        keep.focus();
      };
      content.append(form,reviews,pause,departure);return;
    }
    if(!route.matches)content.append(make('p','Browsing '+state.profile(view,result).area+' · Change your area or optional answers under My Dating profile.'));
    const current=state.rows(view,result,route.matches);
    const lastPass=!route.matches&&state.pendingPass(view,result);
    if(lastPass){
      const undo=button('Undo last pass');
      undo.onclick=()=>{
        if(currentView()!==view||!target.contains(page)||!content.contains(undo))return;
        const restored=state.undoPass(view,result,lastPass);
        if(!restored)return;
        status.textContent='Last pass undone.';draw(restored);
      };
      content.append(undo);
    }
    if(!current.length){
      if(route.matches)content.append(make('p','No sample matches yet.'));
      else content.append(Object.assign(make('h3','No more sample profiles in this view.'),{tabIndex:-1}));
    }
    const restoredCard=current.find(p=>p.id===restoredId);
    const cards=route.matches?current:restoredCard?[restoredCard]:current.slice(0,1);
    for(const person of cards){
      const card=make('article');card.className='card';
      const img=make('img');img.src=person.portrait;img.alt='Illustrated portrait of '+person.name;img.className='dating-picture';img.draggable=false;
      const details=make('details');details.append(make('summary','View full profile'),make('p',person.interest));
      const more=make('img');more.loading='lazy';more.src=person.extraPortrait;more.alt='Second fictional portrait of '+person.name;more.className='dating-picture';details.append(more,make('p','Hobbies: '+person.hobbies.join(', ')));
      const cardHeading=Object.assign(make('h3',person.name+' · '+person.age),{tabIndex:-1});
      card.append(cardHeading,make('p',person.area),img);
      const choices=make('div');choices.className='dating-card-actions';
      const safety=make('div');safety.className='dating-card-actions dating-card-safety';
      if(!route.matches){
        choices.setAttribute('role','group');choices.setAttribute('aria-label','Browse actions');
        card.append(make('p',current.length+' available · Swipe portrait right to like or left to pass, or use the buttons.'));
        if(person.requiresReview)card.append(make('p','Submit and get your Dating card approved before liking another sample member.'));
        card.append(choices);
      }
      safety.setAttribute('role','group');safety.setAttribute('aria-label',route.matches?'Match and safety actions':'Profile safety actions');
      if(person.common.length)card.append(make('p','Shared hobbies: '+person.common.join(', ')));
      card.append(details);
      if(!route.matches){
        const why=make('details');why.append(make('summary','Why this suggestion?'));
        why.append(make('p',person.common.length?
          'You both chose '+person.area+' and have these hobbies in common: '+person.common.join(', ')+'.':
          'You both chose '+person.area+'. You haven’t selected any hobbies in common yet.'));
        why.append(make('p','Town and shared hobbies help order suggestions. Optional profile answers are not shown here.'));
        card.append(why);
      }else{
        const opening=state.starterState(view,result,person.id);
        if(opening){
          const box=make('details');box.className='sample-dating-starter';
          box.append(make('summary','Conversation starters'),make('p','Use an idea or write your own. It stays private to you in this preview and is never sent.'));
          const form=make('form'),draft=Object.assign(make('textarea'),{id:'dating-starter-'+person.id,maxLength:280,rows:3,value:opening.draft});
          const status=make('p');status.setAttribute('role','status');
          const here=()=>currentView()===view&&target.contains(form)&&Boolean(state.starterState(view,result,person.id));
          const list=make('ul');
          for(const idea of opening.ideas){
            const li=make('li'),use=button(idea);
            use.onclick=()=>{if(here()){draft.value=idea;status.textContent='Starter added to the box, not saved or sent.';draft.focus();}};
            li.append(use);list.append(li);
          }
          const label=Object.assign(make('label','Private starter for '+person.name),{htmlFor:draft.id});
          const save=Object.assign(make('button','Save private starter'),{type:'submit'}),clear=button('Clear starter');
          clear.disabled=!opening.draft;
          clear.onclick=()=>{if(here()&&state.saveStarter(view,result,person.id,'')){draft.value='';clear.disabled=true;status.textContent='Starter cleared.';draft.focus();}};
          form.onsubmit=e=>{
            e.preventDefault();if(!here())return;
            if(!draft.value.trim()){status.textContent='Write or choose a starter first.';return;}
            if(state.saveStarter(view,result,person.id,draft.value)){clear.disabled=false;status.textContent='Saved privately in this preview. Nothing was sent.';}
          };
          form.append(list,label,draft,save,clear,status);box.append(form);card.append(box);
        }
      }
      let down;
      if(!route.matches){
        img.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;down={x:e.clientX,y:e.clientY,id:e.pointerId};img.setPointerCapture?.(e.pointerId);};
        img.onpointercancel=()=>{down=null;};
        img.onpointerup=e=>{const start=down;down=null;if(!start||e.pointerId!==start.id)return;const x=e.clientX-start.x,y=e.clientY-start.y;if(Math.abs(x)>=55&&Math.abs(x)>Math.abs(y)*1.5&&!(x>0&&person.requiresReview))decide(x>0?'like':'pass');};
      }
      const actions=route.matches?[['unmatch','Unmatch']]:person.requiresReview?[['pass','Pass']]:[['pass','Pass'],['like','Like']];
      function decide(action){
          if(currentView()!==view||!target.contains(page)||!content.contains(card))return;
          const decision=state.choose(view,result,person.id,action);
          if(!decision)return;
          const feedback={match:'Mutual sample match. View it under Sample matches.',like:'Like saved in this preview. No mutual match yet.',pass:'Passed.',block:'Sample profile hidden for you.',unmatch:'Removed from your sample matches.'};
          status.textContent=feedback[decision];draw();
          if(route.matches)content.querySelector('[aria-current]')?.focus();
          else content.querySelector('h3')?.focus();
          const next=content.querySelector('.dating-picture');
          if(!route.matches&&next&&d.defaultView.matchMedia('(max-width: 600px)').matches){
            const r=next.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
            // A fixed Messenger launcher can cover a newly drawn card on narrow phones.
            if(y>=d.defaultView.innerHeight||d.elementFromPoint(x,y)?.closest('.sample-messenger-dock')){
              next.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
            }
          }
      }
      for(const [action,label] of [...actions,['block','Block']]){
        const control=button(label);control.setAttribute('aria-label',label+': '+person.name);
        (action==='like'||action==='pass'?choices:safety).append(control);
        if(action!=='unmatch'){control.onclick=()=>decide(action);continue;}
        control.setAttribute('aria-haspopup','dialog');
        const dialog=make('dialog'),title=make('h4','Unmatch with '+person.name+'?');
        title.id='dating-unmatch-title-'+person.id;
        dialog.setAttribute('aria-labelledby',title.id);
        const details=make('p','This removes the sample match and clears any saved conversation starter. Nothing is sent.');
        details.id='dating-unmatch-details-'+person.id;
        dialog.setAttribute('aria-describedby',details.id);
        const keep=button('Keep match'),confirm=button('Unmatch');
        const stillHere=()=>currentView()===view&&target.contains(page)&&content.contains(card)&&state.rows(view,result,true).some(row=>row.id===person.id);
        control.onclick=()=>{if(stillHere()&&!dialog.open){dialog.showModal();keep.focus();}};
        keep.onclick=()=>dialog.close();
        dialog.onclose=()=>{if(stillHere())control.focus();};
        confirm.onclick=()=>{if(dialog.open&&stillHere()){dialog.close();decide(action);}};
        dialog.append(title,details,keep,confirm);
        card.append(dialog);
      }
      const {report,rehearsal}=reportControls(card,person,()=>state.rows(view,result,route.matches).some(row=>row.id===person.id));
      safety.append(report);card.append(safety,rehearsal);
      content.append(card);
      if(restoredId===person.id)cardHeading.focus();
    }
    if(route.matches){
      const past=state.pastMatches(view,result);
      if(past.length){
        const section=make('details');
        section.append(make('summary','Report a past match'),make('p','You can make a practice report without reopening a match or conversation.'));
        const list=make('ul');
        for(const person of past){
          const row=make('li');
          const {report,rehearsal}=reportControls(row,person,()=>state.pastMatches(view,result).some(entry=>entry.id===person.id),true);
          row.append(make('span',person.name+' '),report,rehearsal);list.append(row);
        }
        section.append(list);content.append(section);
      }
    }
  }
  target.replaceChildren(page);draw();
}
