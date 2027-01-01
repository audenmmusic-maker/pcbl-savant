// Map the paired columns on each section independently. Never infer a missing
// stat from the previous spreadsheet or use a league average as a player.
(function(root){
 const names=['Auden','Jason','Jarvis','Najee','Coel'];
 const batting=['PA','AB','AVG','OBP','SLG','OPS','K','H','2B','3B','HR','BB','HBP','R','AB/HR','XBH','LATE RUNS','K RATE','ISO','K/BB'];
 const pitching=['ERA','WHIP','IP','K','BB','K/3','DP','HBP','HA','HRA','RA','SV/SVO','NO HITTERS'];
 const normalize=x=>String(x??'').trim().replace(/\s+/g,' ').toUpperCase();
 const blank=x=>['','X','—','-'].includes(x);
 const aliases={'BA':'AVG','HA (HITS AGAINST)':'HA','HRA (HR AGAINST)':'HRA','RA (RUNS-AGAINST)':'RA','3RD+ INN. RUNS':'LATE RUNS'};
 function read(rows){
  const result={regular:{},postseason:{}};
  for(let i=1;i<rows.length;i++){
   const head=rows[i-1].map(normalize), left=head.indexOf('PLAYER');
   if(left<0)continue;
   const label=normalize(rows[i][left]);
   if(!/^(CAREER|SEASON \d+)$/.test(label))continue;
   const code=label==='CAREER'?'ALL TIME':label.replace('SEASON ','S');
   if(result.regular[code])throw Error('Duplicate '+code);
   result.regular[code]=[];result.postseason[code]=[];
   const lines={hitting:{},pitching:{}};
   let side;
   for(let j=i+1;j<rows.length;j++){
    const field=normalize(rows[j][left]);
    if(field==='PLAYER')break;
    if(field==='HITTING'||field==='PITCHING'){side=field.toLowerCase();continue}
    const key=aliases[field]||field;
    if(!side||!(side==='hitting'?batting:pitching).includes(key))continue;
    if(lines[side][key])throw Error('Duplicate stat '+code+' '+field);
    lines[side][key]=rows[j];
   }
   for(const name of names){
    const col=head.indexOf(name.toUpperCase());
    if(col<0||head[col+1]!=='PLAYOFFS'||col!==head.lastIndexOf(name.toUpperCase()))throw Error('Check columns for '+name);
    for(const phase of ['regular','postseason']){
     const k=col+Number(phase==='postseason'),rec=normalize(rows[i][k]);
     const stats={hitting:{},pitching:{},overall:{}};
     for(const [side,fields] of [['hitting',batting],['pitching',pitching]]){
      const src=lines[side],dst=stats[side];
      if(fields.some(key=>!src[key]))throw Error('Missing '+code+' '+side+' row');
      if(fields.every(key=>blank(normalize(src[key][k]))))continue;
      for(const key of fields){
       const value=normalize(src[key][k]);
       if(key==='SV/SVO'){
        if(!/^\d+\/\d+$/.test(value))throw Error('Save format '+name);
        [dst.SV,dst.SVO]=value.split('/').map(Number);
        if(dst.SV>dst.SVO)throw Error('Save count '+name);
        if(dst.SVO)dst['SV%']=100*dst.SV/dst.SVO;
       }else{
        if(blank(value)&&((key==='AB/HR'&&!dst.HR)||(key==='K/BB'&&!dst.BB)))continue;
        // DP can be unreported. Keep it absent instead of inventing a zero.
        if(key==='DP'&&blank(value))continue;
        const number=key==='K RATE'?value.replace(/%$/,''):value;
        const rate=['AVG','OBP','SLG','OPS','ISO','AB/HR','K RATE','K/BB','ERA','WHIP','K/3'].includes(key);
        if(!/^\d+(\.\d+)?$/.test(number)&&!(rate&&/^\.\d+$/.test(number)))throw Error([code,name,phase,key,value].join(' '));
        dst[key]=parseFloat(value);
       }
      }
     }
     const h=stats.hitting,p=stats.pitching;
     if(!h.PA&&!p.IP){if(!blank(rec))throw Error('Missing player stats');continue}
     if(!/^\d+-\d+$/.test(rec)&&!(name==='Coel'&&blank(rec)))throw Error('Record '+name);
     if(h.PA&&(h.PA!==h.AB+h.BB+h.HBP||h.H>h.AB||h.XBH!==h['2B']+h['3B']+h.HR))throw Error('Batting totals '+name);
     if(p.IP&&(!Number.isInteger(2*p.IP)||p.HRA>p.HA))throw Error('Pitching totals '+name);
     result[phase][code].push({name,record:blank(rec)?null:rec,stats});
    }
   }
  }
  for(const [phase,sets] of Object.entries(result)){
   for(const key of ['ALL TIME','S1','S2','S3']){
    const group=sets[key];
    if(!group||(!group.length&&!(phase==='postseason'&&key==='S3')))throw Error('Missing '+phase+' '+key);
    const sum=(side,k)=>group.reduce((a,v)=>a+(v.stats[side][k]||0),0);
    for(const [bat,pit] of [['H','HA'],['HR','HRA'],['K','K'],['BB','BB'],['HBP','HBP'],['R','RA']])
     if(sum('hitting',bat)!==sum('pitching',pit))throw Error('Unbalanced '+key+' '+bat);
   }
  }
  return result;
 }
 root.PCBLReadRebuild=read;
})(globalThis);
