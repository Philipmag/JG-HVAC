/* Lists the days J&G cannot take visits, read from a calendar the owner keeps.
   Setup: put the calendar's secret iCal address in the Netlify variable JG_UNAVAILABLE_ICS_URL.
   Every event on that calendar blocks each day it touches. Only dates leave this function, never titles or details. */
const ZONE='America/Toronto',DAY=86400000,HORIZON_DAYS=400;
const WEEKDAYS=['SU','MO','TU','WE','TH','FR','SA'];
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const ms=day=>Date.parse(day+'T00:00:00Z');
const inZone=date=>new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);

/* An iCal date or time as a Toronto calendar day, plus whether it falls exactly at midnight. */
function parseDate(value){
 const m=/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/.exec(value||'');
 if(!m)return null;
 const [,y,mo,d,h,mi,s,z]=m;
 if(!h)return {day:`${y}-${mo}-${d}`,midnight:true};
 if(!z)return {day:`${y}-${mo}-${d}`,midnight:h+mi+s==='000000'};
 const at=new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`);
 return {day:inZone(at),midnight:inZone(new Date(at-1000))!==inZone(at)};
}
function parseEvents(ics){
 const events=[];let e=null;
 for(const line of ics.replace(/\r?\n[ \t]/g,'').split(/\r?\n/)){
  if(line==='BEGIN:VEVENT'){e={skip:[]};continue;}
  if(line==='END:VEVENT'){if(e.DTSTART)events.push(e);e=null;continue;}
  const at=line.indexOf(':');if(!e||at<0)continue;
  const key=line.slice(0,at).split(';')[0],value=line.slice(at+1);
  if(key==='EXDATE')e.skip.push(...value.split(',').map(v=>parseDate(v)?.day));
  else if(['DTSTART','DTEND','RRULE','UID','STATUS','RECURRENCE-ID'].includes(key))e[key]=value;
 }
 return events;
}
function matches(day,start,rule){
 const t=ms(day),t0=ms(start),d=new Date(t),d0=new Date(t0),every=Number(rule.INTERVAL||1),by=rule.BYDAY?.split(',');
 const months=(d.getUTCFullYear()-d0.getUTCFullYear())*12+d.getUTCMonth()-d0.getUTCMonth(),name=WEEKDAYS[d.getUTCDay()];
 switch(rule.FREQ){
  case 'DAILY':return (t-t0)/DAY%every===0&&(!by||by.includes(name));
  case 'WEEKLY':{
   const week=x=>Math.floor((x/DAY+4-(rule.WKST==='SU'?0:1))/7);
   return (week(t)-week(t0))%every===0&&(by||[WEEKDAYS[d0.getUTCDay()]]).includes(name);
  }
  case 'MONTHLY':{
   if(months%every)return false;
   if(!by)return d.getUTCDate()===Number(rule.BYMONTHDAY||d0.getUTCDate());
   const nth=Math.ceil(d.getUTCDate()/7),last=new Date(t+7*DAY).getUTCMonth()!==d.getUTCMonth();
   return by.some(b=>b===name||b===nth+name||(b==='-1'+name&&last));
  }
  case 'YEARLY':return months%(12*every)===0&&d.getUTCDate()===d0.getUTCDate();
  default:throw new Error('Unsupported repeat rule '+rule.FREQ);
 }
}
export function closedDays(ics,today){
 const from=ms(today),to=from+HORIZON_DAYS*DAY,closed=new Set(),events=parseEvents(ics),moved={};
 for(const e of events)if(e['RECURRENCE-ID'])(moved[e.UID]??=[]).push(parseDate(e['RECURRENCE-ID'])?.day);
 for(const e of events){
  if(e.STATUS==='CANCELLED')continue;
  const start=parseDate(e.DTSTART),end=parseDate(e.DTEND)||start;if(!start)continue;
  /* An end at midnight means the event finished the day before. */
  const length=Math.max(0,(ms(end.day)-ms(start.day))/DAY-(end.midnight&&end.day>start.day?1:0));
  const block=first=>{for(let i=0;i<=length;i++){const t=ms(first)+i*DAY;if(t>=from&&t<=to)closed.add(iso(t));}};
  if(!e.RRULE){block(start.day);continue;}
  const rule=Object.fromEntries(e.RRULE.split(';').map(x=>x.split('='))),until=rule.UNTIL?parseDate(rule.UNTIL)?.day:null;
  const skip=new Set([...e.skip,...(e['RECURRENCE-ID']?[]:moved[e.UID]||[])]);
  let left=rule.COUNT?Number(rule.COUNT):Infinity;
  for(let t=ms(start.day);t<=to&&left>0;t+=DAY){
   const day=iso(t);if(until&&day>until)break;
   if(matches(day,start.day,rule)){left--;if(!skip.has(day))block(day);}
  }
 }
 return [...closed].sort();
}
const reply=(body,status,cache)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','Netlify-CDN-Cache-Control':cache}});
export default async()=>{
 const url=process.env.JG_UNAVAILABLE_ICS_URL;
 if(!url)return reply({connected:false,closed:[]},200,'public, max-age=60');
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(8000)}),ics=response.ok?await response.text():'';
  if(!ics.startsWith('BEGIN:VCALENDAR'))throw new Error('No calendar returned, status '+response.status);
  return reply({connected:true,closed:closedDays(ics,inZone(new Date()))},200,'public, max-age=300');
 }catch(err){
  console.error('Availability calendar could not be read:',err.message);
  return reply({connected:false,closed:[]},502,'no-store');
 }
};
export const config={path:'/api/availability'};
