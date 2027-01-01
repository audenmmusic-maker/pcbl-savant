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
