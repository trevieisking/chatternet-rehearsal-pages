// Fictional, tab-memory voting. Eligibility is independent of visibility.
const pollExamples=[
  {id:'sample-community-poll',title:'What should we try at the next community meetup?',groupId:null,open:true,baseline:[2,1,1],options:[['quiz','A friendly quiz'],['showcase','A creative showcase'],['chat','An open chat']]},
  {id:'sample-game-night-poll',title:'Pick a theme for Game Night',groupId:'55555555-5555-4555-8555-555555555555',open:true,baseline:[1,3,2],options:[['coop','Co-op adventures'],['retro','Retro games'],['puzzles','Team puzzles']]},
  {id:'sample-night-watch-poll',title:'Choose the next Night Watch walk',groupId:'44444444-4444-4444-8444-444444444444',open:true,baseline:[2,1],options:[['woodland','Woodland trail'],['river','Riverside route']]},
  {id:'sample-closed-poll',title:'Which welcome activity did you prefer?',groupId:null,open:false,options:[['introductions','Introductions'],['games','Icebreaker games']],final:[3,2]}
];

export function samplePollsRoute(hash){
  if(hash==='#polls')return {kind:'polls'};
  if(!hash.startsWith('#poll='))return null;
  const id=hash.slice('#poll='.length);
  return {kind:'poll',id:/^sample-[a-z-]+$/.test(id)?id:null};
}

export function makeSamplePolls(memberships=()=>new Set()){
  const choices={owner:new Map(),member:new Map()};
  const isParticipant=view=>Object.hasOwn(choices,view);
  function list(result){
    if(result?.state!=='ready')return [];
    const groups=new Map(result.groups.map(g=>[g.id,g.name]));
    return pollExamples.flatMap(p=>p.groupId&&!groups.has(p.groupId)?[]:[{
      id:p.id,title:p.title,open:p.open,groupId:p.groupId,groupName:groups.get(p.groupId)??null,
      options:p.options.map(([id,label])=>({id,label}))
    }]);
  }
  const get=(result,id)=>list(result).find(p=>p.id===id)??null;
  function canVote(view,result,id){
    const p=get(result,id);
    return !!(isParticipant(view)&&p?.open&&(!p.groupId||memberships(view).has(p.groupId)));
  }
  function vote(view,result,id,option){
    if(!canVote(view,result,id))return false;
    if(option===null){choices[view].delete(id);return true;}
    if(!get(result,id).options.some(o=>o.id===option))return false;
    choices[view].set(id,option);return true;
  }
  function ballot(view,result,id){return canVote(view,result,id)?choices[view].get(id)??null:null;}
  function totals(view,result,id){
    const p=get(result,id);
    if(!p)return null;
    const option=ballot(view,result,id);
    if(p.open&&!option)return null;
    // Fixed fictional baseline plus this view's one ballot. Other views are separate simulations.
    const example=pollExamples.find(o=>o.id===id);
    const counts=p.open?example.baseline.map((count,i)=>count+Number(p.options[i].id===option)):example.final;
    return p.options.map((o,i)=>({...o,count:counts[i]}));
  }
  return {list,get,isParticipant,canVote,vote,ballot,totals};
}

