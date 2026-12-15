// Private draft: only a provider-neutral, read-only static member controller.
// The integration must supply a dedicated ephemeral Supabase client. The database enforces
// admission and per-record access; this controller is not an authorization boundary.
const exactId=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export function staticRoute(hash){
  if(hash===''||hash==='#feed')return {kind:'feed',id:null};
  const matched=/^#(group|profile)\/([0-9a-f-]+)$/.exec(hash);
  return matched&&exactId.test(matched[2])?{kind:matched[1],id:matched[2]}:null;
}
export function staticMember({client,render}){
  let identity=null,generation=0,queue=Promise.resolve(),pending=null;
  const serial=work=>{const run=queue.then(work);queue=run.catch(()=>{});return run;};
  const clear=()=>{++generation;pending?.abort();pending=null;return generation;};
  const show=(type,route=null,data=null)=>render({type,route,data});
  const quit=async()=>{try{await client.auth.signOut({scope:'local'});}catch{}};
  const read=(route,signal)=>client.rpc('ct_release_read',{p_kind:route.kind,p_id:route.id}).abortSignal(signal);
  const view=(route,data)=>route.kind==='feed'?Array.isArray(data):
    data&&typeof data==='object'&&!Array.isArray(data)&&data.id===route.id;
  async function open(hash){
    const route=staticRoute(hash), revision=clear();
    if(!identity){show('signed-out');return false;}
    if(!route){show('unavailable');return false;}
    show('checking',route);const controller=new AbortController();pending=controller;
    try{
      const result=await read(route,controller.signal);
      if(generation!==revision||controller.signal.aborted)return false;
      if(result?.error||!view(route,result?.data)){show('unavailable',route);return false;}
      show('ready',route,result.data);return true;
    }catch{if(generation===revision)show('unavailable',route);return false;}
    finally{if(pending===controller)pending=null;}
  }
  function verifyAndOpen(verify,hash){
    const revision=clear();identity=null;show('checking');
    return serial(async()=>{
      if(generation!==revision)return false;
      try{
        const result=await verify();
        const id=result?.data?.user?.id;
        if(!id||result.error||generation!==revision){await quit();if(generation===revision)show('signed-out');return false;}
        // An empty array is valid for a newly approved member. Null never opens a member page.
        const gate=new AbortController();pending=gate;
        const admission=await read({kind:'feed',id:null},gate.signal);
        if(pending===gate)pending=null;
        if(generation!==revision||admission?.error||!Array.isArray(admission?.data)){
          await quit();if(generation===revision)show('signed-out');return false;
        }
        identity=id;
        if(hash==='#feed'||hash===''){show('ready',{kind:'feed',id:null},admission.data);return true;}
        return open(hash);
      }catch{await quit();if(generation===revision)show('signed-out');return false;}
    });
  }
  function signIn(email,password,hash='#feed'){
    return verifyAndOpen(()=>client.auth.signInWithPassword({email,password}),hash);
  }
  function openProviderSession(hash='#feed'){
    return verifyAndOpen(()=>client.auth.getUser(),hash);
  }
  function signOut(){clear();identity=null;show('signed-out');return serial(quit);}
  function pause(){clear();show(identity?'checking':'signed-out');}
  return {signIn,openProviderSession,signOut,open,pause};
}
