import {makeSampleGroupAlerts,appendSampleGroupMute} from './ctsocial-fixtures--sample-group-alerts.mjs';
import {mountSampleVideoUpload} from './ctsocial-fixtures--sample-video-upload.mjs';
import {makeSampleSavedPosts} from './ctsocial-fixtures--sample-saved-posts.mjs';
import {makeSampleAdminControls,gateSampleMutations,renderSampleAdminControls} from './ctsocial-fixtures--sample-admin-controls.mjs';
import {makeSampleQuestionnaires,mountSampleQuestionnaires} from './ctsocial-fixtures--sample-questionnaires.mjs?v=quiz-result-layout-20261216';
import {makeSampleGroupWorkspace,sampleGroupWorkspaceRoute,appendSampleGroupWorkspaceLinks,renderSampleGroupWorkspace,stopSampleGroupMedia} from './ctsocial-fixtures--sample-group-workspace.mjs?v=group-draft-exit-20261216';
import {makeSampleGroupLifecycle,mountSampleGroupDiscovery,mountSampleGroupDirectoryFilters,renderSampleGroupLifecycle,sampleGroupEditorRoute,renderSampleGroupEditor} from './ctsocial-fixtures--sample-group-lifecycle.mjs?v=group-membership-layout-20261216';
import {makeSampleProfileBuilder,renderSampleProfileBuilder} from './ctsocial-fixtures--sample-profile-builder.mjs?v=profile-settings-return-20261216';
import {previewSharedPost,previewPostIsPublic,samplePublicationShare,sampleScopedPostShare,sampleRestrictedPostShare} from './ctsocial-fixtures--sample-publication-share.mjs?v=feed-share-overlay-20261216';
import {makeSampleApprovalQueue,renderSampleApprovalQueue} from './ctsocial-fixtures--sample-approval-queue.mjs?v=market-store-tools-20261219';
import {makeSampleDating,sampleDatingRoute,renderSampleDating} from './ctsocial-fixtures--sample-dating.mjs?v=dating-safety-notice-20261219';
import {makeSampleMarket,sampleMarketRoute,renderSampleMarket} from './ctsocial-fixtures--sample-chattermarket.mjs?v=market-footer-home-20261219';
import {sampleHyperlocalRoute,canOpenSampleHyperlocal,sampleHyperlocalRows,renderSampleHyperlocal} from './ctsocial-fixtures--sample-hyperlocal.mjs?v=hyperlocal-v1-20261216';
import {sampleWelcomeIntent,renderSampleWelcome} from './ctsocial-fixtures--sample-welcome.mjs?v=feed-friends-20261215';
import {renderSampleReportReview} from './ctsocial-fixtures--sample-report-review.mjs?v=moderation-queue-search-20261216';
import {makeSampleReports,sampleReportsRoute,renderSampleReports,sampleReportLink,mountContactEmailCopy} from './ctsocial-fixtures--sample-post-reports.mjs?v=my-reports-layout-20261216';
import {samplePostPictureField,samplePostPictureNode} from './ctsocial-fixtures--sample-post-picture.mjs';
import {demoMusicVideo,musicVideoRoute,makeSampleMusicVideos,renderSampleMusicVideos,stopSampleMusicVideo} from './ctsocial-fixtures--sample-music-videos.mjs';
import {sampleFeedTag,sampleFeedItemOrigin,appendSampleFeedTags} from './ctsocial-fixtures--sample-feed-tags.mjs';
import {makeSampleMusic,renderSampleMusic,stopSampleMusic} from './ctsocial-fixtures--sample-music.mjs?v=track-library-layout-20261217';
import {makeSampleVideos,sampleVideosRoute,renderSampleVideos,stopSampleVideos} from './ctsocial-fixtures--sample-videos.mjs?v=video-playback-layout-20261217';
import {makeSampleMedia,sampleMediaRoute,renderSampleMedia} from './ctsocial-fixtures--sample-media.mjs?v=photo-browse-layout-20261217';
import {makeSampleBlogs,sampleBlogsRoute,renderSampleBlogs} from './ctsocial-fixtures--sample-blogs.mjs?v=vlog-player-layout-20261216';
import {makeSamplePolls,samplePollsRoute,renderSamplePolls,appendSamplePollLinks} from './ctsocial-fixtures--sample-polls.mjs?v=poll-ballot-layout-20261216';
import {makeSampleEvents,sampleEventsRoute,renderSampleEvents,appendSampleGroupEvents,sampleEventTimeFormatter} from './ctsocial-fixtures--sample-events.mjs?v=events-date-layout-20261216';
import {makeSampleSafety,sampleSafetyProfile,sampleSafetySettings} from './ctsocial-fixtures--sample-safety.mjs?v=friends-undo-20261216';
import {makeSampleNotifications,renderSampleNotifications} from './ctsocial-fixtures--sample-notifications.mjs?v=notification-layout-20261217';
import {makeSampleInbox,sampleInboxRoute,mountSampleInbox} from './ctsocial-fixtures--sample-inbox.mjs?v=messenger-document-draft-20261216';
import {makeSampleSettings,renderSampleSettings,appendSampleProfileAudiences,renderSampleChosenProfiles,sampleProfileAudienceLabel} from './ctsocial-fixtures--sample-settings.mjs?v=settings-layout-20261217';
import {makeSampleInteractions} from './ctsocial-fixtures--sample-interactions.mjs?v=profile-settings-return-20261216';
import {peopleRoute,renderPeople,samplePostByline,sampleProfile,sampleAvatar,sampleProfileTimeline,sampleProfileFriends,sampleFriendRequestAlerts,makeSampleProfileAppearance} from './ctsocial-fixtures--sample-people.mjs?v=friends-settings-layout-20261216';
import views from './ctsocial-fixtures--shared-community.mjs';
import {sampleMemberships} from './ctsocial-fixtures--group-preview-memberships.mjs';
import {groupRoute,renderCommunity,sampleHomeInboxDescription} from './ctsocial-candidate--supabase--render-community.mjs?v=home-shortcuts-layout-20261216';

mountContactEmailCopy(document.querySelector('footer .contact-email-copy'));
const picker=document.getElementById('sample-view');
const menuToggle=document.getElementById('phone-menu-toggle');
const phoneMenu=document.getElementById('phone-menu');
const sideNavigation=document.getElementById('community-nav');
const sideRail=sideNavigation.parentElement;
const phoneLayout=matchMedia('(max-width:560px)');
function closePhoneMenu(){
  if(phoneMenu.open)phoneMenu.close();
  if(sideNavigation.parentElement===phoneMenu)sideRail.append(sideNavigation);
  menuToggle.setAttribute('aria-expanded','false');
}
menuToggle.onclick=()=>{
  if(!phoneLayout.matches||phoneMenu.open)return;
  phoneMenu.append(sideNavigation);
  phoneMenu.showModal();
  menuToggle.setAttribute('aria-expanded','true');
};
document.getElementById('phone-menu-close').onclick=closePhoneMenu;
phoneMenu.addEventListener('close',()=>{if(!phoneMenu.open)closePhoneMenu();});
phoneMenu.addEventListener('click',event=>{
  const navLink=event.target.closest?.('#community-nav a');
  if(event.target===phoneMenu||(navLink&&event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey))closePhoneMenu();
});
phoneLayout.addEventListener('change',event=>{if(!event.matches)closePhoneMenu();});
window.addEventListener('hashchange',closePhoneMenu);
const status=document.getElementById('sample-status');
const target=document.getElementById('community');
const header=document.querySelector('.brandbar');
const syncHeaderHeight=()=>document.documentElement.style.setProperty('--community-header-height',Math.ceil(header.getBoundingClientRect().height)+'px');
syncHeaderHeight();
if(typeof ResizeObserver==='function'){
  const headerSizeObserver=new ResizeObserver(syncHeaderHeight);
  headerSizeObserver.observe(header);
}else{
  window.addEventListener('resize',syncHeaderHeight,{passive:true});
}
const tools=document.querySelector('.community-tools');
const profileShortcut=tools.querySelector('summary[aria-label="Profile"]').parentElement;
document.addEventListener('keydown',event=>{
  const open=tools.querySelector('details[open]');
  if(event.key!=='Escape'||event.defaultPrevented||!open)return;
  open.open=false;
  open.querySelector('summary').focus();
});
document.addEventListener('click',event=>{
  if(!event.composedPath().includes(tools)&&!event.composedPath().includes(sampleInbox.dialog)){
    const open=tools.querySelector('details[open]');
    if(open)open.open=false;
  }
});
const explanation={
  owner:'Simulated owner: includes the owner’s own private draft.',
  member:'Simulated active member: includes the private group, not the owner’s private draft.',
  pending:'Simulated pending applicant: private group content is hidden.',
  blocked:'Simulated group block: the public feed is still available.',
  signedOut:'Simulated signed out: no group or post content is shown.',
  moderator:'Simulated moderator: manage fictional accounts and review sample reports.'
};
const viewerKey='chatternet-fictional-view';
function homeSectionEntries(view){
  const entries=[
    ['Feed','Read recent and featured posts.','#feed','updates timeline'],
    ['Groups','Find communities and My Groups.','#groups','clubs'],
    ['Friends','Find connections and friend requests.','#friends','people'],
    ['Events','See what’s coming up.','#events','calendar'],
    ['Polls','Find polls and vote.','#polls','votes'],
    ['Quizzes','Find a practice quiz.','#quizzes','questions'],
    ['Blogs','Read articles and vlogs.','#blogs','writing'],
    ['Media','Find photos and videos.','#media','gallery pictures'],
    ['Music','Browse tracks and music videos.','#music','audio tracks'],
    ['Chattermarket','Browse sample listings.','#market','shopping buy sell'],
    ['Dating','Explore the fictional Dating preview.','#dating','matches'],
    ['Reports','Find reporting options and your practice reports.','#reports','report safety abuse help'],
  ];
  if(view==='owner')entries.push(['Settings','Manage privacy, accessibility and preferences.','#settings','account']);
  if(view==='member')entries.push(['Safety settings','Manage sample blocks and safety options.','#settings','privacy settings']);
  return entries;
}
// This finder indexes fictional section labels, never fixture content or private routes.
const headerSearchRoles=new Set(['owner','member','pending','blocked']);
function headerSectionEntries(view){
  if(!headerSearchRoles.has(view)||views[view]?.state!=='ready')return [];
  return [['Home','','#home'],...homeSectionEntries(view)].filter(([, ,href])=>
    href!=='#dating'||sampleDating.eligible(view,{state:views[view].state}));
}
function mountHeaderSearch(){
  const doc=document, make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const group=make('div');group.className='community-header-search';group.hidden=true;
  const trigger=Object.assign(make('button'),{id:'header-search-open',type:'button',className:'header-search-open'});
  trigger.setAttribute('aria-label','Search Chatternet');
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','header-search-dialog');trigger.setAttribute('aria-expanded','false');
  const symbol=make('span');symbol.className='header-search-symbol';symbol.setAttribute('aria-hidden','true');trigger.append(symbol);
  const dialog=make('dialog');dialog.id='header-search-dialog';dialog.className='header-search-dialog';dialog.setAttribute('aria-labelledby','header-search-title');
  const title=Object.assign(make('h2','Search Chatternet'),{id:'header-search-title'});
  const close=Object.assign(make('button','Close search'),{type:'button'});
  const top=make('div');top.className='header-search-top';top.append(title,close);dialog.append(top);
  let actor=null,query='',checkpoint=null,sequence=0;
  function hideDesktop(){desk.results.hidden=true;}
  function closeMobile({focus=false}={}){
    if(dialog.open)dialog.close();
    trigger.setAttribute('aria-expanded','false');
    if(focus&&!group.hidden&&phoneLayout.matches)trigger.focus({preventScroll:true});
  }
  function collapseOtherControls(){
    closePhoneMenu();
    for(const panel of tools.querySelectorAll('details[open]'))panel.open=false;
    if(messengerDock.open)messengerDock.open=false;
  }
  function restoreFieldFocus(input){input.focus({preventScroll:true});}
  function openMobile(){
    if(group.hidden||!phoneLayout.matches||!headerSectionEntries(picker.value).length)return;
    collapseOtherControls();
    if(!dialog.open)dialog.showModal();
    trigger.setAttribute('aria-expanded','true');paint(mobile,true);restoreFieldFocus(mobile.input);
  }
  function makeSurface(mode){
    const box=make('div');box.className='header-search-'+mode;box.setAttribute('role','search');box.setAttribute('aria-label','Chatternet sections');
    const id='header-search-'+mode+'-query',panelId=id+'-results';
    const label=Object.assign(make('label','Search Chatternet'),{htmlFor:id});
    const input=Object.assign(make('input'),{id,type:'search',maxLength:80,autocomplete:'off',placeholder:'Search Chatternet'});
    const results=make('div');results.className='header-search-results';results.id=panelId;
    const status=make('p');status.setAttribute('role','status');status.setAttribute('aria-atomic','true');status.id=id+'-status';
    const clear=Object.assign(make('button','Clear'),{type:'button'});
    const list=make('ul');list.setAttribute('aria-label','Matching sections');
    input.setAttribute('aria-controls',panelId);
    if(mode==='desk'){label.className='header-search-visually-hidden';results.hidden=true;}
    const surface={box,input,results,status,list,clear};
    clear.addEventListener('click',()=>{query='';paint(surface,true);restoreFieldFocus(input);});
    input.addEventListener('input',()=>{if(actor!==picker.value||group.hidden)return;query=input.value;paint(surface,true);});
    results.append(status,clear,list);box.append(label,input,results);return surface;
  }
  function paint(surface,reveal){
    const current=picker.value, entries=actor===current?headerSectionEntries(current):[];
    surface.input.value=entries.length?query:'';
    const words=entries.length?query.trim().toLowerCase().split(/\s+/).filter(Boolean):[];
    const matches=words.length?entries.filter(([name])=>words.every(word=>name.toLowerCase().includes(word))):[];
    surface.status.textContent=!words.length?'Search section names.':matches.length===0?'No sections found.':matches.length+(matches.length===1?' section found.':' sections found.');
    surface.list.replaceChildren();
    for(const [name,,href] of matches){
      const link=Object.assign(make('a',name),{href});
      link.addEventListener('click',event=>{
        if(actor!==picker.value||!headerSectionEntries(picker.value).some(entry=>entry[2]===href)||!surface.list.contains(link)){
          event.preventDefault();return;
        }
        if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        const origin=location.hash;
        hideDesktop();closeMobile();surface.input.blur();
        if(href===(origin||'#feed')){
          event.preventDefault();refresh({moveFocus:true});return;
        }
        const stateKey=++sequence;
        const prior=history.state&&typeof history.state==='object'?history.state:{};
        history.replaceState({...prior,chatternetSearchEntry:stateKey},'');
        checkpoint={actor,origin,href,query,stateKey,x:scrollX,y:scrollY};
      });
      const row=make('li');row.append(link);surface.list.append(row);
    }
    if(surface===desk)surface.results.hidden=!reveal||!entries.length;
  }
  const desk=makeSurface('desk'),mobile=makeSurface('mobile');
  group.append(desk.box);dialog.append(mobile.box);tools.before(group);tools.prepend(trigger);doc.body.append(dialog);
  dialog.addEventListener('close',()=>{if(!dialog.open)trigger.setAttribute('aria-expanded','false');});
  trigger.addEventListener('click',openMobile);
  close.addEventListener('click',()=>closeMobile({focus:true}));
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeMobile({focus:true});});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeMobile({focus:true});}});
  desk.input.addEventListener('focus',()=>{if(!group.hidden){collapseOtherControls();paint(desk,true);}});
  desk.box.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!desk.results.hidden){e.preventDefault();restoreFieldFocus(desk.input);hideDesktop();}
  });
  desk.box.addEventListener('focusout',e=>{if(!desk.box.contains(e.relatedTarget))hideDesktop();});
  doc.addEventListener('click',e=>{if(!e.composedPath().includes(desk.box))hideDesktop();});
  phoneLayout.addEventListener('change',()=>{closeMobile();hideDesktop();});
  function sync(view){
    if(actor!==view){
      actor=view;query='';checkpoint=null;closeMobile();hideDesktop();
      for(const surface of [desk,mobile]){surface.input.value='';surface.status.textContent='';surface.list.replaceChildren();}
    }
    const allowed=headerSectionEntries(view).length>0;
    group.hidden=!allowed;trigger.hidden=!allowed;
  }
  function navigated(from){
    hideDesktop();closeMobile();
    const ref=checkpoint;
    if(!ref||ref.actor!==picker.value)return;
    if(ref.origin===location.hash&&ref.href===from&&history.state?.chatternetSearchEntry===ref.stateKey){
      checkpoint=null;query=ref.query;
      if(phoneLayout.matches)openMobile();
      else{restoreFieldFocus(desk.input);paint(desk,true);}
      window.scrollTo({left:ref.x,top:ref.y,behavior:'instant'});
    }else if(!(location.hash===ref.href&&from===ref.origin))checkpoint=null;
  }
  return {sync,navigated};
}

