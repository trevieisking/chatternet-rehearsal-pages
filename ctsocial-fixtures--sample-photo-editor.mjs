// One fictional photo, edited in memory. Nothing is uploaded or written to the gallery.
const seedId='sample-photo-garden';
const prefix='data:image/png;base64,';
const maxOps=20;
export const samplePhotoEditorRoute='#photo='+seedId+'&from=mine';

export function samplePhotoEditor(dialog,stage,{src,alt,authorised}){
  const doc=dialog.ownerDocument,win=doc.defaultView;
  const create=(name,text='')=>Object.assign(doc.createElement(name),{textContent:text});
  const button=(name,action)=>Object.assign(create('button',name),{type:'button',onclick:action});
  const controls=create('section');controls.className='sample-photo-editor';
  const note=create('p');note.setAttribute('role','status');
  const panel=create('section');panel.hidden=true;
  const heading=Object.assign(create('h3','Edit the sample photo'),{tabIndex:-1});
  const size=create('p');
  const output=create('canvas');output.className='sample-photo-working-copy';output.setAttribute('role','img');output.setAttribute('aria-label','Working copy: '+alt);
  const cropBox=create('fieldset');cropBox.hidden=true;
  const cropFields=create('div');cropFields.className='sample-photo-crop-fields';
  const cropGuide=create('p','Measurements are in pixels on the current working copy.');
  const cropPreview=create('canvas');cropPreview.className='sample-photo-crop-preview';cropPreview.hidden=true;
  cropPreview.setAttribute('role','img');cropPreview.setAttribute('aria-label','Proposed crop: '+alt);
  const cropSize=create('p');cropSize.setAttribute('role','status');
  const numberField=(name)=>{
    const label=create('label',name);
    const input=Object.assign(create('input'),{type:'number',min:name==='Left'||name==='Top'?'0':'1',step:'1',required:true});
    label.append(input);cropFields.append(label);return input;
  };
  const fields=['Left','Top','Width','Height'].map(numberField);
  const original=new win.Image();
  let ops=[],epoch=0,edited=null,opening=false,loaded=false;
  const live=()=>dialog.open&&controls.isConnected&&authorised();
  const active=()=>live()&&!panel.hidden;
  const ready=()=>active()&&loaded;
  const fresh=(w,h)=>Object.assign(create('canvas'),{width:w,height:h});
  const context=canvas=>{const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');return ctx;};
  const sizeText=(w,h)=>w+' × '+h+' px';
  function save(blob,kind){
    if(!live()||!blob?.size)return;
    const ref=win.URL.createObjectURL(blob);
    const anchor=Object.assign(create('a'),{href:ref,download:seedId+'-'+kind+'.png'});
    anchor.hidden=true;dialog.append(anchor);
    try{
      anchor.click();
      note.textContent='Download requested. Check your device’s downloads.';
    }finally{
      anchor.remove();
      // The browser takes over the explicitly requested file before the temporary URL is released.
      win.setTimeout(()=>win.URL.revokeObjectURL(ref),1000);
    }
  }
  const originalDownload=button('Download original',()=>{
    if(!live())return;
    try{
      if(!src.startsWith(prefix))throw Error('Unexpected image');
      const bytes=Uint8Array.from(win.atob(src.slice(prefix.length)),c=>c.charCodeAt(0));
      save(new win.Blob([bytes],{type:'image/png'}),'original');
    }catch{note.textContent='The original sample photo could not be downloaded.';}
  });
  const editedDownload=button('Download edited copy',()=>{if(ready()&&edited)save(edited,'edited');});
  editedDownload.disabled=true;
  function paint(){
    edited=null;editedDownload.disabled=true;
    const frame=++epoch;
    let working=fresh(original.naturalWidth,original.naturalHeight);
    context(working).drawImage(original,0,0);
    for(const op of ops){
      const next=op.kind==='crop'?fresh(op.w,op.h):fresh(working.height,working.width);
      const ctx=context(next);
      if(op.kind==='crop')ctx.drawImage(working,op.x,op.y,op.w,op.h,0,0,op.w,op.h);
      else{ctx.translate(next.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(working,0,0);}
      working=next;
    }
    output.width=working.width;output.height=working.height;
    context(output).drawImage(working,0,0);
    size.textContent='Working copy: '+sizeText(output.width,output.height);
    undo.disabled=reset.disabled=!ops.length;
    crop.disabled=rotate.disabled=ops.length>=maxOps;
    if(ops.length>=maxOps)note.textContent='Edit limit reached. Undo or reset to continue.';
    if(ops.length)output.toBlob(blob=>{
      if(!ready()||frame!==epoch)return;
      if(!blob?.size||blob.type!=='image/png'){note.textContent='Could not prepare the edited image. Try another edit.';return;}
      edited=blob;editedDownload.disabled=false;
    },'image/png');
  }
  function cropValues(){
    const [x,y,w,h]=fields.map(field=>field.valueAsNumber);
    if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1||x+w>output.width||y+h>output.height)return null;
    return {kind:'crop',x,y,w,h};
  }
  function previewCrop(){
    if(!ready()||cropBox.hidden)return;
    const op=cropValues();
    cropPreview.hidden=!op;
    if(!op){cropSize.textContent='Enter whole numbers for a crop inside the working copy.';return;}
    cropPreview.width=op.w;cropPreview.height=op.h;
    context(cropPreview).drawImage(output,op.x,op.y,op.w,op.h,0,0,op.w,op.h);
    cropSize.textContent='Crop preview: '+sizeText(op.w,op.h);
  }
  function closeCrop(focus=false){
    cropBox.hidden=true;cropPreview.hidden=true;cropPreview.width=0;cropPreview.height=0;cropSize.textContent='';
    if(focus)(crop.disabled?undo:crop).focus();
  }
  function redraw(message){
    try{note.textContent=message;paint();}
    catch{note.textContent='This browser could not prepare the working copy.';}
  }
  const crop=button('Crop',()=>{
    if(!ready()||ops.length>=maxOps)return;
    const defaults=[0,0,output.width,output.height], max=[output.width-1,output.height-1,output.width,output.height];
    fields.forEach((field,i)=>{field.max=max[i];field.value=defaults[i];});
    cropBox.hidden=false;previewCrop();fields[0].focus();
  });
  const apply=button('Apply crop',()=>{
    if(!ready()||cropBox.hidden||ops.length>=maxOps)return;
    const op=cropValues();
    if(!op){previewCrop();fields[0].focus();return;}
    ops.push(op);redraw('Crop applied.');closeCrop(true);
  });
  const rotate=button('Rotate 90° right',()=>{
    if(!ready()||ops.length>=maxOps)return;
    closeCrop();ops.push({kind:'rotate'});redraw('Rotated 90° right.');
    if(rotate.disabled)undo.focus();
  });
  const undo=button('Undo last edit',()=>{
    if(!ready()||!ops.length)return;
    closeCrop();ops.pop();redraw('Last edit undone.');
    if(undo.disabled)crop.focus();
  });
  const reset=button('Reset to original',()=>{
    if(!ready()||!ops.length)return;
    closeCrop();ops=[];redraw('Working copy reset.');crop.focus();
  });
  function discard(){
    epoch++;ops=[];edited=null;opening=false;
    editedDownload.disabled=true;output.width=0;output.height=0;
    closeCrop();panel.hidden=true;stage.hidden=false;edit.hidden=false;edit.disabled=false;
  }
  const done=button('Done editing',()=>{
    if(!active())return;
    discard();note.textContent='Editing closed. The sample original is unchanged.';edit.focus();
  });
  const edit=button('Edit photo',async()=>{
    if(!live()||opening||!panel.hidden)return;
    opening=true;edit.disabled=true;
    const openingEpoch=++epoch;
    try{
      if(!loaded){
        original.src=src;await original.decode();
        if(original.naturalWidth!==320||original.naturalHeight!==190)throw Error('Unexpected sample dimensions');
        loaded=true;
      }
      if(!live()||openingEpoch!==epoch)return;
      panel.hidden=false;stage.hidden=true;edit.hidden=true;
      note.textContent='Edits are temporary. Download your edited copy before closing.';
      paint();heading.focus();
    }catch{
      if(live()&&openingEpoch===epoch){discard();note.textContent='This sample photo could not be opened for editing.';edit.focus();}
    }finally{opening=false;edit.disabled=false;}
  });
  cropBox.append(create('legend','Crop working copy'),cropGuide,cropFields,cropPreview,cropSize,apply,button('Cancel crop',()=>{if(ready())closeCrop(true);}));
  cropFields.addEventListener('input',previewCrop);
  panel.append(heading,size,output,crop,rotate,undo,reset,cropBox,editedDownload,done);
  controls.append(edit,originalDownload,panel,note);
  dialog.addEventListener('close',discard);
  return controls;
}
