// Per-view, in-memory reporting rehearsal; no real submissions.
const reportReasons=['Spam or scam','Harassment','Inappropriate content','Something else'];
const reporterStatuses={open:'Waiting for review','follow-up':'Under follow-up',dismissed:'Review closed'};
export function sampleReportsRoute(hash){
  if(hash==='#reports')return {kind:'list'};
  if(!hash.startsWith('#report-post='))return null;
  const match=/^#report-post=([a-z0-9-]{1,100})(?:&from=(group|home))?$/.exec(hash);
  return {kind:'post',id:match?.[1]??null,from:match?.[2]??null};
}
export function makeSampleReports(now=()=>new Date()){
  const byView=new Map();
  const decisions=new Map();
  const drafts=new Map();
  let draftView=null;
  const example={id:'example-report',reason:'Spam or scam',note:'Fictional example: a post looked like an unwanted promotion.'};
  let next=0;
  function postFor(view,result,id){
    if(view==='signedOut'||result?.state!=='ready'||typeof id!=='string')return null;
    const post=result.posts.find(p=>p.id===id);
    return post?.own===false?post:null;
  }
  function setDraftView(view){
    if(draftView!==view){drafts.clear();draftView=view;}
  }
  function canDraft(view,result,id){
    return view===draftView&&Boolean(postFor(view,result,id));
  }
  function pruneDrafts(view,getResult){
    setDraftView(view);
    if(!drafts.size)return;
    const result=getResult();
    for(const id of drafts.keys())if(!postFor(view,result,id))drafts.delete(id);
  }
  function readDraft(view,result,id){
    if(!canDraft(view,result,id)){if(view===draftView)drafts.delete(id);return null;}
    const found=drafts.get(id);
    return found?{...found}:null;
  }
  function writeDraft(view,result,id,reason,note){
    if(!canDraft(view,result,id)){if(view===draftView)drafts.delete(id);return 'invalid';}
    if((reason!==''&&!reportReasons.includes(reason))||typeof note!=='string'||note.length>400)return 'invalid';
    if(!reason&&!note){drafts.delete(id);return 'empty';}
    if(!drafts.has(id)&&drafts.size>=30)return 'full';
    drafts.set(id,{reason,note});
    return 'saved';
  }
  function discardDraft(view,result,id){
    if(!canDraft(view,result,id)){if(view===draftView)drafts.delete(id);return false;}
    drafts.delete(id);
    return true;
  }
  function list(view,result){
    if(view==='signedOut'||result?.state!=='ready')return [];
    return (byView.get(view)??[]).map(({postId,...row})=>({...row,reviewStatus:reporterStatuses[decisions.get(row.id)??'open']}));
  }
  function submit(view,result,id,reason,note){
    if(!postFor(view,result,id)||!reportReasons.includes(reason)||typeof note!=='string'||note.trim().length>400)return 'invalid';
    const records=byView.get(view)??[];
    if(records.some(row=>row.postId===id))return 'duplicate';
    if(records.length>=30)return 'full';
    byView.set(view,[{id:'sample-report-'+(++next),postId:id,reason,note:note.trim(),date:now().toISOString()},...records]);
    if(view===draftView)drafts.delete(id);
    return 'saved';
  }
  function reviewQueue(view){
    if(view!=='moderator')return [];
    const records=[...byView.values()].flat();
    return [...records,example].map(({id,reason,note})=>({id,reason,note,decision:decisions.get(id)??'open'}));
  }
  function review(view,id,decision){
    const target=reviewQueue(view).find(row=>row.id===id);
    if(!target)return false;
    if(target.decision==='open'? !['dismissed','follow-up'].includes(decision):decision!=='open')return false;
    decisions.set(id,decision);
    return true;
  }
  function nextExample(view,result){
    if(view==='signedOut'||result?.state!=='ready')return null;
    const alreadyReported=new Set((byView.get(view)??[]).map(row=>row.postId));
    return result.posts.find(post=>post.own===false&&!alreadyReported.has(post.id))??null;
  }
  return {postFor,list,submit,reviewQueue,review,nextExample,setDraftView,pruneDrafts,readDraft,writeDraft,discardDraft};
}
export function sampleReportLink(doc,post,from){
  const a=doc.createElement('a');
  a.textContent='Report post';
  a.className='community-back';
  const origin=from==='home'?'&from=home':from==='group'?'&from=group':'';
  a.href='#report-post='+post.id+origin;
  return a;
}
export function mountContactEmailCopy(host){
  if(!host||host.dataset.copyMounted==='true')return;
  const address=host.querySelector('[data-contact-address]');
  const feedback=host.querySelector('[data-contact-copy-feedback]');
  if(!address||!feedback)return;
  const value=address.textContent.trim();
  if(value!=='info@chatterfriendsstreambandit.co.uk')return;
  const copy=Object.assign(host.ownerDocument.createElement('button'),{type:'button',textContent:'Copy email address'});
  host.dataset.copyMounted='true';
  host.insertBefore(copy,feedback);
  let request=0;
  copy.addEventListener('click',async()=>{
    const token=++request;
    feedback.textContent='';
    let copied=false;
    try{
      const clipboard=host.ownerDocument.defaultView.navigator.clipboard;
      if(clipboard){await clipboard.writeText(value);copied=true;}
    }catch{/* The visible address is the manual fallback. */}
    if(!host.isConnected||token!==request)return;
    feedback.textContent=copied?'Email address copied.':'Couldn’t copy automatically. Select and copy the email address above.';
  });
}
function createContactEmailCopy(doc){
  const host=doc.createElement('div');host.className='contact-email-copy';
  const address=doc.createElement('span');
  address.dataset.contactAddress='';address.textContent='info@chatterfriendsstreambandit.co.uk';
  const feedback=doc.createElement('span');
  feedback.dataset.contactCopyFeedback='';feedback.setAttribute('role','status');
  host.append(address,feedback);
  mountContactEmailCopy(host);
  return host;
}
export function renderSampleReports(target,state,result,route,{view,current,go,back=null}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const heading=text=>Object.assign(make('h2',text),{tabIndex:-1});
  const link=(text,href)=>Object.assign(make('a',text),{href,className:'community-back'});
  const page=make('section');page.className='card';
  if(view==='signedOut'||result?.state!=='ready'){
    page.append(heading('Reports unavailable'),make('p','Sign in with an eligible account to report a post.'),link('Back to Feed','#feed'));
  }else if(route.kind==='list'){
    const emailGuide=make('section');emailGuide.className='card';
    emailGuide.append(make('h3','Report a real concern by email'),
      make('p','This opens a blank email draft. Include only what the team needs to understand your concern. Don’t share passwords, payment details or other people’s private messages.'),
      link('Open report email draft','mailto:info@chatterfriendsstreambandit.co.uk?subject=Chatternet%20report'),createContactEmailCopy(doc));
    emailGuide.setAttribute('aria-labelledby','report-email-heading');
    emailGuide.firstElementChild.id='report-email-heading';
    const practice=make('section');practice.className='card';
    practice.setAttribute('aria-labelledby','sample-reports-heading');
    const sampleHeading=make('h3','Sample reports');sampleHeading.id='sample-reports-heading';
    practice.append(sampleHeading,
      make('p','These are practice reports in this view only. Nothing is sent to staff, and refreshing clears them.'));
    const example=state.nextExample(view,result);
    if(example)practice.append(link('Try a sample report',sampleReportLink(doc,example).getAttribute('href')));
    const rows=state.list(view,result);
    if(!rows.length){
      practice.append(make('p','No practice reports yet. Look for Report post beneath an eligible post in the sample Feed.'),
        link('Find a sample post to report','#feed'));
    }
    else{
      const list=make('ul');list.setAttribute('aria-label','Your sample reports');list.className='sample-report-receipts';
      for(const row of rows){
        const item=make('li'),date=Object.assign(make('time',row.date.slice(0,10)),{dateTime:row.date});
        item.append(make('strong',row.reason),make('p','Status: '+row.reviewStatus),make('p','Saved in this preview · '+row.id),date);
        if(row.note)item.append(make('p',row.note));
        list.append(item);
      }
      practice.append(list);
    }
    page.append(heading('My Reports'),practice,emailGuide);
    if(rows.length)page.append(link('Back to Feed','#feed'));
  }else{
    const post=state.postFor(view,result,route.id);
    if(!post){
      page.append(heading('Report unavailable'),make('p','This post can’t be reported in this view.'),link('Back to Feed','#feed'));
    }else{
      page.append(heading('Report a post'),make('p','Choose a reason. This is a private rehearsal and does not send or remove anything.'));
      const excerpt=make('blockquote',post.text?.slice(0,160)||'This post contains a picture.');
      page.append(excerpt);
      const form=make('form');
      form.setAttribute('aria-label','Report this sample post');
      const select=Object.assign(make('select'),{id:'sample-report-reason',required:true});
      select.append(Object.assign(make('option','Choose a reason'),{value:''}));
      for(const reason of reportReasons)select.append(Object.assign(make('option',reason),{value:reason}));
      const note=Object.assign(make('textarea'),{id:'sample-report-note',rows:4,maxLength:400,placeholder:'Add a note (optional)'});
      const restored=state.readDraft(view,result,route.id);
      if(restored){select.value=restored.reason;note.value=restored.note;}
      const reasonLabel=Object.assign(make('label','Reason'),{htmlFor:select.id});
      const noteLabel=Object.assign(make('label','Note (optional)'),{htmlFor:note.id});
      const noteLimit=Object.assign(make('p'),{id:'sample-report-note-limit'});
      note.setAttribute('aria-describedby',noteLimit.id);
      const updateNoteLimit=()=>{
        const remaining=Math.max(0,note.maxLength-note.value.length);
        noteLimit.textContent=remaining+' character'+(remaining===1?'':'s')+' left';
      };
      note.addEventListener('input',updateNoteLimit);
      updateNoteLimit();
      const reviewButton=Object.assign(make('button','Review sample report'),{type:'submit',className:'primary'});
      const reviewPanel=make('section');reviewPanel.setAttribute('aria-label','Review sample report');reviewPanel.hidden=true;
      const status=make('p');status.setAttribute('role','status');
      if(restored)status.textContent='Unfinished report restored.';
      const lifecycle=make('p','Drafts stay in this tab until you save, discard, switch sample views or refresh.');
      const discard=Object.assign(make('button','Discard draft'),{type:'button',disabled:!restored});
      const fullHint='This tab already has 30 unfinished reports. Save or discard one before leaving this form to keep these details.';
      const remember=()=>{
        if(!target.contains(form)||form.hidden)return;
        const live=current();
        if(live.view!==view)return;
        const write=state.writeDraft(view,live.result,route.id,select.value,note.value);
        discard.disabled=!select.value&&!note.value;
        if(write==='full')status.textContent=fullHint;
        else if(status.textContent===fullHint)status.textContent='';
      };
      select.addEventListener('change',remember);
      note.addEventListener('input',remember);
      discard.onclick=()=>{
        if(!target.contains(form)||form.hidden)return;
        const live=current();
        if(live.view!==view||!state.discardDraft(view,live.result,route.id))return;
        select.value='';note.value='';discard.disabled=true;
        updateNoteLimit();status.textContent='Draft discarded.';note.focus();
      };
      form.append(reasonLabel,select,noteLabel,note,noteLimit,lifecycle,reviewButton,discard);
      form.onsubmit=e=>{
        e.preventDefault();
        if(!target.contains(form)||form.hidden)return;
        const live=current(),selected=live.view===view?state.postFor(view,live.result,route.id):null;
        if(!selected||!reportReasons.includes(select.value)||note.value.trim().length>400){
          status.textContent='This report can’t be reviewed in this view.';return;
        }
        remember();
        const draft={reason:select.value,note:note.value.trim()};
        const reviewTitle=Object.assign(make('h3','Review sample report'),{tabIndex:-1});
        const reference=make('blockquote',selected.text?.slice(0,160)||'This post contains a picture.');
        const edit=Object.assign(make('button','Edit report details'),{type:'button'});
        const save=Object.assign(make('button','Save sample report'),{type:'button',className:'primary'});
        if(status.textContent!==fullHint)status.textContent='';
        reviewPanel.replaceChildren(reviewTitle,
          make('p','Only this post’s reference, your reason and your note will be saved in this preview. Comments and attachments are not included. Nothing is sent or blocked.'),
          make('h4','Selected post'),reference,
          make('p','Reason: '+draft.reason),make('p',draft.note?'Note: '+draft.note:'No note added.'),edit,save);
        form.hidden=true;excerpt.hidden=true;reviewPanel.hidden=false;reviewTitle.focus();
        edit.onclick=()=>{
          if(!target.contains(reviewPanel)||current().view!==view)return;
          reviewPanel.hidden=true;reviewPanel.replaceChildren();excerpt.hidden=false;form.hidden=false;if(status.textContent!==fullHint)status.textContent='';note.focus();
        };
        save.onclick=()=>{
          if(!target.contains(save)||reviewPanel.hidden)return;
          const confirmed=current();
          if(confirmed.view!==view)return;
          const saved=state.submit(view,confirmed.result,route.id,draft.reason,draft.note);
          if(saved==='saved'){save.disabled=true;go('#reports');}
          else if(saved==='duplicate')status.textContent='You already saved a report for this post.';
          else if(saved==='full')status.textContent='This preview is full. Refresh to start again.';
          else status.textContent='This report can’t be saved in this view.';
        };
      };
      page.append(form,reviewPanel,status,link('My Reports','#reports'));
      if(back)page.append(link(back.label,back.origin));
      else if(route.from==='home')page.append(link('Back to Home','#home'));
      else if(route.from==='group'&&post.groupId)page.append(link('Back to Group','#group='+post.groupId+'&from=groups'));
      else page.append(link('Back to Feed','#feed'));
    }
  }
  target.replaceChildren(page);
}
