// Local site-admin role rehearsal only. Not an authorization provider.
export function makeSampleApprovalQueue(){
  const records=new Map();
  let sequence=0;
  const member=view=>view==='owner'||view==='member';
  const isAdmin=view=>view==='moderator';
  function submit(view,kind,key,label,details,outcome){
    if(!member(view)||!['hobby','dating','market','market-report'].includes(kind)||typeof outcome!=='function')return null;
    if([...records.values()].some(r=>r.kind===kind&&r.key===key&&r.status==='Pending'))return null;
    if(records.size>=100)return null;
    const id='review-'+(++sequence);
    records.set(id,{id,view,kind,key,label,details,status:'Pending',outcome});
    return id;
  }
  function cancel(view,kind,key){
    for(const r of records.values())if(r.view===view&&r.kind===kind&&r.key===key&&r.status==='Pending')r.status='Withdrawn';
  }
  function list(view,kind=null){
    return [...records.values()].filter(r=>(isAdmin(view)||r.view===view)&&(!kind||r.kind===kind))
      .map(({id,kind,label,details,status})=>({id,kind,label,details,status}));
  }
  function decide(view,id,status){
    const r=records.get(id);
    if(!isAdmin(view)||r?.status!=='Pending'||!(r.kind==='market-report'?['Listing hidden','Dismissed']:['Approved','Declined']).includes(status))return false;
    if(r.outcome(status)!==true)return false;
    r.status=status;return true;
  }
  return {submit,cancel,list,decide,isAdmin};
}
export function renderSampleApprovalQueue(target,queue,view,currentView){
  const doc=target.ownerDocument;
  const make=(tag,label='')=>Object.assign(doc.createElement(tag),{textContent:label});
  const page=make('section');page.className='card';
  const h=make('h2','Site admin approvals');h.tabIndex=-1;page.append(h);
  const status=make('p');status.setAttribute('role','status');
  if(!queue.isAdmin(view)){page.append(make('p','Only the sample site admin can review submissions.'));target.replaceChildren(page);return;}
  const back=Object.assign(make('a','Back to moderation reports'),{href:'#moderation',className:'community-back'});
  const body=make('div');
  page.append(make('p','Fictional queue. Decisions affect only this open preview; nothing goes live.'),back,status,body);
  function draw(){
    body.replaceChildren();
    const rows=queue.list(view);
    for(const [kind,label] of [['hobby','Dating hobbies'],['dating','Dating profiles'],['market','Chattermarket listings'],['market-report','Chattermarket reports']]){
      const section=make('section');section.append(make('h3',label));
      const items=rows.filter(r=>r.kind===kind);
      if(!items.length)section.append(make('p','No submissions yet.'));
      for(const row of items){
        const article=make('article');article.className='card';
        article.append(make('h4',row.label),make('p',row.details.text),make('p',row.status));
        if(row.details.shopSection)article.append(make('p','Seller shop section: '+row.details.shopSection));
        if(row.details.currency)article.append(make('p','Listing currency: '+row.details.currency));
        for(const line of row.details.saleSummary??[])article.append(make('p',line));
        for(const option of row.details.listingOptions??[]){
          article.append(make('p','Option: '+option.name+(option.price?' · '+option.price:'')+(option.available===false?' · Unavailable':'')));
          if(option.netWeight)article.append(make('p','Option net weight: '+option.netWeight+' g'));
          if(option.stock!=null)article.append(make('p','Option stock: '+option.stock));
          if(option.photo){const img=make('img');img.src=option.photo.src;img.alt=option.photo.alt;img.className='sample-post-picture market-thumbnail';article.append(img);}
        }
        if(row.details.sellerTerms){
          const terms=row.details.sellerTerms;
          article.append(make('p',terms.kind==='auction-preview'?'Auction terms preview. No payment reference.':terms.kind==='provider-preview'?'Seller payment preference: '+(terms.provider??'Not connected')+'. No checkout enabled.':'Payment reference for review only: '+terms.reference),make('p','Seller agreement: '+(terms.agreement||'link submitted')),make('p','Refund policy: '+(terms.refund||'link submitted')));
          if(terms.agreementURL)article.append(make('p','Agreement reference: '+terms.agreementURL));
          if(terms.refundURL)article.append(make('p','Refund reference: '+terms.refundURL));
          article.append(make('p','Sample approval does not verify a payment endpoint or enable buying.'));
        }
        for(const photo of row.details.photos??[]){
          const image=make('img');image.src=photo.src;image.alt=photo.alt;image.className='sample-post-picture market-thumbnail';article.append(image);
        }
        if(row.status==='Pending')for(const [choice,verb] of (kind==='market-report'?[['Listing hidden','Hide reported listing'],['Dismissed','Dismiss report']]:[['Approved','Approve and publish'],['Declined','Decline']])){
          const button=make('button',verb);button.type='button';
          button.setAttribute('aria-label',verb+': '+row.label);
          button.onclick=()=>{
            if(currentView()!==view||!target.contains(button)||!queue.decide(view,row.id,choice))return;
            status.textContent=row.label+' · '+choice;draw();h.focus();
          };
          article.append(button);
        }
        section.append(article);
      }
      body.append(section);
    }
  }
  target.replaceChildren(page);draw();
}
