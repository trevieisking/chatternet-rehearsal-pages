import {readBlogImage} from './ctsocial-fixtures--sample-blogs.mjs';
import {validSamplePostPicture} from './ctsocial-fixtures--sample-post-picture.mjs';
// Fictional listings only. No seller contact, checkout, payment or uploads.
const marketReportReasons=['Misleading listing','Prohibited item','Suspected scam','Other listing concern'];
const marketCategories=['Home & Garden','Electronics','Hobbies','Computers & accessories','Gaming','Clothing & accessories','Art & crafts','Books & comics','Music & instruments','Photography','Collectibles','Sports & outdoors','Toys & games','DIY & tools','Pet supplies','Vehicle accessories','Other'];
const maxListingOptions=10;
const marketCurrencies={GBP:'British pound',EUR:'Euro',USD:'US dollar',CAD:'Canadian dollar',AUD:'Australian dollar',NZD:'New Zealand dollar',CHF:'Swiss franc',JPY:'Japanese yen',INR:'Indian rupee'};
const marketCurrencyLabels={GBP:'£',EUR:'€',USD:'USD',CAD:'CAD',AUD:'AUD',NZD:'NZD',CHF:'CHF',JPY:'JPY',INR:'INR'};
const marketPriceValid=(amount,currency)=>Object.hasOwn(marketCurrencies,currency)&&
  (currency==='JPY'?/^\d{1,5}$/:/^\d{1,5}(?:\.\d{1,2})?$/).test(amount)&&Number(amount)>0;
