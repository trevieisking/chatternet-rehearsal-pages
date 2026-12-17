import {sampleVideoClips,sampleVideoPosters} from './ctsocial-fixtures--sample-video-clips.mjs?v=video-thumbnails-20261217';
import {sampleMediaTabs,sampleMediaSearch} from './ctsocial-fixtures--sample-media.mjs?v=media-20261215';

const videoExamples=[
  {id:'sample-video-garden',title:'A few seconds in the community garden',authorId:'sample-meadow',groupId:null,description:'A little purple light follows an illustrated garden path.'},
  {id:'sample-video-night',title:'A lantern on the Night Watch path',authorId:'sample-robin-walk',groupId:'44444444-4444-4444-8444-444444444444',description:'A small lantern moves through a fictional moonlit landscape.'},
  {id:'sample-video-night-gate',title:'A lantern at the Night Watch gate',authorId:'sample-robin-walk',groupId:'44444444-4444-4444-8444-444444444444',description:'A warm lantern flickers beside a gate on the fictional night walk.'}
];

export function sampleVideosRoute(hash){
  if(hash==='#videos')return {kind:'videos'};
  if(!hash.startsWith('#video='))return null;
  const match=/^#video=(sample-video-[a-z0-9-]+)(?:&from=(group|feed-groups))?$/.exec(hash);
  return {kind:'video',id:match?.[1]??null,...(match?.[2]?{from:match[2]}:{})};
}

async function supportedLocalVideo(file){
  if(!(file instanceof Blob)||file.size<12)return false;
  const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const mp4=String.fromCharCode(...bytes.slice(4,8))==='ftyp'&&
    (file.type===''||file.type==='video/mp4');
  const webm=[26,69,223,163].every((value,i)=>bytes[i]===value)&&
    (file.type===''||file.type==='video/webm');
  return mp4||webm;
}
export function makeSampleVideos({canReadAuthor=()=>true}={}){
  const local=new Map();
  let next=0;
  function list(view,result){
    if(result?.state!=='ready')return [];
    const groups=new Map(result.groups.map(g=>[g.id,g.name]));
    const fixtures=videoExamples.flatMap(v=>
      (!v.groupId||groups.has(v.groupId))&&canReadAuthor(view,v.authorId)?
        [{...v,groupName:groups.get(v.groupId)??'Community',local:false}]:[]);
    const own=view==='owner'?[...local.values()].reverse().map(({file,...v})=>({...v})):[];
    return [...own,...fixtures];
  }
  async function addLocal(view,file,title,description,current=()=>true){
    if(view!=='owner'||typeof title!=='string'||!title.trim()||title.length>96||
       typeof description!=='string'||description.length>400)return null;
    if(!await supportedLocalVideo(file)||!current())return null;
    const id='sample-video-local-'+(++next);
    local.set(id,{id,file,title:title.trim(),description:description.trim(),groupName:'Only me',authorId:'sample-meadow',local:true});
    return id;
  }
  function removeLocal(view,id){return view==='owner'&&local.delete(id);}
  return {list,addLocal,removeLocal,resolve:(view,result,id)=>{
    if(!list(view,result).some(x=>x.id===id))return null;
    return local.get(id)?.file??sampleVideoClips[id]??null;
  }};
}

