const assert=require('node:assert/strict');global.CinemaRules=require('../assignment-rules.js');const E=require('../event-rules.js'),db=require('../data/events.json');
const expected=new Set(('ea001 ea002 ea003 ea004 ea005 ea006 ea007 ea008 ea009 ea010 eb001 eb002 eb003 eb004 eb005 eb006 eb007 eb008 eb009 eb010 eb011 eb012 ec001 ec002 ec003 ec004 ec005 ec006 ec007 ec008 ec009 ec010 ec011 ec012 ec013 ec014 ec015 ed001 ed003 ed004 ed005 ed006 ed008 ed009 ed010 ee005 ee006 ef001 ef002 ef003 ef004 ef005 ef006 ea013 ea014 ea015 ea016 eb013 eb014 eb015 eb016 ec017 ec018 ec019 ec020 ef007 ef008').split(' '));
for(const id of ['ea021','ea022','ea023'])expected.add(id);
const original=JSON.stringify(db);for(const event of db.events)assert.equal(E.warning(event),expected.has(event.id),event.id);assert.equal(expected.size,70);assert.equal(JSON.stringify(db),original);
for(const name of['blockedExit','extinguisher','labor','foodDanger','shutdownOrder','recheck']){assert(E.warning({choices:[{effects:[{kind:'fact',name,value:true}]}]}));assert(!E.warning({effects:[{kind:'fact',name,value:false}]}));}
assert(!E.warning({effects:[{kind:'attendance',scope:'featured',set:1}]}));assert(!E.warning({effects:[{kind:'income',value:2000000}]}));assert(E.warning({effects:[{kind:'income',value:2000000}],choices:[{effects:[{kind:'ticketZero',delay:1}]}]}));
const ctx={week:2,seed:'event-warning',cinemaID:'C03',property:{locationID:'LOC01'},allocation:{screens:[],screenCount:1},database:{movies:[]}};
for(const id of['ea001','ec003','ee007','ed007','ee029','ee001','ee002','ee003','ee004']){
 const event={...db.events.find(e=>e.id===id),condition:{}},state=E.begin(E.create(1),ctx,{events:[event]}),notice=E.notice(state,2)[0];assert.equal(notice.warning,expected.has(id));assert.equal(notice.message,event.message);assert.deepEqual(notice.choices.map(c=>c.label),(event.choices||[]).map(c=>c.label));
 const restored=E.resolve(state,2,db);assert.equal(E.notice(restored,2)[0].warning,notice.warning);
}
console.log('PASS all 110 classifications (70 warnings), direct/choice/delayed risk, positive exceptions, unchanged labels/definitions and frozen-save reload');
