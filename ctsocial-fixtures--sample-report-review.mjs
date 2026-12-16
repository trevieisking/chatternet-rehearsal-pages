export function renderSampleReportReview(target,state,{view,currentView}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const heading=text=>Object.assign(make('h2',text),{tabIndex:-1});
  const page=make('section');page.className='card';
  if(view!=='moderator'){
    page.append(heading('Moderation unavailable'),make('p','This page is only available in the sample moderator view.'));
    target.replaceChildren(page);return;
  }
  const title=heading('Moderation');
  const status=make('p');status.setAttribute('role','status');
  const filter=Object.assign(make('select'),{id:'sample-review-filter'});
  const filters=new Map([['open','Open reports'],['decided','Reviewed reports'],['follow-up','Needs follow-up'],['dismissed','Dismissed reports']]);
  for(const [id,label] of filters)
    filter.append(Object.assign(make('option',label),{value:id}));
  const label=Object.assign(make('label','Show'),{htmlFor:filter.id});
  const queue=make('section');queue.setAttribute('aria-label','Report queue');
  function draw(restore=false){
    if(currentView()!=='moderator')return;
    const records=state.reviewQueue(view);
    const visible=records.filter(row=>filter.value==='decided'?row.decision!=='open':row.decision===filter.value);
    queue.replaceChildren(make('h3',filters.get(filter.value)));
    if(!visible.length)queue.append(make('p','No reports in this view.'));
    for(const row of visible){
      const card=make('article');card.className='card';
      const display=row.decision==='dismissed'?'Dismissed':row.decision==='follow-up'?'Flagged for follow-up':'Open';
      card.append(make('h4',row.id==='example-report'?'Example report':row.id),make('p',row.reason),make('p',display));
      if(row.note)card.append(make('p',row.note));
      const controls=make('div');controls.className='row';
      const options=row.decision==='open'?[['dismissed','Dismiss report'],['follow-up','Flag for follow-up']]:[['open','Reopen report']];
      for(const [decision,text] of options){
        const button=Object.assign(make('button',text),{type:'button'});
        button.onclick=()=>{
          if(!target.contains(page)||currentView()!==view||!state.review(view,row.id,decision))return;
          status.textContent=decision==='open'?'Report reopened.':
            decision==='dismissed'?'Report dismissed. The post was not changed.':'Flagged for follow-up. No action was taken on the post.';
          draw(true);
        };
        controls.append(button);
      }
      card.append(controls);queue.append(card);
    }
    if(restore)filter.focus({preventScroll:true});
  }
  filter.onchange=()=>draw();
  page.append(title,make('p','Fictional reports in this tab only. Reviewing a report does not change posts or accounts.'),label,filter,status,queue);
  target.replaceChildren(page);draw();
}
