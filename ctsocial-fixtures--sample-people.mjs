import {readBlogImage} from './ctsocial-fixtures--sample-blogs.mjs';
import {validSamplePostPicture} from './ctsocial-fixtures--sample-post-picture.mjs';
import {sampleProfileAudienceLabel} from './ctsocial-fixtures--sample-settings.mjs?v=profile-settings-return-20261216';
import {sampleBuilderQuestions} from './ctsocial-fixtures--sample-profile-builder.mjs?v=profile-settings-return-20261216';

const profileAnswerTitles=['Getting to know me','What I enjoy','Find my people'];
const profileAnswerSection=new Map(sampleBuilderQuestions().slice(5).map((question,index)=>[question.label,Math.floor(index/5)]));
export function appendSampleProfileAnswers(target,answers){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const grouped=profileAnswerTitles.map(()=>[]);
  const other=[];
  for(const row of answers??[]){
    if(!row?.label?.trim()||!row?.value?.trim())continue;
    const index=profileAnswerSection.get(row.label);
    (index===undefined?other:grouped[index]).push(row);
  }
  const sections=[...grouped,other];
  if(!sections.some(rows=>rows.length))return;
  const area=make('section');
  area.className='sample-profile-answers';
  const heading=make('h3','More about me');heading.id='sample-profile-answer-heading';
  area.setAttribute('aria-labelledby',heading.id);
  area.append(heading);
  for(const [index,rows] of sections.entries()){
    if(!rows.length)continue;
    const group=make('section');group.className='sample-profile-answer-section';
    const title=make('h4',profileAnswerTitles[index]??'Other answers');title.id='sample-profile-answer-section-'+index;
    group.setAttribute('aria-labelledby',title.id);
    const list=make('dl');
    for(const row of rows){
      const answer=make('div');answer.className='sample-profile-answer';
      answer.append(make('dt',row.label),make('dd',row.value));
      list.append(answer);
    }
    group.append(title,list);area.append(group);
  }
  target.append(area);
}
// Closed, fictional directory. This never accepts shared account or Feed identities.
const people = Object.freeze({
  'sample-meadow': Object.freeze({id:'sample-meadow', name:'Meadow Finch', initials:'MF', interest:'Community garden', about:'The fictional profile for your own preview account.'}),
  'sample-robin-art': Object.freeze({id:'sample-robin-art', name:'Robin Vale', initials:'RV', interest:'Art Club', about:'Sketchbooks, weekend painting and bright colours. I like finding the quiet corners of town that everyone else walks past, then coming back to paint them when the light changes. Our Art Club swaps tips on watercolours and shares unfinished work. If you fancy trying it, bring a sketchbook and join us.'}),
  'sample-robin-walk': Object.freeze({id:'sample-robin-walk', name:'Robin Vale', initials:'RV', interest:'Walking Club', about:'Woodland walks and finding new trails.'})
});
const samples = Object.freeze({
  owner: Object.freeze(['sample-meadow','sample-robin-art','sample-robin-walk']),
  member: Object.freeze(['sample-meadow','sample-robin-art','sample-robin-walk']),
  pending: Object.freeze(['sample-meadow','sample-robin-art']),
  blocked: Object.freeze(['sample-meadow','sample-robin-art'])
});

// Original vector illustrations, keyed by sample ID; no photos or downloads.
const portraits = Object.freeze({
  'sample-meadow': ['#ded3f5','#b97957','#302748','#477453','M10 22v-6a12 12 0 0 1 24 0v6l-5-8c-4 4-10 5-15 4z',''],
  'sample-robin-art': ['#eed9f2','#9e654d','#30223e','#7d4690','M8 23V17a14 14 0 0 1 28 0v7l-6 5V17c-5 1-10-1-13-4l-3 8v8z','M16 22h5m2 0h5m-7 0h2'],
  'sample-robin-walk': ['#d2ebdf','#dfaa80','#523626','#17685c','M10 20v-5a12 12 0 0 1 24 0v5l-6-4H12z','M9 17v-4c0-5 6-9 13-9s12 3 12 8l5 3H12z']
});

