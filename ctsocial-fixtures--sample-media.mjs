import {samplePhotoEditor,samplePhotoEditorRoute} from './ctsocial-fixtures--sample-photo-editor.mjs?v=my-photos-v1-20261216';
import {readBlogImage,blogImageMax} from './ctsocial-fixtures--sample-blogs.mjs?v=blogs-20261215';
import {sampleMediaArt} from './ctsocial-fixtures--sample-media-art.mjs';

const photoSeeds=[
  {id:'sample-photo-garden',title:'Purple flowers by the garden path',src:sampleMediaArt['sample-photo-garden'],alt:'Purple flowers beside a pale path and green hills.',authorId:'sample-meadow',groupId:null},
  {id:'sample-photo-night',title:'Lanterns at Night Watch',src:sampleMediaArt['sample-photo-night'],alt:'An illustrated moonlit path with four glowing lanterns.',authorId:'sample-robin-walk',groupId:'44444444-4444-4444-8444-444444444444'}
];
export function sampleMediaRoute(hash){
  if(hash==='#media'||hash==='#media-mine')return {kind:'media',mine:hash.endsWith('-mine')};
  if(!hash.startsWith('#photo='))return null;
  const match=/^#photo=(sample-photo-[a-z0-9-]+)(&from=mine)?$/.exec(hash);
  return {kind:'photo',id:match?.[1]??null,mine:!!match?.[2]};
}
export function makeSampleMedia({blogs,canReadAuthor=()=>true}={}){
  const local=[];
  let next=0;
  function list(view,result,mine=false){
    if(result?.state!=='ready')return [];
    const groups=new Map(result.groups.map(g=>[g.id,g.name]));
    const seeds=photoSeeds.filter(photo=>(!photo.groupId||groups.has(photo.groupId))&&canReadAuthor(view,photo.authorId))
      .map(photo=>({...photo,scope:photo.groupId?groups.get(photo.groupId):'Community'}));
    const fromBlogs=blogs?.list(view,result).flatMap(blog=>blog.images.map((image,index)=>({
      ...image,id:'sample-photo-'+blog.id.slice('sample-'.length)+'-'+(index+1),
      title:blog.title,authorId:blog.authorId,storyId:blog.id,scope:blog.groupName??(blog.audience==='Only me'?'Only me':'Community')
    })))??[];
    const rows=[...(view==='owner'?local:[]),...fromBlogs,...seeds];
    return rows.filter(p=>!mine||(view==='owner'&&p.authorId==='sample-meadow')).map(p=>({...p}));
  }
  return {
    list,
    canAdd(view){return view==='owner'&&local.length<12;},
    async add(view,file,title,alt,stillHere=()=>true){
      if(view!=='owner'||local.length>=12||typeof title!=='string'||!title.trim()||title.length>96||typeof alt!=='string'||!alt.trim()||alt.length>160)return null;
      const image=await readBlogImage(file);
      if(!image||!stillHere()||local.length>=12)return null;
      const id='sample-photo-local-'+(++next);
      local.unshift({id,src:image.src,title:title.trim(),alt:alt.trim(),authorId:'sample-meadow',scope:'Only me'});
      return id;
    }
  };
}

export function sampleMediaTabs(doc,active){
  const nav=doc.createElement('nav');nav.setAttribute('aria-label','Media sections');
  for(const [id,label,href] of [['photos','Photos','#media'],['videos','Videos','#videos']]){
    const tab=Object.assign(doc.createElement('a'),{href,textContent:label,className:'community-back'});
    if(id===active)tab.setAttribute('aria-current','page');
    nav.append(tab);
  }
  return nav;
}

export function sampleMediaSearch(doc,name,browse,draw){
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const controls=make('div');controls.className='profile-builder-field';
  const search=Object.assign(make('input'),{id:'find-sample-'+name,type:'search',maxLength:120,value:browse.query});
  const label=Object.assign(make('label','Find a '+name),{htmlFor:search.id});
  const clear=Object.assign(make('button','Clear '+name+' search'),{type:'button'});
  const count=make('p');count.setAttribute('role','status');
  const update=()=>{browse.query=search.value;const n=draw(search.value.trim().toLocaleLowerCase('en-GB'));count.textContent=n+' '+name+(n===1?'':'s')+' shown.';clear.disabled=!search.value;};
  search.oninput=update;
  clear.onclick=()=>{search.value='';update();search.focus();};
  controls.append(label,search,clear,count);
  update();
  return controls;
}