const marketFormatPrice=(amount,currency)=>new Intl.NumberFormat('en-GB',{style:'currency',currency}).format(Number(amount));
export function marketBrowsePrice(row){
  if(row.saleFormat==='auction')return 'Auction · starting bid '+row.price;
  if(!row.options.length)return row.price;
  const prices=row.options.filter(option=>option.available!==false&&option.stock!==0)
    .map(option=>Number(option.amount||row.amount));
  if(!prices.length)return 'No options available';
  const low=Math.min(...prices),high=Math.max(...prices);
  const first=marketFormatPrice(low,row.currency);
  return low===high?first:first+'–'+marketFormatPrice(high,row.currency)+' · available options';
}
const marketDurations=[1,3,5,7,10,14,30];
export function sortMarketByPrice(rows,order){
  if(!['low','high'].includes(order))return [...rows];
  const direction=order==='low'?1:-1;
  return [...rows].sort((a,b)=>a.currency.localeCompare(b.currency,'en-GB')||
    direction*(Number(a.amount)-Number(b.amount)));
}
const marketConditions={'':'Not specified',new:'New',used:'Used',refurbished:'Refurbished',parts:'For parts or repair'};
const marketDeliveries={'':'Not specified',pickup:'Collection only',post:'Postage only',both:'Collection or postage'};
export function marketMatchesDelivery(method, filter){
  if(filter==='pickup'||filter==='post')return method===filter||method==='both';
  if(filter==='unknown')return !method;
  return true;
}
const marketDay=24*60*60*1000;
function marketDateTime(raw){
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(raw))return null;
  const t=new Date(raw+':00Z');
  return Number.isFinite(t.valueOf())&&t.toISOString().slice(0,16)===raw?t.toISOString():null;
}
const marketWeightUnits={g:1,kg:1000,lb:453.59237};
export function marketWeight(value,unit='g'){
  const raw=String(value??'').trim();
  if(!Object.hasOwn(marketWeightUnits,unit))return null;
  if(raw==='')return {grams:null,value:'',unit};
  if(!/^\d{1,7}(?:\.\d{1,3})?$/.test(raw))return null;
  const grams=Number(raw)*marketWeightUnits[unit];
  return grams>0&&grams<=1000000?{grams,value:raw,unit}:null;
}
function marketStock(value){
  const raw=String(value??'').trim();
  return raw===''?null:/^(?:0|[1-9][0-9]{0,3})$/.test(raw)?Number(raw):NaN;
}
function marketSaleDetails(input,currency,amount){
  const format=input.saleFormat??'fixed',basis=input.saleBasis??'each';
  const duration=Number(input.duration??30),requested=String(input.starts??'').trim();
  const start=requested?marketDateTime(requested):null;
  const bin=String(input.buyNow??'').trim();
  const condition=input.condition??'',delivery=input.delivery??'';
  const defects=String(input.defects??'').trim(),packed=marketWeight(input.packedWeight,input.packedWeightUnit),pack=marketWeight(input.netWeight,input.netWeightUnit),stock=marketStock(input.stock);
  if(!['fixed','auction'].includes(format)||!['each','weight'].includes(basis)||!marketDurations.includes(duration)||
    (requested&&!start)||!Object.hasOwn(marketConditions,condition)||!Object.hasOwn(marketDeliveries,delivery)||defects.length>250||
    !packed||!pack||Number.isNaN(stock)||basis==='weight'&&(!pack.grams||packed.grams&&packed.grams<pack.grams)||
    format==='auction'&&(stock!==null||bin&&(!marketPriceValid(bin,currency)||Number(bin)<=Number(amount))))return null;
  return {saleFormat:format,saleBasis:basis,duration,starts:start,buyNow:format==='auction'?bin:'',condition,delivery,defects,
    packedWeight:packed.grams,packedWeightValue:packed.value,packedWeightUnit:packed.unit,
    netWeight:basis==='weight'?pack.grams:null,netWeightValue:basis==='weight'?pack.value:'',netWeightUnit:pack.unit,stock};
}
function marketUnitPrice(amount,currency,grams){return marketFormatPrice(Number(amount)*1000/grams,currency)+'/kg';}
function marketWeightText(grams,value,unit){
  const number=new Intl.NumberFormat('en-GB',{maximumFractionDigits:8});
  if(unit==='kg'&&value)return number.format(Number(value))+' kg';
  const metric=number.format(grams)+' g';
  return unit==='lb'&&value?metric+' ('+number.format(Number(value))+' lb)':metric;
}
function marketOptionRows(rows,previous,nextKey,currency,basis='each'){

  if(rows==null)return [];
  if(!Array.isArray(rows)||rows.length>maxListingOptions)return null;
  const names=new Set(),keys=new Set(),result=[];
  for(const row of rows){
    const name=typeof row?.name==='string'?row.name.trim().replace(/\s+/g,' '):'';
    const key=name.normalize('NFKC').toLowerCase();
    const amount=String(row?.amount??'').trim();
    if(!name||name.length>50||names.has(key)||amount&&!marketPriceValid(amount,currency))return null;
    const photo=row.photo?{src:row.photo.src,alt:typeof row.photo.alt==='string'&&row.photo.alt.trim()?row.photo.alt.trim():'Option photo: '+name}:null;
    if(photo&&!validSamplePostPicture(photo)||row.available!=null&&typeof row.available!=='boolean')return null;
    const optionKey=row.key??nextKey();
    if(row.key&&!previous.some(option=>option.key===optionKey)||keys.has(optionKey))return null;
    const netWeight=marketWeight(row.netWeight,row.netWeightUnit),stock=marketStock(row.stock);
    if(Number.isNaN(stock)||!netWeight||basis==='weight'&&!netWeight.grams)return null;
    names.add(key);keys.add(optionKey);
    result.push({key:optionKey,name,amount,price:amount?marketFormatPrice(amount,currency):null,photo,
      available:row.available!==false,netWeight:basis==='weight'?netWeight.grams:null,netWeightValue:basis==='weight'?netWeight.value:'',netWeightUnit:netWeight.unit,stock});
  }
  return result;
}
const marketHeaderAlign={start:'Left',center:'Centre',end:'Right'};
const marketShopLayouts={gallery:'Gallery',list:'Simple list',feature:'Featured first'};
const marketShopAccents={purple:'#60339b',blue:'#174d8d',green:'#196140',rose:'#8c2d57',teal:'#0a6262'};
const marketShopBackgrounds={white:'#ffffff',lavender:'#f3eafb',cream:'#fff4de',mist:'#eaf4ff',mint:'#e9f7f0'};
function marketShopColour(value,legacy){
  if(typeof value!=='string')return null;
  if(/^#[0-9a-f]{6}$/i.test(value))return value.toLowerCase();
  return Object.hasOwn(legacy,value)?legacy[value]:null;
}
function marketShopLuminance(hex){
  return [1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)/255)
    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
}
const marketShopContrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
function marketShopInk(colour){
  const l=marketShopLuminance(colour);
  return marketShopContrast(l,0)>=marketShopContrast(l,1)?'#000000':'#ffffff';
}
function marketShopTitle(seller){return seller==='owner'?'Sample owner’s shop':'Sample member’s shop';}
function marketSeller(view){return ['owner','member'].includes(view)?view:null;}
const maxListingPhotos=5;
const marketLandingURL='https://chatternet.co.uk/';
const marketUSBPhoto={src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAACbCAIAAABXpzFbAAAEVUlEQVR42u3dTWgcZRzA4Xcnm6gkwaZYBMUctLS1igar4CcRxKuU6kHRiwXrqRpFRESQQgUJYin10ArFi8XgR5GKuZbYRvyqWJsEkghNRLSRNFmzFU222fUglNhDMNmZzO7O85xKtslm381v/+9Mt5Pc3OxCANITWQIQIYgQECGIEBAhiBAQIYgQWFv5uL5Q+7pmq0nWFAul9CPUHll26ee/mhrz8oO4alxdipECId2DskiBkG6HkQIh3Q4jBUK6HUYKhHQ7jBQI6XYYKRDS7dDb1iBlUSwpA6suyCSEmp+EQJoR2otC0jtSkxBsR0GEgAhBhIAIQYSACEGEgAhBhIAIQYSACEGEgAhBhIAIQYSACEGEgAhBhIAIofHkLcEa2LZ7oL6+4VMHuj1rayY3N7uwzM2uwJ21/KSYkGKhJEL5SbFGI3RMqMAMPZbaJEIQoTHoEYkQSFGdnZh5/2itvyTvO96wPyvO0FSjQU7M1H6B0MjbUQUiQgVCtichiBAQIYgQiF0j/Femvo8/XcVnPf7Ydk8/JiEgQhAhiBAQIYgQECGIEBAhZJCL/yZooPe+7pcHL/vzlhvannvkxnxT7mK5sufI6NTs/JdvPzA0OZcLudYrmw5+PvHF0HlLJ0IS9PqTm3sODk0V5h/q2vDC9pteeW+kdLG8a//pEMKm69v2PXurCEVIsta3t7Q0RyGEgTPTM8X/XOBn/NcLi4uVmv3O77h/R+M9Hd+fPCrCGNTXW7HfOXb2cE/XyZGZ/m+mvhsvLL3prk0db33yk9cpk5Bkffb1uYEz0w/eds1Lj248/uP0of6J5nz07vO3t+SjWzrbvx0r2I6KkNiUKyGKcuVypSnKLZYrIYSOtubODVedPjt37KtzJ4bOf/jqnYf6Jy4dE268rvVwT5d1yxr/RJGgkZ+Ld2/pCCHcc/P64cliCKESwps7t17bcUUI4erW5t9m5pf+/T/+LP0y/bd1MwmJTe9H4689sfnphztDCHs/GA0hFC6U9vaN9e7cOl8qL5Yre46MhhD+3Y5WKiGE8EbfmHUTIbGZ/P2vZ/b/cNkHB4dnBodnln7k3hdPWCsR1jeXt8AxISBCsB2l4dXCm0tMQkCEIEJAhCBCQIQgQkCEIEKgei5vASYhiBAQIYgQECGIsHY9taPbU4UIdQiZ347qkIaUm5tdWObm9nXN1miltu0eaLwHdeqAV8CqFAulRpiEYDtKRoeGMShCECEZHh3GYNKcmElWXZ+kkV+MljkxI0Ipyk+EkO0IHRNCykQIIgQRAiIEEQIiBBECIgQRAiIEEQIiBBECIgQRAiIEEQIihExHuMyFMYD/afmOTEKwHQUR2pFCWntRkxDqZDtqGEJCY3AFk1CHkESBK9uO6hCS6CVK6OuCAhOJUIcQeyPRGtwHKDDmCHUIMXaRr/L+/AJDqHIs5eO6bzWivXQitEGFKnnbGogQRAiIEEQIiBBECIgQsucf2JZXMHCQ8MQAAAAASUVORK5CYII=',alt:'Illustration of the USB cable'};
const marketHDMIPhoto={src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAACbCAIAAABXpzFbAAAEPklEQVR42u3dT4iUZRzA8XfemUUilsxgszCHgg4KEuQh2QyDLoEQsQ3VYcOjlXvY64LgJRDEgwcXiuwgGRTI4sVLkdkfFl0Ww7aiUGk3hSAWlBXZnNnZ6TAxBC1j7sw7zzvv+/mcZv8wf96ZL7/nfVkfC0s3qxEQTuwQgAhBhIAIQYSACEGEgAhBhEBvlbp1R4MbBxxN8ub2rVr4CLVHnrU+/53UWJIfdKvG9aUYKxDCnpTFCoSwHcYKhLAdxgqEsB3GCoSwHcYKhLAdxgqEsB36szUILO5KysC6CzIJIfWTEAgZobUoJL0iNQnBchRECIgQRAiIEEQIiBBECIgQRAiIEEQIiBBECIgQRAiIEEQIiBBECIgQRAiIELKn5BD0wL7hY/31hE9Oj3vXeqawdLPa5sd24M5bflJMyO1bNRHKT4opjdA5oQJz9FrSSYQgQmPQK8q37FwdPTX1tbeTfpSFCzOpyu+Lo99n9bPiCk0nsnxhxgDEclR+0JFYgWASyg+TUIFgEsoPk1CBYBLKD5NQgWASyg+TEBAhiBAQIYgQECGIEBBhX3v/83fW/PLDr8YmJisTxysHP3jjhb3bm988cX7swHt7W7/89qGXT5wfW/N+yBg7cAdQr9UPHzgdRdGGBwbGj7xyd7k2c+7KSrX+2NaH47iwutooFKKhLQ+tVOuOlQhJ1t3l2meT346Ovzhz7koURfO//vnkts3Xfvpj69ND168uPl7elKpn++zukey9BZe+m7IczbvrVxeHtmxs3v7x4sKOXeUoinY8V567uODgmISp9unpM+l8Yo9E5dbt4kBxYrLy7y//+/vFYlxfWW3enptZeOm1Z858dGHbzie+nLrs0ylCunbu17Tm9ZWntm++cW2xefvO0l+NRmPTo4NRFC3fqTqAOWE5GtKDgxtef3f32U9mW9/54cJ8Zf/wz7O/OzgmIQn6Z5naiIql+Oyp2V8u3Wj96PL0b5X9zx9862NHKT9SugP3Pf89YXrPCefLWf2szMXfZO9F9ezqaJsduPt1Er5ZeTWdTyzD2+DjnBBECCTAhRlSd/pkEgIiBBECIgQRAiIEEQIiBBEGMTqyZ3Rkj7cHEYZP0TuECI1EcE5oJCJCIxFEaCQiQiMRRGgkIkIjEURoJJI5Kd3ycB3uuUtiz2Ryw7WT0+Nq6UQGtzxM80i06yH5Wo4aGl6RCAERGh1eSz/LzoWZdNo3fEx+RG0vzIhQivITIeQ7QueEEJgIQYQgQkCEIEJAhCBCQIQgQkCEIEJAhCBCQIQgQkCEIEJAhJDrCNtsjAH8T+07MgnBchREaEUKodaiJiH0yXLUMISExuB9TEIdQhIF3t9yVIeQRC9xQvcLCkwkQh1C1xuJe/AYoMAuR6hD6GIXpQ4fz39gCB2OpVK3HluNaC9MhBao0CF/tgYiBBECIgQRAiIEEQIihPz5G/MSWAlUhK5wAAAAAElFTkSuQmCC',alt:'Illustration of the HDMI cable'};
const sampleListingArt={
  notebook:{src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAADECAIAAACqf4t5AAAGL0lEQVR42u3dv2scRxiH8dWwEARqlCppUiSoyV9kOWBcqIhB2BgMKmRSWYXAICIMaVyIgK0m5I8JxI2wixR2cBE1MsJERYqD47Dku1O0Oz8/TyWdDul29n3u+87s7Gnl/dsPHYB0BEMAkBAgIQASAiQEQEKAhABICJAQAAkBEgIgIUBCACQESAhgfHpDkC1npxfD/sK1daebhBjTsZv/RZaSkG85vk5mkpB1eR0LJ0nIOk6SEO2Jt+QgEJKExCMkCWvh1sGPBuGGPL/7jJBLsuJzR+kXR0U2kpB+uajIRhIyMAsP2TjF3lEGxmDraHt19eTy42enF9a62k3CybnfOtpmSDRe3Htwfr4x5wltBmNoUz/vvqm4Mg8bPzUNJeHlsysGk4Rh13Xz87C1YOzb1A8FnbjqVaw8CefoJwaLCMMWUrFvUD9IxawIVZ4tBubP/BWapk5uX5l+yz/5n7/+vu7v//Kbr8gjFSWh/rMe3py8csYrkVD/2bKHFZz6QD8U7WEFZRCKNlAF87CCeujph8rWBYpbsAnFjTIDhWFlRRLKMlCxor5qCcYU9YVhWTXT0w9miZKQgWi6ioKxAw+1o/RD061pYCBEIgkZiKZrrDc6o/Ly4f0SX/btg8PqPcynL+0ZSL/Pvfi6VczHw8BABtZ9FPlXXTAWapeHrUvIQEfUeAUGBgJp6zAwUGgIw7TVGBgIpK3JwEAgbWUGBgJp6zMwEEhbpf5TL5CYqBKKQQjDlBIyEDxMKSEDwUNzQiBTYtzKIQYj8PjXp7PfPrnzyJgMVb1j3/HUM7Ay/WYfpGIRHmpHKzRwyZ8iE8aVUAwmNJCHpVSyJATqTUIxCGEoCYGGk1AMjs3m/t7rdx8XPs0Caf5VLQnLZr6HDCyCUa5+iMGhuLy2edmrySMu1kcLw8GvGfaGtSADJw8+ufNoc39v8u3xzi7rzAnFYDwDF/4IJc4MJWFhBk747usvZmeDy3StaCUJxWBMJr3onL2jKCIMrY7qWlHdnBA3Z2Ez+frdx+Od3YWa8bA5CfWicTxc5ho9CupIJWFhHs4auDAwLc8UgdXRwjycXiGcPuFzPScDzQmRMjAZ2GISmhDG4XhndxKGm/t7tssknxYOsoVNEgLaUYCEAEgIkPDGM1RDiQYZpPIlYXlMF0U/uWYI7SgAEgIkBHBd7B0te1oISQiAhAAJAZAQICG6ruu62weHjgskBEgoDB0RSKhqHQsJeXjoKLAkw+yYWVvv3c10ZQW/fHiffhUzyGfM2LammqEdBUgIgIQACfOYoQIFMVTNS0JAOwqQEEAlEpoWwoRQEgLaUQBpJdSRQi8qCYHm21FhCDEoCYG2k1AYQgxKQqD5JBSGEIOSEGg+CYUhxKAkBJpPQmEIMSgJgeaTUBhCDGaRhDwEA7WjQMPtqDCEGMwlCXkIBqZvR3kIBpoTAq3OCYUhxGBGSchDMDB9O8pDMDD9nJCHbfLi3gMG5iIhD8HA9BLyUAwysMvhf9avrfdnpxfx/+7vP/3Wdd3W0TY3ZGDaFxAaH4Xnd5+pwpZjMIdeLBiLnJcKGNjCbCgYER4yMC0r799+yGpo4s8PV1dPpl//8MvPnImm359//PvJI99ufN+agTlKGN/DWQmpGDP9UkmY25p8jhJG9vCyhIhDEgkzvCqW6V0Ua+t9tME6P9/gQw4G1lRUNUiY7ZsWCiXnWgrGThhWH4OZv5sXEDWTEUyyqwYCUBLGG01hWF8MljKdKenjLXjIwCoXFAr7jJmxF7h4WIGB2a6CFjwnjDxLnHjo4mGh+pU4OAVfAxj1Higq6j+jkemOmWsx6sLpm5NXRIrD/94uU/r15BquhruG0Sx1bOcIzsdIb88Ye5yr2VBV1b4wkSgAzQmrnSiaGWYSg1VuJ65WwsFV5GFaAyvezV+5hMOqyMMkBlZ/M00TElKRfiSs0EYqjqdfa/eRtijh4NNFDEWbt3H3zjcbuUfCLCqAivQjoWDkHgnBRu6RkI3cIyEW1BAhiUdCQhKPhCAk8UiYfy1W7CTrSMhJ1pEQA9VxhmbyjYTMHNdSjpEQnMEVBEMAkBAgIQASAiQEQEKAhABICJAQAAkBEgIgIUBCACQEmuA/eO72uvAwH9QAAAAASUVORK5CYII=',alt:'Illustration of a green garden notebook'},
  paper:{src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAADECAIAAACqf4t5AAAE+ElEQVR42u3dT2oU3RfH4U5ZEMQMzB7MQKIQl+FU1KnrcAWuI9MomboMAxocxHEGmZiBQQIKDhokiMTG7qp77jnPs4Dfn8r9+L3V6fd16+L8agG0M3gEIEIQISBCECEgQhAhIEIQISBCECEgQhAhIEIQITC90SMI69vXH5v9D9zZ9eMWIVM2tv5/o0pFqLeI/zuVKULVxfr/okkRqk6TIqReeCs+BEGKUHiCFKHwEKQItRf5SapRhNpTowi1hxpFKL+AD794iqP2MIwilB+lh3HUHoZRhN3nd3/7RDkrurw+MIx/2Mr99xPKL0GK6VcxbYQzXD4VOHOHWVNMGOE8734KbNVhvhRH+dHpDzpNioMCzWAraz7GNH/mjvLDJFrCtX4G8xe4/fmN0+8YWMI2Ayi/4Oeh00kc5adAt1MRdvD6p0ApeidsWSCuSyJs/EzNoA6rX0cNILmvpoMCb3f27q2jbBLrLmHbZye/ZB2G3cNRfgp0NXUdVSClr6aDZ4QORRjr6ZhBHdaN0AZS87wNnshNR4fHTqcOZzZ6FvIr3mHzz0sHBSpQh6UjVCA6HIoXCM1P41i8wKln8Oz0Y4UTvLf/2PthZ0toA7GHLZewVIE5JqJahzPv4aBAaHtKB08c2po1QjOIMWwZoQLRYcsIFYgOvRNC4XdCM4gxbBmhAtGh6ygUvo6aQYzhP42e76R8gZuWS2gGMYaW0ERQeAnNIMaw/XUUaBahGcQYWkIovIRmEGNoCaHwEppBjKElhPLvhECzCN1FcSP9D762Ni1f4MZ1FKKzhCaCLEvohRCvha6j4J0QECGIEGgRoU9lqGkjJ98SgusoiBAQIdTla2vT8gVuLCFYwtpMBJYQRAiIEEQIiBBECIgQ8ka4s+v3jVS0kZNvCcF1FGpzjZyWL3BjCaHMEu7sjv5NMyailE19HmkJwXUURAgkidCv7PFCaAnBdRRoG6EbKe6ilhDKX0eNIWbQEkLtJTSGmEFLCOWX0BhiBi0hlF9CY4gZtIRQfgmNIWbQEkL5JTSGmMEQS6hDFOg6CoWvo8YQMxhlCXWIAttfR3WIAr0TQtV3QmOIGQy0hDpEge2vozpEge3fCXWIAhtHqEMU2D5CHaLARYRfUfTY4feT9w7u+i6vDxS4CPJ7QntI5bM3eBbGsOwMBjl1gb4xo0MF1jxvsc59d3/x/bLDuwdPdeU9MEmEPXZoEld3/fC1AkNfR/u9l9KRgKdrCPuk4jysT6cPnN0EMxjqUHUQoUmkzlkaPDtjmH4Gg/9p3sE/1BvkFqHDHgsMewW9qZv7XoRPTZcdPtr/oisDWDHCRZjfXpjEFe09f6HAbBH+frLd/SIR+fX9TjjzRf/D1R3nuNMZ7OINMEmEnf6Bh/OQLcLp/uQzhn3NYKcDmCTC6X4GOuyiwN7zW8pzo9v4Z6fLDp/c+6mrsAOY47mleq2a4rNTk7iil6+eyU+EE6ZIqB9uMlsX51eJf2arpHh0eOxwx5/BxB+GJ/+U3ypaP0vYxyoaw5gzWORXwYUivL1GHcYpsNrXMCpGKEX5ibCbayre+mbg65c+vJGfCIOdBjVqT4Rq1J4IUaP2RBj2DAlSeCIUpPBEiCCFJ8L4ZzFxk6oToSZVJ0I2dI4Dlqk3ESpz2ko1JkI0w18MHgGIEEQIiBBECIgQRAiIEEQIiBBECIgQRAiIEEr4BV1GRBTDsr3KAAAAAElFTkSuQmCC',alt:'Illustration of a pack of coloured craft paper'}
};
const exampleListings=[
  {id:'cables',name:'Desk cable selection',category:'Computers & accessories',amount:'5',price:'£5.00',
    description:'Illustrated sample listing to try different cable options. Nothing is for sale.',options:[
      {key:'option-usb',amount:'5',name:'USB cable',price:'£5.00',photo:marketUSBPhoto,available:true},
      {key:'option-hdmi',amount:'8',name:'HDMI cable',price:'£8.00',photo:marketHDMIPhoto,available:true},
      {key:'option-long-hdmi',amount:'12',name:'Long HDMI cable',price:'£12.00',photo:null,available:false}
    ]},
  {id:'planter',name:'Terracotta planter',category:'Home & Garden',amount:'8',price:'£8',delivery:'pickup',description:'A small clay pot with a matching saucer. Fictional local pickup listing.'},
  {id:'controller',name:'Spare games controller',category:'Electronics',amount:'15',price:'£15',description:'A wired controller for a sample games setup. Nothing is offered for sale here.'},
  {id:'sketchbook',name:'Blank sketchbook',category:'Hobbies',amount:'5',price:'£5',description:'A sketchbook with plain paper and a purple cover. Fictional listing.'}
];
const marketPageTypes={standard:'Custom text',gallery:'Gallery',listings:'Shop listings',home:'Home',landing:'Landing',contact:'Contact',dispute:'Order help / dispute',itemActions:'Buy Now / Auction links'};
const marketPageKey=/^custom(?:-[1-9][0-9]{0,8})?$/;
const marketPageLimit=100;
const marketPagePickLimit=16,marketPageBlockLimit=8;
const marketPageBlockNames={divider:'Divider',update:'Shop update'};
function marketPageContent(entry,eligible){
  const mode=entry.galleryMode??'all',picks=entry.galleryIds??[],blocks=entry.pageBlocks??[];
  if(!['all','picked'].includes(mode)||!Array.isArray(picks)||picks.length>marketPagePickLimit||
    picks.some(id=>typeof id!=='string'||!/^local-[1-9][0-9]{0,8}$/.test(id))||new Set(picks).size!==picks.length||
    !Array.isArray(blocks)||blocks.length>marketPageBlockLimit)return null;
  const content=[];
  for(const block of blocks){
    if(!block||!Object.hasOwn(marketPageBlockNames,block.kind))return null;
    if(block.kind==='divider'){content.push({kind:'divider'});continue;}
    const title=typeof block.title==='string'?block.title.trim():'',
      text=typeof block.text==='string'?block.text.trim():'';
    if(title.length>60||!text||text.length>400)return null;
    content.push({kind:'update',title,text});
  }
  return {galleryMode:mode,galleryIds:picks.filter(id=>eligible.has(id)),pageBlocks:content};
}
const marketCopyPage=entry=>({...entry,galleryIds:[...(entry.galleryIds??[])],pageBlocks:(entry.pageBlocks??[]).map(block=>({...block}))});
let marketMenuSerial=0;
const marketMenuAlign={start:'Left',center:'Centre',end:'Right'};
const marketMenuStyle={tabs:'Pill buttons',links:'Text links'};
const marketMenuPlacement={top:'Top',left:'Left side',right:'Right side'};
const marketPaletteLabels={heading:'Heading text colour',body:'Body text colour',menuBackground:'Menu background colour',
  buttonBackground:'Menu button colour',buttonText:'Menu text colour',activeBackground:'Selected button colour',activeText:'Selected button text colour'};
const marketHex=value=>typeof value==='string'&&value.length===7&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():null;
function marketPalette(input){
  if(input==null)return {};
  if(typeof input!=='object'||Array.isArray(input))return null;
  const colours={};
  for(const [key,value] of Object.entries(input)){
    if(!Object.hasOwn(marketPaletteLabels,key)||!marketHex(value))return null;
    colours[key]=marketHex(value);
  }
  return colours;
}
function marketPaletteDefaults(accent,background){
  return {heading:accent,body:marketShopInk(background),menuBackground:background,
    buttonBackground:background,buttonText:accent,activeBackground:accent,activeText:marketShopInk(accent)};
}
function marketReadable(foreground,background){
  return marketShopContrast(marketShopLuminance(foreground),marketShopLuminance(background))>=4.5?foreground:marketShopInk(background);
}



const sampleSellerFields=[
  ['business','Legal business or seller name',100,'text','Fictional Garden Goods'],
  ['shopAddress','Shop address',260,'textarea','12 Sample Lane, Fictional Town'],
  ['businessAddress','Business address',260,'textarea','24 Example Square, Fictional Town'],
  ['businessDetails','Business details',400,'textarea','Fictional sole trader. No real registration.'],
  ['officialEmail','Official email',120,'email','office@garden.example'],
  ['supportEmail','Buyer support and disputes email',120,'email','support@garden.example'],
  ['terms','Seller agreement and terms',2000,'textarea','Sample seller terms for this fictional preview only.'],
  ['returns','Returns, cancellation and refunds policy',2000,'textarea','Sample return and refund policy. No real purchases.']
];
const samplePaymentChoices={none:'Not connected',stripe:'Stripe (sample only)',paypal:'PayPal (sample only)'};
const sampleSettingsEmail=/^[a-z0-9][a-z0-9._+-]{0,70}@[a-z0-9](?:[a-z0-9-]{0,50}[a-z0-9])?\.example$/i;

export function sampleMarketRoute(hash){
  if(hash==='#listing-new')return {kind:'edit',id:null,saved:false};
  if(hash.startsWith('#listing-edit=')){
    const edit=/^#listing-edit=(local-[1-9][0-9]*)(?:&from=(mine))?$/.exec(hash);
    return {kind:'edit',id:edit?.[1]??'invalid',mine:edit?.[2]==='mine',saved:false};
  }
  if(hash==='#market-mine')return {kind:'list',mine:true,saved:false};
  const mine=/^#market-mine&saved=(local-[1-9][0-9]*)$/.exec(hash);
  if(mine)return {kind:'list',mine:true,saved:false,savedId:mine[1]};
  if(hash==='#market-seller-settings')return {kind:'seller-settings',saved:false};
  const shopDesign=/^#market-shop-design=(owner|member)$/.exec(hash);
  if(shopDesign)return {kind:'shop-design',shop:shopDesign[1],saved:false};
  const shop=/^#market-shop=(owner|member)(?:&page=(custom(?:-[1-9][0-9]{0,8})?))?$/.exec(hash);
  if(shop)return {kind:'list',shop:shop[1],shopPage:shop[2]??null,saved:false};
  if(hash==='#market'||hash==='#market-saved')return {kind:'list',saved:hash.endsWith('-saved')};
  if(!hash.startsWith('#listing='))return null;
  const match=/^#listing=([a-z][a-z0-9-]*)(?:&option=(option-[a-z0-9-]+))?(?:&from=(saved|mine))?$/.exec(hash);
  const route={kind:'listing',id:match?.[1]??null,saved:match?.[3]==='saved',mine:match?.[3]==='mine'};
  if(match?.[2])route.option=match[2];return route;
}
export function makeSampleMarket(queue=null,mayShowSeller=()=>true,clock=()=>Date.now()){
  const saved=new Map(),filters=new Map(),sellerFilters=new Map(),created=new Map(),heldExamples=new Set(),sentReports=new Map(),shops=new Map(),publishedShops=new Map(),sellerSettings=new Map();
  let nextListing=0,nextOption=0;
  const eligible=(view,result)=>view!=='signedOut'&&result?.state==='ready';
  const sellerReady=(view,result)=>Boolean(marketSeller(view)&&eligible(view,result)&&sellerSettings.has(view));
  function readSellerSettings(view,result,seller){
    if(view!==seller||!marketSeller(view)||!eligible(view,result))return null;
    const record=sellerSettings.get(view);
    return record?{...record}:null;
  }
  function saveSellerSettings(view,result,seller,input){
    if(view!==seller||!marketSeller(view)||!eligible(view,result)||!input||input.fictional!==true)return false;
    const record={};
    for(const [key,,limit,type] of sampleSellerFields){
      const value=typeof input[key]==='string'?input[key].trim():'';
      if(!value||value.length>limit||type==='email'&&!sampleSettingsEmail.test(value))return false;
      record[key]=value;
    }
    const provider=input.provider??'none';if(!Object.hasOwn(samplePaymentChoices,provider))return false;
    record.provider=provider;
    const old=sellerSettings.get(view);
    if(old&&JSON.stringify(old)===JSON.stringify(record))return true;
    sellerSettings.set(view,record);
    return true;
  }
  function shopSupport(view,result,seller){
    if(!shop(view,result,seller))return null;
    const record=sellerSettings.get(seller);
    return record?{name:record.business,email:record.supportEmail}:null;
  }
  function buyerSupport(view,result,itemId){
    if(!eligible(view,result))return null;
    const item=list(view,result,false,'browse').find(row=>row.id===itemId&&row.shop&&row.shop!==view);
    const record=item?sellerSettings.get(item.shop):null;
    return record?{name:record.business,email:record.supportEmail}:null;
  }
  const marked=(view,id)=>saved.get(view)?.has(id)??false;
  function saleWindow(row){
    if(!row.approvedAt)return {window:'draft',opens:row.starts??null,closes:null};
    const start=Math.max(Date.parse(row.starts??row.approvedAt),Date.parse(row.approvedAt));
    const until=start+row.duration*marketDay,now=Number(clock());
    return {window:now<start?'scheduled':now>=until?'ended':'open',opens:new Date(start).toISOString(),closes:new Date(until).toISOString()};
  }
  function list(view,result,savedOnly=false,scope='all'){
    if(!eligible(view,result))return [];
    const own=[...(created.get(view)?.values()??[])].reverse();
    const published=[...created.entries()].filter(([key])=>key!==view&&mayShowSeller(view,key)).flatMap(([key,rows])=>[...rows.values()].filter(row=>row.review==='Approved').map(({review,own,...row})=>({...row,shop:marketSeller(key)})));
    const examples=exampleListings.filter(row=>!heldExamples.has(row.id));
    const inBrowse=row=>!row.sold&&saleWindow(row).window!=='ended';
    const selected=scope==='mine'?own:scope==='browse'?[...own.filter(row=>row.review==='Approved'&&inBrowse(row)),...published.filter(inBrowse),...examples]:[...own,...published,...examples];
    return selected.filter(row=>!savedOnly||(marked(view,row.id)&&!['Archived','Hidden by admin'].includes(row.review))).map(row=>{
      const {checkout,...visible}=row;
      visible.currency=visible.currency??'GBP';
      const buyerTerms=checkout?{provider:checkout.provider,agreement:checkout.agreement,refund:checkout.refund,agreementURL:checkout.agreementURL,refundURL:checkout.refundURL}:null;
      return {...visible,...(row.saleFormat?saleWindow(row):{}),checkout:row.own&&checkout?{...checkout}:buyerTerms,images:(row.images??[]).map(photo=>({...photo})),options:(row.options??[]).map(option=>({...option,photo:option.photo?{...option.photo}:null})),saved:marked(view,row.id)};
    });
  }
  function shopItems(view,result,seller){
    return list(view,result,false,'browse').filter(row=>row.shop===seller);
  }
  function shop(view,result,seller){
    if(!eligible(view,result)||!sellerReady(seller,result))return null;
    const items=shopItems(view,result,seller);
    if(view!==seller&&(!mayShowSeller(view,seller)||!items.length))return null;
    const design=(view===seller?shops:publishedShops).get(seller)?.design??{name:marketShopTitle(seller),about:'',layout:'gallery',accent:'purple',background:'white',cover:null,featured:'',sections:[]};
    const names=[...new Set(items.map(row=>row.shopSection).filter(Boolean))];
    return {...design,headerAlign:design.headerAlign??'start',footerText:design.footerText??'',pages:(design.pages??[]).map(marketCopyPage),nextPage:design.nextPage??1,menuAlign:design.menuAlign??'start',menuPlacement:design.menuPlacement??'top',menuText:design.menuText??'center',menuStyle:design.menuStyle??'tabs',palette:{...design.palette},logo:design.logo?{...design.logo}:null,cover:design.cover?{...design.cover}:null,featured:items.some(row=>row.id===design.featured)?design.featured:'',
      sections:[...design.sections.filter(name=>names.includes(name)),...names.filter(name=>!design.sections.includes(name))]};
  }
  function saveShop(view,result,seller,input){
    if(view!==seller||!sellerReady(view,result)||!input)return false;
    const name=typeof input.name==='string'?input.name.trim():'';
    const about=typeof input.about==='string'?input.about.trim():'';
    const headerAlign=input.headerAlign??'start',footerText=input.footerText??'';
    if(!Object.hasOwn(marketHeaderAlign,headerAlign)||typeof footerText!=='string'||footerText.length>240)return false;
    if(!Array.isArray(input.pages)||input.pages.length>marketPageLimit||!Number.isSafeInteger(input.nextPage)||input.nextPage<1||input.nextPage>999999999)return false;
    const items=shopItems(view,result,seller),eligible=new Set(items.map(row=>row.id));
    const pages=[],keys=new Set(),labels=new Set();
    for(const entry of input.pages){
      if(!entry||typeof entry.id!=='string'||!marketPageKey.test(entry.id)||keys.has(entry.id)||
        !Object.hasOwn(marketPageTypes,entry.type)||typeof entry.gallery!=='boolean'||typeof entry.listings!=='boolean')return false;
      const label=typeof entry.label==='string'?entry.label.trim():'',title=typeof entry.title==='string'?entry.title.trim():'',body=typeof entry.body==='string'?entry.body.trim():'';
      if(!label||label.length>40||!title||title.length>55||body.length>700||label.toLowerCase()==='shop listings'||labels.has(label.toLowerCase()))return false;
      keys.add(entry.id);labels.add(label.toLowerCase());
      const content=marketPageContent(entry,eligible);if(!content)return false;
      pages.push({id:entry.id,label,title,body,type:entry.type,gallery:entry.gallery,listings:entry.listings,inMenu:entry.inMenu!==false,...content});
    }
    const accent=marketShopColour(input.accent,marketShopAccents),background=marketShopColour(input.background,marketShopBackgrounds),palette=marketPalette(input.palette);
    if(!name||name.length>70||about.length>550||!Object.hasOwn(marketShopLayouts,input.layout)||!accent||!background||!palette||
      !Array.isArray(input.sections)||new Set(input.sections).size!==input.sections.length)return false;
    const names=new Set(items.map(row=>row.shopSection).filter(Boolean));
    if(input.sections.some(section=>!names.has(section))||input.featured&&!items.some(row=>row.id===input.featured))return false;
    const cover=input.cover?{src:input.cover.src,alt:'Storefront cover'}:null;
    const logo=input.logo?{src:input.logo.src,alt:'Shop logo'}:null;
    if((cover&&!validSamplePostPicture(cover))||(logo&&!validSamplePostPicture(logo))||
      !Object.hasOwn(marketMenuAlign,input.menuAlign??'start')||!Object.hasOwn(marketMenuAlign,input.menuText??'center')||
      !Object.hasOwn(marketMenuPlacement,input.menuPlacement??'top')||!Object.hasOwn(marketMenuStyle,input.menuStyle??'tabs'))return false;
    const design={name,about,headerAlign,footerText:footerText.trim(),pages,nextPage:input.nextPage,layout:input.layout,accent,background,palette,cover,logo,
      menuAlign:input.menuAlign??'start',menuPlacement:input.menuPlacement??'top',menuText:input.menuText??'center',menuStyle:input.menuStyle??'tabs',featured:input.featured||'',sections:[...input.sections]};
    const before=shops.get(seller);
    if(!before||JSON.stringify(before.design)!==JSON.stringify(design))shops.set(seller,{design,revision:(before?.revision??0)+1});
    return true;
  }
  function shopPublication(view,result,seller){
    if(view!==seller||!sellerReady(view,result))return null;
    const draft=shops.get(seller),published=publishedShops.get(seller);
    return {draft:draft?.revision??0,published:published?.revision??0,pages:draft?.design.pages.length??0,
      ready:Boolean(draft&&draft.revision!==published?.revision)};
  }
  function publishShop(view,result,seller,expectedRevision){
    const status=shopPublication(view,result,seller);
    if(!status?.ready||status.draft!==expectedRevision)return false;
    publishedShops.set(seller,shops.get(seller));
    return true;
  }
  function toggle(view,result,id){
    if(!list(view,result).some(row=>row.id===id&&!['Archived','Hidden by admin'].includes(row.review)))return null;
    if(!saved.has(view))saved.set(view,new Set());
    const current=saved.get(view);
    if(current.delete(id))return false;
    current.add(id);return true;
  }
  function store(view,result,input,id=null){
    if(!sellerReady(view,result)||!input||input.adultContent||typeof input.name!=='string'||typeof input.description!=='string')return null;
    const name=input.name.trim(),description=input.description.trim(),amount=String(input.amount??'').trim();
    const currency=input.currency??'GBP';
    if(!name||name.length>80||!description||description.length>600||!marketCategories.includes(input.category)||
       !marketPriceValid(amount,currency)||
       !Array.isArray(input.images)||input.images.length>maxListingPhotos)return null;
    const images=input.images.map((photo,i)=>({
      src:photo?.src,alt:typeof photo?.alt==='string'&&photo.alt.trim()?photo.alt.trim():'Photo '+(i+1)+' of '+name
    }));
    if(images.some(photo=>!validSamplePostPicture(photo)))return null;
    if(!created.has(view))created.set(view,new Map());
    const own=created.get(view);
    if(id&&(!own.has(id)||['Archived','Hidden by admin'].includes(own.get(id).review)||own.get(id).sold)||!id&&own.size>=25)return null;
    const sale=marketSaleDetails(input,currency,amount);
    if(!sale)return null;
    const options=marketOptionRows(input.options,own.get(id)?.options??[],()=> 'option-'+(++nextOption),currency,sale.saleBasis);
    if(options?.length&&sale.saleFormat==='auction')return null;
    const shopSection=typeof input.shopSection==='string'?input.shopSection.trim().replace(/\s+/g,' '):'';
    if(!options||shopSection.length>45||sale.packedWeight&&options.some(option=>option.netWeight>sale.packedWeight))return null;
    // Listing terms are a snapshot of Seller Settings, never seller-supplied payment markup.
    const settings=sellerSettings.get(view);
    const checkout={kind:sale.saleFormat==='auction'?'auction-preview':'provider-preview',
      provider:settings.provider==='none'?null:samplePaymentChoices[settings.provider],agreement:settings.terms,refund:settings.returns};
    const key=id??('local-'+(++nextListing));
    if(id){queue?.cancel(view,'market',id);cancelReports(id);}
    own.set(key,{id:key,own:true,review:'Draft',name,description,category:input.category,amount,currency,price:marketFormatPrice(amount,currency),...sale,images,options,shopSection,shop:marketSeller(view),checkout});
    return key;
  }
  function remove(view,result,id){
    if(!eligible(view,result)||!created.get(view)?.delete(id))return false;
    queue?.cancel(view,'market',id);cancelReports(id);
    for(const items of saved.values())items.delete(id);return true;
  }
  function submit(view,result,id){
    if(!queue||!sellerReady(view,result))return false;
    const row=created.get(view)?.get(id);
    if(!row||!row.checkout||!['Draft','Declined'].includes(row.review))return false;
    const request=queue.submit(view,'market',id,row.name,{text:(row.saleFormat==='auction'?'Auction · starting bid ':'Buy It Now · ')+row.price+' · '+row.category+' · '+row.description,photos:row.images.map(img=>({...img})),shopSection:row.shopSection,currency:row.currency,saleSummary:marketSaleSummary(row),listingOptions:row.options.map(option=>({...option,photo:option.photo?{...option.photo}:null})),sellerTerms:row.checkout?{...row.checkout}:null},choice=>{
      if(created.get(view)?.get(id)!==row||row.review!=='Pending')return false;
      row.review=choice;if(choice==='Approved')row.approvedAt=new Date(Number(clock())).toISOString();return true;
    });
    if(!request)return false;
    row.review='Pending';return true;
  }
  function cancelReports(id){
    for(const [actor,rows] of sentReports)if(rows.has(id))queue?.cancel(actor,'market-report',actor+':'+id);
  }
  function lifecycle(view,result,id,action){
    if(!eligible(view,result))return false;
    const row=created.get(view)?.get(id);
    if(!row||row.review==='Hidden by admin')return false;
    if(action==='sold'&&row.review==='Approved'&&!row.sold){row.sold=true;return true;}
    if(action==='archive'&&row.review!=='Archived'){
      row.review='Archived';queue?.cancel(view,'market',id);cancelReports(id);return true;
    }
    if(action==='restore'&&row.review==='Archived'){row.review='Draft';row.sold=false;delete row.approvedAt;return true;}
    return false;
  }
  function report(view,result,id,reason){
    if(!queue||!eligible(view,result)||!marketReportReasons.includes(reason))return false;
    const visible=list(view,result).find(row=>row.id===id&&!row.own);
    if(!visible)return false;
    const ownerRows=[...created.values()].find(rows=>rows.has(id)),version=ownerRows?.get(id);
    if(!sentReports.has(view))sentReports.set(view,new Map());
    const reportIds=sentReports.get(view),previous=reportIds.get(id);
    if(previous&&queue.list(view,'market-report').some(r=>r.id===previous&&r.status!=='Withdrawn'))return false;
    const request=queue.submit(view,'market-report',view+':'+id,visible.name,{text:reason+' · Listing '+id},decision=>{
      if(decision==='Dismissed')return true;
      if(version){
        if(ownerRows.get(id)!==version||version.review!=='Approved')return false;
        version.review='Hidden by admin';
      }else{
        if(heldExamples.has(id))return false;heldExamples.add(id);
      }
      return true;
    });
    if(!request)return false;
    reportIds.set(id,request);return true;
  }
  return {eligible,list,shop,saveShop,shopPublication,publishShop,shopItems,sellerReady,readSellerSettings,saveSellerSettings,buyerSupport,shopSupport,toggle,store,remove,submit,lifecycle,report,canReport:view=>!!queue&&['owner','member'].includes(view),reportStatus:(view,id)=>queue?.list(view,'market-report').find(r=>r.id===sentReports.get(view)?.get(id))?.status,canSubmit:view=>!!queue&&['owner','member'].includes(view),readFilter:view=>filters.get(view)??{query:'',category:''},
    setFilter:(view,filter)=>filters.set(view,filter),
    readSellerFilter:view=>sellerFilters.get(view)??'all',
    setSellerFilter:(view,value)=>{if(marketSeller(view)&&sellerStatuses.has(value))sellerFilters.set(view,value);}};
}
const sellerStatuses=new Map([['all','All statuses'],['draft','Drafts'],['pending','Awaiting review'],['approved','Approved'],['sold-ended','Sold or ended'],['declined','Declined'],['archived','Archived'],['hidden','Hidden by admin']]);
function sellerStatus(row){
  if(row.review==='Archived')return 'archived';
  if(row.review==='Hidden by admin')return 'hidden';
  if(row.sold||(row.review==='Approved'&&row.window==='ended'))return 'sold-ended';
  return row.review==='Approved'?'approved':row.review==='Pending'?'pending':row.review==='Declined'?'declined':'draft';
}
function marketSaleSummary(row,{includeBuyerFacts=true}={}){
  const summary=[];
  if(row.duration)summary.push('Listing duration: '+row.duration+(row.duration===1?' day':' days'));
  if(row.starts)summary.push('Requested start: '+row.starts.slice(0,16).replace('T',' ')+' UTC');
  if(row.buyNow)summary.push('Buy It Now: '+marketFormatPrice(row.buyNow,row.currency));
  if(row.netWeight)summary.push('Net pack weight: '+marketWeightText(row.netWeight,row.netWeightValue,row.netWeightUnit)+' · '+marketUnitPrice(row.amount,row.currency,row.netWeight));
  if(row.stock!=null)summary.push('Stock: '+row.stock+(row.saleBasis==='weight'?' packs':' items'));
  if(includeBuyerFacts&&row.condition)summary.push('Condition: '+marketConditions[row.condition]);
  if(includeBuyerFacts&&row.defects)summary.push('Condition details: '+row.defects);
  if(includeBuyerFacts&&row.delivery)summary.push('Delivery: '+marketDeliveries[row.delivery]);
  return summary;
}
export function renderSampleMarket(target,state,result,route,{view,currentView,go,shareListing=()=>null,returnId=null,dismissForm=null,shopDraft=null}){
  const doc=target.ownerDocument;
  const make=(tag,text='')=>Object.assign(doc.createElement(tag),{textContent:text});
  const link=(text,href)=>{
    const a=Object.assign(make('a',text),{href:shopDraft?'#':href,className:'community-back'});
    if(shopDraft)a.dataset.previewRoute=href;
    return a;
  };
  const page=make('section');page.className='card';
  const heading=text=>Object.assign(make('h2',text),{tabIndex:-1});
  if(!state.eligible(view,result)){
    page.append(heading('Chattermarket unavailable'),link('Back to Feed','#feed'));target.replaceChildren(page);return;
  }
  const tab=make('nav');tab.className='market-preview-tabs';tab.setAttribute('aria-label','Chattermarket sections');
  const seller=marketSeller(view);
  const sections=[['Browse','#market',!route.saved&&!route.mine&&!route.shop],['Saved listings','#market-saved',route.saved],['My listings','#market-mine',route.mine]];
  const sellerReady=state.sellerReady(view,result);
  if(seller)sections.push(['Seller Settings','#market-seller-settings',route.kind==='seller-settings']);
  if(sellerReady)sections.push(['My sample shop','#market-shop='+seller,route.shop===seller]);
  for(const [label,href,selected] of sections){
    const a=link(label,href);if(selected)a.setAttribute('aria-current','page');tab.append(a);
  }
  const button=(name,label=name)=>Object.assign(make('button',name),{type:'button',ariaLabel:label});
  const cancelForm=href=>{
    if(!dismissForm)return link('Cancel',href);
    const control=button('Cancel');control.onclick=dismissForm;return control;
  };
  function openForm(trigger,nextRoute,title){
    if(!target.contains(page)||currentView()!==view||page.querySelector('dialog[open]'))return;
    const modal=make('dialog');modal.className='market-preview-dialog';modal.setAttribute('aria-label',title);
    const inner=make('div');modal.append(inner);page.append(modal);
    const dismiss=()=>modal.close();
    modal.addEventListener('close',()=>{
      modal.remove();
      if(trigger.isConnected&&currentView()===view)trigger.focus();
    },{once:true});
    renderSampleMarket(inner,state,result,nextRoute,{view,currentView,shareListing,dismissForm:dismiss,
      go:hash=>{
        if(!target.contains(page)||currentView()!==view)return;
        dismiss();
        if(hash==='#market-shop='+route.shop&&nextRoute.kind==='shop-design'){
          renderSampleMarket(target,state,result,route,{view,currentView,go,shareListing,returnId});
          target.querySelector('[data-market-customize]')?.focus();
        }else go(hash);
      }});
    modal.showModal();inner.querySelector('form input:not([type=checkbox]):not([type=file]):not(fieldset[hidden] *)')?.focus();
  }
  const status=make('p');status.setAttribute('role','status');
  function saveButton(row,onChange){
    const button=Object.assign(make('button',row.saved?'Remove from saved':'Save listing'),{type:'button'});
    button.setAttribute('aria-label',(row.saved?'Remove from saved: ':'Save listing: ')+row.name);
    button.onclick=()=>{
      if(!target.contains(page)||currentView()!==view)return;
      const saved=state.toggle(view,result,row.id);
      if(saved===null)return;
      status.textContent=saved?'Saved in this preview.':'Removed from your saved listings.';
      onChange(saved,button);
    };
    return button;
  }
  function reviewLabel(row){return (row.sold?' · Sold':'')+(row.own?' · '+(row.review==='Approved'?'Approved sample listing':row.review==='Pending'?'Pending admin review · private':row.review==='Declined'?'Declined · private':row.review==='Archived'?'Archived · private':row.review==='Hidden by admin'?'Hidden by admin · private':'Only me · draft'):'');}
  function imageFor(photo,thumb=false){
    return Object.assign(make('img'),{src:photo.src,alt:photo.alt,className:thumb?'sample-post-picture market-thumbnail':'sample-post-picture',loading:'lazy'});
  }
  function appearance(node,design){
    node.classList.add('market-storefront');node.dataset.storeLayout=design.layout;
    const accent=marketShopColour(design.accent,marketShopAccents)??marketShopAccents.purple;
    const background=marketShopColour(design.background,marketShopBackgrounds)??marketShopBackgrounds.white;
    const colours={...marketPaletteDefaults(accent,background),...(marketPalette(design.palette)??{})};
    const textStyle=design.menuStyle==='links';
    const buttonBg=textStyle?colours.menuBackground:colours.buttonBackground;
    const activeBg=textStyle?colours.menuBackground:colours.activeBackground;
    for(const [name,value] of Object.entries({'--store-accent':accent,'--store-bg':background,
      '--store-ink':marketReadable(colours.body,background),'--store-title':marketReadable(colours.heading,background),
      '--store-menu-bg':colours.menuBackground,'--store-button-bg':buttonBg,
      '--store-button-ink':marketReadable(colours.buttonText,buttonBg),'--store-selected-bg':activeBg,
      '--store-selected-ink':marketReadable(textStyle?colours.buttonText:colours.activeText,activeBg)}))node.style.setProperty(name,value);
  }
  function storeMenuFrame(parent,menu,design,mini=false){
    const frame=make('div');frame.className='market-menu-frame'+(mini?' market-menu-mini':'');
    const placement=make('div');placement.className='market-menu-placement';placement.dataset.menuPlacement=design.menuPlacement??'top';
    menu.dataset.menuAlign=design.menuAlign;menu.dataset.menuStyle=design.menuStyle;menu.dataset.menuText=design.menuText??'center';
    const body=make('div');body.className='market-menu-body';
    placement.append(menu,body);frame.append(placement);parent.append(frame);return body;
  }
  function storeHero(node,design){
    const header=make('header');header.className='market-store-hero';header.dataset.shopHeaderAlign=design.headerAlign??'start';
    if(design.cover)header.append(imageFor(design.cover));
    const brand=make('div');brand.className='market-shop-brand';
    if(design.logo){const img=imageFor(design.logo);img.dataset.shopLogo='';img.alt='';brand.append(img);}
    brand.append(heading(design.name));header.append(brand);
    if(design.about)header.append(make('p',design.about));node.append(header);
  }
  function storeFooter(node,design){
    const footer=make('footer');footer.className='market-store-footer';
    footer.setAttribute('aria-label','Shop footer');
    const text=design.footerText?.trim();
    if(text)footer.append(make('p',text));
    // This rehearsal is a Chatternet-hosted shop. A future verified custom
    // domain gets its own server-rendered policy, never a seller design toggle.
    const brand=Object.assign(make('img'),{
      className:'market-platform-footer-logo',src:'./ctsocial-assets--chatternet-wordmark.webp',
      alt:'Chatternet by Chatterfriends',width:640,height:165
    });
    const home=Object.assign(make('a'),{
      className:'market-platform-footer-link',href:marketLandingURL,
      target:'_blank',rel:'noopener noreferrer'
    });
    home.setAttribute('aria-label','Open Chatternet’s landing page (opens in a new tab)');
    home.append(brand);footer.append(home);node.append(footer);
  }
  if(route.kind==='seller-settings'){
    if(!marketSeller(view)){
      page.append(heading('Seller Settings unavailable'),link('Back to Chattermarket','#market'));target.replaceChildren(page);return;
    }
    page.append(heading('Seller Settings'));if(!dismissForm)page.append(tab);
    page.append(make('p','Complete the required details before opening your shop or creating a listing. This is a fictional test: do not enter real names, addresses, payment details or documents. Test email addresses must end in .example.'));
    const form=make('form');form.className='profile-builder-field';form.noValidate=true;
    const existing=state.readSellerSettings(view,result,view),fields={};
    const groups={business:make('fieldset'),policies:make('fieldset')};
    groups.business.className=groups.policies.className='profile-builder-field';
    groups.business.append(make('legend','Business details and buyer support'));
    groups.policies.append(make('legend','Seller policies'));
    for(const [key,label,limit,type] of sampleSellerFields){
      const field=Object.assign(make(type==='textarea'?'textarea':'input'),{id:'market-seller-'+key,value:existing?.[key]??'',maxLength:limit,required:true,autocomplete:'off'});
      if(type==='textarea')field.rows=3;else field.type=type;
      groups[key==='terms'||key==='returns'?'policies':'business'].append(Object.assign(make('label',label),{htmlFor:field.id}),field);fields[key]=field;
    }
    const payment=make('fieldset');payment.className='profile-builder-field';
    const provider=Object.assign(make('select'),{id:'market-seller-payment-provider'});
    for(const [key,caption] of Object.entries(samplePaymentChoices))provider.add(new Option(caption,key));
    provider.value=existing?.provider??'none';
    payment.append(make('legend','Payments'),Object.assign(make('label','Payment provider (preview only)'),{htmlFor:provider.id}),provider,
      make('p','This is a preference, not a connection. No payment codes, account details or credentials go here or in shop pages.'));
    const use=button('Use fictional sample details');
    use.onclick=()=>{if(currentView()!==view||!target.contains(form))return;for(const [key,,,,value] of sampleSellerFields)fields[key].value=value;};
    const attestation=Object.assign(make('input'),{type:'checkbox',id:'market-seller-fictional',checked:Boolean(existing)});
    const checkbox=Object.assign(make('label'),{htmlFor:attestation.id});checkbox.append(attestation,doc.createTextNode(' These are fictional details for this preview.'));
    const message=make('p');message.setAttribute('role','status');
    const actions=make('div');actions.className='market-preview-tabs';
    const save=Object.assign(make('button','Save sample Seller Settings'),{type:'submit'});
    actions.append(save,cancelForm('#market'));
    form.append(use,groups.business,groups.policies,payment,checkbox,message,actions);
    form.onsubmit=e=>{
      e.preventDefault();if(currentView()!==view||!target.contains(form))return;
      const invalid=sampleSellerFields.find(([key,,limit,type])=>!fields[key].value.trim()||fields[key].value.trim().length>limit||type==='email'&&!sampleSettingsEmail.test(fields[key].value.trim()));
      if(invalid){message.textContent=invalid[3]==='email'?'Use a fictional email ending in .example.':'Complete '+invalid[1].toLowerCase()+'.';fields[invalid[0]].focus();return;}
      if(!attestation.checked){message.textContent='Confirm these are fictional details.';attestation.focus();return;}
      const record=Object.fromEntries(Object.entries(fields).map(([key,field])=>[key,field.value]));
      if(!state.saveSellerSettings(view,result,view,{...record,provider:provider.value,fictional:true})){message.textContent='Seller Settings could not be saved.';return;}
      go('#market-shop='+view);
    };
    page.append(form,make('p','Document verification, connected payments and real disputes are unavailable in this preview.'));
    target.replaceChildren(page);return page.querySelector('h2');
  }
  if((route.kind==='shop-design'||route.kind==='edit'||route.shop===view)&&!sellerReady){
    page.append(heading('Complete Seller Settings first'),tab,make('p','Browsing, Saved listings and My listings are still available.'));
    if(seller){
      if(dismissForm){const back=button('Open Seller Settings');back.onclick=()=>go('#market-seller-settings');page.append(back);}
      else page.append(link('Open Seller Settings','#market-seller-settings'));
    }
    if(dismissForm)page.append(cancelForm('#market'));
    target.replaceChildren(page);return page.querySelector('h2');
  }
  if(route.kind==='shop-design'){
    if(view!==route.shop||!marketSeller(view)){
      page.append(heading('Storefront editor unavailable'),link('Back to Chattermarket','#market'));target.replaceChildren(page);return;
    }
    const draft=state.shop(view,result,view);
    page.append(heading('Design Studio'),make('p','Set the shop’s look and shared menu here. Only approved listings appear on the storefront.'));
    const form=make('form');form.className='profile-builder-field';
    function panel(label){
      const details=make('details');details.className='market-studio-panel';
      details.append(make('summary',label));return details;
    }
    const headerPanel=panel('Header'),footerPanel=panel('Footer');
    const branding=panel('Branding and layout'),menuPanel=panel('Menu');
    headerPanel.open=branding.open=true;
    const field=(name,key,control,container=branding)=>{control.id='store-design-'+key;
      container.append(Object.assign(make('label',name),{htmlFor:control.id}),control);return control;};
    const pages=[...draft.pages];let nextPage=draft.nextPage,editingPage=null;
    const pageBar=make('div');pageBar.className='market-preview-tabs';
    const addPage=button('+','Add page to shop');addPage.title='Add page to shop';addPage.className='market-preview-add';
    addPage.setAttribute('aria-expanded','false');addPage.setAttribute('aria-controls','shop-page-detail');
    const pageManager=make('details'),pageSummary=make('summary'),pageRows=make('ul');
    pageManager.className='market-page-directory';pageManager.append(pageSummary,pageRows);pageBar.append(make('h3','Shop pages'),addPage);
    const pageDetail=make('fieldset');pageDetail.id='shop-page-detail';pageDetail.className='profile-builder-field';pageDetail.hidden=true;
    const pageLegend=make('legend');pageDetail.append(pageLegend);
    function pageField(name,key,control){
      control.id='shop-page-'+key;
      pageDetail.append(Object.assign(make('label',name),{htmlFor:control.id}),control);
      return control;
    }
    const pageLabel=pageField('Page name in menu','label',Object.assign(make('input'),{maxLength:40}));
    const pageTitle=pageField('Page title','title',Object.assign(make('input'),{maxLength:55}));
    const pageType=pageField('Page type','type',make('select'));
    for(const [value,label] of Object.entries(marketPageTypes))pageType.add(new Option(label,value));
    const unavailable=new Option('Custom code (not available in preview)','');unavailable.disabled=true;pageType.add(unavailable);
    const pageBody=pageField('Page text (optional)','body',Object.assign(make('textarea'),{rows:4,maxLength:700}));
    function tick(name,key){
      const input=Object.assign(make('input'),{type:'checkbox',id:'shop-page-'+key});
      const label=make('label');label.htmlFor=input.id;label.append(input,doc.createTextNode(' '+name));pageDetail.append(label);return input;
    }
    const gallery=tick('Show listing gallery','gallery'),listingsToggle=tick('Show listing list','listings');
    const galleryPanel=make('fieldset');galleryPanel.className='profile-builder-field';
    const galleryMode=make('select');galleryMode.id='shop-page-gallery-mode';
    galleryMode.add(new Option('All eligible listings','all'));galleryMode.add(new Option('Hand-pick listings','picked'));
    const galleryChoices=make('div'),galleryOrder=make('ol');
    galleryPanel.append(make('legend','Listing gallery items'),
      Object.assign(make('label','Gallery selection'),{htmlFor:galleryMode.id}),galleryMode,galleryChoices,galleryOrder);
    const blockPanel=make('fieldset');blockPanel.className='profile-builder-field';
    const addDivider=button('Add divider'),addUpdate=button('Add shop update'),blockRows=make('ol');
    const blockActions=make('div');blockActions.className='market-preview-tabs';blockActions.append(addDivider,addUpdate);
    blockPanel.append(make('legend','Page blocks'),make('p','Blocks appear in this order below the page text.'),blockRows,blockActions);
    pageDetail.append(galleryPanel,blockPanel);
    let selectedGallery=[],pageBlocks=[];
    const pageNote=make('p');pageNote.setAttribute('role','status');
    const applyPage=button('Add page'),cancelPage=button('Cancel page edit'),removePage=button('Remove page');
    const pageActions=make('div');pageActions.className='market-preview-tabs';
    pageActions.append(applyPage,cancelPage,removePage);pageDetail.append(pageNote,pageActions);
    form.append(pageBar,pageManager,pageDetail,headerPanel,branding);
    const title=field('Storefront name','name',Object.assign(make('input'),{value:draft.name,maxLength:70,required:true}),headerPanel);
    title.addEventListener('invalid',()=>{headerPanel.open=true;});
    const about=field('About this shop','about',Object.assign(make('textarea'),{value:draft.about,maxLength:550,rows:3}),headerPanel);
    const pick=(title,key,values,value,container=branding)=>{
      const control=make('select');for(const [code,name] of Object.entries(values))control.add(new Option(name,code));
      control.value=value;return field(title,key,control,container);
    };
    const headerAlign=pick('Header alignment','header-align',marketHeaderAlign,draft.headerAlign,headerPanel);
    const layout=pick('Storefront layout','layout',marketShopLayouts,draft.layout);
    const colours=make('fieldset');colours.className='market-colour-controls';
    colours.append(make('legend','Storefront colours'),make('p','Choose any colours. Text adjusts to stay readable.'));
    branding.append(colours);
    const accent=field('Accent colour','accent',Object.assign(make('input'),{
      type:'color',value:marketShopColour(draft.accent,marketShopAccents)??marketShopAccents.purple}),colours);
    const background=field('Background colour','background',Object.assign(make('input'),{
      type:'color',value:marketShopColour(draft.background,marketShopBackgrounds)??marketShopBackgrounds.white}),colours);
    const palette={...draft.palette},paletteInputs={};
    function addSwatches(keys,container){
      for(const key of keys){
        const input=field(marketPaletteLabels[key],'palette-'+key,Object.assign(make('input'),{type:'color'}),container);
        const update=()=>{const value=marketHex(input.value);if(here()&&value){palette[key]=value;draw();}};
        input.oninput=input.onchange=update;paletteInputs[key]=input;
      }
    }
    function syncSwatches(){
      const defaults=marketPaletteDefaults(accent.value,background.value);
      for(const [key,input] of Object.entries(paletteInputs))if(input.value!==(palette[key]??defaults[key]))input.value=palette[key]??defaults[key];
    }
    addSwatches(['heading','body'],colours);
    const resetColours=button('Reset shop colours');colours.append(resetColours);
    resetColours.onclick=()=>{
      if(!here())return;
      accent.value=marketShopAccents.purple;background.value=marketShopBackgrounds.white;
      for(const key of Object.keys(marketPaletteLabels))delete palette[key];
      draw();
    };

    const listings=state.shopItems(view,result,view);
    const featured=pick('Featured listing','featured',{'':'No featured listing',...Object.fromEntries(listings.map(row=>[row.id,row.name]))},draft.featured);
    const cover=field('Storefront cover image (optional)','cover',Object.assign(make('input'),{type:'file',accept:'image/png,image/jpeg,image/webp'}),headerPanel);
    const logo=field('Shop logo (optional)','logo',Object.assign(make('input'),{type:'file',accept:'image/png,image/jpeg,image/webp'}),headerPanel);
    const favicon=button('Shop favicon (not available in preview)');
    favicon.disabled=true;favicon.setAttribute('aria-describedby','shop-favicon-note');
    headerPanel.append(favicon,Object.assign(make('p','The shop’s browser-tab icon is a future setting. This preview doesn’t change the Chatternet browser icon.'),{id:'shop-favicon-note'}));
    const removeLogo=button('Remove shop logo');
    let coverImage=draft.cover,logoImage=draft.logo,reading=false;
    form.append(menuPanel,footerPanel);
    const footerText=field('Shop footer text (optional)','footer-text',Object.assign(make('textarea'),{value:draft.footerText,rows:2,maxLength:240}),footerPanel);
    footerPanel.append(make('p','Shown at the bottom of every shop page. The Chatternet logo stays on Chatternet-hosted shops, even if you leave this text blank. It is not part of your editable footer text.'));
    menuPanel.append(make('p','One menu across all shop pages. Add pages using + above, then choose which pages to show here. Hiding a link does not make the page private.'));
    const menuPlacement=pick('Menu placement','menu-placement',marketMenuPlacement,draft.menuPlacement,menuPanel);
    const menuAlign=pick('Menu alignment','menu-align',marketMenuAlign,draft.menuAlign,menuPanel);
    const menuText=pick('Button text alignment','menu-text',marketMenuAlign,draft.menuText,menuPanel);
    menuPanel.append(make('p','On narrow screens, a left or right menu opens from a Menu button on that side. Top menus stay visible.'));
    const menuStyle=pick('Menu style','menu-style',marketMenuStyle,draft.menuStyle,menuPanel);
    const menuColours=make('fieldset');menuColours.className='market-colour-controls';
    menuColours.append(make('legend','Menu colours'),make('p','Button fill colours apply to Pill buttons. Text adjusts if a colour is hard to read.'));
    const menuKeys=['menuBackground','buttonBackground','buttonText','activeBackground','activeText'];
    addSwatches(menuKeys,menuColours);
    const resetMenuColours=button('Reset menu colours');resetMenuColours.onclick=()=>{if(here()){for(const key of menuKeys)delete palette[key];draw();}};
    menuColours.append(resetMenuColours);menuPanel.append(menuColours);

    const menuOrder=make('ol');menuOrder.className='market-studio-menu-order';menuPanel.append(menuOrder);
    const remove=Object.assign(make('button','Remove storefront cover'),{type:'button'});
    const submit=Object.assign(make('button','Save draft'),{type:'submit'});
    const here=()=>target.contains(form)&&currentView()===view;
    const status=make('p');status.setAttribute('role','status');
    const order=make('ol');const sections=[...draft.sections];
    logo.after(removeLogo);cover.after(remove);branding.append(make('h3','Shop section order'),order);
    form.append(make('h3','Storefront layout preview'),make('p','This small preview shows your layout. Use Preview shop to open every page and try Phone, Tablet or Desktop.'));
    const visual=make('div');visual.className='card';
    const actions=make('div');actions.className='market-preview-tabs';
    const back=button('Back to storefront');
    back.onclick=()=>{if(!here())return;if(dismissForm)dismissForm();else go('#market-shop='+view);};
    const previewShop=button('Preview shop');
    previewShop.onclick=()=>{
      if(!here()||reading||editingPage!==null)return;
      const draftDialog=make('dialog');draftDialog.className='market-preview-dialog market-device-preview';
      draftDialog.setAttribute('aria-label','Preview shop');
      const toolbar=make('div');toolbar.className='market-preview-tabs market-preview-toolbar';
      const sizes=make('div');sizes.className='market-preview-tabs';sizes.setAttribute('role','group');sizes.setAttribute('aria-label','Preview device');
      const exit=button('Back to Design Studio');exit.onclick=()=>draftDialog.close();
      const scroller=make('div');scroller.className='market-preview-scroller';scroller.tabIndex=0;
      scroller.setAttribute('role','region');scroller.setAttribute('aria-label','Scrollable storefront preview');
      const preview=make('div');preview.className='market-preview-device';scroller.append(preview);
      const hint=make('p');hint.setAttribute('role','status');
      const devices=[];
      const choose=(name,pixels)=>{
        preview.dataset.previewDevice=name.toLowerCase();
        for(const key of devices)key.setAttribute('aria-pressed',String(key.textContent===name));
        hint.textContent=name+' · '+pixels+' px. Scroll inside the preview if it’s wider than your screen.';
      };
      for(const [name,pixels] of [['Phone',390],['Tablet',768],['Desktop',1200]]){
        const key=button(name);key.onclick=()=>choose(name,pixels);devices.push(key);sizes.append(key);
      }
      toolbar.append(sizes,exit);
      draftDialog.append(make('h3','Preview shop'),make('p','Try your draft menu and approved sample listings. Nothing is saved or published here.'),toolbar,hint,scroller);
      page.append(draftDialog);
      const design=values();design.name=design.name.trim()||'Your storefront';
      design.pages=design.pages.map(marketCopyPage);
      const root='#market-shop='+view;
      let where=root;
      function show(hash,origin=where){
        if(!here()||!draftDialog.open)return;
        if(typeof hash!=='string')return;
        const next=sampleMarketRoute(hash);
        const hasItem=next?.kind==='listing'&&state.shopItems(view,result,view).some(row=>row.id===next.id);
        if(!hasItem&&(next?.kind!=='list'||next.shop!==view))return;
        where=hash;
        const current=hasItem?{kind:'list',shop:view,saved:false,previewId:next.id,previewBack:origin}:next;
        const focus=renderSampleMarket(preview,state,result,current,{view,currentView,go:()=>{},shopDraft:design});
        if(origin!==hash)(focus??preview.querySelector('h2'))?.focus();
      }
      // Shop links stay in the overlay. Only the fixed platform badge opens
      // the public Chatternet address in a separate tab.
      const isPlatformHome=a=>a?.classList.contains('market-platform-footer-link')&&a.href===marketLandingURL;
      preview.addEventListener('click',e=>{
        const a=e.target.closest('a');if(!a||isPlatformHome(a))return;
        e.preventDefault();show(a.dataset.previewRoute);
      });
      preview.addEventListener('auxclick',e=>{const a=e.target.closest('a');if(a&&!isPlatformHome(a))e.preventDefault();});
      draftDialog.addEventListener('close',()=>{
        draftDialog.remove();if(here())previewShop.focus();
      },{once:true});
      draftDialog.showModal();const initial=doc.documentElement.clientWidth<600?0:doc.documentElement.clientWidth<1000?1:2;devices[initial].click();show(root);devices[initial].focus();
    };
    actions.append(previewShop,submit,back);form.append(visual,status,actions);
    function refreshPages(focusId=null){
      pageSummary.textContent=pages.length+' '+(pages.length===1?'shop page':'shop pages');
      pageRows.replaceChildren();
      let focus;
      for(const entry of pages){
        const row=make('li'),edit=button('Edit '+entry.label);
        edit.onclick=()=>openPage(entry);edit.disabled=editingPage!==null;row.append(edit);pageRows.append(row);
        if(entry.id===focusId)focus=edit;
      }
      addPage.disabled=editingPage!==null||pages.length>=marketPageLimit;refreshMenu();
      if(focusId){pageManager.open=true;(focus??pageSummary).focus();}
    }
    function refreshMenu(activeId=null,activeStep=0){
      menuOrder.replaceChildren(make('li','Shop listings (always first)'));
      for(const [at,entry] of pages.entries()){
        const row=make('li'),choice=Object.assign(make('input'),{type:'checkbox',checked:entry.inMenu!==false,disabled:editingPage!==null});
        const label=make('label');label.append(choice,doc.createTextNode(' Show '+entry.label+' in menu'));row.append(label);
        choice.onchange=()=>{if(here()&&editingPage===null){entry.inMenu=choice.checked;draw();}};
        const controls=make('div');controls.className='market-preview-tabs';
        let focus;
        for(const [step,direction] of [[-1,'up'],[1,'down']]){
          const move=button('Move '+entry.label+' '+direction);
          move.disabled=editingPage!==null||!pages[at+step];
          move.onclick=()=>{if(!here()||editingPage!==null||!pages[at+step])return;[pages[at],pages[at+step]]=[pages[at+step],pages[at]];refreshMenu(entry.id,step);draw();};
          if(step===activeStep&&!move.disabled)focus=move;controls.append(move);
        }
        row.append(controls);menuOrder.append(row);
        if(entry.id===activeId)(focus??choice).focus();
      }
    }
    function drawGallery(key=null){
      galleryPanel.hidden=!gallery.checked;
      galleryChoices.replaceChildren();galleryOrder.replaceChildren();
      galleryChoices.hidden=galleryOrder.hidden=galleryMode.value!=='picked';
      if(galleryPanel.hidden||galleryChoices.hidden)return;
      const rows=state.shopItems(view,result,view);
      const byId=new Map(rows.map(row=>[row.id,row]));
      selectedGallery=selectedGallery.filter(id=>byId.has(id));
      if(!rows.length)galleryChoices.append(make('p','No eligible listings to choose yet.'));
      else galleryChoices.append(make('p','Choose up to '+marketPagePickLimit+' of this shop’s approved listings.'));
      let focus;
      for(const row of rows){
        const label=make('label');
        const choice=Object.assign(make('input'),{type:'checkbox',checked:selectedGallery.includes(row.id)});
        choice.disabled=!choice.checked&&selectedGallery.length>=marketPagePickLimit;
        choice.onchange=()=>{
          if(!here()||editingPage===null)return;
          if(choice.checked){if(!selectedGallery.includes(row.id)&&selectedGallery.length<marketPagePickLimit)selectedGallery.push(row.id);}
          else selectedGallery=selectedGallery.filter(id=>id!==row.id);
          drawGallery(row.id);
        };
        label.append(choice,doc.createTextNode(' Include '+row.name));galleryChoices.append(label,make('br'));
        if(key===row.id)focus=choice;
      }
      for(const [i,id] of selectedGallery.entries()){
        const name=byId.get(id).name,row=make('li',name+' '),controls=make('div');controls.className='market-preview-tabs';
        for(const [step,word] of [[-1,'up'],[1,'down']]){
          const move=button('Move '+name+' '+word);move.disabled=!selectedGallery[i+step];
          move.onclick=()=>{
            if(!here()||editingPage===null||!selectedGallery[i+step])return;
            [selectedGallery[i],selectedGallery[i+step]]=[selectedGallery[i+step],selectedGallery[i]];drawGallery(id);
          };
          controls.append(move);
        }
        row.append(controls);galleryOrder.append(row);
      }
      focus?.focus();
    }
    function drawBlocks(index=-1){
      blockRows.replaceChildren();
      addDivider.disabled=addUpdate.disabled=pageBlocks.length>=marketPageBlockLimit;
      for(const [i,block] of pageBlocks.entries()){
        const row=make('li'),controls=make('div');row.tabIndex=-1;row.className='profile-builder-field';
        controls.className='market-preview-tabs';
        const label=marketPageBlockNames[block.kind]+' '+(i+1);
        row.append(make('strong',label));
        if(block.kind==='update'){
          const title=Object.assign(make('input'),{id:'shop-update-title-'+i,maxLength:60,value:block.title});
          const text=Object.assign(make('textarea'),{id:'shop-update-text-'+i,maxLength:400,rows:3,value:block.text});
          title.oninput=()=>{block.title=title.value;};text.oninput=()=>{block.text=text.value;};
          row.append(Object.assign(make('label','Update '+(i+1)+' title (optional)'),{htmlFor:title.id}),title,
            Object.assign(make('label','Update '+(i+1)+' text'),{htmlFor:text.id}),text);
        }
        for(const [step,word] of [[-1,'up'],[1,'down']]){
          const move=button('Move '+label+' '+word);move.disabled=!pageBlocks[i+step];
          move.onclick=()=>{
            if(!here()||editingPage===null||!pageBlocks[i+step])return;
            [pageBlocks[i],pageBlocks[i+step]]=[pageBlocks[i+step],pageBlocks[i]];drawBlocks(i+step);
          };
          controls.append(move);
        }
        const remove=button('Remove '+label);remove.onclick=()=>{
          if(!here()||editingPage===null)return;
          pageBlocks.splice(i,1);drawBlocks(Math.min(i,pageBlocks.length-1));if(!pageBlocks.length)addDivider.focus();
        };
        controls.append(remove);row.append(controls);blockRows.append(row);
        if(index===i)(row.querySelector('input')??row).focus();
      }
    }
    function addBlock(kind){
      if(!here()||editingPage===null||pageBlocks.length>=marketPageBlockLimit)return;
      pageBlocks.push(kind==='divider'?{kind}:{kind,title:'',text:''});
      drawBlocks(pageBlocks.length-1);
    }
    addDivider.onclick=()=>addBlock('divider');addUpdate.onclick=()=>addBlock('update');
    gallery.onchange=galleryMode.onchange=()=>drawGallery();
    function openPage(entry){
      if(!here()||editingPage!==null||(!entry&&pages.length>=marketPageLimit))return;
      editingPage=entry?.id??'new';
      pageLegend.textContent=entry?'Edit shop page':'Add page to shop';
      pageLabel.value=entry?.label??'';pageTitle.value=entry?.title??'';pageBody.value=entry?.body??'';
      pageType.value=entry?.type??'standard';gallery.checked=entry?.gallery??false;listingsToggle.checked=entry?.listings??false;
      galleryMode.value=entry?.galleryMode??'all';selectedGallery=[...(entry?.galleryIds??[])];pageBlocks=(entry?.pageBlocks??[]).map(block=>({...block}));
      drawGallery();drawBlocks();
      pageNote.textContent='';applyPage.textContent=entry?'Apply page changes':'Add page';applyPage.ariaLabel=applyPage.textContent;removePage.hidden=!entry;
      pageDetail.hidden=false;addPage.setAttribute('aria-expanded','true');submit.disabled=previewShop.disabled=true;
      refreshPages();pageLabel.focus();
    }
    function closePage(focusId=null){
      editingPage=null;pageDetail.hidden=true;addPage.setAttribute('aria-expanded','false');submit.disabled=previewShop.disabled=reading;
      refreshPages(focusId);draw();if(!focusId)(addPage.disabled?pageSummary:addPage).focus();
    }
    addPage.onclick=()=>openPage(null);
    pageType.onchange=()=>{
      gallery.checked=pageType.value==='gallery';listingsToggle.checked=pageType.value==='listings';drawGallery();
    };
    cancelPage.onclick=()=>{if(here()&&editingPage)closePage(editingPage==='new'?null:editingPage);};
    removePage.onclick=()=>{
      if(!here()||!editingPage||editingPage==='new')return;
      const at=pages.findIndex(entry=>entry.id===editingPage);if(at<0)return;
      pages.splice(at,1);closePage(pages[Math.min(at,pages.length-1)]?.id??null);
      status.textContent='Page removed from this draft. Save draft to keep the change.';
    };
    applyPage.onclick=()=>{
      if(!here()||!editingPage)return;
      const label=pageLabel.value.trim(),heading=pageTitle.value.trim(),body=pageBody.value.trim();
      if(!label||!heading){pageNote.textContent='Enter a page name and title.';(label?pageTitle:pageLabel).focus();return;}
      if(label.toLowerCase()==='shop listings'||pages.some(entry=>entry.id!==editingPage&&entry.label.toLowerCase()===label.toLowerCase())){
        pageNote.textContent='Choose a different page name. That one is already in the menu.';pageLabel.focus();return;
      }
      if(!Object.hasOwn(marketPageTypes,pageType.value))return;
      const i=pages.findIndex(entry=>entry.id===editingPage);
      const id=i<0?(nextPage===1?'custom':'custom-'+nextPage):editingPage;
      const content=marketPageContent({galleryMode:galleryMode.value,galleryIds:selectedGallery,pageBlocks},
        new Set(state.shopItems(view,result,view).map(row=>row.id)));
      if(!content){
        pageNote.textContent='Add text to each Shop update before saving the page.';
        blockRows.querySelector('textarea')?.focus();return;
      }
      const entry={id,label,title:heading,body,type:pageType.value,gallery:gallery.checked,listings:listingsToggle.checked,inMenu:i>=0?pages[i].inMenu!==false:true,...content};
      if(i<0){if(pages.length>=marketPageLimit)return;pages.push(entry);nextPage++;}else pages[i]=entry;
      closePage(id);status.textContent='Page updated in your draft. Save draft to keep it.';
    };
    const values=()=>({name:title.value,about:about.value,headerAlign:headerAlign.value,footerText:footerText.value,layout:layout.value,accent:accent.value,background:background.value,
      cover:coverImage,logo:logoImage,palette:{...palette},menuAlign:menuAlign.value,menuPlacement:menuPlacement.value,menuText:menuText.value,menuStyle:menuStyle.value,featured:featured.value,sections:[...sections],pages,nextPage});
    function draw(){
      syncSwatches();const design=values();visual.replaceChildren();appearance(visual,design);
      storeHero(visual,{...design,name:design.name.trim()||'Your storefront'});
      const picked=listings.find(row=>row.id===design.featured);
      if(picked)visual.append(make('p','Featured: '+picked.name));
      const sampleItems=make('div');sampleItems.className='market-store-list';
      for(const row of [...listings].sort((a,b)=>Number(b.id===design.featured)-Number(a.id===design.featured)).slice(0,3)){
        const tile=make('article');tile.className='card';tile.append(make('h3',row.name),make('p',row.price));
        if(row.images[0])tile.append(imageFor(row.images[0],true));sampleItems.append(tile);
      }
      if(!listings.length)sampleItems.append(make('p','No approved listings yet.'));
      const exampleMenu=make('div');exampleMenu.className='market-preview-tabs market-store-menu';
      const menuItems=make('div');menuItems.className='market-store-menu-row';
      for(const name of ['Shop listings',...pages.filter(entry=>entry.inMenu!==false).slice(0,5).map(entry=>entry.label)])menuItems.append(make('span',name));
      menuItems.firstElementChild?.setAttribute('aria-current','page');
      exampleMenu.append(menuItems);storeMenuFrame(visual,exampleMenu,design,true).append(sampleItems);storeFooter(visual,design);remove.hidden=!coverImage;removeLogo.hidden=!logoImage;
    }
    function drawOrder(focus=null,dir=0){
      order.replaceChildren();
      for(const [i,name] of sections.entries()){
        const item=make('li',name+' ');
        for(const [step,caption] of [[-1,'up'],[1,'down']]){
          const b=Object.assign(make('button','Move '+name+' '+caption),{type:'button',disabled:!sections[i+step]});
          b.onclick=()=>{if(!here())return;[sections[i],sections[i+step]]=[sections[i+step],sections[i]];drawOrder(name,step);draw();};
          item.append(b);
          if(focus===name&&dir===step&&!b.disabled)queueMicrotask(()=>b.focus());
        }
        order.append(item);
      }
      if(!sections.length)order.append(make('li','Add shop sections to approved listings first.'));
    }
    for(const input of [title,about,accent,background,footerText])input.oninput=draw;
    for(const input of [headerAlign,layout,accent,background,featured,menuPlacement,menuAlign,menuText,menuStyle])input.onchange=draw;
    remove.onclick=()=>{if(here()&&!reading){coverImage=null;draw();cover.focus();}};
    removeLogo.onclick=()=>{if(here()&&!reading){logoImage=null;draw();logo.focus();}};
    function imagePicker(control,isLogo){
      control.onchange=async()=>{
        const file=control.files?.[0];if(!file||!here()||reading)return;
        reading=submit.disabled=previewShop.disabled=cover.disabled=logo.disabled=true;
        try{
          const image=await readBlogImage(file);if(!here())return;
          if(!image){status.textContent='Use a PNG, JPG or WebP up to 2 MB.';return;}
          const probe=make('img');probe.src=image.src;await probe.decode();if(!here())return;
          if(isLogo)logoImage={...image,alt:''};else coverImage={...image,alt:'Storefront cover'};
          draw();status.textContent=(isLogo?'Logo':'Cover')+' ready in this tab. Nothing was uploaded.';
        }catch{if(here())status.textContent='That image could not be opened.';}
        finally{if(here()){reading=cover.disabled=logo.disabled=false;submit.disabled=previewShop.disabled=editingPage!==null;control.value='';}}
      };
    }
    imagePicker(cover,false);imagePicker(logo,true);
    form.onsubmit=event=>{
      event.preventDefault();if(!here()||reading)return;
      if(editingPage!==null){applyPage.click();return;}
      if(state.saveShop(view,result,route.shop,values()))go('#market-shop='+view);
      else status.textContent='Check your shop name and make sure the featured item is still approved.';
    };
    if(dismissForm)actions.append(cancelForm('#market-shop='+view));
    page.append(form);target.replaceChildren(page);refreshPages();drawOrder();draw();return;
  }
  if(route.kind==='edit'){
    const initial=route.id?state.list(view,result).find(row=>row.id===route.id&&row.own&&!['Archived','Hidden by admin'].includes(row.review)&&!row.sold):null;
    page.append(heading(initial?'Edit listing':'Create listing'));if(!dismissForm)page.append(tab);
    if(route.id&&!initial){
      page.append(make('p','This listing cannot be edited in this view.'),link('Back to Chattermarket','#market'));
      target.replaceChildren(page);return;
    }
    const form=make('form');form.setAttribute('aria-label','Create or edit sample listing');
    const label=(text,id)=>Object.assign(make('label',text),{htmlFor:id});
    const name=Object.assign(make('input'),{id:'market-listing-name',required:true,maxLength:80,value:initial?.name??''});
    const amount=Object.assign(make('input'),{id:'market-listing-price',required:true,inputMode:'decimal',maxLength:8,value:initial?.amount??''});
    const currency=Object.assign(make('select'),{id:'market-listing-currency',required:true});
    for(const [code,title] of Object.entries(marketCurrencies))currency.add(new Option(code+' · '+title,code));
    currency.value=initial?.currency??'GBP';
    const priceLabel=label('Example price ('+marketCurrencyLabels[currency.value]+')',amount.id);
    const selectField=(id,options,value)=>{
      const control=Object.assign(make('select'),{id});for(const [key,title] of Object.entries(options))control.add(new Option(title,key));
      control.value=value;return control;
    };
    const inputField=(id,value='',type='text',max=20)=>Object.assign(make('input'),{id,type,maxLength:max,value});
    const saleFormat=selectField('market-sale-format',{fixed:'Buy It Now',auction:'Auction'},initial?.saleFormat??'fixed');
    const duration=selectField('market-duration',Object.fromEntries(marketDurations.map(days=>[days,days+(days===1?' day':' days')])),String(initial?.duration??30));
    const starts=inputField('market-starts',initial?.starts?.slice(0,16)??'','datetime-local');
    const buyNow=inputField('market-auction-bin',initial?.buyNow??'');
    const basis=selectField('market-sale-basis',{each:'By item',weight:'Fixed-weight pack'},initial?.saleBasis??'each');
    const unitChoices={g:'Grams (g)',kg:'Kilograms (kg)',lb:'Pounds (lb)'};
    const netWeight=inputField('market-net-weight',initial?.netWeightValue??initial?.netWeight??'');
    const packedWeight=inputField('market-packed-weight',initial?.packedWeightValue??initial?.packedWeight??'');
    const netUnit=selectField('market-net-unit',unitChoices,initial?.netWeightUnit??'g');
    const packedUnit=selectField('market-packed-unit',unitChoices,initial?.packedWeightUnit??'g');
    netWeight.inputMode=packedWeight.inputMode='decimal';
    const stock=inputField('market-stock',initial?.stock??'');
    const condition=selectField('market-condition',marketConditions,initial?.condition??'');
    const defects=inputField('market-defects',initial?.defects??'','text',250);
    const delivery=selectField('market-delivery',marketDeliveries,initial?.delivery??'');
    const fieldLine=(title,control)=>{const line=make('div');line.append(label(title,control.id),control);return line;};
    const buyNowLine=fieldLine('Buy It Now price (optional)',buyNow);
    const weightLine=(caption,control,unit)=>{
      const line=make('div');line.className='market-weight-line';
      line.append(fieldLine(caption,control),fieldLine(caption+' unit',unit));return line;
    };
    const netLine=weightLine('Net weight per pack',netWeight,netUnit);
    const stockLine=fieldLine('Stock count (optional)',stock);
    const setup=make('fieldset');setup.className='sample-market-required';
    const setupNote=make('p');setupNote.setAttribute('role','status');
    setup.append(make('legend','Sale and item details'),fieldLine('Sale format',saleFormat),fieldLine('Listing duration',duration),
      fieldLine('Start date and time (UTC, optional)',starts),buyNowLine,fieldLine('Sell by',basis),netLine,
      weightLine('Packed shipping weight (optional)',packedWeight,packedUnit),stockLine,fieldLine('Condition',condition),
      fieldLine('Faults or missing items (optional)',defects),fieldLine('Delivery or collection',delivery),setupNote);
    const category=Object.assign(make('select'),{id:'market-listing-category',required:true});
    for(const label of marketCategories)category.add(new Option(label,label));
    if(initial)category.value=initial.category;
    const shopSection=Object.assign(make('input'),{id:'market-shop-section',maxLength:45,value:initial?.shopSection??'',placeholder:'For example: Cables and adapters'});
    const desc=Object.assign(make('textarea'),{id:'market-listing-description',required:true,rows:5,maxLength:600,value:initial?.description??''});
    const file=Object.assign(make('input'),{id:'market-listing-photos',type:'file',multiple:true,accept:'image/png,image/jpeg,image/webp'});
    const checkout=make('fieldset');checkout.className='sample-market-required';
    checkout.append(make('legend','Checkout and seller policies'),make('p','This listing uses the policies and sample payment preference in Seller Settings. Nothing is connected or payable in the preview.'));
    if(!dismissForm)checkout.append(link('Open Seller Settings','#market-seller-settings'));
    const photos=make('div');
    const submit=Object.assign(make('button','Save private listing'),{type:'submit',className:'primary'});
    let imageDraft=initial?.images??[],reading=false,optionReading=0,samplePhotoControl=null;
    const here=()=>target.contains(form)&&currentView()===view;
    let optionID=0;
    const variants=(initial?.options??[]).map(row=>({...row,id:++optionID}));
    const optionSet=make('fieldset');optionSet.className='sample-market-required';
    optionSet.append(make('legend','Item options'),make('p','Add options like USB cable and HDMI cable. Each can have its own price, availability and one photo. These photos don’t count towards the five showcase photos.'));
    const optionList=make('div');
    const addOption=Object.assign(make('button','Add option'),{type:'button'});
    optionSet.append(optionList,addOption);
    function optionControls(){
      submit.disabled=reading||optionReading>0;addOption.disabled=optionReading>0||variants.length>=maxListingOptions;
      if(samplePhotoControl)samplePhotoControl.disabled=reading||imageDraft.length>=maxListingPhotos||imageDraft.some(isSamplePhoto);
    }
    function isSamplePhoto(photo){return Object.values(sampleListingArt).some(sample=>photo.src===sample.src);}
    function drawOptions(focusID=null){
      optionList.replaceChildren();optionControls();
      if(!variants.length)optionList.append(make('p','No options added.'));
      variants.forEach((row,index)=>{
        const n=index+1,article=make('div');article.className='market-option-edit card';
        const input=Object.assign(make('input'),{id:'market-option-name-'+row.id,maxLength:50,required:true,value:row.name??'',placeholder:'e.g. USB cable'});
        const price=Object.assign(make('input'),{id:'market-option-price-'+row.id,inputMode:'decimal',maxLength:8,value:row.amount??''});
        const pick=Object.assign(make('input'),{id:'market-option-photo-'+row.id,type:'file',accept:'image/png,image/jpeg,image/webp'});
        const optionNet=inputField('market-option-weight-'+row.id,row.netWeightValue??row.netWeight??'');
        optionNet.inputMode='decimal';
        const optionNetUnit=selectField('market-option-unit-'+row.id,unitChoices,row.netWeightUnit??'g');
        optionNet.oninput=()=>{row.netWeight=optionNet.value;row.netWeightValue=optionNet.value;};
        optionNetUnit.onchange=()=>{row.netWeightUnit=optionNetUnit.value;};
        const optionStock=inputField('market-option-stock-'+row.id,row.stock??'');
        optionStock.oninput=()=>{row.stock=optionStock.value;};
        const optionNetLine=weightLine('Option '+n+' net weight',optionNet,optionNetUnit);
        optionNetLine.hidden=basis.value!=='weight';
        const available=Object.assign(make('input'),{id:'market-option-available-'+row.id,type:'checkbox',checked:row.available!==false});
        available.onchange=()=>{row.available=available.checked;};
        input.oninput=()=>{row.name=input.value;};price.oninput=()=>{row.amount=price.value;};
        const photo=make('div');
        function show(){
          photo.replaceChildren();
          if(!row.photo)return;
          const drop=Object.assign(make('button','Remove option '+n+' photo'),{type:'button'});
          drop.onclick=()=>{if(here()&&article.isConnected){row.photo=null;show();pick.focus();}};
          photo.append(imageFor({...row.photo,alt:'Photo for option '+n},true),drop);
        }
        pick.onchange=async()=>{
          const file=pick.files?.[0];if(!here()||!article.isConnected||!file)return;
          pick.disabled=true;optionReading++;optionControls();
          try{
            const img=await readBlogImage(file);
            if(!here()||!article.isConnected)return;
            if(!img){status.textContent='Use a valid PNG, JPG or WebP option photo up to 2 MB.';return;}
            const probe=make('img');probe.src=img.src;await probe.decode();
            if(!here()||!article.isConnected)return;
            row.photo=img;show();status.textContent='Option photo ready. Nothing was uploaded.';
          }catch{if(here())status.textContent='This option photo could not be opened.';}
          finally{optionReading--;if(here()){pick.disabled=false;pick.value='';optionControls();}}
        };
        const remove=Object.assign(make('button','Remove option '+n),{type:'button'});
        remove.onclick=()=>{if(here()&&article.isConnected&&!optionReading){variants.splice(index,1);drawOptions();addOption.focus();}};
        article.append(label('Option '+n+' name',input.id),input,label('Option '+n+' price ('+marketCurrencyLabels[currency.value]+', optional)',price.id),price,label('Option '+n+' photo',pick.id),pick,photo,optionNetLine,fieldLine('Option '+n+' stock (optional)',optionStock),available,label('Option '+n+' available',available.id),remove);
        optionList.append(article);if(row.id===focusID)input.focus();show();
      });
    }
    addOption.onclick=()=>{
      if(!here()||optionReading||variants.length>=maxListingOptions)return;
      const row={id:++optionID,name:'',amount:'',photo:null,available:true};variants.push(row);drawOptions(row.id);
    };
    function drawPhotos(){
      optionControls();
      photos.replaceChildren(make('p',imageDraft.length+' of '+maxListingPhotos+' photos'));
      imageDraft.forEach((photo,index)=>{
        const row=make('div');
        const remove=Object.assign(make('button','Remove photo '+(index+1)),{type:'button'});
        const alt=Object.assign(make('input'),{maxLength:160,placeholder:'Describe photo '+(index+1)+' (optional)',value:photo.alt??''});
        alt.setAttribute('aria-label',alt.placeholder);
        alt.oninput=()=>{photo.alt=alt.value;};
        remove.onclick=()=>{if(here()&&!reading){imageDraft.splice(index,1);drawPhotos();file.focus();}};
        row.append(imageFor({...photo,alt:photo.alt||'Selected photo '+(index+1)},true),alt,remove);
        photos.append(row);
      });
    }
    file.onchange=async()=>{
      if(!here()||reading)return;
      const chosen=[...file.files];
      if(chosen.length+imageDraft.length>maxListingPhotos){
        file.value='';status.textContent='A listing can have up to five photos. Remove one or choose fewer.';return;
      }
      reading=file.disabled=true;optionControls();
      let rejected=0;
      try{
        for(const selected of chosen){
          try{
            const image=await readBlogImage(selected);
            if(!here())return;
            if(!image){rejected++;continue;}
            const probe=make('img');probe.src=image.src;await probe.decode();
            if(!here())return;
            imageDraft.push(image);
          }catch{rejected++;}
        }
      }finally{
        if(here()){
          reading=file.disabled=false;optionControls();file.value='';drawPhotos();
          status.textContent=rejected?'Only valid PNG, JPG or WebP images up to 2 MB were added.':'Photos ready. Nothing was uploaded.';
        }
      }
    };
    function updateSaleForm(){
      const auction=saleFormat.value==='auction';
      buyNowLine.hidden=!auction;stockLine.hidden=auction;netLine.hidden=basis.value!=='weight';optionSet.hidden=auction;
      priceLabel.textContent=(auction?'Starting bid (':'Example price (')+marketCurrencyLabels[currency.value]+')';
      setupNote.textContent=auction?'One lot per auction. A blank start means it starts after sample approval. There is no bidding or payment in this preview.':
        'A blank start means it starts after sample approval. Net pack weight describes what the buyer gets; packed weight is for postage only.';
    }
    saleFormat.onchange=updateSaleForm;
    basis.onchange=()=>{updateSaleForm();drawOptions();};
    currency.onchange=()=>{
      updateSaleForm();
      for(const [index,row] of variants.entries()){
        const optionLabel=optionList.querySelector('label[for="market-option-price-'+row.id+'"]');
        if(optionLabel)optionLabel.textContent='Option '+(index+1)+' price ('+marketCurrencyLabels[currency.value]+', optional)';
      }
      status.textContent='All prices use '+currency.value+'. Amounts have not been converted.';
    };
    form.onsubmit=e=>{
      e.preventDefault();if(!here()||reading||optionReading)return;
      const auction=saleFormat.value==='auction';
      if(auction&&variants.length){status.textContent='An auction is one lot. Switch back to Buy It Now and remove item options before saving it as an auction.';return;}
      const options=variants.map(({key,name,amount,photo,available,netWeight,netWeightValue,netWeightUnit,stock})=>({key,name,amount,photo,available,netWeight:netWeightValue??netWeight,netWeightUnit,stock}));
      const saleInput={saleFormat:saleFormat.value,saleBasis:basis.value,duration:duration.value,starts:starts.value,buyNow:buyNow.value,
        netWeight:netWeight.value,netWeightUnit:netUnit.value,packedWeight:packedWeight.value,packedWeightUnit:packedUnit.value,condition:condition.value,defects:defects.value,delivery:delivery.value,stock:auction?'':stock.value};
      if(!marketSaleDetails(saleInput,currency.value,amount.value.trim())){
        status.textContent='Check weights, dates and stock. The optional Buy It Now price must be higher than the starting bid.';return;
      }
      let nextDraft=0;
      if(!marketPriceValid(amount.value.trim(),currency.value)){status.textContent=currency.value==='JPY'?'Enter a whole positive yen amount.':'Enter a positive listing price with up to two decimal places.';return;}
      if(!marketOptionRows(options,initial?.options??[],()=> 'draft-option-'+(++nextDraft),currency.value,basis.value)){status.textContent='Give each option a unique name, a valid price or blank, and its net weight if selling packs.';return;}
      const savedId=state.store(view,result,{...saleInput,name:name.value,description:desc.value,amount:amount.value,currency:currency.value,category:category.value,images:imageDraft,options,shopSection:shopSection.value},route.id);
      if(!savedId){status.textContent='Check the name, price and description, or refresh if this preview is full.';return;}
      go('#market-mine&saved='+savedId);
    };
    if(!initial){
      const sample=button('Use sample listing');
      const sampleStatus=make('p');sampleStatus.setAttribute('role','status');
      sample.onclick=()=>{
        if(!here()||reading||optionReading)return;
        const fill=(field,value)=>{if(!field.value.trim())field.value=value;};
        const byWeight=basis.value==='weight';
        fill(name,byWeight?'Sample craft paper pack':'Sample garden notebook');
        fill(amount,currency.value==='JPY'?'1200':'12');
        fill(desc,byWeight?'Fictional pack of craft paper, for testing the listing form only. No real sale.':
          'Fictional notebook with blank pages for garden notes. This is a sample listing, not a real sale.');
        if(byWeight)fill(netWeight,netUnit.value==='g'?'250':netUnit.value==='kg'?'0.25':'0.5');
        if(saleFormat.value==='fixed')fill(stock,'1');
        fill(condition,'new');fill(delivery,'pickup');
        sampleStatus.textContent='Sample details filled. Existing entries were kept. Nothing has been saved.';
      };
      const sampleActions=make('div');sampleActions.className='market-preview-tabs';
      samplePhotoControl=button('Add sample photo');
      samplePhotoControl.onclick=()=>{
        if(!here()||samplePhotoControl.disabled)return;
        const illustration=sampleListingArt[basis.value==='weight'?'paper':'notebook'];
        imageDraft.push({...illustration});drawPhotos();
        sampleStatus.textContent='Fictional illustration added. Nothing was uploaded or saved.';
        photos.querySelectorAll('button')[imageDraft.length-1]?.focus();
      };
      sampleActions.append(sample,samplePhotoControl,sampleStatus);form.append(sampleActions);
    }
    const adultPlaceholder=make('div');
    adultPlaceholder.className='profile-builder-field';
    const adult=Object.assign(make('input'),{id:'market-listing-adult-placeholder',type:'checkbox',disabled:true});
    const adultLabel=label('Adult content (18+) — unavailable',adult.id);
    const adultNote=Object.assign(make('p','Adult listings are not allowed while this option is off. This is a placeholder for future age checks and moderation.'),{id:'market-listing-adult-note'});
    adult.setAttribute('aria-describedby',adultNote.id);
    adultLabel.prepend(adult);
    adultPlaceholder.append(adultLabel,adultNote);
    form.append(label('Listing name',name.id),name,label('Currency',currency.id),currency,priceLabel,amount,label('Category',category.id),category,adultPlaceholder,label('Section in your shop (optional)',shopSection.id),shopSection,
      label('Description',desc.id),desc,setup,checkout,optionSet,label('Listing photos',file.id),file,
      make('p','Up to five PNG, JPG or WebP photos, 2 MB each. Nothing uploads.'),photos,submit,status,cancelForm(route.mine&&initial?'#listing='+initial.id+'&from=mine':'#market'));
    page.append(make('p','Only you can see this sample listing in this tab. Nothing is offered for sale.'),form);
    updateSaleForm();drawPhotos();drawOptions();
  }else if(route.kind==='listing'){
    const item=state.list(view,result).find(row=>row.id===route.id&&(!route.saved||row.saved)&&(!route.mine||row.own));
    const title=heading(item?.name??'Listing unavailable');
    if(item){
      const origin=route.mine?'&from=mine':route.saved?'&from=saved':'';
      const selected=item.options.find(option=>option.key===route.option);
      const optionLink=key=>'#listing='+item.id+(key?'&option='+key:'') + origin;
      const trading=(!item.window||item.window==='open')&&!item.sold&&(item.options.length>0||item.stock!==0);
      const optionDisplay=!item.sold&&item.window!=='ended';
      const available=Boolean(trading&&selected&&selected.available!==false&&selected.stock!==0);
      const listingHead=make('header');listingHead.className='market-listing-head';
      const summary=make('div');
      summary.append(title,make('p',(selected?.price??item.price)+' · '+item.category+reviewLabel(item)));
      listingHead.append(summary);
      if(!['Archived','Hidden by admin'].includes(item.review))listingHead.append(saveButton(item,(saved,button)=>{
        button.textContent=saved?'Remove from saved':'Save listing';
        button.setAttribute('aria-label',(saved?'Remove from saved: ':'Save listing: ')+item.name);
      }));
      page.append(listingHead,tab,make('p',item.description),make('p','Listing currency: '+item.currency+' · '+marketCurrencies[item.currency]),make('p','Sample listing. No checkout or real buyer messages are available.'));
      if(item.saleFormat){
        const trade=make('section');trade.className='card';
        trade.append(make('h3',item.saleFormat==='auction'?'Auction':'Buy It Now'));
        if(item.saleFormat==='auction')trade.append(make('p','Starting bid: '+item.price));
        for(const line of marketSaleSummary(item,{includeBuyerFacts:false}))trade.append(make('p',line));
        if(item.opens&&item.closes)trade.append(make('p','Opens '+item.opens.slice(0,16).replace('T',' ')+' UTC · Ends '+item.closes.slice(0,16).replace('T',' ')+' UTC'));
        if(item.window==='scheduled')trade.append(make('p','Scheduled · not open yet.'));
        if(item.window==='ended')trade.append(make('p','Listing ended.'));
        if(item.saleFormat==='auction')trade.append(make('p','Auction preview only. No bids or Buy It Now payments are accepted.'));
        page.append(trade);
      }
      if(item.options.length||route.option){
        const options=make('section');options.className='card market-option-selector';options.append(make('h3','Item options'));
        const chooser=make('div');chooser.className='market-option-links';
        for(const option of item.options){
          const entry=link(option.name,optionLink(option.key));
          if(option===selected)entry.setAttribute('aria-current','true');
          const row=make('div');row.append(entry,make('small',!optionDisplay||option.available===false||option.stock===0?'Unavailable':'Available'),make('small',option.photo?'Option photo':'No option photo'));chooser.append(row);
        }
        options.append(chooser);
        if(selected){
          const detail=make('section');detail.className='market-selected-option';
          detail.append(make('h4',selected.name),make('p','Option price: '+(selected.price??item.price)),make('p',optionDisplay&&selected.available!==false&&selected.stock!==0?'This option is available.':'This option is unavailable.'));
          if(selected.netWeight)detail.append(make('p','Net weight: '+marketWeightText(selected.netWeight,selected.netWeightValue,selected.netWeightUnit)+' · '+marketUnitPrice(selected.amount||item.amount,item.currency,selected.netWeight)));
          if(selected.stock!=null)detail.append(make('p','Stock: '+selected.stock+(item.saleBasis==='weight'?' packs':' items')));
          if(selected.photo){
            const photo=make('figure');
            photo.append(imageFor(selected.photo),make('figcaption','Option photo: '+selected.name));
            detail.append(photo);
          }else detail.append(make('p','The seller hasn’t added a photo for this option.'));
          options.append(detail);
        }else options.append(make('p',route.option?'That option is no longer on this listing. Choose another option if available.':'Choose an option to see its price and any option photo.'));
        page.append(options);
      }
      if(!route.option||selected){
        const facts=make('section');facts.className='card';
        const title=make('h3','Buying details');title.id='market-buying-details';
        facts.setAttribute('aria-labelledby',title.id);
        const rows=make('dl');
        const values=[
          ['Condition',item.condition&&marketConditions[item.condition]],
          ...(item.defects?[['Condition details',item.defects]]:[]),
          ['Delivery or collection',item.delivery&&marketDeliveries[item.delivery]],
          ['Seller',marketSeller(item.shop)&&marketShopTitle(item.shop)]
        ];
        for(const [label,value] of values)rows.append(make('dt',label),make('dd',value||'Not provided'));
        facts.append(title,make('p','These details apply to the whole listing.'),rows);
        page.append(facts);
      }
      if(item.checkout){
        const terms=make('section');terms.className='card sample-seller-terms';
        terms.append(make('h3','Seller checkout and policies'),make('p','The seller handles payment and refunds. Nothing is payable in this preview.'));
        const seen=new Set(),policies=[];
        for(const [title,text,url] of [['Seller agreement',item.checkout.agreement,item.checkout.agreementURL],['Refund policy',item.checkout.refund,item.checkout.refundURL]]){
          const detail=make('details');detail.append(make('summary',title));if(text)detail.append(make('p',text));
          if(url)detail.append(make('p','Seller’s reference (not opened in this preview): '+url));
          policies.push([title,detail]);terms.append(detail);
        }
        if(!item.own&&trading&&item.saleFormat!=='auction'&&(!item.checkout.agreement||!item.checkout.refund))terms.append(make('p','This listing uses a policy link. External policies and checkout cannot be opened or acknowledged in this offline preview.'));
        if(!item.own&&trading&&item.saleFormat!=='auction'&&(item.options.length||route.option)&&!available)terms.append(make('p','Choose an available option before acknowledging these policies.'));
        if(!item.own&&trading&&item.saleFormat!=='auction'&&(!(item.options.length||route.option)||available)&&item.checkout.agreement&&item.checkout.refund){
          const box=Object.assign(make('input'),{type:'checkbox',id:'market-policy-ack',disabled:true});
          const confirm=Object.assign(make('button','Confirm policies (preview only)'),{type:'button',disabled:true});
          const acknowledgement=Object.assign(make('label','I’ve read the seller agreement and refund policy.'),{htmlFor:box.id});
          for(const [title,detail] of policies)detail.ontoggle=()=>{if(detail.open)seen.add(title);box.disabled=seen.size<2;};
          box.onchange=()=>{confirm.disabled=!box.checked||seen.size<2;};
          confirm.onclick=()=>{if(currentView()===view&&target.contains(confirm)&&box.checked&&seen.size===2)status.textContent='Policies acknowledged in this preview. No checkout opened. This does not waive your rights.';};
          terms.append(make('p','Open both policies before acknowledging them.'),box,acknowledgement,confirm);
        }
        page.append(terms);
      }
      if(item.shop&&item.review!=='Archived'&&item.review!=='Hidden by admin')page.append(link(state.shop(view,result,item.shop)?.name??marketShopTitle(item.shop),'#market-shop='+item.shop));
      if(item.images.length){
        page.append(make('h3','Showcase photos'));
        if(selected)page.append(make('p','These photos show the listing as a whole, not just the selected option.'));
        for(const photo of item.images)page.append(imageFor(photo));
      }else if(!item.options.length&&!route.option){
        page.append(make('p','No listing photos added.'));
      }
      if(item.own){
        const buyerPreview=Object.assign(make('button','Preview as buyer'),{type:'button'});
        buyerPreview.setAttribute('aria-pressed','false');
        const controls=make('div'),previewNote=make('p');
        previewNote.hidden=true;previewNote.textContent='Buyer preview. This copy is private and no checkout is enabled.';
        buyerPreview.onclick=()=>{
          if(!target.contains(controls)||currentView()!==view)return;
          controls.hidden=!controls.hidden;previewNote.hidden=!controls.hidden;
          buyerPreview.setAttribute('aria-pressed',String(controls.hidden));
          buyerPreview.textContent=controls.hidden?'Exit buyer preview':'Preview as buyer';
        };
        page.append(buyerPreview,previewNote,controls);
        if(state.canSubmit(view)&&['Draft','Declined'].includes(item.review)&&!item.checkout)controls.append(make('p',item.saleFormat==='auction'?'Add both seller policies before submitting this auction draft for review.':'Add the checkout and both seller policies before submitting this draft for review.'));
        if(state.canSubmit(view)&&['Draft','Declined'].includes(item.review)&&item.checkout){
          const review=Object.assign(make('button','Submit listing for review'),{type:'button'});
          review.onclick=()=>{
            if(currentView()!==view||!target.contains(review)||!state.submit(view,result,item.id))return;
            renderSampleMarket(target,state,result,route,{view,currentView,go,shareListing});
            target.querySelector('h2')?.focus();
          };
          controls.append(review);
        }
        function change(action,name){
          const button=Object.assign(make('button',name),{type:'button'});
          button.onclick=()=>{
            if(currentView()!==view||!target.contains(button)||!state.lifecycle(view,result,item.id,action))return;
            renderSampleMarket(target,state,result,route,{view,currentView,go,shareListing});target.querySelector('h2')?.focus();
          };
          controls.append(button);
        }
        if(item.review==='Approved'&&!item.sold)change('sold','Mark sold');
        if(item.review==='Archived')change('restore','Restore as private draft');
        else if(item.review!=='Hidden by admin')change('archive','Archive listing');
        const remove=Object.assign(make('button','Remove private listing'),{type:'button'});
        remove.onclick=()=>{if(currentView()===view&&target.contains(page)&&state.remove(view,result,item.id))go('#market');};
        if(!['Archived','Hidden by admin'].includes(item.review)&&!item.sold){
          const edit=button('Edit listing');
          edit.onclick=()=>openForm(edit,{kind:'edit',id:item.id,mine:route.mine,saved:false},'Edit listing');
          controls.append(edit);
        }
        controls.append(remove);
      }
      const buyerContact=state.buyerSupport(view,result,item.id);
      if(buyerContact){
        const support=button('Get order help');
        support.onclick=()=>{
          if(currentView()!==view||!target.contains(support)||page.querySelector('dialog[open]'))return;
          const current=state.buyerSupport(view,result,item.id);if(!current)return;
          const d=make('dialog');d.className='market-preview-dialog';d.setAttribute('aria-label','Sample seller support');
          const content=make('section');content.className='card';const close=button('Close support');
          close.onclick=()=>d.close();
          content.append(heading('Sample seller support'),make('p',current.name),make('p',current.email),
            make('p','This is where a buyer would contact the seller about a problem. No dispute is opened and no email is sent in this preview.'),close);
          d.append(content);page.append(d);d.addEventListener('close',()=>{d.remove();if(support.isConnected)support.focus();},{once:true});d.showModal();close.focus();
        };
        page.append(support);
      }
      if(!item.own&&state.canReport(view)){
        const current=state.reportStatus(view,item.id);
        if(current&&current!=='Withdrawn')page.append(make('p','Your listing report: '+current));
        else{
          const form=make('form');
          const label=Object.assign(make('label','Reason for listing report'),{htmlFor:'market-report-reason'});
          const reason=Object.assign(make('select'),{id:'market-report-reason',required:true});
          reason.add(new Option('Choose a reason',''));
          for(const code of marketReportReasons)reason.add(new Option(code,code));
          const button=Object.assign(make('button','Report listing'),{type:'submit'});
          form.append(label,reason,button);
          form.onsubmit=e=>{
            e.preventDefault();
            if(currentView()!==view||!target.contains(form)||!state.report(view,result,item.id,reason.value))return;
            form.replaceWith(make('p','Your listing report: Pending'));
            status.textContent='Sent to the sample admin queue. This is not a payment dispute.';
          };
          page.append(form);
        }
      }
      const share=shareListing(doc,item);if(share)page.append(share);
      page.append(status);
    }else page.append(title,tab,make('p','This listing isn’t available in this preview.'));
    page.append(link(route.mine?'Back to My listings':route.saved?'Back to Saved listings':'Back to Chattermarket',route.mine?'#market-mine':route.saved?'#market-saved':'#market'));
  }else{
    const design=route.shop?(shopDraft??state.shop(view,result,route.shop)):null;
    if(route.shop&&!design){
      page.append(heading('Storefront unavailable'),link('Back to Chattermarket','#market'));target.replaceChildren(page);return;
    }
    if(design){
      appearance(page,design);storeHero(page,design);
    }else page.append(heading(route.mine?'My listings':route.saved?'Saved listings':'Chattermarket'));
    const create=button('+','Create a listing');create.title='Create a listing';create.className='market-preview-add'; 
    create.onclick=()=>openForm(create,{kind:'edit',id:null,saved:false},'Create a listing');
    if(!shopDraft){
      if(sellerReady)tab.append(create);
      page.append(tab);
      if(seller&&!sellerReady&&!route.shop)page.append(make('p','To create a listing or open your shop, complete Seller Settings.'));
    }
    if(design&&view===route.shop&&!shopDraft){
      const edit=button('Customize my storefront');edit.dataset.marketCustomize='';
      edit.onclick=()=>openForm(edit,{kind:'shop-design',shop:view,saved:false},'Customize my storefront');
      const controls=make('div');controls.className='market-preview-tabs';
      const publish=button('Publish storefront');
      const publicationStatus=make('p');publicationStatus.setAttribute('role','status');
      function refreshPublication(){
        const publication=state.shopPublication(view,result,route.shop);
        publish.disabled=!publication?.ready;
        publicationStatus.textContent=publication?.ready?'Saved draft · Not published':publication?.published?
          'Published to eligible sample visitors in this tab.':'No saved design yet. Save a draft before publishing.';
      }
      publish.onclick=()=>{
        if(!target.contains(page)||currentView()!==view||page.querySelector('dialog[open]'))return;
        const snapshot=state.shopPublication(view,result,route.shop);if(!snapshot?.ready)return;
        const d=make('dialog');d.className='market-preview-dialog';d.setAttribute('aria-label','Confirm storefront publication');
        const card=make('section');card.className='card';
        const cancel=button('Keep as draft'),confirm=button('Publish this draft');
        const buttons=make('div');buttons.className='market-preview-tabs';buttons.append(cancel,confirm);
        card.append(heading('Publish this storefront design?'),
          make('p','Publish the saved design for '+design.name+' ('+snapshot.pages+' '+(snapshot.pages===1?'page':'pages')+') to eligible sample visitors in this tab. Listing approvals are unchanged. Nothing goes live outside this preview.'),buttons);
        d.append(card);page.append(d);
        cancel.onclick=()=>d.close();
        confirm.onclick=()=>{
          if(!d.open||!target.contains(page)||currentView()!==view)return;
          if(state.publishShop(view,result,route.shop,snapshot.draft)){refreshPublication();d.close();}
          else{refreshPublication();publicationStatus.textContent='The saved draft changed. Open Publish storefront again to review it.';d.close();}
        };
        d.addEventListener('close',()=>{
          d.remove();if(target.contains(page)&&currentView()===view)(publish.disabled?edit:publish).focus();
        },{once:true});
        d.showModal();cancel.focus();
      };
      controls.append(edit,publish);page.append(controls,publicationStatus);refreshPublication();
    }
    let shopBody=page;
    if(design){
      const shopMenu=make('nav');shopMenu.className='market-preview-tabs market-store-menu';shopMenu.setAttribute('aria-label','Shop pages');
      const shopHash='#market-shop='+route.shop;
      const shopHome=link('Shop listings',shopHash);if(!route.shopPage&&!route.previewId)shopHome.setAttribute('aria-current','page');
      const pages=design.pages,visiblePages=pages.filter(entry=>entry.inMenu!==false);
      const pageLinks=make('div');pageLinks.className='market-store-menu-row';shopMenu.tabIndex=0;pageLinks.append(shopHome);
      pageLinks.id='market-shop-menu-links-'+(++marketMenuSerial);
      const menuButton=button('☰ Menu','Shop menu');menuButton.className='market-phone-menu-trigger';
      menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-controls',pageLinks.id);
      function showCurrent(){
        const current=pageLinks.querySelector('[aria-current=page]');if(!current||!current.getClientRects().length)return;
        const scroller=pageLinks.scrollHeight>pageLinks.clientHeight&&doc.defaultView.getComputedStyle(pageLinks).overflowY==='auto'?pageLinks:shopMenu;
        const visible=scroller.getBoundingClientRect(),item=current.getBoundingClientRect();
        if(item.right>visible.right)scroller.scrollLeft+=item.right-visible.right+6;
        else if(item.left<visible.left)scroller.scrollLeft+=item.left-visible.left-6;
        if(item.bottom>visible.bottom)scroller.scrollTop+=item.bottom-visible.bottom+6;
        else if(item.top<visible.top)scroller.scrollTop+=item.top-visible.top-6;
      }
      function togglePhoneMenu(open){
        shopMenu.dataset.phoneOpen=String(open);menuButton.setAttribute('aria-expanded',String(open));
        if(open)requestAnimationFrame(showCurrent);
      }
      menuButton.onclick=()=>togglePhoneMenu(menuButton.getAttribute('aria-expanded')!=='true');
      shopMenu.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&menuButton.getClientRects().length&&menuButton.getAttribute('aria-expanded')==='true'){
          event.preventDefault();event.stopPropagation();togglePhoneMenu(false);menuButton.focus();
        }
      });
      requestAnimationFrame(showCurrent);
      for(const entry of visiblePages){
        const custom=link(entry.label,shopHash+'&page='+entry.id);
        if(route.shopPage===entry.id)custom.setAttribute('aria-current','page');
        pageLinks.append(custom);
      }
      shopMenu.append(menuButton,pageLinks);
      shopBody=storeMenuFrame(page,shopMenu,design);
      if(shopDraft&&route.previewId){
        const row=state.shopItems(view,result,route.shop).find(item=>item.id===route.previewId);
        const article=make('article');article.className='card';
        const title=heading(row?.name??'Listing unavailable');title.dataset.marketReturn='';article.append(title);
        if(row){
          article.append(make('p',row.description),make('p',row.price+' · '+row.category));
          for(const photo of row.images)article.append(imageFor(photo,true));
          for(const line of marketSaleSummary(row))article.append(make('p',line));
        }
        article.append(link('Back to shop page',route.previewBack??shopHash));shopBody.append(article);
        storeFooter(page,design);target.replaceChildren(page);return title;
      }
      if(route.shopPage){
        const article=make('article');article.className='card';
        const entry=pages.find(entry=>entry.id===route.shopPage);
        const h=make('h3',entry?.title??'Shop page unavailable');h.tabIndex=-1;h.dataset.marketReturn='';
        article.append(h);
        if(entry){
          if(entry.type==='home'||entry.type==='landing'){
            const intro=make('header');intro.className='market-store-hero';h.before(intro);intro.append(h);
            if(entry.type==='landing'&&design.cover)intro.prepend(imageFor(design.cover));
          }
          for(const paragraph of entry.body.split(/\r?\n+/).filter(Boolean))article.append(make('p',paragraph));
          for(const block of entry.pageBlocks??[]){
            if(block.kind==='divider'){article.append(make('hr'));continue;}
            if(block.kind==='update'){
              const update=make('section');update.className='card';update.setAttribute('aria-label','Shop update');
              update.append(make('h4',block.title||'Shop update'),make('p',block.text));article.append(update);
            }
          }
          const eligibleItems=state.shopItems(view,result,route.shop);
          if(entry.type==='contact'||entry.type==='dispute'){
            const sellerSupport=state.shopSupport(view,result,route.shop);
            const help=make('section');help.setAttribute('aria-label','Sample seller contact form');
            help.append(make('h4',entry.type==='dispute'?'Order help or dispute':'Contact the seller'));
            if(sellerSupport){
              help.append(make('p','Sample support address: '+sellerSupport.email));
              const form=make('form');form.className='profile-builder-field';
              const subject=Object.assign(make('input'),{id:'sample-contact-subject',required:true,maxLength:100});
              const message=Object.assign(make('textarea'),{id:'sample-contact-message',required:true,rows:4,maxLength:1000});
              const info=make('p');info.setAttribute('role','status');
              const resultCard=make('div');
              const prepare=Object.assign(make('button','Preview message draft'),{type:'submit'});
              form.append(Object.assign(make('label','Subject'),{htmlFor:subject.id}),subject,
                Object.assign(make('label','Message (fictional details only)'),{htmlFor:message.id}),message,prepare,info,resultCard);
              form.onsubmit=e=>{
                e.preventDefault();resultCard.replaceChildren();
                if(currentView()!==view||!target.contains(form))return;
                const to=state.shopSupport(view,result,route.shop);
                if(!to){info.textContent='Seller support isn’t available.';return;}
                if(!subject.value.trim()||!message.value.trim()){info.textContent='Add a subject and message first.';return;}
                resultCard.append(make('p','To: '+to.email),make('p','Subject: '+subject.value.trim()),make('p',message.value.trim()));
                info.textContent='Draft preview only. No message was sent and no dispute was opened.';
              };
              help.append(form);
            }else help.append(make('p','Seller support isn’t available in this view.'));
            article.append(help);
          }
          if(entry.type==='itemActions'){
            const actions=make('section');actions.setAttribute('aria-label','Sample item buttons');
            actions.append(make('h4','Shop item buttons'));
            for(const row of eligibleItems){
              const item=make('p');item.append(link((row.saleFormat==='auction'?'View auction: ':'View Buy Now listing: ')+row.name,'#listing='+row.id));
              actions.append(item);
            }
            if(!eligibleItems.length)actions.append(make('p','No approved listings to show yet.'));
            actions.append(make('p','These open listing details only. No bids or payments are accepted here.'));
            article.append(actions);
          }
          for(const [enabled,withImages,label] of [[entry.gallery,true,'Listing gallery'],[entry.listings,false,'Listing list']]){
            if(!enabled)continue;
            const section=make('section');section.setAttribute('aria-label',label);section.append(make('h4',label));
            const items=make(withImages?'div':'ul');if(withImages)items.className='market-store-list';
            const byId=new Map(eligibleItems.map(row=>[row.id,row]));
            const displayed=withImages&&entry.galleryMode==='picked'?(entry.galleryIds??[]).map(id=>byId.get(id)).filter(Boolean):eligibleItems;
            for(const row of displayed){
              const item=make(withImages?'article':'li');
              if(withImages){item.className='card';if(row.images?.[0])item.append(imageFor(row.images[0],true));}
              item.append(link(row.name,'#listing='+row.id));items.append(item);
            }
            section.append(displayed.length?items:make('p','No approved listings to show yet.'));article.append(section);
          }
        }else article.append(make('p','Go back to Shop listings to keep browsing.'));
        shopBody.append(article,make('p','Fictional shop preview. Changes stay in this tab.'));
        storeFooter(page,design);target.replaceChildren(page);return h;
      }
    }
    shopBody.append(make('p','Browse fictional listings. Saves stay in this tab. No real listings, messages, or purchases.'));
    const justSaved=route.mine&&route.savedId?state.list(view,result,false,'mine').find(row=>row.id===route.savedId):null;
    if(justSaved){
      status.textContent='Saved in My listings for this sample view and open tab.';
      if(justSaved.review==='Draft'){
        const next=make('p');next.append(link('Open saved draft','#listing='+justSaved.id+'&from=mine'),
          ' to check it and choose Submit listing for review. Nothing has been submitted yet.');
        shopBody.append(next);
      }
    }
    if(route.shop)shopBody.append(make('p','Only reviewed listings are shown in this shop. Shop sections don’t alter Chattermarket’s main categories.'));
    const box=Object.assign(make('input'),{type:'search',placeholder:'Search listings'});
    box.setAttribute('aria-label','Search listings');
    const category=make('select');category.setAttribute('aria-label','Listing category');
    category.add(new Option('All categories',''));
    for(const name of marketCategories)category.add(new Option(name,name));
    const saved=state.readFilter(view);
    box.value=route.saved||route.mine||route.shop?'':saved.query;category.value=route.saved||route.mine||route.shop?'':saved.category;
    const section=make('select');section.setAttribute('aria-label','Shop section');section.add(new Option('All shop sections',''));
    for(const name of design?.sections??[])section.add(new Option(name,name));
    const list=make('div');if(design)list.className='market-store-list';
    const showSort=!route.shop&&!route.saved&&!route.mine;
    const sort=Object.assign(make('select'),{id:'sample-market-sort'});
    for(const [value,label] of [['default','Default order'],['low','Price: low to high'],['high','Price: high to low']])sort.add(new Option(label,value));
    sort.value=showSort?saved.sort??'default':'default';
    if(!sort.value)sort.value='default';
    const deliveryFilter=Object.assign(make('select'),{id:'sample-market-delivery-filter'});
    for(const [value,label] of [['','Any delivery option'],['pickup','Collection available'],['post','Postage available'],['unknown','Not specified']])deliveryFilter.add(new Option(label,value));
    deliveryFilter.value=showSort&&['pickup','post','unknown'].includes(saved.delivery)?saved.delivery:'';
    const sortNote=Object.assign(make('p','Prices sort within each currency. Auctions use their starting bid.'),{id:'sample-market-sort-note'});
    sort.setAttribute('aria-describedby',sortNote.id);
    const count=make('p');count.setAttribute('role','status');
    const sellerFilter=Object.assign(make('select'),{id:'sample-seller-status'});
    for(const [value,label] of sellerStatuses)sellerFilter.add(new Option(label,value));
    sellerFilter.value=route.mine?state.readSellerFilter(view):'all';
    function draw(){
      const query=box.value.trim().toLocaleLowerCase('en-GB');
      let items=state.list(view,result,route.saved,route.mine?'mine':route.saved?'all':'browse').filter(row=>
        (!route.mine||sellerFilter.value==='all'||sellerStatus(row)===sellerFilter.value)&&(!showSort||marketMatchesDelivery(row.delivery,deliveryFilter.value))&&(!route.shop||row.shop===route.shop)&&(!section.value||row.shopSection===section.value)&&(!category.value||row.category===category.value)&&(!query||(row.name+' '+row.description+' '+(row.shopSection??'')).toLocaleLowerCase('en-GB').includes(query)));
      if(design)items.sort((a,b)=>{
        const rank=row=>row.id===design.featured?-1:design.sections.includes(row.shopSection)?design.sections.indexOf(row.shopSection):design.sections.length;
        return rank(a)-rank(b);
      });
      else if(showSort)items=sortMarketByPrice(items,sort.value);
      list.replaceChildren();
      count.textContent=items.length===1?'1 listing':items.length+' listings';
      if(!items.length)list.append(make('p',route.mine?(sellerFilter.value==='all'?'You have no listings in this preview.':'No listings match this status.'):route.saved?'No saved listings yet.':'No listings match your search.'));
      for(const row of items){
        const card=make('article');card.className='card';
        const name=make('h3'),open=link(row.name,'#listing='+row.id+(route.mine?'&from=mine':route.saved?'&from=saved':''));
        if(row.id===returnId)open.dataset.marketReturn='';
        name.append(open);
        const change=saveButton(row,(saved,button)=>{
          if(route.saved){draw();tab.querySelector('[aria-current]')?.focus();return;}
          button.textContent=saved?'Remove from saved':'Save listing';
          button.setAttribute('aria-label',(saved?'Remove from saved: ':'Save listing: ')+row.name);
        });
        if(design&&row.id===design.featured){card.classList.add('market-store-featured');card.append(make('p','Featured listing'));}
        card.append(name,make('p',(showSort?marketBrowsePrice(row):(row.saleFormat==='auction'?'Auction · starting bid ':'')+row.price)+' · '+row.category+reviewLabel(row)+(row.window==='scheduled'?' · Scheduled':'')));
        if(route.shop&&row.shopSection)card.append(make('p','Shop section: '+row.shopSection));
        if(row.options.length)card.append(make('p',row.options.length+' item options'));
        if(row.images[0])card.append(imageFor(row.images[0],true));
        if(!shopDraft&&!['Archived','Hidden by admin'].includes(row.review))card.append(change);
        list.append(card);
      }
    }
    function update(){if(!route.mine&&!route.shop&&!route.saved)state.setFilter(view,{query:box.value.slice(0,100),category:category.value,sort:sort.value,delivery:deliveryFilter.value});draw();}
    box.maxLength=100;box.oninput=category.onchange=section.onchange=sort.onchange=deliveryFilter.onchange=update;
    if(!route.saved&&!route.mine){
      const filters=make('div');filters.className='profile-builder-field';
      filters.setAttribute('role','group');filters.setAttribute('aria-label','Filter listings');
      const clear=Object.assign(make('button','Clear listing filters'),{type:'button'});
      clear.onclick=()=>{box.value='';category.value='';section.value='';sort.value='default';deliveryFilter.value='';update();box.focus();};
      filters.append(box,category);
      if(showSort)filters.append(Object.assign(make('label','Delivery options'),{htmlFor:deliveryFilter.id}),deliveryFilter,
        Object.assign(make('label','Sort listings'),{htmlFor:sort.id}),sort,sortNote);
      if(design?.sections.length)filters.append(section);
      filters.append(clear);shopBody.append(filters);
    }
    if(route.mine&&marketSeller(view)){
      const label=Object.assign(make('label','Listing status'),{htmlFor:sellerFilter.id});
      sellerFilter.onchange=()=>{
        if(currentView()!==view||!target.contains(page))return;
        state.setSellerFilter(view,sellerFilter.value);draw();
      };
      page.append(label,sellerFilter);
    }
    shopBody.append(status,count,list);draw();if(design)storeFooter(page,design);
  }
  target.replaceChildren(page);
  return page.querySelector('[data-market-return]');
}
