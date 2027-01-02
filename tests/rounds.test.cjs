const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w={};w.window=w;vm.createContext(w);
for(const f of ['data','versus-data','play-database','future-stats','park-data','park-stats','pitching-advanced','record-store','record-board','unified-data'])
 vm.runInContext(fs.readFileSync(__dirname+'/../public/'+f+'.js','utf8'),w);
const profile=(name,stage,season='ALL TIME',park='ALL')=>w.PCBLUnified.profile(name,season,stage,park);
test('Playoff rounds partition archived playoff counts and records',()=>{
 for(const season of ['S1','S2'])for(const {name,stats} of w.PCBL_POSTSEASON[season]){
  const parts=['wild_card','championship'].map(stage=>profile(name,stage,season)).filter(Boolean);
  for(const [side,keys] of [['hitting',['PA','AB','H','HR','R','LATE RUNS','BB','K','HBP']],['pitching',['IP','K','BB','HBP','HA','HRA','RA','SV','SVO','NO HITTERS']]])
   for(const k of keys)assert.equal(parts.reduce((n,p)=>n+p.stats[side][k],0),stats[side][k],season+' '+name+' '+k);
 }
 assert.equal(profile('Jarvis','championship').record,'4-0');
 assert.equal(profile('Auden','championship').record,'0-2');
 assert.equal(profile('Auden','wild_card').record,'2-1');
 assert.equal(profile('Jason','championship'),null);
 assert.equal(profile('Auden','wild_card','S1','MURPHY PARK'),null);
 assert.equal(profile('Auden','wild_card','S1','PCBL HOME FIELD').stats.hitting.PA,12);
});
test('S3 Wild Card survives a live refresh once, including saves and opponent rates',()=>{
 const g=w.PCBLParkStats.roundGames('wild_card').find(x=>x.season==='S3');
 const initial=w.PCBLPlayDB.games();
 for(const list of [initial,[...initial,{...g,runsByInning:undefined}]]){
  assert.equal(w.PCBLPlayDB.replace(list).ok,true);
  for(const [name,pa,sv,bf] of [['Auden',14,1,16],['Jarvis',16,0,14]]){
   const p=profile(name,'wild_card','S3');
   assert.deepEqual([p.games,p.stats.hitting.PA,p.stats.pitching.SV,p.stats.pitching.IP,p.stats.pitching['NO HITTERS']],[1,pa,sv,4,1]);
   assert.equal(w.PCBLPitchingAdvanced.metrics(p,'S3').__log.BF,bf);
   assert.equal(profile(name,'championship','S3'),null);
  }
 }
 w.PCBLPlayDB.replace(initial);
});
