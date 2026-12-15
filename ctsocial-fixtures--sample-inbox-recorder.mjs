// The browser supplies the audio only after an explicit Record action.
export function makeSampleInboxRecorder({media,Recorder,limitMs=30000,onState,onBlob}){
  let serial=0,phase='idle',stream=null,recorder=null,timer=null,chunks=[];
  const release=value=>{for(const track of value?.getTracks()??[])track.stop();};
  function free(){
    if(timer!==null)clearTimeout(timer);
    timer=null;
    release(stream);stream=null;
  }
  function reset(message=''){
    serial++;
    phase='idle';
    const old=recorder;
    recorder=null;chunks=[];
    if(old&&old.state!=='inactive')try{old.stop();}catch{}
    free();
    if(message)onState('idle',message);
  }
  function cancel(notify=false){
    reset(notify?'Recording discarded. Nothing was sent.':'');
  }
  function stop(){
    if(phase!=='recording'||!recorder)return;
    phase='stopping';onState(phase,'Finishing your recording…');
    try{recorder.stop();free();}
    catch{reset('Could not save that recording. Try again or attach a file.');}
  }
  async function start(){
    if(phase!=='idle')return;
    if(typeof media?.getUserMedia!=='function'||typeof Recorder!=='function'){
      onState('idle','Recording is unavailable here. You can still attach an audio file.');return;
    }
    const run=++serial;
    phase='pending';onState(phase,'Waiting for microphone permission…');
    try{
      const input=await media.getUserMedia({audio:true,video:false});
      if(run!==serial||phase!=='pending'){release(input);return;}
      stream=input;
      const current=recorder=new Recorder(stream);
      chunks=[];
      current.addEventListener('dataavailable',e=>{if(run===serial&&e.data?.size)chunks.push(e.data);});
      current.addEventListener('error',()=>{if(run===serial)reset('Recording failed. Try again or attach a file.');});
      current.addEventListener('stop',()=>{
        if(run!==serial)return;
        if(phase!=='stopping'){reset('The microphone stopped before the draft was saved.');return;}
        const type=current.mimeType||chunks[0]?.type||'';
        const blob=new Blob(chunks,{type});
        reset();
        const accepted=blob.size>0&&onBlob(blob);
        onState('idle',accepted?'Recording added to this draft. Nothing was sent.':'No recording was saved. Try again or attach a file.');
      });
      current.start();
      phase='recording';onState(phase,'Recording… Press Stop to keep it, or Discard.');
      timer=setTimeout(stop,limitMs);
    }catch(e){
      if(run===serial)reset(e?.name==='NotAllowedError'?'Microphone permission wasn’t granted. You can still attach an audio file.':'Microphone unavailable. You can still attach an audio file.');
    }
  }
  return {start,stop,cancel};
}
