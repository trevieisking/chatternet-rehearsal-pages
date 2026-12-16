// Fictional discovery only. Never show an item absent from the current viewer's projection.
import {previewPostIsPublic} from './ctsocial-fixtures--sample-publication-share.mjs';
import {sampleEventTimeFormatter} from './ctsocial-fixtures--sample-events.mjs?v=hyperlocal-v1-20261216';

const areas=new Map([
  ['', 'All sample areas'],
  ['garden','Fictional Garden Ward'],
  ['riverside','Fictional Riverside Ward'],
  ['market','Fictional Market Quarter'],
]);
const mapped=[
  ['garden','Event','sample-community-welcome'],
  ['riverside','Notice','dc36a2ec-a6ad-40cf-a7ef-8d1def82b6ff'],
];
const boardHash=area=>area?'#hyperlocal='+area:'#hyperlocal';

export function sampleHyperlocalRoute(hash){
  if(hash!=='#hyperlocal'&&!hash.startsWith('#hyperlocal='))return null;
  const area=hash.slice('#hyperlocal='.length);
  return {kind:'hyperlocal',area:areas.has(area)?area:'',href:boardHash(areas.has(area)?area:'')};
}
export const canOpenSampleHyperlocal=(view,result)=>result?.state==='ready'&&!['signedOut','moderator'].includes(view);

export function eligibleHyperlocalItem(kind,item,now){
  if(!item||item.groupId)return false;
  if(kind==='Event'){
    const start=Date.parse(item.start);
    return !item.cancelled&&(item.audience==null||item.audience==='community')&&Number.isFinite(start)&&start>now;
  }
  return kind==='Notice'&&(item.sampleAudience==null||item.sampleAudience==='Public')&&previewPostIsPublic(item);
}

export function sampleHyperlocalRows(view,feed,events,now=Date.now(),clock='24'){
  if(!canOpenSampleHyperlocal(view,feed))return [];
  const when=sampleEventTimeFormatter(clock);
  return mapped.flatMap(([area,kind,id])=>{
    const item=(kind==='Event'?events:feed.posts).find(row=>row.id===id);
    if(!eligibleHyperlocalItem(kind,item,now))return [];
    return [{area,kind,href:(kind==='Event'?'#event=':'#shared-post=')+id,
      title:kind==='Event'?item.title:'Hello from the fictional community',
      ...(kind==='Event'?{start:item.start,when:when(item.start)}:{})}];
  });
}

export function renderSampleHyperlocal(target,area,{allowed,rows,onArea}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const screen=Object.assign(make('section'),{className:'card sample-hyperlocal'});
  const heading=Object.assign(make('h2','Hyperlocal'),{tabIndex:-1});
  const back=Object.assign(make('a','Back to Home'),{href:'#home',className:'community-back'});
  screen.append(heading);
  if(!allowed){
    screen.append(make('p','This board is not available in this sample view.'),back);
    target.replaceChildren(screen);
    return;
  }
  const label=make('label','Choose a fictional area');
  const select=Object.assign(make('select'),{id:'sample-hyperlocal-area'});
  label.htmlFor=select.id;
  for(const [value,name] of areas)select.append(Object.assign(make('option',name),{value}));
  select.value=area;
  const status=make('p');
  status.setAttribute('role','status');
  const list=Object.assign(make('ul'),{className:'sample-hyperlocal-list'});
  const draw=()=>{
    const selected=select.value;
    const visible=rows().filter(row=>!selected||row.area===selected);
    list.replaceChildren();
    list.hidden=!visible.length;
    for(const row of visible){
      const item=make('li');
      const link=Object.assign(make('a',row.title),{href:row.href,className:'community-back'});
      link.dataset.hyperlocalItem='';
      const detail=make('p',row.kind+' · '+areas.get(row.area));
      if(row.start)detail.append(doc.createTextNode(' · '),Object.assign(make('time',row.when),{dateTime:row.start}));
      item.append(link,detail);
      list.append(item);
    }
    status.textContent=visible.length?visible.length+' '+(visible.length===1?'item':'items')+' shown.':'No notices or events in this sample area.';
  };
  select.addEventListener('change',()=>{
    if(!target.contains(select)||!areas.has(select.value))return;
    if(onArea(boardHash(select.value)))draw();
  });
  screen.append(make('p','Fictional neighbourhood board — sample areas only'),label,select,status,list,back);
  target.replaceChildren(screen);
  draw();
}
