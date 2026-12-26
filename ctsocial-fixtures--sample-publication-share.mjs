// Offline route references. This never grants visibility or shares beyond the preview.
const previewPostKey=/^(?:sample-local-post-[1-9][0-9]*|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
export function previewSharedPost(hash){
  const route=[['#shared-post=','public'],['#shared-group-post=','group'],['#restricted-post=','restricted']].find(([prefix])=>hash.startsWith(prefix));
  if(!route)return null;
  const id=hash.slice(route[0].length);
  return {id:previewPostKey.test(id)?id:null,scope:route[1]};
}
export function previewPostIsPublic(post){
  return !!post&&!post.groupId&&(post.sampleAudience==='Public'||post.id==='dc36a2ec-a6ad-40cf-a7ef-8d1def82b6ff');
}
function shareOverlay(doc,hash,mayShare,{kind,title,notice,localOnly=false}){
  if(!mayShare())return null;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const block=make('div'),show=Object.assign(make('button','Share'),{type:'button'});show.setAttribute('aria-haspopup','dialog');show.setAttribute('aria-expanded','false');
  show.onclick=()=>{
    if(!block.isConnected||!mayShare()||block.querySelector('dialog'))return;
    const origin=doc.defaultView.location.hash,modal=make('dialog');modal.className='feed-post-overlay questionnaire-overlay sample-post-share';modal.setAttribute('aria-label',title);
    const status=make('p',notice);status.setAttribute('role','status');
    // Local fictional posts cannot be opened in another browser after reload.
    // A fixed preview item may be linked, but the recipient's current access applies.
    const reference=localOnly?hash:new URL(hash,doc.defaultView.location.href).href;
    const label=make('label',localOnly?'Preview link reference':'Share link');
    const field=Object.assign(make('input'),{type:'text',value:reference,readOnly:true});label.append(field);
    const copy=Object.assign(make('button','Copy preview reference'),{type:'button'}),close=Object.assign(make('button','Close share'),{type:'button'});
    const open=Object.assign(make('a','Open shared '+kind),{href:hash,className:'community-back'});
    const current=()=>block.isConnected&&mayShare()&&modal.open&&doc.defaultView.location.hash===origin;
    copy.onclick=async()=>{if(!current())return;
      try{await doc.defaultView.navigator.clipboard.writeText(reference);if(current())status.textContent='Link copied. It does not change access.';}
      catch{if(current()){field.focus();field.select();status.textContent='Select and copy this link. It does not change access.';}}
    };
    open.onclick=e=>{if(!current()){e.preventDefault();return;}modal.close();};
    close.onclick=()=>modal.close();
    const footer=make('div');footer.className='questionnaire-overlay-actions';footer.append(close,copy);
    modal.append(make('h2',title),label,open,status,footer);block.append(modal);
    modal.addEventListener('close',()=>{modal.remove();show.setAttribute('aria-expanded','false');if(block.isConnected&&doc.defaultView.location.hash===origin)show.focus({preventScroll:true});},{once:true});
    modal.showModal();show.setAttribute('aria-expanded','true');field.focus({preventScroll:true});field.select();
  };
  block.append(show);return block;
}
export function samplePublicationShare(doc,kind,id,mayShare){
  const valid=kind==='post'?previewPostKey.test(id):
    kind==='blog'?/^sample-blog-[a-z0-9-]+$/.test(id):
    kind==='listing'?/^local-[1-9][0-9]*$/.test(id):false;
  if(!valid)return null;
  const hash='#'+({post:'shared-post',blog:'blog',listing:'listing'}[kind])+'='+id;
  const localOnly=!(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id));
  return shareOverlay(doc,hash,mayShare,{kind,title:'Share this sample '+kind,localOnly,notice:localOnly?'This reference works in this preview session. It does not make the item public.':'Share this example link. The recipient’s access still applies.'});
}
export function sampleScopedPostShare(doc,hash,mayShare){
  if(typeof hash!=='string'||!/^#group-section=[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}&feed&sample-group-(?:post-[1-9][0-9]*|welcome-[0-9a-f-]{36}-[0-9]+)$/i.test(hash))return null;
  return shareOverlay(doc,hash,mayShare,{kind:'post',title:'Share group post',localOnly:hash.includes('&sample-group-post-'),notice:'Group members only. The link never grants membership or makes the post public.'});
}

export function sampleRestrictedPostShare(doc,scope,id,mayShare){
  if(!previewPostKey.test(id)||!['group','restricted'].includes(scope))return null;
  const hash=(scope==='group'?'#shared-group-post=':'#restricted-post=')+id;
  return shareOverlay(doc,hash,mayShare,{kind:'post',title:scope==='group'?'Share group post':'Share restricted post',localOnly:id.startsWith('sample-local-post-'),notice:scope==='group'?'Group members only. This link never grants membership or changes access.':'This link never changes the post’s audience. Only viewers who already have access can open it.'});
}
