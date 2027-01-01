/* Shared, dependency-free validation for the website and its tests. */
(function(root,factory){
  const core=factory();
  if(typeof module==='object'&&module.exports)module.exports=core;
  else root.JGCore=core;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clean=v=>typeof v==='string'?v.trim():'';
  const FIRST='First available',PICK='Choose dates',timings=[PICK,FIRST];
  const postal=v=>{
    const s=clean(v).toUpperCase().replace(/\s+/g,'');
    return /^[ABCEGHJKLMNPRSTVXY]\d[ABCEGHJKLMNPRSTVWXYZ]\d[ABCEGHJKLMNPRSTVWXYZ]\d$/.test(s)?s.slice(0,3)+' '+s.slice(3):'';
  };
  /* Dates are plain YYYY-MM-DD strings, so they compare as text and never shift with the visitor's time zone. */
  const DAY=86400000,isDay=v=>/^\d{4}-\d\d-\d\d$/.test(v||'')&&!Number.isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const addDays=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
  const businessToday=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const longDate=(day,year=true)=>new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric',...(year?{year:'numeric'}:{})}).format(new Date(day+'T00:00:00Z'));
  /* Why a day cannot be booked, or '' when it can. */
  function dayBlocked(day,rules){
    if(day<rules.today)return 'past';
    if(day<addDays(rules.today,rules.minNoticeDays||0))return 'too soon to book online';
    if(day>addDays(rules.today,rules.windowDays||60))return 'not open for booking yet';
    if((rules.closedWeekdays||[]).includes(new Date(day+'T00:00:00Z').getUTCDay())||(rules.closedDates||[]).includes(day))return 'unavailable';
    return '';
  }
  const splitDates=v=>{const [start,end=start]=clean(v).split('/');return {start,end};};
  function describeDates(value,rules){
    const {start,end}=splitDates(value);if(!isDay(start)||!isDay(end))return '';
    if(start===end)return longDate(start);
    const closed=[];for(let d=start;d<=end;d=addDays(d,1))if(rules&&dayBlocked(d,rules))closed.push(longDate(d,false));
    return longDate(start)+' to '+longDate(end)+(closed.length?' (except '+closed.join('; ')+')':'');
  }
  const isEmail=v=>v.length<=150&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isPhone=v=>/^\+?[\d\s().-]+$/.test(v)&&v.replace(/\D/g,'').length>=10&&v.replace(/\D/g,'').length<=15;
  const hasService=(service,labels)=>Object.prototype.hasOwnProperty.call(labels||{},service);
  function normalize(data){
    return {service:clean(data.service),postal:postal(data.postal),timing:clean(data.timing),dates:clean(data.timing)===PICK?clean(data.dates):'',issue:clean(data.issue),name:clean(data.name),preference:clean(data.preference),phone:clean(data.phone),email:clean(data.email),consent:data.consent===true};
  }
  function validateStep(input,step,labels,rules){
    const d=normalize(input),e={};
    if(step===0){
      if(!hasService(d.service,labels))e.service='Please choose a service.';
      if(!d.postal)e.postal='Enter a valid Canadian postal code, such as K9J 1A1.';
      if(!timings.includes(d.timing))e.timing='Choose dates or the first available visit.';
      if(d.timing===PICK){
        const {start,end}=splitDates(d.dates);
        if(!isDay(start)||!isDay(end)||end<start)e.dates='Pick a day on the calendar, or choose the first available visit.';
        else if(rules&&(dayBlocked(start,rules)||dayBlocked(end,rules)))e.dates='One of these days is no longer available. Please pick another.';
      }
      if(d.issue.length<5||d.issue.length>1200)e.issue='Please describe the issue in 5 to 1,200 characters.';
    }
    if(step===1){
      if(!d.name||d.name.length>100)e.name='Enter your name (up to 100 characters).';
      if(!['phone','email'].includes(d.preference))e.preference='Select a contact method.';
      if((d.preference==='phone'||d.phone)&&!isPhone(d.phone))e.phone='Enter a valid phone number with 10 to 15 digits.';
      if((d.preference==='email'||d.email)&&!isEmail(d.email))e.email='Enter a valid email address.';
    }
    if(step===2&&!d.consent)e.consent='Please confirm that you agree to share these details.';
    return e;
  }
  function validate(d,labels,rules){return Object.assign({},...[0,1,2].map(i=>validateStep(d,i,labels,rules)));}
  function validateContact(input){
    const d=Object.fromEntries(['name','email','phone','message'].map(k=>[k,clean(input[k])])),e={};
    if(!d.name||d.name.length>100)e.name='Enter your name (up to 100 characters).';
    if(!isEmail(d.email))e.email='Enter a valid email address.';
    if(d.phone&&!isPhone(d.phone))e.phone='Enter a valid phone number with 10 to 15 digits, or leave this blank.';
    if(d.message.length<5||d.message.length>2000)e.message='Please write a message of 5 to 2,000 characters.';
    return e;
  }
  function checkPostal(value,cfg){
    const code=postal(value);if(!code)return {status:'invalid',code:''};
    const prefixes=(cfg.servicePostalPrefixes||[]).map(x=>clean(x).toUpperCase()).filter(Boolean);
    if(!cfg.serviceAreaConfirmed||!prefixes.length)return {status:'unknown',code};
    return {status:prefixes.includes(code.slice(0,3))?'in':'out',code};
  }
  function fields(data,labels,rules){
    const d=normalize(data);
    return [['Service',labels[d.service]||d.service],['Postal code',d.postal],['Visit',d.timing===PICK?describeDates(d.dates,rules):d.timing],['Issue',d.issue],['Name',d.name],['Preferred contact',d.preference==='phone'?'Phone':'Email'],['Phone',d.phone||'Not provided'],['Email',d.email||'Not provided']];
  }
  return {PICK,FIRST,isDay,addDays,businessToday,longDate,dayBlocked,describeDates,splitDates,postal,normalize,validateStep,validate,validateContact,checkPostal,fields,hasService};
});
