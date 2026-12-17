import {sampleMediaSearch} from './ctsocial-fixtures--sample-media.mjs?v=media-20261215';
import {sampleMusicTabs} from './ctsocial-fixtures--sample-music-videos.mjs';
import {sampleMusicAudio} from './ctsocial-fixtures--sample-music-audio.mjs';

const demos=[
  {id:'garden',title:'Garden tone',description:'A short original test sound.',scope:'Community sample'},
  {id:'lantern',title:'Lantern tone',description:'A second original test sound.',scope:'Community sample'}
];
const active=new WeakMap();
export function stopSampleMusic(target){active.get(target)?.();}

export function makeSampleMusic(){
  const local=new Map(),savedByViewer=new Map(),playlistsByViewer=new Map();
  let next=0,nextPlaylist=0;
  function list(view,result){
    if(result?.state!=='ready')return [];
    const mine=view==='owner'?[...local.values()].reverse().map(({file,...item})=>item):[];
    return [...mine,...demos];
  }
  async function add(view, file, title, description, stillHere){
    if(view!=='owner'||!(file instanceof Blob)||file.size<12||!title.trim()||title.length>96||description.length>400)return false;
    const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const ascii=(a,b)=>String.fromCharCode(...bytes.slice(a,b));
    const wav=ascii(0,4)==='RIFF'&&ascii(8,12)==='WAVE';
    const mp3=ascii(0,3)==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224&&(bytes[1]&6)===2);
    if(!(wav||mp3)||!stillHere())return false;
    const id='local-audio-'+(++next);
    local.set(id,{id,file,title:title.trim(),description:description.trim(),scope:'Only me'});
    return true;
  }
  function source(view,result,id){
    if(!list(view,result).some(item=>item.id===id))return null;
    return local.get(id)?.file??sampleMusicAudio[id]??null;
  }
  function isSaved(view,id){return savedByViewer.get(view)?.has(id)??false;}
  function toggleSaved(view,result,id){
    if(!source(view,result,id))return null;
    const saved=savedByViewer.get(view)??new Set();
    savedByViewer.set(view,saved);
    if(saved.delete(id))return false;
    saved.add(id);return true;
  }
  function remove(view,id){
    if(view!=='owner'||!local.delete(id))return false;
    savedByViewer.get(view)?.delete(id);
    for(const playlist of playlistsByViewer.get(view)??[])playlist.tracks.delete(id);
    return true;
  }
  function playlists(view,result){
    if(result?.state!=='ready')return [];
    return (playlistsByViewer.get(view)??[]).map(({id,name})=>({id,name}));
  }
  function makePlaylist(view,result,raw){
    const name=String(raw??'').trim(), own=playlistsByViewer.get(view)??[];
    if(result?.state!=='ready'||!name||name.length>40||own.length>=5||own.some(x=>x.name.toLocaleLowerCase('en-GB')===name.toLocaleLowerCase('en-GB')))return null;
    const id=String(++nextPlaylist);
    own.push({id,name,tracks:new Set()});playlistsByViewer.set(view,own);return id;
  }
  function inPlaylist(view,result,playlistId,id){
    const entry=(playlistsByViewer.get(view)??[]).find(row=>row.id===playlistId);
    return Boolean(entry?.tracks.has(id)&&source(view,result,id));
  }
  function togglePlaylist(view,result,playlistId,id){
    const entry=(playlistsByViewer.get(view)??[]).find(row=>row.id===playlistId);
    if(!entry||!source(view,result,id))return null;
    if(entry.tracks.delete(id))return false;
    entry.tracks.add(id);return true;
  }
  return {list,add,source,remove,isSaved,toggleSaved,playlists,makePlaylist,inPlaylist,togglePlaylist};
}

