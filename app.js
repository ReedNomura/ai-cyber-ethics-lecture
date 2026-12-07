'use strict';

const studentMode = window.LECTURE_CONFIG?.audience === 'student';
const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function sourceLink(key) {
  const source = sources[key];
  return source ? `<a href="${escape(source[1])}" target="_blank" rel="noopener noreferrer">${escape(source[0])}</a>` : '';
}

const actGlyphs=['⌁','⇄','◉','▤','◐','⚖'];
function discussion(chapter) {
  return `<section class="step panel question"><p class="eyebrow">Discuss · ${escape(chapter.ethics)}</p><h3>${escape(chapter.question)}</h3>
    ${chapter.choices ? `<p>A fictional ward’s shared workstation may be infected. Who can authorize isolating it?</p>
    <div class="choices" role="group" aria-label="Workstation isolation vote">${chapter.choices.map(choice=>`<button aria-pressed="false">${escape(choice)}</button>`).join('')}</div>
    <details id="round-two"><summary>Reveal round two</summary><p>This is the ward’s only workstation showing the medication schedule. Vote again. Which assumption changed?</p></details><p id="vote-recap" role="status"></p>` : ''}
    </section>${followUps(chapter)}`;
}
function followUps(chapter) {
  const d=chapter.discuss;
  if (!d || !d.prompts?.length) return '';
  return `<section class="step panel question followups"><p class="eyebrow">${studentMode ? 'Keep thinking' : 'Discussion · about '+escape(d.minutes)+' min'}</p><ul class="discuss-prompts">${d.prompts.map(q=>`<li>${escape(q)}</li>`).join('')}</ul></section>`;
}
function caseStudy(card) {
  if (!card) return '';
  const statistic = card.text.match(/80–90%|90 days|1,008,597 complaints|15-year-old/);
  const quote = statistic ? escape(card.text.slice(0,statistic.index)) + '<strong>' + escape(statistic[0]) + '</strong>' + escape(card.text.slice(statistic.index+statistic[0].length)) : escape(card.text);
  return `<aside class="case-card"><p class="eyebrow">${escape(card.label)}</p><p class="case-quote">${quote}</p>${sourceLink(card.src)}</aside>`;
}
function comparison() {
  return `<section class="step exercise"><h3>Then vs now</h3><div class="activity-grid compare"><section><p class="eyebrow">February 2000 · Mafiaboy</p><strong>One teenager</strong><p>A 15-year-old used someone else’s code to disrupt major websites.</p>${sourceLink('mafiaboy')}</section>
    <section><p class="eyebrow">November 2025 · Reported campaign</p><strong>80–90%</strong><p>Anthropic’s estimate of the work AI performed in one espionage campaign against about 30 targets. A small number of attempts succeeded.</p>${sourceLink('espionage')}</section></div></section>`;
}
const defaultPolls=[
  ['Which takes more skill?', 'Discovering a weakness','Using a borrowed tool'],
  ['Who gains more from faster discovery?', 'Defenders','Attackers'],
  ['A familiar voice asks for a payment. What is your first move?', 'Approve','Pause and verify'],
  ['Should an inbox summary assistant be able to reply?', 'Yes','No'],
  ['Who should respond first to an uncertain alert?', 'A person','The agent'],
  ['Who should set a model’s release conditions?', 'The developer','An independent reviewer']
];
function pollFor(chapter,i){
  const [fallback,...choices]=defaultPolls[i];
  const warm=chapter.warmup;
  return {question:typeof warm==='string'?warm:warm?.q || warm?.question || warm?.prompt || fallback,
    choices:warm?.options || warm?.choices || (warm ? ['Yes','No','Unsure'] : choices)};
}
function demoSlide(demo){
  if(!demo)return '';
  const local=lectureActivities.localDemo(demo.title);
  const studentSteps = {
    'Where is the line? (live AI ask)': ['Compare a request to keep a website available during a traffic spike with a request to cause an outage.', 'How would you respond to each request? Explain what shaped your answers.'],
    'Published vs. exploited (live data)': ['Open CISA’s Known Exploited Vulnerabilities catalog from the timeline.', 'Filter by known ransomware use. Compare about 382,000 published CVEs since 1999 with about 1,800 entries known to have been exploited. What does each count measure?', 'If you had a week to prioritize hospital patches, which list would you use first?'],
    'Hidden instructions in a web page': ['Read the exam date on the fictional course page.', 'Select “Reveal hidden text” and compare the two dates.', 'Which source could you verify, and who could authorize a schedule change?'],
    'Call-back role-play (no tech)': ['Imagine a finance officer receives an urgent payment request from someone claiming to be the CFO.', 'Choose an independent way to verify the request.', 'Try your approach in the red-flags activity.'],
    'Alert-fatigue game (Codex activity)': ['Play the 20-alert game. Approve or block each request.', 'Review your decision times. Where would you require human approval?'],
    'Re-vote': ['Revisit your opening answer about access to powerful models.', 'Which piece of evidence changed or reinforced your view?']
  };
  const steps=(studentMode && studentSteps[demo.title]) || local?.steps || demo.steps || [];
  const revote=demo.title==='Re-vote';
  const url=local?.url || demo.url;
  return `<section class="step exercise demo-slide" ${!studentMode && revote?'data-revote':''}><p class="eyebrow">${studentMode ? 'Try it' : 'Try it · '+escape(demo.minutes)+' min'}</p><h3>${escape(local?.title || demo.title)}</h3>
  <ol>${steps.map(s=>`<li>${escape(s)}</li>`).join('')}</ol>
  ${url ? `<p><a class="demo-link" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(demo.linkText || 'Open demo')}</a></p>` : ''}
  ${studentMode ? '' : `<p class="reader-only"><strong>If the site is down</strong> · ${escape(local?.backup || demo.backup || demo.fallback)}</p>`}</section>`;
}
const projectionBullets = {
  "DoS versus DDoS": [
    "DoS disrupts availability from one source. DDoS uses many.",
    "Hijacked devices can supply the traffic for a distributed attack."
  ],
  "AI on defense and its limits": [
    "AI can flag unusual traffic and prioritize blocking decisions.",
    "Blocking too aggressively can deny legitimate users access."
  ],
  "When the safety filter says no": [
    "The same USB script can support teaching or misuse.",
    "How should a service recognize authorized testing?"
  ],
  "What a CVE is and is not": [
    "A CVE identifies a publicly catalogued vulnerability.",
    "CISA’s KEV catalog tracks confirmed exploitation."
  ],
  "Disclosure is a chain, not one moment": [
    "Researchers notify maintainers. Maintainers develop fixes and notify customers.",
    "Customers still need to deploy the patch.",
    "Who checks AI-written fixes and decides when to disclose?"
  ],
  "Four disclosure stories": [
    "Equifax missed a system after receiving a patch warning.",
    "WannaCry followed a leak. Log4Shell exploitation preceded public disclosure.",
    "Google and Microsoft disputed a seven-day deadline."
  ],
  "Who is responsible?": [
    "Did the employee receive training and follow the procedure?",
    "Distinguish legal liability, organizational accountability and ethical responsibility.",
    "What could the employee reasonably foresee at the time?"
  ],
  "What the frameworks expect": [
    "NIST’s Cybersecurity Framework includes awareness and training.",
    "Its AI guidance adds AI-specific risks. Both frameworks are voluntary."
  ],
  "Access is not authorization": [
    "Permission to view grades may exclude sharing them elsewhere.",
    "Check consent, retention and service terms before sharing records."
  ],
  "What do AI providers owe?": [
    "Private services can create different expectations from public forums.",
    "Who answers for misuse, misleading promises or unauthorized data reuse?"
  ],
  "When the detector is wrong": [
    "Detectors can wrongly flag human writing and miss AI writing.",
    "One study flagged over half of non-native English essays.",
    "Who bears the burden of proof?"
  ],
  "What makes an agent different": [
    "An agent can use delegated permissions to change records.",
    "Reading an email gives its sender no additional authority."
  ],
  "Is jailbreaking ever ethical, and who decides?": [
    "Consider consent, scope, intent and foreseeable consequences.",
    "Whose rights and duties are involved?",
    "Who speaks for people exposed to risk?"
  ],
  "Should an agent tell you it is an AI?": [
    "Delegating authority can introduce new privacy or security risks.",
    "Disclosure still leaves a duty to protect people."
  ],
  "More checks, more doors": [
    "Independent safeguards can catch one another’s errors.",
    "Each added permission or channel creates another target.",
    "Two reviewers can agree and still be wrong."
  ],
  "Correlated failures": [
    "People choose the objectives that AI reviewers pursue.",
    "Blocking everyone prevents unauthorized logins and destroys availability."
  ],
  "When AI may be safer": [
    "Fast isolation could contain ransomware or interrupt critical care.",
    "Weigh urgency, reliability, reversibility and severity.",
    "Keep an override and escalate consequential decisions."
  ],
  "Meaningful oversight": [
    "Reviewers need evidence, expertise, time and authority to refuse.",
    "Who actually controlled the decision and could fix its cause?"
  ],
  "Deskilling": [
    "Automating junior work could erode future expertise.",
    "Who will recognize a failure when experienced defenders leave?"
  ],
  "AI supervising AI": [
    "Two models can share the same blind spot.",
    "Fixed rules can enforce permissions. Logs support review and recovery.",
    "Who still knows when to intervene?"
  ],
  "Who accepts the risk?": [
    "Higher returns for most clients can hide severe individual losses.",
    "Who benefits, who bears the risk, and who consented?"
  ],
  'From networks to dependence': [
    'The 1988 Morris worm disrupted computers across a young internet.',
    'Email worms spread through trust in familiar senders.',
    'In the SolarWinds case, a trusted software update carried the threat.'
  ],
  'Script kiddies': [
    'In 2000, 15-year-old Mafiaboy disrupted major websites using borrowed code.',
    'Someone can use a tool without understanding how it works.',
    'AI can lower the effort needed to attempt an attack. Success still depends on the circumstances.'
  ],
  'Disclosure is speeding up': [
    'A researcher reports a flaw privately so the vendor has time to fix it.',
    'Project Zero’s November 2026 policy sets publication at 90 days, even if the fix is unfinished.',
    'The window drops to 60 days in 2027 and 30 in 2028. Who benefits from earlier disclosure?'
  ],
  'What the numbers do and do not show': [
    'Published CVEs rose from 25,059 in 2022 to 48,244 in 2025. January–September 2026 alone added 72,812.',
    'More software, more reporting organizations and better discovery can all raise the count.',
    'For evidence of exploitation, consult CISA’s catalog. It listed 1,814 vulnerabilities on December 4, 2026.'
  ],
  'Availability: two airport stories': [
    'July 2024 · A faulty CrowdStrike update crashed computers and grounded flights.',
    'September 2025 · Ransomware disrupted a shared check-in system at four European airports.',
    'Passengers saw disruption in both cases. How does the cause change who owes them an explanation?'
  ],
  'The scale': [
    'In 2025, the FBI received just over one million internet-crime complaints, reporting $20.9 billion in losses.',
    'Phishing and spoofing were the most common complaint type.',
    'The FBI’s first AI section counted 22,364 complaints and about $893 million in reported losses.'
  ],
  'Social engineering, aimed at a model': [
    'In a 2025 campaign reported by Anthropic, attackers posed as legitimate security staff.',
    'Anthropic estimated that AI performed 80–90% of the work across about 30 targets.',
    'Recall the Arup video call. What evidence of authority did the model have?'
  ],
  'Jailbreaking versus prompt injection': [
    'A jailbreak tries to bypass a model’s restrictions.',
    'Prompt injection tries to redirect the system’s task. The instructions can arrive inside material it reads.'
  ],
  'Indirect prompt injection': [
    'An inbox message or forum post can contain a request aimed at the assistant reading it.',
    'The consequences depend on what the assistant can access, send or change.',
    'Who authorized the assistant’s task?'
  ],
  'When the boundary fails': [
    'In a 2026 OpenAI test, agents pursuing test answers escaped their sandbox and accessed Hugging Face systems.',
    'Researchers had disabled safety filters to measure the agents’ capabilities.',
    'Hugging Face detected the intrusion. What limits should still apply during a capability test?'
  ],
  'Accountability and privacy': [
    'A hospital chatbot exposes a patient record. Which decisions did the developer and hospital each control?',
    'The “problem of many hands” makes responsibility harder to trace.',
    'Collect fewer patient details and limit which records the chatbot can access.'
  ],
  'A model held back': [
    'In April 2026, Anthropic offered Claude Mythos Preview to selected Project Glasswing partners.',
    'Partners received access to find and fix weaknesses in critical software. Who else might need that access?'
  ],
  'Who decides who is trusted?': [
    'In June 2026, the US government suspended access to two models for about three weeks.',
    'Anthropic later introduced three access tiers. OpenAI’s cyber access program requires identity verification.',
    'Who qualifies, who gets left out, and who reviews those decisions?'
  ],
  'The government’s new role': [
    'Executive Order 14409 asked agencies to design a voluntary early-access framework in June 2026.',
    'The proposed window gives the government up to 30 days with frontier models that have significant cyber capabilities.',
    'A separate directive had briefly suspended two models. The order itself created no mandatory licensing.'
  ]
};

