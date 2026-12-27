/* Shared, dependency-free validation for the website and its tests. */
(function(root,factory){
  const core=factory();
  if(typeof module==='object'&&module.exports)module.exports=core;
  else root.JGCore=core;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clean=v=>typeof v==='string'?v.trim():'';
  const timings=['As soon as available','Within the next few days','Flexible'];
  const postal=v=>{
    const s=clean(v).toUpperCase().replace(/\s+/g,'');
    return /^[ABCEGHJKLMNPRSTVXY]\d[ABCEGHJKLMNPRSTVWXYZ]\d[ABCEGHJKLMNPRSTVWXYZ]\d$/.test(s)?s.slice(0,3)+' '+s.slice(3):'';
  };
  const isEmail=v=>v.length<=150&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isPhone=v=>/^\+?[\d\s().-]+$/.test(v)&&v.replace(/\D/g,'').length>=10&&v.replace(/\D/g,'').length<=15;
  const hasService=(service,labels)=>Object.prototype.hasOwnProperty.call(labels||{},service);
  function normalize(data){
    return {service:clean(data.service),postal:postal(data.postal),timing:clean(data.timing),issue:clean(data.issue),name:clean(data.name),preference:clean(data.preference),phone:clean(data.phone),email:clean(data.email),consent:data.consent===true};
  }
  function validateStep(input,step,labels){
    const d=normalize(input),e={};
    if(step===0){
      if(!hasService(d.service,labels))e.service='Please choose a service.';
      if(!d.postal)e.postal='Enter a valid Canadian postal code, such as K9J 1A1.';
      if(!timings.includes(d.timing))e.timing='Choose your preferred timing.';
      if(d.issue.length<5||d.issue.length>1200)e.issue='Please describe the issue in 5–1,200 characters.';
    }
    if(step===1){
      if(!d.name||d.name.length>100)e.name='Enter your name (up to 100 characters).';
      if(!['phone','email'].includes(d.preference))e.preference='Select a contact method.';
      if((d.preference==='phone'||d.phone)&&!isPhone(d.phone))e.phone='Enter a valid phone number with 10–15 digits.';
      if((d.preference==='email'||d.email)&&!isEmail(d.email))e.email='Enter a valid email address.';
    }
    if(step===2&&!d.consent)e.consent='Please confirm that you agree to share these details.';
    return e;
  }
  function validate(d,labels){return Object.assign({},...[0,1,2].map(i=>validateStep(d,i,labels)));}
  function validateContact(input){
    const d=Object.fromEntries(['name','email','phone','message'].map(k=>[k,clean(input[k])])),e={};
    if(!d.name||d.name.length>100)e.name='Enter your name (up to 100 characters).';
    if(!isEmail(d.email))e.email='Enter a valid email address.';
    if(d.phone&&!isPhone(d.phone))e.phone='Enter a valid phone number with 10–15 digits, or leave this blank.';
    if(d.message.length<5||d.message.length>2000)e.message='Please write a message of 5–2,000 characters.';
    return e;
  }
  function checkPostal(value,cfg){
    const code=postal(value);if(!code)return {status:'invalid',code:''};
    const prefixes=(cfg.servicePostalPrefixes||[]).map(x=>clean(x).toUpperCase()).filter(Boolean);
    if(!cfg.serviceAreaConfirmed||!prefixes.length)return {status:'unknown',code};
    return {status:prefixes.includes(code.slice(0,3))?'in':'out',code};
  }
  function endpointValid(value){
    try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash;}catch{return false;}
  }
  function fields(data,labels){
    const d=normalize(data);
    return [['Service',labels[d.service]||d.service],['Postal code',d.postal],['Preferred timing',d.timing],['Issue',d.issue],['Name',d.name],['Preferred contact',d.preference==='phone'?'Phone':'Email'],['Phone',d.phone||'Not provided'],['Email',d.email||'Not provided']];
  }
  function formatRequest(data,labels){
    return 'J&G Appliances and HVAC Services\nPREPARED REQUEST: Not delivered or confirmed\n\n'+fields(data,labels).map(([k,v])=>k+': '+v).join('\n')+'\n\nContact J&G through an approved channel to submit this request.\n';
  }
  return {postal,normalize,validateStep,validate,validateContact,checkPostal,endpointValid,fields,formatRequest,hasService};
});
