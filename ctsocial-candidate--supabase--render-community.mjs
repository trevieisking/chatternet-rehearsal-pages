// Render allowlisted fields as plain text. No embedded media or user HTML.
const GROUP_ID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function groupRoute(hash){
  if(hash==='#feed'||hash===''||hash==='#community-main') return {kind:'feed'};
  if(hash==='#feed-friends')return {kind:'feed',scope:'friends'};
  if(hash==='#featured')return {kind:'feed',scope:'featured'};
  if(hash==='#my-group-posts')return {kind:'feed',scope:'joined-groups'};
  if(hash==='#groups') return {kind:'directory'};
  if(hash==='#home') return {kind:'home'};
  const match=/^#group=([^&]+)(?:&from=(groups|home|events|polls|my-group-posts))?$/.exec(hash);
  if(!match||!GROUP_ID.test(match[1]))return {kind:'unavailable'};
  return {kind:'group',id:match[1].toLowerCase(),from:match[2]||'feed'};
}

export function selectGroup(result,route){
  if(route.kind!=='group'||result.state!=='ready') return null;
  const group=result.groups.find(g=>g.id.toLowerCase()===route.id);
  return group?{group,posts:result.posts.filter(p=>p.groupId===group.id)}:null;
}

export function splitVisibleGroups(result,memberships){
  const myGroups=[],discover=[];
  if(result.state==='ready'){
    for(const group of result.groups){
      (memberships.has(group.id)?myGroups:discover).push(group);
    }
  }
  return {myGroups,discover};
}

export function latestVisiblePosts(result){
  return result.state==='ready'?result.posts.slice(0,3):[];
}

export function selectJoinedGroupFeed(result,memberships){
  if(result.state!=='ready')return result;
  const groups=result.groups.filter(group=>memberships.has(group.id));
  const visibleGroups=new Set(groups.map(group=>group.id));
  return {...result,groups,posts:result.posts.filter(post=>visibleGroups.has(post.groupId))};
}

export function rankVisibleFeaturedPosts(posts,scoreFor){
  return posts.map((post,index)=>({post,index,score:scoreFor(post)}))
    .filter(row=>Number.isSafeInteger(row.score)&&row.score>0)
    .sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,5);
}

export function sampleHomeInboxDescription(unread){
  return unread>0?unread+' unread '+(unread===1?'conversation':'conversations')+'.':'See your conversations.';
}