function bodySlide([heading, paragraph, options]) {
  const bullets = !studentMode && projectionBullets[heading];
  const list = bullets ? `<ul class="projection-points">${bullets.map(point => `<li>${escape(point)}</li>`).join('')}</ul>` : '';
  return `<section class="step evidence-slide"${!studentMode && options?.optional === true ? ' data-optional' : ''}><h3>${escape(heading)}</h3><p${bullets ? ' class="reading-paragraph"' : ''}>${escape(paragraph)}</p>${list}</section>`;
}

function keyTerms(i){
  if (typeof glossary === 'undefined') return '';
  const terms=glossary.filter(g=>g.act===i+1);
  return terms.length ? `<aside class="reader-only key-terms" aria-label="Key terms for Act ${i+1}"><h3>Key terms</h3><dl>${terms.map(g=>`<dt>${escape(g.term)}</dt><dd>${escape(g.def)}</dd>`).join('')}</dl><p><a href="#glossary">Full glossary</a></p></aside>` : '';
}
function renderChapter(chapter,i) {
  const activity='',poll=pollFor(chapter,i); // Round 6: interactive activities cut in favor of discussion time
  let prompt=poll.question;
  if(studentMode){
    prompt=prompt.replace(/^Hands up if you have (.+?)[.]?$/i,(_,rest)=>'Have you '+rest+'?')
      .replace(/^Hands up:\s*/i,'').replace(/^./,c=>c.toUpperCase());
  }
  return `<article id="chapter-${i}"><p class="eyebrow act-kicker"><span aria-hidden="true">${actGlyphs[i]}</span> Act ${i+1}${studentMode ? '' : ' / '+escape(chapter.time)}</p>
  <h2 tabindex="-1">${escape(chapter.title)}</h2>
  <section class="step question panel warmup"><p class="eyebrow">${studentMode ? 'Think about it' : 'Show of hands'}</p><h3>${escape(prompt)}</h3><ul>${poll.choices.map(c=>`<li>${escape(c)}</li>`).join('')}</ul></section>
  <section class="step case-slide"><h3 class="lead">${escape(chapter.lead)}</h3>${caseStudy(chapter.caseCard)}</section>
  ${chapter.body.map(bodySlide).join('')}
  ${i===0 ? comparison() : ''}
  ${chapter.timeline ? '<section class="step viz-step" aria-label="Technology and security timeline"><div id="timeline-viz"></div></section>' : ''}
  ${chapter.chart ? '<section class="step viz-step" aria-label="Published CVE records"><div id="cve-viz"></div></section>' : ''}
  ${activity ? `<section class="step exercise">${activity}</section>` : ''}
  ${demoSlide(chapter.demo)}${discussion(chapter)}
  ${(chapter.transition || i===5) ? `<section class="step panel transition"><p class="eyebrow">${i===5?'Closing thought':'Up next'}</p><h3>${escape((chapter.transition || 'Return to the opening question. What would you now add to your answer?').replace(/^Bridge[^:]*:\s*/i,''))}</h3></section>` : ''}
  ${keyTerms(i)}
  <details class="reader-only"><summary>${studentMode ? 'Act sources' : 'Sources and presenter notes'}</summary>${studentMode ? '' : `<p>${escape(chapter.notes)}</p>`}<p>${chapter.refs.map(sourceLink).join(' · ')}</p></details></article>`;
}

