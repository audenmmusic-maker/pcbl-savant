(function(){'use strict';
const parks=['PCBL HOME FIELD','MURPHY PARK','POLO RINK'];
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function matching(name,season,phase,park){if(window.PCBLParkStats?.roundLabels?.[phase])return window.PCBLParkStats.roundGames(phase).filter(g=>(season==='ALL TIME'||g.season===season)&&window.PCBLRecordStore.sideOf(g,name)>=0&&(park==='ALL'||g.events.some(e=>window.PCBLParkData?.resolve(g,e)===park)));return (window.PCBL_VERSUS||[]).filter(g=>(season==='ALL TIME'||g.season===season)&&(phase==='both'||g.phase===phase)&&window.PCBLRecordStore.sideOf(g,name)>=0&&(park==='ALL'||(g.events||[]).some(e=>window.PCBLParkData?.resolve(g,e)===park)));}
function tally(list,name){let w=0,l=0,missing=0;for(const g of list){if(!Array.isArray(g.score)||g.score.length!==2||g.score.some(x=>x===null||x==='')||!Number.isFinite(Number(g.score[0]))||!Number.isFinite(Number(g.score[1]))||+g.score[0]===+g.score[1]){missing++;continue}const side=window.PCBLRecordStore.sideOf(g,name);if(side<0)continue;let mine=+g.score[side],theirs=+g.score[1-side];if(mine>theirs)w++;else l++}return {w,l,missing,total:list.length,known:w+l};}
function render(name,season,phase,park){if(!name)return '';const store=window.PCBLRecordStore;if(!store)return '';
 const selected=store.get(name,season,phase,park),regular=store.get(name,season,'regular','ALL'),postseason=store.get(name,season,'postseason','ALL'),combined=store.get(name,season,'both','ALL'),careerPost=store.get(name,'ALL TIME','postseason','ALL');
 const career=store.get(name,'ALL TIME','both','ALL');
 const period=season==='ALL TIME'?'CAREER':season;
 const stage=phase==='both'?'ALL GAMES':(window.PCBLParkStats?.roundLabels?.[phase]||phase.toUpperCase());
 const cards=[['CAREER · ALL GAMES',career],['SELECTED GAMES',selected],[period+' · REGULAR SEASON',regular],[period+' · POSTSEASON',postseason],[season==='ALL TIME'?'ALL GAMES':period+' · ALL GAMES',combined],['CAREER POSTSEASON',careerPost]];
 function meter(r){
   if(!r.known)return '<div class="wl-pct">PCT —</div>';
   const rate=r.w/(r.w+r.l);
   return `<div class="wl-pct"><span class="wl-track" aria-hidden="true"><i style="width:${rate*100}%"></i></span><span>WIN PCT <b>${rate.toFixed(3).replace(/^0/,'')}</b></span></div>`;
 }
 const tiles=cards.map(([title,r],i)=>`<div class="record-pill ${i===0?'wl-hero':i===1?'wl-selection':''}">
   <small>${esc(title)}</small><strong>${esc(r.text)}</strong>${i<2?meter(r):''}</div>`).join('');
 const current=active=>active?' class="record-current" aria-current="true"':'';
 const parkRows=['ALL',...parks].map(pk=>{
   const r=store.get(name,season,phase,pk);
   return `<tr${current(park===pk)}><td>${esc(pk==='ALL'?'ALL BALLPARKS':pk)}</td><td>${esc(r.text)}</td><td>${esc(r.source)}</td></tr>`;
 }).join('');
 const seasons=store.seasons();
 const latest=Math.max(0,...seasons.filter(s=>store.started?.(s)||store.get(name,s,'both','ALL').known).map(s=>Number(s.slice(1))));
 const seasonRows=['ALL TIME',...seasons].map(s=>{
   const label=s==='ALL TIME'?'CAREER':'SEASON '+s.slice(1);
   const values=['regular','postseason','both'].map(ph=>store.get(name,s,ph,'ALL'));
   const upcoming=Number(s.slice(1))>latest&&values.every(r=>!r.total&&!r.known);
   return `<tr${current(s===season)}><td>${esc(label)}</td>${values.map(r=>`<td>${upcoming?'<span class="wl-upcoming">UPCOMING</span>':esc(r.text)}</td>`).join('')}</tr>`;
 }).join('');
 const appearances=[];
 if((phase==='regular'||phase==='both')&&(name==='Coel'||name==='Jason')){
   for(const [s,id,label] of [['S1','S1:regular:4','COEL'],['S3','S3:regular:1','BOSTON YORKERS']]){
     if(season!=='ALL TIME'&&season!==s)continue;
     const game=store.games(name,s,'regular',park).find(g=>g.id===id);
     if(!game)continue;
     const result=tally([game],name),side=store.sideOf(game,name);
     if(!result.known)continue;
     appearances.push(`<span>${s} G${game.number} · ${label} <b>${result.w?'W':'L'} ${Number(game.score[side])}–${Number(game.score[1-side])}</b> vs ${esc(side===1?game.top:game.bottom)}</span>`);
   }
 }
 const notes=cards.filter(([,r])=>r.missing).map(([title,r])=>`<li>${esc(title)} · ${r.missing} missing results</li>`).join('');
 return `<section class="player-record-board">
 <h3>WIN–LOSS RECORDS <span>${esc(period)} · ${esc(stage)}</span></h3>
 <div class="record-summary">${tiles}</div>
 ${appearances.length?'<div class="wl-appearances">'+appearances.join('')+'</div>':''}
 <details open><summary>RECORD BY SEASON · REGULAR / POSTSEASON</summary>
 <div class="wl-scroll"><table><thead><tr><th>SEASON</th><th>REGULAR</th><th>POSTSEASON</th><th>ALL GAMES</th></tr></thead><tbody>${seasonRows}</tbody></table></div></details>
 <details><summary>RECORD BY BALLPARK · ${esc(period)} · ${esc(stage)}</summary>
 <div class="wl-scroll"><table class="wl-parks"><thead><tr><th>FIELD</th><th>W–L</th><th>SOURCE</th></tr></thead><tbody>${parkRows}</tbody></table></div></details>
 <details class="wl-notes"><summary>Data &amp; Verification Notes</summary>
 <p class="record-note">Regular-season records come from the official stat sheet. For postseason records across all ballparks, Savant uses the playoff sheet when available, historical summaries for S1–S2, and verified game scores for later games. Ballpark records require final scores. New verified results appear when the logs refresh.</p>
 <p class="record-note">An asterisk (*) marks a partial record. Win percentage uses games with known results. A dash (—) means the record is unavailable. Career includes all ballparks and both phases. Selected games follow your filters.</p>${notes?'<ul class="record-note">'+notes+'</ul>':''}</details></section>`;
}
window.PCBLRecordBoard={render,matching,tally};
})();
