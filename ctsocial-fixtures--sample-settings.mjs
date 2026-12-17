import {renderSettingsCatalog} from './ctsocial-fixtures--settings-catalog.mjs';
// Temporary preferences for the single fictional owner; never persisted or synced.
const profileAudienceChoices=[
  ['Only me','Only me'],['Selected','Only members I choose'],['Friends','Friends'],
  ['Subscribers','Subscribers only'],['Public','Public']
];
const profileAudiencePeople=[['member','Active group member · sample friend'],['pending','Pending group applicant · sample subscriber'],['blocked','Group-blocked sample viewer']];
export function sampleSelectedMembersValid(people){return Array.isArray(people)&&people.every(key=>profileAudiencePeople.some(([id])=>id===key));}
export function sampleProfileAudienceValid(key){return profileAudienceChoices.some(([value])=>value===key);}
export function sampleProfileAudienceLabel(key){return profileAudienceChoices.find(([value])=>value===key)?.[1]??'Only me';}
export function appendSampleProfileAudiences(select,placeholder=false){
  const d=select.ownerDocument;
  function add(value,label){const option=d.createElement('option');option.value=value;option.textContent=label;select.append(option);}
  if(placeholder)add('','Choose one');
  for(const [value,label] of profileAudienceChoices)add(value,label);
}
export function renderSampleChosenProfiles(doc,selected,onChange,prefix){
  const field=doc.createElement('fieldset');field.className='sample-market-required';
  const legend=doc.createElement('legend');legend.textContent='Choose sample members';
  const hint=doc.createElement('p');hint.textContent='If nobody is selected, only you can open the profile.';
  field.append(legend,hint);
  for(const [value,name] of profileAudiencePeople){
    const box=doc.createElement('input');box.type='checkbox';box.value=value;box.id=prefix+'-'+value;box.checked=selected.includes(value);
    const label=doc.createElement('label');label.htmlFor=box.id;label.textContent=name;
    box.onchange=()=>onChange([...field.querySelectorAll('input:checked')].map(input=>input.value));
    const row=doc.createElement('div');row.append(box,label);field.append(row);
  }
  return field;
}
const settingDefaults=Object.freeze({postAudience:'Public',postSelected:Object.freeze([]),profileVisible:true,profileFriendsAudience:'Only me',profileAudience:'Public',profileSelected:Object.freeze([]),profileName:'Meadow Finch',clock:'24',largeText:false,reactionTotals:true,activityAlerts:true,messageAlerts:true,publicationVisible:true,profileBio:'The fictional profile for your own preview account.',profileTown:'',profileInterests:'Community garden',bioVisible:true,townVisible:false,interestsVisible:true,profileHandle:'',profileExtras:Object.freeze({})});
export function makeSampleSettings({isFriend=view=>view==='member',isSubscriber=view=>view==='pending'}={}){
  let current=settingDefaults;
  const audienceAllows=(view,audience,selected)=>{
    if(view==='owner')return true;
    if(!profileAudiencePeople.some(([key])=>key===view))return false;
    if(audience==='Public')return true;
    if(audience==='Selected')return selected.includes(view);
    if(audience==='Friends')return isFriend(view)===true;
    if(audience==='Subscribers')return isSubscriber(view)===true;
    return false;
  };
  const profileAllowed=(view,id)=>id!=='sample-meadow'||audienceAllows(view,current.profileAudience,current.profileSelected);
  const copy=()=>({...current,profileSelected:[...current.profileSelected],postSelected:[...current.postSelected],profileExtras:Object.fromEntries(Object.entries(current.profileExtras).map(([key,row])=>[key,{...row}]))});
  return {
    read(view){return view==='owner'?copy():null;},
    displayName(){return current.profileName;},
    save(view,changes){
      if(view!=='owner'||!changes)return null;
      const {postAudience=current.postAudience,profileVisible=current.profileVisible,profileName=current.profileName,profileFriendsAudience=current.profileFriendsAudience,
        clock=current.clock,largeText=current.largeText,reactionTotals=current.reactionTotals,activityAlerts=current.activityAlerts,messageAlerts=current.messageAlerts,
        publicationVisible=current.publicationVisible,profileBio=current.profileBio,profileTown=current.profileTown,profileInterests=current.profileInterests,
        bioVisible=current.bioVisible,townVisible=current.townVisible,interestsVisible=current.interestsVisible,profileHandle=current.profileHandle,profileExtras=current.profileExtras}=changes;
      if(!['Only me','Friends','Public'].includes(profileFriendsAudience)||!sampleProfileAudienceValid(postAudience)||!['12','24'].includes(clock)||
        [profileVisible,largeText,reactionTotals,activityAlerts,messageAlerts,publicationVisible,bioVisible,townVisible,interestsVisible].some(v=>typeof v!=='boolean')||
        typeof profileName!=='string'||!profileName.trim()||profileName.trim().length>40||[[profileBio,320],[profileTown,60],[profileInterests,150]].some(([v,max])=>typeof v!=='string'||v.trim().length>max))return null;
      if(typeof profileHandle!=='string'||profileHandle&&!/^\w[\w-]{2,23}$/.test(profileHandle)||!profileExtras||typeof profileExtras!=='object'||Array.isArray(profileExtras)||Object.keys(profileExtras).length>12||
         Object.entries(profileExtras).some(([key,row])=>!/^[a-zA-Z]{2,20}$/.test(key)||typeof row?.label!=='string'||row.label.length>70||typeof row.value!=='string'||row.value.length>150||typeof row.visible!=='boolean'))return null;
      const profileAudience=changes.profileAudience??(Object.hasOwn(changes,'profileVisible')?(profileVisible?'Public':'Only me'):current.profileAudience);
      const chosen=changes.profileSelected??current.profileSelected;
      const postChosen=changes.postSelected??current.postSelected;
      if(!sampleProfileAudienceValid(profileAudience)||!sampleSelectedMembersValid(chosen)||!sampleSelectedMembersValid(postChosen))return null;
      const safeExtras=Object.fromEntries(Object.entries(profileExtras).map(([key,row])=>[key,{label:row.label,value:row.value,visible:row.visible}]));
      current={postAudience,postSelected:[...new Set(postChosen)],profileVisible:profileAudience!=='Only me',profileFriendsAudience,profileAudience,profileSelected:[...new Set(chosen)],profileName:profileName.trim(),clock,largeText,reactionTotals,activityAlerts,messageAlerts,publicationVisible,profileBio:profileBio.trim(),profileTown:profileTown.trim(),profileInterests:profileInterests.trim(),bioVisible,townVisible,interestsVisible,profileHandle,profileExtras:safeExtras};
      return copy();
    },
    reset(view){
      if(view!=='owner')return null;
      current=settingDefaults;
      return copy();
    },
    myProfileFields(view,id){
      if(id!=='sample-meadow'||!profileAllowed(view,id))return null;
      return {
        bio: view==='owner'||current.bioVisible?current.profileBio:'',
        town: view==='owner'||current.townVisible?current.profileTown:'',
        interests: view==='owner'||current.interestsVisible?current.profileInterests:'',handle:current.profileHandle,
        extras:Object.values(current.profileExtras).filter(row=>view==='owner'||row.visible).map(({label,value})=>({label,value}))
      };
    },
    mayReadProfileFriends(view,id){
      return id==='sample-meadow'&&profileAllowed(view,id)&&audienceAllows(view,current.profileFriendsAudience,[]);
    },
    mayReadPostAudience(view,audience,selected=[]){return sampleSelectedMembersValid(selected)&&audienceAllows(view,audience,selected);},
    mayReadPublication(view,authorId){return authorId!=='sample-meadow'||view==='owner'||current.publicationVisible;},
    maySharePublication(view){return view==='owner'&&current.publicationVisible;},
    mayOpenProfile(view,id){
      return profileAllowed(view,id);
    }
  };
}

