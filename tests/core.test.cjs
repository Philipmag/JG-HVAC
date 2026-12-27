const {test}=require('node:test');
const assert=require('node:assert/strict');
const c=require('../assets/js/request-core.js');
const labels={furnace:'Furnace service',dryer:'Dryer repair'};
const valid={service:'furnace',postal:'k9j1a1',timing:'Flexible',issue:'No heat in the house',name:'Test Example',preference:'email',email:'test@example.invalid',phone:'',consent:true};
test('Canadian postal validation and normalization',()=>{
 assert.equal(c.postal(' k9j1a1 '),'K9J 1A1');
 for(const value of ['123456','D9J 1A1','K9U 1A1','K9J 1I1','W9J 1A1','K9J 1A','K9J-1A1','',null])assert.equal(c.postal(value),'');
});
test('unconfirmed coverage never invents availability',()=>{
 assert.equal(c.checkPostal('K9J 1A1',{servicePostalPrefixes:['K9J'],serviceAreaConfirmed:false}).status,'unknown');
 assert.equal(c.checkPostal('K9J 1A1',{servicePostalPrefixes:[],serviceAreaConfirmed:true}).status,'unknown');
});
test('confirmed postal prefixes, outside coverage and invalid input',()=>{
 const cfg={servicePostalPrefixes:['K9J'],serviceAreaConfirmed:true};
 assert.equal(c.checkPostal('k9j1a1',cfg).status,'in');
 assert.equal(c.checkPostal('M5V 2T6',cfg).status,'out');
 assert.equal(c.checkPostal('not a postal code',cfg).status,'invalid');
});
test('valid request normalizes and passes all steps',()=>{
 assert.deepEqual(c.validate(valid,labels),{});assert.equal(c.normalize(valid).postal,'K9J 1A1');
});
test('all missing service-step fields get errors',()=>{
 assert.deepEqual(Object.keys(c.validateStep({},0,labels)).sort(),['issue','postal','service','timing']);
});
test('unknown service, invalid timing, overlong issue rejected',()=>{
 for(const service of ['toString','__proto__','constructor','unlisted'])assert.ok(c.validateStep({...valid,service},0,labels).service);
 assert.ok(c.validateStep({...valid,timing:'Confirmed today'},0,labels).timing);
 assert.ok(c.validateStep({...valid,issue:'a'.repeat(1201)},0,labels).issue);
});
test('only preferred contact required; any supplied contact must be valid',()=>{
 assert.deepEqual(c.validateStep({...valid,preference:'phone',phone:'+1 (705) 555-0199',email:''},1,labels),{});
 assert.ok(c.validateStep({...valid,preference:'phone'},1,labels).phone);
 assert.ok(c.validateStep({...valid,email:'invalid'},1,labels).email);
 assert.ok(c.validateStep({...valid,phone:'not a number'},1,labels).phone);
 assert.ok(c.validateStep({...valid,preference:'chat'},1,labels).preference);
});
test('consent is an explicit true boolean',()=>{
 assert.ok(c.validateStep({...valid,consent:false},2,labels).consent);
 assert.ok(c.validateStep({...valid,consent:'on'},2,labels).consent);
 assert.deepEqual(c.validateStep(valid,2,labels),{});
});
test('only credential-free HTTPS endpoint allowed',()=>{
 for(const url of ['','http://example.com','file:///file','https://user:secret@example.com/','javascript:alert(1)','https://example.com/#hash'])assert.equal(c.endpointValid(url),false);
 assert.equal(c.endpointValid('https://example.com/api/service'),true);
});
test('plain text export distinguishes prepared from delivered and preserves input',()=>{
 const txt=c.formatRequest({...valid,issue:'<script>user input</script>'},labels);
 assert.match(txt,/Not delivered or confirmed/);assert.match(txt,/K9J 1A1/);assert.match(txt,/<script>user input<\/script>/);
});
test('contact message requires name, email and message; phone is optional but checked',()=>{
 const msg={name:'Test Example',email:'test@example.invalid',phone:'',message:'Do you service ductless units?'};
 assert.deepEqual(c.validateContact(msg),{});
 assert.deepEqual(Object.keys(c.validateContact({})).sort(),['email','message','name']);
 assert.ok(c.validateContact({...msg,phone:'123'}).phone);
 assert.ok(c.validateContact({...msg,message:'a'.repeat(2001)}).message);
});
