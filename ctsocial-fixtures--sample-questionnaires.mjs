// Offline sample state only. Keep live answer validation and stored keys server-side.
const questionnaireFormats={single:'Pick one',multiple:'Pick several',typed:'Type an answer'};
const questionnaireText=(value,max)=>typeof value==='string'&&value.trim().length<=max?value.trim():'';
const explanationLimit=300;
const questionnaireKey=value=>value.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
function questionnaireChoices(values,min,max,maxChars){
  if(!Array.isArray(values)||values.length<min||values.length>max)return null;
  const clean=values.map(item=>questionnaireText(item,maxChars));
  return clean.every(Boolean)&&new Set(clean.map(questionnaireKey)).size===clean.length?clean:null;
}
function questionnaireSelection(value,format,count){
  return Array.isArray(value)&&value.length>0&&(format!=='single'||value.length===1)&&value.every(i=>Number.isInteger(i)&&i>=0&&i<count)&&new Set(value).size===value.length?[...value].sort((a,b)=>a-b):null;
}
export function quizKeyAfterOptionEdit(options,selected,format){
  const valid=questionnaireChoices(options,2,6,70);
  if(!valid||!['single','multiple'].includes(format)||!(selected instanceof Set))return [];
  const key=valid.flatMap((option,index)=>selected.has(questionnaireKey(option))?[index]:[]);
  return format==='single'&&key.length!==1?[]:key;
}
function questionnaireQuestion(source,kind){
  const prompt=questionnaireText(source?.prompt,160),format=source?.format;
  if(!prompt||!Object.hasOwn(questionnaireFormats,format))return null;
  const explanation=kind==='quiz'?questionnaireText(source.explanation,explanationLimit):'';
  if(kind==='quiz'&&source.explanation!=null&&(typeof source.explanation!=='string'||source.explanation.trim().length>explanationLimit))return null;
  if(format==='typed'){
    const key=kind==='quiz'?questionnaireChoices(source.key,1,6,100)?.map(questionnaireKey):null;
    return kind==='quiz'&&!key?null:{prompt,format,options:[],key,explanation};
  }
  const options=questionnaireChoices(source.options,2,6,70);
  if(!options)return null;
  const key=kind==='quiz'?questionnaireSelection(source.key,format,options.length):null;
  return kind==='quiz'&&!key?null:{prompt,format,options,key,explanation};
}

