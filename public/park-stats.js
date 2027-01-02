/* Event-derived park splits. Official season totals remain in data.js/app.js. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.PCBLParkStats=api;})(typeof window==='undefined'?globalThis:window,function(root){
'use strict';
const names=['Auden','Jason','Jarvis','Najee','Coel'],outs=new Set(['K','GO','FO','PO','LO']);
const rate=(n,d)=>d>0?n/d:undefined;
function games(){return root.PCBLPlayDB?.games()||root.PCBL_VERSUS||[]}
const roundLabels={wild_card:'WILD CARD',championship:'CHAMPIONSHIP SERIES'};
// The saved registry ends before the S3 Wild Card. Keep its logged PAs
// available during sync, and prefer a live copy by game ID once loaded.
function wildCardLog(){
 const g={id:'S3:wild_card:1',season:'S3',phase:'postseason',stage:'wild_card',number:1,
  top:'Auden',bottom:'Jarvis',score:[1,0],runsByInning:{top:[0,0,0,1],bottom:[0,0,0,0]},events:[]};
 const halves=['BB GO K','BB HBP GO HBP GO','HBP K K','HBP K BB BB K',
  'GO K','K K','HBP BB HBP BB K GO','HBP GO BB GO'];
 halves.forEach((line,i)=>{
  const half=i%2?'bottom':'top',inning=Math.floor(i/2)+1;
  for(const result of line.split(' '))g.events.push({id:g.id+':'+(g.events.length+1),
   half,inning,batter:g[half],pitcher:i%2?g.top:g.bottom,result});
 });
 return g;
}
const wildCard=wildCardLog();
function roundGames(stage){
 const list=games().filter(g=>g.phase==='postseason'&&g.stage===stage);
 if(stage!=='wild_card')return list;
 const i=list.findIndex(g=>g.id===wildCard.id);
 if(i<0)list.push(wildCard);
 else{
  const g=list[i];
  if(!g.runsByInning&&g.top===wildCard.top&&g.bottom===wildCard.bottom&&
    (!g.score||g.score.join()===wildCard.score.join())&&g.events.length===wildCard.events.length&&
    g.events.every((e,j)=>['inning','half','result','pitcher','batter'].every(k=>e[k]===wildCard.events[j][k])))
   list[i]={...g,score:wildCard.score,runsByInning:wildCard.runsByInning};
 }
 return list;
}
function roundTotals(h,p,bat,pit){
 const scored=runsAllowed(bat);
 if(scored!==undefined)h.R=scored;
 const late=bat.filter(x=>x.event.inning>=3);
 if(bat.length)h['LATE RUNS']=late.length?runsAllowed(late):0;
 const appearances=[...new Set(pit.map(x=>x.game))];
 const included=new Set(pit.map(x=>x.event));
 if(appearances.length&&appearances.every(g=>g.score&&g.events.every(e=>e.pitcher!==pit[0].event.pitcher||included.has(e)))){
  p['NO HITTERS']=appearances.filter(g=>!pit.some(x=>x.game===g&&['1B','2B','3B','HR'].includes(x.event.result))).length;
 }
}
function scoped(season='ALL TIME',park='ALL',phase='regular'){return (roundLabels[phase]?roundGames(phase):games().filter(g=>phase==='both'||g.phase===phase)).filter(g=>season==='ALL TIME'||g.season===season).flatMap(game=>game.events.map(event=>({game,event,park:root.PCBLParkData?.resolve(game,event)||null}))).filter(x=>park==='ALL'||x.park===park)}
// Runs on each PA, in order, for historical half-innings split across fields.
// Check the sequence and the inning total before using a split.
const scoringPlays={
 'S2:regular:3:top:1':['BB HBP GO HBP BB BB 1B GO',[0,0,0,0,1,1,1,0]],
 'S2:regular:3:top:2':['HBP BB BB BB K K',[0,0,0,1,0,0]],
 'S3:regular:9:top:1':['GO BB BB HR BB K',[0,0,0,3,0,0]]
};
function runsAllowed(entries){
 if(!entries.length)return;
 const selected=new Map();
 for(const {game,event} of entries){
  if(!selected.has(game))selected.set(game,new Set());
  selected.get(game).add(event);
 }
 let total=0;
 for(const [game,inScope] of selected){
  for(const [index,half] of ['top','bottom'].entries()){
   const side=game.events.filter(e=>e.half===half);
   if(!side.some(e=>inScope.has(e)))continue;
   const final=game.score?.[index],line=game.runsByInning?.[half];
   const valid=n=>Number.isInteger(n)&&n>=0;
   if(!Array.isArray(line)||!line.every(valid)){
    if(valid(final)&&side.every(e=>inScope.has(e))){total+=final;continue}
    return;
   }
   if(valid(final)&&line.reduce((a,b)=>a+b,0)!==final)return;
   for(const inning of new Set(side.map(e=>e.inning))){
    const group=side.filter(e=>e.inning===inning);
    if(!group.some(e=>inScope.has(e)))continue;
    const runs=line[inning-1];
    if(!valid(runs))return;
    if(!runs||group.every(e=>inScope.has(e))){total+=runs;continue}
    const split=scoringPlays[[game.id,half,inning].join(':')];
    if(!split||split[0]!==group.map(e=>e.result).join(' ')||
       split[1].reduce((a,b)=>a+b,0)!==runs)return;
    group.forEach((e,i)=>{if(inScope.has(e))total+=split[1][i]});
   }
  }
 }
 return total;
}
function aggregate(events,who,side,phase){const e=who?events.filter(x=>x.event[side==='hitting'?'batter':'pitcher']===who):events;const c=root.PCBLPlayDB.count(e);const s={...c,outs:c.OUT};if(side==='hitting'){s.XBH=s['2B']+s['3B']+s.HR;s.ISO=s.SLG!==null&&s.AVG!==null?s.SLG-s.AVG:undefined;s['AB/HR']=rate(s.AB,s.HR);s['HR/PA']=rate(s.HR,s.PA);s['BB%']=rate(s.BB*100,s.PA);s['K%']=rate(s.K*100,s.PA);s['BABIP*']=rate(s.H-s.HR,s.AB-s.K-s.HR);s['K/BB']=rate(s.K,s.BB);s['BB/K']=rate(s.BB,s.K);s['XBH%']=rate(s.XBH*100,s.H)}else{s.BF=s.PA;s.IP=s.OUT/2;
 const allowed=runsAllowed(e);
 if(allowed!==undefined){s.RA=allowed;s.ERA=rate(3*allowed,s.IP)}
 s.HA=s.H;s.HRA=s.HR;s.WHIP=rate(s.HA+s.BB+(roundLabels[phase]?s.HBP:0),s.IP);s['K/3']=rate(s.K*3,s.IP);for(const key of ['HA','HRA','BB','HBP'])s[key+'/3']=rate(s[key]*3,s.IP)}return s}
function profile(name,season='ALL TIME',park='ALL',phase='regular'){let events=scoped(season,park,phase),bat=events.filter(x=>x.event.batter===name),pit=events.filter(x=>x.event.pitcher===name),counts={};for(let x of [...bat,...pit]){let key=x.park||'UNASSIGNED';(counts[key]??=new Set()).add(x.game.id)}let parks=Object.fromEntries(Object.entries(counts).map(([key,set])=>[key,set.size])),profileGames=[...new Map([...bat,...pit].map(x=>[x.game.id,x.game])).values()],wins=0,losses=0;for(let g of profileGames){if(!Array.isArray(g.score)||g.score.length<2)continue;let isTop=g.top===name,isBottom=g.bottom===name;if(!isTop&&!isBottom)continue;let mine=isTop?Number(g.score[0]):Number(g.score[1]),theirs=isTop?Number(g.score[1]):Number(g.score[0]);if(!Number.isFinite(mine)||!Number.isFinite(theirs)||mine===theirs)continue;if(mine>theirs)wins++;else losses++}const pitching=aggregate(pit,null,'pitching',phase);
 const decisions=[...new Set(pit.map(x=>x.game))].map(g=>root.PCBLFutureStats?.saveLine(g,name,park));
 if(decisions.length&&decisions.every(Boolean)){
  for(const k of ['SV','SVO'])pitching[k]=decisions.reduce((n,d)=>n+d[k],0);
  if(pitching.SVO)pitching['SV%']=100*pitching.SV/pitching.SVO;
 }
 const hitting=aggregate(bat,null,'hitting');
 if(roundLabels[phase])roundTotals(hitting,pitching,bat,pit);
 return {name,season,phase,park,record:(wins+losses)?wins+'-'+losses:null,stats:{hitting,pitching},parks,games:profileGames.length,source:'GAME LOG SPLIT'}}
const factorKeys={hitting:['AVG','OBP','SLG','OPS','ISO','BABIP*','XBH%','HR/PA','AB/HR','K/BB','BB/K','BB%','K%'],pitching:['WHIP','K/3','HA/3','HRA/3','BB/3','HBP/3']};
function factors(park){const all=scoped('ALL TIME','ALL','both').filter(x=>x.park),here=all.filter(x=>x.park===park),out={hitting:{},pitching:{},pa:here.length,leaguePA:all.length};for(let side of ['hitting','pitching']){let a=aggregate(here,null,side),base=aggregate(all,null,side),exposure=side==='hitting'?a.PA:a.PA;for(let key of factorKeys[side]){let raw=a[key],lg=base[key],weight=exposure/(exposure+60);out[side][key]=raw!==undefined&&lg>0?100*(1+(raw/lg-1)*weight):undefined}}return out}
function neutral(value,side,key,park){if(!park||park==='ALL'||!Number.isFinite(value))return undefined;let f=factors(park)[side]?.[key];return f>0?value/(f/100):undefined}
function seasons(){return [...new Set(games().map(g=>g.season))].sort((a,b)=>Number(a.slice(1))-Number(b.slice(1)))}
return {roundLabels,roundGames,names,scoped,aggregate,profile,factors,neutral,seasons,factorKeys};
});