export function renderSampleMusic(target,state,result,{view,currentView,browse={query:''}}){
  stopSampleMusic(target);
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const button=text=>Object.assign(make('button',text),{type:'button',className:'primary'});
  const section=make('section');section.className='card';
  const heading=Object.assign(make('h2','Music'),{tabIndex:-1});
  section.append(heading,sampleMusicTabs(doc,'audio'),make('p','Listen to music and standalone audio here. Photos and videos stay in Media.'));
  if(result?.state!=='ready'){
    section.append(make('p','Music is unavailable in this sample view.'));
    target.replaceChildren(section);return;
  }
  const note=make('p');note.setAttribute('role','status');
  const addHeading=make('div');addHeading.className='sample-music-heading';
  heading.before(addHeading);addHeading.append(heading);
  const addMusic=button('+');addMusic.className='sample-music-add';
  addMusic.setAttribute('aria-label','Add to Music');addMusic.setAttribute('aria-haspopup','dialog');
  addHeading.append(addMusic);
  const addDialog=make('dialog');addDialog.className='feed-post-overlay sample-music-add-dialog';
  const editorTitle=Object.assign(make('h3','Add to Music'),{id:'sample-music-add-title'});
  addDialog.setAttribute('aria-labelledby',editorTitle.id);
  const closeEditor=button('Close add to Music');
  const choice=make('div');choice.className='sample-music-add-choices';
  const choosePlaylist=button('Add playlist');choice.append(choosePlaylist);
  const editorStatus=make('p');editorStatus.setAttribute('role','status');
  addDialog.append(editorTitle,closeEditor,choice,editorStatus);section.append(addDialog);
  let activeEditor='',editorEpoch=0,audioForm=null;
  const closeAdd=()=>{
    editorEpoch++;activeEditor='';
    if(addDialog.open)addDialog.close();
    if(here())addMusic.focus();
  };
  closeEditor.onclick=closeAdd;
  addDialog.addEventListener('cancel',event=>{event.preventDefault();closeAdd();});
  const openEditor=kind=>{
    if(!here()||!addDialog.open)return;
    editorEpoch++;activeEditor=kind;choice.hidden=true;editorStatus.textContent='';
    editorTitle.textContent=kind==='playlist'?'Add playlist':'Add audio';
    const form=kind==='playlist'?playlistForm:audioForm;
    if(form){form.hidden=false;form.querySelector('input')?.focus();}
  };
  choosePlaylist.onclick=()=>openEditor('playlist');
  addMusic.onclick=()=>{
    if(!here()||addDialog.open)return;
    editorEpoch++;activeEditor='';editorTitle.textContent='Add to Music';editorStatus.textContent='';
    choice.hidden=false;playlistForm.hidden=true;if(audioForm)audioForm.hidden=true;
    addDialog.showModal();choosePlaylist.focus();
  };
  const player=make('div');
  const queuePanel=make('section');queuePanel.setAttribute('aria-label','Play next queue');queuePanel.hidden=true;
  let audio=null,url=null,opener=null,playingId=null,queuedId=null,repeatOn=false;
  const queued=()=>demos.find(track=>track.id===queuedId&&state.source(view,result,track.id));
  function setQueue(id){
    queuedId=id;
    const track=queued();
    if(audio)audio.loop=repeatOn&&!track;
    queuePanel.hidden=!track;
    queuePanel.replaceChildren();
    if(!track)return;
    const clear=button('Clear Play next');
    clear.onclick=()=>{
      if(!section.isConnected||currentView()!==view)return;
      setQueue(null);note.textContent='Play next cleared.';
      (player.querySelector('button')??list.querySelector('[data-sample-track]')??heading).focus();
    };
    queuePanel.append(make('p','Up next: '+track.title),clear);
  }
  function stop(clearQueue=true){
    if(clearQueue)setQueue(null);
    if(audio){audio.pause();audio.removeAttribute('src');audio.load();audio=null;}
    if(url){URL.revokeObjectURL(url);url=null;}
    player.replaceChildren();opener=null;playingId=null;repeatOn=false;
  }
  const list=make('ul');
  list.setAttribute('aria-label','Audio tracks');list.className='sample-music-track-cards';
  let scope='all',playlistId='';
  const formats=make('div');formats.className='sample-profile-tabs';formats.setAttribute('role','group');formats.setAttribute('aria-label','Tracks to show');
  const allTracks=button('All tracks'),savedTracks=button('Saved tracks'),showPlaylist=button('Show playlist');
  allTracks.setAttribute('aria-pressed','true');savedTracks.setAttribute('aria-pressed','false');showPlaylist.setAttribute('aria-pressed','false');
  showPlaylist.disabled=true;
  formats.append(allTracks,savedTracks,showPlaylist);
  const management=make('details');
  const manageLabel=make('summary','Sample playlists');
  const playlistForm=make('form');
  const playlistName=Object.assign(make('input'),{id:'sample-playlist-name',maxLength:40,required:true});
  const create=button('Create sample playlist');create.type='submit';
  const picker=Object.assign(make('select'),{id:'sample-playlist-picker'});
  const label=(text,control)=>Object.assign(make('label',text),{htmlFor:control.id});
  playlistForm.append(label('Playlist name',playlistName),playlistName,create);
  playlistForm.hidden=true;addDialog.insertBefore(playlistForm,editorStatus);
  management.append(manageLabel,make('p','Playlists stay with this sample viewer until you refresh. They don’t change Play next.'),label('Choose a playlist',picker),picker);
  const here=()=>section.isConnected&&currentView()===view;
  const redraw=()=>searchControls.querySelector('input').dispatchEvent(new Event('input'));
  function updatePicker(){
    picker.replaceChildren(new Option('Choose a playlist',''));
    for(const {id,name} of state.playlists(view,result))picker.add(new Option(name,id));
    picker.value=playlistId;showPlaylist.disabled=!playlistId;
  }
  function selectTracks(nextScope){
    if(!here()||nextScope==='playlist'&&!playlistId)return;
    scope=nextScope;
    [[allTracks,'all'],[savedTracks,'saved'],[showPlaylist,'playlist']].forEach(([control,key])=>control.setAttribute('aria-pressed',String(scope===key)));
    redraw();
  }
  allTracks.onclick=()=>selectTracks('all');
  savedTracks.onclick=()=>selectTracks('saved');
  showPlaylist.onclick=()=>selectTracks('playlist');
  picker.onchange=()=>{
    if(!here())return;
    playlistId=picker.value;showPlaylist.disabled=!playlistId;
    if(scope==='playlist'&&!playlistId)selectTracks('all');
    else redraw();
  };
  playlistForm.onsubmit=event=>{
    event.preventDefault();
    if(!here()||!addDialog.open||activeEditor!=='playlist')return;
    const id=state.makePlaylist(view,result,playlistName.value);
    if(!id){editorStatus.textContent='Use a unique name of 1–40 characters. This preview allows five playlists.';return;}
    playlistId=id;playlistForm.reset();updatePicker();
    selectTracks('all');management.open=true;closeAdd();
    note.textContent='Playlist created. Use Add to playlist on the tracks you want.';
  };
  updatePicker();
  function playTrack(item,origin,{automatic=false,restoreFocus=false}={}){
    if(!section.isConnected||currentView()!==view)return;
    const source=state.source(view,result,item.id);
    if(!source)return;
    if(queuedId===item.id)setQueue(null);
    stop(false);
    opener=origin;playingId=item.id;
    const handle=audio=make('audio');
    audio.className='sample-music-player';audio.controls=true;
    audio.setAttribute('aria-label','Audio player for '+item.title);
    if(typeof source!=='string')url=URL.createObjectURL(source);
    audio.src=url??source;
    const close=button('Close player');
    const repeat=button('Repeat track');repeat.setAttribute('aria-pressed','false');
    repeat.onclick=()=>{
      if(audio!==handle||!section.isConnected||currentView()!==view)return;
      repeatOn=!repeatOn;
      const next=queued();
      handle.loop=repeatOn&&!next;
      repeat.setAttribute('aria-pressed',String(repeatOn));
      note.textContent=repeatOn?(next?'Repeat on. Play next takes priority.':'Repeat on for this track.'):'Repeat off.';
    };
    const controls=make('section');controls.setAttribute('aria-label','Now playing');
    controls.append(make('h3',item.title),audio,close,repeat);
    player.append(controls);
    close.onclick=()=>{
      const origin=opener;
      const currentTrack=[...list.querySelectorAll('[data-sample-track]')].find(btn=>btn.dataset.sampleTrack===playingId);
      stop();note.textContent='Player closed.';
      (origin?.isConnected?origin:currentTrack??section.querySelector('#find-sample-track')??heading).focus();
    };
    const failed=()=>{if(audio===handle)note.textContent='This audio could not play. Try a different MP3 or WAV.';};
    audio.addEventListener('error',failed);
    note.textContent=(automatic?'Queue advanced to ':'Selected ')+item.title+'.';
    audio.addEventListener('ended',()=>{
      if(audio!==handle||!section.isConnected||currentView()!==view)return;
      const next=queued();
      const active=doc.activeElement;
      const queueHadFocus=queuePanel.contains(active);
      const playerHadFocus=player.contains(active);
      setQueue(null);
      if(next)playTrack(next,list.querySelector('[data-sample-track="'+next.id+'"]')??origin,{automatic:true,restoreFocus:queueHadFocus||playerHadFocus});
      else if(queueHadFocus)close.focus();
    },{once:true});
    audio.play().catch(failed);
    if(!automatic||restoreFocus)close.focus();
  }
  function showTracks(query=browse.query.trim().toLocaleLowerCase('en-GB')){
    list.replaceChildren();
    const eligible=state.list(view,result).filter(item=>scope==='all'||(scope==='saved'?state.isSaved(view,item.id):state.inPlaylist(view,result,playlistId,item.id)));
    const tracks=eligible.filter(item=>[item.title,item.description,item.scope].some(text=>text?.toLocaleLowerCase('en-GB').includes(query)));
    if(!tracks.length)list.append(make('li',!eligible.length&&scope==='saved'?'No saved tracks yet.':!eligible.length&&scope==='playlist'?'No tracks in this playlist yet.':'No matching tracks.'));
    for(const item of tracks){
      const li=make('li'),play=button('Play '+item.title);
      play.dataset.sampleTrack=item.id;
      li.append(make('h3',item.title),make('p',item.scope),play);
      if(item.description)li.insertBefore(make('p',item.description),play);
      play.onclick=()=>playTrack(item,play);
      const saveLabel=saved=>(saved?'Unsave ':'Save ')+item.title;
      const save=button(saveLabel(state.isSaved(view,item.id)));
      save.onclick=()=>{
        if(!section.isConnected||currentView()!==view)return;
        const saved=state.toggleSaved(view,result,item.id);
        if(saved===null)return;
        if(scope==='saved'&&!saved){
          searchControls.querySelector('input').dispatchEvent(new Event('input'));
          savedTracks.focus();
        }else save.textContent=saveLabel(saved);
        note.textContent=(saved?'Saved ':'Unsaved ')+item.title+'.';
      };
      li.append(save);
      if(playlistId){
        const playlistLabel=added=>(added?'Remove from playlist: ':'Add to playlist: ')+item.title;
        const put=button(playlistLabel(state.inPlaylist(view,result,playlistId,item.id)));
        put.onclick=()=>{
          if(!here()||!list.contains(put))return;
          const added=state.togglePlaylist(view,result,playlistId,item.id);
          if(added===null)return;
          if(scope==='playlist'&&!added){redraw();showPlaylist.focus();}
          else put.textContent=playlistLabel(added);
          note.textContent=(added?'Added to playlist: ':'Removed from playlist: ')+item.title+'.';
        };
        li.append(put);
      }
      if(demos.some(track=>track.id===item.id)){
        const addNext=button('Play next: '+item.title);
        addNext.onclick=()=>{
          if(!section.isConnected||currentView()!==view||!state.source(view,result,item.id))return;
          if(playingId===item.id&&!audio?.ended){note.textContent=item.title+' is already playing.';return;}
          setQueue(item.id);note.textContent='Queued '+item.title+'.';
        };
        li.append(addNext);
      }
      if(item.scope==='Only me'){
        const remove=button('Remove '+item.title);
        remove.onclick=()=>{
          if(currentView()!==view||!state.remove(view,item.id))return;
          if(playingId===item.id)stop();
          searchControls.querySelector('input').dispatchEvent(new Event('input'));heading.focus();note.textContent='Removed from this preview. The original file is unchanged.';
        };
        li.append(remove);
      }
      list.append(li);
    }
    return tracks.length;
  }
  active.set(target,()=>{stop();active.delete(target);});
  const searchControls=sampleMediaSearch(doc,'track',browse,query=>showTracks(query));
  const library=make('section');library.setAttribute('aria-labelledby','sample-music-library-title');
  const libraryHeading=Object.assign(make('h3','Track library'),{id:'sample-music-library-title'});
  library.append(libraryHeading,searchControls,formats,management,
    make('p','Saved tracks are private to this sample viewer and clear on refresh.'),list);
  section.append(note,player,queuePanel,library);
  if(view==='owner'){
    const openAudio=button('Add audio');openAudio.onclick=()=>openEditor('audio');choice.append(openAudio);
    const form=audioForm=make('form');form.hidden=true;
    const title=Object.assign(make('input'),{placeholder:'Audio title',required:true,maxLength:96});
    const description=Object.assign(make('textarea'),{placeholder:'Audio description (optional)',maxLength:400,rows:5,className:'media-description-field'});
    for(const field of [title,description])field.setAttribute('aria-label',field.placeholder);
    const file=Object.assign(make('input'),{type:'file',id:'sample-music-file',accept:'audio/mpeg,audio/wav,.mp3,.wav',required:true});
    const label=Object.assign(make('label','Choose an audio file'),{htmlFor:file.id});
    const add=button('Add to private preview');add.type='submit';
    form.append(make('h3','Add your own audio'),make('p','Choose an MP3 or WAV. It stays Only me in this tab and clears when you refresh. Nothing is uploaded.'),title,description,label,file,add);
    form.onsubmit=async e=>{
      e.preventDefault();
      if(add.disabled||!addDialog.open||activeEditor!=='audio'||!here())return;
      const attempt=editorEpoch;
      add.disabled=true;editorStatus.textContent='Checking your audio file…';
      const stillHere=()=>here()&&target.contains(form)&&addDialog.open&&activeEditor==='audio'&&attempt===editorEpoch;
      try{
        if(!await state.add(view,file.files?.[0],title.value,description.value,stillHere)){
          if(stillHere())editorStatus.textContent='Choose a valid MP3 or WAV and enter a title.';
          return;
        }
        if(!stillHere())return;
        form.reset();searchControls.querySelector('input').value='';searchControls.querySelector('input').dispatchEvent(new Event('input'));note.textContent='Added to your private audio. Press Play to listen.';
        closeAdd();
      }catch{if(stillHere())editorStatus.textContent='Could not open that audio file.';}
      finally{add.disabled=false;}
    };
    addDialog.insertBefore(form,editorStatus);
  }
  target.replaceChildren(section);
}