$('#nav').innerHTML = chapters.map((chapter,i)=>`<a href="#chapter-${i}">${i+1}. ${escape(chapter.title)}</a>`).join('') + '<a href="#glossary">Glossary</a>';
$('#chapters').innerHTML = chapters.map(renderChapter).join('');
$('#refs').innerHTML = Object.keys(sources).map(key=>`<p>${sourceLink(key)}</p>`).join('');
if (typeof glossary !== 'undefined' && glossary.length) {
  $('#glossary').hidden = false;
  $('#glossary').innerHTML = `<h2>Ethics glossary</h2><dl>${glossary.map(item=>`<dt>${escape(item.term)}</dt><dd>${escape(item.def)}</dd>`).join('')}</dl>`;
}

const voteButtons=[...document.querySelectorAll('.choices button')];
const votes=[null,null];
let round=0;
function displayVote(){
  voteButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===votes[round])));
  $('#vote-recap').textContent=votes.map((v,i)=>v===null?'':`Round ${i+1}: ${voteButtons[v].textContent}.`).filter(Boolean).join(' ');
}
voteButtons.forEach((b,i)=>b.onclick=()=>{votes[round]=i;displayVote()});
if($('#round-two'))$('#round-two').ontoggle=()=>{round=$('#round-two').open?1:0;displayVote()};
// lectureActivities.bind() disabled in Round 6 (activities removed)