export function renderSampleVideos(target,state,result,route,{view,authorFor,remember=()=>{},lastVideo=null,go=()=>{},currentView=()=>view,feedBack=null,profileBack=null,browse={query:''}}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const heading=text=>Object.assign(make('h2',text),{tabIndex:-1});
  const link=(label,href)=>Object.assign(make('a',label),{href,className:'community-back'});
  const screen=make('section');screen.className='card';
  const rows=state.list(view,result);
  let focus=null;
  if(route.kind==='videos'){
    screen.append(heading('Videos'),sampleMediaTabs(doc,'videos'),
      make('p','Open a clip, then press Play. The sample clips work offline.'));
    if(result?.state!=='ready')screen.append(make('p','Videos are unavailable in this sample view.'));
    else{
      const list=make('ul');list.className='sample-video-directory';
      function draw(query){
        list.replaceChildren();
        const filtered=rows.filter(item=>[item.title,item.description,item.groupName].some(text=>text?.toLocaleLowerCase('en-GB').includes(query)));
        if(!filtered.length){const empty=make('li','No matching videos.');list.append(empty);}
        for(const item of filtered){
          const row=make('li'),entry=link(item.title,'#video='+item.id);
          entry.addEventListener('click',()=>remember(item.id));
          if(lastVideo===item.id)focus=entry;
          row.className='sample-video-directory-card';
          const name=make('h3');name.append(entry);
          const poster=sampleVideoPosters[item.id];
          const thumb=poster?Object.assign(make('img'),{src:poster,alt:'',loading:'lazy',decoding:'async'}):make('span','Local video');
          thumb.className='sample-video-directory-poster';
          entry.append(thumb);
          row.append(name,make('p',authorFor(item.authorId)+' · '+item.groupName+(item.local?' · On this device':' · 4 seconds')));
          if(item.description)row.append(make('p',item.description.length>100?item.description.slice(0,97).trimEnd()+'…':item.description));
          list.append(row);
        }
        return filtered.length;
      }
      screen.append(sampleMediaSearch(doc,'video',browse,draw),list);
    }
    if(view==='owner'&&result?.state==='ready'){
      const form=make('form');
      const title=Object.assign(make('input'),{id:'local-video-title',placeholder:'Video title',required:true,maxLength:96});
      const desc=Object.assign(make('textarea'),{id:'local-video-description',placeholder:'Video description (optional)',maxLength:400,rows:5,className:'media-description-field'});
      title.setAttribute('aria-label',title.placeholder);desc.setAttribute('aria-label',desc.placeholder);
      const file=Object.assign(make('input'),{id:'local-video-file',type:'file',accept:'video/mp4,video/webm,.mp4,.webm',required:true});
      const label=(text,input)=>Object.assign(make('label',text),{htmlFor:input.id});
      const submit=Object.assign(make('button','Add video to private preview'),{type:'submit',className:'primary'});
      const notice=make('p');notice.setAttribute('role','status');
      form.append(make('h3','Preview your own video'),make('p','Choose an MP4 or WebM from this device. It stays Only me until you refresh. Nothing is uploaded to Mux.'),
        title,desc,label('Choose video file',file),file,submit,notice);
      form.addEventListener('submit',async event=>{
        event.preventDefault();
        if(submit.disabled)return;
        submit.disabled=true;
        const choice=file.files?.[0];
        const current=()=>target.contains(form)&&currentView()===view;
        try{
          const id=await state.addLocal(view,choice,title.value,desc.value,current);
          if(!current())return;
          if(id){remember(id);go('#video='+id);}
          else notice.textContent='Enter a title and choose a valid MP4 or WebM video.';
        }catch{if(current())notice.textContent='The file couldn’t be read. Try a different video.';}
        finally{submit.disabled=false;}
      });
      screen.append(form);
    }
  }else{
    const item=rows.find(x=>x.id===route.id);
    screen.append(heading(item?.title??'Video unavailable'),sampleMediaTabs(doc,'videos'));
    if(!item)screen.append(make('p','This video isn’t available in this sample view.'));
    else{
      screen.append(make('p',authorFor(item.authorId)+' · '+item.groupName+(item.local?' · On this device':' · 4 seconds · Silent sample')));
      const playback=make('section');playback.setAttribute('aria-label','Video playback');
      const play=Object.assign(make('button',item.local?'Play local video':'Play sample video'),{type:'button',className:'primary'});
      const player=make('div'),notice=make('p');notice.setAttribute('role','status');
      const rate=Object.assign(make('select'),{id:'sample-video-rate'});
      for(const value of ['0.75','1','1.25','1.5','2'])rate.add(new Option(value+'×',value));
      rate.value='1';
      const rateLabel=Object.assign(make('label','Playback speed'),{htmlFor:rate.id});
      const settings=make('div');settings.className='row';settings.append(rateLabel,rate);
      rate.onchange=()=>{
        if(currentView()!==view||!target.contains(screen))return;
        const active=player.querySelector('video');
        if(active)active.defaultPlaybackRate=active.playbackRate=Number(rate.value);
      };
      playback.append(play,player,settings,notice);screen.append(playback);
      const sameGroup=item.groupId?rows.filter(row=>!row.local&&row.groupId===item.groupId):[];
      if(sameGroup.length>1){
        const picker=Object.assign(make('select'),{id:'sample-group-video-choice'});
        for(const row of sameGroup)picker.add(new Option(row.title,row.id));
        picker.value=item.id;
        const label=Object.assign(make('label','Choose a group video'),{htmlFor:picker.id});
        const choices=make('nav');choices.setAttribute('aria-label','Videos in '+item.groupName);choices.className='row';
        const index=sameGroup.findIndex(row=>row.id===item.id);
        const hashFor=row=>'#video='+row.id+(route.from?'&from='+route.from:'');
        const open=id=>{
          if(!target.contains(screen)||currentView()!==view)return;
          const next=sameGroup.find(row=>row.id===id);
          if(!next||next.id===item.id)return;
          remember(next.id);go(hashFor(next));
        };
        picker.onchange=()=>open(picker.value);
        const arrow=(name,row)=>{
          const button=Object.assign(make('button',name),{type:'button'});
          button.onclick=()=>open(row.id);
          return button;
        };
        choices.append(label,picker);
        if(index>0)choices.append(arrow('Previous group video',sameGroup[index-1]));
        if(index+1<sameGroup.length)choices.append(arrow('Next group video',sameGroup[index+1]));
        screen.append(choices);
      }
      if(item.description){
        const description=make('details');description.className='sample-video-description';
        description.append(make('summary','View more about this video'),make('p',item.description));
        screen.append(description);
      }
      play.addEventListener('click',()=>{
        if(play.disabled||!target.contains(screen)||currentView()!==view)return;
        const src=state.resolve(view,result,item.id);
        if(!src){notice.textContent='This sample video is unavailable.';return;}
        play.disabled=true;
        const video=Object.assign(make('video'),{controls:true,playsInline:true,preload:'none',className:'sample-video-player',tabIndex:0});
        if(sampleVideoPosters[item.id])video.poster=sampleVideoPosters[item.id];
        video.setAttribute('aria-label',item.title);
        video.defaultPlaybackRate=video.playbackRate=Number(rate.value);
        const episode=()=>player.contains(video)&&target.contains(screen);
        const fail=()=>{
          if(!episode())return;
          releaseSampleVideo(video);
          play.hidden=false;play.disabled=false;notice.textContent='The clip couldn’t play. Try Play again.';
          play.focus();
        };
        video.addEventListener('error',fail,{once:true});
        video.addEventListener('loadedmetadata',()=>{if(!video.videoWidth)fail();},{once:true});
        video.addEventListener('playing',()=>{if(episode())notice.textContent='';});
        player.replaceChildren(video);
        if(typeof src==='string')video.src=src;
        else{
          video.dataset.localObjectUrl=URL.createObjectURL(src);
          video.src=video.dataset.localObjectUrl;
        }
        play.hidden=true;
        video.focus();
        notice.textContent='Opening sample video…';
        video.play().catch(fail);
      });
      if(item.local){
        const remove=Object.assign(make('button','Remove from preview'),{type:'button'});
        remove.addEventListener('click',()=>{
          if(currentView()!==view||!state.removeLocal(view,item.id))return;
          stopSampleVideos(target);remember(null);go('#videos');
        });
        screen.append(remove,make('p','Removing it here does not delete the file on your device.'));
      }
    }
    if(route.from==='group'&&item?.groupId)screen.append(link('Back to '+item.groupName,'#group='+item.groupId+'&from=groups'));
    const fromProfile=item&&profileBack?.authorId===item.authorId&&!item.groupId&&['Community','Only me'].includes(item.groupName);
    screen.append(fromProfile?link('Back to profile media',profileBack.profileHash):link('Back to Videos','#videos'));
  }
  screen.append(link('Back to Feed',feedBack??(route.from==='feed-groups'?'#feed-tag=groups':'#feed')));
  target.replaceChildren(screen);
  return focus;
}

function releaseSampleVideo(video){
  const url=video.dataset.localObjectUrl;
  video.pause();video.removeAttribute('src');video.load();video.remove();
  if(url)URL.revokeObjectURL(url);
}
export function stopSampleVideos(target){
  for(const video of target.querySelectorAll('video.sample-video-player'))releaseSampleVideo(video);
}