const profileImageMax=5*1024*1024;
const profileLinkLimit=4;
function cleanProfileLink(row){
  const label=typeof row?.label==='string'?row.label.trim():'';
  const value=typeof row?.url==='string'?row.url.trim():'';
  if(!label||label.length>60||value.length>500||!/^https:\/\//i.test(value)||/[\s\\]/u.test(value))return null;
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&url.hostname.includes('.')&&!url.username&&!url.password&&!url.port?{label,url:url.href}:null;
  }catch{return null;}
}
export function makeSampleProfileAppearance(mayShow=()=>true){
  let current={cover:null,avatar:null,links:[]};
  function read(view,id){
    if(id!=='sample-meadow'||(view!=='owner'&&!mayShow(view,id)))return null;
    return {cover:current.cover?{...current.cover}:null,avatar:current.avatar?{...current.avatar}:null,links:current.links.map(row=>({...row}))};
  }
  function save(view,id,input){
    if(view!=='owner'||id!=='sample-meadow'||!input||!Array.isArray(input.links)||input.links.length>profileLinkLimit)return false;
    const cover=input.cover?{src:input.cover.src,alt:'Profile cover'}:null;
    const avatar=input.avatar?{src:input.avatar.src,alt:'Profile avatar'}:null;
    if([cover,avatar].some(image=>image&&!validSamplePostPicture(image,profileImageMax)))return false;
    const links=input.links.map(cleanProfileLink);
    if(links.some(row=>!row)||new Set(links.map(row=>row.url)).size!==links.length)return false;
    current={cover,avatar,links};return true;
  }
  return {read,save};
}
export function sampleAvatar(doc,profile,prominent=false,customImage=null){
  const avatar=doc.createElement('span');
  avatar.className='avatar'+(prominent?' prominent':'');
  avatar.setAttribute('aria-hidden','true');
  if(customImage&&validSamplePostPicture(customImage,profileImageMax)){
    const picture=Object.assign(doc.createElement('img'),{src:customImage.src,alt:'',className:'sample-avatar-upload'});
    avatar.append(picture);return avatar;
  }
  const colors=Object.hasOwn(portraits,profile.id)?portraits[profile.id]:null;
  if(!colors){avatar.textContent=profile.initials;return avatar;}
  const [background,skin,hair,shirt,style,detail]=colors;
  const svgNS='http://www.w3.org/2000/svg';
  const svg=doc.createElementNS(svgNS,'svg');
  svg.setAttribute('viewBox','0 0 44 44');
  svg.setAttribute('width','100%');
  svg.setAttribute('height','100%');
  svg.setAttribute('focusable','false');
  svg.setAttribute('data-sample-portrait',profile.id);
  const draw=(tag,attributes)=>{
    const shape=doc.createElementNS(svgNS,tag);
    for(const [name,value] of Object.entries(attributes))shape.setAttribute(name,String(value));
    svg.append(shape);
  };
  draw('rect',{width:44,height:44,rx:11,fill:background});
  draw('path',{d:'M5 41c2-8 9-12 17-12s15 4 17 12l-4 3H9z',fill:shirt});
  draw('rect',{x:18,y:26,width:8,height:8,rx:3,fill:skin});
  draw('ellipse',{cx:22,cy:21,rx:10,ry:11,fill:skin});
  draw('path',{d:style,fill:hair});
  draw('circle',{cx:18,cy:22,r:1,fill:'#292232'});
  draw('circle',{cx:26,cy:22,r:1,fill:'#292232'});
  draw('path',{d:'M20 26q2 2 4 0',fill:'none',stroke:'#69413f','stroke-linecap':'round'});
  if(profile.id==='sample-robin-art')draw('path',{d:detail,fill:'none',stroke:'#46294f','stroke-width':1.5,'stroke-linecap':'round'});
  if(profile.id==='sample-robin-walk')draw('path',{d:detail,fill:shirt});
  avatar.append(svg);
  return avatar;
}

export function sampleFriendRequestAlerts(view,contacts,allowProfile,scope){
  if(!/^[a-f0-9]{24}$/.test(scope))return [];
  return Object.values(people).flatMap(profile=>{
    if(!allowProfile(profile.id))return [];
    const row=contacts.connection(view,profile.id);
    if(row?.state!=='received')return [];
    const version=scope+'-'+row.rev;
    return [{id:'friend-request:'+profile.id+':'+version,text:profile.name+' · '+profile.interest+' sent you a sample friend request.',
      destination:'#friend-request='+profile.id+'&version='+version,label:'Review friend request'}];
  });
}
export function peopleRoute(hash){
  if(hash.startsWith('#friend-request=')){
    const parts=/^#friend-request=(sample-[a-z]+(?:-[a-z]+)?)&version=([a-f0-9]{24}-[1-9][0-9]{0,8})$/.exec(hash);
    return {kind:'friend-request',id:parts?.[1]??null,version:parts?.[2]??null};
  }
  if(hash==='#friends')return {kind:'friends'};
  if(!hash.startsWith('#profile'))return null;
  if(hash==='#profile')return {kind:'profile',id:'sample-meadow',from:'feed'};
  const collection=/^#profile=(sample-[a-z]+(?:-[a-z]+)?)(?:&from=(friends))?&tab=media&collection=([a-z-]{1,36})$/.exec(hash);
  if(collection)return {kind:'profile',id:collection[1],from:collection[2]??'feed',tab:'media',collection:collection[3]};
  const match=/^#profile=(sample-[a-z]+(?:-[a-z]+)?)(?:&from=(friends))?(?:&tab=(about|posts|media|friends|appearance))?$/.exec(hash);
  const route={kind:'profile',id:match?.[1]??null,from:match?.[2]??'feed'};
  if(match?.[3])route.tab=match[3];return route;
}
export function sampleProfileTimeline(profileId,posts){
  if(profileId!=='sample-meadow'||!Array.isArray(posts))return [];
  return posts.filter(row=>!row.groupId&&(Object.hasOwn(samplePosts,row.id)||/^sample-local-post-[1-9][0-9]*$/.test(row.id)));
}
export function sampleProfileFriends(view,id,{allowProfile,stillFriends,contacts=null}){
  if(id!=='sample-meadow'||!stillFriends)return [];
  return (contacts?['sample-robin-art','sample-robin-walk']:['sample-robin-art']).flatMap(peer=>{const friend=sampleProfile(view,peer);return friend&&stillFriends('owner',peer)&&allowProfile(peer)?[friend]:[];});
}