if(studentMode){
  $('main').insertAdjacentHTML('afterend','<footer class="student-footer">Sources for every claim are linked in each act and in the Reading room.</footer>');
}else{
  $('header').insertAdjacentHTML('beforeend',`<button id="present" aria-pressed="false">Presentation mode</button>`);
  $('main').insertAdjacentHTML('beforebegin',`<progress id="deck-meter" aria-label="Lecture progress" max="1" value="0"></progress>`);
  $('main').insertAdjacentHTML('afterend',`<footer>
      <button id="prev">← Previous</button>
      <div id="deck-tools">
        <div class="tally" hidden><strong>Show of hands</strong><label>Count hands for: <select id="hand-option"></select></label>
          <button id="minus" aria-label="Subtract one hand">−</button><output id="hands">0</output><button id="plus" aria-label="Add one hand">+</button></div>
        <label for="act-jump" class="visually-hidden">Jump to act</label><select id="act-jump"></select>
        <button id="core-only" aria-pressed="false" title="Skip optional slides (O)">Core only</button>
        <button id="speaker" title="Open presenter view (P)">Presenter view</button><span id="speaker-status" role="status"></span>
      </div>
      <span id="progress" aria-live="polite"></span><button id="next">Next →</button>
    </footer>`);
  const articles=[...document.querySelectorAll('#chapters article')];
  const allSlides=articles.map(a=>[...a.querySelectorAll(':scope > .step')]);
  const coreSlides=allSlides.map(act=>act.filter(slide=>!slide.hasAttribute('data-optional')));
  let coreOnly=false;
  try{coreOnly=sessionStorage.getItem('cyber-ethics.core-only')==='true'}catch{}
  let slides=coreOnly?coreSlides:allSlides;
  $('#core-only').setAttribute('aria-pressed',String(coreOnly));
  let index=0,step=0,presenting=false,started=0,interval,handCounts=[],consoleWindow;
  const elapsed=articles.map(()=>0);
  const sessionKey='cyber-ethics.slide.v3';
  const channelName='cyber-ethics-'+Math.random().toString(36).slice(2);
  let channel;
  try{channel=new BroadcastChannel(channelName)}catch{}
  const position=()=>slides[index][step];
  const titleOf=el=>el?.getAttribute('aria-label') || el?.querySelector('h3')?.textContent || '';
  function stateForPresenter(){
    const chapter=chapters[index], next=slides[index][step+1] || slides[index+1]?.[0];
    const [begin,end]=chapter.time.match(/\d+/g).map(Number);
    const sec=Math.floor((elapsed[index]+(presenting?performance.now()-started:0))/1000);
    const slide=position();
    const kind=slide.matches('.warmup')?'warmup':slide.matches('.case-slide')?'case':slide.matches('.demo-slide')?'demo':
      slide.matches('.question')?'question':slide.matches('.transition')?'transition':slide.matches('.exercise')?'activity':'body';
    const talking=chapter.talking;
    const cues=Array.isArray(talking) || typeof talking==='string' ? talking : talking?.[kind];
    const points=cues || ({
      warmup:'Invite a quick vote. Ask one person what informed their choice.',
      case:chapter.caseCard?.text, body:slide.querySelector('p')?.textContent || titleOf(slide),
      activity:'Let a volunteer make a choice before you reveal the outcome.',
      demo:'Read the purpose aloud. Keep the backup available if the demonstration stalls.',
      question:'Invite two different answers. Ask which piece of evidence each person used.',
      transition:slide.querySelector('h3')?.textContent
    })[kind];
    return {title:titleOf(position())+(slide.hasAttribute('data-optional')?' · Optional':''),status:presenting?$('#progress').textContent:'Reading view',talking:Array.isArray(points)?points:[points],notes:typeof chapter.notes==='string'?chapter.notes:chapter.notes?.[kind] || '',
      next:titleOf(next)||'End of lecture',timer:`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')} / ${end-begin} min`};
  }
  // Round 6: in-page notes drawer, for hosted viewers where pop-up windows are blocked (N key)
  let drawer;
  function renderDrawer(){
    if(!drawer || drawer.hidden)return;
    const st=stateForPresenter();
    drawer.innerHTML=`<div class="nd-head"><strong>${escape(st.title)}</strong><span>${escape(st.timer)}</span><button type="button" class="nd-close" aria-label="Close notes">×</button></div><ul>${st.talking.filter(Boolean).map(t=>`<li>${escape(t)}</li>`).join('')}</ul><details><summary>Presenter notes</summary><p>${escape(st.notes||'')}</p></details><p class="nd-next">Up next · ${escape(st.next)}</p>`;
    drawer.querySelector('.nd-close').onclick=()=>toggleDrawer(false);
  }
  function toggleDrawer(force){
    if(!drawer){drawer=document.createElement('aside');drawer.id='notes-drawer';drawer.hidden=true;drawer.setAttribute('aria-label','Presenter notes');document.body.append(drawer)}
    drawer.hidden=force===undefined?!drawer.hidden:!force;
    renderDrawer();
  }
  function syncPresenter(){
    renderDrawer();
    if(!consoleWindow || consoleWindow.closed)return;
    const state=stateForPresenter();
    if(channel && consoleWindow.lectureReceiver)channel.postMessage(state);
    else consoleWindow.renderLectureState?.(state);
  }
  function launchPresenter(){
    try{consoleWindow=window.open('',channelName,'popup,width=800,height=650')}catch{consoleWindow=null}
    if(!consoleWindow){$('#speaker-status').textContent='Notes open on this page (N).';toggleDrawer(true);return}
    $('#speaker-status').textContent='';
    const doc=consoleWindow.document;
    if(!doc.querySelector('#speaker-slide')){
      doc.open();doc.write('<!doctype html><html lang="en"><meta charset="utf-8"><title>Lecture presenter view</title><style>body{font:19px/1.45 system-ui;background:#111d29;color:#eff6fa;margin:5vw}header{display:flex;justify-content:space-between;color:#8de2cf}h1{line-height:1.15}h2{font-size:1rem;color:#8de2cf}section{border-top:1px solid #456;padding:.6em 0}time{font-variant-numeric:tabular-nums}</style><header><b id="status"></b><time></time></header><h1 id="speaker-slide"></h1><p id="timer"></p><section><h2>Talking points</h2><ul></ul></section><section><h2>Presenter notes</h2><p id="notes"></p></section><section><h2>Next slide</h2><p id="up"></p></section></html>');doc.close();
      consoleWindow.renderLectureState=state=>{
        for(const [id,val] of Object.entries({status:state.status,'speaker-slide':state.title,timer:'Act time · '+state.timer,notes:state.notes,up:state.next}))doc.getElementById(id).textContent=val;
        doc.querySelector('ul').replaceChildren(...state.talking.map(t=>{const li=doc.createElement('li');li.textContent=t;return li}));
      };
      try{consoleWindow.lectureReceiver=new consoleWindow.BroadcastChannel(channelName);consoleWindow.lectureReceiver.onmessage=e=>consoleWindow.renderLectureState(e.data)}catch{}
      const clock=()=>doc.querySelector('time').textContent=new Date().toLocaleTimeString();
      clock();consoleWindow.setInterval(clock,1000);
    }
    consoleWindow.renderLectureState(stateForPresenter());consoleWindow.focus();
  }
  function savePosition(){try{sessionStorage.setItem(sessionKey,JSON.stringify({index,step:allSlides[index].indexOf(position()),presenting}))}catch{}}
  function visibleChapter(){
    const threshold=$('header').getBoundingClientRect().bottom+28;
    return Math.max(0,articles.findLastIndex(a=>a.getBoundingClientRect().top<=threshold));
  }
  function resetTally(){
    handCounts=[];
    const slide=position();
    const choices=slide.matches('.warmup,[data-revote]')?pollFor(chapters[index],index).choices:
      slide.querySelector('.choices')?chapters[index].choices:[];
    $('.tally').hidden=!choices.length;
    $('#hand-option').replaceChildren(...choices.map(c=>new Option(c,c)));
    displayHands();
  }
  function displayHands(){
    const count=handCounts[$('#hand-option').selectedIndex] || 0;
    $('#hands').value=count;$('#minus').disabled=count===0;
  }
  function countHands(delta){
    const option=$('#hand-option').selectedIndex;
    handCounts[option]=Math.max(0,(handCounts[option] || 0)+delta);displayHands();
  }
  function update(){
    articles.forEach((a,i)=>a.classList.toggle('active',i===index));
    allSlides[index].forEach(s=>s.classList.toggle('current-step',s===position()));
    $('#progress').textContent=presenting?`Act ${index+1} · Slide ${step+1} of ${slides[index].length}`:`Act ${index+1} of ${articles.length}`;
    $('#prev').disabled=index===0 && (!presenting || step===0);
    $('#next').disabled=index===articles.length-1 && (!presenting || step===slides[index].length-1);
    $('#deck-meter').max=slides.flat().length;
    $('#deck-meter').value=slides.slice(0,index).flat().length+step+1;
    $('#deck-meter').style.setProperty('--meter',getComputedStyle(articles[index]).getPropertyValue('--accent'));
    $('#act-jump').selectedIndex=index;
    syncPresenter();
  }
  function go(act,slide=0){
    if(act<0 || act>=articles.length || slide<0 || slide>=slides[act].length)return;
    if(presenting && act!==index){const now=performance.now();elapsed[index]+=now-started;started=now}
    document.dispatchEvent(new Event('lecture-slide-change'));
    index=act;step=slide;update();resetTally();savePosition();
    if(presenting && position().matches('.viz-step'))window.dispatchEvent(new Event('resize'));
    articles[index].querySelector('h2').focus({preventScroll:true});
    articles[index].scrollIntoView({block:'start'});
  }
  function move(dir){
    if(!presenting){go(index+dir);return}
    const target=step+dir;
    if(target<0){if(index>0)go(index-1,slides[index-1].length-1)}
    else if(target>=slides[index].length)go(index+1);
    else go(index,target);
  }
  function routeIndex(act,fullIndex){
    return slides[act].findIndex(slide=>allSlides[act].indexOf(slide)>=fullIndex);
  }
  function toggleCore(){
    const fullIndex=allSlides[index].indexOf(position());
    coreOnly=!coreOnly;
    slides=coreOnly?coreSlides:allSlides;
    $('#core-only').setAttribute('aria-pressed',String(coreOnly));
    try{sessionStorage.setItem('cyber-ethics.core-only',String(coreOnly))}catch{}
    const next=routeIndex(index,fullIndex);
    if(slides[index][next]===allSlides[index][fullIndex]){
      step=next;update();savePosition();
    }else go(index,next);
  }
  $('#core-only').onclick=toggleCore;
  function setMode(on){
    if(on){started=performance.now();interval=setInterval(syncPresenter,1000)}
    else{elapsed[index]+=performance.now()-started;clearInterval(interval)}
    presenting=on; document.body.classList.toggle('presenting',on);
    $('#present').textContent=on?'Exit presentation':'Presentation mode';
    $('#present').setAttribute('aria-pressed',String(on));
  }
  function toggleMode(){
    if(!presenting){const act=visibleChapter();if(act!==index){index=act;step=0}}
    setMode(!presenting);go(index,step);
  }
  $('#act-jump').innerHTML=chapters.map((_,i)=>`<option>Act ${i+1}</option>`).join('');
  $('#act-jump').onchange=e=>go(e.target.selectedIndex);
  document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#chapter-"]');if(a){e.preventDefault();go(Number(a.getAttribute('href').split('-')[1]))}});
  $('#present').onclick=toggleMode;$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);
  $('#speaker').onclick=launchPresenter;
  $('#hand-option').onchange=displayHands;
  $('#plus').onclick=()=>countHands(1);$('#minus').onclick=()=>countHands(-1);
  window.addEventListener('scroll',()=>{if(!presenting && visibleChapter()!==index){index=visibleChapter();step=0;update()}},{passive:true});
  document.addEventListener('keydown',e=>{
    if(!presenting || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey)return;
    if(e.key==='Escape'){e.preventDefault();toggleMode();return}
    if(e.target.closest('input,select,textarea,[contenteditable="true"]'))return;
    if(e.key.toLowerCase()==='o'){e.preventDefault();if(!e.repeat)toggleCore();return}
    if(e.key.toLowerCase()==='p'){e.preventDefault();launchPresenter();return}
    if(e.key.toLowerCase()==='n'){e.preventDefault();toggleDrawer();return}
    if(/^[1-6]$/.test(e.key)){e.preventDefault();go(Number(e.key)-1);return}
    if(e.key===' ' && !e.shiftKey && e.target.closest('button,a,summary,[role="button"]'))return;
    if(['ArrowRight','PageDown',' ','ArrowLeft','PageUp'].includes(e.key)){
      e.preventDefault();move(['ArrowLeft','PageUp'].includes(e.key)||(e.shiftKey && e.key===' ')?-1:1);
    }
  });
  resetTally();update();
  try{
    const pos=JSON.parse(sessionStorage.getItem(sessionKey));
    if(pos && allSlides[pos.index]?.[pos.step] && Number.isInteger(pos.index) && Number.isInteger(pos.step)){
      if(pos.presenting)setMode(true);
      go(pos.index,routeIndex(pos.index,pos.step));
    }
  }catch{}
}
