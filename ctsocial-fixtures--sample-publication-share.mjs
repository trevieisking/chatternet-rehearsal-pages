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
  const status=make('p','');status.setAttribute('role','status');
  show.setAttribute('aria-expanded','false');
  show.onclick=()=>{
    if(!block.isConnected||!mayShare())return;
    if(block.querySelector('input'))return;
    const label=make('label','Preview link reference');
    const field=Object.assign(make('input',''),{type:'text',value:hash,readOnly:true});
    label.append(field);
    const copy=Object.assign(make('button','Copy preview reference'),{type:'button'});
    copy.onclick=async()=>{
      if(!block.isConnected||!mayShare())return;
      try{
        await doc.defaultView.navigator.clipboard.writeText(hash);
        if(block.isConnected)status.textContent='Preview reference copied. It does not change access.';
      }catch{
        if(block.isConnected){field.focus();field.select();status.textContent='Select and copy this reference. It only works inside this preview.';}
      }
    };
    block.append(label,copy,status);
    show.setAttribute('aria-expanded','true');field.focus();
    status.textContent='This reference only works inside this preview. The item’s privacy still applies.';
  };
  block.append(show);return block;
}
