import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler,{closedDays} from '../netlify/functions/availability.mjs';
const cal=(...events)=>'BEGIN:VCALENDAR\r\n'+events.map(e=>'BEGIN:VEVENT\r\n'+e.join('\r\n')+'\r\nEND:VEVENT\r\n').join('')+'END:VCALENDAR';
const today='2027-01-01';
test('all-day events block their days, and the end date is exclusive',()=>{
 assert.deepEqual(closedDays(cal(['DTSTART;VALUE=DATE:20270104','DTEND;VALUE=DATE:20270107']),today),['2027-01-04','2027-01-05','2027-01-06']);
 assert.deepEqual(closedDays(cal(['DTSTART;VALUE=DATE:20270104']),today),['2027-01-04']);
});
test('timed events use the Toronto day, including late evening in UTC',()=>{
 assert.deepEqual(closedDays(cal(['DTSTART:20270106T023000Z','DTEND:20270106T033000Z']),today),['2027-01-05']);
 assert.deepEqual(closedDays(cal(['DTSTART;TZID=America/Toronto:20270105T220000','DTEND;TZID=America/Toronto:20270106T000000']),today),['2027-01-05']);
});
test('weekly repeats honour days, exceptions, moved dates, end dates and counts',()=>{
 const sundays=closedDays(cal(['UID:a','DTSTART;VALUE=DATE:20270103','DTEND;VALUE=DATE:20270104','RRULE:FREQ=WEEKLY;UNTIL=20270131','EXDATE;VALUE=DATE:20270117'],['UID:a','RECURRENCE-ID;VALUE=DATE:20270124','DTSTART;VALUE=DATE:20270125','DTEND;VALUE=DATE:20270126']),today);
 assert.deepEqual(sundays,['2027-01-03','2027-01-10','2027-01-25','2027-01-31']);
 assert.deepEqual(closedDays(cal(['DTSTART;VALUE=DATE:20270104','RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=4']),today),['2027-01-04','2027-01-06','2027-01-18','2027-01-20']);
});
test('monthly and yearly repeats, past dates and cancelled events',()=>{
 assert.deepEqual(closedDays(cal(['DTSTART;VALUE=DATE:20270111','RRULE:FREQ=MONTHLY;BYDAY=2MO;COUNT=2']),today),['2027-01-11','2027-02-08']);
 assert.ok(closedDays(cal(['DTSTART;VALUE=DATE:20201225','RRULE:FREQ=YEARLY']),today).includes('2027-12-25'));
 assert.deepEqual(closedDays(cal(['DTSTART;VALUE=DATE:20261201'],['STATUS:CANCELLED','DTSTART;VALUE=DATE:20270105']),today),[]);
});
test('the endpoint reports when no calendar is connected or it cannot be read, and never leaks event details',async()=>{
 delete process.env.JG_UNAVAILABLE_ICS_URL;
 assert.deepEqual(await (await handler()).json(),{connected:false,closed:[]});
 process.env.JG_UNAVAILABLE_ICS_URL='https://calendar.example.invalid/x.ics';
 const real=globalThis.fetch,error=console.error;console.error=()=>{};
 try{
  globalThis.fetch=async()=>new Response('<html>sign in</html>');assert.equal((await handler()).status,502);
  const next=new Date(Date.now()+5*86400000).toISOString().slice(0,10).replace(/-/g,'');
  globalThis.fetch=async()=>new Response(cal(['SUMMARY:Private visit','DTSTART;VALUE=DATE:'+next]));
  const text=await (await handler()).text();assert.match(text,/"connected":true/);assert.doesNotMatch(text,/Private/);
 }finally{globalThis.fetch=real;console.error=error;delete process.env.JG_UNAVAILABLE_ICS_URL;}
});
