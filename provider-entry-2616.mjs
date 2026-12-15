import config from './config.mjs?v=2616ae94';
import {createClient} from './supabase.mjs';
import {providerClient,providerFlow} from './provider-auth.mjs';
import {staticMember} from './session.mjs';

const byId=id=>document.getElementById(id);
const button=byId('enter'),view=byId('view'),status=byId('status'),actions=byId('actions'),entry=byId('entry');
const node=(tag,value)=>Object.assign(document.createElement(tag),{textContent:String(value??'')});
let active=false;
function makeLink(kind,id,name){
 if(typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))return node('span',name);
 const a=node('a',name);a.href='#'+kind+'/'+id;return a;
}
function render({type,route,data}){
 view.replaceChildren();
 if(type==='signed-out'){
  active=false;entry.hidden=false;actions.hidden=true;status.textContent='Signed out.';
  return;
 }
 if(type==='checking'){status.textContent='Checking access…';return;}
 if(type==='unavailable'){status.textContent='This page is unavailable.';return;}
 active=true;actions.hidden=false;entry.hidden=true;status.textContent='Read-only rehearsal.';
 if(route.kind==='profile'){view.append(node('h2',data.name),node('p',data.about));return;}
 view.append(node('h2',route.kind==='feed'?'Feed':data.title));
 const posts=route.kind==='feed'?data:data.posts;
 for(const p of Array.isArray(posts)?posts:[]){
  const card=node('article','');card.append(node('p',p.body));
  if(route.kind==='feed')card.append(makeLink('group',p.group_id,p.title));
  view.append(card);
 }
 if(!posts?.length)view.append(node('p','No posts to show.'));
 if(route.kind==='group'&&data.profile_id)view.append(makeLink('profile',data.profile_id,'Open profile'));
}
async function boot(){
 if(!config)return;
 const loc=new URL(location.href),callback=new URL(config.callback);
 if(loc.origin!==callback.origin||loc.pathname!==callback.pathname)return;
 let client;try{client=providerClient({createClient,key:config.key,tabStorage:sessionStorage});}catch{status.textContent='The isolated sign-in connection is unavailable.';return;}
 const app=staticMember({client,render});
 const flow=providerFlow({auth:client.auth,tabStorage:sessionStorage,callback:callback.href,
  go:url=>location.assign(url),clean:url=>history.replaceState(null,'',url)});
 let inProgress=false;
 const emailMode=config.provider==='email';
 const email=byId('email');byId('email-entry').hidden=!emailMode;
 button.textContent=emailMode?'Send sign-in link':'Continue to sign in';
 button.disabled=false;status.textContent=emailMode?'Enter the email for your approved test account.':'Continue with '+config.provider+'.';
 button.addEventListener('click',async()=>{
  if(inProgress)return;inProgress=true;button.disabled=true;
  if(emailMode){
   const value=email.value.trim().toLowerCase();
   if(!globalThis.crypto?.subtle||typeof config.testMailboxHash!=='string'){
    status.textContent='Sign-in is off for this build.';inProgress=false;button.disabled=false;return;
   }
   const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
   const digest=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
   if(digest!==config.testMailboxHash){
    status.textContent='Use the approved rehearsal mailbox only.';inProgress=false;button.disabled=false;return;
   }
   const requested=await flow.requestEmail(value,location.hash||'#feed');
   status.textContent=requested?'If this account can sign in, a link will arrive. Open it in this tab.':'Sign-in link could not be requested.';
   inProgress=false;button.disabled=false;return;
  }
  if(!await flow.begin(config.provider,location.hash||'#feed')){
   status.textContent='Sign-in could not start.';button.disabled=false;inProgress=false;
  }
 });
 byId('logout').addEventListener('click',()=>void app.signOut());
 const resume=()=>{if(active&&!document.hidden&&navigator.onLine)void app.open(location.hash);};
 addEventListener('hashchange',resume);
 addEventListener('offline',()=>{if(active||inProgress)app.pause();});
 addEventListener('online',resume);
 addEventListener('pagehide',()=>{if(active||inProgress)app.pause();});
 addEventListener('pageshow',e=>{if(e.persisted)resume();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(active||inProgress)app.pause();}else resume();});
 if(loc.search){
  inProgress=true;button.disabled=true;status.textContent='Checking sign-in…';
  try{
   const route=await flow.complete(loc.href);
   if(route){
    history.replaceState(null,'',callback.href+route);
    await app.openProviderSession(route);
    if(!active)status.textContent='This account isn’t approved for Chatternet.';
   }else status.textContent='Sign-in could not be verified. Start again.';
  }finally{inProgress=false;button.disabled=false;}
 }
}
void boot().catch(()=>{status.textContent='Sign-in is unavailable.';button.disabled=true;});