export function renderCommunity(target,result,{route={kind:'feed'},navigation=false,memberships=new Set(),postByline=null,postActions=null,postManage=null,mergePersonalPostActions=false,compose=null,reactionTotals=true,commentAuthor=null,groupExtras=null,feedExtras=null,feedTag=null,postPicture=null,postReport=null,postShare=null,commentActions=null,postBookmark=null,feedViews=false,homeInbox=null,homeStarter=null,feedBrowse=null,homeEvents=null,homeHyperlocal=false,featured=null,friendPosts=null,explainFeedPosts=false,postHide=null}={}){
  const doc=target.ownerDocument;
  const make=(tag,text)=>Object.assign(doc.createElement(tag),{textContent:text});
  const link=(label,href)=>Object.assign(make('a',label),{href});
  const focusHeading=(tag,text)=>Object.assign(make(tag,text),{tabIndex:-1});
  const groups=new Map(result.state==='ready'?result.groups.map(g=>[g.id,g.name]):[]);
  const groupLink=(group,origin,from='feed')=>{
    const a=link(group.name,'#group='+group.id+(from==='feed'?'':'&from='+from));
    a.dataset.groupOrigin=origin;
    return a;
  };
  if(navigation&&route.kind==='home'){
    const home=make('section','');
    home.className='community-home';
    const welcome=make('section','');
    welcome.className='card community-welcome';
    const flag=make('p','CHATTERNET HOME');
    flag.className='tag';
    welcome.append(flag,focusHeading('h2','Welcome to Chatternet'),make('p','Catch up on recent posts, return to your groups, or see what’s coming up.'));
    const shortcuts=make('nav','');
    shortcuts.className='community-shortcuts';
    shortcuts.setAttribute('aria-label','Home shortcuts');
    const items=[
      ['Open the Feed','Read the full conversation.','#feed'],
      ['Explore Groups','Find My Groups and Discover.','#groups'],
    ];
    if(result.state==='ready'){
      items.push(['Find friends','Pick up a connection or discover someone new.','#friends'],
        ['See events','Find upcoming community events.','#events']);
      if(homeHyperlocal)items.push(['Open Hyperlocal','Browse sample notices and events by area.','#hyperlocal']);
      if(homeInbox)items.push(['Open Inbox',sampleHomeInboxDescription(homeInbox.unread),'#inbox',homeInbox.launch]);
    }
    for(const [label,description,href,launch] of items){
      const tile=link('',href);
      tile.className='community-shortcut';
      const detail=make('span',description);
      if(href==='#inbox'&&homeInbox)detail.dataset.homeInboxCount='';
      tile.append(make('strong',label),detail);
      if(launch)tile.addEventListener('click',event=>{
        if(event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey)launch(tile,event);
      });
      shortcuts.append(tile);
    }
    home.append(welcome,shortcuts);
    if(homeStarter){
      const start=make('section','');start.className='card';start.setAttribute('aria-labelledby','home-start-heading');
      const title=make('h3','New here?');title.id='home-start-heading';
      const choices=make('nav','');choices.className='community-shortcuts';choices.setAttribute('aria-label','First steps');
      for(const [label,href] of [['Find a group','#groups'],['Find someone you know','#friends']]){
        const choice=link(label,href);choice.className='community-shortcut';
        choice.addEventListener('click',event=>{
          if(event.button===0&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey)homeStarter.onDone();
        });
        choices.append(choice);
      }
      const skip=Object.assign(make('button','Skip for now'),{type:'button'});
      skip.onclick=()=>{homeStarter.onDone();start.remove();shortcuts.querySelector('a')?.focus();};
      start.append(title,make('p','Choose a place to start. You can always find both pages in the menu.'),choices,skip);
      home.append(start);
    }
    const {myGroups}=splitVisibleGroups(result,memberships);
    if(result.state==='ready'&&myGroups.length){
      const section=make('section','');
      section.className='card home-joined-groups';
      const list=make('ul','');
      const names=myGroups.slice(0,3);
      for(const g of names){
        const row=make('li','');
        row.append(groupLink(g,'home-group-'+g.id,'home'));
        list.append(row);
      }
      section.append(make('h3','Your groups'),list);
      if(myGroups.length>names.length)section.append(link('See all your groups','#groups'));
      home.append(section);
    }
    if(homeEvents?.length){
      const upcoming=make('section','');
      upcoming.className='card';
      upcoming.setAttribute('aria-labelledby','home-events-heading');
      const title=make('h3','Coming up');title.id='home-events-heading';
      const list=make('ul','');
      for(const event of homeEvents){
        const item=make('li',''),entry=link(event.title,'#event='+event.id+'&from=home');
        entry.dataset.homeEvent=event.id;
        const when=Object.assign(make('time',event.when),{dateTime:event.start});
        item.append(entry,make('p',''));
        item.lastElementChild.append(when,doc.createTextNode(' · '+(event.groupName??'Community')));
        if(event.going)item.append(make('p','You’re going'));
        list.append(item);
      }
      upcoming.append(title,list,link('See all events','#events'));
      home.append(upcoming);
    }
    const latest=make('section','');
    latest.className='community-latest';
    latest.append(make('h3','Latest posts'),make('p','A quick look at up to three posts you can see.'));
    const posts=latestVisiblePosts(result);
    if(result.state!=='ready')latest.append(make('p','Posts aren’t available in this sample view.'));
    else if(!posts.length)latest.append(make('p','No posts to show.'));
    else for(const post of posts)latest.append(postCard(post,true,'home'));
    if(posts.length)latest.append(link('See all posts in the Feed','#feed'));
    home.append(latest);
    target.replaceChildren(home);
    return;
  }
  if(navigation&&route.kind==='directory'){
    const page=make('section','');
    page.append(focusHeading('h2','Groups'));
    if(result.state!=='ready'){
      page.append(make('p','Group browsing isn’t available in this sample view.'));
    }else{
      const {myGroups,discover}=splitVisibleGroups(result,memberships);
      page.append(directorySection('My Groups',myGroups,'You haven’t joined any groups in this sample view.'),
        directorySection('Discover',discover,'No other groups to discover in this sample view.'));
    }
    target.replaceChildren(page);
    return;
  }
  if(navigation&&route.kind==='shared-post'){
    const panel=make('section','');panel.className='card';
    const post=result.state==='ready'&&result.posts.find(row=>row.id===route.id);
    panel.append(focusHeading('h2',post?'Shared post':'Post unavailable'));
    if(post)panel.append(postCard(post));else panel.append(make('p','This shared post isn’t available in this sample view.'));
    panel.append(backLink('Back to Feed','#feed'));target.replaceChildren(panel);return;
  }
  if(navigation&&route.kind==='saved'){
    const page=make('section','');
    page.append(focusHeading('h2','Saved posts'),backLink('Back to Feed','#feed'));
    if(result.state!=='ready')page.append(make('p','Saved posts aren’t available in this sample view.'));
    else{
      page.append(make('p','Only you can see this sample list. Refreshing clears it.'));
      if(!result.posts.length)page.append(make('p','No saved posts to show. Save a post from Feed to find it here.'));
      else for(const post of result.posts)page.append(postCard(post,true));
    }
    target.replaceChildren(page);return;
  }
  const selection=navigation&&route.kind!=='feed'?selectGroup(result,route):null;
  if(navigation&&route.kind!=='feed'){
    const back=make('div','');
    back.className='community-returns';
    if(route.from==='groups')back.append(backLink('Back to Groups','#groups'));
    if(route.from==='home')back.append(backLink('Back to Home','#home'));
    if(route.from==='events')back.append(backLink('Back to Events','#events'));
    if(route.from==='polls')back.append(backLink('Back to Polls','#polls'));
    if(route.from==='my-group-posts')back.append(backLink('Back to My group posts','#my-group-posts'));
    back.append(backLink('Back to Feed','#feed'));
    const panel=make('section','');
    panel.className='card';
    if(!selection){
      panel.append(focusHeading('h2','Group unavailable'),make('p','This group isn’t available in this sample view.'));
      target.replaceChildren(back,panel);
      return;
    }
    panel.append(focusHeading('h2',selection.group.name),make('p',selection.group.description));
    panel.append(make('h3','Group posts'));
    for(const post of selection.posts) panel.append(postCard(post,false,'group'));
    if(!selection.posts.length)panel.append(make('p','No group posts to show.'));
    groupExtras?.(panel,selection.group);
    target.replaceChildren(back,panel);
    return;
  }
  if(result.state!=='ready'){
    target.replaceChildren(make('p',result.state==='locked'?'Sign in with an invited account.':'The community is not available.'));
    return;
  }
  const feed=make('section','');
  if(route.scope==='featured'&&featured){
    feed.append(focusHeading('h2','Featured'),feedViewNav('featured'),
      make('p','A separate view of public posts in this fictional preview. Your normal Feed order does not change.'));
    const mode=make('div','');mode.setAttribute('role','group');mode.setAttribute('aria-label','Featured ranking');mode.className='row';
    const chooseLikes=Object.assign(make('button','Most liked'),{type:'button'});
    const chooseShares=Object.assign(make('button','Most shared'),{type:'button'});
    mode.append(chooseLikes,chooseShares);
    const notice=make('p','');notice.setAttribute('role','status');
    const output=make('section','');output.setAttribute('aria-label','Featured posts');
    let sort=featured.sort;
    function draw(){
      chooseLikes.setAttribute('aria-pressed',String(sort==='likes'));
      chooseShares.setAttribute('aria-pressed',String(sort==='shares'));
      const rows=rankVisibleFeaturedPosts(result.posts.filter(featured.isPublic),
        post=>sort==='shares'?featured.sampleShares(post.id):post.reactionCount);
      notice.textContent=sort==='shares'
        ?'Showing fictional share counts. Copying a link does not count as a share.'
        :'Ranked by likes in this preview. Ties keep the existing Feed order.';
      output.replaceChildren();
      if(!rows.length)output.append(make('p',sort==='shares'?'No public preview posts have sample shares.':'No public preview posts have likes.'));
      for(const {post,score} of rows){
        const card=postCard(post,false,'featured',sort);
        if(sort==='shares')card.append(make('p',score+(score===1?' sample share':' sample shares')));
        output.append(card);
      }
    }
    chooseLikes.onclick=()=>{sort='likes';featured.setSort(sort);draw();};
    chooseShares.onclick=()=>{sort='shares';featured.setSort(sort);draw();};
    feed.append(mode,notice,output);draw();target.replaceChildren(feed);return;
  }
  if(route.scope==='friends'&&friendPosts){
    feed.append(focusHeading('h2','Friends’ posts'),feedViewNav('friends'),
      make('p','Newest posts from your friends that you can already see. Group posts stay in their own views.'));
    appendFeedPosts(feed,friendPosts(result.posts),'feed','No visible posts from friends in this sample view.');
    target.replaceChildren(feed);return;
  }
  if(route.scope==='joined-groups'){
    const joined=selectJoinedGroupFeed(result,memberships);
    feed.append(focusHeading('h2','My group posts'),make('p','Posts you can see from groups you’ve joined. This doesn’t change your Feed or group membership.'));
    if(feedViews)feed.append(feedViewNav('joined-groups'));
    appendFeedPosts(feed,joined.posts,'my-group-posts','No posts from groups you’ve joined are available in this view.');
    target.replaceChildren(feed);return;
  }
  feed.append(navigation?focusHeading('h2','Recent posts'):make('h2','Recent posts'));
  if(feedViews)feed.append(feedViewNav(feedTag?null:'all'));
  if(feedTag){feedExtras?.(feed);target.replaceChildren(feed);return;}
  if(navigation&&route.kind==='feed'){
    const shortcuts=make('nav','');
    shortcuts.className='feed-group-shortcuts';
    shortcuts.setAttribute('aria-label','Feed group shortcuts');
    const directory=link('Browse groups','#groups');
    directory.className='feed-group-directory';
    shortcuts.append(directory);
    for(const group of result.groups)shortcuts.append(groupLink(group,'directory:'+group.id));
    feed.append(shortcuts);
  }
  if(compose)feed.append(compose);
  feedExtras?.(feed);
  appendFeedPosts(feed,result.posts,'feed','No posts to show.',navigation&&route.kind==='feed');
  if(navigation&&route.kind==='feed')target.replaceChildren(feed);
  else {
    const groupList=make('ul','');
    for(const group of result.groups){
      const item=make('li','');
      const privacy={public:'Public group',private:'Private group',unlisted:'Unlisted group'}[group.privacy];
      item.append(navigation?groupLink(group,'directory:'+group.id):make('strong',group.name));
      if(privacy)item.append(make('p',privacy));
      item.append(make('p',group.description));
      groupList.append(item);
    }
    target.replaceChildren(make('h2','Groups'),groupList,feed);
  }

  function appendFeedPosts(parent, posts, from, empty, searchFirst=false){
    if(!feedBrowse){
      for(const post of posts)parent.append(postCard(post,true,from));
      if(!posts.length)parent.append(make('p',empty));
      return;
    }
    const panel=make('section','');
    panel.className='feed-search';
    panel.setAttribute('aria-label','Find posts in this feed');
    const label=Object.assign(make('label','Search this feed'),{htmlFor:'feed-post-search'});
    const input=Object.assign(make('input',''),{type:'search',id:'feed-post-search',maxLength:120,value:feedBrowse.query??''});
    input.placeholder='Post text or group name';
    input.setAttribute('aria-describedby','feed-search-status');
    const clear=Object.assign(make('button','Clear search'),{type:'button'});
    const status=make('p','');
    status.id='feed-search-status';
    status.setAttribute('role','status');
    const row=make('div','');
    row.className='feed-search-controls';
    row.append(input,clear);
    const commentControl=make('label','');
    const comments=Object.assign(make('input',''),{type:'checkbox',checked:feedBrowse.showComments?.()!==false});
    commentControl.append(comments,doc.createTextNode(' Show comment previews'));
    panel.append(label,row,commentControl,status);
    const output=make('section','');
    output.setAttribute('aria-label','Feed results');
    if(searchFirst){parent.prepend(panel);parent.append(output);}else parent.append(panel,output);
    const search=()=>{
      const query=input.value;
      feedBrowse.setQuery(query);
      const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const matching=terms.length?posts.filter(post=>{
        const haystack=[post.text??'',groups.get(post.groupId)??''].join(' ').toLowerCase();
        return terms.every(term=>haystack.includes(term));
      }):posts;
      output.replaceChildren(...matching.map(post=>postCard(post,true,from,null,terms)));
      if(!matching.length)output.append(make('p',terms.length?'No visible posts match your search.':empty));
      clear.disabled=!query;
      status.textContent=terms.length?matching.length+' matching '+(matching.length===1?'post':'posts')+'.':'Search posts already visible in this view.';
    };
    input.addEventListener('input',search);
    comments.addEventListener('change',()=>{
      feedBrowse.setShowComments?.(comments.checked);
      for(const list of output.querySelectorAll('[data-feed-comments]'))list.hidden=!comments.checked;
    });
    clear.addEventListener('click',()=>{input.value='';search();input.focus();});
    search();
  }

  function postBody(card,post,from,terms){
    const body=make('p',post.text);
    card.append(body);
    if(!feedBrowse||!['feed','my-group-posts'].includes(from))return;
    const letters=Array.from(post.text);
    if(letters.length<=360)return;
    body.id='feed-post-body-'+post.id;
    const prefix=letters.slice(0,360).join('');
    const stop=prefix.lastIndexOf(' ');
    const short=(stop>=250?prefix.slice(0,stop):prefix).trimEnd()+'…';
    let expanded=feedBrowse.isExpanded(post.id);
    const toggle=Object.assign(make('button',''),{type:'button',className:'feed-read-more'});
    toggle.setAttribute('aria-controls',body.id);
    const visibleText=(short+' '+(groups.get(post.groupId)??'')).toLowerCase();
    const foldedMatch=terms.some(term=>!visibleText.includes(term));
    const hint=foldedMatch?make('small','Your search match is further down this post.'):null;
    if(hint){hint.id=body.id+'-search-hint';hint.className='status';}
    const paint=()=>{
      body.textContent=expanded?post.text:short;
      toggle.textContent=expanded?'Show less':'Read more';
      toggle.setAttribute('aria-expanded',String(expanded));
      if(hint){
        hint.hidden=expanded;
        if(expanded)toggle.removeAttribute('aria-describedby');else toggle.setAttribute('aria-describedby',hint.id);
      }
    };
    toggle.addEventListener('click',()=>{
      expanded=!expanded;feedBrowse.setExpanded(post.id,expanded);paint();
    });
    if(hint)card.append(hint);
    card.append(toggle);paint();
  }

  function feedViewNav(selected){
    const nav=make('nav','');
    nav.className='community-returns';
    nav.setAttribute('aria-label','Feed views');
    for(const [key,label,href] of [['all','All posts','#feed'],['joined-groups','My group posts','#my-group-posts'],...(friendPosts?[['friends','Friends’ posts','#feed-friends']]:[]),...(featured?[['featured','Featured','#featured']]:[])]){
      const a=backLink(label,href);
      if(key===selected)a.setAttribute('aria-current','page');
      nav.append(a);
    }
    return nav;
  }

  function backLink(label,href){
    const a=link(label,href);
    a.className='community-back';
    return a;
  }

  function directorySection(title,rows,empty){
    const section=make('section','');
    section.className='card group-directory';
    const heading=make('h3',title);
    heading.id=title==='My Groups'?'my-groups-heading':'discover-groups-heading';
    section.setAttribute('aria-labelledby',heading.id);
    section.append(heading);
    if(!rows.length){
      section.append(make('p',empty));
      return section;
    }
    const list=make('ul','');
    for(const group of rows){
      const li=make('li','');
      li.append(groupLink(group,'groups:'+group.id,'groups'));
      const label={public:'Public group',private:'Private group',unlisted:'Unlisted group'}[group.privacy];
      if(label)li.append(make('small',label));
      li.append(make('p',group.description));
      list.append(li);
    }
    section.append(list);
    return section;
  }

  function postCard(post,showGroup=false,from='feed',rankSort=null,terms=[]){
    const card=make('article','');
    if(postActions||postBookmark)card.dataset.samplePostId=post.id;
    if(navigation)card.className='card post';
    const byline=postByline?.(doc,post);
    const bookmark=postBookmark?.(post),hide=postHide?.(post);
    // Keep the narrower Feed polish out of Home, Groups, exact shares and Saved.
    const tidy=mergePersonalPostActions&&route.kind==='feed';
    const report=postReport?.(doc,post,from);
    let disclosure=null;
    if(explainFeedPosts&&route.kind==='feed'){
      const reason=rankSort==='likes'?'This public sample post ranked among the most liked.':
        rankSort==='shares'?'This public sample post ranked among the most shared.':
        route.scope==='friends'?'This is a visible post by one of your sample friends.':
        route.scope==='joined-groups'?'This post is from a group you’ve joined.':
        post.groupId&&groups.has(post.groupId)&&memberships.has(post.groupId)?'This post is from a group you’ve joined.':
        'All posts includes posts you can already see in this preview.';
      disclosure=make('details','');
      disclosure.className='feed-post-reason';
      disclosure.append(make('summary','Why this post appears'),make('p',reason));
    }
    const extras=tidy?[bookmark,hide,report,disclosure].filter(Boolean):[];
    const manage=postManage?.(post,extras);
    if(manage){
      const head=make('div','');head.className='sample-post-head';
      if(byline)head.append(byline);
      head.append(manage);card.append(head);
    }else if(byline)card.append(byline);
    if(showGroup&&post.groupId){
      const name=groups.get(post.groupId);
      const heading=make('h3','');
      if(navigation&&name&&route.kind==='feed'){
        const source=make('div','');source.className='feed-group-source';
        const mark=make('span',Array.from(name.trim())[0]?.toUpperCase()||'G');mark.className='feed-group-mark';mark.setAttribute('aria-hidden','true');
        const label=make('small','From Groups');label.className='feed-group-label';
        source.append(mark,label,heading);card.append(source);
      }
      if(navigation&&name)heading.append(groupLink({name,id:post.groupId},from==='home'?'home:'+post.id:'post:'+post.id,from));
      else heading.textContent=name??'Group post';
      if(!heading.parentNode)card.append(heading);
    }
    if(disclosure&&(!tidy||!manage))card.append(disclosure);
    if(post.text)postBody(card,post,from,terms);
    const picture=postPicture?.(doc,post.image);
    if(picture)card.append(picture);
    if(!byline&&post.reactionCount)card.append(make('p',post.reactionCount+(post.reactionCount===1?' reaction':' reactions')));
    let visibleComments=0;
    let displayedComments;
    if(post.comments.length){
      const list=make('ul',''), parents=new Map();
      for(const comment of post.comments){
        const item=make('li','');item.append(make('span',comment.text));
        if(byline&&comment.previewAuthor)item.prepend(make('strong',(commentAuthor??comment.previewAuthor)+': '));
        if(comment.parentId===null)list.append(item);
        else{
          const parent=parents.get(comment.parentId);
          if(!parent)continue;
          if(!parent.children){parent.children=make('ul','');parent.item.append(parent.children);}
          parent.children.append(item);
        }
        const picture=postPicture?.(doc,comment.image);
        if(picture)item.append(picture);
        if(comment.sampleEdited)item.append(make('small',' · Edited'));
        const actions=commentActions?.(post,comment);if(actions)item.append(actions);
        parents.set(comment.id,{item,children:null});
        visibleComments++;
      }
      if(list.childElementCount)displayedComments=list;
    }
    if(byline){
      const reactionText=reactionTotals?post.reactionCount+(post.reactionCount===1?' reaction':' reactions')+' · ':'';
      const stats=make('small',reactionText+visibleComments+(visibleComments===1?' comment':' comments')+(post.sampleEdited?' · Edited':''));
      stats.className='status';
      card.append(stats);
    }
    const actions=postActions?.(post),share=postShare?.(doc,post);
    if(tidy&&(actions||share)){
      const row=actions??make('div','');
      row.classList.add('feed-post-actions','feed-engagement-row');
      if(share)row.append(share);
      card.append(row);
    }
    if(displayedComments){
      if(feedBrowse&&['feed','my-group-posts'].includes(from)){
        displayedComments.dataset.feedComments='';
        displayedComments.hidden=feedBrowse.showComments?.()===false;
      }
      card.append(displayedComments);
    }
    if(!tidy&&actions)card.append(actions);
    if(report&&(!tidy||!manage))card.append(report);
    if(!tidy&&share)card.append(share);
    if(!tidy||!manage){
      if(bookmark)card.append(bookmark);
      if(hide)card.append(hide);
    }
    return card;
  }
}
