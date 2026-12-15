// Fictional, per-viewer references only. Nothing is sent or persisted.
export function makeSampleSavedPosts(readAuthorizedFeed){
  const byViewer=new Map([['owner',new Set()],['member',new Set()]]);
  const allowed=view=>byViewer.has(view);
  function current(view){
    const visible=new Map(), ambiguous=new Set();
    if(!allowed(view))return visible;
    const feed=readAuthorizedFeed(view);
    if(feed?.state!=='ready'||!Array.isArray(feed.posts))return visible;
    for(const post of feed.posts){
      if(typeof post?.id!=='string'||!post.id||ambiguous.has(post.id))continue;
      if(visible.has(post.id)){visible.delete(post.id);ambiguous.add(post.id);}
      else visible.set(post.id,post);
    }
    return visible;
  }
  function toggle(view,id){
    const own=byViewer.get(view);
    if(!own||!current(view).has(id))return null;
    if(own.delete(id))return 'removed';
    own.add(id);
    return 'saved';
  }
  function visible(view){
    if(!allowed(view))return [];
    const posts=current(view);
    return [...byViewer.get(view)].reverse().flatMap(id=>posts.has(id)?[posts.get(id)]:[]);
  }
  return {allowed,toggle,visible};
}
