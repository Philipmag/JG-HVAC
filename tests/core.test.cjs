const {test}=require('node:test');
const assert=require('node:assert/strict');
const c=require('../assets/js/request-core.js');
const labels={furnace:'Furnace service',dryer:'Dryer repair'};
const valid={service:'furnace',postal:'k9j1a1',timing:'First available',issue:'No heat in the house',name:'Test Example',preference:'email',email:'test@example.invalid',phone:'',consent:true};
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
test('contact message requires name, email and message; phone is optional but checked',()=>{
 const msg={name:'Test Example',email:'test@example.invalid',phone:'',message:'Do you service ductless units?'};
 assert.deepEqual(c.validateContact(msg),{});
 assert.deepEqual(Object.keys(c.validateContact({})).sort(),['email','message','name']);
 assert.ok(c.validateContact({...msg,phone:'123'}).phone);
 assert.ok(c.validateContact({...msg,message:'a'.repeat(2001)}).message);
});
const rules={today:'2027-01-04',minNoticeDays:1,windowDays:60,closedWeekdays:[0],closedDates:['2027-01-06']};
test('calendar blocks past, short-notice, closed and far-off days',()=>{
 assert.equal(c.dayBlocked('2027-01-03',rules),'past');assert.ok(c.dayBlocked('2027-01-04',rules));assert.equal(c.dayBlocked('2027-01-05',rules),'');
 assert.equal(c.dayBlocked('2027-01-06',rules),'unavailable');assert.equal(c.dayBlocked('2027-01-10',rules),'unavailable');
 assert.equal(c.dayBlocked('2027-03-05',rules),'');assert.ok(c.dayBlocked('2027-03-06',rules));
});
test('a request needs a valid open day or range, unless the first available visit is chosen',()=>{
 const pick=dates=>c.validateStep({...valid,timing:c.PICK,dates},0,labels,rules);
 assert.deepEqual(pick('2027-01-05'),{});assert.deepEqual(pick('2027-01-05/2027-01-08'),{});
 for(const bad of ['','2027-02-30','2027-01-08/2027-01-05','2027-01-06','2027-01-05/2027-01-10','soon'])assert.ok(pick(bad).dates,bad);
 assert.deepEqual(c.validateStep(valid,0,labels,rules),{});
});
test('a range names the unavailable days inside it, and today follows Peterborough time',()=>{
 assert.equal(c.describeDates('2027-01-05/2027-01-07',rules),'Tuesday, January 5, 2027 to Thursday, January 7, 2027 (except Wednesday, January 6)');
 assert.equal(c.businessToday(new Date('2027-01-05T03:00:00Z')),'2027-01-04');
});