export function makeSampleQuestionnaires({canUse,canCreate,canSeeAuthor=()=>true,includeSiteDemo=false}){
  const items=new Map();let number=0;
  if(includeSiteDemo)items.set('sample-starter-quiz',{
    id:'sample-starter-quiz',scope:'site',kind:'quiz',author:'demo',title:'Chatternet warm-up quiz',private:false,demo:true,responses:new Map(),
    questions:[
      {prompt:'Which page shows discussions in one place?',format:'single',options:['Feed','Music','Settings'],key:[0],explanation:'Feed gathers discussions in one place; Music is for listening.'},
      {prompt:'Which two pages help you find people or communities?',format:'multiple',options:['Friends','Groups','Music'],key:[0,1]},
      {prompt:'Complete the name: Chatter…',format:'typed',options:[],key:['net','chatternet']}
    ]
  });
  const enabled=(view,scope,kind)=>['poll','quiz'].includes(kind)&&canUse(view,scope,kind);
  const visible=(view,scope,kind,row)=>row?.scope===scope&&row?.kind===kind&&enabled(view,scope,kind)&&
    (!row.private||row.author===view)&&canSeeAuthor(view,row.author)&&
    (!row.archived||(row.author===view&&canCreate(view,scope,kind)));
  function create(view,scope,kind,input){
    if(!enabled(view,scope,kind)||!canCreate(view,scope,kind)||!input||!Array.isArray(input.questions)||
      input.questions.length<1||input.questions.length>(kind==='poll'?1:8)||
      [...items.values()].filter(row=>row.scope===scope&&row.kind===kind).length>=25)return null;
    const questions=input.questions.map(q=>questionnaireQuestion(q,kind));
    if(questions.some(q=>!q))return null;
    const title=kind==='poll'?questions[0].prompt:questionnaireText(input.title,110);
    if(!title)return null;
    const id='questionnaire-'+(++number);
    items.set(id,{id,scope,kind,author:view,title,private:scope==='site'&&input.audience!=='community',afterClose:kind==='poll'&&input.pollResults==='after-close',closed:false,questions,responses:new Map()});
    return id;
  }
  function checkedAnswers(row,values){
    if(!Array.isArray(values)||values.length!==row.questions.length)return null;
    const answers=row.questions.map((q,i)=>q.format==='typed'?questionnaireText(values[i],250):questionnaireSelection(values[i],q.format,q.options.length));
    return answers.some((a,i)=>!a||(row.kind==='quiz'&&row.questions[i].format==='multiple'&&a.length!==row.questions[i].key.length))?null:answers;
  }
  const quizVerdict=(row,answers)=>row.questions.map((q,i)=>q.format==='typed'?q.key.includes(questionnaireKey(answers[i])):
    q.key.length===answers[i].length&&q.key.every((index,j)=>index===answers[i][j]));
  function submit(view,scope,kind,id,values){
    const row=items.get(id);
    if(!visible(view,scope,kind,row)||row.closed||row.archived||(kind==='quiz'&&row.responses.has(view)))return false;
    const answers=checkedAnswers(row,values);if(!answers)return false;
    if(kind==='quiz')row.responses.set(view,{verdict:quizVerdict(row,answers)});
    else row.responses.set(view,{answers});
    return true;
  }
  function checkPractice(view,scope,id,values){
    const row=items.get(id);
    if(!visible(view,scope,'quiz',row)||row.archived||!row.responses.get(view)?.verdict)return null;
    const answers=checkedAnswers(row,values);
    return answers?quizVerdict(row,answers):null;
  }
  function withdraw(view,scope,id){
    const row=items.get(id);
    return visible(view,scope,'poll',row)&&!row.closed&&!row.archived&&row.responses.delete(view);
  }
  function closePoll(view,scope,id){
    const row=items.get(id);
    if(!visible(view,scope,'poll',row)||row.author!==view||!row.afterClose||row.closed||row.archived||!canCreate(view,scope,'poll'))return false;
    row.closed=true;return true;
  }
  function changeQuestionnaire(view,scope,kind,id,action){
    const row=items.get(id);
    if(!['poll','quiz'].includes(kind)||!visible(view,scope,kind,row)||row.author!==view||row.demo||!canCreate(view,scope,kind))return false;
    if(action==='archive'&&!row.archived){row.archived=true;return true;}
    if(action==='restore'&&row.archived){row.archived=false;return true;}
    if(action==='delete'&&row.archived)return items.delete(id);
    return false;
  }
  const changeQuiz=(view,scope,id,action)=>changeQuestionnaire(view,scope,'quiz',id,action),changePoll=(view,scope,id,action)=>changeQuestionnaire(view,scope,'poll',id,action);
  function list(view,scope,kind){
    return [...items.values()].reverse().filter(row=>visible(view,scope,kind,row)).map(row=>{
      const reply=row.responses.get(view);
      const liveResponses=[...row.responses].filter(([actor])=>enabled(actor,scope,kind)&&(!row.private||actor===row.author)&&canSeeAuthor(actor,row.author));
      const poll=row.questions[0],isPoll=kind==='poll',showPollResults=isPoll&&!row.archived&&(!row.afterClose||row.closed);
      return {id:row.id,title:row.title,own:row.author===view,private:row.private,demo:row.demo===true,archived:row.archived===true,closed:row.closed===true,afterClose:row.afterClose===true,
        questions:row.questions.map(q=>({prompt:q.prompt,format:q.format,options:[...q.options],...(kind==='quiz'&&q.format==='multiple'?{requiredSelections:q.key.length}:{})})),
        explanations:!row.archived&&reply?.verdict?row.questions.map(q=>q.explanation??''):null,
        result:!row.archived&&reply?.verdict?[...reply.verdict]:null,
        response:isPoll&&!row.archived&&reply?(Array.isArray(reply.answers[0])?[...reply.answers[0]]:reply.answers[0]):null,
        participants:showPollResults?liveResponses.length:null,
        counts:showPollResults&&poll.format!=='typed'?poll.options.map((_,i)=>liveResponses.filter(([,r])=>r.answers[0].includes(i)).length):null,
        textReplies:showPollResults&&poll.format==='typed'&&row.author===view?liveResponses.map(([,r])=>r.answers[0]):null};
    });
  }
  return {create,submit,checkPractice,withdraw,closePoll,changeQuiz,changePoll,list,canCreate:(view,scope,kind)=>enabled(view,scope,kind)&&canCreate(view,scope,kind)};
}

