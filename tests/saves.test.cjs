const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const w={};w.window=w;vm.createContext(w);
for(const f of ['data','versus-data','play-database','future-stats','park-data','park-stats'])vm.runInContext(fs.readFileSync(__dirname+'/../public/'+f+'.js','utf8'),w);
const line=w.PCBLFutureStats.saveLine;
test('All saved SV/SVO match inning scores and park splits',()=>{
 let n=0;
 for(const [phase,src] of [['regular',w.PCBL_SNAPSHOT],['postseason',w.PCBL_POSTSEASON]])
 for(const [s,list] of Object.entries(src))for(const {name,stats:{pitching:p}} of list){
  const split=park=>w.PCBLParkStats.profile(name,s,park,phase).stats.pitching;
  const all=split('ALL'),parks=['PCBL HOME FIELD','MURPHY PARK','POLO RINK'].map(split);
  for(const k of ['SV','SVO']){
   assert.equal(all[k],p[k],name+' '+s+' '+phase+' '+k);
   assert.equal(parks.reduce((a,x)=>a+(x[k]||0),0),p[k]);
  }
  n++;
 }
 assert.equal(n,27);
});
test('Three-run lead blown, ten-run lead excluded, and extra innings counted',()=>{
 const read=(id,name)=>Object.values(line(w.PCBL_VERSUS.find(g=>g.id===id),name));
 assert.deepEqual(read('S3:regular:7','Auden'),[0,1]);
 assert.deepEqual(read('S1:regular:3','Auden'),[0,0]);
 const game={score:[1,0],runsByInning:{top:[0,0,0,1],bottom:[0,0,0,0]},events:[1,2,3,4].flatMap(inning=>[{inning,half:'top',pitcher:'Jarvis'},{inning,half:'bottom',pitcher:'Auden'}])};
 assert.deepEqual(Object.values(line(game,'Auden')),[1,1]);
 assert.deepEqual(Object.values(line(game,'Jarvis')),[0,0]);
 assert.equal(line({...game,runsByInning:null},'Auden'),null);
});
