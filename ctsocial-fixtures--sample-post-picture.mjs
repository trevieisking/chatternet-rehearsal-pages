import {readBlogImage,blogImageMax} from './ctsocial-fixtures--sample-blogs.mjs';

export function validSamplePostPicture(image,maxBytes=blogImageMax){
  if(typeof image?.src!=='string'||image.src.length>Math.ceil(maxBytes/3)*4+30||
     typeof image.alt!=='string'||!image.alt.trim()||image.alt.length>160)return false;
  const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image.src);
  if(!match)return false;
  const body=match[2];
  const padding=body.endsWith('==')?2:body.endsWith('=')?1:0;
  return body.length%4===0&&(body.length/4)*3-padding<=maxBytes;
}

export function samplePostPictureNode(doc,image){
  if(!validSamplePostPicture(image))return null;
  return Object.assign(doc.createElement('img'),{src:image.src,alt:image.alt,className:'sample-post-picture',loading:'lazy'});
}

export function samplePostPictureField(doc,{kind,get,set,isCurrent,descriptionLabel=null}){
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const root=make('details');
  const toggle=make('summary','Add a picture');
  const picker=Object.assign(make('input'),{type:'file',accept:'image/png,image/jpeg,image/webp'});
  picker.setAttribute('aria-label','Choose a '+kind+' picture');
  const preview=make('img');preview.className='sample-post-picture';preview.alt='';
  const alt=Object.assign(make('input'),{maxLength:160,placeholder:'Describe this picture'});
  alt.setAttribute('aria-label',descriptionLabel??(kind==='post'?'Describe the post picture':'Describe the comment picture'));
  const remove=Object.assign(make('button','Remove picture'),{type:'button'});
  const status=make('p');status.setAttribute('role','status');
  let epoch=0,waiting=false;
  function update(){
    const image=get();
    const visible=!!image;
    preview.hidden=alt.hidden=remove.hidden=!visible;
    if(image){preview.src=image.src;alt.value=image.alt;alt.required=true;}
    else{preview.removeAttribute('src');alt.value='';alt.required=false;}
    toggle.textContent=visible?'Picture attached':'Add a picture';
  }
  function clear(){
    epoch++;waiting=false;picker.value='';set(null);update();status.textContent='';
  }
  picker.addEventListener('change',async()=>{
    const file=picker.files?.[0];
    if(!file)return;
    const request=++epoch;waiting=true;status.textContent='Reading picture…';
    try{
      const image=await readBlogImage(file);
      if(request!==epoch||!root.isConnected||!isCurrent())return;
      if(!image)throw new Error('File format or size');
      const probe=make('img');probe.src=image.src;
      await probe.decode();
      if(request!==epoch||!root.isConnected||!isCurrent())return;
      set(image);update();status.textContent='Picture ready. Add a short description for people who can’t see it.';
      alt.focus();
    }catch{if(request===epoch&&root.isConnected&&isCurrent())status.textContent='Choose a PNG, JPG or WebP image up to 2 MB.';}
    finally{if(request===epoch){waiting=false;picker.value='';}}
  });
  alt.addEventListener('input',()=>{const current=get();if(current)set({...current,alt:alt.value});});
  alt.addEventListener('invalid',()=>{root.open=true;});
  remove.onclick=()=>{clear();picker.focus();};
  root.append(toggle,make('p','One PNG, JPG or WebP image, up to 2 MB. Nothing is uploaded.'),picker,preview,alt,remove,status);
  root.open=!!get();
  update();
  return {root,clear,report(){
    if(waiting){status.textContent='Wait for the picture to finish loading.';return false;}
    const image=get();
    if(image&&!validSamplePostPicture(image)){root.open=true;alt.focus();status.textContent=descriptionLabel?'Describe the picture before saving.':'Describe the picture before posting.';return false;}
    return true;
  }};
}