// Static navigation only: never index member names, messages, posts or private routes.
function mountHomeSectionFinder(root,view){
  const welcome=root.querySelector('.community-home .community-welcome');
  if(!welcome)return;
  const doc=root.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const entries=homeSectionEntries(view);
  const section=make('section');section.className='card';
  section.setAttribute('aria-label','Find a section');
  const field=Object.assign(make('input'),{type:'search',id:'sample-home-section-search',maxLength:80,placeholder:'Try “privacy” or “report”'});
  field.style.width='100%';
  const label=Object.assign(make('label','Find a section'),{htmlFor:field.id});
  const hint=make('p','Search page names, not people or posts.');
  hint.id='sample-home-section-hint';field.setAttribute('aria-describedby',hint.id);
  const status=make('p');status.setAttribute('role','status');status.hidden=true;
  const links=make('ul');links.setAttribute('aria-label','Matching sections');links.hidden=true;
  field.oninput=()=>{
    if(!section.isConnected||picker.value!==view)return;
    const words=field.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    links.replaceChildren();links.hidden=true;status.hidden=!words.length;
    if(!words.length){status.textContent='';return;}
    const matches=entries.filter(entry=>words.every(word=>entry.join(' ').toLowerCase().includes(word)));
    status.textContent=matches.length?matches.length+(matches.length===1?' section found':' sections found'):'No sections match. Try a page name.';
    if(!matches.length)return;
    for(const [name,blurb,href] of matches){
      const item=make('li');
      const anchor=Object.assign(make('a',name),{href,className:'community-back'});
      anchor.onclick=event=>{if(!section.isConnected||picker.value!==view)event.preventDefault();};
      item.append(anchor,make('p',blurb));links.append(item);
    }
    links.hidden=false;
  };
  const shortcuts=root.querySelector('.community-home > nav[aria-label="Home shortcuts"]');
  section.append(label,field,hint,status,links);
  (shortcuts??welcome).after(section);
  if(['owner','member'].includes(view))mountHomeFavourites(section,view,entries);
}
const homeFavouritesByView=new Map();
function mountHomeFavourites(after,view,entries){
  const doc=after.ownerDocument,make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const max=3,key='chatternet-preview-home-favourites-'+view;
  const allowed=new Map(entries.map(([name,,href])=>[href,name]));
  let initial=homeFavouritesByView.get(view);
  if(!initial){
    try{initial=JSON.parse(sessionStorage.getItem(key)??'[]');}catch{initial=[];}
  }
  let selected=Array.isArray(initial)?[...new Set(initial.filter(href=>allowed.has(href)))].slice(0,max):[];
  const section=make('section');section.className='card home-favourites';section.setAttribute('aria-labelledby','home-favourites-heading');
  const heading=make('h3','Favourites');heading.id='home-favourites-heading';
  const links=make('nav');links.className='community-returns';links.setAttribute('aria-label','Favourite sections');
  const empty=make('p','Pin up to three sections you use most.');
  const chooser=make('details');
  const items=make('div');items.className='home-favourites-choices';
  const notice=make('p');notice.setAttribute('role','status');
  const buttons=new Map();
  const here=()=>section.isConnected&&picker.value===view;
  function draw(){
    links.replaceChildren(...selected.map(href=>{
      const entry=Object.assign(make('a',allowed.get(href)),{href,className:'community-back'});
      entry.onclick=event=>{if(!here()||!selected.includes(href))event.preventDefault();};
      return entry;
    }));
    links.hidden=!selected.length;empty.hidden=!!selected.length;
    for(const [href,pin] of buttons){
      const on=selected.includes(href),name=allowed.get(href);
      pin.textContent=(on?'Remove ':'Pin ')+name;
      pin.dataset.homePin=String(on);
    }
  }
  for(const [href,name] of allowed){
    const pin=Object.assign(make('button'),{type:'button'});
    pin.onclick=()=>{
      if(!here())return;
      const on=selected.includes(href);
      if(!on&&selected.length>=max){notice.textContent='You have three favourites. Remove one before pinning '+name+'.';return;}
      selected=on?selected.filter(value=>value!==href):[...selected,href];
      homeFavouritesByView.set(view,selected);
      try{sessionStorage.setItem(key,JSON.stringify(selected));}catch{}
      draw();notice.textContent=name+(on?' removed from favourites.':' pinned to favourites.');
    };
    buttons.set(href,pin);items.append(pin);
  }
  chooser.append(make('summary','Choose favourites'),items,notice);
  section.append(heading,empty,links,chooser);after.after(section);draw();
}
const homeStarterSeen=new Set();
const homeStarterKey=view=>'chatternet-preview-home-starter-'+view;
function shouldShowHomeStarter(view){
  if(!['owner','member'].includes(view)||homeStarterSeen.has(view))return false;
  try{return sessionStorage.getItem(homeStarterKey(view))!=='done';}catch{return true;}
}
function finishHomeStarter(view){
  if(picker.value!==view)return;
  homeStarterSeen.add(view);
  try{sessionStorage.setItem(homeStarterKey(view),'done');}catch{}
}
try{
  const saved=sessionStorage.getItem(viewerKey);
  if(Object.hasOwn(views,saved))picker.value=saved;
}catch{}
let inboxResumeHash='',backgroundHash=null,inboxLastRoute=null,inboxScroll=null,inboxProfileReturn=null;
const inboxEntry=tools.querySelector('a[href="#messages"]');
const messagesTrigger=tools.querySelector('summary[aria-label="Messages"]');
let inboxLaunchFocus=messagesTrigger,inboxPageActive=false,inboxAlertReturn=null;
const rememberInboxScroll=()=>{inboxScroll={left:window.scrollX,top:window.scrollY};};
messagesTrigger.addEventListener('pointerdown',rememberInboxScroll);
messagesTrigger.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')rememberInboxScroll();});
const safety=makeSampleSafety({visible:(viewer,id)=>id!=='sample-meadow'||viewer==='sample-meadow'||sampleSettings.read('owner')?.profileAudience==='Public'});
const adminControls=makeSampleAdminControls();
const gate=(store,rules)=>gateSampleMutations(store,adminControls,rules);
const inboxState=gate(makeSampleInbox(safety),{reply:['messaging'],addSampleVoiceNote:['messaging'],editReply:['messaging'],setReaction:['messaging'],addSamplePhoto:['messaging','media'],setDraftPhoto:{keys:['messaging','media'],recheck:3}});
const sampleInbox=mountSampleInbox(document,()=>{
  const wasPage=inboxPageActive;
  history.replaceState(null,'',inboxResumeHash||'#feed');
  refresh({moveFocus:true});
  if(wasPage){
    (inboxLaunchFocus.isConnected?inboxLaunchFocus:messagesTrigger).focus({preventScroll:true});
    if(inboxScroll)window.scrollTo({...inboxScroll,behavior:'instant'});
    inboxScroll=null;
  }
},inboxState,{threadAvatar:(doc,view,id)=>{
  const profileId=inboxState.profileForThread(view,id);
  if(!profileId||!sampleSettings.mayOpenProfile(view,profileId))return null;
  const profile=sampleProfile(view,profileId);
  return profile?sampleAvatar(doc,profile,false,sampleAppearance.read(view,profileId)?.avatar):null;
}});
window.addEventListener('pagehide',sampleInbox.cancelMedia);
window.addEventListener('pagehide',()=>stopSampleGroupMedia(target));
function enterSampleInbox(launcher=messagesTrigger){
  inboxAlertReturn=null;
  inboxLaunchFocus=launcher;
  inboxResumeHash=location.hash;
  if(!inboxScroll)rememberInboxScroll();
  const open=tools.querySelector('details[open]');
  if(open)open.open=false;
  messengerDock.open=false;
}
inboxEntry.addEventListener('click',()=>enterSampleInbox());
const messengerDock=document.createElement('details');
messengerDock.className='sample-messenger-dock';messengerDock.hidden=true;
const messengerTrigger=Object.assign(document.createElement('summary'),{title:'Open sample Messenger'});
const messengerIcon=Object.assign(document.createElement('span'),{className:'sample-messenger-icon'});
messengerIcon.setAttribute('aria-hidden','true');
const messengerLabel=Object.assign(document.createElement('span'),{textContent:'Messenger'});
messengerTrigger.append(messengerIcon,messengerLabel);
const messengerPanel=document.createElement('section');messengerPanel.setAttribute('aria-label','Messenger conversations');
messengerDock.append(messengerTrigger,messengerPanel);document.body.append(messengerDock);
messengerDock.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&messengerDock.open){event.preventDefault();messengerDock.open=false;messengerTrigger.focus();}
});
let dockView=null;
function homeInboxUnread(view){
  return sampleSettings.read(view)?.messageAlerts===false?0:inboxState.dock(view).filter(row=>row.unread).length;
}
function refreshMessenger(view,ownName){
  const homeCount=target.querySelector('[data-home-inbox-count]');
  if(homeCount)homeCount.textContent=sampleHomeInboxDescription(homeInboxUnread(view));
  if(dockView!==view){messengerDock.open=false;dockView=view;}
  messengerPanel.replaceChildren();
  messengerDock.hidden=!inboxState.canArchive(view);
  if(messengerDock.hidden)return;
  const make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
  const entries=inboxState.dock(view);
  const total=entries.filter(row=>row.unread).length;
  messengerLabel.textContent='Messenger';
  messengerTrigger.setAttribute('aria-label',total?'Messenger · '+total+' unread':'Messenger');
  let badge=messengerTrigger.querySelector('.sample-messenger-count');
  if(!badge){badge=document.createElement('span');badge.className='sample-messenger-count';badge.setAttribute('aria-hidden','true');messengerTrigger.append(badge);}
  badge.textContent=String(total);badge.hidden=!total;
  messengerPanel.append(make('h2','Friends and conversations'));
  if(!entries.length)messengerPanel.append(make('p','No active conversations in this sample view.'));
  const nav=make('nav');nav.setAttribute('aria-label','Messenger folders');
  const open=(label,href)=>{
    const a=Object.assign(make('a',label),{href,className:'community-back'});
    a.addEventListener('click',event=>{
      if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      if(picker.value!==view){event.preventDefault();return;}
      rememberInboxScroll();enterSampleInbox(messengerTrigger);
    });
    return a;
  };
  for(const [label,href] of [['Open Inbox','#inbox'],['Open Outbox','#outbox']])nav.append(open(label,href));
  const list=make('ul');
  for(const row of entries){
    const li=make('li'),a=open('', '#inbox='+row.id),profile=sampleProfile(view,row.peerId);
    const title=view==='member'?ownName:row.title;
    a.setAttribute('aria-label',title+' · '+row.context);
    if(profile)a.append(sampleAvatar(document,profile,false,sampleAppearance.read(view,profile.id)?.avatar));
    const info=make('span');info.append(make('strong',title),make('small',row.context+' · '+(row.friend?'Friend':'Conversation')+(row.unread?' · Unread':'')));
    a.append(info);li.append(a);list.append(li);
  }
  messengerPanel.append(list,nav);
}
const sampleSettings=makeSampleSettings({isFriend:view=>view==='member'&&safety.stillFriends('owner','sample-robin-art'),isSubscriber:view=>view==='pending'});
const profileBuilder=makeSampleProfileBuilder(sampleSettings);
let profileAnswersSaved=false;
const canReadPublished=(view,id)=>sampleSettings.mayReadPublication(view,id)&&safety.canOpenProfile(view,id);
const sampleAppearance=makeSampleProfileAppearance((view,id)=>sampleSettings.mayOpenProfile(view,id)&&canReadPublished(view,id));
const sampleApproval=makeSampleApprovalQueue();
const groupLifecycle=gate(makeSampleGroupLifecycle((view,author)=>author!=='owner'||canReadPublished(view,'sample-meadow')),{saveGroup:['groups'],canCreate:['groups']});
const groupWorkspace=makeSampleGroupWorkspace(groupLifecycle,(view,author)=>author!=='owner'||canReadPublished(view,'sample-meadow'),adminControls);
const sampleDating=gate(makeSampleDating(sampleApproval),{suggest:['dating'],enable:['dating'],pendingPass:['dating'],undoPass:['dating'],submitProfile:['dating'],save:['dating'],choose:{keys:['dating'],deny:null,applies:(_result,_id,action)=>['like','pass'].includes(action)},saveStarter:['dating','messaging']});
const sampleMarket=gate(makeSampleMarket(sampleApproval,(view,seller)=>seller!=='owner'||canReadPublished(view,'sample-meadow')),{store:{keys:['market'],deny:null},submit:['market'],canSubmit:['market'],saveShop:['market'],saveSellerSettings:['market'],publishShop:['market'],lifecycle:{keys:['market'],applies:(_result,_id,action)=>action==='restore'}});
const sampleReports=makeSampleReports();
let reportReturn=null;
const postingActions=gate(makeSampleInteractions(views,()=>new Date(),canReadPublished,sampleSettings.mayReadPostAudience),{publish:{keys:['posting'],deny:null},reply:['posting'],editPost:['posting'],editReply:['posting'],restorePost:['posting'],restoreReply:['posting']});
const sampleActions=gate(postingActions, {publish:{keys:['media'],deny:null,applies:(_text,_audience,image)=>Boolean(image)},reply:{keys:['media'],applies:(_id,_text,image)=>Boolean(image)}});
const currentSampleFeed=view=>groupWorkspace.extendFeed(view,groupLifecycle.extendFeed(view,sampleActions.snapshot(view)));
function reportableSnapshot(view){
  const result=currentSampleFeed(view);
  if(result.state!=='ready')return result;
  return {...result,posts:result.posts.map(post=>{
    if(!post.id.startsWith('sample-group-post-'))return post;
    const source=groupWorkspace.readPosts(view,post.groupId,false).find(row=>row.id===post.id);
    return {...post,own:!source||source.author===view};
  })};
}
const savedPosts=makeSampleSavedPosts(currentSampleFeed);
const sampleEvents=gate(makeSampleEvents(sampleMemberships,()=>new Date(),(view,host)=>host!=='owner'||canReadPublished(view,'sample-meadow')),{create:{keys:['events'],deny:null},update:{keys:['events'],deny:null},canHost:['events']});
const samplePolls=makeSamplePolls(sampleMemberships);
const communityQuestions=makeSampleQuestionnaires({
  includeSiteDemo:true,
  canUse:(view,scope)=>scope==='site'&&Object.hasOwn(views,view)&&views[view]?.state==='ready',
  canCreate:view=>['owner','member'].includes(view)&&adminControls.allowed(view,'activities'),
  canSeeAuthor:(view,author)=>author!=='owner'||canReadPublished(view,'sample-meadow')
});
const sampleBlogs=gate(makeSampleBlogs({canReadAuthor:canReadPublished}),{publish:{keys:['posting'],deny:null},save:{keys:['media'],applies:values=>Boolean(values?.images?.length)}});
const sampleMusicVideos=gate(makeSampleMusicVideos(),{add:{keys:['media'],deny:null,recheck:4}});
const sampleMusic=gate(makeSampleMusic(),{add:{keys:['media'],deny:null,recheck:4}});
const sampleMedia=gate(makeSampleMedia({blogs:sampleBlogs,canReadAuthor:canReadPublished}),{canAdd:['media'],add:{keys:['media'],deny:null,recheck:4}});
const sampleVideos=gate(makeSampleVideos({canReadAuthor:canReadPublished}),{addLocal:{keys:['media'],deny:null,recheck:4}});
let lastPhoto=null,lastVideo=null,profilePhotoReturn=null,profileVideoReturn=null,profileSettingsReturn=null;
const mediaBrowse={photos:{query:''},mine:{query:''},videos:{query:''},audio:{query:''}};
let returnEvent=null,returnPoll=null;
const eventFilters={query:'',scope:'all',from:'',through:''},pollFilters={query:'',scope:'all'},blogFilters={query:'',scope:'all'},vlogFilters={query:'',scope:'all'};
const rememberPoll=id=>{returnPoll=id;};
const notices=makeSampleNotifications();
const groupAlerts=makeSampleGroupAlerts((view,id)=>{
  const feed=sampleActions.snapshot(view);
  return feed.state==='ready'&&sampleMemberships(view).has(id)&&feed.groups.some(group=>group.id===id);
});
const friendRequestScope=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
const getRequestAlerts=view=>sampleFriendRequestAlerts(view,safety,id=>sampleSettings.mayOpenProfile(view,id)&&safety.canOpenProfile(view,id),friendRequestScope);
const getSampleActivity=view=>[...getRequestAlerts(view),...groupAlerts.list(view)];
const alertPanel=tools.querySelector('[data-sample-notifications]');
const bellTrigger=tools.querySelector('summary[aria-label="Notifications"]');
let activityAlertReturn=null,activityFilterView=null,activityFilter='unread';
function refreshNotices(view=picker.value,feedback=''){
  if(view!==activityFilterView){activityFilterView=view;activityFilter='unread';}
  const prefs=sampleSettings.read(view)??{};
  const data=notices.list(view,inboxState.list(view,{all:true}),prefs,getSampleActivity(view));
  renderSampleNotifications(alertPanel,data,{
    feedback,activityFilter,
    setActivityFilter:mode=>{
      if(picker.value!==view||!['unread','all'].includes(mode))return;
      activityFilter=mode;refreshNotices(view);
      alertPanel.querySelector('[data-activity-filter="'+mode+'"]')?.focus({preventScroll:true});
    },
    openInbox:event=>{
      if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      if(picker.value!==view){event.preventDefault();return;}
      const href=event.currentTarget.getAttribute('href');
      rememberInboxScroll();
      enterSampleInbox(bellTrigger);
      inboxAlertReturn={view,origin:inboxResumeHash,href};
    },
    openActivity:(event,id)=>{
      if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      const selected=data.activities.find(row=>row.id===id);
      if(picker.value!==view||!selected||!getSampleActivity(view).some(row=>row.id===id)&&id!=='activity-welcome'){
        event.preventDefault();return;
      }
      const origin=location.hash||'#feed',destination=selected.destination;
      if(origin===destination){event.preventDefault();return;}
      activityAlertReturn={id,view,origin,destination};
    },
    markRead:id=>{
      if(picker.value===view&&notices.markRead(view,id,prefs,getSampleActivity(view))){
        refreshNotices(view,'Activity marked as read.');
        (alertPanel.querySelector('[data-sample-mark-read]')??alertPanel.querySelector('a[href="#inbox"]')??bellTrigger).focus({preventScroll:true});
      }
    },
    markUnread:id=>{
      if(picker.value!==view||!notices.markUnread(view,id,prefs,getSampleActivity(view)))return;
      refreshNotices(view,'Activity marked unread. Your Inbox was not changed.');
      ([...alertPanel.querySelectorAll('[data-sample-mark-read]')].find(button=>button.dataset.sampleMarkRead===id)??bellTrigger).focus({preventScroll:true});
    },
    markActivityRead:()=>{
      if(picker.value!==view)return;
      if(notices.markActivityRead(view,prefs,getSampleActivity(view))){
        refreshNotices(view,'Community activity marked as read. Your Inbox was not changed.');
        (alertPanel.querySelector('a[href="#inbox"]')??bellTrigger).focus({preventScroll:true});
      }
    }
  });
}
function focusAlertReturn(href,id=null){
  ([...alertPanel.querySelectorAll('a[href]')].find(link=>
    link.getAttribute('href')===href&&(!id||link.dataset.sampleActivityId===id))??bellTrigger).focus({preventScroll:true});
}
bellTrigger.closest('details').addEventListener('toggle',event=>{
  if(!event.currentTarget.open)return;
  const active=document.activeElement;
  const focusedHref=alertPanel.contains(active)?active.getAttribute('href'):null;
  const focusedId=focusedHref?active.dataset.sampleActivityId:null;
  refreshNotices();
  if(focusedHref)focusAlertReturn(focusedHref,focusedId);
});

