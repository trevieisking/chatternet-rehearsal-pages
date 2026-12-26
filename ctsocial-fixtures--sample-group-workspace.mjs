import {makeSampleEvents,renderSampleEvents} from './ctsocial-fixtures--sample-events.mjs?v=event-availability-list-20261216';
import {makeSampleQuestionnaires,mountSampleQuestionnaires} from './ctsocial-fixtures--sample-questionnaires.mjs?v=quiz-practice-retry-20261216';
import {readBlogImage} from './ctsocial-fixtures--sample-blogs.mjs';
import {validSamplePostPicture,samplePostPictureField,samplePostPictureNode} from './ctsocial-fixtures--sample-post-picture.mjs?v=group-page-inline-picture-20261216';
import {sampleMediaArt} from './ctsocial-fixtures--sample-media-art.mjs';

const groupWorkspaceLabels={feed:'Group Feed',members:'Members',events:'Events',polls:'Polls',quizzes:'Quizzes',media:'Media',messages:'Messages',settings:'Group page settings'};
const groupCoreTabs=['feed','members','events','polls','quizzes','media','messages'];
const groupOptionalTabs=groupCoreTabs.slice(2);
const groupMenuStarters=new Map([
  ['community',{label:'Community',order:groupCoreTabs}],
  ['activities',{label:'Activities first',order:['feed','events','polls','quizzes','members','media','messages']}],
  ['media',{label:'Media first',order:['feed','media','members','messages','events','polls','quizzes']}]
]);
const groupPageStarters=new Map([
  ['blank',{label:'Blank page',title:'',body:''}],
  ['welcome',{label:'Welcome',title:'Welcome',body:'Welcome! Add a short introduction to your group here. Tell new members where to start and what to expect.'}],
  ['rules',{label:'House rules',title:'House rules',body:'Write your group rules here. Explain what’s welcome and how members can get help.'}],
  ['faq',{label:'FAQ',title:'FAQ',body:'Add the questions new members ask most often, followed by your answers.'}]
]);
const groupLayouts={classic:'Classic',compact:'Compact',feature:'Feature header',cards:'Card tabs',minimal:'Minimal'};
const groupMenuOptions={topLeft:'Top · left',topCenter:'Top · centre',topRight:'Top · right',sideLeft:'Left-hand side',sideRight:'Right-hand side'};
const groupTemplateMenus={
  classic:['topLeft','topCenter','topRight','sideLeft','sideRight'],
  compact:['topLeft','topCenter','topRight'],
  feature:['topCenter'],
  cards:['topCenter','sideLeft','sideRight'],
  minimal:['topLeft','topRight']
};
const groupDefaultTheme={accent:'#6434a0',link:'#452478',text:'#242036',background:'#fffdf9'};
const groupThemeLabels={accent:'Accent colour',link:'Link text colour',text:'Group text colour',background:'Background colour'};
function groupContrast(a,b){
  const lum=value=>{
    const rgb=value.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  };
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function groupSafeTheme(theme){
  if(!theme||Object.keys(groupDefaultTheme).some(key=>typeof theme[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(theme[key])))return null;
  const clean=Object.fromEntries(Object.keys(groupDefaultTheme).map(key=>[key,theme[key].toLowerCase()]));
  if(groupContrast(clean.text,clean.background)<4.5||groupContrast(clean.link,clean.background)<4.5||groupContrast(clean.accent,clean.background)<3)return null;
  return clean;
}
function applyGroupDesign(element,design,{appearance=true}={}){
  element.dataset.layout=design.layout;
  element.dataset.menu=design.placement.startsWith('side')?'side':'top';
  element.dataset.placement=design.placement;
  element.dataset.tabColor=design.tabColor;element.dataset.menuColor=design.menuColor;
  if(!appearance)return;
  element.classList.add('group-custom-theme');
  for(const [key,value] of Object.entries(design.theme))element.style.setProperty('--group-custom-'+key,value);
}
const groupColors={purple:'Purple',blue:'Blue',green:'Green',teal:'Teal',rose:'Rose',amber:'Amber',slate:'Slate'};
const groupActorNames={owner:'Group owner sample view',member:'Active group member',pending:'Pending group applicant',blocked:'Group-blocked sample viewer'};
const activeGroupPlayers=new WeakMap();
export function stopSampleGroupMedia(target){activeGroupPlayers.get(target)?.();activeGroupPlayers.delete(target);}
async function groupMediaChoice(file,kind){
  if(!(file instanceof Blob)||file.size<12||file.size>(kind==='audio'?10:40)*1024*1024)return null;
  try{
    const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
    const str=(from,to)=>String.fromCharCode(...bytes.slice(from,to));
    const detected=kind==='audio'?(str(0,4)==='RIFF'&&str(8,12)==='WAVE'?'audio/wav':
      str(0,3)==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224&&(bytes[1]&6)===2)?'audio/mpeg':''):
      kind==='video'?(str(4,8)==='ftyp'?'video/mp4':[26,69,223,163].every((b,i)=>bytes[i]===b)?'video/webm':''):'';
    if(!detected||file.type&&![detected,detected==='audio/wav'?'audio/x-wav':''].includes(file.type))return null;
    return {kind,file:new Blob([file],{type:detected})};
  }catch{return null;}
}
function workspaceText(value,max){
  return typeof value==='string'&&value.trim().length<=max?value.trim():'';
}
export function sampleGroupWorkspaceRoute(hash){
  const match=/^#group-section=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})&(feed|members|events|polls|quizzes|media|messages|settings|custom-[1-9][0-9]*)(?:&(sample-group-(?:post-[1-9][0-9]*|welcome-[0-9a-f-]{36}-[0-9]+)|sample-group-event-[1-9][0-9]*))?$/i.exec(hash);
  if(!match)return null;
  const route={id:match[1].toLowerCase(),tab:match[2].toLowerCase()};
  if(match[3]){
    const item=match[3].toLowerCase();
    if(route.tab==='feed'&&item.startsWith('sample-group-'))route.post=item;
    else if(route.tab==='events'&&item.startsWith('sample-group-event-'))route.event=item;
    else return null;
  }
  return route;
}
const groupPageLinkLimit=4;
function groupPageLinks(rows){
  if(rows==null)return [];
  if(!Array.isArray(rows)||rows.length>groupPageLinkLimit)return null;
  const links=[];
  for(const row of rows){
    const label=typeof row?.label==='string'?row.label.trim():'';
    const address=typeof row?.url==='string'?row.url.trim():'';
    if(!label&&!address)continue;
    if(!label||label.length>50||address.length>500||!/^https:\/\//i.test(address)||/[\s\\\u0000-\u001f\u007f]/u.test(address)||!['link','button'].includes(row.style))return null;
    try{
      const url=new URL(address);
      if(url.protocol!=='https:'||!url.hostname.includes('.')||url.username||url.password||url.port)return null;
      links.push({label,url:url.href,style:row.style});
    }catch{return null;}
  }
  return links;
}
const copyGroupPageLinks=row=>(row.links??[]).map(link=>({...link}));
const copyGroupPagePicture=row=>row.picture?{src:row.picture.src,alt:row.picture.alt}:null;
export function makeSampleGroupWorkspace(groups,canReadAuthor=()=>true,controls=null){
  const records=new Map(),eventStores=new Map(),collapsedStarts=new Map();
  let next=0,nextGroupEvent=0;
  const allows=(view,key)=>!controls||controls.allowed(view,key);
  const accessible=(view,id)=>['owner','active'].includes(groups.status(view,id));
  const managed=(view,id)=>groups.canManage(view,id);
  const eligibleOwnerContent=(view,id)=>accessible(view,id)&&canReadAuthor(view,groups.groupOwner(id));
  const state=id=>{
    if(!records.has(id))records.set(id,{pages:{events:false,polls:false,quizzes:false,media:false,messages:false},eventCalendar:true,feedVideo:true,order:'newest',posting:'members',design:{layout:'classic',menu:'top',placement:'topLeft',theme:{...groupDefaultTheme},tabColor:'purple',menuColor:'purple',highestCustom:0,tabOrder:[...groupCoreTabs],custom:[]},interactions:new Map(),posts:[],pinnedPost:null,polls:[],messages:[]});
    return records.get(id);
  };
  function settings(view,id){
    if(!accessible(view,id))return null;
    const {pages,eventCalendar,feedVideo,order,posting,design}=state(id);
    const maySeeCustom=managed(view,id)||eligibleOwnerContent(view,id);
    const custom=maySeeCustom?design.custom.map(row=>({...row,links:copyGroupPageLinks(row),picture:copyGroupPagePicture(row)})):[];
    const tabOrder=design.tabOrder.filter(key=>maySeeCustom||groupCoreTabs.includes(key));
    return {pages:{...pages},eventCalendar,feedVideo,order,posting,design:{...design,theme:{...design.theme},tabOrder,custom}};
  }
  function configure(view,id,input){
    if(!allows(view,'groups')||!managed(view,id)||!['newest','oldest'].includes(input?.order)||!['members','owner'].includes(input?.posting)||
      [input?.events,input?.polls,input?.quizzes??false,input?.media??false,input?.messages??false,input?.eventCalendar??true,input?.feedVideo??true].some(x=>typeof x!=='boolean'))return false;
    let design=state(id).design;
    if(input.design){
      const d=input.design;
      const placement=d.placement;
      const theme=groupSafeTheme(d.theme);
      if(!Object.hasOwn(groupLayouts,d.layout)||!groupTemplateMenus[d.layout].includes(placement)||!theme||!Object.hasOwn(groupColors,d.tabColor)||!Object.hasOwn(groupColors,d.menuColor)||
        !Array.isArray(d.custom)||d.custom.length>8||!Array.isArray(d.tabOrder))return false;
      if(d.custom.some(row=>row?.picture!=null&&!validSamplePostPicture(row.picture)))return false;
      const custom=d.custom.map(row=>({key:row?.key,label:workspaceText(row?.label,35),body:workspaceText(row?.body,1200),links:groupPageLinks(row?.links),
        picture:row?.picture?{src:row.picture.src,alt:row.picture.alt.trim()}:null,picturePlacement:row?.picturePlacement==='above'?'above':'below'}));
      const keys=[...groupCoreTabs,...custom.map(row=>row.key)];
      const highestCustom=d.highestCustom;
      if(!Number.isSafeInteger(highestCustom)||highestCustom<design.highestCustom||
        custom.some(row=>{
          const n=Number(row.key?.slice?.(7));
          return !Number.isSafeInteger(n)||n>highestCustom||(n<=design.highestCustom&&!design.custom.some(old=>old.key===row.key));
        }))return false;
      const labels=[...Object.values(groupWorkspaceLabels),...custom.map(row=>row.label)].map(value=>value.toLowerCase());
      if(custom.some(row=>!row.links||typeof row.key!=='string'||!/^custom-[1-9][0-9]*$/.test(row.key)||!row.label)||
        new Set(keys).size!==keys.length||new Set(labels).size!==labels.length||
        d.tabOrder.length!==keys.length||new Set(d.tabOrder).size!==keys.length||d.tabOrder.some(key=>!keys.includes(key)))return false;
      design={layout:d.layout,menu:placement.startsWith('side')?'side':'top',placement,theme,tabColor:d.tabColor,menuColor:d.menuColor,highestCustom,tabOrder:[...d.tabOrder],custom};
    }
    Object.assign(state(id),{design,eventCalendar:input.eventCalendar??state(id).eventCalendar,feedVideo:input.feedVideo??state(id).feedVideo,pages:{events:input.events,polls:input.polls,quizzes:input.quizzes??false,media:input.media??false,messages:input.messages??false},order:input.order,posting:input.posting});return true;
  }
  function canPost(view,id){return allows(view,'posting')&&accessible(view,id)&&(state(id).posting==='members'||managed(view,id));}
  async function post(view,id,input,stillHere=()=>true){
    if(!canPost(view,id)||!input)return false;
    const text=workspaceText(input.text,650);
    const image=input.image?{...input.image}:null;
    const selected=input.media;
    if((!text&&!image&&!selected)||image&&!validSamplePostPicture(image)||image&&selected||state(id).posts.length>=40)return false;
    const videoBlocked=()=>selected?.kind==='video'&&!state(id).feedVideo;
    if(videoBlocked()||(image||selected)&&!allows(view,'media'))return false;
    const attachment=selected?await groupMediaChoice(selected.file,selected.kind):null;
    if(videoBlocked()||(selected&&!attachment)||((image||selected)&&!allows(view,'media'))||!stillHere()||!canPost(view,id)||state(id).posts.length>=40)return false;
    const note=attachment?workspaceText(selected.title,80):'';
    state(id).posts.push({id:'sample-group-post-'+(++next),author:view,text,image,samplePostedAt:new Date().toISOString(),attachment:attachment?{...attachment,title:note||(attachment.kind==='audio'?'Group audio':'Group video')}:null});return true;
  }
  function readPosts(view,id,withPhotos=true){
    if(!accessible(view,id))return [];
    const shell=groups.groupProjection(view,id);
    const base=shell.posts.map((text,i)=>({id:'sample-group-welcome-'+id+'-'+i,author:groups.groupOwner(id),text,image:null}));
    const rows=[...base,...state(id).posts].filter(row=>canReadAuthor(view,row.author));
    if(state(id).order==='newest')rows.reverse();
    return rows.map(({attachment,...row})=>{
      const engagement=state(id).interactions.get(row.id);
      const visibleActor=actor=>accessible(actor,id)&&canReadAuthor(view,actor);
      return {...row,liked:engagement?.likes.has(view)??false,
        likeCount:engagement?[...engagement.likes].filter(visibleActor).length:0,
        comments:engagement?engagement.comments.filter(comment=>visibleActor(comment.author)).map(comment=>({...comment})):[],
        image:withPhotos&&row.image?{...row.image}:null,
      attachment:withPhotos&&attachment?{kind:attachment.kind,title:attachment.title}:null};
    });
  }
  function canPinAnnouncement(view,id){
    return accessible(view,id)&&managed(view,id)&&allows(view,'posting');
  }
  function toggleAnnouncement(view,id,postId){
    if(!canPinAnnouncement(view,id)||!readPosts(view,id,false).some(row=>row.id===postId))return false;
    const group=state(id);
    group.pinnedPost=group.pinnedPost===postId?null:postId;
    return true;
  }
  function groupFeed(view,id){
    const posts=readPosts(view,id);
    if(!posts.length)return posts;
    const pinned=posts.find(row=>row.id===state(id).pinnedPost);
    return pinned?[{...pinned,pinned:true},...posts.filter(row=>row!==pinned)]:posts;
  }
  function groupEngagement(view,id,postId){
    if(!readPosts(view,id,false).some(row=>row.id===postId))return null;
    const registry=state(id).interactions;
    if(!registry.has(postId))registry.set(postId,{likes:new Set(),comments:[]});
    return registry.get(postId);
  }
  function toggleLike(view,id,postId){
    const row=groupEngagement(view,id,postId);if(!row)return false;
    if(!row.likes.delete(view))row.likes.add(view);return true;
  }
  function canComment(view,id,postId){
    return allows(view,'posting')&&readPosts(view,id,false).some(row=>row.id===postId)
      &&(state(id).interactions.get(postId)?.comments.length??0)<50;
  }
  function comment(view,id,postId,value){
    const text=workspaceText(value,400);
    if(!text||!canComment(view,id,postId))return false;
    groupEngagement(view,id,postId).comments.push({author:view,text});return true;
  }
  function share(view,id,postId){
    const post=readPosts(view,id,false).find(row=>row.id===postId);
    return post&&accessible(view,id)?'#group-section='+id+'&feed&'+postId:null;
  }
  function extendFeed(view,result){
    if(result?.state!=='ready')return result;
    const additions=groups.list(view).filter(g=>accessible(view,g.id)).flatMap(g=>readPosts(view,g.id,false)
      .filter(row=>row.id.startsWith('sample-group-post-'))
      .map(row=>({id:row.id,groupId:g.id,text:row.text||'Group media post. Open the group to view it.',samplePostedAt:row.samplePostedAt,comments:[],own:false,reactionCount:0})));
    return {...result,posts:[...result.posts,...additions]};
  }
  const eventResult=(view,id)=>({state:accessible(view,id)&&state(id).pages.events?'ready':'unavailable',groups:[]});
  function eventsFor(id){
    if(!eventStores.has(id))eventStores.set(id,makeSampleEvents(()=>new Set(),()=>new Date(),canReadAuthor,{
      id,nextId:()=> 'sample-group-event-'+(++nextGroupEvent),canAccess:view=>accessible(view,id)&&state(id).pages.events,canManage:view=>managed(view,id),canWrite:view=>allows(view,'events')
    }));
    return eventStores.get(id);
  }
  // Explicit departure forfeits seats in this one group, even if its Events tab is off.
  groups.onMembershipLeave((view,id)=>{eventStores.get(id)?.forgetGroupRSVPs(view);});
  function addEvent(view,id,input){
    return Boolean(eventsFor(id).create(view,eventResult(view,id),{
      title:input?.title,start:input?.date,location:'',description:input?.detail??''
    }));
  }
  function readEvents(view,id){
    const events=eventsFor(id),result=eventResult(view,id);
    return events.list(result,view).map(row=>({...row,date:row.start.slice(0,16),detail:row.description,going:events.going(view,result,row.id)}));
  }
  function toggleRSVP(view,id,event){
    return eventsFor(id).toggle(view,eventResult(view,id),event)!==null;
  }
  function addPoll(view,id,input){
    if(!allows(view,'activities')||!managed(view,id)||!state(id).pages.polls||!input||!Array.isArray(input.options))return false;
    const title=workspaceText(input.title,110),options=input.options.map(x=>workspaceText(x,55)).filter(Boolean);
    if(!title||options.length<2||options.length>5||new Set(options.map(x=>x.toLowerCase())).size!==options.length||state(id).polls.length>=30)return false;
    state(id).polls.push({id:'group-poll-'+(++next),title,options,votes:new Map()});return true;
  }
  function readPolls(view,id){
    if(!eligibleOwnerContent(view,id)||!state(id).pages.polls)return [];
    return state(id).polls.map(({votes,options,...row})=>({...row,options:[...options],selected:votes.get(view)??null,counts:options.map((_,i)=>[...votes].filter(([actor,value])=>value===i&&accessible(actor,id)).length)}));
  }
  function vote(view,id,poll,choice){
    if(!eligibleOwnerContent(view,id)||!state(id).pages.polls)return false;
    const row=state(id).polls.find(x=>x.id===poll);
    if(!row||!Number.isInteger(choice)||choice<0||choice>=row.options.length)return false;
    row.votes.set(view,choice);return true;
  }
  function mediaSource(view,id,postId,area='feed'){
    if(!accessible(view,id)||(area==='media'&&!state(id).pages.media))return null;
    const item=state(id).posts.find(row=>row.id===postId);
    return item?.attachment&&canReadAuthor(view,item.author)?item.attachment.file:null;
  }
  function sendGroupMessage(view,id,value){
    const text=workspaceText(value,500);
    if(!allows(view,'messaging')||!accessible(view,id)||!state(id).pages.messages||!text||state(id).messages.length>=100)return false;
    state(id).messages.push({id:'group-message-'+(++next),author:view,text});return true;
  }
  function readGroupMessages(view,id){
    if(!accessible(view,id)||!state(id).pages.messages)return [];
    return state(id).messages.filter(msg=>canReadAuthor(view,msg.author)).map(msg=>({...msg}));
  }
  const questionnaires=makeSampleQuestionnaires({
    canUse:(view,id,kind)=>accessible(view,id)&&state(id).pages[kind==='poll'?'polls':'quizzes'],
    canCreate:(view,id)=>allows(view,'activities')&&managed(view,id),canSeeAuthor:canReadAuthor
  });
  function startHere(view,id){
    if(groups.status(view,id)!=='active')return [];
    const allowedSettings=settings(view,id);
    if(!allowedSettings)return [];
    const {design}=allowedSettings;
    const custom=design.tabOrder.map(key=>design.custom.find(row=>row.key===key)).filter(Boolean).slice(0,2);
    const pin=readPosts(view,id,false).find(row=>row.id===state(id).pinnedPost);
    return [...(pin?[{label:'Pinned announcement',href:'#group-section='+id+'&feed&'+pin.id}]:[]),
      ...custom.map(row=>({label:row.label,href:'#group-section='+id+'&'+row.key}))];
  }
  const startCollapsed=(view,id)=>collapsedStarts.get(view)?.has(id)===true;
  function setStartCollapsed(view,id,collapsed){
    if(!startHere(view,id).length)return false;
    if(collapsed){
      if(!collapsedStarts.has(view))collapsedStarts.set(view,new Set());
      collapsedStarts.get(view).add(id);
    }else collapsedStarts.get(view)?.delete(id);
    return true;
  }
  return {questionnaires,accessible,managed,settings,configure,startHere,startCollapsed,setStartCollapsed,canPost,post,readPosts,groupFeed,canPinAnnouncement,toggleAnnouncement,toggleLike,canComment,comment,share,extendFeed,eventsFor,eventResult,addEvent,readEvents,toggleRSVP,addPoll,readPolls,vote,mediaSource,sendGroupMessage,readGroupMessages,
    members:(view,id)=>accessible(view,id)?groups.groupRoster(view,id):[]};
}
export function appendSampleGroupWorkspaceLinks(doc,target,state,view,id,overview=null){
  const settings=state.settings(view,id);if(!settings)return;
  if(overview){overview.classList.add('group-overview-page');applyGroupDesign(overview,settings.design);}
  const nav=doc.createElement('nav');nav.setAttribute('aria-label','Group pages');nav.className='group-builder-nav';
  applyGroupDesign(nav,settings.design,{appearance:false});
  const shown=settings.design.tabOrder.filter(tab=>!groupOptionalTabs.includes(tab)||settings.pages[tab]);
  for(const tab of [...shown,...(state.managed(view,id)?['settings']:[])]){
    const a=doc.createElement('a');a.href='#group-section='+id+'&'+tab;a.className='community-back';
    a.textContent=groupWorkspaceLabels[tab]??settings.design.custom.find(row=>row.key===tab)?.label;
    if(target.ownerDocument.location?.hash.split('&').slice(0,2).join('&')===a.getAttribute('href'))a.setAttribute('aria-current','page');
    nav.append(a);
  }
  target.append(nav);
  const links=overview?state.startHere(view,id):[];
  if(links.length){
    const start=doc.createElement('section');start.className='card';
    start.setAttribute('aria-label','Start here');
    const title=doc.createElement('h3');title.textContent='Start here';
    const hint=doc.createElement('p');hint.textContent='New to this group? Start with these links.';
    const list=doc.createElement('ul');list.id='group-start-here-links';
    const toggle=doc.createElement('button');toggle.type='button';toggle.setAttribute('aria-controls',list.id);
    const draw=rows=>{
      const collapsed=state.startCollapsed(view,id);
      toggle.textContent=collapsed?'Show Start here':'Hide Start here';
      toggle.setAttribute('aria-expanded',String(!collapsed));
      hint.hidden=list.hidden=collapsed;
      list.replaceChildren();
      if(!collapsed)for(const row of rows){
        const item=doc.createElement('li'),a=doc.createElement('a');a.href=row.href;a.textContent=row.label;
        item.append(a);list.append(item);
      }
    };
    toggle.onclick=()=>{
      if(!start.isConnected)return;
      if(!state.setStartCollapsed(view,id,!state.startCollapsed(view,id))){
        start.remove();nav.querySelector('a')?.focus();return;
      }
      draw(state.startHere(view,id));
    };
    draw(links);start.append(title,toggle,hint,list);target.append(start);
  }
  return nav;
}
export function renderSampleGroupWorkspace(target,state,groups,view,route,currentView,groupQuery=''){
  stopSampleGroupMedia(target);
  const doc=target.ownerDocument,make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const page=make('section');page.className='card';
  const heading=make('h2');heading.tabIndex=-1;page.append(heading);
  const {id,tab,post:sharedPost}=route;
  const open=()=>target.contains(page)&&currentView()===view;
  const base=groups.groupProjection(view,id),settings=state.settings(view,id);
  const custom=settings?.design.custom.find(row=>row.key===tab);
  const sharedVisible=!sharedPost||state.readPosts(view,id,false).some(row=>row.id===sharedPost);
  const permitted=settings&&sharedVisible&&(tab==='settings'?state.managed(view,id):groupOptionalTabs.includes(tab)?settings.pages[tab]:groupCoreTabs.includes(tab)||Boolean(custom));
  const groupLink=Object.assign(make('a','Back to group'),{href:'#group='+id+'&from=groups',className:'community-back'});
  if(!permitted){
    heading.textContent='Group page unavailable';page.append(make('p','This page isn’t available in this sample view.'),groupLink);target.replaceChildren(page);return;
  }
  heading.textContent=(groupWorkspaceLabels[tab]??custom.label)+' · '+base.name;
  page.classList.add('group-builder-page');
  applyGroupDesign(page,settings.design);
  appendSampleGroupWorkspaceLinks(doc,page,state,view,id);
  const status=make('p');status.setAttribute('role','status');
  const main=make('div');main.className='group-builder-content';page.append(status,main,groupLink);
  const redraw=()=>renderSampleGroupWorkspace(target,state,groups,view,route,currentView,groupQuery);
  function formFor(){
    const form=make('form');form.className='profile-builder-field';main.append(form);return form;
  }
  function field(form,labelText,id,type='text',max=100){
    const input=make(type==='textarea'?'textarea':'input');input.id=id;
    if(type==='textarea')input.rows=4;else input.type=type;
    input.maxLength=max;
    form.append(Object.assign(make('label',labelText),{htmlFor:id}),input);return input;
  }
  function submit(form,text,fn){
    const b=Object.assign(make('button',text),{type:'submit'});form.append(b);
    form.onsubmit=e=>{e.preventDefault();if(open())fn();};return b;
  }
  function action(text,fn){const b=Object.assign(make('button',text),{type:'button'});b.onclick=()=>{if(open()&&b.isConnected)fn();};return b;}
  function mediaControl(item,area){
    if(!item.attachment)return null;
    const block=make('div'),player=make('div');
    const {kind,title}=item.attachment;
    const play=action('Play '+title,()=>{
      const file=state.mediaSource(view,id,item.id,area);if(!file)return;
      stopSampleGroupMedia(target);
      const url=URL.createObjectURL(file);
      const el=make(kind==='audio'?'audio':'video');el.src=url;el.controls=true;el.preload='metadata';el.className=kind==='audio'?'sample-music-player':'sample-video-player';
      el.setAttribute('aria-label',title);player.replaceChildren(el);
      activeGroupPlayers.set(target,()=>{el.pause();el.removeAttribute('src');el.load();URL.revokeObjectURL(url);player.replaceChildren();});
      el.play()?.catch(()=>{if(open())status.textContent='Press Play on the media player if playback did not start.';});
    });
    block.append(play,player);return block;
  }
  if(tab==='settings'){
    const form=formFor();
    const jumpToSave=action('Jump to Save',()=>saveSettings.focus());
    form.append(jumpToSave,make('p','This takes you to the Save button without saving your changes.'));
    const order=make('select');order.id='group-feed-order';order.add(new Option('Newest first','newest'));order.add(new Option('Oldest first','oldest'));order.value=settings.order;
    const who=make('select');who.id='group-feed-who';who.add(new Option('Active members','members'));who.add(new Option('Group owner only','owner'));who.value=settings.posting;
    const toggles={},draft=settings.design,pictureEditors=[];
    const placementNote=make('p');placementNote.id='group-menu-position-note';placementNote.setAttribute('aria-live','polite');
    const placementPicker=make('select');placementPicker.id='group-design-placement';placementPicker.setAttribute('aria-describedby',placementNote.id);
    function refreshPlacement(){
      const choices=groupTemplateMenus[draft.layout];const before=draft.placement;
      if(!choices.includes(before))draft.placement=choices[0];
      draft.menu=draft.placement.startsWith('side')?'side':'top';
      placementPicker.replaceChildren(...choices.map(key=>new Option(groupMenuOptions[key],key)));
      placementPicker.value=draft.placement;placementPicker.disabled=choices.length===1;
      const hint=choices.length===1?'This template fixes the menu at '+groupMenuOptions[draft.placement]+'.':
        choices.length===Object.keys(groupMenuOptions).length?'This template supports all five menu positions.':'This template supports the positions shown here.';
      placementNote.textContent=(before!==draft.placement&&choices.length!==1?'Menu moved to '+groupMenuOptions[draft.placement]+'. ':'')+hint;
    }
    const picker=(title,key,options)=>{
      const select=make('select');select.id='group-design-'+key;
      for(const [value,caption] of Object.entries(options))select.add(new Option(caption,value));
      select.value=draft[key];select.onchange=()=>{draft[key]=select.value;if(key==='layout')refreshPlacement();renderVisual();};
      form.append(Object.assign(make('label',title),{htmlFor:select.id}),select);
    };
    const feedVideo=Object.assign(make('input'),{type:'checkbox',id:'group-feed-allow-video',checked:settings.feedVideo});
    const feedTools=make('fieldset');
    feedTools.append(make('legend','Group Feed tools'),feedVideo,
      Object.assign(make('label','Allow video in new group posts'),{htmlFor:feedVideo.id}),
      make('p','Turning this off keeps existing videos visible and does not change text, photo or audio posting.'));
    form.append(Object.assign(make('label','Group Feed order'),{htmlFor:order.id}),order,
      Object.assign(make('label','Who can post in the group Feed?'),{htmlFor:who.id}),who,feedTools,make('h3','Optional group pages'));
    for(const kind of ['events','polls','quizzes','media','messages']){
      const input=Object.assign(make('input'),{type:'checkbox',id:'group-page-'+kind,checked:settings.pages[kind]});
      const line=make('div');line.append(input,Object.assign(make('label','Enable '+groupWorkspaceLabels[kind]),{htmlFor:input.id}));
      form.append(line);toggles[kind]=input;
    }
    const calendarOptions=make('fieldset');
    const eventCalendar=Object.assign(make('input'),{type:'checkbox',id:'group-event-calendar-downloads',checked:settings.eventCalendar});
    calendarOptions.append(make('legend','Events tools'),eventCalendar,
      Object.assign(make('label','Allow calendar downloads for group events'),{htmlFor:eventCalendar.id}),
      make('p','Turn this off to hide calendar downloads. Members can still view events and RSVP.'));
    form.append(calendarOptions);
    const syncEventTools=()=>{calendarOptions.hidden=!toggles.events.checked;eventCalendar.disabled=!toggles.events.checked;};
    syncEventTools();
    form.append(make('p','Turning a page off hides it from members, but keeps its sample content if you turn it back on.'),make('h3','Group page builder'));
    picker('Layout template','layout',groupLayouts);
    form.append(Object.assign(make('label','Menu position'),{htmlFor:placementPicker.id}),placementPicker,placementNote);
    placementPicker.onchange=()=>{draft.placement=placementPicker.value;refreshPlacement();renderVisual();};
    refreshPlacement();
    picker('Tab colour','tabColor',groupColors);
    picker('Menu colour','menuColor',groupColors);
    const colours=make('fieldset');colours.className='group-theme-controls';
    colours.append(make('legend','Group colours'));
    const inputs={};
    for(const [key,caption] of Object.entries(groupThemeLabels)){
      const control=Object.assign(make('input'),{id:'group-theme-'+key,type:'color',value:draft.theme[key]});
      const line=make('div');line.append(Object.assign(make('label',caption),{htmlFor:control.id}),control);
      control.oninput=control.onchange=()=>{draft.theme[key]=control.value;renderVisual();};inputs[key]=control;
      colours.append(line);
    }
    colours.append(action('Reset group colours',()=>{
      draft.theme={...groupDefaultTheme};
      for(const key of Object.keys(inputs))inputs[key].value=draft.theme[key];
      renderVisual();
    }));
    const contrast=make('p');contrast.tabIndex=-1;contrast.setAttribute('aria-live','polite');
    const contrastHint='Choose a darker text, link or accent colour, or a contrasting background. The preview keeps readable colours until the combination is fixed.';
    const visual=make('div');visual.className='group-design-preview';
    const editDetails=Object.assign(make('a','Edit group details, cover, rules and join questions'),{href:'#group-edit='+id,className:'community-back'});
    form.append(colours,contrast,make('h4','Design preview'),visual,editDetails);
    const list=make('ol');list.className='group-tab-editor';
    const live=make('p');live.setAttribute('aria-live','polite');
    let preTemplateOrder=null,removedPage=null;
    const pageStarter=Object.assign(make('select'),{id:'group-page-starter'});
    for(const [key,{label}] of groupPageStarters)pageStarter.append(Object.assign(make('option',label),{value:key}));
    const add=action('Add custom page',()=>{
      if(draft.custom.length>=8){live.textContent='This preview supports up to eight custom pages.';return;}
      const template=groupPageStarters.get(pageStarter.value);if(!template)return;
      const key='custom-'+(++draft.highestCustom);
      const used=new Set([...Object.values(groupWorkspaceLabels),...draft.custom.map(row=>row.label)].map(label=>label.trim().toLowerCase()));
      let label=template.title;
      for(let suffix=2;used.has(label.toLowerCase())&&template.title;suffix++)label=template.title+' '+suffix;
      clearTemplateUndo();clearPageUndo();
      draft.custom.push({key,label,body:template.body});draft.tabOrder.push(key);pageStarter.value='blank';
      drawTabs();list.querySelector('#group-title-'+key)?.focus();
      live.textContent='Draft page added. Edit it, then save group page settings to keep it.';
    });
    const starter=Object.assign(make('select'),{id:'group-menu-starter'});
    starter.append(Object.assign(make('option','Choose a template'),{value:''}));
    for(const [key,{label}] of groupMenuStarters)starter.append(Object.assign(make('option',label),{value:key}));
    const applyStarter=action('Apply to draft menu',()=>{
      const choice=groupMenuStarters.get(starter.value);if(!choice)return;
      let index=0;
      const nextOrder=draft.tabOrder.map(key=>groupCoreTabs.includes(key)?choice.order[index++]:key);
      if(nextOrder.some((key,i)=>key!==draft.tabOrder[i])){
        clearPageUndo();preTemplateOrder=[...draft.tabOrder];undoStarter.hidden=false;
      }
      draft.tabOrder=nextOrder;
      dragging=null;drawTabs();live.textContent=choice.label+' applied to your draft. Save group page settings to keep it.';
    });
    const undoStarter=action('Undo template',()=>{
      if(!preTemplateOrder)return;
      draft.tabOrder=preTemplateOrder;
      clearTemplateUndo();dragging=null;drawTabs();
      live.textContent='Previous draft menu order restored. Nothing was saved.';
      (applyStarter.disabled?starter:applyStarter).focus();
    });
    function clearTemplateUndo(){preTemplateOrder=null;undoStarter.hidden=true;}
    undoStarter.hidden=true;
    const undoPage=action('Undo page removal',()=>{
      if(!removedPage)return;
      const {row,index,position}=removedPage;
      draft.custom.splice(index,0,row);draft.tabOrder.splice(position,0,row.key);
      clearPageUndo();drawTabs();
      live.textContent='Draft page restored. Nothing was saved.';
      list.querySelector('#group-title-'+row.key)?.focus();
    });
    function clearPageUndo(){removedPage=null;undoPage.hidden=true;}
    undoPage.hidden=true;
    applyStarter.disabled=true;
    starter.onchange=()=>{applyStarter.disabled=!groupMenuStarters.has(starter.value);};
    form.append(make('h4','Add a custom page'),Object.assign(make('label','New page template'),{htmlFor:pageStarter.id}),pageStarter,add,
      make('p','Start blank or choose a template. New pages only show in the menu after you save.'),
      make('h4','Arrange the menu'),Object.assign(make('label','Menu template'),{htmlFor:starter.id}),starter,applyStarter,undoStarter,undoPage,live,
      make('p','Templates reorder the built-in pages only. Custom pages stay where you put them, and hidden pages stay off.'),
      make('p','Drag a tab grip, or use the Up and Down buttons on a phone or keyboard.'),list);
    function tabName(key){return groupWorkspaceLabels[key]??(draft.custom.find(row=>row.key===key)?.label||'New custom page');}
    function renderVisual(){
      const readable=groupSafeTheme(draft.theme);
      contrast.textContent=readable?'':contrastHint;
      applyGroupDesign(visual,{...draft,theme:readable??settings.design.theme});
      const bar=make('div');bar.className='group-builder-nav';
      for(const key of draft.tabOrder.filter(key=>!groupOptionalTabs.includes(key)||toggles[key].checked)){
        const tab=make('span',tabName(key));if(!bar.childElementCount)tab.setAttribute('aria-current','page');bar.append(tab);
      }
      const sample=make('div');sample.className='group-design-example';
      const exampleLink=make('span','Example group link');exampleLink.className='group-link-example';
      sample.append(make('h4','Sample group page'),make('p','This is how regular group text will look.'),exampleLink);
      visual.replaceChildren(bar,sample);
    }
    let dragging=null;
    function reorder(from,to,direction=0){
      const pos=draft.tabOrder.indexOf(from),dest=draft.tabOrder.indexOf(to);
      if(pos<0||dest<0||pos===dest)return;
      clearTemplateUndo();clearPageUndo();
      draft.tabOrder.splice(pos,1);draft.tabOrder.splice(dest,0,from);
      drawTabs();live.textContent=tabName(from)+' moved to position '+(dest+1)+'.';
      if(direction){const row=[...list.children].find(li=>li.dataset.key===from);const control=row?.querySelector(direction<0?'[data-up]':'[data-down]');
        (control&&!control.disabled?control:row?.querySelector(direction<0?'[data-down]':'[data-up]'))?.focus();}
    }
    function drawTabs(){
      pictureEditors.length=0;
      list.replaceChildren();
      for(const [i,key] of draft.tabOrder.entries()){
        const li=make('li');li.dataset.key=key;
        const line=make('div');line.className='group-tab-editor-line';
        const grip=make('span','↕ '+tabName(key));grip.draggable=true;grip.className='group-tab-grip';
        grip.ondragstart=e=>{dragging=key;e.dataTransfer.setData('text/plain',key);e.dataTransfer.effectAllowed='move';};
        grip.ondragend=()=>{dragging=null;};
        li.ondragover=e=>{if(dragging&&dragging!==key){e.preventDefault();e.dataTransfer.dropEffect='move';}};
        li.ondrop=e=>{if(!dragging||!open())return;e.preventDefault();const from=dragging;dragging=null;reorder(from,key);};
        const up=action('Up',()=>reorder(key,draft.tabOrder[i-1],-1));
        const down=action('Down',()=>reorder(key,draft.tabOrder[i+1],1));
        up.setAttribute('aria-label','Move '+tabName(key)+' up');down.setAttribute('aria-label','Move '+tabName(key)+' down');
        up.dataset.up='';down.dataset.down='';up.disabled=i===0;down.disabled=i===draft.tabOrder.length-1;
        line.append(grip,up,down);li.append(line);
        if(groupOptionalTabs.includes(key))line.append(make('small',toggles[key].checked?'On':'Off'));
        const row=draft.custom.find(r=>r.key===key);
        if(row){
          const index=draft.custom.indexOf(row)+1;
          const name=field(li,'Custom page '+index+' name','group-title-'+key,'text',35);
          const body=field(li,'Custom page '+index+' text','group-body-'+key,'textarea',1200);
          name.value=row.label;body.value=row.body;
          name.oninput=()=>{row.label=name.value;grip.textContent='↕ '+tabName(key);
            up.setAttribute('aria-label','Move '+tabName(key)+' up');down.setAttribute('aria-label','Move '+tabName(key)+' down');renderVisual();};
          body.oninput=()=>{row.body=body.value;};
          row.links??=[];
          const linkEditor=make('details');
          linkEditor.append(make('summary','Links and buttons for custom page '+index),make('p','Add up to four labelled HTTPS links or buttons. They open in a new tab after you save.'));
          const linkList=make('div');
          const addLink=action('Add link or button',()=>{
            if(row.links.length>=groupPageLinkLimit)return;
            row.links.push({label:'',url:'',style:'link'});
            drawLinks(row.links.length-1);
          });
          function drawLinks(focusIndex=-1){
            linkList.replaceChildren();
            for(const [j,entry] of row.links.entries()){
              const box=make('fieldset'),prefix='group-page-'+key+'-link-'+(j+1);
              box.append(make('legend','Link '+(j+1)));
              const label=field(box,'Link label',prefix+'-label','text',50);
              const address=field(box,'HTTPS address',prefix+'-address','text',500);
              const style=Object.assign(make('select'),{id:prefix+'-style'});
              style.add(new Option('Text link','link'));style.add(new Option('Button','button'));
              label.value=entry.label;address.value=entry.url;style.value=entry.style;
              label.oninput=()=>{entry.label=label.value;};
              address.oninput=()=>{entry.url=address.value;};
              style.onchange=()=>{entry.style=style.value;};
              const remove=action('Remove link '+(j+1),()=>{row.links.splice(j,1);drawLinks();addLink.focus();});
              box.append(Object.assign(make('label','Display as'),{htmlFor:style.id}),style,remove);
              linkList.append(box);
              if(j===focusIndex)label.focus();
            }
            addLink.disabled=row.links.length>=groupPageLinkLimit;
          }
          linkEditor.append(linkList,addLink);li.append(linkEditor);drawLinks();
          const picture=samplePostPictureField(doc,{
            kind:'custom page '+index,
            descriptionLabel:'Describe the picture for custom page '+index,
            get:()=>row.picture,
            set:value=>{row.picture=value;},
            isCurrent:open
          });
          pictureEditors.push(picture);
          const photoBox=make('fieldset');
          photoBox.append(make('legend','Picture for custom page '+index),picture.root,action('Use sample garden picture',()=>{
            row.picture={src:sampleMediaArt['sample-photo-garden'],alt:'Illustration of purple flowers beside a garden path'};
            drawTabs();
            list.querySelector('#group-title-'+key)?.closest('li')?.querySelector('[aria-label="Describe the picture for custom page '+index+'"]')?.focus();
            live.textContent='Sample garden picture added to your draft. Nothing was saved.';
          }));
          const picturePlacement=Object.assign(make('select'),{id:'group-picture-placement-'+key});
          picturePlacement.add(new Option('Below the text','below'));
          picturePlacement.add(new Option('Above the text','above'));
          picturePlacement.value=row.picturePlacement==='above'?'above':'below';
          picturePlacement.onchange=()=>{row.picturePlacement=picturePlacement.value;};
          photoBox.append(Object.assign(make('label','Picture position'),{htmlFor:picturePlacement.id}),picturePlacement);
          li.append(photoBox);
          const duplicate=action('Duplicate custom page '+index,()=>{
            const at=draft.custom.indexOf(row),position=draft.tabOrder.indexOf(key);
            if(at<0||position<0)return;
            if(draft.custom.length>=8){live.textContent='This preview supports up to eight custom pages.';return;}
            const used=new Set([...Object.values(groupWorkspaceLabels),...draft.custom.map(page=>page.label)].map(label=>label.trim().toLowerCase()));
            const base=row.label.trim()||'New page';
            let label='';
            for(let copy=1;!label||used.has(label.toLowerCase());copy++){
              const suffix=copy===1?' copy':' copy '+copy;
              const prefix=base.slice(0,35-suffix.length).replace(/[\uD800-\uDBFF]$/u,'').trimEnd();
              label=prefix+suffix;
            }
            const next='custom-'+(++draft.highestCustom);
            clearTemplateUndo();clearPageUndo();
            draft.custom.splice(at+1,0,{key:next,label,body:row.body,links:copyGroupPageLinks(row),picture:copyGroupPagePicture(row),picturePlacement:row.picturePlacement});
            draft.tabOrder.splice(position+1,0,next);
            drawTabs();list.querySelector('#group-title-'+next)?.focus();
            live.textContent=label+' added to your draft. Nothing was saved.';
          });
          li.append(duplicate,action('Remove custom page '+index,()=>{
            const at=draft.custom.indexOf(row),position=draft.tabOrder.indexOf(key);
            if(at<0||position<0)return;
            clearTemplateUndo();
            removedPage={row,index:at,position};
            draft.custom.splice(at,1);draft.tabOrder.splice(position,1);
            drawTabs();undoPage.hidden=false;undoPage.focus();
            live.textContent='Page removed from your draft. Use Undo page removal to bring it back.';
          }));
        }
        list.append(li);
      }
      renderVisual();
    }
    for(const box of Object.values(toggles))box.onchange=()=>{syncEventTools();drawTabs();};
    drawTabs();
    const saveSettings=submit(form,'Save group page settings',()=>{
      if(pictureEditors.some(editor=>!editor.report()))return;
      if(!groupSafeTheme(draft.theme)){status.textContent=contrastHint;contrast.focus();return;}
      if(draft.custom.some(row=>!groupPageLinks(row.links))){status.textContent='Give each link or button a label and a full HTTPS address without a username or password.';return;}
      if(state.configure(view,id,{order:order.value,posting:who.value,events:toggles.events.checked,polls:toggles.polls.checked,quizzes:toggles.quizzes.checked,media:toggles.media.checked,messages:toggles.messages.checked,eventCalendar:eventCalendar.checked,feedVideo:feedVideo.checked,design:draft})){
        redraw();
        const note=target.querySelector('[data-group-settings-saved]');
        if(note){note.textContent='Group page settings saved.';note.focus();}
      }else status.textContent='Give every custom page a different name. Built-in names are reserved.';
    });
    const saveNotice=make('p');saveNotice.setAttribute('role','status');saveNotice.tabIndex=-1;
    saveNotice.dataset.groupSettingsSaved='';form.append(saveNotice);
  }else if(custom){
    const picture=samplePostPictureNode(doc,custom.picture);
    if(picture&&custom.picturePlacement==='above')main.append(picture);
    if(custom.body||(!custom.links?.length&&!custom.picture)){
      const body=make('p',custom.body||'This group page doesn’t have any text yet.');body.className='group-custom-body';main.append(body);
    }
    if(picture&&custom.picturePlacement!=='above')main.append(picture);
    if(custom.links?.length){
      const list=make('ul');list.className='group-custom-page-links';list.setAttribute('aria-label','Page links and buttons');
      for(const row of custom.links){
        const item=make('li');
        const a=Object.assign(make('a',row.label),{href:row.url,target:'_blank',rel:'noopener noreferrer',referrerPolicy:'no-referrer',className:row.style==='button'?'community-back group-page-cta':'community-back'});
        item.append(a,make('small',new URL(row.url).hostname+' · Opens in a new tab'));list.append(item);
      }
      main.append(list);
    }
  }else if(tab==='members'){
    const search=make('div');search.className='profile-builder-field';
    const input=field(search,'Find a member in this group','group-member-search','search',100);
    const result=make('p');result.setAttribute('role','status');
    const list=make('ul');list.setAttribute('aria-label','Active group members');
    const clear=action('Clear member search',()=>{input.value='';update();input.focus();});
    function update(){
      const query=input.value.trim().toLowerCase();
      const rows=state.members(view,id).filter(row=>row.label.toLowerCase().includes(query));
      list.replaceChildren(...rows.map(row=>make('li',row.label+' · '+(row.role==='owner'?'Owner':'Member'))));
      result.textContent=query?(rows.length===0?'No matching members in this group.':rows.length===1?'1 matching member.':rows.length+' matching members.'):
        (rows.length===1?'1 active member.':rows.length+' active members.');
      clear.disabled=!input.value;
    }
    input.oninput=()=>{if(open())update();};
    search.append(clear,result);
    main.append(make('p','Only active members are listed. No private profile details are included.'),search,list);
    update();
  }else if(tab==='messages'){
    main.append(make('p','This sample room is for active members of this exact group. Messages stay in this preview, not your personal Inbox.'));
    const thread=make('ul');
    const names={owner:'Group owner sample view',member:'Active group member',pending:'Pending group applicant',blocked:'Group-blocked sample viewer'};
    for(const message of state.readGroupMessages(view,id)){const li=make('li'),by=make('strong',(names[message.author]??'Sample member')+': ');li.append(by,doc.createTextNode(message.text));thread.append(li);}
    if(thread.childElementCount)main.append(thread);else main.append(make('p','No group messages yet.'));
    const form=formFor(),input=field(form,'Write a group message','group-room-message','textarea',500);
    submit(form,'Send sample group message',()=>{if(state.sendGroupMessage(view,id,input.value))redraw();else status.textContent='Write a sample message first.';});
  }else if(tab==='media'){
    const items=state.readPosts(view,id).filter(item=>item.image||item.attachment);
    if(!items.length)main.append(make('p',settings.feedVideo?'No group media yet. Add a photo, audio or video in the group Feed.':'No group media yet. Add a photo or audio in the group Feed.'));
    for(const item of items){
      const article=make('article');article.className='card';
      if(item.text)article.append(make('p',item.text));
      if(item.image){const img=make('img');img.src=item.image.src;img.alt=item.image.alt;img.className='sample-post-picture';article.append(img);}
      const control=mediaControl(item,'media');if(control)article.append(control);
      main.append(article);
    }
  }else if(tab==='feed'){
    if(sharedPost)main.append(Object.assign(make('a','See all group posts'),{href:'#group-section='+id+'&feed',className:'community-back'}));
    else if(state.canPost(view,id)){
      const modal=make('dialog');modal.className='feed-post-overlay group-post-overlay';
      modal.setAttribute('aria-label','New group post');
      const form=formFor(),text=field(form,'Write a group post','group-feed-text','textarea',650);
      const feedback=make('p');feedback.setAttribute('role','status');
      const scope=make('p','Posting to '+base.name+'. This is a sample post.');
      const lifetime='Closing keeps this draft while you stay on this Group Feed. Leaving the page, changing sample view or refreshing clears it.';
      const lifetimeHint=make('p',lifetime);lifetimeHint.id='group-feed-draft-lifetime';
      form.prepend(scope,lifetimeHint);
      let generation=0;
      const current=token=>open()&&modal.open&&generation===token&&state.canPost(view,id);
      const launch=action('Write group post',()=>{
        if(modal.open||!state.canPost(view,id))return;
        generation++;
        modal.showModal();launch.setAttribute('aria-expanded','true');text.focus({preventScroll:true});
      });
      launch.setAttribute('aria-haspopup','dialog');launch.setAttribute('aria-expanded','false');
      launch.dataset.groupPostLaunch='';
      modal.append(make('h3','New group post'),form);main.append(launch,modal);
      modal.addEventListener('close',()=>{
        if(modal.open)return;
        launch.setAttribute('aria-expanded','false');
        if(open()&&state.canPost(view,id)){
          if(isDirty()){
            status.textContent=lifetime;
            status.id='group-feed-draft-status';
            launch.setAttribute('aria-describedby',status.id);
          }
          launch.focus({preventScroll:true});
        }
      });
      const file=field(form,'Add one photo (optional)','group-feed-photo','file');file.accept='image/png,image/jpeg,image/webp';
      const pic=make('div');form.append(pic,make('p',settings.feedVideo?'One PNG, JPG or WebP, up to 2 MB. Or choose one audio or video file below.':'One PNG, JPG or WebP, up to 2 MB. Or choose one audio file below.'));
      const kind=make('select');kind.id='group-feed-media-kind';kind.add(new Option(settings.feedVideo?'No audio or video':'No audio',''));kind.add(new Option('Audio (MP3 or WAV)','audio'));if(settings.feedVideo)kind.add(new Option('Video (MP4 or WebM)','video'));
      form.append(Object.assign(make('label',settings.feedVideo?'Audio or video type':'Audio type'),{htmlFor:kind.id}),kind);
      const media=field(form,settings.feedVideo?'Audio or video file':'Audio file','group-feed-media-file','file'),mediaTitle=field(form,'Media title (optional)','group-feed-media-title','text',80);
      const hint=make('p',settings.feedVideo?'Audio up to 10 MB. Video up to 40 MB in this offline rehearsal. Nothing uploads.':'Audio up to 10 MB. New video posts are off for this group. Nothing uploads.');
      form.append(hint);
      kind.onchange=()=>{media.value='';media.disabled=!kind.value;media.accept=kind.value==='audio'?'audio/mpeg,audio/wav,audio/x-wav':'video/mp4,video/webm';};
      kind.onchange();
      let photo=null,reading=false;
      const isDirty=()=>Boolean(text.value||photo||file.files?.length||kind.value||media.files?.length||mediaTitle.value||reading);
      const mayLeave=()=>open()&&state.canPost(view,id);
      const warning=make('dialog');warning.className='feed-post-overlay group-draft-exit';
      const warningTitle=make('h3','Leave this group draft?');warningTitle.id='group-draft-exit-title';
      const warningText=make('p','Leaving will discard this unfinished post and any attached media.');
      warningText.id='group-draft-exit-description';
      warning.setAttribute('aria-labelledby',warningTitle.id);warning.setAttribute('aria-describedby',warningText.id);
      const actions=make('div');actions.className='row';
      let leaving=false;
      const stay=action('Stay with draft',()=>warning.close());
      const leave=action('Leave and discard',()=>{
        if(!mayLeave()||!warning.open||leaving)return;
        leaving=true;generation++;photo=null;pic.replaceChildren();text.value='';file.value='';kind.value='';kind.onchange();mediaTitle.value='';
        warning.close();
        doc.defaultView.location.hash=groupLink.hash;
      });
      actions.append(stay,leave);warning.append(warningTitle,warningText,actions);main.append(warning);
      warning.addEventListener('close',()=>{if(!leaving&&mayLeave()&&!warning.open)groupLink.focus({preventScroll:true});});
      groupLink.addEventListener('click',event=>{
        if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!mayLeave()||!isDirty())return;
        event.preventDefault();
        if(!warning.open){warning.showModal();stay.focus();}
      });
      form.append(feedback);
      const send=submit(form,'Post to group Feed',async()=>{
        const token=generation;if(reading||!current(token))return;
        const chosen=media.files?.[0];
        if(kind.value&&!chosen){feedback.textContent=settings.feedVideo?'Choose an audio or video file, or select No audio or video.':'Choose an audio file, or select No audio.';return;}
        reading=send.disabled=true;
        try{
          const done=await state.post(view,id,{text:text.value,image:photo,media:chosen?{kind:kind.value,file:chosen,title:mediaTitle.value}:null},()=>current(token));
          if(!current(token))return;
          if(done){
            redraw();
            const notice=target.querySelector('.group-builder-page > [role=status]');
            if(notice)notice.textContent='Sample post added to '+base.name+'.';
            target.querySelector('[data-group-post-launch]')?.focus({preventScroll:true});
          }else feedback.textContent=settings.feedVideo?'Write a post or choose one valid photo, audio or video file.':'Write a post or choose a valid photo or audio file.';
        }finally{if(open()){reading=send.disabled=false;}}
      });
      form.append(action('Close draft',()=>modal.close()));
      file.onchange=async()=>{
        const token=generation,chosen=file.files?.[0];if(!chosen||!current(token)||reading)return;
        reading=file.disabled=send.disabled=true;
        try{
          const value=await readBlogImage(chosen);if(!current(token))return;
          if(!value){feedback.textContent='Choose a valid PNG, JPG or WebP up to 2 MB.';return;}
          const img=make('img');img.src=value.src;await img.decode();if(!current(token))return;
          photo={...value,alt:'Photo attached to group post'};img.alt=photo.alt;img.className='sample-post-picture';
          pic.replaceChildren(img,action('Remove attached photo',()=>{photo=null;pic.replaceChildren();file.focus();}));
        }catch{if(current(token))feedback.textContent='The photo could not be opened.';}
        finally{if(open()){reading=file.disabled=send.disabled=false;file.value='';}}
      };
    }else main.append(make('p','Only this group’s owner can post here right now.'));
    const posts=state.groupFeed(view,id).filter(item=>!sharedPost||item.id===sharedPost);
    const searchable=[];
    let refreshSearch=()=>{};
    if(!sharedPost){
      const search=make('div');search.className='profile-builder-field';
      const input=field(search,'Search this group’s posts','group-post-search','search',100);
      input.value=groupQuery;
      const result=make('p');result.setAttribute('role','status');
      const clear=action('Clear group post search',()=>{input.value='';refreshSearch();input.focus();});
      refreshSearch=(userEdited=true)=>{
        if(userEdited&&!open())return;
        const query=input.value.trim().toLowerCase();
        if(userEdited&&input.value!==groupQuery)stopSampleGroupMedia(target);
        groupQuery=input.value;
        let count=0;
        for(const [card,body] of searchable){
          card.hidden=Boolean(query)&&!body.includes(query);
          if(!card.hidden)count++;
        }
        clear.disabled=!input.value;
        result.textContent=query?(count===0?'No matching posts in this group.':count===1?'1 matching post.':count+' matching posts.'):'';
      };
      input.oninput=()=>refreshSearch();
      search.append(clear,result);
      main.prepend(search);
    }
    if(!posts.length)main.append(make('p','No group posts yet.'));
    for(const item of posts){
      const article=make('article');article.className='card';
      if(item.pinned)article.append(make('strong','Pinned announcement'));
      searchable.push([article,item.text.toLowerCase()]);
      if(item.text)article.append(make('p',item.text));
      if(item.image){const img=make('img');img.src=item.image.src;img.alt=item.image.alt;img.className='sample-post-picture';article.append(img);}
      const control=mediaControl(item,'feed');if(control)article.append(control);
      const actions=make('div');actions.className='group-feed-actions';
      if(!sharedPost&&state.canPinAnnouncement(view,id)){
        const label=item.pinned?'Unpin announcement':'Pin as announcement';
        const pin=action(label,()=>{
          if(!state.toggleAnnouncement(view,id,item.id))return;
          redraw();
          const note=target.querySelector('[role=status]');
          if(note)note.textContent=item.pinned?'Announcement unpinned.':'Announcement pinned to this group.';
          [...target.querySelectorAll('[data-announcement-post]')].find(button=>button.dataset.announcementPost===item.id)?.focus();
        });
        pin.dataset.announcementPost=item.id;
        actions.append(pin);
      }
      const like=action((item.liked?'Unlike':'Like')+' · '+item.likeCount,()=>{if(state.toggleLike(view,id,item.id))redraw();});
      like.setAttribute('aria-pressed',String(item.liked));
      const comments=make('details');comments.open=Boolean(item.comments.length);
      comments.append(make('summary','Comments · '+item.comments.length));
      for(const comment of item.comments)comments.append(make('p',(groupActorNames[comment.author]??'Sample member')+': '+comment.text));
      actions.append(like);
      if(state.canComment(view,id,item.id)){
        const modal=make('dialog');modal.className='feed-post-overlay';
        modal.setAttribute('aria-label','Comment on group post');
        const form=make('form');form.className='profile-builder-field';
        form.append(make('p','Commenting in '+base.name+'. This is a sample comment.'));
        const excerpt=item.text?make('blockquote',item.text.length>140?item.text.slice(0,139)+'…':item.text):null;
        const input=field(form,'Write a comment','comment-'+item.id,'textarea',400);
        const feedback=make('p');feedback.setAttribute('role','status');form.append(feedback);
        const launch=action('Write comment',()=>{
          if(modal.open||!state.canComment(view,id,item.id))return;
          if(excerpt)form.firstElementChild.after(excerpt);
          modal.showModal();launch.setAttribute('aria-expanded','true');input.focus({preventScroll:true});
        });
        launch.dataset.groupCommentPost=item.id;
        launch.setAttribute('aria-haspopup','dialog');launch.setAttribute('aria-expanded','false');
        submit(form,'Post comment',()=>{
          if(!modal.open)return;
          if(!state.comment(view,id,item.id,input.value)){
            feedback.textContent=input.value.trim()?'Comment unavailable in this sample view.':'Write a comment first, up to 400 characters.';
            input.focus({preventScroll:true});return;
          }
          redraw();
          const notice=target.querySelector('.group-builder-page > [role=status]');
          if(notice)notice.textContent='Sample comment added in '+base.name+'.';
          const next=[...target.querySelectorAll('[data-group-comment-post]')].find(b=>b.dataset.groupCommentPost===item.id);
          (next??target.querySelector('h2'))?.focus({preventScroll:true});
        });
        form.append(action('Close draft',()=>modal.close()));
        modal.append(make('h3','Comment on group post'),form);
        modal.addEventListener('close',()=>{
          if(modal.open)return;
          excerpt?.remove();
          launch.setAttribute('aria-expanded','false');
          if(open())launch.focus({preventScroll:true});
        });
        actions.append(launch,modal);
      }
      const href=state.share(view,id,item.id);
      if(href){
        const share=make('dialog');share.className='feed-post-overlay questionnaire-overlay sample-post-share';
        share.setAttribute('aria-label','Share group post');
        share.append(make('h3','Share group post'),make('p',base.name+' members only. This link doesn’t change access or post to the public Feed.'));
        const shareInput=field(share,'Members-only link','share-'+item.id);
        shareInput.value=href;shareInput.readOnly=true;
        const notice=make('p');notice.setAttribute('role','status');
        const current=()=>open()&&share.open&&state.share(view,id,item.id)===href;
        const copy=action('Copy group link',async()=>{
          if(!current())return;
          try{
            await doc.defaultView.navigator.clipboard.writeText(href);
            if(current())notice.textContent='Group link copied. Membership is still required.';
          }catch{
            if(current()){shareInput.focus();shareInput.select();notice.textContent='Select and copy the link. Membership is still required.';}
          }
        });
        const exact=Object.assign(make('a','Open shared post'),{href,className:'community-back'});
        exact.onclick=event=>{if(!current())event.preventDefault();};
        const shareButton=action('Share',()=>{
          if(share.open||state.share(view,id,item.id)!==href)return;
          notice.textContent='';
          share.showModal();shareButton.setAttribute('aria-expanded','true');
          shareInput.focus({preventScroll:true});shareInput.select();
        });
        shareButton.setAttribute('aria-haspopup','dialog');shareButton.setAttribute('aria-expanded','false');
        share.addEventListener('close',()=>{
          if(share.open)return;
          shareButton.setAttribute('aria-expanded','false');
          if(open())shareButton.focus({preventScroll:true});
        });
        share.append(copy,exact,action('Close share',()=>share.close()),notice);
        actions.append(shareButton,share);
      }
      article.append(actions);
      article.append(comments);
      main.append(article);
    }
    refreshSearch(false);
  }else if(tab==='events'){
    const eventRoute=route.event?{kind:'event',id:route.event}:{kind:'events'};
    renderSampleEvents(main,state.eventsFor(id),state.eventResult(view,id),eventRoute,{
      view,groupScope:id,groupName:base.name,calendarEnabled:settings.eventCalendar,
      current:()=>{const actor=currentView();return {view:actor,result:state.eventResult(actor,id),calendarEnabled:state.settings(actor,id)?.eventCalendar===true};}
    });
  }else if(tab==='polls'||tab==='quizzes'){
    mountSampleQuestionnaires(main,state.questionnaires,{view,scope:id,kind:tab==='polls'?'poll':'quiz',currentView,groupName:base.name});
  }
  target.replaceChildren(page);
}
