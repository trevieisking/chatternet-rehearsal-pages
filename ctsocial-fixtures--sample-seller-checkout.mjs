// Turn supported seller inputs into inert review data; never insert markup or load Stripe.
function stripePaymentLink(value){
  if(typeof value!=='string'||!/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]{6,100}$/.test(value.trim()))return null;
  return value.trim();
}
export function sampleSellerTarget(mode,raw){
  if(typeof raw!=='string'||raw.length>3500)return null;
  if(mode==='link'){
    const link=stripePaymentLink(raw);
    return link?{provider:'Stripe',kind:'link',reference:link}:null;
  }
  if(mode!=='button')return null;
  const value=raw.trim();
  const anchor=/^<a\s+href\s*=\s*(["'])([^"'<>\r\n]+)\1\s*>[^<>]{1,140}<\/a>$/i.exec(value);
  if(anchor){
    const link=stripePaymentLink(anchor[2]);
    return link?{provider:'Stripe',kind:'link',reference:link}:null;
  }
  const markup=value.replace(/^<script\s+(?:async\s+src\s*=\s*(["'])https:\/\/js\.stripe\.com\/v3\/buy-button\.js\1|src\s*=\s*(["'])https:\/\/js\.stripe\.com\/v3\/buy-button\.js\2\s+async)\s*>\s*<\/script>\s*/i,'');
  const button=/^<stripe-buy-button((?:\s+(?:buy-button-id|publishable-key)\s*=\s*(?:"[^"<>]*"|'[^'<>]*'))+)\s*>\s*<\/stripe-buy-button>$/i.exec(markup);
  if(!button)return null;
  const attrs=[...button[1].matchAll(/(buy-button-id|publishable-key)\s*=\s*(["'])(.*?)\2/gi)];
  if(attrs.length!==2||new Set(attrs.map(x=>x[1].toLowerCase())).size!==2)return null;
  const data=Object.fromEntries(attrs.map(x=>[x[1].toLowerCase(),x[3]]));
  if(!/^buy_btn_[a-z0-9]{8,80}$/i.test(data['buy-button-id'])||!/^pk_(?:live|test)_[a-z0-9]{8,120}$/i.test(data['publishable-key']))return null;
  return {provider:'Stripe',kind:'button-reference',reference:data['buy-button-id']};
}
function checkoutText(value){return typeof value==='string'?value.trim():'';}
function checkoutPolicyURL(value){
  const raw=checkoutText(value);
  if(!raw)return '';
  try{
    const url=new URL(raw);
    if(raw.length<=500&&/^https:\/\//i.test(raw)&&url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.includes('.')&&!url.port)return url.href;
  }catch{}
  return null;
}
function checkoutPolicy(value,fallbackURL){
  const raw=checkoutText(value),explicit=checkoutText(fallbackURL);
  if(raw.length>2000)return null;
  if(raw&&!/\s/.test(raw)&&/^[a-z][a-z0-9+.-]*:/i.test(raw)){
    const url=checkoutPolicyURL(raw);
    return url?{text:'',url}:null;
  }
  const url=checkoutPolicyURL(explicit);
  return url!==null&&(raw||url)?{text:raw,url}:null;
}
export function sampleSellerCheckout(input){
  if(!input||input.mode==='off')return {ok:true,checkout:null};
  const value=checkoutText(input.value);
  const existing=input.existingTarget;
  if(input.mode==='auto'&&!value&&!existing&&!checkoutText(input.agreement)&&!checkoutText(input.refund))return {ok:true,checkout:null};
  if(input.mode==='auction-preview'){
    if(value)return {ok:false,reason:'The auction preview does not accept payment references.'};
    if(!checkoutText(input.agreement)&&!checkoutText(input.refund))return {ok:true,checkout:null};
    const agreement=checkoutPolicy(input.agreement),refund=checkoutPolicy(input.refund);
    if(!agreement||!refund)return {ok:false,reason:'Add both the seller agreement and refund policy for review.'};
    return {ok:true,checkout:{kind:'auction-preview',agreement:agreement.text,refund:refund.text,agreementURL:agreement.url,refundURL:refund.url}};
  }
  const validated=input.mode==='auto'?sampleSellerTarget('link',value)??sampleSellerTarget('button',value):sampleSellerTarget(input.mode,value);
  const target=validated??((input.mode==='keep'||input.mode==='auto'&&!value)&&existing?existing:null);
  const agreement=checkoutPolicy(input.agreement,input.agreementURL),refund=checkoutPolicy(input.refund,input.refundURL);
  if(!target)return {ok:false,reason:'Add a Stripe payment URL or generated Stripe Buy Button code.'};
  if(!agreement||!refund)return {ok:false,reason:'Add both the seller agreement and refund policy. Each can be readable text or a full HTTPS link.'};
  return {ok:true,checkout:{provider:target.provider,kind:target.kind,reference:target.reference,agreement:agreement.text,refund:refund.text,agreementURL:agreement.url,refundURL:refund.url}};
}