export function renderSamplePolls(target,state,result,route,{view,onSelect=()=>{},returnId=null,filters={query:'',scope:'all'}}={}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const link=(label,href)=>Object.assign(make('a',label),{href,className:'community-back'});
  const heading=label=>Object.assign(make('h2',label),{tabIndex:-1});
  const section=make('section');section.className='card';
  let focus=null;
  if(route.kind==='polls'){
    section.append(heading('Polls'),make('p','Choose a sample poll. Votes stay in this preview until you refresh.'));
    const rows=state.list(result);
    if(result?.state!=='ready')section.append(make('p','Polls are unavailable in this sample view.'));
    else{
      const list=make('ul'),count=make('p');
      list.setAttribute('aria-label','Matching polls');list.className='sample-poll-directory-cards';
      count.setAttribute('role','status');
      const search=Object.assign(make('input'),{type:'search',id:'poll-search',maxLength:100,value:filters.query});
      const scope=Object.assign(make('select'),{id:'poll-scope'});
      for(const [value,name] of [['all','All polls'],['open','Open polls'],['closed','Closed polls'],...(state.isParticipant(view)?[['ready','Ready to vote'],['mine','My votes']]:[])])scope.add(new Option(name,value));
      scope.value=filters.scope;
      if(!scope.value)scope.value='all';
      const clear=Object.assign(make('button','Clear poll filters'),{type:'button'});
      const controls=make('div');controls.className='profile-builder-field';controls.setAttribute('role','group');controls.setAttribute('aria-label','Filter polls');
      controls.append(Object.assign(make('label','Find a poll'),{htmlFor:search.id}),search,Object.assign(make('label','Polls to show'),{htmlFor:scope.id}),scope,clear);
      function draw(){
        filters.query=search.value;filters.scope=scope.value;
        const query=filters.query.trim().toLocaleLowerCase('en-GB');
        const visible=rows.map(p=>({p,canVote:state.canVote(view,result,p.id),voted:Boolean(state.ballot(view,result,p.id))}));
        const matches=visible.filter(({p,canVote,voted})=>{
          const inScope=filters.scope==='all'||(filters.scope==='open'&&p.open)||(filters.scope==='closed'&&!p.open)||
            (filters.scope==='ready'&&canVote&&!voted)||(filters.scope==='mine'&&voted);
          return inScope&&[p.title,p.groupName??'Community'].some(t=>t.toLocaleLowerCase('en-GB').includes(query));
        });
        list.replaceChildren();
        focus=null;
        for(const {p,voted} of matches){
          const item=make('li'),entry=link(p.title,'#poll='+p.id);
          entry.addEventListener('click',()=>onSelect(p.id));
          if(returnId===p.id)focus=entry;
          item.append(entry,make('p',(p.groupName??'Community')+(p.open?' · Open':' · Closed')+(voted?' · Vote saved':'')));
          list.append(item);
        }
        count.textContent=matches.length===0?'No matching polls.':matches.length===1?'1 poll shown.':matches.length+' polls shown.';
      }
      search.oninput=draw;scope.onchange=draw;
      clear.onclick=()=>{search.value='';scope.value='all';draw();search.focus();};
      draw();
      if(returnId&&!focus)focus=scope;
      section.append(controls,count,list);
    }
  }else{
    const p=state.get(result,route.id);
    section.append(heading(p?.title??'Poll unavailable'));
    if(!p)section.append(make('p','This poll is not available in this sample view.'));
    else{
      section.append(make('p',(p.groupName??'Community')+(p.open?' · Open':' · Closed')));
      if(p.groupId)section.append(link('Open '+p.groupName,'#group='+p.groupId+'&from=polls'));
      const status=make('p');status.setAttribute('role','status');
      const results=make('section');results.className='sample-poll-results';results.setAttribute('aria-label','Sample results');
      function drawResults(){
        const totals=state.totals(view,result,p.id);
        results.replaceChildren();results.hidden=!totals;
        if(!totals)return;
        const list=make('ul');
        for(const row of totals)list.append(make('li',row.label+' · '+row.count+(row.count===1?' vote':' votes')));
        results.append(make('h3',p.open?'Sample results':'Sample final results'),list);
      }
      if(state.canVote(view,result,p.id)){
        const form=make('form'),fields=make('fieldset');
        form.className='sample-poll-ballot sample-poll-vote-card';fields.className='sample-poll-choices';
        fields.append(make('legend','Choose one option'));
        for(const o of p.options){
          const id='poll-choice-'+o.id;
          const radio=Object.assign(make('input'),{type:'radio',id,name:'sample-poll-choice',value:o.id,required:true,checked:state.ballot(view,result,p.id)===o.id});
          const label=Object.assign(make('label',o.label),{htmlFor:id});
          const row=make('div');row.className='sample-poll-choice';row.append(radio,label);fields.append(row);
        }
        const submit=Object.assign(make('button','Save sample vote'),{type:'submit',className:'primary'});
        const clear=Object.assign(make('button','Withdraw vote'),{type:'button'});
        clear.disabled=!state.ballot(view,result,p.id);
        const buttons=make('div');buttons.className='row';buttons.append(submit,clear);
        const ballotHint=make('p');ballotHint.className='sample-poll-hint';ballotHint.setAttribute('role','status');
        status.className='sample-poll-feedback';
        function drawBallot(){
          const chosen=form.querySelector('input:checked')?.value??null;
          const saved=state.ballot(view,result,p.id);
          const label=p.options.find(o=>o.id===saved)?.label;
          submit.disabled=!chosen||chosen===saved;
          ballotHint.textContent=label?'Saved vote: '+label+(chosen!==saved?'. New choice not saved yet.':'.'):(chosen?'Choice selected. Save to cast your sample vote.':'No vote saved. Results appear after you vote.');
        }
        form.append(fields,ballotHint,buttons,status);
        form.onchange=drawBallot;drawBallot();
        form.addEventListener('submit',event=>{
          event.preventDefault();
          const option=new FormData(form).get('sample-poll-choice');
          if(typeof option==='string'&&state.vote(view,result,p.id,option)){
            clear.disabled=false;status.textContent='Sample vote saved. You can change or withdraw it.';drawBallot();drawResults();clear.focus();
          }
        });
        clear.addEventListener('click',()=>{
          if(!state.vote(view,result,p.id,null))return;
          form.reset();
          for(const item of form.querySelectorAll('input'))item.checked=false;
          clear.disabled=true;status.textContent='Sample vote withdrawn.';drawBallot();drawResults();
          fields.querySelector('input')?.focus();
        });
        section.append(form);
      }else if(!p.open)section.append(make('p','Voting has closed.'));
      else if(p.groupId&&state.isParticipant(view))section.append(make('p','Join '+p.groupName+' to vote.'));
      else section.append(make('p','Voting is unavailable in this sample view.'));
      drawResults();section.append(results);
    }
    section.append(link('Back to Polls','#polls'));
  }
  section.append(link('Back to Feed','#feed'));
  target.replaceChildren(section);
  return focus;
}

export function appendSamplePollLinks(panel,polls,result,{group=null,onSelect=()=>{}}={}){
  const docs=panel.ownerDocument;
  const rows=polls.list(result).filter(p=>p.groupId===(group?.id??null));
  if(!rows.length)return;
  const title=docs.createElement('h3');title.textContent=group?'Group polls':'Community polls';
  const list=docs.createElement('ul');
  for(const p of rows){
    const link=Object.assign(docs.createElement('a'),{href:'#poll='+p.id,textContent:p.title});
    link.addEventListener('click',()=>onSelect(p.id));
    const item=docs.createElement('li');item.append(link);list.append(item);
  }
  panel.append(title,list);
}