export function sampleProfile(view,id){
  return Object.hasOwn(samples,view)&&samples[view].includes(id)?people[id]:null;
}

export function sampleFriends(view){
  const visible=Object.hasOwn(samples,view)?samples[view].slice(1):[];
  const profiles=visible.map(id=>people[id]);
  return {friends:profiles.filter(p=>p.id==='sample-robin-art'),discover:profiles.filter(p=>p.id!=='sample-robin-art')};
}

export function renderPeople(target,view,route,{queryText="",setQuery=()=>{},friendsScope="all",setFriendsScope=()=>{},allowProfile=()=>true,stillFriends=()=>true,profileMessage=()=>null,profileActions=()=>null,ownName=people['sample-meadow'].name,profileFields=()=>null,audiencePreview=null,profileTabs=()=>({posts:[],media:[],friends:null}),contacts=null,contactChanged=()=>{},requestScope='',appearance=null,currentView=()=>view,clock='24'}={}){
  const doc=target.ownerDocument;
  const el=(tag,text,cls)=>Object.assign(doc.createElement(tag),{textContent:text,className:cls??''});
  const link=(href,label)=>Object.assign(el('a',label),{href,className:'community-back'});
  const title=(text)=>Object.assign(el('h2',text),{tabIndex:-1});
  const back=route.from==='friends'?link('#friends','Back to Friends'):link('#feed','Back to Feed');
  function friendControls(profile,{withBlock=false}={}){
    const relation=contacts?.connection(view,profile.id);if(!relation)return null;
    const box=el('div','','row');
    function button(text,action,notice,confirmText=''){
      const b=Object.assign(el('button',text),{type:'button'});
      b.onclick=()=>{
        if(!b.isConnected||currentView()!==view||!allowProfile(profile.id))return;
        if(confirmText){
          const confirmBox=el('div',''),yes=Object.assign(el('button','Confirm '+text.toLowerCase()),{type:'button'}),no=Object.assign(el('button','Cancel'),{type:'button'});
          yes.onclick=()=>{if(yes.isConnected&&currentView()===view&&allowProfile(profile.id)&&action())contactChanged(notice);};
          no.onclick=()=>{confirmBox.remove();b.hidden=false;b.focus();};
          confirmBox.append(el('p',confirmText),yes,no);box.append(confirmBox);b.hidden=true;no.focus();
        }else if(action())contactChanged(notice);
      };
      box.append(b);
    }
    const label={sent:'Pending · awaiting their response',received:'Pending · awaiting your response',friend:'Friends'}[relation.state];
    if(label)box.append(el('small',label,'sample-connection-status'));
    const act=(name,verb,notice,confirmation)=>button(name,()=>contacts.request(view,profile.id,verb,relation.rev),notice,confirmation);
    if(relation.state==='none'&&contacts.canRequest(view,profile.id))act('Add friend','send','Sample friend request sent.');
    if(relation.state==='sent')act('Cancel request','withdraw','Sample request cancelled.');
    if(relation.state==='received'){
      act('Accept request','accept','Sample friend request accepted.');
      act('Decline request','decline','Sample friend request declined.');
    }
    if(relation.state==='friend')act('Remove friend','remove','Sample friend removed. Existing messages were kept.','Remove '+profile.name+' · '+profile.interest+' from your friends?');
    if(withBlock)button('Block this person',()=>contacts.setBlock(view,profile.id,true),'Person blocked in this sample. Manage blocks in Safety.','Block '+profile.name+' · '+profile.interest+'? This also removes any friendship or pending request.');
    return box.childElementCount?box:null;
  }
  if(route.kind==='friend-request'){
    const card=el('section','','card');
    const profile=route.id&&allowProfile(route.id)?sampleProfile(view,route.id):null;
    const relation=profile?contacts?.connection(view,route.id):null;
    const current=relation?.state==='received'&&route.version===requestScope+'-'+relation.rev;
    card.append(title(current?'Friend request':'Friend request unavailable'));
    if(current){
      card.append(el('p',profile.name+' · '+profile.interest+' sent you this sample request.'));
      const actions=friendControls(profile,{withBlock:true});if(actions)card.append(actions);
    }else card.append(el('p','This request is no longer available in this view.'));
    card.append(link('#friends','Back to Friends'));target.replaceChildren(card);return;
  }
  if(route.kind==='profile'){
    const profile=allowProfile(route.id)?sampleProfile(view,route.id):null;
    if(!profile){
      const card=el('section','','card');
      card.append(title('Profile unavailable'),el('p','This profile isn’t available in this sample view.'));
      target.replaceChildren(card,back);
      return;
    }
    const ownsProfile=view==='owner'&&profile.id==='sample-meadow';
    const art=appearance?.read(view,profile.id)??null;
    if(route.tab==='appearance'){
      if(!ownsProfile||!appearance){
        const panel=el('section','','card');panel.append(title('Profile appearance unavailable'),back);target.replaceChildren(panel);return;
      }
      const panel=el('section','','card');
      panel.append(title('Profile pictures and links'),el('p','For a wide cover, try 1600 × 600. All of the photo stays visible. A square image works best for the square profile avatar.'));
      panel.append(el('p','Pictures and links are for this fictional preview only. Refreshing the page clears them.'));
      const form=el('form','','profile-builder-field');
      const draft={cover:art?.cover??null,avatar:art?.avatar??null,links:art?.links??[]};
      const status=el('p','');status.setAttribute('role','status');
      const save=Object.assign(el('button','Save profile appearance'),{type:'submit',className:'primary'});
      let reads=0;
      const here=()=>target.contains(form)&&currentView()===view;
      for(const [key,caption] of [['cover','Cover photo'],['avatar','Avatar image']]){
        const field=Object.assign(el('input',''),{id:'profile-image-'+key,type:'file',accept:'image/png,image/jpeg,image/webp'});
        const label=Object.assign(el('label',caption),{htmlFor:field.id});
        const image=Object.assign(el('img','','profile-appearance-example '+key),{alt:caption+' preview'});
        const remove=Object.assign(el('button','Remove '+caption.toLowerCase()),{type:'button'});
        const area=el('div','');area.append(image,remove);
        const show=()=>{if(draft[key])image.src=draft[key].src;else image.removeAttribute('src');area.hidden=!draft[key];};
        field.onchange=async()=>{
          const file=field.files?.[0];if(!file||!here())return;
          reads++;field.disabled=save.disabled=true;
          try{
            const next=await readBlogImage(file,profileImageMax);if(!here())return;
            if(!next){status.textContent='Choose a PNG, JPG or WebP up to 5 MB.';return;}
            const probe=Object.assign(el('img',''),{src:next.src});await probe.decode();if(!here())return;
            // Keep only decoded display pixels, not embedded camera metadata or original bytes.
            const maxSide=key==='cover'?2400:800;
            const ratio=Math.min(1,maxSide/Math.max(probe.naturalWidth,probe.naturalHeight));
            const canvas=el('canvas','');canvas.width=Math.max(1,Math.round(probe.naturalWidth*ratio));
            canvas.height=Math.max(1,Math.round(probe.naturalHeight*ratio));
            const context=canvas.getContext('2d');if(!context)throw new Error('Image conversion unavailable');
            context.drawImage(probe,0,0,canvas.width,canvas.height);
            const prepared={src:canvas.toDataURL('image/webp',.9),alt:caption};
            if(!validSamplePostPicture(prepared,profileImageMax))throw new Error('Image preview too large');
            draft[key]=prepared;show();status.textContent=caption+' ready. Nothing has been uploaded.';
          }catch{if(here())status.textContent='That picture could not be opened.';}
          finally{reads--;if(here()){field.disabled=false;save.disabled=reads>0;field.value='';}}
        };
        remove.onclick=()=>{if(here()&&!field.disabled){draft[key]=null;show();field.focus();}};
        form.append(label,field,area);show();
      }
      const links=el('div',''),add=Object.assign(el('button','Add website link'),{type:'button'});
      form.append(el('h3','Website links'),el('p','Use https:// and a short name. Visitors choose whether to open each website.'),links,add,status,save,link('#profile','Cancel'));
      const drawLinks=focus=>{
        links.replaceChildren();
        add.disabled=draft.links.length>=profileLinkLimit;
        for(const [i,row] of draft.links.entries()){
          const box=el('fieldset','');box.append(el('legend','Website '+(i+1)));
          const name=Object.assign(el('input',''),{id:'profile-website-name-'+i,maxLength:60,value:row.label});
          const url=Object.assign(el('input',''),{id:'profile-website-url-'+i,maxLength:500,value:row.url,type:'url',placeholder:'https://example.com'});
          name.oninput=()=>{row.label=name.value;};url.oninput=()=>{row.url=url.value;};
          const remove=Object.assign(el('button','Remove website '+(i+1)),{type:'button'});
          remove.onclick=()=>{if(here()){draft.links.splice(i,1);drawLinks();add.focus();}};
          box.append(Object.assign(el('label','Link name '+(i+1)),{htmlFor:name.id}),name,
            Object.assign(el('label','Website address '+(i+1)),{htmlFor:url.id}),url,remove);
          links.append(box);if(focus===i)name.focus();
        }
      };
      add.onclick=()=>{if(here()&&draft.links.length<profileLinkLimit){const i=draft.links.length;draft.links.push({label:'',url:''});drawLinks(i);}};
      form.onsubmit=event=>{
        event.preventDefault();if(!here()||reads)return;
        const valid={...draft,links:draft.links.filter(row=>row.label.trim()||row.url.trim())};
        if(!appearance.save(view,profile.id,valid)){status.textContent='Each link needs a name and a different full HTTPS address.';return;}
        doc.location.hash='#profile';
      };
      panel.append(form);target.replaceChildren(panel);drawLinks();return;
    }
    const card=el('section','','card profile');
    const banner=el('div','',art?.cover?'banner profile-full-cover':'banner');
    if(art?.cover)banner.append(Object.assign(el('img',''),{src:art.cover.src,alt:art.cover.alt}));
    const inner=el('div','','profileInner');
    const avatar=sampleAvatar(doc,profile,true,art?.avatar);
    const custom=profileFields(view,profile.id);
    inner.append(avatar,title(profile.id==='sample-meadow'?ownName:profile.name));
    // The interest is already part of this eligible fictional profile and Friends card.
    if(!custom&&profile.interest)inner.append(el('p','Interest: '+profile.interest,'sample-profile-interest'));
    if(custom&&ownsProfile){
      const actions=el('nav','','sample-profile-actions');actions.setAttribute('aria-label','Profile editing');
      const editPrivacy=link('#settings','Edit profile and privacy');editPrivacy.dataset.profileSettings='';
      actions.append(editPrivacy,link('#profile=sample-meadow&tab=appearance','Edit pictures and links'),link('#profile-builder=edit','Edit the 20 profile answers'));
      inner.append(actions);
      if(audiencePreview){
        const open=Object.assign(el('button','View my profile as'),{type:'button'});
        open.setAttribute('aria-haspopup','dialog');
        const dialog=el('dialog','');
        const dialogTitle=Object.assign(el('h3','View my profile as'),{id:'profile-audience-preview-title'});
        dialog.setAttribute('aria-labelledby',dialogTitle.id);
        const select=Object.assign(el('select',''),{id:'profile-audience-preview-role'});
        for(const [id,label] of [['member','Sample friend'],['pending','Sample subscriber'],['signedOut','Signed out']])select.add(new Option(label,id));
        const label=Object.assign(el('label','Preview as'),{htmlFor:select.id});
        const output=el('section','');output.setAttribute('aria-label','Visible profile details');output.setAttribute('aria-live','polite');
        const close=Object.assign(el('button','Close audience preview'),{type:'button'});
        const draw=()=>{
          output.replaceChildren();
          if(currentView()!==view)return;
          const visible=audiencePreview(select.value);
          if(!visible){output.append(el('p','This viewer can’t open your profile.'));return;}
          output.append(el('h4',ownName));
          const list=el('dl','');
          const fields=[['Handle',visible.fields.handle],['About',visible.fields.bio],['Town or broad area',visible.fields.town],['Interests',visible.fields.interests],
            ...visible.fields.extras.map(row=>[row.label,row.value]),['Friends list',visible.friends?'Visible to this viewer':'Private for this viewer']];
          for(const [name,value] of fields)if(value)list.append(el('dt',name),el('dd',value));
          output.append(list);
        };
        select.onchange=draw;
        open.onclick=()=>{if(currentView()===view&&open.isConnected&&!dialog.open){draw();dialog.showModal();select.focus();}};
        close.onclick=()=>dialog.close();
        dialog.onclose=()=>{output.replaceChildren();if(open.isConnected&&currentView()===view)open.focus();};
        dialog.append(dialogTitle,el('p','Read-only check of your applied About and Friends visibility. This won’t switch your account or change a setting. Posts and media keep their own audience rules.'),label,select,output,close);
        actions.append(open);inner.append(dialog);
      }
    }
    const messageLink=profileMessage(doc,view,profile.id);
    if(messageLink)inner.append(messageLink);
    const selected=route.tab??'about';
    const nav=el('nav','','sample-profile-tabs');nav.setAttribute('aria-label','Profile tabs');
    for(const [key,name] of [['about','About'],['posts','Posts'],['media','Media'],['friends','Friends']]){
      const a=link('#profile='+profile.id+(route.from==='friends'?'&from=friends':'')+'&tab='+key,name);
      if(key===selected)a.setAttribute('aria-current','page');nav.append(a);
    }
    inner.append(nav);
    if(selected==='about'){
      if(custom){
        if(custom.handle)inner.append(el('p','@'+custom.handle));
        if(custom.interests)inner.append(el('p',custom.interests));
        if(custom.town)inner.append(el('p',custom.town));
      }
      if(custom?.bio||!custom){
        const text=custom?.bio??profile.about;
        const bio=Object.assign(el('p',text),{id:'sample-profile-about'});
        inner.append(el('h3','About'),bio);
        const segments=typeof Intl.Segmenter==='function'
          ?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),part=>part.segment)
          :[...text];
        if(segments.length>180){
          let excerpt=segments.slice(0,180).join('');
          const wordEnd=excerpt.lastIndexOf(' ');
          if(wordEnd>120)excerpt=excerpt.slice(0,wordEnd);
          const toggle=Object.assign(el('button','Read more'),{type:'button'});
          toggle.setAttribute('aria-controls',bio.id);
          const show=expanded=>{
            bio.textContent=expanded?text:excerpt.trimEnd()+'…';
            toggle.textContent=expanded?'Show less':'Read more';
            toggle.setAttribute('aria-expanded',String(expanded));
          };
          show(false);
          toggle.onclick=()=>{if(currentView()===view&&target.contains(toggle))show(toggle.getAttribute('aria-expanded')!=='true');};
          inner.append(toggle);
        }
      }
      if(art?.links.length){
        const list=el('ul','','sample-profile-websites');list.setAttribute('role','list');
        for(const website of art.links){
          const item=el('li','');
          const host=new URL(website.url).hostname;
          const a=Object.assign(link(website.url,''),{target:'_blank',rel:'noopener noreferrer',referrerPolicy:'no-referrer'});
          a.append(el('span',website.label),el('small',host+' · Opens in a new tab'));
          item.append(a);list.append(item);
        }
        inner.append(el('h3','Websites'),list);
      }
      appendSampleProfileAnswers(inner,custom?.extras);
    }else{
      const data=profileTabs(profile.id);
      if(selected==='posts'){
        inner.append(el('h3','Profile posts'));
        if(!data.posts.length)inner.append(el('p','No profile posts are available in this view.'));
        for(const post of data.posts){
          const item=el('article','','card post'),byline=samplePostByline(doc,post,{name:ownName,clock,avatar:art?.avatar});
          if(byline)item.append(byline);
          if(post.text)item.append(el('p',post.text));
          if(post.image)item.append(Object.assign(el('img','','sample-post-picture'),{src:post.image.src,alt:post.image.alt,loading:'lazy'}));
          inner.append(item);
        }
      }else if(selected==='media'){
        inner.append(el('h3','Profile media'));
        const mediaHash='#profile='+profile.id+(route.from==='friends'?'&from=friends':'')+'&tab=media';
        // A curated fictional pair; rely on the same current viewer/author filter as the gallery.
        const collectionItems=profile.id==='sample-meadow'
          ? ['#photo=sample-photo-garden','#video=sample-video-garden'].map(href=>data.media.find(item=>item.href===href&&item.audience==='Community'))
          : [];
        const collectionReady=collectionItems.length===2&&collectionItems.every(Boolean);
        const collectionTitle='Community garden collection';
        const validCollection=route.collection==='community-garden'&&collectionReady;
        if(route.collection){
          inner.append(el('h4',validCollection?collectionTitle:'Collection unavailable'),link(mediaHash,'Back to profile collections'));
        }else{
          if(ownsProfile)inner.append(link('#media-mine','Add photos'),link('#videos','Add videos'),el('p','Added files stay Only me in this offline preview.'));
          const collections=el('section','','profile-gallery');collections.append(el('h4','Collections'));
          if(collectionReady){
            const opener=link(mediaHash+'&collection=community-garden',collectionTitle);
            opener.dataset.profileCollection='';collections.append(opener,el('p','A photo and a short video from the garden.'));
          }else collections.append(el('p','No collections are available in this view.'));
          inner.append(collections);
        }
        const shown=route.collection?(validCollection?collectionItems:[]):data.media;
        if(!route.collection||validCollection)for(const [kind,caption] of [['Photo','Photos'],['Video','Videos']]){
          const gallery=el('section','','profile-gallery');gallery.append(el('h4',caption));
          const grid=el('div','','profile-gallery-grid');
          const items=shown.filter(item=>item.kind===kind);
          if(!items.length)gallery.append(el('p','No '+caption.toLowerCase()+' are available in this view.'));
          for(const item of items){
            const tile=el('article','','card');
            if(item.photo){
              const image=Object.assign(el('img','','sample-post-picture'),{src:item.photo.src,alt:item.photo.alt,loading:'lazy'});
              tile.append(image);
            }
            const mediaLink=link(item.href,item.title);
            if(item.photo)mediaLink.dataset.profilePhoto='';
            if(item.kind==='Video')mediaLink.dataset.profileVideo='';
            tile.append(mediaLink,el('p',item.audience));grid.append(tile);
          }
          gallery.append(grid);inner.append(gallery);
        }
      }else{
        inner.append(el('h3','Profile friends'));
        if(!data.friends)inner.append(el('p','This friend list is private.'));
        else if(!data.friends.length)inner.append(el('p','No friends are available in this view.'));
        else{
          const list=el('ul','');
          for(const friend of data.friends){
            const row=el('li',''),a=link('#profile='+friend.id+'&from=friends','');
            a.classList.add('person');a.setAttribute('aria-label',friend.name+' · '+friend.interest);
            a.append(sampleAvatar(doc,friend),el('span',friend.name));row.append(a,el('small',friend.interest));list.append(row);
          }
          inner.append(list);
        }
      }
    }
    const relationship=friendControls(profile);if(relationship)inner.append(relationship);
    const actions=profileActions(doc,view,profile.id);
    if(actions)inner.append(actions);
    card.append(banner,inner);
    target.replaceChildren(card,back);
    return;
  }
  const page=el('section','','card group-directory');
  page.append(title('Friends'),el('p','Browse fictional people. Requests stay in this preview and never contact anyone.'));
  if(!sampleProfile(view,'sample-meadow')){
    page.append(el('p','Friends aren’t available in this sample view.'));
    target.replaceChildren(page,link('#feed','Back to Feed'));
    return;
  }
  const available=sampleFriends(view);
  const mayAct=!!contacts?.actor(view);
  const everyone=mayAct?Object.values(people).filter(p=>p.id!==contacts.actor(view)&&allowProfile(p.id)):null;
  const state=p=>contacts.connection(view,p.id)?.state;
  const friends=everyone?everyone.filter(p=>state(p)==='friend'):available.friends.filter(p=>allowProfile(p.id)&&stillFriends(view,p.id));
  const discover=everyone?everyone.filter(p=>!['friend','sent','received'].includes(state(p))):[...available.discover,...available.friends.filter(p=>!stillFriends(view,p.id))].filter(p=>allowProfile(p.id));
  let lastDismissed=null;
  const suggestionNotice=el('p','');suggestionNotice.setAttribute('role','status');suggestionNotice.hidden=true;
  const undoSuggestion=Object.assign(el('button','Undo hide suggestion'),{type:'button',hidden:true});
  const search=el('input','','');
  search.type='search';
  search.value=queryText;
  search.id='friend-search';search.maxLength=100;
  search.placeholder='Name or shared interest';
  search.setAttribute('aria-describedby','friends-results-status');
  const label=el('label','Find a person','groupFilter');
  label.htmlFor=search.id;
  const matches=el('p','');
  matches.id='friends-results-status';matches.setAttribute('role','status');
  const results=el('div','');
  const filters=el('div','','friends-scope-controls');filters.setAttribute('role','group');filters.setAttribute('aria-label','People to show');
  const scopes=[['all','All people'],['friends','Friends only'],['discover','Discover people'],...(mayAct?[['requests','Requests']]:[])];
  let scope=scopes.some(([id])=>id===friendsScope)?friendsScope:'all';
  const clear=Object.assign(el('button','Clear people search'),{type:'button'});
  const activeButtons=new Map();
  for(const [id,name] of scopes){
    const b=Object.assign(el('button',name),{type:'button'});
    b.onclick=()=>{if(currentView()!==view)return;scope=id;setFriendsScope(id);fill();};
    filters.append(b);activeButtons.set(id,b);
  }
  const fill=()=>{
    const query=search.value.trim().toLowerCase();
    const suggested=everyone?contacts.suggestions(view,discover.map(p=>p.id)):[];
    const reasons=new Map(suggested.map(row=>[row.id,row.reason]));
    const buckets=[['My Friends',friends,'friends'],['Discover',discover,'discover']];
    if(mayAct)buckets.push(['People you may know',discover.filter(p=>reasons.has(p.id)),'discover'],['Received requests',everyone.filter(p=>state(p)==='received'),'requests'],['Sent requests',everyone.filter(p=>state(p)==='sent'),'requests']);
    let total=0,received=0,sent=0;
    results.replaceChildren(...buckets.filter(row=>scope==='all'||row[2]===scope).map(([name,collection])=>{
      const area=el('section','');
      area.setAttribute('aria-label',name);
      const list=el('ul','');
      for(const p of collection.filter(p=>(p.name+' '+p.interest).toLowerCase().includes(query))){
        const row=el('li','');
        const profileLink=Object.assign(el('a','','person'),{href:'#profile='+p.id+'&from=friends'});
        profileLink.append(sampleAvatar(doc,p),el('span',p.name));
        profileLink.dataset.personOrigin=name+':'+p.id;
        profileLink.setAttribute('aria-label',p.name+' · '+p.interest);
        row.append(profileLink,el('small',p.interest));
        if(mayAct&&name==='People you may know'){
          row.append(el('p',reasons.get(p.id)));
          const hide=Object.assign(el('button','Hide suggestion'),{type:'button'});
          hide.onclick=()=>{
            if(currentView()!==view||!hide.isConnected||!allowProfile(p.id)||!contacts.dismissSuggestion(view,p.id))return;
            lastDismissed=p.id;
            suggestionNotice.hidden=false;suggestionNotice.textContent='Suggestion hidden. You can still search for this person.';
            undoSuggestion.hidden=false;fill();undoSuggestion.focus();
          };
          const add=friendControls(p);if(add)add.append(hide);row.append(add??hide);
        }else if(mayAct){
          const actions=friendControls(p,{withBlock:true});if(actions)row.append(actions);
        }
        list.append(row);
      }
      if(name==='Received requests')received=list.childElementCount;
      if(name==='Sent requests')sent=list.childElementCount;
      if(name!=='People you may know')total+=list.childElementCount;
      area.append(el('h3',name),list.childElementCount?list:el('p',query?'No matching people.':'No people to show in this sample view.'));
      return area;
    }));
    for(const [id,b] of activeButtons)b.setAttribute('aria-pressed',String(id===scope));
    clear.disabled=!search.value;
    matches.textContent=scope==='requests'?received+' received · '+sent+' sent'+(query?' matching your search.':'.'):
      total+(query?' matching ':' ')+(total===1?'person':'people')+'.';
  };
  undoSuggestion.onclick=()=>{
    if(currentView()!==view||!undoSuggestion.isConnected||!lastDismissed)return;
    const id=lastDismissed;lastDismissed=null;undoSuggestion.hidden=true;
    const restored=allowProfile(id)&&contacts.restoreSuggestion(view,id);
    fill();
    const row=restored&&[...results.querySelectorAll('[data-person-origin]')].find(a=>a.dataset.personOrigin==='People you may know:'+id);
    suggestionNotice.textContent=row?'Suggestion restored.':restored?'Suggestion restored. Your current filters still apply.':'This suggestion is no longer available in this sample view.';
    (row||search).focus();
  };
  search.addEventListener('input',()=>{setQuery(search.value);fill();});
  clear.onclick=()=>{if(currentView()!==view)return;search.value='';setQuery('');fill();search.focus();};
  fill();
  const searchRow=el('div','','friends-search-controls');searchRow.append(search,clear);
  page.append(label,searchRow,filters);
  if(mayAct){
    const settings=el('details','','friends-people-settings');
    const summary=el('summary','Suggestions and blocking');
    const toggle=Object.assign(el('input',''),{type:'checkbox',id:'friends-suggestions-toggle',checked:contacts.recommendationsEnabled(view)});
    const opt=Object.assign(el('label','Show suggestions and let others see me in suggestions'),{htmlFor:toggle.id});
    toggle.onchange=()=>{
      if(currentView()!==view||!toggle.isConnected||!contacts.setRecommendations(view,toggle.checked))return;
      contactChanged(toggle.checked?'People you may know is on for this sample.':'People you may know is off for this sample.');
      if(currentView()!==view||doc.location.hash!=='#friends')return;
      const replacement=target.querySelector('.friends-people-settings');
      if(!replacement)return;
      replacement.open=true;
      replacement.querySelector('#friends-suggestions-toggle')?.focus();
    };
    settings.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&settings.open){event.preventDefault();event.stopPropagation();settings.open=false;summary.focus();}
    });
    const flags=el('div','','friends-suggestion-option');flags.append(toggle,opt);
    settings.append(summary,flags,link('#settings',view==='member'?'Manage blocked people':'Manage blocks in Settings'));
    page.append(settings);
  }
  page.append(matches,suggestionNotice,undoSuggestion,results);
  target.replaceChildren(page,link('#feed','Back to Feed'));
}

