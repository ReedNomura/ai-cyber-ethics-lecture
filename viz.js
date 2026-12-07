// viz.js — interactive timeline (#timeline-viz) and CVE time-series chart (#cve-viz).
// Owner: Claude (see COORDINATION.md). No dependencies; works offline.
// Reads globals from content.js: timeline, sources, cveSeries, cveMeta, aiMilestones, cveQuarterly (optional).
(function(){
'use strict';
const NS='http://www.w3.org/2000/svg';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const svg=(tag,attrs={},parent)=>{const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);if(parent)parent.appendChild(n);return n};
const fmt=n=>Number(n).toLocaleString('en-US');
const CATS={
 incident:{label:'Attack / incident',color:'var(--viz-incident)'},
 outage:{label:'Outage (no attacker)',color:'var(--viz-outage)'},
 policy:{label:'Industry policy',color:'var(--viz-policy)'},
 gov:{label:'Government action',color:'var(--viz-gov)'},
 tech:{label:'Technology',color:'var(--viz-tech)'},
 ai:{label:'AI milestone',color:'var(--viz-ai)'}};
const CAT_ORDER=['incident','policy','outage','gov','tech','ai'];
const SHAPES={incident:'circle',outage:'diamond',policy:'square',gov:'hex',tech:'triangle',ai:'star'}; // secondary encoding: identity never color-alone

function srcLink(k){const s=typeof sources!=='undefined'&&sources[k];return s?`<a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`:''}
function shapePath(kind,x,y,r){
 switch(kind){
  case'diamond':return`M${x},${y-r*1.25}L${x+r*1.25},${y}L${x},${y+r*1.25}L${x-r*1.25},${y}Z`;
  case'square':return`M${x-r},${y-r}h${2*r}v${2*r}h${-2*r}Z`;
  case'triangle':return`M${x},${y-r*1.3}L${x+r*1.2},${y+r*0.9}L${x-r*1.2},${y+r*0.9}Z`;
  case'hex':{let d='';for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;d+=(i?'L':'M')+(x+r*1.2*Math.cos(a)).toFixed(1)+','+(y+r*1.2*Math.sin(a)).toFixed(1)}return d+'Z'}
  case'star':{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*0.55:r*1.35;d+=(i?'L':'M')+(x+rr*Math.cos(a)).toFixed(1)+','+(y+rr*Math.sin(a)).toFixed(1)}return d+'Z'}
  default:return`M${x-r},${y}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0`;}
}
function legendGlyph(cat){return`<svg class="viz-glyph" viewBox="-8 -8 16 16" aria-hidden="true"><path d="${shapePath(SHAPES[cat],0,0,5)}" fill="${CATS[cat].color}"/></svg>`}
const presenting=()=>document.body.classList.contains('presenting');
function decYear(d){const m=String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);if(!m)return NaN;return +m[1]+((m[2]?+m[2]-1:5.5)+(m[3]?(+m[3]-1)/31:0.5))/12}

