const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['data','versus-data','park-data','record-store','record-board'])vm.runInContext(fs.readFileSync(__dirname+'/../public/'+f+'.js','utf8'),ctx);
const store=ctx.PCBLRecordStore,board=ctx.PCBLRecordBoard;
test('Coel has one solo win and one Boston appearance, with separate fields',()=>{
 assert.equal(store.get('Coel','S1').text,'1-0');
 assert.equal(store.get('Coel','S3').text,'0-1');
 assert.equal(store.get('Coel').text,'1-1');
 assert.equal(store.get('Coel','ALL TIME','regular','MURPHY PARK').text,'0-1');
 assert.equal(store.get('Coel','ALL TIME','regular','PCBL HOME FIELD').text,'1-0');
 const html=board.render('Coel','ALL TIME','regular','ALL');
 assert.match(html,/COEL <b>W 8–5/);assert.match(html,/BOSTON YORKERS <b>L 1–7/);assert.match(html,/\.500/);
});
test('Jason has exactly six distinct S3 games with the shared loss included once',()=>{
 const list=store.games('Jason','S3','regular','ALL');
 assert.deepEqual(Array.from(list,g=>g.number),[1,5,7,8,10,11]);
 assert.equal(new Set(list.map(g=>g.id)).size,6);
 assert.equal(store.get('Jason','S3').text,'1-5');
 assert.equal(store.get('Jason').text,'2-10');
 assert.equal(list.filter(g=>g.score[store.sideOf(g,'Jason')]>g.score[1-store.sideOf(g,'Jason')]).length,1);
 assert.equal(list.flatMap(g=>g.events).filter(e=>e.batter==='Jason').length,78);
 const shared=list[0];assert.equal(shared.events.filter(e=>e.batter==='Jason').length,13);
 assert.equal(shared.events.filter(e=>e.pitcher==='Jason').length,5);
 assert.equal(shared.events.filter(e=>e.pitcher==='Coel').length,14);
 assert.equal(ctx.PCBL_VERSUS.filter(g=>g.id===shared.id).length,1);
 assert.equal(board.render('Jason','S3','regular','ALL').split('BOSTON YORKERS').length-1,1);
 assert.equal(ctx.PCBL_SNAPSHOT.S3.filter(p=>p.record).reduce((n,p)=>n+Number(p.record.split('-')[1]),0),12);
});
