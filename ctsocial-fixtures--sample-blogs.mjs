// Fictional long-form reading and writing. No persistence or external publication.
const blogSeeds=[
  {id:'sample-blog-garden',title:'A little colour for the community garden',authorId:'sample-meadow',groupId:null,audience:'Public',date:'2026-12-10T10:00:00Z',text:'The winter planters looked bare, so we tried purple heather beside the path.\n\nNext time we will leave a small spot for the herbs people bring along.'},
  {id:'sample-blog-seeds',title:'Making a small seed swap feel welcoming',authorId:'sample-meadow',groupId:null,audience:'Public',date:'2026-12-09T19:00:00Z',text:'Bring a few clearly labelled envelopes and leave room for people who come without seeds. Sharing growing tips is part of the fun.'},
  {id:'sample-blog-games',title:'Three ways to welcome a new player',authorId:'sample-robin-art',groupId:'55555555-5555-4555-8555-555555555555',audience:'Group',date:'2026-12-09T18:30:00Z',text:'Explain the first turn, lend a spare controller and give everyone a chance to choose the next game.\n\nA friendly welcome matters more than keeping score.'},
  {id:'sample-blog-lanterns',title:'Lanterns on the Night Watch trail',authorId:'sample-robin-walk',groupId:'44444444-4444-4444-8444-444444444444',audience:'Group',date:'2026-12-08T17:45:00Z',text:'Our fictional winter walk starts at the big gate. The quieter trail is the best place to look for lanterns through the trees.'}
];
const blogAudiences=['Public','Only me'];
const blogText=v=>typeof v==='string'?v.trim():'';
export const blogAttachmentLimit=3;
export const blogImageMax=2*1024*1024;
const emptyBlogDraft=()=>({title:'',text:'',audience:'Only me',images:[],links:[]});
const copyDraft=v=>({...v,images:(v.images??[]).map(i=>({...i})),links:(v.links??[]).map(l=>({...l}))});