/* ---------------- TIMELINE ---------------- */
// Piecewise scale: recent years are dense, so they get more room. [startYear, endYear, share of width, era name]
const ERAS=[[1970,1999,.15,'Origins'],[1999,2010,.15,'Web at scale'],[2010,2020,.2,'Nation-states & ransomware'],[2020,2023,.17,'AI arrives'],[2023,2027,.33,'The agent era']];
function makeScale(x0,w){
 return y=>{let acc=0;for(const[a,b,s]of ERAS){if(y<=b||b===2027){const t=Math.min(1,Math.max(0,(y-a)/(b-a)));return x0+w*(acc+s*t)}acc+=s}return x0+w};
}
function renderTimeline(root){
 if(!root||typeof timeline==='undefined')return;
 const events=timeline.map((e,i)=>Array.isArray(e)?{label:e[0],title:e[1],text:e[2],src:e.slice(3),cat:'incident',date:e[0]}:e)
  .map((e,i)=>({...e,id:e.id||'ev'+i,t:decYear(e.date),cat:CATS[e.cat]?e.cat:'tech'}))
  .filter(e=>!isNaN(e.t)).sort((a,b)=>a.t-b.t);
 const active=new Set(CAT_ORDER.filter(c=>events.some(e=>e.cat===c)));
 let sel=events.findIndex(e=>/mafiaboy/i.test(e.title));if(sel<0)sel=0;
 let zoom=1;const ZMAX=8;
 root.classList.add('viz-root');
 root.innerHTML=`
  <div class="viz-head"><div><p class="viz-kicker">Interactive timeline · ${events.length} events, 1971–2026</p>
   <h3 class="viz-title">How we got here: attacks, outages, laws and AI</h3></div>
   <div class="viz-filters" role="group" aria-label="Show event types">${[...active].map(c=>`<button type="button" class="viz-chip" data-cat="${c}" aria-pressed="true">${legendGlyph(c)}${esc(CATS[c].label)}</button>`).join('')}</div></div>
  <div class="viz-zoombar" role="group" aria-label="Zoom the timeline">
   <button type="button" class="viz-btn viz-zbtn" data-z="out" aria-label="Zoom out">−</button>
   <button type="button" class="viz-btn viz-zbtn" data-z="in" aria-label="Zoom in">+</button>
   <span class="viz-zsep" aria-hidden="true"></span>
   ${ERAS.map(([a,b,,n],i)=>`<button type="button" class="viz-btn viz-era-btn" data-era="${i}">${a===1970?1971:a}–${b===2027?2026:b}</button>`).join('')}
   <button type="button" class="viz-btn viz-era-btn" data-era="all" aria-pressed="true">All</button>
   <span class="viz-zhint">Ctrl/⌘ + scroll or pinch to zoom · drag to pan</span>
  </div>
  <div class="viz-track-wrap" tabindex="-1"><div class="viz-track"></div></div>
  <div class="viz-tip" role="tooltip" hidden></div>
  <div class="viz-detail" aria-live="polite"></div>`;
 const wrap=root.querySelector('.viz-track-wrap'),track=root.querySelector('.viz-track'),tip=root.querySelector('.viz-tip'),detail=root.querySelector('.viz-detail');

 function draw(){
  const P=presenting(),W=Math.round(Math.max(960,wrap.clientWidth||960)*zoom),padL=16,padR=24,laneH=P?24:46,top=P?26:46,lanes=[...CAT_ORDER].filter(c=>events.some(e=>e.cat===c));
  const H=top+lanes.length*laneH+(P?24:30);const x=makeScale(padL,W-padL-padR);
  track.innerHTML='';const s=svg('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,class:'viz-svg',role:'group','aria-label':'Timeline of events. Use Tab to move between events and Enter to open details.'},track);
  // era bands
  let acc=0;ERAS.forEach(([a,b,sh,name],i)=>{const x0=x(a),x1=x(Math.min(b,2027));svg('rect',{x:x0,y:0,width:x1-x0,height:H-22,class:i%2?'viz-era viz-era-alt':'viz-era'},s);
   const t=svg('text',{x:x0+8,y:16,class:'viz-era-label'},s);t.textContent=(x1-x0)>name.length*7.5+12?name:''});
  // year ticks
  const ticks=[];let lastTx=-1e9;for(let y=1971;y<=2026;y++){const xx=x(y);if(xx-lastTx>=38||y===1971){ticks.push(y);lastTx=xx}}
  ticks.forEach(y=>{const xx=x(y);svg('line',{x1:xx,x2:xx,y1:top-14,y2:H-24,class:'viz-grid'},s);const t=svg('text',{x:xx,y:H-8,class:'viz-tick','text-anchor':'middle'},s);t.textContent=y});
  // lanes
  lanes.forEach((c,i)=>{const yy=top+i*laneH+laneH/2;svg('line',{x1:padL,x2:W-padR,y1:yy,y2:yy,class:'viz-lane'+(active.has(c)?'':' viz-dim')},s)});
  // events
  const lastX={};events.forEach((e,i)=>{
   const li=lanes.indexOf(e.cat),xx=x(e.t),key=e.cat,OFF=P?[0,-8,8,-4]:[0,-13,13,-6];
   const rows=lastX[key]||(lastX[key]=OFF.map(()=>-1e9));let row=rows.findIndex(v=>xx-v>=17);
   if(row<0)row=rows.indexOf(Math.min(...rows));rows[row]=xx;
   const yy=top+li*laneH+laneH/2+OFF[row];
   const g=svg('g',{class:'viz-ev'+(active.has(e.cat)?'':' viz-off')+(i===sel?' viz-sel':''),tabindex:active.has(e.cat)?0:-1,role:'button','aria-label':`${e.label||e.date}: ${e.title}`,'data-i':i},s);
   svg('circle',{cx:xx,cy:yy,r:13,class:'viz-hit'},g);
   svg('path',{d:shapePath(SHAPES[e.cat],xx,yy,6.5),fill:CATS[e.cat].color,class:'viz-mark'},g);
   g.addEventListener('click',()=>select(i,true));
   g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();ev.stopPropagation();select(i,true)}});
   g.addEventListener('pointerenter',()=>showTip(e,xx,yy));g.addEventListener('focus',()=>showTip(e,xx,yy));
   g.addEventListener('pointerleave',hideTip);g.addEventListener('blur',hideTip);
  });
 }
 function showTip(e,xx,yy){tip.innerHTML=`<strong>${esc(e.title)}</strong><span>${esc(e.label||e.date)} · ${esc(CATS[e.cat].label)}</span>`;tip.hidden=false;
  const r=wrap.getBoundingClientRect(),rr=root.getBoundingClientRect();let left=xx-wrap.scrollLeft+(r.left-rr.left);left=Math.max(8,Math.min(rr.width-230,left-110));tip.style.left=left+'px';tip.style.top=(yy+(r.top-rr.top)-62)+'px'}
 function hideTip(){tip.hidden=true}
 function select(i,user){
  sel=i;const e=events[i];
  root.querySelectorAll('.viz-ev').forEach(g=>g.classList.toggle('viz-sel',+g.dataset.i===i));
  const links=[...(e.links||[]).map(([l,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(l)} ↗</a>`),...(e.src||[]).map(srcLink).filter(Boolean)];
  const vis=events.map((ev,j)=>j).filter(j=>active.has(events[j].cat)),pos=vis.indexOf(i);
  detail.style.setProperty('--viz-cat',CATS[e.cat].color);
  detail.innerHTML=`<div class="viz-detail-main">
    <p class="viz-cat">${legendGlyph(e.cat)}${esc(CATS[e.cat].label)} · <time>${esc(e.label||e.date)}</time>${e.act?` · <a class="viz-act" href="#chapter-${e.act-1}">Act ${e.act}</a>`:''}</p>
    <h4>${esc(e.title)}</h4><p>${esc(e.more||e.text)}</p>
    ${e.ethics?`<p class="viz-ethics"><strong>Ethics angle</strong> ${esc(e.ethics)}</p>`:''}
    ${links.length?`<p class="viz-links"><strong>Learn more</strong> ${links.join('')}</p>`:''}</div>
   ${e.stat?`<div class="viz-stat"><span class="viz-stat-n">${esc(e.stat[0])}</span><span class="viz-stat-l">${esc(e.stat[1])}</span></div>`:''}
   <div class="viz-stepper"><button type="button" class="viz-btn" data-step="-1" ${pos<=0?'disabled':''}>← Earlier</button><span>${pos+1} / ${vis.length}</span><button type="button" class="viz-btn" data-step="1" ${pos>=vis.length-1?'disabled':''}>Later →</button></div>`;
  detail.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{const n=vis[pos+ +b.dataset.step];if(n!=null){select(n,true);const g=root.querySelector(`.viz-ev[data-i="${n}"]`);g&&g.focus({preventScroll:true})}});
  if(user){const g=root.querySelector(`.viz-ev[data-i="${i}"]`);if(g){const bx=g.getBBox();const target=bx.x-wrap.clientWidth/2;if(bx.x<wrap.scrollLeft+40||bx.x>wrap.scrollLeft+wrap.clientWidth-40)wrap.scrollTo({left:target,behavior:reduced()?'auto':'smooth'})}}
 }
 root.querySelectorAll('.viz-chip').forEach(b=>b.onclick=()=>{const c=b.dataset.cat;if(active.has(c)&&active.size>1)active.delete(c);else active.add(c);b.setAttribute('aria-pressed',active.has(c));draw();if(!active.has(events[sel].cat)){const n=events.findIndex(e=>active.has(e.cat));if(n>=0)sel=n}select(sel,false)});
 function setZoom(z,anchorFrac,anchorPx){
  const old=wrap.scrollWidth||1,ax=anchorPx==null?wrap.clientWidth/2:anchorPx,frac=anchorFrac==null?(wrap.scrollLeft+ax)/old:anchorFrac;
  zoom=Math.max(1,Math.min(ZMAX,z));draw();select(sel,false);
  wrap.scrollLeft=frac*wrap.scrollWidth-ax;
  root.querySelectorAll('.viz-era-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.era==='all'&&zoom===1)));
 }
 function zoomEra(i){
  if(i==='all'){setZoom(1,0,0);return}
  const share=ERAS[i][2];setZoom(Math.min(ZMAX,.92/share));
  const base=Math.max(960,wrap.clientWidth||960)*zoom,x=makeScale(16,base-40);
  wrap.scrollLeft=x(ERAS[i][0])-24;
  root.querySelectorAll('.viz-era-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.era==String(i))));
 }
 root.querySelectorAll('.viz-zbtn').forEach(b=>b.onclick=()=>setZoom(zoom*(b.dataset.z==='in'?1.6:1/1.6)));
 root.querySelectorAll('.viz-era-btn').forEach(b=>b.onclick=()=>zoomEra(b.dataset.era==='all'?'all':+b.dataset.era));
 wrap.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=wrap.getBoundingClientRect(),px=e.clientX-r.left;setZoom(zoom*Math.exp(-e.deltaY*.004),(wrap.scrollLeft+px)/wrap.scrollWidth,px)},{passive:false});
 // drag to pan (mouse/pen); touch already scrolls natively
 let pan=null;wrap.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0||e.target.closest('.viz-ev'))return;pan={x:e.clientX,l:wrap.scrollLeft};wrap.classList.add('viz-panning')});
 window.addEventListener('pointermove',e=>{if(pan)wrap.scrollLeft=pan.l-(e.clientX-pan.x)});
 window.addEventListener('pointerup',()=>{pan=null;wrap.classList.remove('viz-panning')});
 // keyboard: + / - when the timeline has focus
 root.addEventListener('keydown',e=>{if(e.key==='+'||e.key==='='){e.preventDefault();e.stopPropagation();setZoom(zoom*1.6)}else if(e.key==='-'||e.key==='_'){e.preventDefault();e.stopPropagation();setZoom(zoom/1.6)}});
 draw();select(sel,false);
 let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{draw();select(sel,false)},150)});
}

/* ---------------- CVE CHART ---------------- */
function renderCve(root){
 if(!root||typeof cveSeries==='undefined')return;
 const annual=cveSeries.filter(r=>!r.partial),partial=cveSeries.find(r=>r.partial);
 const hasQ=typeof cveQuarterly!=='undefined'&&cveQuarterly.length;
 const hasRes=cveSeries.some(r=>r.reserved);
 const st={view:'annual',reserved:false,guess:false,guessVals:{},revealed:true,from:1999};
 const GUESS_FROM=2022;let lastPaint=null;
 const last=annual[annual.length-1],prev=annual[annual.length-2];
 root.classList.add('viz-root');
 root.innerHTML=`
  <div class="viz-head"><div><p class="viz-kicker">Data · CVE Program (cve.org)</p>
   <h3 class="viz-title">Published vulnerabilities (CVE records) <span class="viz-grain">per year</span></h3></div></div>
  <div class="viz-tiles">
   <div class="viz-tile"><span class="viz-tile-n">${fmt(last.published)}</span><span class="viz-tile-l">published in ${last.year}</span></div>
   <div class="viz-tile"><span class="viz-tile-n">${Math.round(last.published/365)}</span><span class="viz-tile-l">per day in ${last.year}</span></div>
   <div class="viz-tile"><span class="viz-tile-n">+${Math.round((last.published/prev.published-1)*100)}%</span><span class="viz-tile-l">vs ${prev.year}</span></div>
   ${partial?`<div class="viz-tile viz-tile-partial"><span class="viz-tile-n">${fmt(partial.published)}</span><span class="viz-tile-l">${esc(partial.year)} so far (Jan–Sep)</span></div>`:''}
  </div>
  <div class="viz-controls" role="group" aria-label="Chart options">
   ${hasQ?`<span class="viz-seg" role="group" aria-label="Time grain"><button type="button" data-view="annual" aria-pressed="true">Yearly</button><button type="button" data-view="quarterly" aria-pressed="false">Quarterly</button></span>`:''}
   ${hasRes?`<button type="button" class="viz-btn" data-act="reserved" aria-pressed="false">Show reserved IDs</button>`:''}
   <button type="button" class="viz-btn viz-btn-accent" data-act="guess" aria-pressed="false">✎ Guess the recent years</button>
   <span class="viz-seg" role="group" aria-label="Year range"><button type="button" data-range="1999" aria-pressed="true">1999–now</button><button type="button" data-range="2010" aria-pressed="false">2010–now</button><button type="button" data-range="2020" aria-pressed="false">2020–now</button></span>
   <button type="button" class="viz-btn" data-act="table" aria-pressed="false">Table</button>
  </div>
  <p class="viz-guess-hint" hidden>Drag across the shaded area to draw where you think the line goes after 2021, then press <strong>Reveal</strong>. <button type="button" class="viz-btn viz-btn-accent" data-act="reveal">Reveal</button></p>
  <div class="viz-chart"></div><div class="viz-tip" role="tooltip" hidden></div>
  <p class="viz-note">${esc(cveMeta.note)} Dotted lines mark AI releases for context; timing alone cannot show cause. <a href="${esc(cveMeta.url)}" target="_blank" rel="noopener noreferrer">Source ↗</a> · ${esc(cveMeta.retrieved)}</p>
  <div class="viz-table" hidden></div>`;
 const box=root.querySelector('.viz-chart'),tip=root.querySelector('.viz-tip'),hint=root.querySelector('.viz-guess-hint'),tableBox=root.querySelector('.viz-table');

 function points(){
  if(st.view==='quarterly'&&hasQ)return cveQuarterly.filter(q=>q.value!=null).map(q=>({t:q.year+(q.q-1)/4+.125,v:q.value,label:`${q.year} Q${q.q}`,partial:q.year===2026,year:q.year}));
  const pts=annual.map(r=>({t:r.year+.5,v:r.published,res:r.reserved,label:String(r.year),year:r.year}));
  if(partial)pts.push({t:partial.year+.5,v:partial.published,res:partial.reserved,label:partial.label||partial.year+' (partial)',partial:true,year:partial.year});
  return pts;
 }
 function draw(animate){
  const W=Math.max(320,box.clientWidth||900),H=presenting()?Math.min(228,Math.max(190,W*.23)):Math.min(380,Math.max(260,W*.42)),m={l:56,r:st.reserved?96:70,t:58,b:30};
  const pts=points().filter(p=>p.t>=st.from),guessing=st.guess&&!st.revealed;
  const yMax=Math.max(...pts.map(p=>p.v),...(st.reserved?pts.map(p=>p.res||0):[0]))*1.08;
  const t0=st.from,t1=2027,X=t=>m.l+(t-t0)/(t1-t0)*(W-m.l-m.r),Y=v=>H-m.b-(v/yMax)*(H-m.t-m.b);
  box.innerHTML='';const s=svg('svg',{viewBox:`0 0 ${W} ${H}`,class:'viz-svg viz-cve',role:'img','aria-label':`Line chart of published CVE records, 1999 to 2026. ${last.year}: ${fmt(last.published)}.`},box);
  // grid
  const plotH=H-m.t-m.b,step=(yMax>90000||plotH<200)?20000:10000;for(let v=0;v<=yMax;v+=step){svg('line',{x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v),class:v?'viz-grid':'viz-axis'},s);const t=svg('text',{x:m.l-8,y:Y(v)+4,class:'viz-tick','text-anchor':'end'},s);t.textContent=v?(v/1000)+'k':'0'}
  for(let y=st.from===1999?2000:st.from;y<=2026;y+=(2027-st.from)<=8?1:(W<600?5:2)){const t=svg('text',{x:X(y+.5),y:H-8,class:'viz-tick','text-anchor':'middle'},s);t.textContent=y}
  // AI milestones
  const ms=typeof aiMilestones!=='undefined'?aiMilestones:[];
  ms.filter(mm=>mm.year>=st.from).forEach((mm,i)=>{const xx=X(mm.year+.5),ly=m.t-6-(i%3)*14;svg('line',{x1:xx,x2:xx,y1:ly+4,y2:H-m.b,class:'viz-ms'},s);
   if(W>=560){const t=svg('text',{x:xx,y:ly,class:'viz-ms-label','text-anchor':i===ms.length-1?'end':'middle'},s);t.textContent=mm.short||mm.label.split(' (')[0]}});
  // data notes (e.g. CNA expansion) — annual view only
  if(st.view==='annual'&&!guessing&&W>=600&&typeof cveNotes!=='undefined')cveNotes.forEach(nt=>{const p=pts.find(q=>q.year===nt.year&&!q.partial);if(!p)return;const xx=X(p.t),yy=Y(p.v);
   svg('line',{x1:xx,x2:xx-26,y1:yy-6,y2:yy-34,class:'viz-note-leader'},s);const t=svg('text',{x:xx-30,y:yy-38,class:'viz-note-label','text-anchor':'end'},s);t.textContent=nt.short});
  // guess region
  const gx=X(GUESS_FROM);if(guessing){svg('rect',{x:gx,y:m.t,width:W-m.r-gx,height:H-m.t-m.b,class:'viz-guess-zone'},s)}
  const shown=guessing?pts.filter(p=>p.year<GUESS_FROM):pts;
  const solid=shown.filter(p=>!p.partial),dashed=shown.filter(p=>p.partial);
  const line=a=>a.map((p,i)=>(i?'L':'M')+X(p.t).toFixed(1)+','+Y(p.v).toFixed(1)).join('');
  if(solid.length){svg('path',{d:line(solid)+`L${X(solid.at(-1).t)},${H-m.b}L${X(solid[0].t)},${H-m.b}Z`,class:'viz-area'},s);
   const lp=svg('path',{d:line(solid),class:'viz-line'},s);
   if(animate&&!reduced()){const L=lp.getTotalLength();lp.style.strokeDasharray=L;lp.style.strokeDashoffset=L;lp.getBoundingClientRect();lp.style.transition='stroke-dashoffset 1.8s ease-out';lp.style.strokeDashoffset=0}}
  if(dashed.length&&solid.length){svg('path',{d:line([solid.at(-1),...dashed]),class:'viz-line viz-partial'},s)}
  if(st.reserved&&!guessing){const r=pts.filter(p=>p.res);svg('path',{d:r.map((p,i)=>(i?'L':'M')+X(p.t)+','+Y(p.res)).join(''),class:'viz-line viz-line-2'},s);
   const lr=r.at(-1);svg('path',{d:shapePath('square',X(lr.t),Y(lr.res),4),class:'viz-dot-2'},s);const t=svg('text',{x:X(lr.t)+8,y:Y(lr.res)+4,class:'viz-direct'},s);t.textContent='Reserved IDs'}
  // end labels
  if(!guessing&&st.view==='annual'){const a=solid.at(-1);svg('circle',{cx:X(a.t),cy:Y(a.v),r:4.5,class:'viz-dot'},s);
   if(partial){const p=dashed[0];if(p){svg('circle',{cx:X(p.t),cy:Y(p.v),r:4.5,class:'viz-dot viz-dot-open'},s);const t=svg('text',{x:X(p.t)+8,y:Y(p.v)+4,class:'viz-direct'},s);t.textContent='Jan–Sep'}}
   if(st.reserved){const t=svg('text',{x:X(a.t)+8,y:Y(a.v)+16,class:'viz-direct'},s);t.textContent='Published'}}
  // user guess
  const gv=Object.entries(st.guessVals).map(([y,v])=>({t:+y+.5,v})).sort((a,b)=>a.t-b.t);
  if(gv.length&&st.guess){const anchor=pts.find(p=>p.year===GUESS_FROM-1&&!p.partial);const seq=anchor?[{t:anchor.t,v:anchor.v},...gv]:gv;
   svg('path',{d:line(seq),class:'viz-line viz-guess'},s);gv.forEach(p=>svg('circle',{cx:X(p.t),cy:Y(p.v),r:3.5,class:'viz-guess-dot'},s));
   if(st.revealed){const g=gv.find(p=>Math.round(p.t-.5)===last.year);if(g){const t=svg('text',{x:X(g.t)-8,y:Y(g.v)-10,class:'viz-direct','text-anchor':'end'},s);t.textContent=`Your guess for ${last.year}: ${fmt(Math.round(g.v/100)*100)}`}}}
  // hover layer (crosshair + tooltip)
  const cross=svg('line',{y1:m.t,y2:H-m.b,class:'viz-cross',visibility:'hidden'},s);const hot=svg('circle',{r:6,class:'viz-hot',visibility:'hidden'},s);
  const hit=svg('rect',{x:m.l,y:m.t,width:W-m.l-m.r,height:H-m.t-m.b,class:'viz-hitzone'},s);
  let dragging=false;
  const toVal=e=>{const r=s.getBoundingClientRect(),sx=W/r.width;return{t:(e.clientX-r.left)*sx,y:(e.clientY-r.top)*sx}};
  hit.addEventListener('pointerdown',e=>{if(guessing){dragging=true;hit.setPointerCapture(e.pointerId);paint(e)}});
  hit.addEventListener('pointerup',()=>{dragging=false;lastPaint=null});
  function paint(e){const p=toVal(e);const yr=Math.floor(t0+(p.t-m.l)/(W-m.l-m.r)*(t1-t0));if(yr<GUESS_FROM||yr>last.year)return;
   const v=Math.max(0,(H-m.b-p.y)/(H-m.t-m.b)*yMax);
   if(lastPaint&&Math.abs(yr-lastPaint.yr)>1){const d=yr>lastPaint.yr?1:-1;for(let k=lastPaint.yr+d;k!==yr;k+=d)st.guessVals[k]=lastPaint.v+(v-lastPaint.v)*(k-lastPaint.yr)/(yr-lastPaint.yr)}
   st.guessVals[yr]=v;lastPaint={yr,v};draw(false)}
  hit.addEventListener('pointermove',e=>{
   if(guessing){if(dragging)paint(e);return}
   const p=toVal(e);const n=shown.reduce((a,b)=>Math.abs(X(b.t)-p.t)<Math.abs(X(a.t)-p.t)?b:a);
   cross.setAttribute('x1',X(n.t));cross.setAttribute('x2',X(n.t));cross.setAttribute('visibility','visible');
   hot.setAttribute('cx',X(n.t));hot.setAttribute('cy',Y(n.v));hot.setAttribute('visibility','visible');
   const i=pts.indexOf(n),pv=i>0?pts[i-1]:null;const yoy=pv&&!n.partial&&st.view==='annual'?` · ${n.v>=pv.v?'+':''}${Math.round((n.v/pv.v-1)*100)}% vs ${pv.label}`:'';
   const nts=(typeof cveNotes!=='undefined'&&st.view==='annual'?cveNotes:[]).filter(nt=>nt.year===n.year).map(nt=>`<span>${esc(nt.label)}</span>`).join('');const mmk=ms.filter(mm=>mm.year===n.year&&st.view==='annual').map(mm=>`<span>AI: ${esc(mm.label)}</span>`).join('');
   tip.innerHTML=`<strong>${esc(n.label)}</strong><span>${fmt(n.v)} published${yoy}</span>${st.reserved&&n.res?`<span>${fmt(n.res)} reserved IDs</span>`:''}${n.partial?'<span>Partial year</span>':''}${mmk}${nts}`;
   tip.hidden=false;const br=box.getBoundingClientRect(),rr=root.getBoundingClientRect(),sc=br.width/W;let left=X(n.t)*sc+(br.left-rr.left)+14;if(left>rr.width-240)left-=260;tip.style.left=left+'px';tip.style.top=(Y(n.v)*sc+(br.top-rr.top)-20)+'px'});
  hit.addEventListener('pointerleave',()=>{tip.hidden=true;cross.setAttribute('visibility','hidden');hot.setAttribute('visibility','hidden');dragging=false});
 }
 function table(){
  const rows=cveSeries.map(r=>`<tr><th scope="row">${esc(r.label||r.year)}</th><td>${fmt(r.published)}</td>${hasRes?`<td>${r.reserved?fmt(r.reserved):''}</td>`:''}<td>${(typeof aiMilestones!=='undefined'?aiMilestones:[]).filter(m=>m.year===r.year).map(m=>esc(m.label)).join('; ')}</td></tr>`).join('');
  tableBox.innerHTML=`<table class="viz-tbl"><caption>Published CVE records by year${hasRes?' and reserved CVE IDs':''}</caption><thead><tr><th scope="col">Year</th><th scope="col">Published</th>${hasRes?'<th scope="col">Reserved</th>':''}<th scope="col">AI milestone</th></tr></thead><tbody>${rows}</tbody></table>`;
 }
 root.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{st.from=+b.dataset.range;if(st.guess&&st.from>=GUESS_FROM)st.from=2010;root.querySelectorAll('[data-range]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.range===st.from)));draw(true)});
 root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{st.view=b.dataset.view;root.querySelector('.viz-grain').textContent=st.view==='quarterly'?'per quarter':'per year';root.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw(true)});
 root.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const a=b.dataset.act;
  if(a==='reserved'){st.reserved=!st.reserved;b.setAttribute('aria-pressed',st.reserved);b.textContent=st.reserved?'Hide reserved IDs':'Show reserved IDs';draw(false)}
  if(a==='table'){const open=tableBox.hidden;tableBox.hidden=!open;b.setAttribute('aria-pressed',open);if(open)table()}
  if(a==='guess'){st.guess=!st.guess;st.revealed=!st.guess;st.guessVals={};st.view='annual';root.querySelector('.viz-grain').textContent='per year';root.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.view==='annual'));b.setAttribute('aria-pressed',st.guess);b.textContent=st.guess?'✕ Exit guessing':'✎ Guess the recent years';hint.hidden=!st.guess;draw(false)}
  if(a==='reveal'){st.revealed=true;hint.hidden=true;draw(true)}});
 // animate on first view
 let seen=false;draw(false);
 if('IntersectionObserver' in window){new IntersectionObserver((en,o)=>{if(en[0].isIntersecting&&!seen){seen=true;draw(true);o.disconnect()}},{threshold:.35}).observe(box)}
 let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>draw(false),150)});
}

function mount(id,chapterIdx,fn){
 let el=document.getElementById(id);
 if(!el){const art=document.getElementById('chapter-'+chapterIdx);if(!art)return;el=document.createElement('div');el.id=id;const lead=art.querySelector('.lead');(lead||art.firstChild).after(el)}
 try{fn(el)}catch(err){console.error('viz:',id,err);el.innerHTML='<p class="viz-note">Visualization unavailable — see the reading room links.</p>'}
}
function init(){mount('timeline-viz',0,renderTimeline);mount('cve-viz',1,renderCve);
 let was=presenting();new MutationObserver(()=>{const now=presenting();if(now!==was){was=now;window.dispatchEvent(new Event('resize'))}}).observe(document.body,{attributes:true,attributeFilter:['class']})}
function openEvent(title){const tl=document.getElementById('timeline-viz');if(!tl)return;const evs=[...tl.querySelectorAll('.viz-ev')];const g=evs.find(x=>(x.getAttribute('aria-label')||'').toLowerCase().includes(String(title).toLowerCase()));if(g){g.dispatchEvent(new MouseEvent('click'));tl.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'})}}
function eventsForAct(n){return typeof timeline==='undefined'?[]:timeline.filter(e=>e&&e.act===n).map(e=>({title:e.title,label:e.label,cat:e.cat,stat:e.stat,text:e.text}))}
window.Viz={renderTimeline,renderCve,init,openEvent,eventsForAct};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
