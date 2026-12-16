import {sampleProfileAudienceValid,sampleSelectedMembersValid} from './ctsocial-fixtures--sample-settings.mjs?v=profile-settings-return-20261216';
import {validSamplePostPicture} from './ctsocial-fixtures--sample-post-picture.mjs';
// Temporary state for the standalone demo only; no storage, backend or sync.
const initialLikes=new Set(['5e4f7bb4-4a3a-436c-873f-4c215860556b','dc36a2ec-a6ad-40cf-a7ef-8d1def82b6ff']);
export function makeSampleInteractions(views,now=()=>new Date(),mayRead=()=>true,mayReadAudience=(view,audience)=>view==='owner'||audience==='Public'){
  let next=0;
  const newPosts=[],likes=new Map(),replies=new Map(),edits=new Map(),removedPosts=new Set(),removedReplies=new Set();
  const liked=id=>likes.get(id)??initialLikes.has(id);
  function snapshot(view){
    const base=Object.hasOwn(views,view)?views[view]:null;
    if(base?.state!=='ready')return {state:'locked'};
    return {...base,posts:[...newPosts.filter(p=>mayReadAudience(view,p.sampleAudience,p.sampleSelected)).map(({sampleSelected,...p})=>({...p,...(view==='owner'?{sampleSelected:[...sampleSelected]}:{}),own:view==='owner'})),...base.posts].filter(p=>!removedPosts.has(p.id)&&mayRead(view,'sample-meadow')).map(p=>({
      ...p,...(edits.has(p.id)?{text:edits.get(p.id),sampleEdited:true}:{}),reactionCount:p.reactionCount+Number(liked(p.id))-Number(initialLikes.has(p.id)),
      comments:[...p.comments,...(replies.get(p.id)??[]).filter(r=>!removedReplies.has(r.id)).map(r=>({...r}))]
    }))};
  }
  const mayTouch=(view,id)=>view==='owner'&&snapshot(view).posts.some(p=>p.id===id);
  const mayManagePost=(view,id)=>view==='owner'&&snapshot(view).posts.some(p=>p.id===id&&p.own);
  const chooseReply=(view,postId,id)=>mayTouch(view,postId)?replies.get(postId)?.find(x=>x.id===id):null;
  function editPost(view,id,value){
    const row=mayManagePost(view,id)?snapshot(view).posts.find(p=>p.id===id):null;
    const text=typeof value==='string'?value.trim():'';
    if(!row||text.length>1000||(!text&&!row.image))return false;
    edits.set(id,text);return true;
  }
  function removePost(view,id){
    if(!mayManagePost(view,id))return false;
    removedPosts.add(id);return true;
  }
  function restorePost(view,id){return view==='owner'&&removedPosts.delete(id);}
  function editReply(view,postId,id,value){
    const row=chooseReply(view,postId,id);
    const text=typeof value==='string'?value.trim():'';
    if(!row||removedReplies.has(id)||text.length>500||(!text&&!row.image))return false;
    row.text=text;row.sampleEdited=true;return true;
  }
  function removeReply(view,postId,id){
    if(!chooseReply(view,postId,id)||removedReplies.has(id))return false;
    removedReplies.add(id);return true;
  }
  function restoreReply(view,postId,id){return !!chooseReply(view,postId,id)&&removedReplies.delete(id);}
  function publish(view,value,audience,image=null,selected=[]){
    const text=typeof value==='string'?value.trim():'';
    if(view!=='owner'||(!text&&!image)||(image&&!validSamplePostPicture(image))||text.length>1000||(!sampleProfileAudienceValid(audience)||!sampleSelectedMembersValid(selected))||newPosts.length>=50)return null;
    const id='sample-local-post-'+(++next);
    newPosts.unshift({id,groupId:null,text,...(image?{image:{...image,alt:image.alt.trim()}}:{}),own:true,reactionCount:0,comments:[],sampleAudience:audience,sampleSelected:audience==='Selected'?[...new Set(selected)]:[],samplePostedAt:now().toISOString()});
    return id;
  }
  function toggleLike(view,id){
    if(!mayTouch(view,id))return false;
    likes.set(id,!liked(id));
    return true;
  }
  function reply(view,id,value,image=null){
    const text=typeof value==='string'?value.trim():'';
    if((!text&&!image)||(image&&!validSamplePostPicture(image))||text.length>500||!mayTouch(view,id)||(replies.get(id)?.length??0)>=30)return false;
    replies.set(id,[...(replies.get(id)??[]),{id:'sample-local-reply-'+(++next),parentId:null,text,...(image?{image:{...image,alt:image.alt.trim()}}:{}),previewAuthor:'Meadow Finch'}]);
    return true;
  }
  return {snapshot,publish,liked,toggleLike,reply,mayManagePost,editPost,removePost,restorePost,editReply,removeReply,restoreReply};
}
