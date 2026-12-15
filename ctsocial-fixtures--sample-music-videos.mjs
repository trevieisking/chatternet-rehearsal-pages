import {sampleMusicVideoClip} from './ctsocial-fixtures--sample-music-video-clip.mjs';

export const demoMusicVideo={id:'lantern',title:'Lantern colours',description:'An original four-second music video made with coloured shapes and soft tones.'};
const activeMusicVideo=new WeakMap();
export function stopSampleMusicVideo(target){activeMusicVideo.get(target)?.();}
export function musicVideoRoute(hash){
  if(hash==='#music-videos')return {id:null};
  if(!hash.startsWith('#music-video='))return null;
  return {id:/^#music-video=([a-z0-9-]+)$/.exec(hash)?.[1]??'unavailable'};
}
export function sampleMusicTabs(doc,active){
  const nav=doc.createElement('nav');
  nav.setAttribute('aria-label','Music sections');
  for(const [id,title,href] of [['audio','Music & audio','#music'],['videos','Music videos','#music-videos']]){
    const a=Object.assign(doc.createElement('a'),{href,textContent:title,className:'community-back'});
    if(id===active)a.setAttribute('aria-current','page');
    nav.append(a);
  }
  return nav;
}
export function makeSampleMusicVideos(){
  const own=new Map();
  let next=0;
  function list(view,result){
    if(result?.state!=='ready')return [];
    const local=view==='owner'?[...own.values()].map(({file,...row})=>row).reverse():[];
    return [...local,{...demoMusicVideo,scope:'Community sample'}];
  }
  async function add(view,file,title,description,stillHere){
    if(view!=='owner'||!(file instanceof Blob)||file.size<12||!title.trim()||title.length>96||description.length>400)return null;
    const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
    const isWebm=[26,69,223,163].every((v,i)=>v===bytes[i]);
    const isMp4=String.fromCharCode(...bytes.slice(4,8))==='ftyp';
    if(!(isWebm||isMp4)||!stillHere())return null;
    const id='local-'+(++next);
    own.set(id,{id,title:title.trim(),description:description.trim(),scope:'Only me',file});
    return id;
  }
  function source(view,result,id){
    if(!list(view,result).some(item=>item.id===id))return null;
    return own.get(id)?.file??sampleMusicVideoClip;
  }
  return {list,add,source,remove:(view,id)=>view==='owner'&&own.delete(id)};
}

export function renderSampleMusicVideos(target,state,result,route,{view,currentView,go,feedBack=null}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const link=(text,href)=>Object.assign(make('a',text),{href,className:'community-back'});
  const button=text=>Object.assign(make('button',text),{className:'primary',type:'button'});
  const section=make('section');section.className='card';
  const heading=text=>Object.assign(make('h2',text),{tabIndex:-1});
  const rows=state.list(view,result);
  if(route.id){
    const item=rows.find(row=>row.id===route.id);
    section.append(heading(item?.title??'Music video unavailable'),sampleMusicTabs(doc,'videos'));
    if(!item)section.append(make('p','This music video isn’t available in this sample view.'));
    else{
      const play=button('Play music video');
      const slot=make('div');
      const status=make('p');status.setAttribute('role','status');
      section.append(make('p',item.scope),make('p',item.description),play,slot,status);
      play.onclick=()=>{
        if(currentView()!==view)return;
        const source=state.source(view,result,item.id);
        if(!source)return;
        stopSampleMusicVideo(target);
        const player=make('video');
        player.controls=true;player.playsInline=true;player.className='sample-video-player';
        player.setAttribute('aria-label',item.title);
        const blob=typeof source==='string'?null:URL.createObjectURL(source);
        const close=button('Close music video');
        const fail=()=>{if(player.isConnected)status.textContent='This music video could not play.';};
        player.addEventListener('error',fail);
        player.src=blob??source;
        play.hidden=true;
        slot.append(player,close);
        activeMusicVideo.set(target,()=>{
          activeMusicVideo.delete(target);
          player.pause();player.removeAttribute('src');player.load();
          if(blob)URL.revokeObjectURL(blob);
          slot.replaceChildren();play.hidden=false;
        });
        close.onclick=()=>{stopSampleMusicVideo(target);status.textContent='Player closed.';play.focus();};
        player.play().catch(fail);
        close.focus();
      };
      if(item.scope==='Only me'){
        const remove=button('Remove from preview');
        remove.onclick=()=>{if(currentView()===view&&state.remove(view,item.id)){stopSampleMusicVideo(target);go('#music-videos');}};
        section.append(remove);
      }
    }
    section.append(link('Back to Music Videos','#music-videos'));
    if(feedBack)section.append(link('Back to Feed',feedBack));
  }else{
    section.append(heading('Music Videos'),sampleMusicTabs(doc,'videos'));
    if(result?.state!=='ready')section.append(make('p','Music videos are unavailable in this sample view.'));
    else{
      const list=make('ul');list.setAttribute('aria-label','Music videos');
      for(const row of rows){
        const li=make('li');li.append(link(row.title,'#music-video='+row.id),make('p',row.scope));list.append(li);
      }
      section.append(list);
      if(view==='owner'){
        const form=make('form');
        const title=Object.assign(make('input'),{required:true,maxLength:96,placeholder:'Music video title'});
        const desc=Object.assign(make('textarea'),{rows:5,maxLength:400,placeholder:'Music video description (optional)',className:'media-description-field'});
        for(const field of [title,desc])field.setAttribute('aria-label',field.placeholder);
        const file=Object.assign(make('input'),{type:'file',id:'sample-music-video-file',accept:'video/mp4,video/webm,.mp4,.webm',required:true});
        const label=Object.assign(make('label','Choose a music video'),{htmlFor:file.id});
        const submit=button('Add private music video');submit.type='submit';
        const status=make('p');status.setAttribute('role','status');
        form.append(make('h3','Preview your own music video'),make('p','Choose MP4 or WebM. It stays Only me in this tab. Nothing is uploaded.'),title,desc,label,file,submit,status);
        form.onsubmit=async e=>{
          e.preventDefault();
          if(submit.disabled)return;
          submit.disabled=true;
          const stillHere=()=>target.contains(form)&&currentView()===view;
          try{const id=await state.add(view,file.files?.[0],title.value,desc.value,stillHere);
            if(!stillHere())return;
            if(id)go('#music-video='+id);
            else status.textContent='Choose a valid MP4 or WebM and enter a title.';
          }catch{if(stillHere())status.textContent='Could not read that video.';}
          finally{submit.disabled=false;}
        };
        section.append(form);
      }
    }
  }
  target.replaceChildren(section);
}
