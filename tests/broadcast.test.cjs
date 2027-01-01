const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const store=require('../public/record-store.js');
const data=require('../public/data.json');
const win={PCBLRecordStore:store,PCBL_SNAPSHOT:{...data,S4:[],S5:[]}};
store.setOfficialProvider(()=>win.PCBL_SNAPSHOT);
new Function('window',fs.readFileSync(__dirname+'/../public/record-board.js','utf8'))(win);
const draw=(season='S3',phase='regular',player='Auden',park='ALL')=>win.PCBLRecordBoard.render(player,season,phase,park);
test('Career includes playoffs, selected follows the season and phase',()=>{
 const s=draw();
 assert.match(s,/7-15<.*?\.318/s);assert.match(s,/2-4<.*?\.333/s);
 assert.match(s,/aria-current="true"><td>SEASON 3/);
 assert.match(draw('S1','postseason'),/SELECTED GAMES<.*?1-2<.*?\.333/s);
 assert.match(draw('S1','postseason','Jarvis'),/100%.*?1\.000/s);
 assert.match(draw('S2','postseason'),/width:0%.*?\.000/s);
});
test('No invented percentage for missing scores or upcoming seasons',()=>{
 const s=draw('S3','postseason');
 assert.doesNotMatch(s,/NaN|Infinity/);
 assert.match(s,/SELECTED GAMES<.*?—<.*?PCT —/s);
 assert.equal(s.split('wl-upcoming').length-1,6);
 assert.doesNotMatch(s.split('<details')[0],/OFFICIAL SHEET|NO VERIFIED RECORD/);
 assert.match(s,/details class="wl-notes"/);
});
test('Verified results replace upcoming pills, preserving negative and positive records',()=>{
 win.PCBL_SNAPSHOT.S4=[{name:'Auden',record:'1-0'},{name:'Jason',record:'0-1'}];
 assert.equal(draw('S4').split('wl-upcoming').length-1,3);
 assert.match(draw('S4','regular','Jason'),/aria-current="true"><td>SEASON 4<\/td><td>0-1/);
 assert.equal(draw('S4','regular','Coel').split('wl-upcoming').length-1,3);
});