export function renderSampleMedia(target,state,result,route,{view,go,authorFor,lastPhoto=null,remember=()=>{},currentView=()=>view,feedBack=null,profileBack=null,browse={query:''}}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const head=text=>Object.assign(make('h2',text),{tabIndex:-1});
  const link=(text,href)=>Object.assign(make('a',text),{href,className:'community-back'});
  let focus=null;
  const rows=state.list(view,result,route.mine),suffix=route.mine?'&from=mine':'';
  const photo=route.kind==='photo'?rows.find(p=>p.id===route.id):null;
  const h=make(photo?'dialog':'section');h.className=photo?'sample-photo-viewer':'card';
  const matches=(p,query)=>[p.title,p.alt,p.scope].some(text=>text?.toLocaleLowerCase('en-GB').includes(query));
  function photoLink(label,id){
    const a=link(label,'#photo='+id+suffix);
    a.addEventListener('click',()=>remember(id));
    return a;
  }
  function picture(p,lazy=false){
    const img=Object.assign(make('img'),{src:p.src,alt:p.alt,className:'blog-story-image'});
    if(lazy)img.loading='lazy';
    return img;
  }
  if(route.kind==='photo'){
    const fromProfile=photo&&profileBack?.authorId===photo.authorId&&!photo.groupId&&['Community','Only me'].includes(photo.scope);
    const title=head(photo?.title??'Photo unavailable');
    const backHash=fromProfile?profileBack.profileHash:route.mine?'#media-mine':'#media';
    const closeHash=fromProfile?backHash:feedBack??backHash;
    const closePhoto=()=>{if(target.contains(h)&&currentView()===view)go(closeHash);};
    if(photo){
      title.id='sample-photo-viewer-title';
      h.setAttribute('aria-labelledby',title.id);
      const bar=make('div');bar.className='sample-photo-header';
      const close=Object.assign(make('button','Close photo'),{type:'button'});
      close.onclick=closePhoto;
      bar.append(title,close);h.append(bar);
      h.addEventListener('cancel',event=>{event.preventDefault();closePhoto();});
    }else h.append(title,sampleMediaTabs(doc,'photos'));
    if(!photo)h.append(make('p','This photo isn’t available in this sample view.'));
    else{
      const stage=make('div');stage.className='sample-photo-stage';stage.append(picture(photo));
      const details=make('details');
      details.append(make('summary','Photo details'),make('p',authorFor(photo.authorId)+' · '+photo.scope),make('p',photo.alt));
      if(photo.storyId)details.append(link('Read the original sample blog','#blog='+photo.storyId));
      h.append(stage);
      if(view==='owner'&&route.mine&&photo.id==='sample-photo-garden'&&
        photo.src===sampleMediaArt['sample-photo-garden']&&!fromProfile&&!feedBack&&
        doc.location.hash===samplePhotoEditorRoute){
        h.append(samplePhotoEditor(h,stage,{src:photo.src,alt:photo.alt,
          authorised:()=>target.contains(h)&&currentView()==='owner'&&doc.location.hash===samplePhotoEditorRoute}));
      }
      h.append(details);
      if(!fromProfile){
        const query=String(browse.query??'').trim().toLocaleLowerCase('en-GB');
        const inSearch=Boolean(query&&lastPhoto===photo.id&&matches(photo,query));
        const siblings=inSearch?rows.filter(row=>matches(row,query)):rows;
        const i=siblings.findIndex(row=>row.id===photo.id);
        h.append(make('p','Photo '+(i+1)+' of '+siblings.length+(inSearch?' in your search':'')+'.'));
        const buttons=make('nav');buttons.setAttribute('aria-label','Browse photos');
        if(i>0)buttons.append(photoLink('Previous photo',siblings[i-1].id));
        if(i+1<siblings.length)buttons.append(photoLink('Next photo',siblings[i+1].id));
        if(buttons.childElementCount)h.append(buttons);
      }
    }
    if(photo&&!fromProfile)h.append(sampleMediaTabs(doc,'photos'));
    h.append(link(fromProfile?'Back to profile media':'Back to Media',backHash));
    if(!photo)h.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      if(!target.contains(h)||currentView()!==view||doc.querySelector('dialog[open]'))return;
      event.preventDefault();
      go(backHash);
    });
  }else{
    h.append(head('Media'),sampleMediaTabs(doc,'photos'),make('p','Browse the sample photo gallery. Nothing is uploaded.'));
    if(result.state!=='ready')h.append(make('p','Media is unavailable in this sample view.'));
    else{
      if(view==='owner'){
        const filters=make('nav');filters.setAttribute('aria-label','Photo filters');
        const all=link('All photos','#media'),mine=link('My photos','#media-mine');
        (route.mine?mine:all).setAttribute('aria-current','page');
        filters.append(all,mine);h.append(filters);
      }
      const list=make('div');
      function draw(query){
        list.replaceChildren();
        const filtered=rows.filter(p=>matches(p,query));
        if(!filtered.length)list.append(make('p','No matching photos.'));
        for(const p of filtered){
          const figure=make('figure');figure.className='card';
          const caption=make('figcaption');
          const entry=photoLink(p.title,p.id);
          if(lastPhoto===p.id)focus=entry;
          entry.setAttribute('aria-label',p.title);
          entry.classList.add('sample-photo-thumbnail');
          entry.prepend(picture(p,true));
          caption.append(entry,make('p',p.scope));figure.append(caption);list.append(figure);
        }
        return filtered.length;
      }
      h.append(sampleMediaSearch(doc,'photo',browse,draw),list);
      if(state.canAdd(view)){
        const add=make('form');
        const title=Object.assign(make('input'),{id:'sample-photo-title',placeholder:'Photo title',maxLength:96,required:true});
        const alt=Object.assign(make('textarea'),{id:'sample-photo-description',placeholder:'Photo description',maxLength:160,required:true,rows:5,className:'media-description-field'});
        title.setAttribute('aria-label',title.placeholder);alt.setAttribute('aria-label',alt.placeholder);
        const file=Object.assign(make('input'),{type:'file',id:'sample-photo-file',accept:'image/png,image/jpeg,image/webp',required:true});
        const submit=Object.assign(make('button','Add private sample photo'),{type:'submit',className:'primary'});
        const label=(name,control)=>Object.assign(make('label',name),{htmlFor:control.id});
        const notice=make('p');notice.setAttribute('role','status');
        add.append(make('h3','Add a photo'),make('p','Only you can see photos added here. PNG, JPG or WebP, up to 2 MB each. Refresh clears them.'),
          title,alt,
          label('Choose photo file',file),file,submit,notice);
        add.addEventListener('submit',async event=>{
          event.preventDefault();
          if(submit.disabled)return;
          submit.disabled=true;
          const fileChoice=file.files?.[0];
          try{
            const sizeOkay=fileChoice&&fileChoice.size<=blogImageMax;
            const stillHere=()=>target.contains(add)&&currentView()===view;
            const id=sizeOkay?await state.add(view,fileChoice,title.value,alt.value,stillHere):null;
            if(!stillHere())return;
            if(id){remember(id);go('#photo='+id+'&from=mine');}
            else notice.textContent='Use a title and description and choose a PNG, JPG or WebP image up to 2 MB.';
          }catch{
            if(target.contains(add))notice.textContent='That image couldn’t be read.';
          }finally{submit.disabled=false;}
        });
        h.append(add);
      }
    }
  }
  h.append(link('Back to Feed',feedBack??'#feed'));
  target.replaceChildren(h);
  if(photo){
    h.showModal();
    h.querySelector('h2').focus({preventScroll:true});
  }
  return focus;
}
