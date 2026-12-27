const test=require('node:test'),assert=require('node:assert/strict');
const s=require('../assets/js/experience.js');
const furnace={id:'furnace',title:'Furnace services',link:'request-service/index.html?service=furnace'};
const ac={id:'ac',title:'Air conditioning',link:'request-service/index.html?service=ac'};
test('choose service and advance without submitting a request',()=>{
 const a=s.create(6),b=s.advance(a,'choose',furnace);
 assert.equal(b.index,1);assert.deepEqual(b.selected,furnace);assert.equal(a.index,0);assert.equal(a.selected,null);
});
test('skip retains earlier choice; undo restores the previous card and choice',()=>{
 let x=s.advance(s.create(6),'choose',furnace);
 x=s.advance(x,'skip',ac);assert.equal(x.index,2);assert.equal(x.selected.id,'furnace');
 x=s.undo(x);assert.equal(x.index,1);assert.equal(x.selected.id,'furnace');
 x=s.undo(x);assert.equal(x.index,0);assert.equal(x.selected,null);
});
test('second choice replaces previous selection; undo restores previous selection',()=>{
 let x=s.advance(s.create(2),'choose',furnace);x=s.advance(x,'choose',ac);
 assert.equal(x.selected.id,'ac');assert.equal(s.undo(x).selected.id,'furnace');
});
test('clear selection leaves card cursor intact; reset clears entire deck',()=>{
 let x=s.advance(s.create(6),'choose',furnace);x=s.clear(x);
 assert.equal(x.selected,null);assert.equal(x.index,1);
 x=s.reset(x);assert.equal(x.count,6);assert.equal(x.index,0);assert.equal(x.history.length,0);
});
test('deck stops naturally after six decisions',()=>{
 let x=s.create(6);for(let i=0;i<6;i++)x=s.advance(x,'skip',furnace);
 assert.equal(x.index,6);assert.equal(s.advance(x,'choose',ac),x);
 assert.equal(s.undo(x).index,5);
});
test('invalid action ignored and empty deck stays stable',()=>{
 const x=s.create(0);assert.equal(s.advance(x,'choose',ac),x);
 const y=s.create(6);assert.equal(s.advance(y,'unexpected',ac),y);
});
