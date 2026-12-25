const assert=require('node:assert/strict');globalThis.CinemaRules=require('../assignment-rules.js');globalThis.CinemaMovieRules=require('../movie-rules.js');globalThis.CinemaParameters=require('../parameter-rules.js');const B=require('../box-office.js'),R=globalThis.CinemaMovieRules,db=require('../data/movies.json');
assert.equal(B.standardPrice('C02',{secondRunMode:'single',secondRunPrice:120},4),120);assert.equal(B.standardPrice('C02',{secondRunMode:'double',secondRunPrice:120},4),60);assert.equal(B.standardPrice('C02',{secondRunMode:'unlimited',secondRunPrice:120},4),15);assert.equal(B.standardPrice('C05',{ticketFull:200},4),200);assert.equal(B.standardPrice('C01',{ticketFull:300},4),260);
const alloc={screenCount:2,totalSeats:400,screens:[{type:'NORMAL',name:'標準',size:300},{type:'EXTRA',name:'VIP',size:100}]};assert.equal(B.pricing('C01',alloc,{ticketFull:300,ticketExtra_VIP:500}).averagePrice,320);
assert.deepEqual(B.specialGross(400,.01),{viewers:100,gross:40000});assert.deepEqual(B.specialGross(500,.738),{viewers:74,gross:37000});assert.deepEqual(B.specialGross(510,.35),{viewers:25,gross:12750});assert.deepEqual(B.specialGross(600,.5),{viewers:35,gross:21000});assert.throws(()=>B.specialGross(505,.5));
let movies=B.hydrate(db,R.resolve(db,'finance',2,2022,1)),ledger=B.createLedger(),values={marketing:5000,ticketFull:300,ticketExtra_VIP:500,featuredFilm:movies.current[0],featuredSlots:'6',specialMovie:movies.current[1],specialPrice:'400'};
const context={database:db,movies,cinemaID:'C01',locationID:'LOC01',allocation:alloc,values};const receipt=B.settle(context);assert.equal(receipt.bookedAt,2);assert(receipt.films.every(f=>Number.isInteger(f.dailyViewers)&&Number.isInteger(f.gross)));assert.equal(receipt.films.find(f=>f.id===movies.current[1]).specialGross,60000);assert(Math.abs(receipt.films.reduce((s,f)=>s+f.share,0)-1)<1e-12);
const original=JSON.stringify({movies,ledger});const next=B.advance(context,ledger);assert.equal(JSON.stringify({movies,ledger}),original);assert.equal(next.week,2);assert.equal(next.ledger.receipts[0].total,receipt.total);assert(!B.showing(next.movies).some(h=>h.id==='MV0003'));assert.deepEqual(B.resolveLedger(next.ledger,2),next.ledger);assert.throws(()=>B.advance(context,next.ledger));assert.throws(()=>B.resolveLedger({...next.ledger,byYear:{2022:0}},2));
assert.equal(ledger.receipts.length,0);assert.equal(next.ledger.byYear[2022],receipt.total);
// Weekly attendance is still the original source for special sessions; no location boost or price penalty.
const specialResult=receipt.films.find(f=>f.id===values.specialMovie);assert.equal(specialResult.specialViewers,150);
let state=R.create('rollover-finance',1);for(let w=1;w<=50;w++)state=R.releaseWeek(db,state,2022,w);state=B.hydrate(db,state);const single={screenCount:1,totalSeats:50,screens:[{type:'NORMAL',name:'normal',size:50}]};const roll=B.advance({database:db,movies:state,cinemaID:'C05',locationID:'LOC08',allocation:single,values:{marketing:5000,ticketFull:20,featuredFilm:state.current[0],featuredSlots:5}},B.createLedger());assert.equal(roll.year,2023);assert.equal(roll.week,1);assert.equal(roll.ledger.byYear[2023],roll.receipt.total);
console.log('PASS weighted ticket prices, five cinema pricing modes, three-day gross, human/money rounding, 100-person special sessions, residual shares, delayed receipts, retirements, immutable/idempotent ledgers, W50 rollover');
const knownMovies={version:1,weeksPerYear:50,seed:'known',lastWeek:1,current:['MV0504','MV0505'],history:[{id:'MV0504',releasedAt:1,initial:false,retiredAt:null},{id:'MV0505',releasedAt:1,initial:false,retiredAt:null}]};
const known=B.settle({database:db,movies:knownMovies,cinemaID:'C01',locationID:'LOC08',allocation:single,values:{marketing:5000,ticketFull:300,featuredFilm:'MV0504',featuredSlots:3,specialMovie:'MV0504',specialPrice:400}});assert.equal(known.films[0].dailyViewers,150);assert.equal(known.films[0].gross,137000);assert.equal(known.films[1].gross,117000);assert.equal(known.total,254000);
assert.equal(B.specialGross(500,.33499999999999996).viewers,34);
console.log('PASS hand-calculated NT$254,000 weekly total and decimal half-rounding regression');
const carry=B.carryCandidate(next.movies,next.ledger);assert.equal(carry,values.featuredFilm);
const reuseContext={...context,movies:next.movies,values:{...values,featuredFilm:carry,specialMovie:''}};
const previousLedger=JSON.stringify(next.ledger);const reused=B.advance(reuseContext,next.ledger);assert.equal(JSON.stringify(next.ledger),previousLedger);const carryFilm=reused.receipt.films.find(f=>f.id===carry);assert.equal(carryFilm.share,.5);assert.equal(reused.receipt.featuredID,carry);assert.equal(reused.receipt.extendedFeatured,true);assert.equal(B.carryCandidate(reused.movies,reused.ledger),null);B.resolveLedger(reused.ledger,3);
assert.throws(()=>B.advance({...reuseContext,movies:reused.movies},reused.ledger));
const retired=structuredClone(next.movies);retired.history.find(h=>h.id===carry).retiredAt=2;assert.equal(B.carryCandidate(retired,next.ledger),null);
const declined=B.advance({...reuseContext,values:{...reuseContext.values,featuredFilm:next.movies.current[0]}},next.ledger);assert.equal(declined.receipt.extendedFeatured,false);assert.equal(B.carryCandidate(declined.movies,declined.ledger),next.movies.current[0]);
console.log('PASS carry last-week feature once, real share calculation, consume only upon settlement, retired films excluded, used extension cannot repeat');
const legacyNext=B.advance({...context,cinemaID:'C03'},B.createLedger());const oldLedger=structuredClone(legacyNext.ledger);for(const r of oldLedger.receipts){delete r.featuredID;delete r.extendedFeatured;}B.resolveLedger(oldLedger,2);assert.equal(B.carryCandidate(legacyNext.movies,oldLedger),values.featuredFilm);
const ambiguous=structuredClone(oldLedger);ambiguous.receipts[0].films=ambiguous.receipts[0].films.slice(0,2);assert.equal(B.carryCandidate(next.movies,ambiguous),null);assert.equal(B.carryCandidate(null,null),null);
console.log('PASS legacy receipts migrate only an unambiguous share outlier; ambiguous two-film history is not guessed');
const poorState={version:1,weeksPerYear:50,seed:'poor',lastWeek:3,current:['MV0100'],history:['MV0004','MV0005','MV0006','MV0100'].map((id,i)=>({id,releasedAt:i===3?3:1,initial:false,retiredAt:null}))};
const poorLedger={receipts:[{earnedAt:2,films:[{id:'MV0004',gross:199},{id:'MV0005',gross:2000},{id:'MV0006',gross:0}]}],totalsByMovie:{MV0004:999999,MV0005:2000,MV0006:200000}};
const keptOriginal=JSON.stringify(poorState),forced=B.retireLowGross(poorState,poorLedger,3,"C05",db);assert.equal(JSON.stringify(poorState),keptOriginal);assert.equal(forced.history[0].retiredAt,3);assert.equal(forced.history[1].retiredAt,null);assert.equal(forced.history[2].retiredAt,3);assert.equal(forced.history[3].retiredAt,null);
assert.deepEqual(B.retireLowGross(poorState,{receipts:[]}),poorState);
const allOnMain={...knownMovies};const lowContext={database:db,movies:allOnMain,cinemaID:'C01',locationID:'LOC08',allocation:single,values:{marketing:5000,ticketFull:300,featuredFilm:'MV0504',featuredSlots:6}};
const dropped=B.advance(lowContext,B.createLedger());assert.equal(dropped.movies.history.find(h=>h.id==='MV0505').retiredAt,2);assert(dropped.movies.current.every(id=>B.showing(dropped.movies).some(h=>h.id===id)));
const rescued=B.advance({...lowContext,values:{...lowContext.values,specialMovie:'MV0505',specialPrice:400}},B.createLedger());assert.equal(rescued.movies.history.find(h=>h.id==='MV0505').retiredAt,null);
assert.equal(R.eventsFor({history:[{id:'MV0503',releasedAt:1,retiredAt:2}]},4).length,0);
for(const [tier,floor] of Object.entries({hit:200,special:200,average:2000,bomb:2000})){
  const {id}=db.movies.find(m=>m.tier===tier);
  const state={...poorState,history:[{...poorState.history[0],id}]};
  for(const gross of [floor-1,floor,1999,2000]){
    const ledger={receipts:[{earnedAt:2,films:[{id,gross}]}]};
    for(const venue of ['C01','C02','C03','C04','C05']){
      const result=B.retireLowGross(state,ledger,3,venue,db);
      assert.equal(result.history[0].retiredAt,venue!=='C02'&&gross<floor?3:null,venue+' '+tier+' '+gross);
    }
  }
}
console.log('PASS prior-week-only tier-based retirement, exactly 2000 survives, high cumulative does not protect, zero gross retires, fresh movies excluded, special revenue included and special long-run protection overridden');

