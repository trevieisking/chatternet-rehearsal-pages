// Fictional Welcome gate. No credentials, network handoff or account creation.
const nextPages={
  '#feed':'Feed','#feed-tag=music':'Feed','#feed-tag=media':'Feed','#feed-tag=groups':'Feed',
  '#my-group-posts':'My group posts','#feed-friends':'Friends’ posts',
  '#home':'Home','#groups':'Groups','#friends':'Friends','#events':'Events',
  '#polls':'Polls','#quizzes':'Quizzes','#blogs':'Blogs','#media':'Media','#videos':'Media',
  '#music':'Music','#music-videos':'Music','#market':'Chattermarket','#market-saved':'Chattermarket','#reports':'My Reports','#inbox':'Inbox','#inbox-unread':'Unread Inbox','#inbox-archived':'Inbox','#outbox':'Outbox'
};
const formats=[
  [/^#listing=[a-z][a-z0-9-]*(?:&option=option-[a-z0-9-]+)?(?:&from=saved)?$/,'Chattermarket'],
  [/^#group=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:&from=(?:groups|home|events|polls|my-group-posts))?$/i,'Groups'],
  [/^#inbox=sample-thread-[a-z]+(?:&from=(?:outbox|unread))?$/,'Inbox'],
  [/^#event=sample-(?:[a-z-]+|hosted-event-[1-9][0-9]*)$/,'Events'],
  [/^#poll=sample-[a-z-]+$/,'Polls'],
  [/^#blog=sample-blog-[a-z0-9-]+$/,'Blogs'],
  [/^#profile=sample-[a-z]+(?:-[a-z]+)?(?:&from=friends)?(?:&tab=(?:about|posts|media|friends))?$/,'Profiles'],
  [/^#report-post=[a-z0-9-]{1,100}(?:&from=(?:group|home))?$/,'My Reports'],
  [/^#photo=sample-photo-[a-z0-9-]+(?:&feed=(?:all|media))?$/,'Media'],
  [/^#video=sample-video-[a-z0-9-]+(?:&feed=(?:all|media|groups)|&from=(?:group|feed-groups))?$/,'Media'],
  [/^#music-video=[a-z0-9-]+(?:&feed=(?:all|music))?$/,'Music']
];
export function sampleWelcomeIntent(hash){
  if(typeof hash!=='string'||hash.length>140)return {hash:'#feed',label:'Feed'};
  if(Object.hasOwn(nextPages,hash))return {hash,label:nextPages[hash]};
  const desired=formats.find(([pattern])=>pattern.test(hash));
  return desired?{hash,label:desired[1]}:{hash:'#feed',label:'Feed'};
}
export function renderSampleWelcome(target,{signedOut,intent,continueAsMember,showSampleSignup=null}){
  const d=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const page=make('section');page.className='card community-welcome';
  const heading=Object.assign(make('h2','Welcome to Chatternet'),{tabIndex:-1});
  page.append(heading,make('p','Catch up with friends, groups, music and more in one Feed.'));
  if(signedOut){
    const cta=Object.assign(make('button','Continue as sample member'),{type:'button',className:'primary'});
    cta.onclick=continueAsMember;
    page.append(make('p','You’re signed out of the preview. Content stays hidden until you choose a fictional view.'),
      make('p','After the sample sign-in, return to '+intent.label+'.'),cta,
      make('p','This is a rehearsal. Enter no password, email address or other real account details.'));
    if(showSampleSignup){
      const signup=Object.assign(make('button','Try sample signup'),{type:'button'});
      signup.onclick=()=>{if(target.contains(page))showSampleSignup();};page.append(signup);
    }
  }else{
    page.append(make('p','You’re already in a fictional view. No real account is connected.'),
      Object.assign(make('a','Back to Feed'),{href:'#feed',className:'community-back'}));
  }
  target.replaceChildren(page);
  return heading;
}


