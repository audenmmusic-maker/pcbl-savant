const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const rows=require('./rebuild.json');
const ctx={console,Event,dispatchEvent(){},document:{getElementById:()=>({})},syncSeasonOptions(){}};
ctx.window=ctx;vm.createContext(ctx);
const file=f=>fs.readFileSync(__dirname+'/../public/'+f+'.js','utf8');
for(const f of ['data','versus-data','play-database','record-store','future-stats','unified-data','rebuild'])vm.runInContext(file(f),ctx);
const app=file('app');
vm.runInContext(app.split('\n').slice(0,31).join('\n')+'\n'+app.split('\n').filter(x=>/^function (roster|safe|gamesPlayed|seasonCodes|leagueRows|leagueAverage)\(|^for\(let key of \[.IP.,.K.,.HA.|^for\(let key of \[.PA.,.AB.,.H.,.R.|^const FULL_SEASON/.test(x)).join('\n')+'\n'+app.slice(app.indexOf('function acceptRebuild'),app.indexOf('let seasonFeedRequests')),ctx);
const csv=rows=>rows.map(r=>r.map(x=>JSON.stringify(x)).join(',')).join('\r\n');
ctx.acceptRebuild(csv(rows));
ctx.acceptRebuild(csv(rows.map(r=>['',...r.slice(0,1),...r.slice(3,5),...r.slice(1,3),...r.slice(5)])));
assert.throws(()=>ctx.acceptRebuild(csv(rows.filter(r=>r[0]!=='IP'))));
const db=ctx.PCBLPlayDB;
assert.equal(db.status().events,1014);
assert.equal(db.reconcile().filter(x=>x.status!=='MATCH').length,0);
let totals=0;
for(const [phase,src] of [['regular',ctx.PCBL_SNAPSHOT],['postseason',ctx.PCBL_POSTSEASON]]){
 for(const [s,list] of Object.entries(src))for(const player of list){
  const who=ctx.PCBLUnified.profile(player.name,s,phase,'ALL');
  const coelRecords={'ALL TIME':'1-1',S1:'1-0',S3:'0-1'};
  assert.equal(who.record,phase==='regular'&&player.name==='Coel'?coelRecords[s]:player.record);
  assert.deepEqual(who.stats,player.stats);totals++;
  const plays=db.games().filter(g=>g.phase===phase&&(s==='ALL TIME'||g.season===s)).flatMap(g=>g.events);
  const h=db.count(plays.filter(e=>e.batter===player.name)),p=db.count(plays.filter(e=>e.pitcher===player.name));
  for(const key of ['PA','AB','H','2B','3B','HR','K','BB','HBP'])assert.equal(h[key],player.stats.hitting[key]??0);
  for(const [key,value] of Object.entries({IP:p.OUT/2,HA:p.H,HRA:p.HR,K:p.K,BB:p.BB,HBP:p.HBP}))assert.equal(value,player.stats.pitching[key]);
 }
}
assert.equal(ctx.leagueAverage('S3').pi.WHIP.toFixed(2),'3.37');
console.log('Matched profiles:',totals,db.status());

// First S3 wild card update uses leading decimals and leaves DP unreported.
const wildCard=structuredClone(rows);
const start=wildCard.findIndex(row=>row[0]==='SEASON 3');
const header=wildCard[start-1];
const lines=[
 ['Auden','1-0 — HITTING 14 8 .000 .429 .000 .429 5 0 0 0 0 3 3 1 — 0 1 35.71% .000 1.67 PITCHING 0.00 2.00 4 4 4 3 — 4 0 0 0 1/1 1'],
 ['Jarvis','0-1 — HITTING 16 8 .000 .500 .000 .500 4 0 0 0 0 4 4 0 — 0 0 25% .000 1.00 PITCHING 0.75 1.50 4 5 3 3.75 — 3 0 0 1 0/0 1']
];
for(const [name,line] of lines){
 const col=header.indexOf(name.toUpperCase())+1;
 line.split(' ').forEach((v,i)=>wildCard[start+i][col]=v);
}
ctx.acceptRebuild(csv(wildCard));
for(const [name,record,pa,obp,sv] of [['Auden','1-0',14,.429,1],['Jarvis','0-1',16,.500,0]]){
 const p=ctx.PCBLUnified.profile(name,'S3','postseason','ALL');
 const {hitting:h,pitching:q}=p.stats;
 assert.deepEqual([p.record,h.PA,h.OBP,q.IP,q.SV,q.SVO,q.DP],[record,pa,obp,4,sv,sv,undefined]);
}
for(const [field,value] of [['PA','—'],['OBP','.4.29'],['SV/SVO','2/1'],['PA','.14']]){
 const invalid=structuredClone(wildCard);
 invalid.slice(start).find(row=>row[0]===field)[header.indexOf('AUDEN')+1]=value;
 assert.throws(()=>ctx.acceptRebuild(csv(invalid)));
}

// The first WC was entered before the career totals were updated.
const playoff=name=>ctx.PCBLUnified.profile(name,'ALL TIME','postseason','ALL');
for(const [name,record,pa,ip,sv,svo] of [['Auden','2-3',65,14.5,1,2],['Jarvis','4-1',75,17,0,0]]){
 const p=playoff(name);
 assert.equal(ctx.PCBLUnified.profile(name,'S3','postseason','ALL').games,1);
 assert.deepEqual([p.record,p.games,p.stats.hitting.PA,p.stats.pitching.IP,p.stats.pitching.SV,p.stats.pitching.SVO],[record,5,pa,ip,sv,svo]);
 assert.equal(p.source,'COMBINED PLAYOFF SEASONS');
}
const updated=structuredClone(ctx.PCBLUnified.postseason());
updated['ALL TIME']=updated['ALL TIME'].map(p=>['Auden','Jarvis'].includes(p.name)?{name:p.name,record:playoff(p.name).record,stats:playoff(p.name).stats}:p);
ctx.PCBLUnified.configure({getPostseason:()=>updated});
for(const [name,pa] of [['Auden',65],['Jarvis',75]]){
 assert.equal(playoff(name).source,'OFFICIAL POSTSEASON SHEET');
 assert.equal(playoff(name).stats.hitting.PA,pa);
}
