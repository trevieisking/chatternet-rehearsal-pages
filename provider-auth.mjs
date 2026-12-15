// Candidate only: provider-hosted sign-in for a static shell. No direct password form.
import {staticRoute} from './session.mjs';
const origin='https://dkkzidrxaprujbqlpwyk.supabase.co';
const storageKey='chatternet-static-external-v1';
const recordKey=storageKey+'-return';
const verifierKey=storageKey+'-code-verifier';
const ttl=10*60*1000;
const validProvider=new Set(['google','github']);

export function onlyVerifierPersists(tabStorage){
 const memory=new Map();
 return {
  getItem:key=>key===verifierKey?tabStorage.getItem(key):(memory.get(key)??null),
  setItem:(key,value)=>{if(key===verifierKey)tabStorage.setItem(key,value);else memory.set(key,value);},
  removeItem:key=>{if(key===verifierKey)tabStorage.removeItem(key);else memory.delete(key);}
 };
}
export function providerClient({createClient,key,tabStorage}){
 if(!/^sb_publishable_[A-Za-z0-9_-]{16,128}$/.test(key??''))throw Error('Static rehearsal connection is off.');
 return createClient(origin,key,{auth:{flowType:'pkce',storageKey,storage:onlyVerifierPersists(tabStorage),
  persistSession:true,detectSessionInUrl:false,autoRefreshToken:false}});
}
export function providerFlow({auth,tabStorage,callback,go,clean,now=Date.now}){
 const target=new URL(callback);
 if(target.protocol!=='https:'||target.search||target.hash||target.username||target.password)
  throw Error('Exact HTTPS callback URL required.');
 let inFlight=false;
 return {
  async begin(provider,hash){
   if(inFlight||!validProvider.has(provider)||!staticRoute(hash))return false;
   inFlight=true;
   try{
    tabStorage.removeItem(verifierKey);tabStorage.removeItem(recordKey);
    const {data,error}=await auth.signInWithOAuth({provider,options:{redirectTo:target.href,skipBrowserRedirect:true}});
    if(error||!data?.url)return false;
    const url=new URL(data.url);
    if(url.origin!==origin||url.pathname!=='/auth/v1/authorize'||url.username||url.password||
      url.searchParams.get('provider')!==provider||url.searchParams.get('redirect_to')!==target.href||
      url.searchParams.get('code_challenge_method')!=='s256'||!url.searchParams.get('code_challenge')||
      !tabStorage.getItem(verifierKey))return false;
    tabStorage.setItem(recordKey,JSON.stringify({route:hash,at:now(),callback:target.href}));
    go(url.href);
    return true;
   }catch{return false;}
   finally{inFlight=false;}
  },
  async requestEmail(email,hash){
   if(inFlight||typeof email!=='string'||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||
     !staticRoute(hash))return false;
   inFlight=true;
   try{
    tabStorage.removeItem(verifierKey);tabStorage.removeItem(recordKey);
    const {error}=await auth.signInWithOtp({email,options:{emailRedirectTo:target.href,shouldCreateUser:false}});
    if(error||!tabStorage.getItem(verifierKey))return false;
    tabStorage.setItem(recordKey,JSON.stringify({route:hash,at:now(),callback:target.href}));
    return true;
   }catch{return false;}
   finally{inFlight=false;}
  },
  async complete(current){
   if(inFlight)return null;
   const url=new URL(current);
   if(url.origin!==target.origin||url.pathname!==target.pathname)return null;
   inFlight=true;
   try{
    if(!url.search&&!url.hash)return null;
    const code=url.searchParams.get('code');
    const record=JSON.parse(tabStorage.getItem(recordKey)??'null');
    tabStorage.removeItem(recordKey);
    clean(target.href);
    if(!record||record.callback!==target.href||!Number.isSafeInteger(record.at)||record.at>now()||
      now()-record.at>ttl||!staticRoute(record.route)||url.hash||url.searchParams.size!==1||
      !code||code.length>2048||!tabStorage.getItem(verifierKey))return null;
    const {data,error}=await auth.exchangeCodeForSession(code);
    return !error&&data?.user?.id&&data?.session?record.route:null;
   }catch{return null;}
   finally{tabStorage.removeItem(verifierKey);inFlight=false;}
  }
 };
}