const priced=B.pricing('C01',alloc,{ticketFull:360,ticketExtra_VIP:600,maintenance:'15001'});
assert.equal(priced.maintenance,15001);assert.deepEqual(priced.specialHallPrices,[600]);
assert.equal(R.ticketAttendance({...priced,cinemaID:'C01',screenCount:2,attendanceRate:1}),.5);
assert.equal(R.ticketAttendance({...priced,maintenance:15000,cinemaID:'C01',screenCount:2,attendanceRate:1}),0);
const ordinary=db.movies.find(m=>m.tier==='hit');
const maintenanceMovies={...knownMovies,current:[ordinary.id],history:[{id:ordinary.id,releasedAt:1,initial:false,retiredAt:null}]};
const maintenanceContext={database:db,movies:maintenanceMovies,cinemaID:'C01',locationID:'LOC01',allocation:alloc,values:{marketing:5000,ticketFull:360,ticketExtra_VIP:500,featuredFilm:ordinary.id,featuredSlots:6,maintenance:15000,specialMovie:ordinary.id,specialPrice:500}};
const lowMaintenance=B.settle(maintenanceContext),highMaintenance=B.settle({...maintenanceContext,values:{...maintenanceContext.values,maintenance:15001}});
assert(highMaintenance.films[0].dailyViewers>lowMaintenance.films[0].dailyViewers);assert.equal(highMaintenance.films[0].specialGross,lowMaintenance.films[0].specialGross);
console.log('PASS maintenance budget flows through real pricing and weekly gross; regular viewers improve, special sessions unchanged');

assert.throws(()=>B.settle({...context,values:{...values,featuredSlots:0}}),/場次占比錯誤/);

{
  const exhausted={...poorState,current:[]};
  assert.deepEqual(B.retireLowGross(exhausted,poorLedger),exhausted);
  for(const share of [.6,.9]){
    const plan=B.screeningPlan(exhausted,'C01','MV0100',share,poorLedger,1);
    assert.deepEqual(plan.removed,[]);
    assert(exhausted.history.every(h=>plan.shares[h.id]>0));
  }
  console.log('PASS exhausted pools preserve low-gross and Baogong films');
}
