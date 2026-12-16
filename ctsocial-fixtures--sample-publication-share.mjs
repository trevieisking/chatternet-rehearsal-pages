// Offline route references. This never grants visibility or shares beyond the preview.
const previewPostKey=/^(?:sample-local-post-[1-9][0-9]*|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
export function previewSharedPost(hash){
  if(!hash.startsWith('#shared-post='))return null;
  const id=hash.slice('#shared-post='.length);
  return {id:previewPostKey.test(id)?id:null};
}
export function previewPostIsPublic(post){
  return !!post&&!post.groupId&&(post.sampleAudience==='Public'||post.id==='dc36a2ec-a6ad-40cf-a7ef-8d1def82b6ff');
}
export function samplePublicationShare(doc,kind,id,mayShare){
  const valid=kind==='post'?previewPostKey.test(id):
    kind==='blog'?/^sample-blog-[a-z0-9-]+$/.test(id):
    kind==='listing'?/^local-[1-9][0-9]*$/.test(id):false;
  if(!valid||!mayShare())return null;
  const hash='#'+({post:'shared-post',blog:'blog',listing:'listing'}[kind])+'='+id;
  const make=(tag,text)=>Object.assign(doc.createElement(tag),{textContent:text});
  const block=make('div','');
  const show=Object.assign(make('button','Share'),{type:'button'});
  const overlay=kind==='post';
  if(overlay)show.setAttribute('aria-haspopup','dialog');
  show.setAttribute('aria-expanded','false');
  show.onclick=()=>{
    if(!block.isConnected||!mayShare()||block.querySelector('input'))return;
    const status=make('p','This reference only works inside this preview. The item’s privacy still applies.');
    status.setAttribute('role','status');
    const label=make('label','Preview link reference');
    const field=Object.assign(make('input',''),{type:'text',value:hash,readOnly:true});
    label.append(field);
    const copy=Object.assign(make('button','Copy preview reference'),{type:'button'});
    const origin=doc.defaultView.location.hash;
    const modal=overlay?make('dialog',''):null;
    const current=()=>block.isConnected&&mayShare()&&(!modal||(modal.open&&doc.defaultView.location.hash===origin));
    copy.onclick=async()=>{
      if(!current())return;
      try{
        await doc.defaultView.navigator.clipboard.writeText(hash);
        if(current())status.textContent='Preview reference copied. It does not change access.';
      }catch{
        if(current()){field.focus();field.select();status.textContent='Select and copy this reference. It only works inside this preview.';}
      }
    };
    if(modal){
      modal.className='feed-post-overlay sample-post-share';
      modal.setAttribute('aria-label','Share this sample post');
      const title=make('h3','Share this sample post');
      const close=Object.assign(make('button','Close share'),{type:'button'});
      close.onclick=()=>modal.close();
      modal.append(title,label,copy,close,status);block.append(modal);
      modal.addEventListener('close',()=>{
        modal.remove();show.setAttribute('aria-expanded','false');
        if(block.isConnected&&doc.defaultView.location.hash===origin)show.focus({preventScroll:true});
      },{once:true});
      modal.showModal();
    }else block.append(label,copy,status);
    show.setAttribute('aria-expanded','true');field.focus({preventScroll:true});
  };
  block.append(show);return block;
}