export function mountSampleQuestionnaires(host,state,{view,scope,kind,currentView,groupName=null}){
  const d=host.ownerDocument,make=(tag,text='')=>Object.assign(d.createElement(tag),{textContent:text});
  const panel=make('section');panel.className='sample-questionnaires';host.append(panel);
  const here=()=>panel.isConnected&&view===currentView();
  let nextField=0;
  const labelField=(container,text,field)=>{
    field.id='sample-questions-'+kind+'-'+(++nextField);
    const wrapper=make('div');wrapper.className='questionnaire-field';
    const label=make('label',text);label.htmlFor=field.id;wrapper.append(label,field);container.append(wrapper);return field;
  };
  const button=(text,type='button')=>Object.assign(make('button',text),{type});
  const input=(type,max)=>Object.assign(make('input'),{type,maxLength:max});
  const area=(rows,max)=>Object.assign(make('textarea'),{rows,maxLength:max});
  const split=source=>source.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const kindName=kind==='poll'?'poll':'quiz';
  const notice=make('p');notice.setAttribute('role','status');notice.tabIndex=-1;
  const listing=make('div');
  if(kind==='quiz')panel.append(make('p','Try the sample quiz or make your own. Each sample viewer gets one attempt per quiz. Reloading clears this preview’s attempts and custom quizzes.'));
  function say(text){notice.textContent=text;notice.focus({preventScroll:true});}
  if(state.canCreate(view,scope,kind)){
    const create=make('dialog');create.className='feed-post-overlay questionnaire-overlay';create.setAttribute('aria-label','Create a '+kindName);
    const createButton=button('Create a '+kindName);createButton.setAttribute('aria-haspopup','dialog');
    createButton.onclick=()=>{if(here()&&!create.open){create.showModal();create.querySelector('input,select,textarea')?.focus({preventScroll:true});}};
    create.append(make('h2','Create a '+kindName));
    const draftNotice=make('p');draftNotice.setAttribute('role','status');draftNotice.tabIndex=-1;const draftSay=message=>{draftNotice.textContent=message;draftNotice.focus({preventScroll:true});};
    const form=make('form');form.className='profile-builder-field';
    const title=kind==='quiz'?labelField(form,'Quiz title',input('text',110)):null;
    let audience=null;
    if(scope==='site'){
      audience=make('select');audience.add(new Option('Only me','only-me'));audience.add(new Option('Chatternet community','community'));
      labelField(form,'Who can see this?',audience);
    }else if(kind==='poll'&&groupName){
      const audienceNote=make('p');
      audienceNote.append(make('strong',groupName),d.createTextNode(' · Active group members only'));
      form.append(audienceNote);
    }
    let pollResults=null;
    if(kind==='poll'){
      pollResults=make('select');
      pollResults.add(new Option('While voting','while-open'));pollResults.add(new Option('After voting closes','after-close'));
      labelField(form,'Show results',pollResults);
    }
    const fields=make('div');form.append(fields);
    const drafts=[];
    function addQuestion(){
      const index=drafts.length+1;
      const box=make('fieldset');box.className='questionnaire-item';box.append(make('legend',kind==='poll'?'Poll setup':'Question '+index));
      const prompt=labelField(box,kind==='poll'?'Poll question':'Question '+index+' text',input('text',160));
      const format=make('select');for(const [key,name] of Object.entries(questionnaireFormats))format.add(new Option(name,key));
      labelField(box,kind==='poll'?'Answer format':'Question '+index+' format',format);
      const options=labelField(box,'Options, one per line',area(3,430));
      const answerChoices=kind==='quiz'?make('fieldset'):null;
      const correct=new Set();
      if(answerChoices){answerChoices.className='questionnaire-item questionnaire-answer-key';box.append(answerChoices);}
      const typed=kind==='quiz'?labelField(box,'Accepted answers, one per line',area(3,625)):null;
      const update=()=>{
        options.parentElement.hidden=format.value==='typed';
        if(typed)typed.parentElement.hidden=format.value!=='typed';
        if(!answerChoices)return;
        answerChoices.hidden=format.value==='typed';
        if(answerChoices.hidden)return;
        const values=split(options.value);
        const offered=new Set(values.map(questionnaireKey));
        for(const id of correct)if(!offered.has(id))correct.delete(id);
        if(format.value==='single'&&correct.size>1)correct.clear();
        answerChoices.replaceChildren(make('legend',format.value==='single'?'Select the correct answer':'Select all correct answers'));
        if(!questionnaireChoices(values,2,6,70)){
          answerChoices.append(make('p','Enter two to six different options above, then select the correct answer here.'));
          return;
        }
        for(const value of values){
          const id=questionnaireKey(value),choice=input(format.value==='single'?'radio':'checkbox',0);
          choice.name='quiz-key-'+index;choice.checked=correct.has(id);
          choice.onchange=()=>{
            if(!here())return;
            if(format.value==='single')correct.clear();
            if(choice.checked)correct.add(id);else correct.delete(id);
          };
          const label=make('label');label.className='questionnaire-option';label.append(choice,d.createTextNode(value));answerChoices.append(label);
        }
      };
      format.onchange=update;options.oninput=update;update();
      if(kind==='quiz'){
        const explanation=labelField(box,'Answer explanation (optional)',area(2,explanationLimit));
        box.append(make('p','Learners see this explanation only after submitting the quiz.'));
        const remove=button('Remove question '+index);remove.onclick=()=>{
          if(!here()||drafts.length<2||box!==fields.lastElementChild)return;
          drafts.pop();box.remove();showRemove();
        };box.append(remove);
        drafts.push({prompt,format,options,correct,typed,explanation,remove});
      }else drafts.push({prompt,format,options,correct,typed});
      fields.append(box);return prompt;
    }
    const more=button('Add another question');
    function showRemove(){drafts.forEach((row,i)=>{if(row.remove)row.remove.hidden=drafts.length<2||i!==drafts.length-1;});more.disabled=drafts.length>=8;}
    addQuestion();showRemove();
    if(kind==='quiz'){
      more.onclick=()=>{if(here()&&drafts.length<8){addQuestion().focus();showRemove();}};form.append(more);
      const preview=button('Preview as learner'),dialog=make('dialog');
      const previewName='Draft learner preview';
      dialog.setAttribute('aria-label',previewName);dialog.className='feed-post-overlay questionnaire-overlay';
      preview.setAttribute('aria-haspopup','dialog');
      const endPreview=button('Close learner preview');
      endPreview.onclick=()=>dialog.close();
      dialog.onclose=()=>{dialog.replaceChildren();if(here()&&preview.isConnected)preview.focus();};
      preview.onclick=()=>{
        if(!here()||dialog.open)return;
        const learnerQuestions=drafts.map((row)=>questionnaireQuestion({
          prompt:row.prompt.value,format:row.format.value,options:split(row.options.value)
        },'poll'));
        if(learnerQuestions.some(question=>!question)){
          draftSay('Add question text and two to six different options for each choice question before previewing.');return;
        }
        const previewHeading=make('h3',previewName);
        const draftTitle=questionnaireText(title.value,110);
        dialog.replaceChildren(previewHeading,...(draftTitle?[make('p',draftTitle)]:[]),
          make('p','Try the layout here. Answers are not graded or saved, and the draft is not published.'));
        for(const [i,question] of learnerQuestions.entries()){
          const box=make('fieldset');box.className='questionnaire-item';
          box.append(make('legend',question.prompt));
          if(question.format==='typed')labelField(box,'Practice answer to question '+(i+1),input('text',100));
          else for(const answer of question.options){
            const field=input(question.format==='single'?'radio':'checkbox',0);
            field.name='preview-quiz-answer-'+i;
            const label=make('label');label.className='questionnaire-option';label.append(field,d.createTextNode(answer));box.append(label);
          }
          dialog.append(box);
        }
        dialog.append(endPreview);dialog.showModal();endPreview.focus();
      };
      form.append(preview);create.append(dialog);

    }
    const footer=make('div');footer.className='questionnaire-overlay-actions';const cancel=button('Cancel');cancel.onclick=()=>create.close();footer.append(cancel,button('Save '+kindName,'submit'));form.append(draftNotice,footer);
    form.onsubmit=e=>{
      e.preventDefault();if(!here())return;
      const id=state.create(view,scope,kind,{title:title?.value,audience:audience?.value,pollResults:pollResults?.value,
        questions:drafts.map(({prompt,format,options,correct,typed,explanation})=>{
          const values=split(options.value);
          return {prompt:prompt.value,format:format.value,options:values,explanation:explanation?.value,
            key:format.value==='typed'?split(typed?.value??''):quizKeyAfterOptionEdit(values,correct,format.value)};
        })});
      if(!id){draftSay('Check every question. Choice questions need two to six different options. For quizzes, select the correct choices or enter accepted written answers.');return;}
      while(drafts.length>1){drafts.pop();fields.lastElementChild.remove();}
      form.reset();drafts[0].correct.clear();drafts[0].format.onchange();showRemove();create.close();draw();say(kind==='quiz'?'Sample quiz saved.':'Sample poll saved.');
    };
    create.onclose=()=>{while(drafts.length>1){drafts.pop();fields.lastElementChild.remove();}form.reset();drafts[0].correct.clear();drafts[0].format.onchange();showRemove();draftNotice.textContent='';if(here()&&createButton.isConnected)createButton.focus({preventScroll:true});};
    create.append(form);panel.append(createButton,create);
  }
  function draw(){
    listing.replaceChildren();
    const rows=state.list(view,scope,kind);
    if(!rows.length){listing.append(make('p','No '+(kind==='poll'?'new polls':'quizzes')+' in this sample view yet.'));return;}
    for(const row of rows){
      const card=make('article');card.className='card';card.append(make('h3',row.title));
      if(row.private)card.append(make('p','Only me'));
      if(row.demo)card.append(make('p','Practice quiz · Three question formats'));
      if(row.own&&!row.demo&&state.canCreate(view,scope,kind)){
        const actions=make('div');actions.className='quiz-result-actions';
        const add=(label,action,question)=>{
          const control=button(label);
          control.onclick=()=>{
            if(!here()||!control.isConnected)return;
            const dialog=make('dialog');dialog.className='feed-post-overlay questionnaire-overlay';dialog.setAttribute('aria-label',label);
            const confirm=button('Confirm '+label.toLowerCase()),cancel=button('Cancel');
            cancel.onclick=()=>dialog.close();
            confirm.onclick=()=>{
              if(!here()||!dialog.open||!(kind==='quiz'?state.changeQuiz(view,scope,row.id,action):state.changePoll(view,scope,row.id,action)))return;
              dialog.close();draw();say((kind==='quiz'?'Quiz':'Poll')+(action==='archive'?' archived.':action==='restore'?' restored.':' deleted.'));
            };
            dialog.onclose=()=>{dialog.remove();if(here()&&control.isConnected)control.focus({preventScroll:true});};
            dialog.append(make('h3',label),make('p',question),confirm,cancel);card.append(dialog);dialog.showModal();cancel.focus();
          };
          actions.append(control);
        };
        if(row.archived){
          add('Restore '+kind,'restore',scope==='site'?'Restore this '+kind+' to its previous audience? Previous results will remain.':'Return this '+kind+' to active group members? Previous results will remain.');
          add('Delete '+kind,'delete','Permanently remove this sample '+kind+' and its responses? This cannot be undone.');
        }else add('Archive '+kind,'archive',scope==='site'?'Hide this '+kind+' from its audience? You can restore it later without losing results.':'Hide this '+kind+' from group members? You can restore it later without losing their results.');
        card.append(actions);
      }
      if(row.archived){card.append(make('p',scope==='site'?'Archived · Hidden from its audience':'Archived · Hidden from group members'));listing.append(card);continue;}

      if(row.result){
        const score=Object.assign(make('h4','Your score: '+row.result.filter(Boolean).length+' of '+row.result.length),{tabIndex:-1});
        score.dataset.sampleQuizScore=row.id;
        const resultHead=make('div');resultHead.className='quiz-result-head';
        const resultActions=make('div');resultActions.className='quiz-result-actions';
        resultHead.append(score,resultActions);card.append(resultHead);
        const results=make('ol');
        results.id='quiz-review-'+row.id;
        const reviewStatus=make('p');reviewStatus.setAttribute('role','status');
        const missed=row.result.filter(correct=>!correct).length;
        let missedOnly=false;
        function drawReview(){
          results.replaceChildren();
          row.result.forEach((correct,i)=>{
            if(missedOnly&&correct)return;
            const item=Object.assign(make('li'),{value:i+1});
            item.append(make('span',row.questions[i].prompt+' · '+(correct?'Correct':'Incorrect')));
            const explanation=row.explanations?.[i];
            if(explanation)item.append(make('p','Explanation: '+explanation));
            results.append(item);
          });
          reviewStatus.textContent=missedOnly?'Showing '+missed+(missed===1?' missed question.':' missed questions.'):'Showing all '+row.result.length+(row.result.length===1?' question.':' questions.');
        }
        if(missed&&missed<row.result.length){
          const toggle=button('Show only missed answers');toggle.setAttribute('aria-controls',results.id);
          toggle.setAttribute('aria-pressed','false');
          toggle.onclick=()=>{
            if(!here()||!toggle.isConnected)return;
            missedOnly=!missedOnly;toggle.setAttribute('aria-pressed',String(missedOnly));drawReview();
          };
          resultActions.append(toggle);
        }
        drawReview();card.append(reviewStatus,results);
        const retry=button('Practise again'),practice=make('dialog');
        retry.setAttribute('aria-haspopup','dialog');
        practice.setAttribute('aria-label','Quiz practice');
        practice.className='feed-post-overlay questionnaire-overlay';
        practice.onclose=()=>{practice.replaceChildren();if(here()&&retry.isConnected)retry.focus({preventScroll:true});};
        retry.onclick=()=>{
          if(!here()||!retry.isConnected||practice.open)return;
          const form=make('form'),questions=[],targets=[],feedback=make('p');
          form.className='profile-builder-field';feedback.setAttribute('role','status');feedback.tabIndex=-1;
          form.append(make('p','Practice only. Your original score will not change.'));
          const read=row.questions.map((q,i)=>{
            const box=make('fieldset');box.className='questionnaire-item';
            const instructions=q.requiredSelections?' · Pick '+q.requiredSelections:' · '+questionnaireFormats[q.format];
            box.append(make('legend',(i+1)+'. '+q.prompt+instructions));
            const detail=make('p');detail.hidden=true;questions.push(detail);
            form.append(box);
            if(q.format==='typed'){
              const reply=labelField(box,'Practice answer to question '+(i+1),area(2,250));
              targets.push(reply);box.append(detail);return ()=>reply.value;
            }
            const fields=q.options.map((answer,j)=>{
              const field=input(q.format==='single'?'radio':'checkbox',0);field.name='retry-'+row.id+'-'+i;
              const label=make('label');label.className='questionnaire-option';label.append(field,d.createTextNode(answer));box.append(label);
              return [field,j];
            });
            targets.push(fields[0][0]);box.append(detail);
            return ()=>fields.filter(([field])=>field.checked).map(([,j])=>j);
          });
          const close=button('Close practice');close.onclick=()=>practice.close();
          form.append(feedback,button('Check practice answers','submit'),close);
          form.oninput=()=>{feedback.textContent='';for(const detail of questions){detail.hidden=true;detail.textContent='';}};
          form.onsubmit=e=>{
            e.preventDefault();if(!here()||!practice.open)return;
            const answers=read.map(get=>get());
            const missing=answers.findIndex((a,i)=>typeof a==='string'?!a.trim():a.length!==(row.questions[i].requiredSelections??1));
            if(missing!==-1){
              const needed=row.questions[missing].requiredSelections;
              feedback.textContent=needed?'Select '+needed+' answers for question '+(missing+1)+'.':'Answer question '+(missing+1)+'.';
              targets[missing]?.focus();return;
            }
            const verdict=state.checkPractice(view,scope,row.id,answers);
            if(!verdict){feedback.textContent='This quiz is not available for practice in this view.';feedback.focus();return;}
            verdict.forEach((correct,i)=>{
              questions[i].textContent=correct?'Practice: Correct':'Practice: Try again';
              questions[i].hidden=false;
            });
            feedback.textContent='Practice checked. Your original score is unchanged.';feedback.focus();
          };
          practice.replaceChildren(make('h3','Quiz practice'),form);
          practice.showModal();targets[0]?.focus({preventScroll:true});
        };
        resultActions.append(retry);card.append(practice);
      }else if(!row.closed){
        const dialog=make('dialog'),dialogTitle=kind==='poll'?'Respond to poll':'Answer quiz';dialog.className='feed-post-overlay questionnaire-overlay';dialog.setAttribute('aria-label',dialogTitle);
        const start=button(kind==='poll'?(row.response!==null?'Edit response':'Respond to poll'):'Answer quiz');start.setAttribute('aria-haspopup','dialog');
        const form=make('form'),responseNotice=make('p');responseNotice.setAttribute('role','status');responseNotice.tabIndex=-1;
        const firstInputs=[],selectionNotes=new Map();
        const read=row.questions.map((question,i)=>{
          const box=make('fieldset');box.className='questionnaire-item';
          box.append(make('legend',(kind==='quiz'?(i+1)+'. '+question.prompt+' · ':'')+questionnaireFormats[question.format]));
          form.append(box);
          if(question.format==='typed'){
            const reply=labelField(box,kind==='poll'?'Your written response':'Your answer to question '+(i+1),area(2,250));
            firstInputs.push(reply);
            if(typeof row.response==='string')reply.value=row.response;
            return ()=>reply.value;
          }
          const choices=question.options.map((answer,j)=>{
            const field=input(question.format==='single'?'radio':'checkbox',0);
            field.name=row.id+'-answer-'+i;field.checked=Array.isArray(row.response)&&row.response.includes(j);
            const label=make('label');label.className='questionnaire-option';label.append(field,d.createTextNode(answer));box.append(label);return field;
          });
          firstInputs.push(choices[0]);
          if(question.requiredSelections){
            const note=make('p');note.id=row.id+'-selection-'+i;
            box.setAttribute('aria-describedby',note.id);box.append(note);
            selectionNotes.set(i,note);
          }
          if(kind==='poll'&&question.format==='multiple'){
            const count=make('p');count.id=row.id+'-poll-selected-'+i;count.setAttribute('role','status');
            box.setAttribute('aria-describedby',count.id);box.append(count);
            const updateCount=()=>{
              const selected=choices.filter(field=>field.checked).length;
              count.textContent=selected+(selected===1?' option selected.':' options selected.');
            };
            box.addEventListener('change',updateCount);updateCount();
          }
          return ()=>choices.flatMap((field,i)=>field.checked?[i]:[]);
        });
        const values=()=>read.map(get=>get());
        const answered=(value,i)=>typeof value==='string'?Boolean(value.trim()):
          row.questions[i].requiredSelections?value.length===row.questions[i].requiredSelections:value.length>0;
        if(kind==='quiz'){
          const progress=make('p');progress.setAttribute('role','status');
          const update=()=>{
            const answers=values();
            for(const [i,note] of selectionNotes)note.textContent=answers[i].length+' of '+row.questions[i].requiredSelections+' selected';
            progress.textContent=answers.filter(answered).length+' of '+read.length+' questions answered';
          };
          form.addEventListener('input',update);form.append(progress);update();
        }
        const footer=make('div');footer.className='questionnaire-overlay-actions';const cancel=button('Cancel');cancel.onclick=()=>dialog.close();footer.append(cancel,button(kind==='poll'?'Save response':'Submit quiz','submit'));form.append(responseNotice,footer);
        form.onsubmit=e=>{
          e.preventDefault();if(!here())return;
          const answers=values();
          if(kind==='quiz'){
            const missing=answers.findIndex((value,i)=>!answered(value,i));
            if(missing!==-1){
              const needed=row.questions[missing].requiredSelections;
              responseNotice.textContent=needed?'Select '+needed+' answers for question '+(missing+1)+' before submitting.':'Answer question '+(missing+1)+' before submitting.';
              firstInputs[missing]?.focus();return;
            }
          }
          if(kind==='poll'&&row.questions[0].format==='multiple'&&!answers[0].length){
            responseNotice.textContent='Choose at least one option before saving your response.';
            firstInputs[0]?.focus();return;
          }
          if(state.submit(view,scope,kind,row.id,answers)){
            dialog.close();draw();
            if(kind==='quiz'){
              notice.textContent='Quiz marked.';
              listing.querySelector('[data-sample-quiz-score="'+row.id+'"]')?.focus();
            }else say('Response saved.');
          }else{responseNotice.textContent='Answer each question before submitting.';responseNotice.focus({preventScroll:true});}
        };
        if(row.response!==null){
          const clear=button('Withdraw response');clear.onclick=()=>{if(here()&&state.withdraw(view,scope,row.id)){dialog.close();draw();say('Response withdrawn.');}};footer.append(clear);
        }
        start.onclick=()=>{if(here()&&!dialog.open){dialog.showModal();firstInputs[0]?.focus({preventScroll:true});}};dialog.onclose=()=>{if(here()&&start.isConnected){draw();[...listing.querySelectorAll('article')].find(el=>el.firstElementChild?.textContent===row.title)?.querySelector('button[aria-haspopup=dialog]')?.focus({preventScroll:true});}};dialog.append(make('h2',row.title),form);card.append(start,dialog);
      }
      if(kind==='poll'){
        if(row.afterClose){
          card.append(make('p',row.closed?'Voting is closed.':'Results will appear after voting closes.'));
          if(row.response!==null){
            const response=Array.isArray(row.response)?row.response.map(i=>row.questions[0].options[i]).join(', '):row.response;
            card.append(make('p','Your saved response: '+response));
          }
          if(!row.closed&&row.own&&state.canCreate(view,scope,kind)){
            const actions=make('div'),close=button('Close voting');
            close.onclick=()=>{
              if(!here()||!actions.isConnected)return;
              const dialog=make('dialog');dialog.className='feed-post-overlay questionnaire-overlay';dialog.setAttribute('aria-label','Close voting');
              const confirm=button('Confirm close voting'),keep=button('Keep voting open');
              confirm.onclick=()=>{if(here()&&dialog.open&&state.closePoll(view,scope,row.id)){dialog.close();draw();say('Voting closed.');}};
              keep.onclick=()=>dialog.close();
              dialog.onclose=()=>{dialog.remove();if(here()&&close.isConnected)close.focus({preventScroll:true});};
              const footer=make('div');footer.className='questionnaire-overlay-actions';footer.append(keep,confirm);
              dialog.append(make('h2','Close voting'),make('p','Close voting and reveal the results? New votes and withdrawals will stop.'),footer);
              actions.append(dialog);dialog.showModal();keep.focus();
            };
            actions.append(close);card.append(actions);
          }
        }
        if(row.participants!==null)card.append(make('p',row.participants+' '+(row.participants===1?'response':'responses')));
        if(row.counts){
          const results=make('ul');row.counts.forEach((n,i)=>results.append(make('li',row.questions[0].options[i]+' · '+n)));card.append(results);
        }else if(row.textReplies){
          const privateText=make('details');privateText.append(make('summary','Written responses (creator only)'));
          const list=make('ul');row.textReplies.forEach(answer=>list.append(make('li',answer)));privateText.append(list);card.append(privateText);
        }else if(!row.afterClose||row.closed)card.append(make('p','Only the poll creator can read written responses.'));
      }
      listing.append(card);
    }
  }
  panel.append(notice,listing);draw();
}