function blogImageType(bytes){
  if([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(bytes.length>=16&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&
     String.fromCharCode(...bytes.slice(8,12))==='WEBP'&&
     ['VP8 ','VP8L','VP8X'].includes(String.fromCharCode(...bytes.slice(12,16))))return 'image/webp';
  return null;
}
export async function readBlogImage(file,maxBytes=blogImageMax){
  if(!file||!Number.isInteger(file.size)||file.size<=0||file.size>maxBytes)return null;
  const bytes=new Uint8Array(await file.arrayBuffer()),type=blogImageType(bytes);
  if(!type||bytes.length!==file.size||bytes.length>maxBytes)return null;
  const parts=[];
  for(let i=0;i<bytes.length;i+=8192)parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
  return {src:'data:'+type+';base64,'+btoa(parts.join('')),alt:''};
}

export function blogLinkAddress(value){
  const address=blogText(value);
  if(address.length>2048||!/^https?:\/\//i.test(address)||/[\s\\]/u.test(address))return null;
  try{
    const url=new URL(address);
    return url.hostname&&!url.username&&!url.password?url.href:null;
  }catch{return null;}
}
function validBlogImage(image){
  if(typeof image?.src!=='string'||image.src.length>Math.ceil(blogImageMax/3)*4+30||
     typeof image.alt!=='string'||image.alt.length>160)return false;
  const match=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.src);
  if(!match||Math.floor(match[2].length*3/4)-(match[2].match(/=+$/)?.[0].length??0)>blogImageMax)return false;
  try{
    return blogImageType(Uint8Array.from(atob(match[2].slice(0,24)),c=>c.charCodeAt(0)))===match[1];
  }catch{return false;}
}

export function sampleBlogsRoute(hash){
  if(hash==='#blogs')return {kind:'blogs'};
  if(hash==='#vlogs')return {kind:'blogs',vlogs:true};
  if(hash.startsWith('#vlog=')){
    const id=hash.slice('#vlog='.length);
    return {kind:'blog',vlogs:true,id:/^sample-blog-[a-z0-9-]+$/.test(id)?id:null};
  }
  if(hash==='#blog-write'||hash==='#blog-preview')return {kind:hash.slice(1)};
  if(!hash.startsWith('#blog='))return null;
  const id=hash.slice('#blog='.length);
  return {kind:'blog',id:/^sample-blog-[a-z0-9-]+$/.test(id)?id:null};
}

export function makeSampleBlogs({now=()=>new Date(),canReadAuthor=()=>true}={}){
  const stories=[],readingLists=new Map();
  const canBookmark=view=>['owner','member'].includes(view);
  let draft=emptyBlogDraft(),savedPreview=null,next=0;
  function list(view,result,query=''){
    if(result?.state!=='ready')return [];
    const groups=new Map(result.groups.map(g=>[g.id,g.name]));
    const q=blogText(query).toLowerCase();
    return [...stories,...blogSeeds].flatMap(b=>
      (!b.groupId||groups.has(b.groupId))&&(b.audience!=='Only me'||view==='owner')&&
      canReadAuthor(view,b.authorId)&&(!q||(b.title+' '+b.text).toLowerCase().includes(q))?
        [{...copyDraft(b),groupName:groups.get(b.groupId)??null}]:[]);
  }
  function save(view,values){
    if(view!=='owner'||!values||!blogAudiences.includes(values.audience))return false;
    if(typeof values.title!=='string'||typeof values.text!=='string'||values.title.length>96||values.text.length>3000)return false;
    const images=values.images??[],links=values.links??[];
    if(!Array.isArray(images)||images.length>blogAttachmentLimit||!images.every(validBlogImage))return false;
    if(!Array.isArray(links)||links.length>blogAttachmentLimit||!links.every(l=>typeof l?.label==='string'&&l.label.length<=100&&typeof l?.url==='string'&&l.url.length<=2048))return false;
    draft=copyDraft({title:values.title,text:values.text,audience:values.audience,images,links});
    savedPreview=null;
    return true;
  }
  function review(view){
    if(view!=='owner'||!blogText(draft.title)||!blogText(draft.text))return false;
    if(draft.images.some(i=>!blogText(i.alt))||draft.links.some(l=>!blogText(l.label)||!blogLinkAddress(l.url)))return false;
    savedPreview=copyDraft({...draft,title:blogText(draft.title),text:blogText(draft.text),
      images:draft.images.map(i=>({...i,alt:blogText(i.alt)})),
      links:draft.links.map(l=>({label:blogText(l.label),url:blogLinkAddress(l.url)}))});
    return true;
  }
  function publish(view){
    if(view!=='owner'||!savedPreview||stories.length>=20)return null;
    const id='sample-blog-local-'+(++next);
    stories.unshift({...savedPreview,id,authorId:'sample-meadow',groupId:null,date:now().toISOString()});
    draft=emptyBlogDraft();savedPreview=null;
    return id;
  }
  function savedList(view,result,query=''){
    if(!canBookmark(view))return [];
    const ids=readingLists.get(view);
    return ids?list(view,result,query).filter(article=>ids.has(article.id)):[];
  }
  function toggleBookmark(view,result,id){
    if(!canBookmark(view)||!list(view,result).some(article=>article.id===id))return null;
    if(!readingLists.has(view))readingLists.set(view,new Set());
    const ids=readingLists.get(view);
    if(ids.delete(id))return false;
    ids.add(id);return true;
  }
  return {
    list,save,review,publish,canBookmark,savedList,toggleBookmark,
    draft:view=>view==='owner'?copyDraft(draft):null,
    preview:view=>view==='owner'&&savedPreview?copyDraft(savedPreview):null,
    get:(view,result,id)=>list(view,result).find(b=>b.id===id)??null
  };
}

export function renderSampleBlogs(target,state,result,route,{view,currentView=()=>view,authorFor,go,clock='24',shareBlog=()=>null,browse={query:'',scope:'all'},returnId=null,clipFor=()=>null}){
  const d=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const heading=text=>Object.assign(make('h2',text),{tabIndex:-1});
  const link=(text,href)=>Object.assign(make('a',text),{href,className:'community-back'});
  const section=make('section');section.className='card';
  const dateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:clock==='12'?'h12':'h23'});
  function details(article){
    const author=authorFor(article.authorId);
    const line=make('p');line.className='post-byline';
    if(author.portrait)line.append(author.portrait);
    line.append(make('span',author.name+' · '),
      Object.assign(make('time',dateFormat.format(new Date(article.date))+' UTC'),{dateTime:article.date}),
      d.createTextNode(' · '+(article.groupName??(article.audience==='Only me'?'Only me':'Public in preview'))));
    return line;
  }
  function paragraphs(text){
    const body=make('div');
    for(const block of text.split(/\n\s*\n/))body.append(make('p',block));
    return body;
  }
  function blogMedia(article){
    const extras=make('div');
    for(const item of article.images??[]){
      const picture=Object.assign(make('img'),{src:item.src,alt:item.alt,className:'blog-story-image'});
      extras.append(picture);
    }
    if(article.links?.length){
      const links=make('ul');
      for(const item of article.links){
        const href=blogLinkAddress(item.url);
        if(!href)continue;
        const row=make('li');
        row.append(Object.assign(make('a',item.label),{href,target:'_blank',rel:'noopener noreferrer'}));
        links.append(row);
      }
      if(links.childElementCount)extras.append(links);
    }
    return extras;
  }
  function tabs(){
    const row=make('nav');row.setAttribute('aria-label','Blog sections');row.className='row';
    for(const [text,hash,vlogs] of [['Blogs','#blogs',false],['Vlogs','#vlogs',true]]){
      const entry=link(text,hash);
      if(Boolean(route.vlogs)===vlogs)entry.setAttribute('aria-current','page');
      row.append(entry);
    }
    return row;
  }
  function vlogPlayer(article,clip){
    const panel=make('section');panel.className='sample-vlog-player-panel';panel.setAttribute('aria-label','Vlog video');
    const play=Object.assign(make('button','Play sample vlog'),{type:'button',className:'primary'});
    const status=make('p');status.setAttribute('role','status');
    panel.append(make('h3',clip.title),make('p','Silent sample: '+clip.description),play,status);
    play.onclick=()=>{
      if(!target.contains(play)||currentView()!==view||play.hidden)return;
      const src=clipFor(article,true);
      if(typeof src!=='string'){status.textContent='This sample vlog is unavailable.';return;}
      const video=Object.assign(make('video'),{controls:true,playsInline:true,preload:'none',className:'sample-video-player',tabIndex:0});
      video.setAttribute('aria-label',clip.title);
      const fail=()=>{
        if(!target.contains(video))return;
        video.pause();video.removeAttribute('src');video.load();video.remove();play.hidden=false;
        status.textContent='The clip couldn’t play. Try Play again.';play.focus();
      };
      video.addEventListener('error',fail,{once:true});
      video.addEventListener('playing',()=>{status.textContent='';},{once:true});
      play.hidden=true;status.textContent='Opening sample vlog…';
      panel.append(video);video.src=src;video.focus();video.play().catch(fail);
    };
    return panel;
  }
  if(route.kind==='blogs'){
    section.append(heading(route.vlogs?'Vlogs':'Blogs'),tabs(),make('p',route.vlogs?'Read a story and play its short fictional clip.':'Read longer stories from the sample community.'));
    if(result.state!=='ready')section.append(make('p','Blogs aren’t available in this sample view.'));
    else{
      if(view==='owner'&&!route.vlogs)section.append(link(state.draft(view).title||state.draft(view).text?'Continue sample draft':'Write a sample blog','#blog-write'));
      const search=Object.assign(make('input'),{type:'search',id:'find-sample-blog',maxLength:120,value:browse.query});
      const label=Object.assign(make('label',route.vlogs?'Find a vlog':'Find a blog'),{htmlFor:search.id});
      const scope=Object.assign(make('select'),{id:'blog-scope'});
      for(const [value,name] of [['all','All blogs'],['community','Community blogs'],['group','Group blogs'],...(state.canBookmark(view)?[['saved','Saved for later']]:[]),...(view==='owner'?[['private','Only me']]:[])])scope.add(new Option(name,value));
      scope.value=browse.scope;
      if(!scope.value)scope.value='all';
      const scopeLabel=Object.assign(make('label','Blogs to show'),{htmlFor:scope.id});
      const clear=Object.assign(make('button','Clear blog filters'),{type:'button'});
      const controls=make('div');controls.className='profile-builder-field';
      controls.setAttribute('role','group');controls.setAttribute('aria-label','Filter blogs');
      controls.append(label,search);if(!route.vlogs)controls.append(scopeLabel,scope);controls.append(clear);
      const entries=make('div');
      const count=make('p');count.setAttribute('role','status');
      const clipForVisible=article=>Boolean(clipFor(article));
      function draw(){
        browse.query=search.value;browse.scope=scope.value;
        const rows=route.vlogs?state.list(view,result,search.value).filter(clipForVisible):scope.value==='saved'?state.savedList(view,result,search.value):state.list(view,result,search.value).filter(article=>scope.value==='all'||
          (scope.value==='community'&&!article.groupId&&article.audience==='Public')||
          (scope.value==='group'&&Boolean(article.groupId))||
          (scope.value==='private'&&article.audience==='Only me'));
        const noun=route.vlogs?'vlog':'blog';
        count.textContent=rows.length===1?'1 '+noun+' shown.':rows.length+' '+noun+'s shown.';
        entries.replaceChildren();
        if(!rows.length)entries.append(make('p',route.vlogs?'No vlogs found.':scope.value==='saved'&&!search.value.trim()?'No saved blogs in this preview.':'No blogs found.'));
        for(const article of rows){
          const card=make('article');card.className='card';
          const h=make('h3'),open=link(article.title,(route.vlogs?'#vlog=':'#blog=')+article.id);
          if(article.id===returnId)open.dataset.blogReturn='';
          h.append(open);
          const excerpt=article.text.split(/\n+/)[0].slice(0,145);
          card.append(h,details(article),make('p',excerpt+(excerpt.length===145?'…':'')));
          entries.append(card);
        }
      }
      search.addEventListener('input',draw);scope.addEventListener('change',draw);
      clear.onclick=()=>{search.value='';scope.value='all';draw();search.focus();};
      draw();
      // Keep the exact opener when present; otherwise return to the control
      // that explains why a removed bookmark is no longer in this list.
      if(returnId&&!route.vlogs&&scope.value==='saved'&&!entries.querySelector('[data-blog-return]'))scope.dataset.blogReturn='';
      section.append(controls,count,entries);
    }
  }else if(route.kind==='blog'){
    const article=state.get(view,result,route.id);
    const clip=route.vlogs&&article?clipFor(article):null;
    const visible=article&&(!route.vlogs||clip);
    section.append(heading(visible?article.title:route.vlogs?'Vlog unavailable':'Blog unavailable'));
    if(!visible)section.append(make('p',route.vlogs?'This vlog isn’t available in this sample view.':'This blog isn’t available in this sample view.'));
    else{
      section.append(details(article));
      if(clip)section.append(vlogPlayer(article,clip));
      section.append(paragraphs(article.text),blogMedia(article));
      if(!route.vlogs&&state.canBookmark(view)){
        const bookmark=Object.assign(make('button'),{type:'button'});
        const feedback=make('p');feedback.setAttribute('role','status');
        const label=marked=>{bookmark.textContent=marked?'Remove from saved blogs':'Save for later';};
        label(state.savedList(view,result).some(row=>row.id===article.id));
        bookmark.onclick=()=>{
          if(!target.contains(bookmark)||currentView()!==view)return;
          const marked=state.toggleBookmark(view,result,article.id);
          if(marked===null)return;
          label(marked);
          feedback.textContent=marked?'Saved for later in this sample view and tab.':'Removed from your saved blogs.';
        };
        const openSaved=link('Open saved blogs','#blogs');
        openSaved.onclick=event=>{
          if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
          if(!target.contains(openSaved)||currentView()!==view){event.preventDefault();return;}
          browse.scope='saved';browse.query='';
        };
        section.append(bookmark,openSaved,feedback);
      }
      const share=route.vlogs?null:shareBlog(d,article);if(share)section.append(share);
      if(!route.vlogs&&article.audience!=='Only me'){
        const more=make('details'),author=authorFor(article.authorId);
        more.append(make('summary','More by '+author.name));
        const rows=state.list(view,result).filter(row=>row.id!==article.id&&row.authorId===article.authorId&&row.audience!=='Only me');
        if(rows.length){
          const list=make('ul');
          for(const row of rows){
            const item=make('li');item.append(link(row.title,'#blog='+row.id));list.append(item);
          }
          more.append(list);
        }else more.append(make('p','No other stories from this author are visible in this view.'));
        section.append(more);
      }
    }
  }else if(route.kind==='blog-write'){
    const draft=state.draft(view);
    section.append(heading(draft?'Write a sample blog':'Blog editor unavailable'));
    if(draft){
      const form=make('form');
      const text=Object.assign(make('textarea'),{id:'sample-blog-text',required:true,maxLength:3000,rows:7,value:draft.text});
      const title=Object.assign(make('input'),{id:'sample-blog-title',required:true,maxLength:96,value:draft.title});
      const audience=Object.assign(make('select'),{id:'sample-blog-audience'});
      audience.add(new Option('Only me','Only me'));audience.add(new Option('Public in this preview','Public'));audience.value=draft.audience;
      const label=(text,control)=>Object.assign(make('label',text),{htmlFor:control.id});
      const images=draft.images,links=draft.links;
      const store=()=>state.save(view,{title:title.value,text:text.value,audience:audience.value,images,links});
      form.addEventListener('input',store);form.addEventListener('change',store);
      const notice=make('p');notice.setAttribute('role','status');
      const submit=Object.assign(make('button','Preview draft'),{type:'submit',className:'primary'});
      const pictures=make('fieldset');pictures.append(make('legend','Blog images'));
      const file=Object.assign(make('input'),{type:'file',id:'sample-blog-image',accept:'image/png,image/jpeg,image/webp'});
      const imageList=make('div');
      pictures.append(label('Add an image',file),file,make('p','Up to 3 PNG, JPG or WebP images, 2 MB each. Images are not uploaded.'),imageList);
      const linkBox=make('fieldset');linkBox.append(make('legend','Blog links'));
      const add=Object.assign(make('button','Add a link'),{type:'button'});
      const linkRows=make('div');
      linkBox.append(make('p','Paste a web address and write the words readers will click.'),linkRows,add);
      let reading=false;
      function drawImages(focusIndex=null){
        imageList.replaceChildren();
        file.disabled=reading||images.length>=blogAttachmentLimit;
        images.forEach((pic,i)=>{
          const row=make('div');
          const alt=Object.assign(make('input'),{id:'blog-image-alt-'+i,value:pic.alt,maxLength:160,required:true});
          const remove=Object.assign(make('button','Remove image '+(i+1)),{type:'button'});
          alt.addEventListener('input',()=>{pic.alt=alt.value;store();});
          remove.addEventListener('click',()=>{images.splice(i,1);store();drawImages();file.focus();});
          row.append(Object.assign(make('img'),{src:pic.src,alt:pic.alt,className:'blog-story-image'}),
            label('Image '+(i+1)+' description',alt),alt,remove);
          imageList.append(row);
          if(focusIndex===i)alt.focus();
        });
      }
      function drawLinks(focusIndex=null){
        linkRows.replaceChildren();add.disabled=links.length>=blogAttachmentLimit;
        links.forEach((item,i)=>{
          const row=make('div');
          const url=Object.assign(make('input'),{id:'blog-link-url-'+i,type:'url',maxLength:2048,required:true,value:item.url,placeholder:'https://example.com'});
          const words=Object.assign(make('input'),{id:'blog-link-text-'+i,maxLength:100,required:true,value:item.label});
          const remove=Object.assign(make('button','Remove link '+(i+1)),{type:'button'});
          url.addEventListener('input',()=>{item.url=url.value;store();});
          words.addEventListener('input',()=>{item.label=words.value;store();});
          remove.addEventListener('click',()=>{links.splice(i,1);store();drawLinks();add.focus();});
          row.append(label('Link '+(i+1)+' address',url),url,label('Link '+(i+1)+' text',words),words,remove);
          linkRows.append(row);
          if(focusIndex===i)url.focus();
        });
      }
      file.addEventListener('change',async()=>{
        const selected=file.files?.[0];file.value='';
        if(!selected||reading||images.length>=blogAttachmentLimit)return;
        reading=true;file.disabled=true;submit.disabled=true;
        try{
          const image=await readBlogImage(selected);
          if(!target.contains(form))return;
          if(!image){notice.textContent='Choose a PNG, JPG or WebP image under 2 MB.';return;}
          images.push(image);store();drawImages(images.length-1);
          notice.textContent='Image added. Write a short description for readers.';
        }catch{
          if(target.contains(form))notice.textContent='The image couldn’t be read. Try a different image.';
        }finally{reading=false;file.disabled=images.length>=blogAttachmentLimit;submit.disabled=false;}
      });
      add.addEventListener('click',()=>{
        if(links.length>=blogAttachmentLimit)return;
        links.push({url:'',label:''});store();drawLinks(links.length-1);
      });
      drawImages();drawLinks();
      form.append(label('Blog title',title),title,label('Blog text',text),text,label('Audience',audience),audience,pictures,linkBox,submit,notice);
      form.addEventListener('submit',ev=>{
        ev.preventDefault();
        if(reading)return;
        if(!blogText(title.value)||!blogText(text.value)){notice.textContent='Enter a title and blog text to preview.';return;}
        if(images.some(i=>!blogText(i.alt))){notice.textContent='Describe each image before previewing.';return;}
        if(links.some(l=>!blogText(l.label)||!blogLinkAddress(l.url))){notice.textContent='Each link needs text and a valid HTTP or HTTPS address.';return;}
        if(store()&&state.review(view))go('#blog-preview');
        else notice.textContent='The draft could not be previewed.';
      });
      section.append(make('p','This draft stays in this tab and clears when you refresh.'),form);
    }
  }else{
    const preview=state.preview(view);
    section.append(heading(preview?'Preview draft':'Blog preview unavailable'));
    if(preview){
      section.append(make('h3',preview.title),make('p','Audience: '+(preview.audience==='Public'?'Public in this preview':'Only me')),paragraphs(preview.text),blogMedia(preview));
      const submit=Object.assign(make('button','Add blog to sample'),{type:'button',className:'primary'});
      const notice=make('p');notice.setAttribute('role','status');
      submit.addEventListener('click',()=>{
        const id=state.publish(view);
        if(id)go('#blog='+id);else notice.textContent='The sample is full or the draft changed. Nothing was added.';
      });
      section.append(link('Back to editing','#blog-write'),submit,notice,make('p','This adds a fictional blog here only. Nothing goes live.'));
    }
  }
  if(route.kind!=='blogs')section.append(route.vlogs?link('Back to Vlogs','#vlogs'):link('Back to Blogs','#blogs'));
  section.append(link('Back to Feed','#feed'));
  target.replaceChildren(section);
  return section.querySelector('[data-blog-return]');
}
