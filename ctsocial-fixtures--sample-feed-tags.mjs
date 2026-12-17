const tags=[['all','All'],['music','Music'],['media','Media'],['groups','Groups'],['dating','Dating']];
export function sampleFeedTag(hash){
  if(!hash.startsWith('#feed-tag='))return null;
  const id=hash.slice('#feed-tag='.length);
  return tags.some(([key])=>key===id)&&id!=='all'?id:null;
}
export function sampleFeedHref(selected){
  return ['music','media','groups','dating'].includes(selected)?'#feed-tag='+selected:'#feed';
}
export function sampleFeedItemOrigin(hash){
  const match=/^(#(music-video|photo|video)=[a-z0-9-]+)&feed=(all|music|media|groups)$/.exec(hash);
  if(!match)return null;
  const [,item,kind,filter]=match;
  const allowed=filter==='all'||(kind==='music-video'&&filter==='music')||
    ((kind==='photo'||kind==='video')&&filter==='media')||(kind==='video'&&filter==='groups');
  return allowed?{item,feed:sampleFeedHref(filter)}:null;
}
export function appendSampleFeedTags(feed,{selected='all',music,media,groups=[]}){
  const doc=feed.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const group=make('section');group.className='card';
  const nav=make('nav');nav.className='sample-feed-tags';nav.setAttribute('aria-label','Feed tags');
  for(const [id,label] of tags){
    const a=Object.assign(make('a',label),{href:sampleFeedHref(id),className:'community-back'});
    if(id===selected)a.setAttribute('aria-current','page');
    nav.append(a);
  }
  group.append(make('h3','Feed tags'),nav);
  function addSection(title,items){
    group.append(make('h4',title));
    if(!items.length){group.append(make('p','No community items in this tag yet.'));return;}
    const list=make('ul');list.className='feed-media-cards';list.setAttribute('role','list');
    for(const item of items){
      const li=make('li');
      const href=item.href+'&feed='+selected;
      const anchor=Object.assign(make('a',item.title),{href});
      anchor.dataset.feedItemHref=href;
      const heading=make('h5');heading.append(anchor);
      const source=make('small',item.label);
      li.append(heading,source);
      const description=item.description?.trim();
      if(description){
        const chars=Array.from(description);
        if(chars.length<=120)li.append(make('p',description));
        else{
          const fold=make('details'),summary=make('summary','Read more');
          summary.setAttribute('aria-label','Read more about '+item.title);
          const teaser=make('p',chars.slice(0,116).join('').replace(/\s+\S*$/u,'')+'…');
          fold.addEventListener('toggle',()=>{
            teaser.hidden=fold.open;
            summary.textContent=fold.open?'Show less':'Read more';
            summary.setAttribute('aria-label',(fold.open?'Show less about ':'Read more about ')+item.title);
          });
          fold.append(summary,make('p',description));
          li.append(teaser,fold);
        }
      }
      list.append(li);
    }
    group.append(list);
  }
  if(selected==='all'||selected==='music')addSection('Music Videos',music);
  if(selected==='all'||selected==='media')addSection('Media',media);
  if(selected==='groups'||(selected==='all'&&groups.length))addSection('Group videos',groups);
  if(selected==='dating')group.append(make('h4','Dating'),make('p','Dating isn’t open in this preview.'),
    Object.assign(make('a','Open private Dating preview'),{href:'#dating',className:'community-back'}));
  feed.append(group);
}