const settingsShortcut=tools.querySelector('a[href="#settings"]');
const actionMessage=document.createElement('p');
actionMessage.className='status';
actionMessage.setAttribute('role','status');
const feedUndo=document.createElement('div');
target.before(actionMessage,feedUndo);
let draftText='',draftAudience='Public',draftPostMembers=[],draftAudienceChanged=false;
let draftPostPicture=null;
const replyDrafts=new Map(),replyPictures=new Map();
const button=(text,attrs={})=>Object.assign(document.createElement('button'),{type:'button',textContent:text,...attrs});
function finishAction(message,id,control){
  actionMessage.textContent=message;
  refresh();
  if(id){
    const card=[...target.querySelectorAll('[data-sample-post-id]')].find(el=>el.dataset.samplePostId===id);
    if(control)card?.querySelector(control)?.focus();
    else if(card){
      card.tabIndex=-1;
      card.focus();
    }
  }
}
function sampleBookmark(post,view,onSavedPage,selected){
  const save=button(onSavedPage?'Remove from Saved':'Save for later',{className:'community-back'});
  save.dataset.previewBookmark='';
  if(!onSavedPage)save.setAttribute('aria-pressed',String(selected));
  save.onclick=()=>{
    if(picker.value!==view||!target.contains(save))return;
    const outcome=savedPosts.toggle(view,post.id);
    if(!outcome){finishAction('This post is no longer available.');return;}
    if(onSavedPage){
      finishAction('Removed from Saved.');
      (target.querySelector('[data-preview-bookmark]')??target.querySelector('h2[tabindex]'))?.focus();
    }else finishAction(outcome==='saved'?'Saved for later. Only you can see your list.':'Removed from Saved.',post.id,'.feed-manage-post>summary');
  };
  return save;
}
let feedAddDestination=null,headerFeedAdd=null;
function syncHeaderFeedAdd(view){
  const hash=location.hash;
  const allowed=view==='owner'&&adminControls.allowed(view,'posting')&&
    !['#home','#welcome','#signup-preview'].includes(hash);
  if(headerFeedAdd?.isConnected&&allowed&&headerFeedAdd.dataset.origin===hash)return;
  headerFeedAdd?.remove();headerFeedAdd=null;
  if(allowed){headerFeedAdd=sampleFeedAdd(view,hash);tools.prepend(headerFeedAdd);}
}
function sampleFeedAdd(view,origin){
  const make=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:value});
  const host=make('section');host.className='feed-add-tools';host.setAttribute('aria-label','Feed creation');host.dataset.origin=origin;
  const dialog=make('dialog');dialog.className='feed-add-menu';dialog.id='sample-feed-add-menu';
  const summary=button('');summary.className='feed-add-toggle';summary.setAttribute('aria-expanded','false');
  summary.setAttribute('aria-controls',dialog.id);summary.setAttribute('aria-label','Add');summary.setAttribute('aria-haspopup','dialog');
  summary.title='Add to Feed';
  const plus=make('span','+');plus.setAttribute('aria-hidden','true');summary.append(plus);
  const composer=make('dialog');composer.className='feed-post-overlay';composer.id='sample-feed-post-overlay';
  const heading=make('h3','Add to Feed');heading.id='sample-feed-add-title';
  dialog.setAttribute('aria-labelledby',heading.id);
  composer.setAttribute('aria-labelledby','sample-feed-post-title');
  const close=button('Close',{className:'feed-add-close'});
  const actions=make('div');actions.className='feed-add-actions';
  const closeMenu=()=>{if(dialog.open)dialog.close();summary.setAttribute('aria-expanded','false');};
  summary.onclick=()=>{
    if(!canUse()||dialog.open)return;
    for(const open of tools.querySelectorAll('details[open]'))open.open=false;
    dialog.showModal();summary.setAttribute('aria-expanded','true');
    actions.querySelector('button,a')?.focus();
  };
  close.onclick=()=>{closeMenu();summary.focus();};
  dialog.addEventListener('close',()=>{if(!dialog.open)summary.setAttribute('aria-expanded','false');});
  dialog.addEventListener('click',event=>{if(event.target===dialog){closeMenu();summary.focus();}});
  const canUse=()=>host.isConnected&&picker.value===view&&adminControls.allowed(view,'posting')&&location.hash===origin;
  const createForm=()=>sampleComposer({canUse:()=>composer.open&&canUse(),onSuccess:(message,id)=>{
    composer.close();host.remove();
    finishAction(message,id);
    if(!target.querySelector('[data-sample-post-id="'+id+'"]')){
      const see=Object.assign(make('a','View Feed'),{href:'#feed'});
      actionMessage.append(document.createTextNode(' '),see);
      see.focus({preventScroll:true});
    }
  }});
  const cancel=button('Close draft',{className:'feed-add-close'});
  cancel.onclick=()=>composer.close();
  composer.addEventListener('close',()=>{if(canUse()&&!composer.open&&!dialog.open)summary.focus({preventScroll:true});});
  const start=(label,image=false)=>{
    const item=button(label);
    item.onclick=()=>{
      if(!canUse()||(image&&!adminControls.allowed(view,'media')))return;
      const form=createForm(),text=form.querySelector('#sample-new-post'),picture=form.querySelector('details');
      picture.hidden=!adminControls.allowed(view,'media');
      composer.replaceChildren(cancel,form);
      closeMenu();composer.showModal();
      if(image){picture.open=true;picture.querySelector('input[type=file]').focus();}
      else text.focus();
    };
    actions.append(item);
  };
  const visit=(label,href)=>{
    const link=Object.assign(make('a',label),{href});
    link.onclick=event=>{
      if(!canUse()){event.preventDefault();return;}
      if(event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
        feedAddDestination={view,href};
        closeMenu();
        if(href===origin){event.preventDefault();refresh({moveFocus:true});}
      }
    };
    actions.append(link);
  };
  start('Write a post');
  if(adminControls.allowed(view,'media')){start('Add an image',true);visit('Preview a video','#videos');}
  if(communityQuestions.canCreate(view,'site','poll'))visit('Create a poll','#polls');
  visit('Write a blog','#blog-write');
  if(communityQuestions.canCreate(view,'site','quiz'))visit('Create a quiz','#quizzes');
  const panel=make('div');panel.className='feed-add-panel';
  const header=make('div');header.className='feed-add-panel-head';header.append(heading,close);
  panel.append(header,actions);dialog.append(panel);
  composer.append(cancel);host.append(summary,dialog,composer);
  return host;
}
function sampleComposer({canUse,onSuccess}){
  const form=document.createElement('form');
  form.className='card composer';
  form.setAttribute('aria-label','Create a sample post');
  const title=document.createElement('h3');
  title.textContent='Write a Feed post';title.id='sample-feed-post-title';
  const note=document.createElement('p');
  note.textContent='Preview only. Nothing is sent, and refreshing clears your changes.';
  const audienceLabel=document.createElement('label');
  audienceLabel.textContent='Who can see it?';
  audienceLabel.htmlFor='sample-audience';
  const audience=document.createElement('select');
  audience.id='sample-audience';
  appendSampleProfileAudiences(audience);
  audience.value=draftAudience;
  const selected=document.createElement('div');
  function drawMembers(){
    selected.hidden=draftAudience!=='Selected';
    selected.replaceChildren(renderSampleChosenProfiles(document,draftPostMembers,next=>{draftPostMembers=next;draftAudienceChanged=true;},'compose-post-chosen'));
  }
  drawMembers();
  audience.addEventListener('change',()=>{draftAudience=audience.value;draftAudienceChanged=true;drawMembers();});
  const label=document.createElement('label');
  label.textContent='What’s on your mind?';
  label.htmlFor='sample-new-post';
  const text=document.createElement('textarea');
  text.id='sample-new-post';
  text.rows=3;
  text.maxLength=1000;
  text.value=draftText;
  text.addEventListener('input',()=>{draftText=text.value;});
  const submit=button('Post to preview',{type:'submit',className:'primary'});
  const picture=samplePostPictureField(document,{kind:'post',get:()=>draftPostPicture,set:image=>{draftPostPicture=image;},isCurrent:canUse});
  const notice=document.createElement('p');notice.setAttribute('role','status');
  form.append(title,note,audienceLabel,audience,selected,label,text,picture.root,notice,submit);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!canUse()){notice.textContent='This post editor is no longer available.';return;}
    if(!picture.report())return;
    const id=sampleActions.publish(picker.value,text.value,audience.value,draftPostPicture,draftPostMembers);
    if(!id){notice.textContent='Enter a message or add a picture, or refresh if the preview is full.';text.focus();return;}
    draftText='';picture.clear();
    const prefs=sampleSettings.read(picker.value);
    draftAudience=prefs?.postAudience??'Public';draftPostMembers=prefs?.postSelected??[];draftAudienceChanged=false;
    onSuccess('Sample post added: '+sampleProfileAudienceLabel(audience.value)+'.',id);
  });
  return form;
}
function appendPostMenuActions(box,summary,actions){
  box.className='feed-manage-post';
  const panel=document.createElement('div');panel.className='feed-post-manage-options';
  panel.append(...actions);box.append(panel);
  box.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&box.open&&!box.querySelector('dialog[open]')){
      event.preventDefault();box.open=false;summary.focus();
    }
  });
}
function samplePostManage(post,view,extras){
  const author=view==='owner'&&!post.id.startsWith('sample-group-')?sampleAuthorControls(post,null,extras):null;
  if(author||!extras.length)return author;
  const box=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Manage post';box.append(summary);appendPostMenuActions(box,summary,extras);
  return box;
}
function sampleAuthorControls(post,comment=null,extras=[]){
  if(picker.value!=='owner'||(comment?!/^sample-local-reply-[1-9][0-9]*$/.test(comment.id):!sampleActions.mayManagePost('owner',post.id)))return null;
  const label=comment?'comment':'post',id=post.id;
  const box=document.createElement('details');
  const summary=document.createElement('summary');summary.textContent=comment?'Manage comment':'Manage post';box.append(summary);
  const edit=button('Edit '+label),remove=button('Remove '+label);
  if(comment)box.append(edit,remove);
  else appendPostMenuActions(box,summary,[edit,remove,...extras]);
  const origin=location.hash;
  const here=()=>picker.value==='owner'&&location.hash===origin&&target.contains(box);
  for(const control of [edit,remove])control.setAttribute('aria-haspopup','dialog');
  const start=(labelText,opener)=>{
    const modal=document.createElement('dialog');
    modal.className='feed-post-overlay';
    modal.setAttribute('aria-label',labelText);
    const title=document.createElement('h3');title.textContent=labelText;
    modal.append(title);box.append(modal);
    modal.addEventListener('close',()=>{
      modal.remove();
      if(here()&&!box.querySelector('dialog[open]'))opener.focus({preventScroll:true});
    },{once:true});
    return modal;
  };
  edit.onclick=()=>{
    if(!here()||box.querySelector('dialog[open]')||!adminControls.allowed('owner','posting'))return;
    const modal=start('Edit '+label,edit),form=document.createElement('form'),input=document.createElement('textarea');
    form.className='composer';input.rows=4;input.maxLength=comment?500:1000;input.value=(comment??post).text;
    input.setAttribute('aria-label','Edit sample '+label+' text');
    const save=button('Save '+label+' edit',{type:'submit',className:'primary'}),cancel=button('Cancel edit');
    const notice=document.createElement('p');notice.setAttribute('role','status');
    cancel.onclick=()=>modal.close();
    form.append(input,notice,save,cancel);modal.append(form);
    form.onsubmit=e=>{
      e.preventDefault();if(!here()||!modal.open||!adminControls.allowed('owner','posting'))return;
      const did=comment?sampleActions.editReply('owner',id,comment.id,input.value):sampleActions.editPost('owner',id,input.value);
      if(!did){notice.textContent='Enter valid text or keep an existing photo.';input.focus();return;}
      modal.close();
      finishAction('Sample '+label+' edited. Its audience stayed the same.',id);
    };
    modal.showModal();input.focus();
  };
  remove.onclick=()=>{
    if(!here()||box.querySelector('dialog[open]'))return;
    const modal=start('Remove '+label,remove);
    const prompt=Object.assign(document.createElement('p'),{textContent:'Remove this sample '+label+'? You can undo it immediately.'});
    const confirm=button('Confirm '+label+' removal'),cancel=button('Keep '+label);
    cancel.onclick=()=>modal.close();
    modal.append(prompt,confirm,cancel);modal.showModal();cancel.focus();
    confirm.onclick=()=>{
      if(!here()||!modal.open)return;
      const removed=comment?sampleActions.removeReply('owner',id,comment.id):sampleActions.removePost('owner',id);
      if(!removed)return;
      modal.close();
      finishAction('Sample '+label+' removed.',comment?id:null);
      const undo=button('Undo '+label+' removal');
      feedUndo.replaceChildren(undo);
      undo.focus({preventScroll:true});
      undo.onclick=()=>{
        if(!feedUndo.contains(undo)||picker.value!=='owner')return;
        const restored=comment?sampleActions.restoreReply('owner',id,comment.id):sampleActions.restorePost('owner',id);
        feedUndo.replaceChildren();
        if(restored)finishAction('Sample '+label+' restored with its original audience.',id);
      };
    };
  };
  return box;
}
function samplePostActions(post){
  const section=document.createElement('div');section.className='feed-post-actions';
  const like=button('Like');
  like.setAttribute('aria-pressed',String(sampleActions.liked(post.id)));
  like.dataset.previewLike='';
  like.addEventListener('click',()=>{
    if(sampleActions.toggleLike(picker.value,post.id)){
      finishAction(sampleActions.liked(post.id)?'Liked in this preview.':'Like removed in this preview.',post.id,'[data-preview-like]');
    }
  });
  const origin=location.hash;
  const open=button('Comment');
  open.dataset.feedComment='';
  open.setAttribute('aria-haspopup','dialog');
  open.setAttribute('aria-expanded','false');
  const canUse=()=>picker.value==='owner'&&location.hash===origin&&target.contains(section)&&
    adminControls.allowed('owner','posting')&&currentSampleFeed('owner').posts?.some(row=>row.id===post.id);
  open.hidden=!adminControls.allowed('owner','posting');
  open.onclick=()=>{
    if(!canUse()||section.querySelector('dialog[open]'))return;
    const modal=document.createElement('dialog');modal.className='feed-post-overlay feed-comment-overlay';
    modal.setAttribute('aria-label','Write a comment');
    const title=document.createElement('h3');title.textContent='Write a comment';
    const context=document.createElement('p');
    context.textContent=post.text?'On: '+post.text.trim().slice(0,120)+(post.text.trim().length>120?'…':''):'On this sample post';
    const form=document.createElement('form');form.className='card composer';
    const input=document.createElement('textarea');
    input.maxLength=500;input.rows=4;input.setAttribute('aria-label','Write a sample comment');
    input.value=replyDrafts.get(post.id)??'';
    input.addEventListener('input',()=>{if(canUse()&&modal.open)replyDrafts.set(post.id,input.value);});
    const submit=button('Post comment',{type:'submit',className:'primary'});
    const close=button('Close draft');
    close.onclick=()=>modal.close();
    const notice=document.createElement('p');notice.setAttribute('role','status');
    const picture=samplePostPictureField(document,{kind:'comment',get:()=>replyPictures.get(post.id)??null,
      set:image=>{if(image)replyPictures.set(post.id,image);else replyPictures.delete(post.id);},
      isCurrent:()=>modal.open&&canUse()&&adminControls.allowed('owner','media')});
    picture.root.hidden=!adminControls.allowed('owner','media');
    form.append(title,context,input,picture.root,notice,submit,close);modal.append(form);section.append(modal);
    modal.addEventListener('close',()=>{
      modal.remove();if(!section.querySelector('dialog[open]'))open.setAttribute('aria-expanded','false');
      if(canUse()&&!section.querySelector('dialog[open]'))open.focus({preventScroll:true});
    },{once:true});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!modal.open||!canUse())return;
      if(!picture.report())return;
      if(!sampleActions.reply('owner',post.id,input.value,replyPictures.get(post.id)??null)){
        notice.textContent='Enter a comment or add a picture, or refresh if this preview thread is full.';input.focus();return;
      }
      replyDrafts.delete(post.id);picture.clear();modal.close();
      finishAction('Sample comment added.',post.id,'[data-feed-comment]');
    });
    modal.showModal();open.setAttribute('aria-expanded','true');input.focus();
  };
  section.append(like,open);
  return section;
}
let returnOrigin;
let returnPerson;
let friendQuery="",friendsScope="all";
let groupQuery="",groupScope="all";
const feedQueries={all:"",joined:"",friends:""},feedComments={all:true,joined:true,friends:true};
let featuredSort='likes';
// Fictional data only. A preview link copy never records or proves a social share.
const featuredSampleShares=Object.freeze({'dc36a2ec-a6ad-40cf-a7ef-8d1def82b6ff':3});
const expandedFeedPosts=new Set();
const hiddenFeed=new Map([['owner',new Set()],['member',new Set()]]);
let welcomeIntent=sampleWelcomeIntent('#feed');
let sampleUploadPanel=null;
let hyperlocalOrigin=null;
function currentHyperlocalRows(view){
  const feed=currentSampleFeed(view);
  return sampleHyperlocalRows(view,feed,sampleEvents.list(feed,view),Date.now(),sampleSettings.read(view)?.clock??'24');
}
function refresh({moveFocus=false,fromHash=null}={}){
  sampleUploadPanel?.stop();
  const key=picker.value==='moderator'||Object.hasOwn(views,picker.value)?picker.value:'signedOut';
  sampleReports.pruneDrafts(key,()=>reportableSnapshot(key));
  const prefs=sampleSettings.read(key);
  const ownName=sampleSettings.displayName();
  refreshMessenger(key,ownName);
  target.style.fontSize=prefs?.largeText?'1.125rem':'';
  settingsShortcut.hidden=key!=='owner';
  profileShortcut.hidden=key!=='owner';
  if(key!=='owner')profileShortcut.open=false;
  const signedOut=key==='signedOut';
  tools.hidden=signedOut;
  syncHeaderFeedAdd(key);
  headerSearch.sync(key);
  if(signedOut){
    hyperlocalOrigin=null;
    sampleUploadPanel?.dispose();sampleUploadPanel=null;
    if(location.hash!=='#welcome'&&location.hash!=='#signup-preview'){
      const board=sampleHyperlocalRoute(location.hash);
      welcomeIntent=board?{hash:board.href,label:'Hyperlocal'}:sampleWelcomeIntent(location.hash);
    }
    sampleInbox.setPage(null);inboxPageActive=false;
    sampleInbox.dismiss();
    inboxState.clearPrivateRecordings();
    inboxLastRoute=null;inboxScroll=null;backgroundHash=null;
    stopSampleVideos(target);stopSampleMusic(target);stopSampleMusicVideo(target);stopSampleGroupMedia(target);
    const heading=renderSampleWelcome(target,{signedOut:true,intent:welcomeIntent,continueAsMember:()=>{
      if(picker.value!=='signedOut')return;
      picker.value='member';
      picker.dispatchEvent(new Event('change',{bubbles:true}));
    }});
    for(const anchor of document.querySelectorAll('#community-nav a')){
      if(anchor.hash==='#welcome'){anchor.hidden=false;anchor.setAttribute('aria-current','page');}
      else{
        if(['#moderation','#admin','#profile'].includes(anchor.hash))anchor.hidden=true;
        anchor.removeAttribute('aria-current');
      }
    }
    status.textContent=explanation[key];
    if(moveFocus)heading.focus();
    return;
  }
  const inboxRoute=sampleInboxRoute(location.hash);
  const fullMessages=Boolean(inboxRoute&&(location.hash==='#messages'||location.hash.endsWith('&mode=page')));
  if(inboxPageActive&&!fullMessages){
    sampleInbox.setPage(null);inboxPageActive=false;inboxLastRoute=null;backgroundHash=null;
  }
  stopSampleGroupMedia(target);
  const hash=inboxRoute?inboxResumeHash:location.hash;
  const wasInInbox=sampleInbox.dialog.open;
  if(!inboxRoute&&wasInInbox){
    sampleInbox.dismiss();
    inboxLastRoute=null;
    const alertReturn=inboxAlertReturn;inboxAlertReturn=null;
    if(backgroundHash===hash||(!backgroundHash&&hash==='#feed')){
      if(alertReturn?.view===key&&alertReturn.origin===hash){
        refreshNotices(key);
        bellTrigger.closest('details').open=true;
        focusAlertReturn(alertReturn.href);
      }else (inboxLaunchFocus.isConnected?inboxLaunchFocus:messagesTrigger).focus({preventScroll:true});
      if(inboxScroll)window.scrollTo({...inboxScroll,behavior:'instant'});
      inboxScroll=null;
      return;
    }
  }
  const renderInbox=()=>{
    sampleInbox.render(inboxRoute,key,{restored:inboxLastRoute?.kind==='thread',ownerName:ownName,clock:sampleSettings.read(key)?.clock??'24',canAttachPhoto:adminControls.allowed(key,'media'),canReply:adminControls.allowed(key,'messaging'),onArchive:()=>{refreshMessenger(key,ownName);refreshNotices(key);},profileLink:(doc,view,id)=>{
      const profileId=inboxState.profileForThread(view,id);
      if(!profileId||!sampleSettings.mayOpenProfile(view,profileId))return null;
      const link=Object.assign(doc.createElement('a'),{href:'#profile='+profileId,textContent:'View profile',className:'community-back'});
      link.addEventListener('click',event=>{
        if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        const current=sampleInboxRoute(location.hash);
        if(picker.value!==view||current?.id!==id||inboxState.profileForThread(view,id)!==profileId||!sampleSettings.mayOpenProfile(view,profileId)){
          event.preventDefault();return;
        }
        inboxProfileReturn={view,profileId,id,threadHash:location.hash};
      });
      return link;
    }});
    inboxLastRoute=inboxRoute;
    refreshMessenger(key,ownName);refreshNotices(key);
  };
  if(fullMessages){
    sampleUploadPanel?.dispose();sampleUploadPanel=null;
    stopSampleVideos(target);stopSampleMusic(target);stopSampleMusicVideo(target);
    backgroundHash=null;inboxPageActive=true;
    for(const current of document.querySelectorAll('#community-nav [aria-current]'))current.removeAttribute('aria-current');
    sampleInbox.setPage(target);
    status.textContent=explanation[key];
    renderInbox();
    messengerDock.hidden=true;
    return;
  }
  if(inboxRoute&&backgroundHash!==null){renderInbox();return;}
  sampleUploadPanel?.dispose();sampleUploadPanel=null;
  stopSampleVideos(target);
  stopSampleMusic(target);
  stopSampleMusicVideo(target);
  backgroundHash=hash;
  const inSettings=hash==='#settings';
  const editProfileAnswers=hash==='#profile-builder=edit';
  const inProfileBuilder=hash==='#profile-builder'||editProfileAnswers;
  const inWelcome=hash==='#welcome';
  const reportsRoute=sampleReportsRoute(hash);
  const marketRoute=sampleMarketRoute(hash);
  const datingRoute=sampleDatingRoute(hash);
  const sharedPost=previewSharedPost(hash);
  const groupEditor=sampleGroupEditorRoute(hash);
  const groupWorkspaceRoute=sampleGroupWorkspaceRoute(hash);
  const inRestrictions=hash==='#admin-restrictions';
  const inAdmin=hash==='#admin'||inRestrictions;
  const inApprovals=hash==='#approval-queue';
  const inModeration=hash==='#moderation'||inApprovals;
  const person=hash==='#profile'&&key!=='owner'?{kind:'profile',id:null,from:'feed'}:peopleRoute(hash);
  if(inboxProfileReturn&&(inboxProfileReturn.view!==key||(!inboxRoute&&(person?.kind!=='profile'||person.id!==inboxProfileReturn.profileId))))inboxProfileReturn=null;
  const eventRoute=sampleEventsRoute(hash);
  const pollRoute=samplePollsRoute(hash),inQuizzes=hash==='#quizzes';
  const blogRoute=sampleBlogsRoute(hash);
  const itemOrigin=sampleFeedItemOrigin(hash);
  const itemHash=itemOrigin?.item??hash;
  const feedBack=itemOrigin?.feed??null;
  const mediaRoute=sampleMediaRoute(itemHash);
  if(profilePhotoReturn&&(profilePhotoReturn.view!==key||
    (hash!==profilePhotoReturn.photoHash&&hash!==profilePhotoReturn.profileHash)||
    !sampleSettings.mayOpenProfile(key,profilePhotoReturn.authorId)||!safety.canOpenProfile(key,profilePhotoReturn.authorId)))profilePhotoReturn=null;
  const videoRoute=sampleVideosRoute(itemHash);
  if(profileVideoReturn&&(profileVideoReturn.view!==key||
    (hash!==profileVideoReturn.videoHash&&hash!==profileVideoReturn.profileHash)||
    !sampleSettings.mayOpenProfile(key,profileVideoReturn.authorId)||!safety.canOpenProfile(key,profileVideoReturn.authorId)))profileVideoReturn=null;
  const musicVideo=musicVideoRoute(itemHash);
  const inMusic=hash==='#music'||!!musicVideo;
  const feedTag=sampleFeedTag(hash);
  const hyperlocal=sampleHyperlocalRoute(hash);
  const route=hyperlocal??(hash==='#saved'?{kind:'saved'}:groupWorkspaceRoute?{kind:'group-workspace',id:groupWorkspaceRoute.id}:groupEditor?{kind:'group-editor',id:groupEditor.id}:sharedPost?{kind:'shared-post',id:sharedPost.id}:inWelcome?{kind:'welcome'}:inModeration?{kind:'moderation'}:reportsRoute?{kind:'reports'}:marketRoute?{kind:'market'}:datingRoute?{kind:'dating'}:inMusic?{kind:'music'}:inSettings?{kind:'settings'}:person??eventRoute??pollRoute??blogRoute??mediaRoute??videoRoute??(feedTag?{kind:'feed'}:groupRoute(hash)));
  let result=sampleActions.snapshot(key);
  if(route.kind==='home'||route.kind==='feed')result=currentSampleFeed(key);
  if((route.kind==='home'||(route.kind==='feed'&&route.scope!=='featured'))&&result.state==='ready'){
    const order=post=>{
      const instant=Date.parse(post.samplePostedAt??'');
      return Number.isFinite(instant)?instant:Number.NEGATIVE_INFINITY;
    };
    result={...result,posts:[...result.posts].sort((a,b)=>{
      const earlier=order(a),later=order(b);
      return earlier===later?0:later>earlier?1:-1;
    })};
  }

  const hidden=route.kind==='feed'&&!feedTag&&result.state==='ready'?hiddenFeed.get(key):null;
  if(hidden?.size)result={...result,posts:result.posts.filter(post=>!hidden.has(post.id))};
  const bookmarks=['saved','feed'].includes(route.kind)&&savedPosts.allowed(key)?savedPosts.visible(key):[];
  if(route.kind==='saved')result=savedPosts.allowed(key)?{...currentSampleFeed(key),posts:bookmarks}:{state:'unavailable'};
  const bookmarkedIds=new Set(bookmarks.map(post=>post.id));
  const joinedGroups=sampleMemberships(key);
  if(route.scope==='joined-groups'&&result.state==='ready'){
    for(const group of result.groups){
      if(groupLifecycle.has(group.id)&&['owner','active'].includes(groupLifecycle.status(key,group.id)))joinedGroups.add(group.id);
    }
  }
  const mayShareGroupPost=post=>!!post?.groupId&&(groupLifecycle.has(post.groupId)?['owner','active'].includes(groupLifecycle.status(key,post.groupId)):sampleMemberships(key).has(post.groupId));
  if(sharedPost){
    const current=currentSampleFeed(key);
    if(current.state==='ready'&&['owner','member'].includes(key))result={...current,posts:current.posts.filter(p=>p.id===route.id&&(sharedPost.scope==='group'?mayShareGroupPost(p):sharedPost.scope==='restricted'?(!p.groupId&&!previewPostIsPublic(p)):previewPostIsPublic(p)))};
    else result={state:'unavailable'};
  }
  const boardReturn=hyperlocalOrigin?.view===key&&hyperlocalOrigin.detail===hash&&
    currentHyperlocalRows(key).some(row=>row.href===hash)?hyperlocalOrigin.board:null;
  let eventFocus=null,reportLinkResult=null;
  if(inWelcome)renderSampleWelcome(target,{signedOut:false,intent:welcomeIntent});
  else if(inProfileBuilder)renderSampleProfileBuilder(target,profileBuilder,{view:key,currentView:()=>picker.value,editing:editProfileAnswers,finish:()=>{
    if(!draftText&&!draftPostPicture&&!draftAudienceChanged){const next=sampleSettings.read(key);draftAudience=next?.postAudience??'Only me';draftPostMembers=next?.postSelected??[];}
    profileAnswersSaved=editProfileAnswers;
    location.hash=editProfileAnswers?'#settings':'#profile';
  }});
  else if(inSettings&&key==='member'){const panel=sampleSafetySettings(document,key,safety,()=>{refreshMessenger(key,ownName);refreshNotices(key);});target.replaceChildren(panel);}
  else if(inSettings){renderSampleSettings(target,{view:key,settings:sampleSettings,backToProfile:key==='owner'?profileSettingsReturn:null,answersSaved:profileAnswersSaved,safetyPanel:sampleSafetySettings(document,key,safety,()=>refreshNotices(key)),onApplied:next=>{
    if(!draftText&&!draftPostPicture&&!draftAudienceChanged){draftAudience=next.postAudience;draftPostMembers=[...next.postSelected];}
    target.style.fontSize=next.largeText?'1.125rem':'';
    refreshNotices(key);
  }});profileAnswersSaved=false;}
  else if(inRestrictions)renderSampleAdminControls(target,adminControls,key,()=>picker.value);
  else if(inAdmin){
    const section=Object.assign(document.createElement('section'),{className:'card'});
    const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
    const allowed=sampleApproval.isAdmin(key);
    const heading=make('h2',allowed?'Admin preview':'Admin unavailable');heading.tabIndex=-1;section.append(heading);
    if(allowed){
      section.append(make('p','Fictional moderator dashboard. No connected users or live controls.'));
      const open=sampleReports.reviewQueue(key).filter(row=>row.decision==='open').length;
      const pending=sampleApproval.list(key).filter(row=>row.status==='Pending').length;
      const areas=[
        ['Account restrictions','#admin-restrictions','Review what a fictional account is allowed to do.'],
        ['Reports and moderation','#moderation',open+(open===1?' open sample report':' open sample reports')],
        ['Dating and Chattermarket approvals','#approval-queue',pending+(pending===1?' sample submission waiting':' sample submissions waiting')]
      ];
      const list=make('ul','');
      for(const [label,href,description] of areas){
        const li=make('li','');
        li.append(Object.assign(make('a',label),{href,className:'community-back'}),make('p',description));list.append(li);
      }
      section.append(list);
    }else section.append(make('p','This sample admin page is available only to the sample moderator.'));
    target.replaceChildren(section);
  }
  else if(inApprovals)renderSampleApprovalQueue(target,sampleApproval,key,()=>picker.value);
  else if(inModeration){
    renderSampleReportReview(target,sampleReports,{view:key,currentView:()=>picker.value});
    if(sampleApproval.isAdmin(key)){
      const approvals=Object.assign(document.createElement('a'),{href:'#approval-queue',className:'community-back',textContent:'Site admin approvals'});
      target.firstElementChild?.insertBefore(approvals,target.firstElementChild.children[1]??null);
    }
  }
  else if(datingRoute)renderSampleDating(target,sampleDating,result,datingRoute,{view:key,currentView:()=>picker.value});
  else if(marketRoute)eventFocus=renderSampleMarket(target,sampleMarket,result,marketRoute,{view:key,currentView:()=>picker.value,go:hash=>{location.hash=hash;},returnId:marketRoute.kind==='list'&&fromHash?sampleMarketRoute(fromHash)?.id:null,shareListing:(doc,item)=>samplePublicationShare(doc,'listing',item.id,()=>picker.value===key&&item.own&&item.review==='Approved'&&!item.sold&&(key==='member'||sampleSettings.maySharePublication(key)))});
  else if(reportsRoute)renderSampleReports(target,sampleReports,reportableSnapshot(key),reportsRoute,{
    back:reportReturn?.view===key&&reportReturn.reportHash===hash?reportReturn:null,
    view:key,current:()=>({view:picker.value,result:reportableSnapshot(picker.value)}),go:hash=>{location.hash=hash;}
  });
  else if(person)renderPeople(target,key,person,{queryText:friendQuery,friendsScope,
    setFriendsScope:value=>{if(picker.value===key)friendsScope=value;},
    setQuery:value=>{friendQuery=value;},
    allowProfile:id=>sampleSettings.mayOpenProfile(key,id)&&safety.canOpenProfile(key,id),
    stillFriends:safety.stillFriends,contacts:safety,requestScope:friendRequestScope,contactChanged:message=>{
      if(person.kind==='friend-request')history.replaceState(null,'','#friends');
      refresh({moveFocus:true});actionMessage.textContent=message;
    },
    clock:prefs?.clock??'24',appearance:sampleAppearance,currentView:()=>picker.value,
    audiencePreview:key==='owner'?role=>{
      if(!['member','pending','signedOut'].includes(role)||!sampleSettings.mayOpenProfile(role,'sample-meadow')||!safety.canOpenProfile(role,'sample-meadow'))return null;
      const fields=sampleSettings.myProfileFields(role,'sample-meadow');
      return fields?{fields,friends:sampleSettings.mayReadProfileFriends(role,'sample-meadow')}:null;
    }:null,
    profileTabs:id=>{
      const allowProfile=id=>sampleSettings.mayOpenProfile(key,id)&&safety.canOpenProfile(key,id);
      if(!allowProfile(id))return {posts:[],media:[],friends:null};
      const photos=sampleMedia.list(key,result).filter(row=>row.authorId===id&&!row.groupId&&['Community','Only me'].includes(row.scope))
        .map(row=>({title:row.title,kind:'Photo',audience:row.scope,href:'#photo='+row.id,photo:{src:row.src,alt:row.alt}}));
      const video=sampleVideos.list(key,result).filter(row=>row.authorId===id&&!row.groupId&&['Community','Only me'].includes(row.groupName))
        .map(row=>({title:row.title,kind:'Video',audience:row.groupName,href:'#video='+row.id}));
      return {posts:sampleProfileTimeline(id,result.posts),media:[...photos,...video],
        friends:sampleSettings.mayReadProfileFriends(key,id)?sampleProfileFriends(key,id,{allowProfile,stillFriends:safety.stillFriends,contacts:safety}):null};
    },
    profileMessage:(doc,view,profileId)=>{
      const id=inboxState.threadForProfile(view,profileId);
      if(!id)return null;
      const returnToChat=inboxProfileReturn?.view===view&&inboxProfileReturn.profileId===profileId&&inboxProfileReturn.id===id?inboxProfileReturn.threadHash:null;
      const link=Object.assign(doc.createElement('a'),{
        href:returnToChat??'#inbox='+id,textContent:returnToChat?'Back to this chat':'Open sample conversation',className:'community-back'
      });
      link.addEventListener('click',event=>{
        if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        if(inboxState.threadForProfile(picker.value,profileId)!==id){
          event.preventDefault();
          refresh({moveFocus:true});
          return;
        }
        rememberInboxScroll();
        enterSampleInbox(link);
      });
      return link;
    },
    profileActions:(doc,view,id)=>sampleSafetyProfile(doc,view,id,safety,(message,wasBlocked)=>{
      refreshNotices(key);
      if(wasBlocked){
        history.replaceState(null,'',person.from==='friends'?'#friends':'#feed');
        refresh({moveFocus:true});
      }
      actionMessage.textContent=message;
    }),ownName,profileFields:sampleSettings.myProfileFields});

  else if(hyperlocal){
    if(!inboxRoute&&hash!==hyperlocal.href)history.replaceState(history.state,'',hyperlocal.href);
    renderSampleHyperlocal(target,hyperlocal.area,{
      allowed:canOpenSampleHyperlocal(key,result),rows:()=>currentHyperlocalRows(key),onArea:href=>{
        if(picker.value!==key||!sampleHyperlocalRoute(location.hash)||!canOpenSampleHyperlocal(key,currentSampleFeed(key)))return false;
        hyperlocalOrigin=null;
        history.replaceState(history.state,'',href);
        backgroundHash=href;
        return true;
      }
    });
  }
  else if(eventRoute)eventFocus=renderSampleEvents(target,sampleEvents,result,route,{view:key,hyperlocalBack:boardReturn,clock:prefs?.clock??'24',onSelect:id=>{returnEvent=id;},restoreId:returnEvent,eventFilters,current:()=>({view:picker.value,result:sampleActions.snapshot(picker.value)})});
  else if(musicVideo)renderSampleMusicVideos(target,sampleMusicVideos,result,musicVideo,{view:key,feedBack,currentView:()=>picker.value,go:hash=>{location.hash=hash;}});
  else if(inMusic)renderSampleMusic(target,sampleMusic,result,{view:key,currentView:()=>picker.value,browse:mediaBrowse.audio});
  else if(videoRoute)eventFocus=renderSampleVideos(target,sampleVideos,result,route,{
    view:key,authorFor:id=>id==='sample-meadow'?ownName:sampleProfile('owner',id)?.name??'Sample author',
    feedBack,profileBack:profileVideoReturn?.videoHash===hash?profileVideoReturn:null,lastVideo,browse:mediaBrowse.videos,remember:id=>{lastVideo=id;},go:hash=>{location.hash=hash;},currentView:()=>picker.value
  });
  else if(mediaRoute)eventFocus=renderSampleMedia(target,sampleMedia,result,route,{
    view:key,go:hash=>{location.hash=hash;},authorFor:id=>id==='sample-meadow'?ownName:sampleProfile('owner',id)?.name??'Sample author',
    feedBack,profileBack:profilePhotoReturn?.photoHash===hash?profilePhotoReturn:null,lastPhoto,browse:mediaBrowse[route.mine?'mine':'photos'],remember:id=>{lastPhoto=id;},currentView:()=>picker.value
  });
  else if(blogRoute)eventFocus=renderSampleBlogs(target,sampleBlogs,result,route,{
    view:key,currentView:()=>picker.value,clock:prefs?.clock??'24',go:hash=>{location.hash=hash;},browse:blogRoute.vlogs?vlogFilters:blogFilters,
    returnId:blogRoute.kind==='blogs'&&fromHash&&Boolean(sampleBlogsRoute(fromHash)?.vlogs)===Boolean(blogRoute.vlogs)?sampleBlogsRoute(fromHash)?.id:null,
    clipFor:(article,wantSource=false)=>{
      if(picker.value!==key)return null;
      const pairs={'sample-blog-garden':'sample-video-garden','sample-blog-lanterns':'sample-video-night'};
      const id=Object.hasOwn(pairs,article.id)?pairs[article.id]:null;
      if(!id)return null;
      const current=wantSource?sampleActions.snapshot(key):result;
      const readable=wantSource?sampleBlogs.get(key,current,article.id):article;
      if(!readable)return null;
      const clip=sampleVideos.list(key,current).find(row=>row.id===id&&!row.local&&row.authorId===readable.authorId&&row.groupId===readable.groupId);
      return clip?(wantSource?sampleVideos.resolve(key,current,id):clip):null;
    },
    shareBlog:(doc,article)=>samplePublicationShare(doc,'blog',article.id,()=>picker.value===key&&sampleSettings.maySharePublication(key)&&article.authorId==='sample-meadow'&&article.audience==='Public'&&!article.groupId),
    authorFor:id=>{
      const profile=sampleProfile('owner',id);
      return {name:id==='sample-meadow'?ownName:profile?.name??'Sample author',portrait:profile?sampleAvatar(document,profile):null};
    }
  });
  else if(pollRoute){
    eventFocus=renderSamplePolls(target,samplePolls,result,route,{view:key,onSelect:rememberPoll,returnId:returnPoll,filters:pollFilters});
    if(route.kind==='polls'&&result.state==='ready'){
      const section=target.firstElementChild;
      const title=Object.assign(document.createElement('h3'),{textContent:'Create and answer polls'});
      section.append(title);mountSampleQuestionnaires(section,communityQuestions,{view:key,scope:'site',kind:'poll',currentView:()=>picker.value});
    }
  }else if(inQuizzes){
    const section=Object.assign(document.createElement('section'),{className:'card'});
    const title=Object.assign(document.createElement('h2'),{textContent:'Quizzes',tabIndex:-1});
    section.append(title);target.replaceChildren(section);
    if(result.state==='ready')mountSampleQuestionnaires(section,communityQuestions,{view:key,scope:'site',kind:'quiz',currentView:()=>picker.value});
    else section.append(Object.assign(document.createElement('p'),{textContent:'Quizzes are unavailable in this sample view.'}));
  }
  else if(groupWorkspaceRoute)renderSampleGroupWorkspace(target,groupWorkspace,groupLifecycle,key,groupWorkspaceRoute,()=>picker.value);
  else if(groupEditor)renderSampleGroupEditor(target,groupLifecycle,key,route.id,{currentView:()=>picker.value,go:dest=>{location.hash=dest;}});
  else if(route.kind==='group'&&groupLifecycle.has(route.id))renderSampleGroupLifecycle(target,groupLifecycle,key,route.id,{currentView:()=>picker.value,from:route.from,workspaceLinks:(doc,host,view,id,overview)=>appendSampleGroupWorkspaceLinks(doc,host,groupWorkspace,view,id,overview)});
  else renderCommunity(target,result,{route,navigation:true,feedViews:true,explainFeedPosts:true,
    friendPosts:route.kind==='feed'?posts=>safety.stillFriends(key,'sample-meadow')?sampleProfileTimeline('sample-meadow',posts):[]:null,
    featured:route.kind==='feed'?{sort:featuredSort,isPublic:previewPostIsPublic,
      setSort:value=>{if(picker.value===key)featuredSort=value;},sampleShares:id=>featuredSampleShares[id]??0}:null,
    feedBrowse:route.kind==='feed'&&!feedTag&&route.scope!=='featured'?{
      query:feedQueries[route.scope==='joined-groups'?'joined':route.scope==='friends'?'friends':'all'],
      setQuery:value=>{if(picker.value===key)feedQueries[route.scope==='joined-groups'?'joined':route.scope==='friends'?'friends':'all']=value;},
      showComments:()=>feedComments[route.scope==='joined-groups'?'joined':route.scope==='friends'?'friends':'all'],
      setShowComments:value=>{if(picker.value===key)feedComments[route.scope==='joined-groups'?'joined':route.scope==='friends'?'friends':'all']=value;},
      isExpanded:id=>expandedFeedPosts.has(id),
      setExpanded:(id,on)=>{if(picker.value===key){if(on)expandedFeedPosts.add(id);else expandedFeedPosts.delete(id);}}
    }:null,
    homeStarter:route.kind==='home'&&result.state==='ready'&&shouldShowHomeStarter(key)?{onDone:()=>finishHomeStarter(key)}:null,
    homeInbox:route.kind==='home'&&inboxState.canArchive(key)?{
      unread:homeInboxUnread(key),
      launch:(tile,event)=>{
        if(picker.value!==key){event.preventDefault();return;}
        rememberInboxScroll();enterSampleInbox(tile);
      }
    }:null,
    homeHyperlocal:route.kind==='home'&&canOpenSampleHyperlocal(key,result),
    homeEvents:route.kind==='home'&&result.state==='ready'?sampleEvents.list(result,key).filter(event=>
      !event.cancelled&&event.audience!=='only-me'&&(!event.groupId||joinedGroups.has(event.groupId))&&
      Date.parse(event.start)>Date.now()).slice(0,2).map(event=>{
      return {id:event.id,title:event.title,start:event.start,when:sampleEventTimeFormatter(prefs?.clock??'24')(event.start),groupName:event.groupName,going:sampleEvents.going(key,result,event.id)};
    }):null,
    postPicture:samplePostPictureNode,
    postHide:hidden?post=>{
      const hide=button('Hide this post',{className:'community-back'});hide.dataset.feedHidePost=post.id;
      hide.onclick=()=>{
        if(picker.value!==key||location.hash!==hash||!target.contains(hide)||!currentSampleFeed(key).posts?.some(row=>row.id===post.id))return;
        hidden.add(post.id);refresh();
        actionMessage.textContent='Post hidden in your sample Feed.';
        target.querySelector('[data-undo-feed-hide]')?.focus();
      };
      return hide;
    }:null,
    postBookmark:savedPosts.allowed(key)&&['feed','saved'].includes(route.kind)?post=>sampleBookmark(post,key,route.kind==='saved',bookmarkedIds.has(post.id)):null,
    commentActions:sampleAuthorControls,
    postManage:(post,extras)=>samplePostManage(post,key,extras),mergePersonalPostActions:route.kind==='feed',
    postShare:(doc,post)=>{
      const active=()=>picker.value===key&&['owner','member'].includes(key)&&currentSampleFeed(key).posts?.some(row=>row.id===post.id);
      if(post.groupId){
        const href=groupWorkspace.share(key,post.groupId,post.id);
        if(href)return sampleScopedPostShare(doc,href,()=>active()&&groupWorkspace.share(key,post.groupId,post.id)===href);
        return sampleRestrictedPostShare(doc,'group',post.id,()=>active()&&mayShareGroupPost(post));
      }
      if(!post.own)return null;
      if(!previewPostIsPublic(post))return sampleRestrictedPostShare(doc,'restricted',post.id,()=>active()&&post.own);
      return samplePublicationShare(doc,'post',post.id,()=>active()&&post.own&&previewPostIsPublic(post)&&sampleSettings.maySharePublication(key));
    },
    postReport:(doc,post,from)=>{
      reportLinkResult??=reportableSnapshot(key);
      if(!sampleReports.postFor(key,reportLinkResult,post.id))return null;
      const link=sampleReportLink(doc,post,from);
      link.dataset.sampleReportPost=post.id;
      link.onclick=event=>{
        if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
        if(picker.value!==key||!target.contains(link)){event.preventDefault();return;}
        const origin=location.hash||'#feed';
        if(origin!==(hash||'#feed')){event.preventDefault();return;}
        reportReturn={view:key,origin,reportHash:link.hash,id:post.id,label:route.kind==='group'?'Back to Group':route.kind==='home'?'Back to Home':route.scope==='joined-groups'?'Back to My group posts':route.scope==='friends'?'Back to Friends’ posts':route.scope==='featured'?'Back to Featured':route.kind==='saved'?'Back to Saved posts':'Back to Feed'};
      };
      return link;
    },
    groupExtras:(panel,group)=>{
      appendSampleGroupMute(panel,{view:key,group,alerts:groupAlerts,currentView:()=>picker.value,onUpdate:()=>refreshNotices(key)});
      const clips=sampleVideos.list(key,result).filter(item=>!item.local&&item.groupId===group.id);
      if(clips.length){
        const heading=Object.assign(document.createElement('h3'),{textContent:'Group videos'}),list=document.createElement('ul');
        for(const clip of clips){
          const row=document.createElement('li');
          row.append(Object.assign(document.createElement('a'),{textContent:clip.title,href:'#video='+clip.id+'&from=group'}),Object.assign(document.createElement('p'),{textContent:'From Groups · '+group.name}));
          list.append(row);
        }
        panel.append(heading,list);
      }
      appendSampleGroupEvents(panel,sampleEvents,result,group);
      appendSamplePollLinks(panel,samplePolls,result,{group,onSelect:rememberPoll});
    },
    feedTag,feedExtras:panel=>{
      if(!feedTag&&route.kind==='feed'&&!route.scope){
        const sampleStories=[
          {id:'sample-meadow',title:'Morning in the garden',body:'The first seedlings are up. A little rain did them good.'},
          {id:'sample-robin-art',title:'A page from my sketchbook',body:'Today’s challenge: paint the sky using just two colours.'},
          {id:'sample-robin-walk',title:'Private practice story',body:'This fictional practice story is only visible to the owner.',own:true}
        ];
        const allow=story=>picker.value===key&&(!story.own||key==='owner')&&canReadPublished(key,story.id);
        const available=sampleStories.filter(allow);
        if(available.length){
          const doc=panel.ownerDocument, make=(tag,text)=>Object.assign(doc.createElement(tag),text?{textContent:text}:{});
          const tray=make('section'), label=make('h3','Stories'), line=make('div');
          tray.className='sample-stories'; label.id='sample-stories-label'; tray.setAttribute('aria-labelledby',label.id);
          line.className='sample-stories-row';
          for(const story of available){
            const person=sampleProfile(key,story.id);
            if(!person)continue;
            const name=story.id==='sample-meadow'?ownName:person.name;
            const btn=Object.assign(make('button'),{type:'button'});
            btn.setAttribute('aria-label',name+': '+story.title);
            const avatar=sampleAppearance.read(key,person.id)?.avatar;
            btn.append(sampleAvatar(doc,person,false,avatar),make('span',name));
            btn.onclick=()=>{
              if(!tray.isConnected||!allow(story))return;
              const dialog=make('dialog'), heading=make('h3',story.title), close=Object.assign(make('button','Close story'),{type:'button'});
              heading.id='sample-story-title'; dialog.className='sample-story-viewer';
              dialog.setAttribute('aria-labelledby',heading.id);
              dialog.append(make('p','Sample story · '+name),heading,make('p',story.body),close);
              close.onclick=()=>dialog.close();
              dialog.addEventListener('close',()=>{dialog.remove();if(btn.isConnected&&allow(story))btn.focus();},{once:true});
              tray.append(dialog);dialog.showModal();close.focus();
            };
            line.append(btn);
          }
          if(line.childElementCount){tray.append(label,line);panel.querySelector('h2')?.after(tray);}
        }
      }
      if(savedPosts.allowed(key))panel.append(Object.assign(document.createElement('a'),{href:'#saved',textContent:'Saved posts',className:'community-back'}));
      const music=sampleMusicVideos.list(key,result).filter(item=>item.id===demoMusicVideo.id).map(item=>({title:item.title,href:'#music-video='+item.id,label:'From Music · Music video'}));
      const media=[
        ...sampleMedia.list(key,result).filter(item=>item.scope==='Community').map(item=>({title:item.title,href:'#photo='+item.id,label:'From Media · Photo'})),
        ...sampleVideos.list(key,result).filter(item=>!item.local&&item.groupName==='Community').map(item=>({title:item.title,href:'#video='+item.id,label:'From Media · Video'}))
      ];
      const groups=sampleVideos.list(key,result).filter(item=>!item.local&&item.groupId).map(item=>({title:item.title,href:'#video='+item.id,label:'From Groups · '+item.groupName}));
      appendSampleFeedTags(panel,{selected:feedTag??'all',music,media,groups});
      if(!feedTag)appendSamplePollLinks(panel,samplePolls,result,{onSelect:rememberPoll});
    },memberships:joinedGroups,postByline:(doc,post)=>samplePostByline(doc,post,{name:ownName,clock:prefs?.clock??'24',avatar:sampleAppearance.read(key,'sample-meadow')?.avatar}),reactionTotals:prefs?.reactionTotals??true,commentAuthor:ownName,postActions:key==='owner'?post=>post.id.startsWith('sample-group-')?null:samplePostActions(post):null});
  if(hidden?.size){
    const actions=Object.assign(document.createElement('div'),{className:'row'});
    const undo=button('Undo last hide');undo.dataset.undoFeedHide='';
    const hint=Object.assign(document.createElement('p'),{textContent:'Hidden posts stay hidden for this viewer in Feed views until you refresh.'});
    undo.onclick=()=>{
      if(picker.value!==key||location.hash!==hash||!target.contains(undo))return;
      const id=[...hidden].at(-1);if(!id||!hidden.delete(id))return;
      refresh();
      const restored=[...target.querySelectorAll('[data-feed-hide-post]')].find(node=>node.dataset.feedHidePost===id);
      actionMessage.textContent=restored?'Post restored to your Feed.':'Hide undone. Your current Feed filters still apply.';
      (restored?.closest('.feed-manage-post')?.querySelector('summary')??restored??target.querySelector('h2[tabindex]'))?.focus();
    };
    actions.append(hint,undo);
    if(hidden.size>1){
      const restore=button('Restore all hidden posts');
      restore.onclick=()=>{
        if(picker.value!==key||location.hash!==hash||!target.contains(restore)||!hidden.size)return;
        const ids=new Set(hidden);
        hidden.clear();
        refresh();
        const first=[...target.querySelectorAll('[data-feed-hide-post]')].find(node=>ids.has(node.dataset.feedHidePost));
        actionMessage.textContent='Hidden posts restored. Your current Feed filters still apply.';
        (first?.closest('.feed-manage-post')?.querySelector('summary')??first??target.querySelector('h2[tabindex]'))?.focus();
      };
      actions.append(restore);
    }
    target.querySelector('nav[aria-label="Feed views"]')?.after(actions);
  }
  if(route.kind==='home'&&result.state==='ready')mountHomeSectionFinder(target,key);
  if(route.kind==='videos'&&key==='owner'&&result.state==='ready'&&adminControls.allowed(key,'media')&&adminControls.allowed(key,'posting')){
    const eligibleGroups=()=>currentSampleFeed(key).groups?.filter(group=>sampleMemberships(key).has(group.id))??[];
    sampleUploadPanel=mountSampleVideoUpload(target,eligibleGroups(),{mayUse:scope=>
      picker.value===key&&location.hash==='#videos'&&adminControls.allowed(key,'media')&&adminControls.allowed(key,'posting')&&
      (scope.audience==='private'||eligibleGroups().some(group=>group.id===scope.groupId))
    });
  }
  if(route.kind==='directory'&&result.state==='ready'){
    mountSampleGroupDiscovery(target,groupLifecycle,key);
    mountSampleGroupDirectoryFilters(target,{query:groupQuery,scope:groupScope,save:(query,scope)=>{
      if(picker.value===key){groupQuery=query;groupScope=scope;}
    }});
  }
  const restrictions=adminControls.notices(key);
  if(restrictions.length){
    const note=Object.assign(document.createElement('p'),{className:'card',textContent:'Account restrictions: '+restrictions.join(' · ')+'. Viewing and safety tools are still available.'});
    note.setAttribute('aria-label','Account restrictions summary');
    (target.querySelector('h2')??target.firstElementChild)?.after(note);
  }
  if(sampleApproval.isAdmin(key)&&(inRestrictions||inModeration||inApprovals)){
    const adminBack=Object.assign(document.createElement('a'),{href:'#admin',className:'community-back',textContent:'Back to Admin overview'});
    target.firstElementChild?.append(adminBack);
  }
  if(sharedPost&&boardReturn){
    const back=Object.assign(document.createElement('a'),{href:boardReturn,className:'community-back',textContent:'Back to Hyperlocal'});
    target.firstElementChild?.append(back);
  }
  if(activityAlertReturn?.view===key&&activityAlertReturn.destination===hash){
    const back=Object.assign(document.createElement('a'),{href:activityAlertReturn.origin,className:'community-back',textContent:'Back to Notifications'});
    (target.querySelector('h2')??target.firstElementChild)?.after(back);
  }
  const section=inSettings||inProfileBuilder||inWelcome||hyperlocal?null:inAdmin&&key==='moderator'?'#admin':inModeration&&key==='moderator'?'#moderation':reportsRoute?'#reports':marketRoute?'#market':datingRoute?'#dating':inMusic?'#music':(eventRoute||route.from==='events')?'#events':inQuizzes?'#quizzes':(pollRoute||route.from==='polls')?'#polls':blogRoute?'#blogs':(mediaRoute||videoRoute)?'#media':person?(person.kind==='friends'||person.kind==='friend-request'||person.from==='friends'?'#friends':person.id==='sample-meadow'&&key==='owner'?'#profile':null):route.kind==='home'||route.from==='home'?'#home':route.kind==='directory'||route.kind==='group-editor'||route.kind==='group-workspace'||route.from==='groups'?'#groups':'#feed';
  for(const link of document.querySelectorAll('#community-nav a')){
    if(link.hash==='#welcome')link.hidden=true;
    if(['#moderation','#admin'].includes(link.hash))link.hidden=key!=='moderator';
    if(link.hash==='#profile')link.hidden=key!=='owner';
    if(link.hash===section)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  status.textContent=explanation[key];
  refreshNotices(key);
  if(inboxRoute){renderInbox();return;}
  if(!moveFocus)return;
  const addDestination=feedAddDestination;feedAddDestination=null;
  if(addDestination?.view===key&&addDestination.href===hash&&result.state==='ready'){
    if(hash==='#videos'&&adminControls.allowed(key,'media'))eventFocus=target.querySelector('#local-video-title')??eventFocus;
    else if((hash==='#polls'||hash==='#quizzes')&&communityQuestions.canCreate(key,'site',hash==='#polls'?'poll':'quiz')){
      const editor=target.querySelector('.sample-questionnaires details');
      if(editor){editor.open=true;eventFocus=editor.querySelector('input,textarea,select')??eventFocus;}
    }
    if(eventFocus){eventFocus.focus();return;}
  }
  const original=(route.kind==='feed'||route.kind==='directory'||route.kind==='home')&&returnOrigin
    ? [...target.querySelectorAll('[data-group-origin]')].find(a=>a.dataset.groupOrigin===returnOrigin&&!a.closest('[hidden]'))
    : null;
  const friend=person?.kind==='friends'&&returnPerson
    ? [...target.querySelectorAll('[data-person-origin]')].find(a=>a.dataset.personOrigin===returnPerson)
    : null;
  const fromFeedMedia=typeof fromHash==='string'?sampleFeedItemOrigin(fromHash):null;
  const normalizedFeed=hash===''?'#feed':hash;
  const exactFeedOpener=route.kind==='feed'&&fromFeedMedia?.feed===normalizedFeed
    ? [...target.querySelectorAll('[data-feed-item-href]')].find(a=>a.dataset.feedItemHref===fromHash)
    : null;
  const profilePhotoOpener=profilePhotoReturn&&hash===profilePhotoReturn.profileHash&&fromHash===profilePhotoReturn.photoHash
    ? [...target.querySelectorAll('[data-profile-photo]')].find(link=>link.hash===fromHash)
    : null;
  const profileVideoOpener=profileVideoReturn&&hash===profileVideoReturn.profileHash&&fromHash===profileVideoReturn.videoHash
    ? [...target.querySelectorAll('[data-profile-video]')].find(link=>link.hash===fromHash)
    : null;
  const collectionOpener=person?.tab==='media'&&!person.collection&&typeof fromHash==='string'
    ? [...target.querySelectorAll('[data-profile-collection]')].find(link=>link.hash===fromHash)
    : null;
  const profileSettingsOpener=hash===profileSettingsReturn&&fromHash==='#settings'?target.querySelector('[data-profile-settings]'):null;
  const fromHomeEvent=fromHash&&route.kind==='home'?sampleEventsRoute(fromHash):null;
  const homeEventReturn=fromHomeEvent?.from==='home'?[...target.querySelectorAll('[data-home-event]')].find(link=>link.dataset.homeEvent===fromHomeEvent.id):null;
  const reportOpener=reportReturn?.view===key&&reportReturn.origin===hash&&reportReturn.reportHash===fromHash
    ? [...target.querySelectorAll('[data-sample-report-post]')].find(link=>link.dataset.sampleReportPost===reportReturn.id&&!link.closest('[hidden]'))
    : null;
  const reportMenu=reportOpener?.closest('.feed-manage-post');
  if(reportMenu)reportMenu.open=true;
  const hyperlocalOpener=hyperlocal&&hyperlocalOrigin?.view===key&&hyperlocalOrigin.board===hyperlocal.href&&hyperlocalOrigin.detail===fromHash
    ? [...target.querySelectorAll('[data-hyperlocal-item]')].find(link=>link.hash===fromHash):null;
  (hyperlocalOpener||reportOpener||exactFeedOpener||profilePhotoOpener||profileVideoOpener||profileSettingsOpener||collectionOpener||original||friend||eventFocus||homeEventReturn||(inSettings&&fromHash==='#profile-builder=edit'?document.getElementById('setting-profile-answers'):null)||target.querySelector('h2[tabindex]')||document.getElementById('community-main')).focus();
}
document.querySelector('.skip').addEventListener('click',event=>{
  event.preventDefault();
  document.getElementById('community-main').focus();
});
target.addEventListener('click',event=>{
  const boardItem=event.target.closest('[data-hyperlocal-item]');
  if(boardItem&&event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
    const board=sampleHyperlocalRoute(location.hash);
    if(!board||!currentHyperlocalRows(picker.value).some(row=>row.href===boardItem.hash&&(!board.area||row.area===board.area))){
      event.preventDefault();refresh({moveFocus:true});return;
    }
    hyperlocalOrigin={view:picker.value,board:board.href,detail:boardItem.hash};
  }
  if(event.target.closest('[data-profile-settings]')&&picker.value==='owner'&&event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
    const origin=peopleRoute(location.hash);
    if(origin?.kind==='profile'&&origin.id==='sample-meadow')profileSettingsReturn=location.hash;
  }
  const profileVideo=event.target.closest('[data-profile-video]');
  if(profileVideo&&event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
    const source=peopleRoute(location.hash);
    if(source?.kind==='profile'&&source.tab==='media'&&source.id&&sampleVideosRoute(profileVideo.hash)?.kind==='video'){
      profileVideoReturn={view:picker.value,profileHash:location.hash,videoHash:profileVideo.hash,authorId:source.id};
    }
  }
  const photo=event.target.closest('[data-profile-photo]');
  if(photo&&event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
    const source=peopleRoute(location.hash);
    if(source?.kind==='profile'&&source.tab==='media'&&source.id&&sampleMediaRoute(photo.hash)?.kind==='photo'){
      profilePhotoReturn={view:picker.value,profileHash:location.hash,photoHash:photo.hash,authorId:source.id};
    }
  }
  const link=event.target.closest('[data-group-origin]');
  if(link) returnOrigin=link.dataset.groupOrigin;
  const person=event.target.closest('[data-person-origin]');
  if(person)returnPerson=person.dataset.personOrigin;
});
tools.querySelector('a[href="#profile"]').addEventListener('click',()=>{
  const open=tools.querySelector('details[open]');
  if(open)open.open=false;
  if(location.hash==='#profile')refresh({moveFocus:true});
});
settingsShortcut.addEventListener('click',()=>{
  profileSettingsReturn=null;
  const open=tools.querySelector('details[open]');
  if(open)open.open=false;
  if(location.hash==='#settings')refresh({moveFocus:true});
});
picker.addEventListener('change',()=>{
  hyperlocalOrigin=null;
  actionMessage.textContent='';feedUndo.replaceChildren();
  headerSearch.sync(picker.value);
  sampleReports.setDraftView(picker.value);
  const leavingWelcome=tools.hidden&&picker.value!=='signedOut'&&picker.value!=='moderator';
  reportReturn=null;returnPerson=undefined;inboxProfileReturn=null;inboxAlertReturn=null;activityAlertReturn=null;profileSettingsReturn=null;
  if(picker.value!=='owner'){profileBuilder.clear('owner');profileAnswersSaved=false;}
  friendQuery='';friendsScope='all';groupQuery='';groupScope='all';
  feedQueries.all='';feedQueries.joined='';feedQueries.friends='';feedComments.all=true;feedComments.joined=true;feedComments.friends=true;featuredSort='likes';expandedFeedPosts.clear();
  returnEvent=null;eventFilters.query='';eventFilters.scope='all';eventFilters.from=eventFilters.through='';returnPoll=null;pollFilters.query='';pollFilters.scope='all';blogFilters.query='';blogFilters.scope='all';vlogFilters.query='';lastPhoto=null;lastVideo=null;profilePhotoReturn=null;profileVideoReturn=null;
  for(const profile of Object.values(mediaBrowse))profile.query='';
  if(picker.value==='moderator'&&location.hash!=='#moderation'){
    location.hash='#moderation';
  }else{
    if(picker.value!=='moderator')try{sessionStorage.setItem(viewerKey,picker.value);}catch{}
    if(leavingWelcome){
      const destination=welcomeIntent.hash;
      if(sampleInboxRoute(destination)){inboxResumeHash='#feed';inboxLaunchFocus=messagesTrigger;}
      if(location.hash!==destination){location.hash=destination;return;}
    }
    refresh({moveFocus:leavingWelcome});
  }
});
window.addEventListener('hashchange',event=>{
  actionMessage.textContent='';feedUndo.replaceChildren();
  const open=tools.querySelector('details[open]');
  if(open)open.open=false;
  if(location.hash==='#welcome'&&picker.value==='signedOut'&&new URL(event.oldURL).hash!=='#signup-preview')welcomeIntent=sampleWelcomeIntent('#feed');
  const fromHash=new URL(event.oldURL).hash;
  const hyperlocalReturn=hyperlocalOrigin?.view===picker.value&&hyperlocalOrigin.detail===fromHash&&hyperlocalOrigin.board===location.hash;
  const hyperlocalOpening=hyperlocalOrigin?.view===picker.value&&hyperlocalOrigin.board===fromHash&&hyperlocalOrigin.detail===location.hash;
  if(!hyperlocalReturn&&!hyperlocalOpening)hyperlocalOrigin=null;
  const alertReturn=activityAlertReturn;
  const alertDestination=alertReturn?.view===picker.value&&alertReturn.destination===location.hash;
  const goingBack=alertReturn?.view===picker.value&&alertReturn.destination===fromHash&&alertReturn.origin===(location.hash||'#feed');
  if(!alertDestination)activityAlertReturn=null;
  const returningFromReport=reportReturn?.reportHash===fromHash&&reportReturn.origin===location.hash;
  if(reportReturn&&location.hash!==reportReturn.reportHash&&!returningFromReport)reportReturn=null;
  const leavingProfileSettings=profileSettingsReturn&&location.hash===profileSettingsReturn&&fromHash==='#settings';
  if(profileSettingsReturn&&!['#settings','#profile-builder=edit','#community-main'].includes(location.hash)&&!leavingProfileSettings)profileSettingsReturn=null;
  if(location.hash!=='#community-main')refresh({moveFocus:true,fromHash});
  if(hyperlocalReturn)hyperlocalOrigin=null;
  headerSearch.navigated(fromHash);
  if(leavingProfileSettings)profileSettingsReturn=null;
  if(returningFromReport)reportReturn=null;
  if(goingBack){
    bellTrigger.closest('details').open=true;
    focusAlertReturn(alertReturn.destination,alertReturn.id);
  }
});
const headerSearch=mountHeaderSearch();
refresh({moveFocus:groupRoute(location.hash).kind!=='feed'});