export function renderSampleSettings(target,{view,settings,onApplied,safetyPanel=null,answersSaved=false,backToProfile=null}){
  const d=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const section=make('section');
  section.className='card';
  const data=settings.read(view);
  const profileReturn=Boolean(data&&backToProfile);
  const back=Object.assign(make('a',profileReturn?'Back to Profile':'Back to Feed'),{href:profileReturn?backToProfile:'#feed',className:'community-back'});
  const heading=Object.assign(make('h2',data?'Settings':'Settings unavailable'),{tabIndex:-1});
  section.append(heading);
  if(!data){
    section.append(make('p','Use the Group owner sample view to try Settings.'),back);
    target.replaceChildren(section);
    return;
  }
  const ownerLine=make('p',data.profileName+' · Fictional account');
  section.append(ownerLine,make('p','Changes stay in this preview until you refresh. No real account is connected.'));
  const editor=Object.assign(make('a','Edit the 20 profile answers'),{href:'#profile-builder=edit',className:'community-back',id:'setting-profile-answers'});
  const confirmation=make('p',answersSaved?'Profile answers saved in this preview.':'');
  confirmation.setAttribute('role','status');
  const form=make('form');
  form.setAttribute('aria-label','Sample privacy settings');
  const audienceLabel=Object.assign(make('label','Default audience for new posts'),{htmlFor:'setting-audience'});
  const audience=Object.assign(make('select'),{id:'setting-audience'});
  appendSampleProfileAudiences(audience);
  let postMembers=[...data.postSelected];
  const postChosenHolder=make('div');
  function drawPostChosen(){
    postChosenHolder.hidden=audience.value!=='Selected';
    postChosenHolder.replaceChildren(renderSampleChosenProfiles(d,postMembers,next=>{postMembers=next;},'default-post-chosen'));
  }
  audience.onchange=drawPostChosen;
  audience.setAttribute('aria-describedby','setting-audience-help');
  const audienceHelp=Object.assign(make('p','Sets the starting choice for new posts. It doesn’t change saved posts or a draft you’ve started.'),{id:'setting-audience-help'});
  const visibility=Object.assign(make('select'),{id:'setting-profile'});
  appendSampleProfileAudiences(visibility);
  let chosenMembers=[...data.profileSelected];
  const chosenHolder=make('div');
  function drawChosen(){
    chosenHolder.hidden=visibility.value!=='Selected';
    chosenHolder.replaceChildren(renderSampleChosenProfiles(d,chosenMembers,next=>{chosenMembers=next;},'profile-chosen'));
  }
  visibility.onchange=drawChosen;
  visibility.setAttribute('aria-describedby','setting-profile-help');
  const profileLabel=Object.assign(make('label','Who can open my profile?'),{htmlFor:'setting-profile'});
  const profileHelp=Object.assign(make('p','Controls your profile page, not your post audience. For testing, Active group member is the sample friend; Pending group applicant is the sample subscriber, separate from group membership. No subscriptions are activated.'),{id:'setting-profile-help'});
  const displayName=Object.assign(make('input'),{id:'setting-name',type:'text',required:true,maxLength:40});
  const nameLabel=Object.assign(make('label','Display name'),{htmlFor:displayName.id});
  const nameHelp=make('p','Changes the name on the sample profile, post bylines and new sample comments. The picture and identity stay the same.');
  const publications=Object.assign(make('select'),{id:'setting-publications'});
  publications.add(new Option('Use each item’s audience','item'));publications.add(new Option('Only me across my content','owner'));
  const publicationLabel=Object.assign(make('label','Who can see my content?'),{htmlFor:publications.id});
  const publicationHelp=make('p','Only me hides your posts, blogs, media, events, polls, quizzes, shop listings and custom group pages from other viewers, including old links. It does not hide other people’s content or remove group memberships. Dating is separate.');
  const friendVisibility=Object.assign(make('select'),{id:'setting-profile-friends'});
  for(const [value,label] of [['Only me','Only me'],['Friends','Friends'],['Public','Public']])friendVisibility.add(new Option(label,value));
  const friendLabel=Object.assign(make('label','Who can see the Friends tab on my profile?'),{htmlFor:friendVisibility.id});
  const friendHelp=make('p','Starts at Only me. This can narrow your Friends tab, but it can’t let someone into a profile they can’t already open.');
  const profileInputs=[
    ['About me','profileBio',320,'bioVisible','Show About me on my profile'],
    ['Town or city (optional)','profileTown',60,'townVisible','Show town or city on my profile'],
    ['Interests (optional)','profileInterests',150,'interestsVisible','Show interests on my profile']
  ].map(([name,key,max,flag,visibleLabel])=>{
    const value=Object.assign(make(key==='profileBio'?'textarea':'input'),{id:'setting-'+key,maxLength:max});
    const label=Object.assign(make('label',name),{htmlFor:value.id});
    const visible=Object.assign(make('input'),{id:'setting-'+flag,type:'checkbox'});
    return {value,label,key,visible,flag,visibleLabel};
  });
  const clock=Object.assign(make('select'),{id:'setting-clock'});
  clock.add(new Option('24-hour (19:30)','24'));
  clock.add(new Option('12-hour (7:30 pm)','12'));
  const clockLabel=Object.assign(make('label','Time format'),{htmlFor:clock.id});
  const clockHelp=make('p','Choose a 12- or 24-hour clock. Home and Events show event times in your local time zone. Event details also show the UTC time. Messages and Inbox also show local dates and times.');
  const larger=Object.assign(make('input'),{id:'setting-text',type:'checkbox'});
  const totals=Object.assign(make('input'),{id:'setting-totals',type:'checkbox'});
  const activityAlerts=Object.assign(make('input'),{id:'setting-activity-alerts',type:'checkbox'});
  const messageAlerts=Object.assign(make('input'),{id:'setting-message-alerts',type:'checkbox'});
  const check=(input,label,help)=>{
    const control=Object.assign(make('label'),{htmlFor:input.id});
    const line=make('p');
    control.append(input,d.createTextNode(' '+label));
    line.append(control);
    const explanation=make('p',help);
    explanation.id=input.id+'-help';
    input.setAttribute('aria-describedby',explanation.id);
    const field=make('div');
    field.append(line,explanation);
    return field;
  };
  const apply=Object.assign(make('button','Apply preview settings'),{type:'submit',className:'primary'});
  const reset=Object.assign(make('button','Restore defaults'),{type:'button'});
  const buttons=Object.assign(make('div'),{className:'row'});
  buttons.append(apply,reset);
  const notice=Object.assign(make('p'),{className:'status'});
  notice.setAttribute('role','status');
  function fill(values){
    audience.value=values.postAudience;postMembers=[...values.postSelected];drawPostChosen();
    publications.value=values.publicationVisible?'item':'owner';friendVisibility.value=values.profileFriendsAudience;
    for(const row of profileInputs){row.value.value=values[row.key];row.visible.checked=values[row.flag];}
    visibility.value=values.profileAudience;chosenMembers=[...values.profileSelected];drawChosen();
    displayName.value=values.profileName;clock.value=values.clock;larger.checked=values.largeText;totals.checked=values.reactionTotals;activityAlerts.checked=values.activityAlerts;messageAlerts.checked=values.messageAlerts;
    ownerLine.textContent=values.profileName+' · Fictional account';
  }
  function field(label,control,help){
    const row=make('div');
    const labelLine=make('p');
    labelLine.append(label);
    help.id=control.id+'-help';
    control.setAttribute('aria-describedby',help.id);
    row.append(labelLine,control,help);
    return row;
  }
  const groups=['Profile','Privacy','Reading and display','In-app notifications']
    .map(text=>Object.assign(make('h3',text),{tabIndex:-1}));
  const shortcuts=Object.assign(make('nav'),{className:'row'});
  shortcuts.setAttribute('aria-label','Settings shortcuts');
  const jumpTo=where=>{
    if(!target.contains(where))return;
    where.focus({preventScroll:true});
    where.scrollIntoView({block:'center'});
  };
  for(const group of groups){
    const jump=Object.assign(make('button',group.textContent),{type:'button'});
    jump.onclick=()=>jumpTo(group);
    shortcuts.append(jump);
  }
  const top=Object.assign(make('button','Back to top of Settings'),{type:'button'});
  top.onclick=()=>jumpTo(heading);
  fill(data);
  const profileActions=Object.assign(make('div'),{className:'row'});
  profileActions.append(editor,confirmation);
  form.append(groups[0],profileActions,field(nameLabel,displayName,nameHelp),
    ...profileInputs.flatMap(row=>[field(row.label,row.value,make('p','Use only details you want to enter in this preview.')),check(row.visible,row.visibleLabel,'Only applies when your profile is visible.')]),
    groups[1],field(profileLabel,visibility,profileHelp),chosenHolder,field(friendLabel,friendVisibility,friendHelp),field(publicationLabel,publications,publicationHelp),field(audienceLabel,audience,audienceHelp),postChosenHolder,
    groups[2],field(clockLabel,clock,clockHelp),
    check(larger,'Larger text','Makes post and page text larger without changing the top bar or side menu.'),
    check(totals,'Show reaction totals','Only changes what you see. Likes and comment counts still work.'),
    groups[3],check(activityAlerts,'Community activity alerts','Show sample Home and Groups alerts in the bell.'),
    check(messageAlerts,'Unread Inbox alerts','Show the Inbox summary in the bell. Turning this off does not mark messages read.'),buttons,notice);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const saved=settings.save(view,{postAudience:audience.value,postSelected:postMembers,profileAudience:visibility.value,profileSelected:chosenMembers,
      profileFriendsAudience:friendVisibility.value,publicationVisible:publications.value==='item',...Object.fromEntries(profileInputs.flatMap(row=>[[row.key,row.value.value],[row.flag,row.visible.checked]])),profileName:displayName.value,clock:clock.value,largeText:larger.checked,reactionTotals:totals.checked,activityAlerts:activityAlerts.checked,messageAlerts:messageAlerts.checked});
    if(!saved){notice.textContent='Enter a display name before applying.';displayName.focus();return;}
    fill(saved);
    onApplied(saved);
    notice.textContent='Applied in this preview only.';
  });
  const resetDialog=make('dialog');
  const resetTitle=Object.assign(make('h3','Restore preview defaults?'),{id:'sample-settings-reset-title'});
  const resetWarning=Object.assign(make('p','This discards unsaved edits and sets your sample profile and the default audience for new posts to Public. It does not change individual post audiences.'),{id:'sample-settings-reset-warning'});
  const keepSettings=Object.assign(make('button','Keep my settings'),{type:'button'});
  const confirmReset=Object.assign(make('button','Restore preview defaults'),{type:'button'});
  resetDialog.setAttribute('aria-labelledby',resetTitle.id);
  resetDialog.setAttribute('aria-describedby',resetWarning.id);
  resetDialog.append(resetTitle,resetWarning,keepSettings,confirmReset);
  reset.setAttribute('aria-haspopup','dialog');
  reset.onclick=()=>{
    if(!target.contains(reset)||resetDialog.open||view!=='owner')return;
    resetDialog.showModal();
    keepSettings.focus();
  };
  keepSettings.onclick=()=>resetDialog.close();
  resetDialog.onclose=()=>{if(target.contains(reset))reset.focus();};
  confirmReset.onclick=()=>{
    if(!resetDialog.open||!target.contains(confirmReset))return;
    const restored=settings.reset(view);
    resetDialog.close();
    if(!restored)return;
    fill(restored);
    onApplied(restored);
    notice.textContent='Default settings restored in this preview.';
  };
  const review=Object.assign(make('button','Review privacy settings'),{type:'button'});
  const privacy=make('dialog');
  const reviewTitle=Object.assign(make('h3','Privacy review'),{id:'sample-privacy-review-title',tabIndex:-1});
  privacy.setAttribute('aria-labelledby',reviewTitle.id);
  const overview=make('ul');overview.setAttribute('aria-label','Applied preview privacy settings');
  const closeReview=Object.assign(make('button','Close privacy review'),{type:'button'});
  let focusAfter=review;
  privacy.append(reviewTitle,make('p','This shows the settings currently applied in this preview. Opening or closing it doesn’t save changes.'),overview,closeReview);
  review.setAttribute('aria-haspopup','dialog');
  review.onclick=()=>{
    const values=settings.read(view);
    if(!values||!target.contains(review)||privacy.open)return;
    focusAfter=review;overview.replaceChildren();
    const choices=[
      ['Profile',sampleProfileAudienceLabel(values.profileAudience),visibility,'Controls who can open your profile. It doesn’t change who can see your posts.'],
      ['Friends tab',values.profileFriendsAudience,friendVisibility,'Only people who can already open your profile can see this tab.'],
      ['Existing content',values.publicationVisible?'Use each item’s audience':'Only me across my content',publications,'Applies to existing posts, blogs and other sample content, including old links. Dating stays separate.'],
      ['New posts',sampleProfileAudienceLabel(values.postAudience),audience,'Sets the starting audience for new posts. It doesn’t change existing posts or a draft already started.'],
    ];
    for(const [name,value,control,hint] of choices){
      const line=make('li');
      const jump=Object.assign(make('button','Go to '+name.toLowerCase()+' setting'),{type:'button'});
      jump.onclick=()=>{if(privacy.open&&target.contains(privacy)){focusAfter=control;privacy.close();}};
      line.append(make('strong',name+': '+value),make('p',hint),jump);overview.append(line);
    }
    privacy.showModal();reviewTitle.focus();
  };
  closeReview.onclick=()=>privacy.close();
  privacy.onclose=()=>{if(target.contains(focusAfter))focusAfter.focus();};
  const privacyActions=Object.assign(make('div'),{className:'row'});
  privacyActions.append(review);groups[1].after(privacyActions);
  section.append(shortcuts,privacy,resetDialog,form,top,back);

  target.replaceChildren(section,...(safetyPanel?[safetyPanel]:[]),renderSettingsCatalog(d));
}