// Display-only metadata for the four known fictional posts. All four records in
// the original fixture have one author. This never decorates connected results.
const samplePosts = Object.freeze({
  '06b4d558-a775-47f6-965d-02620ddc86f1': ['2026-12-11T19:40:00Z','Group members'],
  '5e4f7bb4-4a3a-436c-873f-4c215860556b': ['2026-12-11T18:15:00Z','Private group'],
  '9b8e0e61-9f66-4e22-b52d-5246c84b4315': ['2026-12-10T20:05:00Z','Only me'],
  'dc36a2ec-a6ad-40cf-a7ef-8d1def82b6ff': ['2026-12-10T09:30:00Z','Public']
});
const sampleDateFormat = hourCycle=>new Intl.DateTimeFormat('en-GB',{
  day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',
  hourCycle,timeZone:'UTC',timeZoneName:'short'
});

const samplePostDates={'12':sampleDateFormat('h12'),'24':sampleDateFormat('h23')};

export function samplePostByline(doc,post,{name,clock='24',avatar=null}={}){
  const metadata=Object.hasOwn(samplePosts,post.id)?samplePosts[post.id]:
    (post.samplePostedAt&&post.sampleAudience?[post.samplePostedAt,sampleProfileAudienceLabel(post.sampleAudience)]:null);
  if(!metadata)return null;
  const [posted,audience]=metadata;
  const author=people['sample-meadow'];
  const header=doc.createElement('header');
  header.className='person';
  header.dataset.samplePostByline='';
  const details=doc.createElement('div');
  const authorName=doc.createElement('strong');
  authorName.textContent=name??author.name;
  const when=doc.createElement('small');
  const time=doc.createElement('time');
  time.dateTime=posted;
  time.textContent=samplePostDates[clock].format(new Date(posted));
  when.append(time);
  const visibility=doc.createElement('small');
  visibility.textContent=audience;
  details.append(authorName,when,visibility);
  header.append(sampleAvatar(doc,author,false,avatar),details);
  return header;
}
