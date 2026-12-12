{
/* ============ constants ============ */
const DOM = {
  1:{n:'Cloud-native architecture',en:'Architecture Design and Implementation Built for the Cloud',w:25,c:'#8C4FFF',ic:['Amazon-EventBridge','Amazon-Simple-Queue-Service','Amazon-Elastic-Kubernetes-Service','Amazon-Bedrock','AWS-Transit-Gateway','Amazon-DynamoDB'],
     t:['1.1 Architecture built for the cloud','1.2 AI/ML integration','1.3 Hybrid cloud','1.4 Network architecture','1.5 Data, storage and databases']},
  2:{n:'Security, compliance, governance',en:'Security, Compliance, and Governance',w:25,c:'#DD344C',ic:['AWS-Identity-and-Access-Management','AWS-Key-Management-Service','AWS-Organizations','AWS-Security-Hub','Amazon-GuardDuty'],
     t:['2.1 Identity security','2.2 Encryption and key management','2.3 Multi-account governance','2.4 Meeting compliance requirements','2.5 Security and responsible AI']},
  3:{n:'Cost optimization',en:'Cost-Optimized Architecture Design',w:15,c:'#7AA116',ic:['AWS-Cost-Explorer','Savings-Plans','AWS-Budgets','AWS-Compute-Optimizer'],
     t:['3.1 Pricing models','3.2 Data transfer and network costs','3.3 Cost allocation and tracking','3.4 Storage and database costs']},
  4:{n:'Resilience, migration, DR',en:'Resilience, Migration, and Business Continuity',w:15,c:'#ED7100',ic:['AWS-Application-Migration-Service','AWS-Elastic-Disaster-Recovery','AWS-Backup','AWS-Resilience-Hub'],
     t:['4.1 Migration strategy','4.2 Disaster recovery','4.3 Business continuity']},
  5:{n:'Operations and automation',en:'Operational Excellence and Automation',w:20,c:'#E7157B',ic:['AWS-CloudFormation','AWS-CodePipeline','Amazon-CloudWatch','AWS-Systems-Manager','AWS-X-Ray'],
     t:['5.1 Infrastructure as code','5.2 CI/CD and DevSecOps','5.3 Observability','5.4 Operational automation']},
  0:{n:'Exam strategy and review',en:'Cross-cutting and exam technique',w:0,c:'#64748b',ic:['AWS-Well-Architected-Tool'],t:[]}
};
const EXAMS = {
  d1:{t:'Domain 1 practice',min:96,d:1}, d2:{t:'Domain 2 practice',min:96,d:2}, d3:{t:'Domain 3 practice',min:96,d:3},
  d4:{t:'Domain 4 practice',min:96,d:4}, d5:{t:'Domain 5 practice',min:96,d:5},
  mock:{t:'Full mock exam 1',min:180,d:0}, mock2:{t:'Full mock exam 2',min:180,d:0}, mix:{t:'Random mix of 20',min:48,d:0}, wrong:{t:'Review wrong answers',min:0,d:0}
};
const STICK = ['var(--y)','var(--p)','var(--g)','var(--b)'];
const $ = (s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mdInl=NoteEditor.inline, mdHTML=NoteEditor.toHTML;
const md = s=>mdInl(String(s??''));
const ico = (k,cls='')=>k?`<img class="aws ${cls}" src="assets/aws/${encodeURIComponent(k)}.svg" alt="${esc(k.replace(/-/g,' '))}" title="${esc(k.replace(/-/g,' '))}" loading="lazy" width="34" height="34">`:'';
const svc = k=>k.replace(/^(Amazon|AWS)-/,'').replace(/-/g,' ');
const serviceChips=keys=>keys.map(k=>`<span class="chip">${ico(k)}${svc(k)}</span>`).join('');
const today = ()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const DAY = 864e5, MIN = 6e4;
const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const flagI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4h11l-2 4 2 4H6"/></svg>';

/* ============ state ============ */
const KEY='sapc03-v1';
const freshState=()=>({done:{},srs:{},notes:{},board:null,exams:{},plan:{},run:null,wrong:{},seen:{},hl:{},sn:{},my:[],bk:0});
const isRecord=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
let S,savedState;
try{savedState=localStorage.getItem(KEY);S=JSON.parse(savedState)}catch(e){}
S={...freshState(),...(isRecord(S)?S:{})};
let saveT;
function persist(state){
  try{
    if(localStorage.getItem(KEY)!==savedState){
      $('#save-conflict').hidden=false;
      return false;
    }
    const serialised=JSON.stringify(state);
    localStorage.setItem(KEY,serialised);
    savedState=serialised;
    return true;
  }catch(e){return false}
}
function saveNow(){
  clearTimeout(saveT);saveT=null;
  if(persist(S))return true;
  if($('#save-conflict').hidden)toast('Unable to save progress in this browser.');
  return false;
}
const flushSave=()=>{if(saveT)saveNow()};
const save=()=>{clearTimeout(saveT);saveT=setTimeout(flushSave,150)};
addEventListener('pagehide',flushSave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave()});
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1800)};

/* ============ data ============ */
let idxRequest, migrationRequest;
const MODS={}, EXD={};
const readData=async path=>{
  const response=await fetch(path);
  if(!response.ok)throw new Error(`HTTP ${response.status} · ${path}`);
  return response.json();
};
const getIdx=()=>idxRequest||(idxRequest=readData('data/index.json').catch(error=>{idxRequest=null;throw error}));
const getMigration=()=>migrationRequest||(migrationRequest=readData('data/migrate.json').catch(error=>{migrationRequest=null;throw error}));
const lessonNum=(I,id)=>I.modules.find(m=>m.id===id)?.num;
const chapterLabel=chapter=>`Chapter ${chapter.id} · ${chapter.title}`;
const lessonRefs=(I,text)=>(text||'').replace(/\bmodule (\d{1,2})\b/gi,(ref,id)=>{
  const lesson=I.modules.find(m=>m.from.includes(id.padStart(2,'0')));
  return lesson?`Lesson ${lesson.num}`:ref;
});

function moveNotes(I,notes){
  const moved={};
  for(const m of I.modules){
    const values=[...m.from,m.id].map(id=>notes[id]).filter(value=>typeof value==='string'&&value.trim());
    if(values.length)moved[m.id]=values.join('\n\n');
  }
  return moved;
}

function moveBoard(I,board){
  if(!board)return;
  const numbers=new Map(I.modules.flatMap(m=>m.from.map(id=>[id,m.num])));
  for(const lane of Object.values(board)){
    for(const note of lane){
      note.s=note.s?.replace(/\b(?:module|bài) (\d{2})$/iu,(label,id)=>numbers.has(id)?`Lesson ${numbers.get(id)}`:label);
    }
  }
}

function migrateState(I,map,state){
  const done={},seen={},srs={},wrong={};
  for(const m of I.modules){
    if(state.done[m.id]||(m.from.length&&m.from.every(id=>state.done[id]))){
      done[m.id]=state.done[m.id]||Math.max(...m.from.map(id=>state.done[id]));
    }
    const last=Math.max(state.seen[m.id]||0,...m.from.map(id=>state.seen[id]||0));
    if(last)seen[m.id]=last;
  }
  for(const [id,review] of Object.entries(state.srs)){
    const target=map.cards[id]||id;
    if(!srs[target]||review.ivl>srs[target].ivl)srs[target]=review;
  }
  for(const [key,at] of Object.entries(state.wrong)){
    const id=key.startsWith('quiz:')&&map.quiz[key.slice(5)];
    const target=id?`quiz:${id}`:key;
    wrong[target]=Math.max(wrong[target]||0,at);
  }
  moveBoard(I,state.board);
  for(const q of state.run?.qs||[]){
    if(map.modules[q.module])q.module=map.modules[q.module];
    if(map.quiz[q.id])q.id=map.quiz[q.id];
  }
  Object.assign(state,{done,notes:moveNotes(I,state.notes),seen,srs,wrong,mv:1});
}
const getMod=async id=>MODS[id]||(MODS[id]=await readData(`data/modules/${id}.json`));
const getExam=async id=>{
  if(EXD[id])return EXD[id];
  if(id==='mix'){const I=await getIdx();const q=[...I.quiz].sort(()=>Math.random()-.5).slice(0,20);return {id,title:EXAMS.mix.t,questions:q}}
  if(id==='wrong'){const I=await getIdx();const all=[];for(const e of I.exams){const x=await getExam(e.id);x.questions.forEach((q,i)=>{if(S.wrong[`${e.id}:${i}`])all.push(q)})}
    I.quiz.forEach(q=>{if(S.wrong[`quiz:${q.id}`])all.push(q)});return {id,title:EXAMS.wrong.t,questions:all}}
  return EXD[id]=await (await fetch(`data/exams/${id}.json`)).json();
};

/* ============ SRS (SM-2 lite) ============ */
const card=id=>S.srs[id]||{ivl:0,ef:2.5,due:0,reps:0};
const nextIvl=(c,g)=>{ // returns [ivlDays, dueMs]
  let ivl=c.ivl, ef=c.ef;
  if(g===0) return [0,MIN,Math.max(1.3,ef-.2)];
  if(c.reps===0){ if(g===1) return [0,10*MIN,ef-.15]; if(g===2) return [1,DAY,ef]; return [4,4*DAY,ef+.15]; }
  if(g===1){ivl=Math.max(1,ivl*1.2);ef=Math.max(1.3,ef-.15)}
  else if(g===2){ivl=Math.max(1,ivl*ef)}
  else {ivl=Math.max(2,ivl*ef*1.3);ef+=.15}
  return [ivl,ivl*DAY,ef];
};
const fmtIvl=ms=>ms<60*MIN?`${Math.round(ms/MIN)} min`:ms<DAY?`${Math.round(ms/36e5)} h`:`${Math.round(ms/DAY)} d`;
const grade=(id,g)=>{const c=card(id);const [ivl,ms,ef]=nextIvl(c,g);S.srs[id]={ivl,ef,due:Date.now()+ms,reps:g===0?0:c.reps+1,last:Date.now()};save()};
const isDue=id=>{const c=S.srs[id];return c&&c.due<=Date.now()};
const dueCount=I=>allCards(I).filter(c=>isDue(c.id)).length;
const mastered=id=>{const c=S.srs[id];return c&&c.ivl>=3};

/* ============ readiness ============ */
const readiness=(I,d)=>{
  const ms=I.modules.filter(m=>m.domain===d);if(!ms.length)return 0;
  const les=ms.filter(m=>S.done[m.id]).length/ms.length;
  const cs=I.cards.filter(c=>c.d===d);const cm=cs.length?cs.filter(c=>mastered(c.id)).length/cs.length:0;
  let ex=0;for(const [id,runs] of Object.entries(S.exams))for(const r of runs){const b=r.by?.[d];if(b&&b.t)ex=Math.max(ex,b.c/b.t)}
  return .4*les+.3*cm+.3*ex;
};

/* ============ router ============ */
const app=$('#app');
const routes={home,learn,cards,exam,notes,plan:planPage,library};
let cleanup=[];
let routeGeneration=0;
const onLeave=f=>cleanup.push(f);
async function route(){
  const generation=++routeGeneration;
  cleanup.forEach(f=>{try{f()}catch(e){}});cleanup=[];
  let h=(location.hash||'#home').slice(1),lessonView=false;
  setMenu(false);
  try{
    const legacy=h.match(/^m(\d{2})(\/s\d+)?$/);
    const [I,map]=await Promise.all([getIdx(),(S.mv!==1||legacy)?getMigration():null]);
    if(generation!==routeGeneration)return;
    if(S.mv!==1){migrateState(I,map,S);save()}
    if(legacy&&map.modules[legacy[1]]){
      h=`m${map.modules[legacy[1]]}${legacy[2]||''}`;
      history.replaceState(null,'',`#${h}`);
    }
    $$('.nav a.l').forEach(a=>{
      const route=a.dataset.r;
      const active=h.split('/')[0]===route||(route==='learn'&&/^(m|d)\d/.test(h))||(route==='exam'&&h.startsWith('x-'))||(route==='home'&&h==='plan');
      a.classList.toggle('on',active);
      if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    let m;CUR={page:h.split('/')[0]};
    if((m=h.match(/^m(\d{4})(?:\/s(\d+))?$/))&&lessonNum(I,m[1])){
      CUR.m=m[1];lessonView=true;await lesson(I,m[1],m[2]==null?null:`s${m[2]}`);
    }
    else if(m=h.match(/^cards\/m(\d{4})(?:\/c([\w-]+))?$/)) cards(I,`m${m[1]}`,m[2]);
    else if(m=h.match(/^library(?:\/([\w-]+))?$/)) library(I,m[1]);
    else if(m=h.match(/^d(\d)$/)) domain(I,+m[1]);
    else if(m=h.match(/^x-(\w+)(?:\/(result|practice|timed))?$/)) await runExam(I,m[1],m[2]);
    else (Object.hasOwn(routes,h)?routes[h]:home)(I);
    if(generation!==routeGeneration)return;
    updDue(I);
  }catch(e){if(generation!==routeGeneration)return;console.error(e);app.innerHTML=`<div class="wrap sec"><div class="empty">Could not load this content. ${esc(e.message)}</div></div>`}
  app.firstElementChild?.classList.add('view');
  if(!lessonView)window.scrollTo({top:0,behavior:'instant'});
  reveal();
  if(!$('#tutor').hidden&&!T.busy){pickChat();tRender()}
}
addEventListener('hashchange',route);
const updDue=I=>{const n=dueCount(I);const b=$('#due');b.hidden=!n;b.textContent=n};
// Cards and lesson sections rise in as they scroll into view. Items that arrive together are
// staggered (70 ms apart, at most 420 ms) so a fresh page builds up instead of popping in.
const REVEAL='.reveal,.overview-hero-actions,.overview-domains li,.overview-today,.overview-action,.overview-resume,.exitem,.arch.lib,.nbm,.lesson-view .s';
const reveal=()=>{const io=new IntersectionObserver(es=>{
    es.filter(e=>e.isIntersecting).forEach((e,k)=>{const t=e.target;io.unobserve(t);
      t.style.setProperty('--d',Math.min(k*70,420)+'ms');t.classList.remove('pre');t.classList.add('in');
      const done=ev=>{if(ev.target!==t)return;t.removeEventListener('animationend',done);t.classList.remove('in');t.style.removeProperty('--d')};
      t.addEventListener('animationend',done)})},
    {threshold:0,rootMargin:'0px 0px -8% 0px'});
  $$(REVEAL,app).forEach(e=>{e.classList.add('reveal','pre');io.observe(e)});onLeave(()=>io.disconnect())};

/* ============ PLANNER ============ */
const PL=()=>S.pl||(S.pl={exam:'',days:[1,2,3,4,5,6],review:7,tasks:[]});
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pday=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(s,n)=>{const d=pday(s);d.setDate(d.getDate()+n);return ymd(d)};
const dDiff=(a,b)=>Math.round((pday(b)-pday(a))/DAY);
const fmtD=(s,o={weekday:'short',day:'numeric',month:'short'})=>pday(s).toLocaleDateString('en-GB',o);
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const ranOn=(id,d)=>(S.exams[id]||[]).some(r=>ymd(new Date(r.at))>=d);
const IC={chev:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  x:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'};
const PLAN_BUDGETS=[30,60,90,120,180];
const LESSON_MIN=30;
const PLAN_LIMIT=2;
const planBudget=p=>PLAN_BUDGETS.includes(p.minutes)?p.minutes:60;
const lessonFor=(I,id)=>I.modules.find(m=>m.id===id);
const remainingLessons=I=>I.modules.filter(m=>!S.done[m.id]);
const recentLesson=I=>remainingLessons(I).filter(m=>S.seen[m.id]).sort((a,b)=>S.seen[b.id]-S.seen[a.id])[0];
const planCountdown=left=>left===0?'Exam today':`${left} day${left===1?'':'s'} to the exam`;

function buildPlan(I){
  const p=PL(),td=today(),budget=planBudget(p);
  if(!p.exam||!Number.isFinite(pday(p.exam).getTime()))return null;
  const left=dDiff(td,p.exam);
  if(left<0)return {past:true,p,left};
  const scheduled=S.plan[td]||{};
  const days=Array.from({length:left},(_,i)=>{
    const d=addD(td,i);
    return {d,les:[],ex:[],review:false,study:p.days.includes(pday(d).getDay())};
  });
  const study=days.filter(day=>day.study);
  const review=study.filter(day=>dDiff(day.d,p.exam)<=p.review);
  const lessons=remainingLessons(I).filter(m=>!scheduled['L'+m.id]);
  const dailyLessons=Math.min(PLAN_LIMIT,Math.floor(budget/LESSON_MIN));
  // In a short schedule, keep up to two review sessions and spend the rest on coverage.
  const squeezed=lessons.length>(study.length-review.length)*dailyLessons;
  const reserve=squeezed?Math.min(review.length,Math.floor(study.length/4),2):review.length;
  const reviewDays=reserve?review.slice(-reserve):[];
  reviewDays.forEach(day=>{day.review=true});
  const lessonDays=study.filter(day=>!day.review);

  const todayPlan=days[0];
  const fixed=Array.isArray(scheduled.L2)&&todayPlan?.study;
  if(fixed){
    todayPlan.les=scheduled.L2.filter(id=>lessonFor(I,id)).slice(0,dailyLessons);
    todayPlan.ex=scheduled.X2?.slice(0,PLAN_LIMIT-todayPlan.les.length)||[];
    todayPlan.light=!!scheduled.light2;
  }
  const fixedLessons=new Set(todayPlan?.les);
  const pending=lessons.filter(m=>!fixedLessons.has(m.id));
  const available=lessonDays.filter(day=>!fixed||day!==todayPlan);
  const capacity=available.length*dailyLessons;
  if(pending.length>capacity){
    const recent=recentLesson(I)?.id;
    pending.sort((a,b)=>Number(b.id===recent)-Number(a.id===recent)||DOM[b.domain].w-DOM[a.domain].w);
  }
  const assigned=pending.slice(0,capacity);
  let cursor=0;
  available.forEach((day,i)=>{
    const n=Math.min(dailyLessons,Math.ceil((assigned.length-cursor)/(available.length-i)));
    day.les=assigned.slice(cursor,cursor+n).map(m=>m.id);
    cursor+=n;
  });

  const unfinished=remainingLessons(I);
  const reviewPool=[
    ...(['mock','mock2'].filter(id=>!S.exams[id]?.length)),
    ...(Object.keys(S.wrong).length?['wrong']:[]),
    ...[1,2,5,3,4].filter(d=>!S.exams['d'+d]?.length&&!unfinished.some(m=>m.domain===d)).map(d=>'d'+d),
    'mix'
  ];
  const examMinutes=id=>id==='wrong'?Math.max(10,Object.keys(S.wrong).length*3):EXAMS[id].min;
  const booked=new Set(todayPlan?.ex);
  const reviewWork=reviewDays.filter(day=>!fixed||day!==todayPlan);
  reviewWork.forEach(day=>{
    const finalDay=dDiff(day.d,p.exam)===1&&(reviewDays.length>1||budget<EXAMS.mock.min);
    const choice=!finalDay&&reviewPool.find(id=>!booked.has(id)&&examMinutes(id)<=budget);
    if(choice){
      day.ex.push(choice);
      booked.add(choice);
    }else day.light=true;
  });
  if(todayPlan?.study&&!fixed){
    const P=S.plan[td]||(S.plan[td]={});
    Object.assign(P,{L2:todayPlan.les.slice(),X2:todayPlan.ex.slice(),light2:!!todayPlan.light});
    save();
  }
  return {p,td,left,days,budget,unscheduled:pending.length-assigned.length,undone:unfinished.length,reviewCount:reviewDays.length};
}

function dayItems(I,day){
  if(!day)return [];
  const P=S.plan[day.d]||{},items=[];
  day.les.forEach(id=>{
    const m=lessonFor(I,id);
    if(m)items.push({k:'L'+id,t:m.title,sub:`Lesson ${m.num} · about ${LESSON_MIN} min`,href:`#m${id}`,done:!!S.done[id]||!!P['L'+id],lock:!!S.done[id],c:DOM[m.domain].c});
  });
  day.ex.forEach(id=>{
    const E=EXAMS[id];if(!E)return;
    items.push({k:'X'+id,t:E.t,sub:id==='wrong'?`About ${Math.max(10,Object.keys(S.wrong).length*3)} min`:`Up to ${E.min} min`,href:`#x-${id}`,done:ranOn(id,day.d)||!!P['X'+id],lock:ranOn(id,day.d),c:DOM[E.d].c});
  });
  if(day.light)items.push({k:'light',t:'Review key flashcards',sub:'10 min',href:'#cards',done:!!P.light});
  return items;
}
const taskItems=d=>PL().tasks.filter(t=>t.d===d).map(t=>({k:'T'+t.id,t:t.t,sub:'Your task',done:!!t.done,task:t.id}));
const taskRow=(x,day)=>`<li class="task${x.done?' done':''}" style="--tc:${x.c||'var(--acc)'}"><label class="tck"><input type="checkbox" data-k="${x.k}" data-day="${day}"${x.task?` data-task="${x.task}"`:''}${x.done?' checked':''}${x.lock?' disabled':''}><span class="tx"><b>${esc(x.t)}</b><small>${esc(x.sub)}</small></span></label>${x.href?`<a class="go" href="${x.href}" aria-label="Open ${esc(x.t)}">${IC.chev}</a>`:''}${x.task?`<button type="button" class="go" data-del="${x.task}" aria-label="Delete task ${esc(x.t)}">${IC.x}</button>`:''}</li>`;
function bindTasks(root,redraw){
  root.addEventListener('change',e=>{
    const i=e.target;if(!i.dataset?.k)return;
    if(i.dataset.task){const t=PL().tasks.find(t=>t.id===i.dataset.task);if(t)t.done=i.checked}
    else{const P=S.plan[i.dataset.day]||(S.plan[i.dataset.day]={});P[i.dataset.k]=i.checked}
    i.closest('.task').classList.toggle('done',i.checked);save();
    redraw();
    root.querySelector(`[data-k="${CSS.escape(i.dataset.k)}"][data-day="${i.dataset.day}"]`)?.focus();
  });
  root.addEventListener('click',e=>{
    const d=e.target.closest('[data-del]');if(!d)return;
    PL().tasks=PL().tasks.filter(t=>t.id!==d.dataset.del);save();redraw();
    (root.querySelector('[data-del]')||$('#ptt')||$('#overview-plan-link'))?.focus();
  });
}
const addTask=(d,t)=>{t=t.trim();if(!t)return false;PL().tasks.push({id:uid(),d,t,done:false});save();return true};

function todayCard(I,plan){
  const el=$('#pcard');if(!el)return;
  const td=today(),items=[...dayItems(I,plan?.days?.[0]),...taskItems(td)],done=items.filter(x=>x.done).length;
  const active=plan&&!plan.past;
  el.hidden=!items.length&&!active;
  if(el.hidden)return;
  el.innerHTML=`<div class="overview-heading"><div><h2>Today's plan</h2><p>${active?planCountdown(plan.left):fmtD(td)}</p></div><a class="overview-link" id="overview-plan-link" href="#plan">Study plan ${IC.chev}</a></div>
    ${items.length?`<ul class="tasks">${items.slice(0,3).map(x=>taskRow(x,td)).join('')}</ul>${items.length>3?`<a class="overview-link more-tasks" href="#plan">See all ${items.length} tasks ${IC.chev}</a>`:''}<p class="overview-task-progress">${done} of ${items.length} complete</p>`:
      `<p class="overview-task-progress">${plan.left===0?'Your scheduled study sessions are finished.':"You have no scheduled tasks today."}</p>`}`;
}

function planPage(I){
  const p=PL(),td=today();
  let shown=14;
  app.innerHTML=`<div class="wrap sec study-plan"><div class="crumb"><a href="#home">Overview</a><span>/</span><span>Study plan</span></div>
    <h1>Study plan</h1><p class="lead">Choose when you can study. Your schedule balances lesson coverage and review within the time you have.</p>
    <div class="card plset"><div class="pf"><label for="pxd">Exam date</label><input type="date" id="pxd" min="${td}" value="${esc(p.exam)}"></div>
      <div class="pf"><label for="pmin">Time per study day</label><select id="pmin">${PLAN_BUDGETS.map(v=>`<option value="${v}"${v===planBudget(p)?' selected':''}>${v} min</option>`).join('')}</select></div>
      <div class="pf"><label for="prv">Review window</label><select id="prv">${[0,3,5,7,10,14].map(v=>`<option value="${v}"${v===p.review?' selected':''}>${v?`Final ${v} days`:'None'}</option>`).join('')}</select></div>
      <div class="pf plan-weekdays"><span class="lbl" id="pdl">Study days</span><div class="wdays" role="group" aria-labelledby="pdl">${[1,2,3,4,5,6,0].map(w=>`<button type="button" class="pill${p.days.includes(w)?' on':''}" data-w="${w}" aria-pressed="${p.days.includes(w)}">${WD[w]}</button>`).join('')}</div></div></div>
    <div id="psum" aria-live="polite"></div>
    <section class="study-schedule" aria-labelledby="schedule-title">
      <div class="overview-heading"><h2 id="schedule-title">Schedule</h2><button class="btn" type="button" id="ptoggle" aria-expanded="false" aria-controls="ptadd">Add a task</button></div>
      <form class="tadd" id="ptadd" hidden><input type="date" id="ptd" min="${td}" value="${td}" aria-label="Task date" required><input type="text" id="ptt" maxlength="140" placeholder="Task name" aria-label="Task name" required><button type="submit" class="pri">Add task</button></form>
      <div id="psched"></div><button class="btn" type="button" id="pmore" hidden>Show more days</button>
    </section></div>`;
  const draw=()=>{
    const plan=buildPlan(I);
    $('#psum').innerHTML=!plan?`<p class="study-status">Set your exam date to schedule lessons and review.</p>`
      :plan.past?`<p class="study-status">Your exam date has passed. Pick a new date to rebuild the schedule.</p>`
      :`<div class="study-status"><b>${planCountdown(plan.left)}</b><span>${plan.undone} lessons remaining</span><span>${plan.reviewCount} review session${plan.reviewCount===1?'':'s'}</span></div>
        ${plan.unscheduled?`<p class="study-shortfall"><b>${plan.unscheduled} ${plan.unscheduled===1?'lesson sits':'lessons sit'} outside this schedule.</b> ${plan.left?`${plan.days.some(day=>day.les.length)?'The scheduled lessons focus on higher-weight domains. ':''}${plan.budget<PLAN_LIMIT*LESSON_MIN?'Increase your daily study time or choose more study days.':'Choose more study days to fit additional lessons.'}`:'Open Lessons or Flashcards if you have time for a quick review.'}</p>`:''}`;
    const days=plan&&!plan.past?plan.days:[];
    const byDate=new Map(days.map(day=>[day.d,day]));
    const examDate=plan&&!plan.past?plan.p.exam:'';
    if(examDate)byDate.set(examDate,{d:examDate,exam:true,les:[],ex:[]});
    for(const {d} of PL().tasks)if(d>=td&&!byDate.has(d))byDate.set(d,{d,les:[],ex:[]});
    const list=[...byDate.values()].sort((a,b)=>a.d.localeCompare(b.d));
    let wkey='',html='';
    list.slice(0,shown).forEach(day=>{
      const date=pday(day.d);date.setDate(date.getDate()-((date.getDay()+6)%7));const week=ymd(date);
      if(week!==wkey){if(wkey)html+='</div>';wkey=week;html+=`<h3 class="pwk">Week of ${fmtD(week,{day:'numeric',month:'short'})}</h3><div class="pweek">`}
      const tasks=[...dayItems(I,day),...taskItems(day.d)];
      const type=day.exam?'Exam day':day.review?'Review':tasks.length?'':day.study?'Open session':'Rest day';
      html+=`<div class="pday${day.d===td?' now':''}${tasks.length?'':' rest'}${day.exam?' exam':''}"><div class="pdh"><b>${day.d===td?'Today':fmtD(day.d,{weekday:'long'})}</b><span class="mute small">${fmtD(day.d,{day:'numeric',month:'short'})}</span>${type?`<span class="plan-day-type">${type}</span>`:''}</div>${tasks.length?`<ul class="tasks">${tasks.map(x=>taskRow(x,day.d)).join('')}</ul>`:''}</div>`;
    });
    if(wkey)html+='</div>';
    $('#psched').innerHTML=html||'<p class="mute">Nothing scheduled yet.</p>';
    $('#pmore').hidden=shown>=list.length;
  };
  const reset=()=>{
    const day=S.plan[td];
    if(day){delete day.L2;delete day.X2;delete day.light2}
    shown=14;save();draw();
  };
  $('#pxd').onchange=e=>{p.exam=e.target.value;reset()};
  $('#prv').onchange=e=>{p.review=+e.target.value;reset()};
  $('#pmin').onchange=e=>{p.minutes=+e.target.value;reset()};
  $('.wdays').onclick=e=>{
    const b=e.target.closest('[data-w]');if(!b)return;
    const w=+b.dataset.w,on=p.days.includes(w);
    if(on&&p.days.length===1){toast('Keep at least one study day');return}
    p.days=on?p.days.filter(x=>x!==w):[...p.days,w];
    b.classList.toggle('on',!on);b.setAttribute('aria-pressed',String(!on));reset();
  };
  $('#ptoggle').onclick=e=>{
    const form=$('#ptadd');
    form.hidden=!form.hidden;e.target.setAttribute('aria-expanded',String(!form.hidden));
    if(!form.hidden)$('#ptt').focus();
  };
  $('#ptadd').onsubmit=e=>{
    e.preventDefault();const d=$('#ptd').value;
    if(addTask(d,$('#ptt').value)){$('#ptt').value='';draw();toast(`Task added for ${d===td?'today':fmtD(d)}`)}
  };
  $('#pmore').onclick=()=>{
    const existing=$$('.pday').length;shown+=14;draw();
    const next=$$('.pday')[existing];next.tabIndex=-1;next.focus();
  };
  bindTasks($('#psched'),draw);
  draw();
}


/* ============ TUTOR (Claude) ============ */
// The page runs the agent loop: /api/chat streams one model response at a time, and tools
// that touch the user's data (lessons, notes, cards, diagrams) run here in the browser.
// The API has its own CloudFront distribution (see tools/deploy-api.ps1), so every host calls it cross-origin.
const API='https://d2ytznf49zmjg2.cloudfront.net/api/chat';
const AKEY='sapc03-ai-key';
const AI=()=>S.ai||(S.ai={chats:[],dg:[],spend:null});
let CUR={};
const T={chat:null,review:null,busy:false,ctl:null,live:null,err:'',cancel:null};
const TN={web_search:'Searching AWS documentation',search_lessons:'Searching the lessons',get_progress:'Reading your progress',find_icons:'Picking icons',draft_diagram:'Drawing the diagram',save_note:'Drafting a note',create_flashcards:'Drafting flashcards'};
const tIco={chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>',plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  stop:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',web:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/></svg>',tool:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 7l3-3 3 3-3 3M17 4v6"/><circle cx="7" cy="17" r="3"/><path d="M9 15l6-6"/></svg>'};

/* note formatting: the tutor writes markdown; people get **bold**, ++underline++ and ==highlight== from a toolbar */
const FMT={b:['**','Bold (Ctrl+B)','<b>B</b>'],u:['++','Underline (Ctrl+U)','<u>U</u>'],m:['==','Highlight (Ctrl+Shift+H)','<mark>H</mark>']};
function wrapSel(ta,k){const a=FMT[k][0],n=a.length,v=ta.value;let s=ta.selectionStart,e=ta.selectionEnd;
  const sel=v.slice(s,e);
  if(v.slice(s-n,s)===a&&v.slice(e,e+n)===a){ta.setRangeText(sel,s-n,e+n,'select')}                       // **[text]** -> text
  else if(sel.length>=2*n&&sel.startsWith(a)&&sel.endsWith(a)){ta.setRangeText(sel.slice(n,-n),s,e,'select')} // [**text**] -> text
  else{const lead=sel.match(/^\s*/)[0],core=sel.trim(),trail=core?sel.slice(lead.length+core.length):'';
    const word=core||'text';ta.setRangeText(lead+a+word+a+trail,s,e,'end');s+=lead.length+n;ta.setSelectionRange(s,s+word.length)}
  ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus()}
function richNote(ta,onEdit){
  const wrap=document.createElement('div');wrap.className='rnote no-hl';ta.before(wrap);
  const bar=document.createElement('div');bar.className='fmtbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Text format');
  bar.innerHTML=Object.entries(FMT).map(([k,f])=>`<button type="button" data-f="${k}" title="${f[1]}" aria-label="${f[1]}">${f[2]}</button>`).join('')+'<span class="fmthint">Select text, then pick a format</span>';
  const view=document.createElement('div');view.className='noteview';view.tabIndex=0;view.title='Click to edit';
  wrap.append(bar,ta,view);
  const show=edit=>{const empty=!ta.value.trim();edit=edit||empty;wrap.classList.toggle('editing',edit);if(edit)onEdit?.();else view.innerHTML=mdHTML(ta.value)};
  const edit=()=>{show(true);ta.focus()};
  bar.addEventListener('mousedown',e=>e.preventDefault());
  bar.onclick=e=>{const b=e.target.closest('[data-f]');if(b)wrapSel(ta,b.dataset.f)};
  ta.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),f=!e.shiftKey&&k==='b'?'b':!e.shiftKey&&k==='u'?'u':e.shiftKey&&k==='h'?'m':'';if(f){e.preventDefault();wrapSel(ta,f)}});
  ta.addEventListener('focus',()=>show(true));
  ta.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==ta&&wrap.isConnected)show(false)}));
  view.onclick=e=>{if(!e.target.closest('a,summary'))edit()};view.onkeydown=e=>{if(e.target===view&&(e.key==='Enter'||e.key===' ')){e.preventDefault();edit()}};
  show(document.activeElement===ta);return wrap}

/* ---- tools that run in the page ---- */
const STOPW=new Set('the a an and or of to in on for with is are be by as at from that this it what how which when why does do vs into than can use using'.split(' '));
const toks=s=>(String(s).toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>1&&!STOPW.has(w));
let SIDX=null;
function searchLessons(I,q,n){
  if(!SIDX){const df=new Map();SIDX=I.search.map(x=>{const tf=new Map();toks(x.h).forEach(w=>tf.set(w,(tf.get(w)||0)+3));const t=toks(x.t);t.forEach(w=>tf.set(w,(tf.get(w)||0)+1));tf.forEach((_,w)=>df.set(w,(df.get(w)||0)+1));return {x,tf,len:t.length+20}});SIDX.df=df}
  const Q=[...new Set(toks(q))],N=SIDX.length;if(!Q.length)return [];
  return SIDX.map(d=>{let s=0,hit=0;Q.forEach(w=>{const f=d.tf.get(w);if(f){hit++;s+=Math.log(1+N/SIDX.df.get(w))*f*2.2/(f+1.2*(.25+.75*d.len/140))}});return [s*hit/Q.length,d.x]})
    .filter(z=>z[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,n).map(([,x])=>{const m=I.modules.find(y=>y.id===x.m);
      const paras=x.t.split(/\n\n+/).map(t=>t.trim()).filter(Boolean).map(t=>({type:'text',text:t.slice(0,1500)}));
      return {type:'search_result',source:`#m${x.m}/s${x.s}`,title:`Lesson ${m.num} · ${m.title} — ${x.h}`,content:paras.length?paras:[{type:'text',text:x.h}],citations:{enabled:true}}})}
const ALIAS={s3:'simple storage service',sqs:'simple queue service',sns:'simple notification service',ses:'simple email service',kms:'key management service',iam:'identity access management',elb:'elastic load balancing',alb:'application load balancer',nlb:'network load balancer',gwlb:'gateway load balancer',ebs:'elastic block store',efs:'elastic file system',ecs:'elastic container service',eks:'elastic kubernetes service',ecr:'elastic container registry',apigw:'api gateway',tgw:'transit gateway',dx:'direct connect',ssm:'systems manager',r53:'route 53',sfn:'step functions',msk:'managed streaming kafka',dms:'database migration service',mgn:'application migration service',drs:'elastic disaster recovery',sso:'iam identity center',igw:'internet gateway',nat:'nat gateway',acm:'certificate manager',ddb:'dynamodb',cw:'cloudwatch'};
let ICONS=null;const getIcons=async()=>ICONS||(ICONS=await readData('data/icons.json'));
function findIcons(q){
  const raw=String(q).toLowerCase().replace(/[_-]/g,' ').replace(/^(amazon|aws)\s+/,''),Q=toks(raw.split(/\s+/).map(w=>ALIAS[w]||w).join(' '));if(!Q.length)return [];
  const res=/bucket|instance|table|role|user|log|topic|queue|endpoint|function|volume|snapshot|policy|alarm|rule|stream|client|server|mobile|internet|gateway|load balancer|data center|sdk|console|office|vault|attachment/.test(raw);
  return ICONS.map(n=>{const w=toks(n.replace(/[_-]/g,' '));let s=0;Q.forEach(t=>{if(w.includes(t))s+=3;else if(w.some(x=>x.length>2&&(x.startsWith(t)||t.startsWith(x))))s+=1});if(!s)return null;
    return [s-w.length*.08-(n.startsWith('Res_')!==res?.6:0),n]}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1])}
const pct=r=>r?.length?Math.round(Math.max(...r.map(x=>x.c/x.t))*100)+'%':'not taken';
function progress(I){
  const p=PL(),done=I.modules.filter(m=>S.done[m.id]);
  const domains=[1,2,3,4,5].map(d=>{const ms=I.modules.filter(m=>m.domain===d);return {domain:d,name:DOM[d].n,weight:DOM[d].w+'%',lessons_done:`${ms.filter(m=>S.done[m.id]).length}/${ms.length}`,best_practice_exam:pct(S.exams['d'+d]),attempts:(S.exams['d'+d]||[]).length}});
  return {today:today(),lessons_completed:`${done.length}/${I.modules.length}`,next_lessons:I.modules.filter(m=>!S.done[m.id]).slice(0,6).map(m=>`${m.id} · ${m.num} ${m.title}`),domains,
    full_mocks:['mock','mock2'].map(id=>({exam:EXAMS[id].t,best:pct(S.exams[id])})),flashcards_due:dueCount(I),my_flashcards:S.my.length,
    exam_date:p.exam||'not set',days_to_exam:p.exam?Math.round((pday(p.exam)-pday(today()))/DAY):null}}
function draftDiagram(I,c,u){
  const x=u.input||{},L=new Set(ICONS),err=[],warn=[],W=+x.w,H=+x.h,GKS=Object.keys(GK);
  if(!Array.isArray(x.nodes)||!x.nodes.length)return ['nodes are required',1];
  if(!(W>0&&H>0))return ['w and h must be positive numbers',1];
  const ids=new Set();
  x.nodes.forEach(n=>{if(!n||typeof n.id!=='string'||!n.id)return err.push('every node needs a string id');if(ids.has(n.id))err.push(`duplicate node id ${n.id}`);ids.add(n.id);
    if(!L.has(n.icon)){const near=findIcons(n.icon||n.label||'').slice(0,4);err.push(`unknown icon "${n.icon}" on node ${n.id}${near.length?` (close matches: ${near.join(', ')})`:''}`)}
    if(!(isFinite(n.x)&&isFinite(n.y)))err.push(`node ${n.id} needs numeric x and y`)});
  const edges=(Array.isArray(x.edges)?x.edges:[]).map(e=>({...e,id:e.id||`${e.from}-${e.to}`}));
  edges.forEach(e=>{if(!ids.has(e.from)||!ids.has(e.to))err.push(`edge ${e.id} references a missing node`)});
  (x.groups||[]).forEach(g=>{if(!GKS.includes(g.kind))err.push(`group "${g.label}" has unknown kind ${g.kind}`)});
  if(err.length)return [`Not drawn. Fix these and call draft_diagram again:\n- ${err.join('\n- ')}`,1];
  const N=x.nodes,foot=n=>n.y+(n.sub?1.6:1.4);
  for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j],dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);if(dx<2.2&&dy<((a.y<=b.y?a:b).sub?2.4:2))warn.push(`nodes ${a.id} and ${b.id} are too close (dx ${dx.toFixed(1)}, dy ${dy.toFixed(1)})`)}
  N.forEach(n=>{if(n.x<0||n.y<0||n.x+1>W||foot(n)>H)warn.push(`node ${n.id} falls outside the ${W}×${H} canvas`)});
  (x.groups||[]).forEach(g=>{if(g.x<0||g.y<0||g.x+g.w>W+.01||g.y+g.h>H+.01)warn.push(`group "${g.label}" falls outside the canvas`);
    N.forEach(n=>{if(n.x+.5>g.x&&n.x+.5<g.x+g.w&&n.y+.5>g.y&&n.y+.5<g.y+g.h&&(n.y-g.y<.6||n.x-g.x<.25||g.x+g.w-n.x-1<.25||g.y+g.h-foot(n)<.05))warn.push(`node ${n.id} is too close to the border of group "${g.label}"`)})});
  const eids=new Set(edges.map(e=>e.id));(x.steps||[]).forEach((s,k)=>{(s.nodes||[]).forEach(id=>{if(!ids.has(id))warn.push(`step ${k+1} lists unknown node ${id}`)});(s.edges||[]).forEach(id=>{if(!eids.has(id))warn.push(`step ${k+1} lists unknown edge ${id}`)})});
  const a={title:String(x.title||'Architecture'),caption:String(x.caption||''),w:W,h:H,groups:(x.groups||[]).map(g=>({kind:g.kind,label:g.label||'',x:+g.x,y:+g.y,w:+g.w,h:+g.h})),
    nodes:N.map(n=>({id:n.id,icon:n.icon,label:String(n.label||''),...(n.sub?{sub:String(n.sub)}:{}),x:+n.x,y:+n.y})),edges,notes:(x.notes||[]).map(n=>({x:+n.x,y:+n.y,w:+n.w||3,text:String(n.text||'')})),
    steps:(x.steps||[]).map(s=>({title:String(s.title||''),text:String(s.text||''),nodes:s.nodes||[],edges:s.edges||[]}))};
  warn.splice(12);
  ArchLayout.layout(a,ArchLayout.sizing(100)).edges.forEach((edge,index)=>{
    if(!edge.ok){
      const target=N.find(n=>n.id===edges[index].to);
      warn.push(`edge "${edge.id}" cannot reach "${target.label||target.id}" (${edge.issues[0]}); move a node or add space`);
    }
    if(edge.labelNeeded&&(!edge.label||edge.label.crowded))warn.push(`edge "${edge.id}" has no clear space for its label; shorten the label or add space between nodes`);
    if(edge.pts.slice(1).some((q,i)=>Math.abs(q[0]-edge.pts[i][0])>.5&&Math.abs(q[1]-edge.pts[i][1])>.5))warn.push(`edge "${edge.id}" is drawn diagonally; put its two nodes in the same row or column, or give it a route`);
  });
  // Names keep a minimum font size, so a narrow group only fits its name when drawn large. Check at the small scale a chat panel uses.
  ArchLayout.layout(a,ArchLayout.sizing(48)).groups.forEach(g=>{if(g.fit!=='full')warn.push(`group "${a.groups[g.index].label}" is too narrow for its name; make it at least ${Math.ceil(g.need*10)/10} wide or shorten the name`)});
  const m=I.modules.some(y=>y.id===x.lesson_id)?x.lesson_id:(c.m||null),D=AI().dg;let d=x.diagram_id&&D.find(y=>y.id===x.diagram_id);
  if(d)Object.assign(d,{a,title:a.title,at:Date.now(),m:m||d.m,v:(d.v||1)+1});else{d={id:'dg-'+uid(),title:a.title,m,a,at:Date.now(),chat:c.id,v:1};D.unshift(d)}
  (c.dg||(c.dg={}))[u.id]=d.id;save();
  return [`Drawn and saved to the diagram library as ${d.id} (version ${d.v}).`+(warn.length?`\nLayout problems to fix (call draft_diagram again with diagram_id "${d.id}"):\n- ${warn.join('\n- ')}`:' No layout problems found.')]}
function confirmBox(html,labels){return new Promise(res=>{const box=$('#tact');box.innerHTML=`<div class="tconf">${html}<div class="row">${labels.map((b,i)=>`<button class="small${i?'':' pri'}" data-i="${i}">${esc(b)}</button>`).join('')}</div></div>`;box.hidden=false;
  const done=i=>{const sel=$$('input[type=checkbox]',box).map(x=>x.checked);box.hidden=true;box.innerHTML='';T.cancel=null;res({i,sel})};
  box.onclick=e=>{const b=e.target.closest('button[data-i]');if(b)done(+b.dataset.i)};T.cancel=()=>done(-1);$('button.pri',box).focus()})}
const lessonOf=(I,id)=>I.modules.find(m=>m.id===id);
async function noteTool(I,x){const m=lessonOf(I,x.lesson_id);if(!m)return [`Unknown lesson_id ${x.lesson_id}`,1];if(typeof x.text!=='string'||!x.text.trim())return ['text is required',1];
  const r=await confirmBox(`<b>Save this note to Lesson ${esc(m.num)} · ${esc(m.title)}?</b><div class="tprev">${mdHTML(x.text)}</div>`,['Save note','Discard']);
  if(r.i!==0)return ['The user chose not to save this note.'];const old=(S.notes[m.id]||'').trimEnd();S.notes[m.id]=(old?old+'\n\n':'')+x.text.trim();save();lessonSheet?.sync(m.id);return [`Saved to the notes of Lesson ${m.num}.`]}
async function cardsTool(I,x){const m=lessonOf(I,x.lesson_id);if(!m)return [`Unknown lesson_id ${x.lesson_id}`,1];
  const cs=(Array.isArray(x.cards)?x.cards:[]).filter(c=>c&&typeof c.q==='string'&&typeof c.a==='string'&&c.q.trim()&&c.a.trim()).slice(0,10);if(!cs.length)return ['cards must be a non-empty array of {q, a}',1];
  const r=await confirmBox(`<b>Add ${cs.length} flashcard${cs.length>1?'s':''} to Lesson ${esc(m.num)}?</b><p class="mute small">Untick any you do not want.</p><div class="tcards">${cs.map(c=>`<label class="tcard"><input type="checkbox" checked><span><b>${md(c.q)}</b><small>${md(c.a)}</small></span></label>`).join('')}</div>`,['Add selected','Discard']);
  if(r.i!==0)return ['The user chose not to add these cards.'];const keep=cs.filter((_,i)=>r.sel[i]);
  keep.forEach(c=>S.my.push({id:'u-'+uid(),m:m.id,d:m.domain,q:c.q.trim(),a:c.a.trim(),at:Date.now()}));save();updDue(I);
  return [`Added ${keep.length} of ${cs.length} cards to the deck${keep.length<cs.length?' (the user unticked the rest)':''}.`]}
async function runTool(I,c,u){
  const r=([content,err])=>({type:'tool_result',tool_use_id:u.id,content,...(err?{is_error:true}:{})}),x=u.input&&typeof u.input==='object'?u.input:{};
  try{switch(u.name){
    case 'search_lessons':{if(typeof x.query!=='string'||!x.query.trim())return r(['query is required',1]);const h=searchLessons(I,x.query,Math.min(8,Math.max(1,x.limit|0||5)));return r([h.length?h:'No matching sections. Try other keywords.'])}
    case 'get_progress':return r([JSON.stringify(progress(I))]);
    case 'find_icons':{await getIcons();const qs=(Array.isArray(x.queries)?x.queries:[]).filter(q=>typeof q==='string').slice(0,30);if(!qs.length)return r(['queries is required',1]);return r([JSON.stringify(Object.fromEntries(qs.map(q=>[q,findIcons(q)])))])}
    case 'draft_diagram':await getIcons();return r(draftDiagram(I,c,u));
    case 'save_note':return r(await noteTool(I,x));
    case 'create_flashcards':return r(await cardsTool(I,x));
    default:return r([`Unknown tool ${u.name}`,1])}
  }catch(e){console.error(e);return r([`The tool failed: ${e.message}`,1])}}

/* ---- network ---- */
async function callApi(msgs,on,mode){
  const ctl=new AbortController();
  T.ctl=ctl;
  const post=async payload=>{
    const body=JSON.stringify(payload),buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
    const sha=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
    try{return await fetch(API,{method:'POST',headers:{'content-type':'application/json','x-chat-key':localStorage.getItem(AKEY)||'','x-amz-content-sha256':sha},body,signal:ctl.signal})}
    catch(e){if(e.name==='AbortError')throw e;throw new Error('Could not reach the tutor service. Check your connection and try again.')}
  };
  const requireOK=async r=>{
    if(r.ok)return;
    let m=`The tutor service answered ${r.status}.`;
    try{m=(await r.json()).error||m}catch(e){}
    if(r.status===401)localStorage.removeItem(AKEY);
    throw new Error(m);
  };
  let r;
  try{
    if(mode==='exam_review'){
      // An old deployment rejects this request before contacting Claude.
      const check=await post({capability:'exam_review'});
      if(check.status===400)throw new Error('Exam review is unavailable on the tutor service.');
      await requireOK(check);
      if((await check.json()).exam_review!==1)throw new Error('Exam review is unavailable on the tutor service.');
    }
    r=await post({messages:msgs,...(mode?{mode}:{})});
    await requireOK(r);
  }catch(e){if(e.name==='AbortError')return null;throw e}
  const rd=r.body.getReader(),dec=new TextDecoder();let b='',fin=null;
  try{for(;;){const {value,done}=await rd.read();if(done)break;b+=dec.decode(value,{stream:true});let k;
    while((k=b.indexOf('\n\n'))>=0){const line=b.slice(0,k);b=b.slice(k+2);if(!line.startsWith('data: '))continue;const ev=JSON.parse(line.slice(6));
      if(ev.t==='final')fin=ev;else if(ev.t==='error')throw new Error(ev.error);else on(ev)}}}
  catch(e){if(e.name==='AbortError')return null;throw e}
  if(!fin)throw new Error('The answer was cut off. Try again.');return fin}

/* ---- conversation ---- */
const newChat=m=>({id:'c-'+uid(),m:m||null,title:'',at:Date.now(),msgs:[],usd:0});
const pageCtx=I=>{const m=CUR.m&&lessonOf(I,CUR.m);return `<page_context>Today is ${today()}. ${m?`The user is reading Lesson ${m.num} · ${m.title} (lesson_id ${m.id}).`:`The user is on the ${CUR.page||'overview'} page.`}</page_context>`};
const reviewText=(value,max)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,max);
function examReviewData(review){
  const misses=new Map();
  for(const row of review.missed){
    const group=misses.get(row.domain)||[];
    group.push(row);misses.set(row.domain,group);
  }
  const chosen=[];
  for(let i=0;chosen.length<10&&i<review.missed.length;i++){
    for(const group of misses.values()){
      if(group[i])chosen.push(group[i]);
      if(chosen.length===10)break;
    }
  }
  return {
    title:reviewText(review.title,100),mode:review.mode==='exam'?'exam':'practice',correct:review.c,total:review.t,seconds:review.sec,
    domains:Object.entries(review.by).map(([d,v])=>({domain:+d,name:DOM[d]?.n,correct:v.c,total:v.t})),
    missedCount:review.t-review.c,
    missedExamples:chosen.map(row=>{
      const choices=indices=>(Array.isArray(indices)?indices:[indices]).slice(0,5)
        .filter(i=>Number.isInteger(i)&&typeof row.options?.[i]==='string')
        .map(i=>`${String.fromCharCode(65+i)}. ${reviewText(row.options[i],320)}`);
      return {number:row.n,domain:row.domain,question:reviewText(row.question,800),selected:choices(row.selected),correct:choices(row.answer),
        explanation:reviewText(row.explain,800),lesson:row.lesson&&/^\d{4}$/.test(row.lesson.id)?{
          title:reviewText(row.lesson.title,100),number:row.lesson.num,link:`#m${row.lesson.id}`}:null};
    }),
  };
}
function openExamReview(review){
  if(T.busy){tOpen(true);toast('Finish or stop the current tutor response first');return}
  const prior=AI().chats.find(c=>c.reviewId===review.id);
  T.review=prior?null:{id:review.id,data:examReviewData(review)};
  if(prior)T.chat=prior;
  T.err='';tOpen(true);
}
async function runExamReview(question=''){
  if(T.busy||!localStorage.getItem(AKEY))return;
  const pending=T.review,c=T.chat;
  const prompt=pending?{...pending.data,question}: {question,history:c.msgs.slice(-6).map(m=>({
    role:m.role,text:reviewText(m.content.map(b=>b.text).join('\n'),3500),
  }))};
  if(pending)pending.question=question;
  T.busy=true;T.err='';T.live={text:'',status:'Reviewing this attempt'};tRender();
  try{
    const f=await callApi([{role:'user',content:JSON.stringify(prompt)}],liveEv,'exam_review');
    if(!f)return;
    const A=AI();A.spend={m:today().slice(0,7),usd:f.month,cap:f.cap};save();
    if(f.stop==='refusal')throw new Error('Claude declined to review this attempt.');
    const content=f.message.content.filter(b=>b.type==='text'&&b.text.trim()).map(b=>({type:'text',text:b.text}));
    if(!content.length)throw new Error('Claude returned an empty review.');
    const chat=pending?newChat():c;
    if(question)chat.msgs.push({role:'user',content:[{type:'text',text:question}]});
    chat.msgs.push({role:'assistant',content});chat.at=Date.now();chat.usd+=f.usd||0;
    if(pending){
      Object.assign(chat,{title:`Review · ${pending.data.title}`,reviewId:pending.id});
      A.chats.unshift(chat);A.chats.splice(30);T.chat=chat;T.review=null;
    }else $('#tin').value='';
    save();
    if(f.stop==='max_tokens')T.err='The review stopped at its length limit.';
  }catch(e){T.err=e.message||'Could not review this attempt.'}
  finally{T.busy=false;T.live=null;T.ctl=null;tRender()}
}
async function ask(text){
  if(T.busy||T.review||!localStorage.getItem(AKEY)||!text.trim())return;
  if(T.chat?.reviewId)return runExamReview(reviewText(text,1000));
  const I=await getIdx(),c=T.chat,A=AI();
  if(T.busy||T.review||c.reviewId)return;
  if(!A.chats.includes(c)){A.chats.unshift(c);A.chats.splice(30)}
  if(!c.title)c.title=text.trim().replace(/\s+/g,' ').slice(0,70);
  c.msgs.push({role:'user',content:[{type:'text',text:pageCtx(I)},{type:'text',text:text.trim()}]});c.at=Date.now();save();
  await agent(I,c)}
async function agent(I,c){
  T.busy=true;T.stop=false;T.err='';T.live={text:'',status:'Thinking'};tRender();
  try{for(let i=0;i<10;i++){
      const f=await callApi(c.msgs,liveEv);
      if(!f)break;
      const A=AI();A.spend={m:today().slice(0,7),usd:f.month,cap:f.cap};c.usd=(c.usd||0)+(f.usd||0);
      if(f.stop==='refusal'){T.err='Claude declined to answer this request. Try rephrasing it.';break}
      c.msgs.push(f.message);c.at=Date.now();save();T.live={text:'',status:'Thinking'};
      if(f.stop==='tool_use'){const uses=f.message.content.filter(b=>b.type==='tool_use');tRender();
        const res=[];for(const u of uses){T.live.status=TN[u.name]||'Working';liveDraw();res.push(await runTool(I,c,u))}
        c.msgs.push({role:'user',content:res});save();if(T.stop)break;continue}
      if(f.stop==='pause_turn'&&!T.stop)continue;
      if(f.stop==='max_tokens')T.err='The answer hit the length limit and stopped early.';
      break}
  }catch(e){console.error(e);T.err=e.message||'Something went wrong.'}
  finally{T.busy=false;T.live=null;T.ctl=null;T.cancel?.();tRender()}}
function liveEv(ev){const L=T.live;if(!L)return;
  if(ev.t==='text'){L.text+=ev.d;L.status=''}else if(ev.t==='tool'){L.status=TN[ev.name]||'Working';L.text=''}else if(ev.t==='results')L.status=`Read ${ev.n} result${ev.n===1?'':'s'}`;
  if(!L.raf)L.raf=requestAnimationFrame(()=>{L.raf=0;liveDraw()})}
function liveDraw(){const el=$('#tlive');if(!el||!T.live)return;el.innerHTML=`${T.live.status?`<div class="tdo busy">${esc(T.live.status)}…</div>`:''}${mdHTML(T.live.text)}`;const g=$('#tlog');if(g.scrollHeight-g.scrollTop-g.clientHeight<160)g.scrollTop=g.scrollHeight}

/* ---- rendering ---- */
function tGroups(c){const out=[];let cur=null;
  c.msgs.forEach(m=>{if(m.role==='user'){const bl=typeof m.content==='string'?[{type:'text',text:m.content}]:m.content;
      const t=bl.filter(b=>b.type==='text'&&!b.text.startsWith('<page_context>')).map(b=>b.text).join('\n');if(t){cur=null;out.push({k:'u',t})}}
    else{if(!cur){cur={k:'a',b:[]};out.push(cur)}cur.b.push(...m.content)}});return out}
const dgFig=(d,small)=>`<div class="arch tdgm" data-dg="${esc(d.id)}"><div class="ahead"><span class="atag">Diagram</span><b>${esc(d.a.title)}</b><span class="spacer"></span><a class="small" href="#library/${esc(d.id)}">Open in library</a><button class="small atog" hidden>Hide</button></div><div class="abody">${d.a.caption?`<p class="mute small acap">${md(d.a.caption)}</p>`:''}<div class="stage astatic"><svg role="img" aria-label="${esc(d.a.title)}"></svg></div></div></div>`;
function aiHTML(c,g,last){
  const src=[],key=new Map();let s='',h='';
  const cite=x=>{const web=x.type==='web_search_result_location',u=web?x.url:x.source;if(!u)return 0;if(!key.has(u)){key.set(u,src.length+1);src.push({u,web,title:x.title||u,q:[]})}
    const e=src[key.get(u)-1],q=(x.cited_text||'').trim();if(q&&e.q.length<2&&!e.q.includes(q))e.q.push(q);return key.get(u)};
  const flush=()=>{if(s.trim())h+=mdHTML(s);s=''},act=(ic,t,d)=>{flush();h+=`<div class="tdo">${ic}<span>${esc(t)}${d?` <i>${esc(d)}</i>`:''}</span></div>`};
  g.b.forEach(b=>{
    if(b.type==='text'){s+=b.text;const ns=[...new Set((b.citations||[]).map(cite).filter(Boolean))];if(ns.length)s+=ns.map(n=>`\u0001${n}\u0002`).join('')}
    else if(b.type==='server_tool_use'&&b.name==='web_search')act(tIco.web,'Searched AWS docs:',b.input?.query);
    else if(b.type==='tool_use'){const x=b.input||{};
      if(b.name==='search_lessons')act(tIco.book,'Searched lessons:',x.query);
      else if(b.name==='find_icons')act(tIco.tool,'Looked up icons');
      else if(b.name==='get_progress')act(tIco.tool,'Read your progress');
      else if(b.name==='save_note')act(tIco.tool,`Drafted a note for lesson ${x.lesson_id||''}`);
      else if(b.name==='create_flashcards')act(tIco.tool,`Drafted ${(x.cards||[]).length} flashcards`);
      else if(b.name==='draft_diagram'){const d=AI().dg.find(y=>y.id===c.dg?.[b.id]);flush();h+=d?dgFig(d):`<div class="tdo">${tIco.tool}<span>Diagram “${esc(x.title||'')}” was not drawn or has been deleted</span></div>`}}});
  flush();
  h=h.replace(/\u0001(\d+)\u0002/g,(m,n)=>`<sup class="cn"><button type="button" data-cn="${n}" aria-label="Source ${n}">${n}</button></sup>`);
  const hasText=g.b.some(b=>b.type==='text'&&b.text.trim());
  if(src.length)h+=`<ol class="tsrc"><li class="tsh">Sources</li>${src.map((x,i)=>`<li data-n="${i+1}" value="${i+1}"><a href="${esc(x.u)}"${x.web?' target="_blank" rel="noopener"':''}>${esc(x.title)}</a><div class="tu">${x.web?esc(x.u):`SAP-C03 Studio · ${esc(x.u)}`}</div>${x.q.map(q=>`<q>${esc(q.length>220?q.slice(0,217)+'…':q)}</q>`).join('')}</li>`).join('')}</ol>`;
  else if(hasText&&!c.reviewId&&!(last&&T.busy))h+=`<p class="tnos">No sources were cited in this answer.</p>`;
  return `<div class="tmsg ai">${h}</div>`}
const tChips=I=>{const m=CUR.m&&lessonOf(I,CUR.m);return m?[`What are the exam traps in Lesson ${m.num}?`,`Quiz me with 3 scenario questions on Lesson ${m.num}`,`Draw the main architecture of Lesson ${m.num}`,`Summarize Lesson ${m.num} into my notes`,`Make 5 flashcards for Lesson ${m.num}`]
  :['Where am I weakest, and what should I study next?','Compare Transit Gateway, VPC peering and PrivateLink','Draw a multi-Region active-passive DR architecture','What changed in SAP-C03 versus C02?']};
async function tRender(){
  const box=$('#tlog');if(!box||$('#tutor').hidden)return;const I=await getIdx(),A=AI(),c=T.chat;
  if($('#tutor').hidden||!c)return;
  // chat picker
  const list=A.chats.includes(c)?A.chats:[c,...A.chats],lab=x=>{const m=x.m&&lessonOf(I,x.m);return `${m?`${m.num} · `:''}${x.title||'New chat'}`};
  $('#tsel').innerHTML=list.map(x=>`<option value="${x.id}"${x===c?' selected':''}>${esc(lab(x).slice(0,60))}</option>`).join('');
  const sp=A.spend;$('#tspend').textContent=sp&&sp.m===today().slice(0,7)?`$${sp.usd.toFixed(2)} of $${sp.cap} used this month`:'';
  const locked=!localStorage.getItem(AKEY),restricted=locked||!!T.review;
  $('#tdel').hidden=!!T.review||!A.chats.includes(c);
  $('#tnew').disabled=$('#tsel').disabled=$('#tlock').disabled=T.busy;
  $('#tform').style.display=restricted?'none':'';
  $('#tsend').innerHTML=T.busy?tIco.stop:tIco.send;$('#tsend').setAttribute('aria-label',T.busy?'Stop':'Send');$('#tin').disabled=restricted;
  if(locked){box.innerHTML=`<form class="tpass" id="tpass"><h4>${T.review?'Unlock to review this attempt':'Unlock the tutor'}</h4>${T.err?`<p class="terr">${esc(T.err)}</p>`:''}<input type="password" id="tpw" autocomplete="current-password" aria-label="Passcode" required><button class="pri">Unlock</button></form>`;
    $('#tpass').onsubmit=async e=>{e.preventDefault();const key=$('#tpw').value.trim();if(!key)return;
      localStorage.setItem(AKEY,key);T.err='';await tRender();($('#treview')||$('#tin')).focus()};return}
  if(T.review){
    const {data}=T.review,examples=data.missedExamples.length;
    box.innerHTML=`<div class="tempty"><h4>${esc(data.title)}</h4><p>${data.correct}/${data.total} correct</p>
      <p class="mute small">Send the attempt summary${examples?` and ${examples} of ${data.missedCount} missed ${data.missedCount===1?'question':'questions'}`:''} to Claude Sonnet 5.5.</p>
      ${T.err?`<p class="terr">${esc(T.err)}</p>`:''}
      ${T.busy?'<button type="button" id="tstop">Stop review</button>':`<form id="treviewform" class="tpass"><label for="treviewq" class="mute small">Question (optional)</label>
      <input type="text" id="treviewq" maxlength="1000" value="${esc(T.review.question||'')}"><div class="row"><button class="pri" id="treview">Run Claude review</button><button type="button" class="small" id="tcancelreview">Cancel</button></div></form>`}</div>
      ${T.busy?'<div class="tmsg ai live" id="tlive" role="status"></div>':''}`;
    if(T.busy){$('#tstop').onclick=()=>T.ctl?.abort();liveDraw()}
    else{$('#treviewform').onsubmit=e=>{e.preventDefault();runExamReview(reviewText($('#treviewq').value,1000))};$('#tcancelreview').onclick=()=>{T.review=null;T.err='';tRender()}}
    return;
  }
  const gs=tGroups(c);
  if(!gs.length&&!T.busy){const m=CUR.m&&lessonOf(I,CUR.m);box.innerHTML=`<div class="tempty"><h4>${m?`Ask about Lesson ${esc(m.num)}`:'Ask your SAP-C03 tutor'}</h4><p class="mute small">Answers cite the lessons and official AWS pages. The tutor can draft notes, flashcards and architecture diagrams for you to keep.</p>${T.err?`<p class="terr">${esc(T.err)}</p>`:''}<div class="tchips">${tChips(I).map(t=>`<button type="button" class="small" data-q="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
    $$('[data-q]',box).forEach(b=>b.onclick=()=>ask(b.dataset.q));return}
  box.innerHTML=gs.map((g,i)=>g.k==='u'?`<div class="tmsg u">${esc(g.t)}</div>`:aiHTML(c,g,i===gs.length-1)).join('')
    +(T.busy?`<div class="tmsg ai live" id="tlive"></div>`:'')+(T.err?`<div class="terr">${esc(T.err)} ${c.reviewId?'':'<button type="button" class="small" id="tretry">Retry</button>'}</div>`:'');
  liveDraw();
  $$('.tdgm',box).forEach((el,k)=>{const d=A.dg.find(y=>y.id===el.dataset.dg);if(d)drawArch(el,d.a,dgColor(I,d),`t${k}`)});
  $('#tretry')?.addEventListener('click',()=>{T.err='';const last=c.msgs[c.msgs.length-1];if(last?.role==='user')agent(I,c);else tRender()});
  box.scrollTop=box.scrollHeight}
const dgColor=(I,d)=>{const m=d.m&&lessonOf(I,d.m);return m?DOM[m.domain].c:'#8C4FFF'};
function pickChat(){const A=AI();if(T.chat&&(T.chat.msgs.length||T.chat.m===(CUR.m||null)))return;T.chat=A.chats.find(x=>x.m===(CUR.m||null))||newChat(CUR.m)}
function tOpen(v,prefill){const el=$('#tutor');if(v===undefined)v=el.hidden;if(v)sidePanels('tutor');const inside=el.contains(document.activeElement);el.hidden=!v;document.body.classList.toggle('topen',v);$('#tfab').setAttribute('aria-expanded',v);
  lessonSheet?.layout();
  if(v){
    if(prefill&&!T.busy){T.review=null;if(T.chat?.reviewId)T.chat=newChat(CUR.m);T.err='';$('#tin').value=prefill}
    pickChat();tRender().then(()=>{
      const target=$('#tpw')||$('#treview')||($('#tin').disabled?$('#tx'):$('#tin'));
      if(!el.hidden)target.focus();
    });
  }else if(inside)$('#tfab').focus()}
function explainLessonSection(lesson,index,heading){
  if(T.busy){tOpen(true);toast('Finish or stop the current tutor response first');return}
  T.chat=newChat(lesson.id);
  tOpen(true,`Explain “${heading}” from [Lesson ${lesson.num}](#m${lesson.id}/s${index}). What is the main AWS design decision and the exam trap to remember? Cite this section.`);
}
/* floating tutor launcher */
const FAB_ICO='<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 8a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-8.5L9 26.5V22a4 4 0 0 1-4-4z" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 16.5 16 9.5l5 7M11 16.5h10" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><circle cx="16" cy="9.5" r="2" fill="#fff"/><circle cx="11" cy="16.5" r="2" fill="#fff"/><circle cx="21" cy="16.5" r="2" fill="#fff"/><path d="M27.5 1.2l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#fff"/></svg>';
function fabInit(){
  document.body.insertAdjacentHTML('beforeend',`<div class="tfabw">
  <button type="button" class="tfab" id="tfab" title="Ask the AI tutor" aria-label="Open the AI tutor" aria-expanded="false">${FAB_ICO}<span class="tfl">Ask AI tutor</span></button></div>`);
  $('#tfab').onclick=()=>tOpen()}
function tInit(){
  document.body.insertAdjacentHTML('beforeend',`<aside class="tutor" id="tutor" aria-label="Study tutor" hidden>
  <div class="thead"><b>Tutor</b><select id="tsel" aria-label="Conversation"></select><button type="button" class="iconbtn sm" id="tnew" title="New chat" aria-label="New chat">${tIco.plus}</button><button type="button" class="iconbtn sm" id="tx" aria-label="Close tutor">${tIco.x}</button></div>
  <div class="tlog" id="tlog"></div><div class="tact" id="tact" hidden></div>
  <form class="tform" id="tform"><textarea id="tin" rows="2" placeholder="Ask about AWS or this lesson, or ask for a diagram…" aria-label="Message"></textarea><button class="pri" id="tsend" aria-label="Send">${tIco.send}</button></form>
  <div class="tfoot"><span id="tspend"></span><span class="spacer"></span><button type="button" class="linkbtn" id="tdel">Delete chat</button><button type="button" class="linkbtn" id="tlock">Change passcode</button></div></aside>`);
  fabInit();$('#tx').onclick=()=>tOpen(false);
  $('#tnew').onclick=async()=>{if(T.busy)return;T.review=null;T.chat=newChat(CUR.m);T.err='';await tRender();($('#tpw')||$('#tin')).focus()};
  $('#tsel').onchange=e=>{if(T.busy)return;T.review=null;T.chat=AI().chats.find(x=>x.id===e.target.value)||T.chat;T.err='';tRender()};
  $('#tdel').onclick=()=>{if(T.busy||!confirm('Delete this conversation? Diagrams it drew stay in the library.'))return;const A=AI();A.chats=A.chats.filter(x=>x!==T.chat);save();T.chat=null;pickChat();tRender()};
  $('#tlock').onclick=()=>{localStorage.removeItem(AKEY);T.err='';tRender()};
  $('#tform').onsubmit=e=>{e.preventDefault();if(T.busy){T.stop=true;T.ctl?.abort();T.cancel?.();return}const t=$('#tin').value;if(!t.trim())return;if(!T.chat?.reviewId)$('#tin').value='';ask(t)};
  $('#tin').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#tform').requestSubmit()}};
  $('#tlog').addEventListener('click',e=>{const b=e.target.closest('[data-cn]');if(b){const li=$(`.tsrc li[data-n="${b.dataset.cn}"]`,b.closest('.tmsg'));if(li){li.scrollIntoView({block:'nearest',behavior:'smooth'});li.classList.add('hit');setTimeout(()=>li.classList.remove('hit'),1400)}return}
    const a=e.target.closest('a[href^="#"]');if(a&&innerWidth<700)tOpen(false)});
  $('#tutor').addEventListener('keydown',e=>{if(e.key==='Escape'&&!T.cancel)tOpen(false)})}

/* ---- diagram library ---- */
function library(I,focus){
  const D=AI().dg;
  const card=d=>{const m=d.m&&lessonOf(I,d.m),st=d.a.steps||[];return `<div class="arch lib" id="${esc(d.id)}" data-dg="${esc(d.id)}"><div class="ahead"><span class="atag">Diagram</span><b>${esc(d.a.title)}</b><span class="spacer"></span>
    <button class="small" data-act="ask">Revise with tutor</button><button class="small" data-act="ren">Rename</button><button class="small" data-act="svg">Download SVG</button><button class="small danger" data-act="del">Delete</button><button class="small atog">Hide</button></div>
    <div class="abody"><p class="mute small acap">${d.a.caption?md(d.a.caption)+' · ':''}${m?`<a href="#m${m.id}">Lesson ${esc(m.num)} · ${esc(m.title)}</a> · `:''}${new Date(d.at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}${d.v>1?` · version ${d.v}`:''}</p>
    ${st.length?`<div class="story astory"><div class="steps">${st.map((x,j)=>`<div class="step" data-s="${j}"><small>Step ${j+1}</small><h3>${esc(x.title)}</h3><p>${md(x.text)}</p></div>`).join('')}</div><div class="stage"><svg role="img" aria-label="${esc(d.a.title)}"></svg></div></div>`:`<div class="stage astatic"><svg role="img" aria-label="${esc(d.a.title)}"></svg></div>`}</div></div>`};
  app.innerHTML=`<div class="wrap sec"><div class="crumb"><a href="#home">Overview</a> / Diagram library</div><h2>Diagram library</h2>
    <p class="lead">Explore the architecture diagrams you saved with the tutor, or open a lesson to explore its built-in diagrams.</p>
    <div class="row" style="margin:18px 0"><button class="pri" id="lnew">${tIco.chat} Draft a diagram with the tutor</button><span class="mute small">${D.length} saved</span></div>
    ${D.length?D.map(card).join(''):`<div class="empty">No saved diagrams yet. <a href="#learn">Browse lesson diagrams</a>.</div>`}</div>`;
  $$('.arch.lib',app).forEach((el,k)=>{const d=D.find(y=>y.id===el.dataset.dg);drawArch(el,d.a,dgColor(I,d),`l${k}`)});
  $('#lnew').onclick=()=>tOpen(true,'Draw an architecture diagram of ');
  app.onclick=async e=>{const b=e.target.closest('[data-act]');if(!b)return;const el=b.closest('[data-dg]'),d=D.find(y=>y.id===el.dataset.dg);if(!d)return;
    if(b.dataset.act==='del'){if(!confirm(`Delete “${d.a.title}”? This cannot be undone.`))return;AI().dg=D.filter(y=>y!==d);save();library(I)}
    else if(b.dataset.act==='ren'){const t=prompt('Diagram title',d.a.title);if(t?.trim()){d.a.title=d.title=t.trim();save();library(I)}}
    else if(b.dataset.act==='ask'){const ch=AI().chats.find(x=>x.id===d.chat);if(ch&&!T.busy)T.chat=ch;tOpen(true,`Revise diagram ${d.id} (“${d.a.title}”): `)}
    else if(b.dataset.act==='svg')downloadSvg(el,d)};
  onLeave(()=>{app.onclick=null});
  if(focus)setTimeout(()=>document.getElementById(focus)?.scrollIntoView({block:'start'}),80)}
async function downloadSvg(el,d){
  const live=$('svg',el),svg=live.cloneNode(true),src=[...live.querySelectorAll('*')],dst=[...svg.querySelectorAll('*')];
  const P=['fill','stroke','stroke-width','stroke-dasharray','opacity','font-size','font-weight','font-family','font-style'];
  src.forEach((n,i)=>{const cs=getComputedStyle(n);dst[i].setAttribute('style',P.map(p=>`${p}:${cs.getPropertyValue(p)}`).join(';'))});
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.style.background='#fff';svg.querySelector('.tok')?.remove();
  await Promise.all([...svg.querySelectorAll('image')].map(async im=>{try{const t=await (await fetch(im.getAttribute('href'))).text();im.setAttribute('href','data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(t))))}catch(e){}}));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));a.download=`${d.a.title.replace(/[^\w-]+/g,'-').replace(/^-|-$/g,'')||'diagram'}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

/* ============ HOME ============ */
const dashIcons={
  lesson:'<path d="M12 5.5c-2.8-2-5.8-2-9-1v14c3.2-1 6.2-1 9 1 2.8-2 5.8-2 9-1v-14c-3.2-1-6.2-1-9 1Zm0 0v14"/>',
  flash:'<rect x="6" y="4" width="14" height="16" rx="2"/><path d="M3 7v10m9-9-2 5h5l-2 3"/>',
  exam:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6m-6 4h6m-6 4h3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-12 5 2 2 4-4"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'
};
const dashIcon=name=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${dashIcons[name]}</svg>`;
const actionTile=(href,icon,title,detail)=>`<a class="overview-action" href="${href}"><span class="overview-icon">${dashIcon(icon)}</span><span><b>${esc(title)}</b><small>${esc(detail)}</small></span>${IC.chev}</a>`;
// Topic strip under the overview title: each topic carries the icon of a service that stands for it.
const overviewTopics=[
  ['Well-Architected Framework','AWS-Well-Architected-Tool'],['Cost Optimization','AWS-Cost-Explorer'],
  ['High Availability','Elastic-Load-Balancing'],['Multi-Account Governance','AWS-Organizations'],
  ['Disaster Recovery','AWS-Elastic-Disaster-Recovery'],['Infrastructure as Code','AWS-CloudFormation'],
  ['Hybrid Networking','AWS-Direct-Connect'],['Event-Driven Architecture','Amazon-EventBridge'],
  ['Serverless','AWS-Lambda'],['Least Privilege','AWS-Identity-and-Access-Management'],
  ['Encryption Everywhere','AWS-Key-Management-Service'],['Observability','Amazon-CloudWatch'],
  ['Migration at Scale','AWS-Application-Migration-Service'],['Generative AI','Amazon-Bedrock']
];

function home(I){
  const total=I.modules.length,remaining=remainingLessons(I),done=total-remaining.length;
  const run=activeExamRun(),recent=recentLesson(I);
  const plan=buildPlan(I),planToday=plan?.days?.[0],due=dueCount(I),wrong=Object.keys(S.wrong).length;
  const scheduledLesson=planToday?.les.find(id=>!S.done[id]&&!S.plan[planToday.d]?.['L'+id]);
  const next=recent||lessonFor(I,scheduledLesson)||remaining[0];
  const started=done||recent||run||Object.keys(S.exams).length||Object.keys(S.srs).length||wrong;
  const hasPlan=!!(plan&&!plan.past||taskItems(today()).length);
  const nextLesson=next?`Lesson ${next.num} · ${next.title}`:'Revisit any topic';
  const main=run?{
    kind:'exam',label:run.mode==='learn'?'Practice in progress':'Timed exam in progress',title:EXAMS[run.id].t,sub:`${examAnswerCount(run)} of ${run.n||run.ans.length} questions answered`,
    href:`#x-${run.id}`,button:run.mode==='learn'?'Resume practice':'Resume exam'
  }:next?{
    kind:'lesson',label:S.seen[next.id]?'Continue learning':'Next lesson',title:next.title,
    sub:`Lesson ${next.num} · ${next.domain?`Domain ${next.domain}`:'Exam strategy'}`,href:`#m${next.id}`,button:S.seen[next.id]?'Resume lesson':'Open lesson'
  }:due?{
    kind:'flash',label:'Flashcard review',title:`${due} flashcard${due===1?'':'s'} due`,sub:'Keep what you’ve learned fresh.',href:'#cards',button:'Review cards'
  }:{
    kind:'exam',label:'Practice',title:'Apply what you’ve learned',sub:'Choose a domain practice set or a full mock exam.',href:'#exam',button:'Open practice exams'
  };
  const actions=[
    ...(run&&next?[['#m'+next.id,'lesson','Continue learning',nextLesson]]:[]),
    ...(main.kind==='flash'?[]:[['#cards','flash','Flashcards',due?`${due} due for review`:'Browse the review deck']]),
    ...(wrong?[['#x-wrong','exam','Review mistakes',`${wrong} saved question${wrong===1?'':'s'}`]]:[]),
    ['#plan','calendar','Study plan',plan&&!plan.past?planCountdown(plan.left):'Plan around your exam date']
  ];
  const topics=overviewTopics.map(([topic,icon])=>`<li>${ico(icon)}<span>${esc(topic)}</span></li>`).join('');
  const domains=[1,2,3,4,5];
  app.innerHTML=`<div class="wrap overview">
    <header class="overview-hero">
      <p class="overview-code">AWS SAP-C03</p>
      <h1>AWS Solutions Architect Professional prep</h1>
      <div class="overview-intro"><p>${total} lessons across ${I.chapters.length} chapters, with flashcards and practice exams.</p>
        ${started?`<p class="overview-progress">${done} of ${total} lessons complete</p>`:''}</div>
      <div class="overview-topics" aria-label="Topics covered">
        <div class="overview-topics-window"><div class="overview-topics-track"><ul>${topics}</ul><ul aria-hidden="true">${topics}</ul></div></div>
      </div>
    </header>
    ${started?`<section class="overview-resume" aria-labelledby="overview-next"><div class="overview-resume-icon">${dashIcon(main.kind)}</div><div class="overview-resume-copy"><p>${main.label}</p><h2 id="overview-next">${esc(main.title)}</h2><span>${esc(main.sub)}</span></div><a class="btn overview-primary" href="${main.href}">${main.button} ${dashIcon('arrow')}</a></section>`:
    `<div class="overview-hero-actions"><a class="btn overview-primary" href="#m${I.modules[0].id}">Start first lesson ${dashIcon('arrow')}</a><a class="overview-link" href="#plan">Build a study plan ${IC.chev}</a></div>`}
    <section class="overview-map" aria-labelledby="overview-domains"><div class="overview-heading"><h2 id="overview-domains">Exam domains</h2><a class="overview-link" href="#learn">All lessons ${IC.chev}</a></div>
      <ul class="overview-domains" style="--domain-columns:${domains.map(d=>`${DOM[d].w}fr`).join(' ')}">${domains.map(d=>{
        const D=DOM[d],ms=I.modules.filter(m=>m.domain===d),finished=ms.filter(m=>S.done[m.id]).length;
        const coverage=ms.length?finished/ms.length*100:0;
        return `<li data-weight="${D.w}" style="--domain-color:${D.c};--domain-height:${42+D.w*2.3}%;--domain-coverage:${coverage}%"><a href="#d${d}">
          <span class="overview-domain-weight">${D.w}%</span><span class="overview-domain-title"><small>Domain ${d}</small><b>${D.n}</b></span>
          <span class="overview-domain-count">${started?`${finished}/${ms.length} lessons complete`:`${ms.length} lessons`}</span>
          <span class="overview-domain-icons" aria-hidden="true">${D.ic.map(k=>ico(k)).join('')}</span>${IC.chev}</a></li>`;
      }).join('')}</ul>
    </section>
    <div class="overview-lower${hasPlan?' with-plan':''}">
      ${hasPlan?`<section class="overview-today" id="pcard" aria-label="Today's study plan"></section>`:''}
      <section aria-labelledby="overview-tools"><div class="overview-heading"><h2 id="overview-tools">${started?'Study tools':'Practice tools'}</h2></div>
      <div class="overview-actions">${(started?actions:[['#cards','flash','Flashcards','Review key concepts'],['#exam','exam','Practice exams','Five domain sets and two full mocks']]).map(args=>actionTile(...args)).join('')}</div></section>
    </div>
    ${hasData()&&(!S.bk||Date.now()-S.bk>7*DAY)?`<div class="overview-backup"><button class="overview-link" id="bkn">Download a backup</button></div>`:''}
  </div>`;
  $('#bkn')?.addEventListener('click',()=>{backupNow();$('.overview-backup').remove()});
  if(hasPlan){
    const redraw=()=>todayCard(I,buildPlan(I));
    todayCard(I,plan);
    bindTasks($('#pcard'),redraw);
  }
}


/* ============ LEARN ============ */
const modCard=m=>`<a class="mod reveal" href="#m${m.id}" style="--c:${DOM[m.domain].c}"><div class="top"><span><span class="domain-dot" role="img" aria-label="${m.domain?`Domain ${m.domain}`:DOM[0].n}" title="${m.domain?`Domain ${m.domain}`:DOM[0].n}"></span>Lesson ${m.num}${m.c03?' <b class="dd">C03</b>':''}${m.task?` · Task ${m.task}`:''}</span><span class="done-dot ${S.done[m.id]?'on':''}">${S.done[m.id]?check:''}</span></div><div class="t">${esc(m.title)}</div>${false?`<div class="small mute">${esc(m.title)}</div>`:(m.core?`<div class="small mute">${esc(m.core.replace(/[*=`]/g,'').slice(0,110))}${m.core.length>110?'…':''}</div>`:'')}<div class="ic">${m.services.slice(0,6).map(k=>ico(k)).join('')}</div></a>`;
const modGrid=ms=>`<div class="mods">${ms.map(modCard).join('')}</div>`;
function learn(I){
  const done=I.modules.filter(m=>S.done[m.id]).length;
  app.innerHTML=`<div class="wrap sec"><h1>Lessons</h1><p class="lead">${done} of ${I.modules.length} lessons completed</p>
  ${I.chapters.map(chapter=>{
    const ms=I.modules.filter(m=>m.chapter===chapter.id);
    const done=ms.filter(m=>S.done[m.id]).length;
    return `<section class="chapter" id="c${chapter.id}"><header class="chapter-head">${ico(chapter.icon)}<h2>${esc(chapterLabel(chapter))}</h2><span class="mute small">${done}/${ms.length} done</span></header>${modGrid(ms)}</section>`;
  }).join('')}</div>`;
}

/* ============ DOMAIN ============ */
function domain(I,d){
  const D=DOM[d];if(!D)return learn(I);
  const ms=I.modules.filter(m=>m.domain===d), done=ms.filter(m=>S.done[m.id]).length;
  const cs=I.cards.filter(c=>c.d===d);
  app.innerHTML=`<div class="wrap sec" style="--c:${D.c}">
    <div class="crumb"><a href="#learn">Lessons</a><span>/</span><span>Domain ${d}</span></div>
    <div class="dhead" style="margin-top:14px">${d?`<div class="pct">${D.w}%</div>`:''}<div><h1 style="font-size:clamp(28px,4vw,44px)">${d?`Domain ${d}: `:''}${D.n}</h1><div class="mute">${D.en}</div></div><span class="spacer"></span><div class="chips">${serviceChips(D.ic)}</div></div>
    ${D.t.length?`<div class="tasks">${D.t.map(t=>`<div>${esc(t)}</div>`).join('')}</div>`:''}
    <div class="grid3" style="margin-top:24px">
      <div class="card"><div class="big">${done}/${ms.length}</div><div class="mute small">lessons completed</div><div class="bar" style="margin-top:10px"><i style="width:${ms.length?done/ms.length*100:0}%"></i></div></div>
      <div class="card"><div class="big">${cs.filter(c=>mastered(c.id)).length}/${cs.length}</div><div class="mute small">flashcards mastered</div><a class="btn" style="margin-top:10px" href="#cards" data-d="${d}" id="dcards">Review this domain's cards</a></div>
      <div class="card"><div class="big">${I.exams.find(e=>e.id===`d${d}`)?.n??'—'}</div><div class="mute small">practice questions in this domain</div>${d?`<a class="btn pri" style="margin-top:10px" href="#x-d${d}">Take the Domain ${d} exam</a>`:''}</div>
    </div>
    ${modGrid(ms)}</div>`;
  $('#dcards')?.addEventListener('click',()=>{sessionStorage.setItem('cf',String(d))});
}

/* ============ LESSON ============ */
let lessonSheet;
function sidePanels(opening){
  if(innerWidth>=1700)return;
  if(opening==='notes'&&!$('#tutor').hidden)tOpen(false);
  if(opening==='tutor')lessonSheet?.open(false);
}
function setupLessonSheet(m){
  const id=m.id,body=document.body,diagrams=$$('#art .arch,#flow'),done=$('#done');
  const icon=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const dock=document.createElement('nav'),panel=document.createElement('section');
  dock.className='ndock';dock.setAttribute('aria-label','Lesson tools');
  dock.innerHTML=`<button aria-label="Notes" aria-controls="nsheet" aria-expanded="false">${icon('M4 3h16v12l-6 6H4z M14 21v-6h6 M8 8h8 M8 12h4')}<span>Notes<small></small></span></button>
    <button>${check}<span></span></button>
    ${diagrams.length?`<button id="atall" aria-pressed="${!S.archOff}">${icon('M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4 M6 16v-4h12v4')}<span></span></button>`:''}`;
  panel.className='nsheet';panel.id='nsheet';panel.hidden=true;panel.setAttribute('aria-label','Lesson notes');
  panel.innerHTML=`<header><b>Notes · Lesson ${esc(m.num)}</b><small class="mute" role="status">Saved</small><span class="spacer"></span>
    <button aria-label="Note options" aria-expanded="false">•••</button>
    <button aria-label="Expand">${icon('M5 10V5h5 M14 5h5v5 M19 14v5h-5 M10 19H5v-5')}</button>
    <button aria-label="Close notes">${icon('M6 6l12 12 M18 6L6 18')}</button></header>
    <div class="noptions" hidden><button>Send to notes board</button><button>Copy as Markdown</button><button class="danger">Clear note</button></div>
    <div class="nscroll"><div class="nedit"></div><p class="small mute">Tip: select text in the lesson to highlight it, add a note or make a flashcard. Use the pencil next to a heading to note a whole section.</p></div>`;
  panel.insertAdjacentHTML('beforeend','<div class="nresize" role="separator" tabindex="0" aria-label="Notes width" aria-orientation="vertical" aria-controls="nsheet" title="Drag to resize · Double-click to reset"></div>');
  body.append(dock,panel);
  const grip=$('.nresize',panel),minimum=340;
  let preferred=Number(sessionStorage.getItem('notes-width'))||0,drag=null;
  function maximum(){
    const reserve=body.classList.contains('topen')&&innerWidth>=1700?880:320;
    return Math.max(minimum,Math.min(1100,document.documentElement.clientWidth-reserve));
  }
  function layout(){
    const max=maximum(),expanded=body.classList.contains('nwide');
    const normal=preferred||Math.min(760,Math.max(420,innerWidth/2));
    const width=expanded?Math.min(1100,innerWidth*.8,innerWidth<1180?Infinity:max):Math.max(minimum,Math.min(normal,max));
    body.style.setProperty('--sheet',width+'px');
    grip.setAttribute('aria-valuemin',minimum);
    grip.setAttribute('aria-valuemax',Math.round(Math.max(max,width)));
    grip.setAttribute('aria-valuenow',Math.round(width));
    grip.setAttribute('aria-valuetext',Math.round(width)+' pixels');
  }
  function setWidth(width){
    preferred=Math.max(minimum,Math.min(maximum(),Math.round(width)));
    if(body.classList.contains('nwide'))wide(false);else layout();
  }
  grip.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    e.preventDefault();grip.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,width:panel.getBoundingClientRect().width};
    body.classList.add('nresizing');
  };
  grip.onpointermove=e=>{
    if(drag?.id===e.pointerId&&e.clientX!==drag.x)setWidth(drag.width+e.clientX-drag.x);
  };
  grip.onlostpointercapture=()=>{
    drag=null;body.classList.remove('nresizing');
    sessionStorage.setItem('notes-width',preferred);
  };
  grip.ondblclick=()=>{preferred=0;sessionStorage.removeItem('notes-width');wide(false)};
  grip.onkeydown=e=>{
    const step=e.shiftKey?50:10;
    const widths={ArrowLeft:panel.offsetWidth-step,ArrowRight:panel.offsetWidth+step,Home:minimum,End:maximum()};
    if(!Object.hasOwn(widths,e.key))return;
    e.preventDefault();setWidth(widths[e.key]);sessionStorage.setItem('notes-width',preferred);
  };
  const [notes,complete,all]=$$('button',dock),[more,expand,close,board,copy,clear]=$$('button',panel);
  const options=$('.noptions',panel),status=$('small',panel),edit=$('.nedit',panel);
  let timer,editor;
  function preview(){
    const v=S.notes[id]||'';
    notes.classList.toggle('has-note',!!v.trim());
    const temp=document.createElement('div');
    const lines=NoteEditor.parse(v).filter(b=>b.text.trim()).slice(0,2);
    $('small',notes).textContent=lines.map(b=>{
      if(b.type==='code')return b.text;
      temp.innerHTML=mdInl(b.text);return temp.textContent.trim();
    }).join('\n').slice(0,120)||'No notes yet';
  }
  function changed(v){
    S.notes[id]=v;preview();clearTimeout(timer);status.textContent='Saving…';
    timer=setTimeout(flush,500);
  }
  function menu(v){options.hidden=!v;more.setAttribute('aria-expanded',v)}
  function open(v,focus=true){
    const restore=panel.contains(document.activeElement);
    if(v){
      sidePanels('notes');
      editor??=NoteEditor.mount(edit,{value:S.notes[id]||'',onChange:changed});
    }else{menu(false);editor?.dismiss()}
    panel.hidden=!v;body.classList.toggle('nopen',v);notes.setAttribute('aria-expanded',v);
    sessionStorage.setItem('notes-open',+v);
    if(v&&focus)editor.focus();
    if(!v&&restore)notes.focus();
  }
  function wide(v){
    body.classList.toggle('nwide',v);sessionStorage.setItem('notes-wide',+v);
    layout();
    expand.title=v?'Restore':'Expand';expand.setAttribute('aria-label',expand.title);expand.setAttribute('aria-pressed',v);
  }
  function label(btn,text){btn.setAttribute('aria-label',text);$('span',btn).textContent=text}
  function update(){
    const ok=!!S.done[id];
    done.className=ok?'':'pri';done.textContent=ok?'✓ Completed':'Mark as completed';
    complete.setAttribute('aria-pressed',ok);label(complete,ok?'Completed. Click to undo':'Mark as completed');
    if(all){label(all,S.archOff?'Show all diagrams':'Hide all diagrams');all.setAttribute('aria-pressed',String(!S.archOff))}
  }
  done.onclick=complete.onclick=()=>{
    if(S.done[id])delete S.done[id];else{S.done[id]=Date.now();toast(`Lesson ${m.num} marked as completed`)}
    save();update();
  };
  function showDiagrams(){
    diagrams.forEach(el=>{el.classList.toggle('off',!!S.archOff);const btn=$('.atog',el);if(btn){btn.textContent=S.archOff?'Show':'Hide';btn.setAttribute('aria-expanded',String(!S.archOff))}});
  }
  showDiagrams();
  if(all)all.onclick=()=>{S.archOff=!S.archOff;save();update();showDiagrams()};
  notes.onclick=()=>open(panel.hidden);close.onclick=()=>open(false);
  expand.onclick=()=>wide(!body.classList.contains('nwide'));
  more.onclick=()=>menu(options.hidden);
  board.onclick=()=>{menu(false);const v=editor.get().trim();if(!v)return toast('Note is empty');addSticky(v,`Lesson ${m.num}`);toast('Added to notes board')};
  copy.onclick=async()=>{menu(false);try{await navigator.clipboard.writeText(editor.get());toast('Markdown copied')}catch{toast('Could not copy Markdown')}};
  clear.onclick=()=>{menu(false);if(confirm('Clear this lesson note?')){editor.set('');changed('');editor.focus()}};
  function key(e){
    if(e.defaultPrevented||e.isComposing||$('.sdlg.on,.sdlg[open],dialog[open]'))return;
    if(e.key==='Escape'&&!panel.hidden){
      if(!options.hidden){menu(false);more.focus()}else open(false);
    }else if(e.key.toLowerCase()==='n'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.target.isContentEditable&&!e.target.closest('input,textarea,select,[role=dialog]')){
      e.preventDefault();open(panel.hidden);
    }
  }
  const outside=e=>{if(!more.contains(e.target)&&!options.contains(e.target))menu(false)};
  const resize=()=>{if(!panel.hidden)sidePanels('notes');layout()};
  function flush(){
    if(!timer)return;
    clearTimeout(timer);timer=null;
    status.textContent=saveNow()?'Saved':'Unsaved';
  }
  lessonSheet={open,layout,sync:key=>{if(key===id){editor?.set(S.notes[id]);preview()}}};
  update();preview();wide(sessionStorage.getItem('notes-wide')==='1');
  if(sessionStorage.getItem('notes-open')==='1')open(true,false);
  document.addEventListener('keydown',key);document.addEventListener('click',outside);addEventListener('resize',resize);addEventListener('pagehide',flush);
  onLeave(()=>{
    document.removeEventListener('keydown',key);document.removeEventListener('click',outside);removeEventListener('resize',resize);removeEventListener('pagehide',flush);
    flush();editor?.destroy();panel.remove();dock.remove();body.classList.remove('nopen','nwide','nresizing');body.style.removeProperty('--sheet');lessonSheet=null;
  });
}

async function lesson(I,id,target){
  const hash=location.hash;
  const m=await getMod(id), D=DOM[m.domain];
  if(location.hash!==hash)return;
  const ix=I.modules.findIndex(x=>x.id===id), prev=I.modules[ix-1], next=I.modules[ix+1];
  const chapter=I.chapters.find(chapter=>chapter.id===m.chapter);
  S.seen[id]=Date.now();save();
  const secs=m.sections||[];
  // Simple step flows are drawn like the architecture diagrams: one row of nodes on the white canvas,
  // labelled arrows between them, laid out by the same router.
  const flowArch=d=>{
    // spacing in grid units from text length:
    // each node gets half its widest line on either side, each arrow room for its label
    // phones draw at the smallest scale (u=40), where one character takes about .12 units and labels wrap at ~12
    const mob=innerWidth<860,cw=mob?.12:.068;
    const half=n=>Math.max(.75,Math.max(String(n.sub||'').length,Math.min(String(n.label||'').length,mob?12:22))*cw/2+.1);
    const gap=n=>Math.max(.9,String(n.edge||'').length*cw+.55);
    const m=mob?.3:.1,xs=[];d.nodes.forEach((n,k)=>xs.push(k?xs[k-1]+half(d.nodes[k-1])+gap(d.nodes[k-1])+half(n):m+half(n)));
    const w=xs[xs.length-1]+half(d.nodes[d.nodes.length-1])+m;
    const h=mob?1.9:1.5;return {title:'',w,h,bounds:[0,0,w,h],groups:[],
      nodes:d.nodes.map((n,k)=>({id:'n'+k,icon:n.icon,mark:n.icon?'':String(k+1),label:n.label,sub:n.sub,x:xs[k]-.5,y:0})),
      edges:d.nodes.slice(1).map((n,k)=>({id:'e'+k,from:'n'+k,to:'n'+(k+1),label:d.nodes[k].edge||''}))}};
  const flowList=s=>[s.diagram,...(s.diagrams||[])].filter(Boolean);
  const dgm=(d,i,k)=>`<div class="arch aflow${S.archOff?' off':''}" data-af="${i}-${k}"><div class="abody"><div class="stage astatic"><svg role="img" aria-label="${esc(d.nodes.map(n=>n.label).join(' to '))}"></svg></div>${d.caption?`<p class="mute small acap">${md(d.caption)}</p>`:''}</div></div>`;
  const archList=s=>!s.arch?[]:Array.isArray(s.arch)?s.arch:[s.arch];
  const archHTML=(a,i,k)=>{const st=a.steps||[];return `<div class="arch${S.archOff?' off':''}" data-ai="${i}-${k}"><div class="ahead"><span class="atag">Diagram</span><b>${esc(a.title||'Architecture')}</b><span class="spacer"></span>${a.slide?`<button class="small aslide" hidden>Reference image</button>`:''}<button class="small atog">${S.archOff?'Show':'Hide'}</button></div>
    <div class="abody">${a.caption?`<p class="mute small acap">${md(a.caption)}</p>`:''}${st.length?`<div class="story astory"><div class="steps">${st.map((x,j)=>`<div class="step" data-s="${j}"><small>Step ${j+1}</small><h3>${esc(x.title)}</h3><p>${md(x.text)}</p></div>`).join('')}</div><div class="stage"><svg role="img" aria-label="${esc(a.title||'Architecture diagram')}"></svg></div></div>`:`<div class="stage astatic"><svg role="img" aria-label="${esc(a.title||'Architecture diagram')}"></svg></div>`}<div class="aimg" hidden></div></div></div>`};
  const paragraphs=text=>text?text.split('\n\n').map(p=>`<p>${md(p)}</p>`).join(''):'';
  const table=t=>`<div class="tbl"><table><thead><tr>${t.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map(c=>`<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const sec=(s,i)=>`<div class="s" id="s${i}"><h3>${esc(s.heading)}</h3>${paragraphs(s.body)}
    ${s.services?.length?`<div class="chips">${serviceChips(s.services)}</div>`:''}
    ${s.points?.length?`<ul>${s.points.map(p=>`<li>${md(p)}</li>`).join('')}</ul>`:''}
    ${s.steps?.length?`<ol class="section-steps">${s.steps.map(step=>`<li>${ico(step.icon,'sm')}<b>${esc(step.title)}</b>${step.zone?` <span class="mute small">· ${esc(step.zone)}</span>`:''}<p>${md(step.text)}</p></li>`).join('')}</ol>`:''}
    ${flowList(s).map((d,k)=>dgm(d,i,k)).join('')}${archList(s).map((a,k)=>archHTML(a,i,k)).join('')}
    ${[s.table,...(s.tables||[])].filter(Boolean).map(table).join('')}
    ${s.exam?`<div class="exam">${flagI}<div><b>On the exam</b>${paragraphs(s.exam)}</div></div>`:''}</div>`;
  const flow=m.flow?.steps?.length>=2?m.flow:null;
  const tocItems=[...(flow?[['flow','Diagram']]:[]),...secs.map((s,i)=>[`s${i}`,s.heading]),...(m.example?[['ex','Scenario']]:[]),...(m.traps?.length?[['tr','Traps']]:[]),...(m.flashcards?.length?[['fc','Flashcards']]:[]),...(m.quiz?.length?[['qz','Quiz']]:[])];
  app.innerHTML=`<div class="lesson-view" style="--c:${D.c}">
  <div class="wrap lhead">
    <div class="crumb"><a href="#learn">Lessons</a><span>/</span><a href="#d${m.domain}">${m.domain?`Domain ${m.domain}`:'Exam strategy'}</a><span>/</span><span>Lesson ${m.num}${m.c03?' · C03':''}${m.task?` · Task ${m.task}`:''}</span></div>
    <p class="chapter-label mute small">${esc(chapterLabel(chapter))}</p>
    <h1>${esc(m.title)}</h1>
    ${m.core?`<p class="core">${md(m.core)}</p>`:''}
  </div>
  <div class="wrap lesson-tools"><nav aria-label="Lesson contents"><details id="lesson-contents"><summary>Contents</summary><ol>${tocItems.map(([t,l])=>`<li><a href="#m${id}${t.startsWith('s')?'/'+t:''}" data-t="${t}">${esc(l)}</a></li>`).join('')}</ol></details></nav>${typeof explainLessonSection==='function'&&secs.length?'<button class="small" id="explain-section">Explain section</button>':''}</div>
  ${flow?`<section class="wrap" id="flow" style="padding-top:20px"><h2>${esc(flow.title||'Architecture flow')}</h2><p class="lead">Scroll down: the diagram follows each step. Click a step to jump to it.</p>
    <div class="story"><div class="steps">${flow.steps.map((s,i)=>`<div class="step" data-s="${i}"><small>Step ${i+1}${s.zone?` · ${esc(s.zone)}`:''}</small><h3>${esc(s.title)}</h3><p>${md(s.text)}</p></div>`).join('')}</div><div class="stage"><svg id="stage" role="img" aria-label="Architecture flow diagram"></svg></div></div></section>`:''}
  <div class="wrap lbody">
    <article id="art">
      ${secs.map(sec).join('')}
      ${m.example?`<div class="s" id="ex"><h3>Worked scenario</h3><div class="scen"><div class="q">${md(m.example.scenario)}</div><div class="a"><span class="mute small">Answer</span><div class="ans">${md(m.example.answer)}</div><div>${md(m.example.why)}</div></div></div></div>`:''}
      ${m.traps?.length?`<div class="s" id="tr"><h3>Common traps</h3><ul>${m.traps.map(t=>`<li>${md(t)}</li>`).join('')}</ul></div>`:''}
      ${m.flashcards?.length?`<div class="s" id="fc"><div class="row"><h3>Lesson flashcards</h3><span class="spacer"></span><span class="mute small" id="fcn"></span></div>
        <div class="flip" id="flip" tabindex="0" aria-label="Flashcard, click to flip"><div class="in"><div class="face"><div class="meta"><span>Question</span><span>Click or press Space to flip</span></div><div class="qq" id="fq"></div></div><div class="face back"><div class="meta"><span>Answer</span></div><div class="aa" id="fa"></div></div></div></div>
        <div class="row" style="margin-top:12px"><button id="fp">← Prev</button><button id="ff">Flip</button><button id="fn">Next →</button><span class="spacer"></span><a class="btn" href="#cards/m${id}" id="fall">Review with spaced repetition</a></div></div>`:''}
      ${m.quiz?.length?`<div class="s" id="qz"><h3>Check your understanding</h3><div id="quiz"></div></div>`:''}
      <div class="row lesson-nav"><button id="done">Mark as completed</button>${prev?`<a class="btn" href="#m${prev.id}">← Lesson ${prev.num}</a>`:''}<span class="spacer"></span>${next?`<a class="btn pri" href="#m${next.id}">Lesson ${next.num}: ${esc(next.title)} →</a>`:''}</div>
    </article>

  </div></div>`;
  setupLessonSheet(m);
  // flow
  if(flow) drawFlow(flow,D.c);
  // architecture diagrams
  $$('.arch[data-ai]').forEach(el=>{const [i,k]=el.dataset.ai.split('-').map(Number);const a=archList(secs[i])[k];drawArch(el,a,D.c,`a${i}_${k}`)});
  $$('.arch[data-af]').forEach(el=>{const [i,k]=el.dataset.af.split('-').map(Number);drawArch(el,flowArch(flowList(secs[i])[k]),D.c,`f${i}_${k}`)});

  // flashcards
  if(m.flashcards?.length){let fi=0;const fl=$('#flip');
    const sh=()=>{const c=m.flashcards[fi];$('#fq').innerHTML=md(c.q);$('#fa').innerHTML=md(lessonRefs(I,c.a));$('#fcn').textContent=`${fi+1} / ${m.flashcards.length}`;fl.classList.remove('on')};
    fl.onclick=()=>fl.classList.toggle('on');$('#ff').onclick=()=>fl.classList.toggle('on');
    $('#fn').onclick=()=>{fi=(fi+1)%m.flashcards.length;sh()};$('#fp').onclick=()=>{fi=(fi-1+m.flashcards.length)%m.flashcards.length;sh()};
    fl.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fl.classList.toggle('on')}if(e.key==='ArrowRight')$('#fn').click();if(e.key==='ArrowLeft')$('#fp').click()};
    sh()}
  // quiz
  if(m.quiz?.length) $('#quiz').innerHTML=m.quiz.map((q,i)=>qBlock(q,i,`quiz:${id}-q${i}`)).join('');
  bindQuiz($('#quiz'));
  lessonNotes(I,m);
  trackLessonPosition(m,target);
}

function trackLessonPosition(m,target){
  const view=$('.lesson-view'), contents=$('#lesson-contents',view), links=$$('[data-t]',contents);
  const sections=links.map(a=>document.getElementById(a.dataset.t));
  const key=`sapc03-reading-${m.id}`, pb=$('#pbar');
  const toolbar=$('.lesson-tools',view), nav=$('.nav');
  const stickyTop=()=>nav.offsetHeight+toolbar.offsetHeight;
  const readingLine=()=>stickyTop()+16;
  const setStickyTop=()=>view.style.setProperty('--lesson-sticky-top',`${stickyTop()}px`);
  const layoutObserver=new ResizeObserver(setStickyTop);
  layoutObserver.observe(nav);layoutObserver.observe(toolbar);setStickyTop();
  let pos,active=-1,frame,timer;
  try{pos=JSON.parse(localStorage.getItem(key))}catch{}
  const scrollToSection=(id,offset=0)=>{
    const section=document.getElementById(id);
    if(!section?.offsetParent)return false;
    const rect=section.getBoundingClientRect();
    window.scrollTo({top:scrollY+rect.top-readingLine()+Math.max(0,Math.min(offset,rect.height-1)),behavior:'instant'});
    return true;
  };
  if(!scrollToSection(target)&&!scrollToSection(pos?.section,pos?.offset))window.scrollTo({top:pos?.y||0,behavior:'instant'});
  const persist=()=>{
    if(!pos)return;
    try{localStorage.setItem(key,JSON.stringify(pos))}catch{}
  };
  const update=()=>{
    frame=null;
    const line=readingLine();
    active=-1;
    for(const [index,section] of sections.entries()){
      if(section?.offsetParent&&section.getBoundingClientRect().top<=line+1)active=index;
    }
    links.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
    const section=sections[active];
    pos={y:scrollY,section:section?.id,offset:section?Math.max(0,line-section.getBoundingClientRect().top):0};
    const height=document.documentElement.scrollHeight-document.documentElement.clientHeight;
    pb.style.width=`${height>0?Math.min(100,scrollY/height*100):0}%`;
    clearTimeout(timer);timer=setTimeout(persist,180);
  };
  const queue=()=>{frame??=requestAnimationFrame(update)};
  const summary=$('summary',contents);
  contents.addEventListener('click',e=>{
    const a=e.target.closest('[data-t]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();contents.open=false;
    if(a.dataset.t==='flow'&&$('#flow')?.classList.contains('off'))$('#atall')?.click();
    if(scrollToSection(a.dataset.t)){
      const heading=$('h2,h3',document.getElementById(a.dataset.t));
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
    }
    update();
  });
  const outside=e=>{if(!contents.contains(e.target))contents.open=false};
  const escape=e=>{if(e.key==='Escape'&&contents.open){contents.open=false;summary.focus()}};
  $('#explain-section',view)?.addEventListener('click',()=>{
    const section=sections.slice(0,active+1).reverse().find(s=>/^s\d+$/.test(s.id));
    const index=section?Number(section.id.slice(1)):0;
    explainLessonSection(m,index,m.sections[index].heading);
  });
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);addEventListener('pagehide',persist);
  document.addEventListener('click',outside);contents.addEventListener('keydown',escape);
  update();
  onLeave(()=>{
    layoutObserver.disconnect();
    if(frame!=null){cancelAnimationFrame(frame);update()}
    clearTimeout(timer);persist();pb.style.width='';
    removeEventListener('scroll',queue);removeEventListener('resize',queue);removeEventListener('pagehide',persist);
    document.removeEventListener('click',outside);
  });
}

/* architecture diagram (AWS-style): group boxes, grid-placed icons, routed and numbered edges, notes, step highlighting */
const GK=ArchLayout.groupStyles;
function drawArch(el,a,color,uid){
  const st=$('.stage',el),svg=$('svg',st),steps=a.steps||[];let cur=-1;
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw=()=>{const SW=st.clientWidth;if(!SW)return;const mob=innerWidth<860,p=mob?6:12;
    const maxH=$('.astory',el)?Math.min(innerHeight*(mob?.5:.56),mob?420:560):Math.min(innerHeight*.8,680);
    const [bx0,by0,bx1,by1]=ArchLayout.contentBounds(a),AW=bx1-bx0,AH=by1-by0;
    const u0=Math.min((SW-p*2)/AW,(maxH-p*2)/AH,mob?90:120);
    const u=mob?Math.max(40,Math.floor(u0/2)*2):Math.max(2,Math.floor(u0/2)*2);
    const CW=Math.max(SW,Math.ceil(u*AW+p*2)),ox=(CW-u*AW)/2-bx0*u,oy=p-by0*u,H=Math.ceil(u*AH+p*2);
    st.style.height=H+'px';st.classList.toggle('pan',CW>SW+1);svg.setAttribute('viewBox',`0 0 ${CW} ${H}`);svg.setAttribute('height',H);svg.style.width=CW+'px';

    const size=ArchLayout.sizing(u),{isz,fs,lh}=size;
    const layout=ArchLayout.layout(a,{...size,ox,oy});
    let h=`<defs>${['m','on'].map(t=>`<marker id="${uid}${t}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${t==='on'?color:'#545B64'}"/></marker>`).join('')}</defs><rect class="cv" x="0" y="0" width="${CW}" height="${H}"/>`;
    const groups=[...layout.groups].sort((x,y)=>{
      const g=a.groups[x.index],k=a.groups[y.index];
      return k.w*k.h-g.w*g.h;
    });
    for(const group of groups){
      const g=a.groups[group.index],[gi,gc,gd]=GK[g.kind]||GK.box,[x,y,r,b]=group.rect,[tx,ty]=group.text,gs=group.size;
      h+=`<g class="ag"><rect x="${x}" y="${y}" width="${r-x}" height="${b-y}" fill="${g.kind==='public'?'#7AA11612':g.kind==='private'?'#00A4A612':'none'}" stroke="${gc}" stroke-width="1.4" ${gd?'stroke-dasharray="6 4"':''}/>${gi?`<image href="assets/aws/grp/${gi}.svg" x="${x}" y="${y}" width="${gs}" height="${gs}"/>`:''}<text x="${tx}" y="${ty}" style="fill:${gc};font-size:${group.fs}px;font-weight:700">${group.fit==='cut'?`<title>${esc(g.label||'')}</title>`:''}${group.lines.map((l,j)=>`<tspan x="${tx}" dy="${j?group.fs+2:0}">${esc(l)}</tspan>`).join('')}</text></g>`;
    }
    for(const {text:[x,y],lines} of layout.notes){
      h+=`<g class="anote"><text x="${x}" y="${y}" style="font-size:${fs}px">${lines.map((l,j)=>`<tspan x="${x}" dy="${j?lh:0}">${md(l).replace(/<[^>]+>/g,'')}</tspan>`).join('')}</text></g>`;
    }
    for(const [i,edge] of layout.edges.entries()){
      const {id,pts,label,badge,text}=edge,{dash,both}=a.edges[i];
      let chip='';
      if(label){
        const {x,y,w}=label,left=x-w/2,by=y+fs*.36,badgeW=badge?fs*1.6:0,bx=left+badgeW/2;
        chip=`<g class="el"><rect x="${left}" y="${y-fs*.8}" width="${w}" height="${fs*1.6}" rx="${fs*.8}"/>${badge?`<circle cx="${bx}" cy="${y}" r="${fs*.68}" style="fill:${color}"/><text class="en" x="${bx}" y="${by}" text-anchor="middle" style="font-size:${fs-1}px">${esc(badge)}</text>`:''}${text?`<text class="elt" x="${left+badgeW+(w-badgeW)/2}" y="${by}" text-anchor="middle" style="font-size:${fs-.5}px">${esc(text)}</text>`:''}</g>`;
      }
      h+=`<g class="ae" data-e="${esc(id)}"><path id="${uid}p${esc(id)}" d="${ArchLayout.roundedPath(pts)}" class="${dash?'dash':''}" marker-end="url(#${uid}m)" ${both?`marker-start="url(#${uid}m)"`:''}/>${chip}</g>`;
    }
    for(const {index,id,icon:[x,y],text:[tx,ty],lines,subs} of layout.nodes){
      const n=a.nodes[index];
      h+=`<g class="an" data-n="${esc(id)}"><rect class="nh" x="${x-3.5}" y="${y-3.5}" width="${isz+7}" height="${isz+7}" rx="7"/>${n.icon?`<image href="assets/aws/${encodeURIComponent(n.icon)}.svg" x="${x}" y="${y}" width="${isz}" height="${isz}"/>`:`<rect x="${x}" y="${y}" width="${isz}" height="${isz}" rx="8" class="nb"/>${n.mark?`<text class="nbm" x="${x+isz/2}" y="${y+isz/2}" text-anchor="middle" dominant-baseline="central" font-size="${Math.round(isz*.42)}">${esc(n.mark)}</text>`:''}`}<text class="nlb" x="${tx}" y="${ty}" text-anchor="middle" style="font-size:${fs}px">${lines.map((l,j)=>`<tspan x="${tx}" dy="${j?lh:0}">${esc(l)}</tspan>`).join('')}${subs.map((l,j)=>`<tspan class="nsub" x="${tx}" dy="${j||lines.length?lh:0}" style="font-size:${fs-1.5}px">${esc(l)}</tspan>`).join('')}</text></g>`;
    }
    h+=`<circle class="tok" r="5" style="fill:${color}" opacity="0"></circle>`;
    svg.innerHTML=h;nodeX=new Map(layout.nodes.map(n=>[n.id,n.center[0]]));set(cur)};
  let nodeX=new Map();
  const set=k=>{cur=k;const has=k>=0&&steps.length;const vis={n:new Set(),e:new Set()},now={n:new Set(steps[k]?.nodes||[]),e:new Set(steps[k]?.edges||[])};
    if(has)steps.slice(0,k+1).forEach(s=>{(s.nodes||[]).forEach(x=>vis.n.add(x));(s.edges||[]).forEach(x=>vis.e.add(x))});
    $$('.an',svg).forEach(g=>{const id=g.dataset.n;g.classList.toggle('cur',has&&now.n.has(id));g.classList.toggle('fut',has&&!vis.n.has(id))});
    $$('.ae',svg).forEach(g=>{const id=g.dataset.e,on=has&&now.e.has(id);g.classList.toggle('cur',on);g.classList.toggle('fut',has&&!vis.e.has(id));
      const path=$('path',g),marker=`url(#${uid}${on?'on':'m'})`;
      path.setAttribute('marker-end',marker);if(path.hasAttribute('marker-start'))path.setAttribute('marker-start',marker);
    });
    if(has&&st.classList.contains('pan')&&now.n.size){const xs=[...now.n].map(id=>nodeX.get(id)).filter(Number.isFinite);if(xs.length)st.scrollTo({left:(Math.min(...xs)+Math.max(...xs))/2-st.clientWidth/2,behavior:rm?'auto':'smooth'})}
    const tok=$('.tok',svg);if(!tok)return;tok.innerHTML='';const fe=[...now.e][0];
    const path=fe&&svg.querySelector(`#${CSS.escape(uid+'p'+fe)}`);
    if(has&&!rm&&path?.getAttribute('d')){tok.setAttribute('opacity',1);tok.innerHTML=`<animateMotion dur="1.5s" repeatCount="indefinite"><mpath href="#${esc(path.id)}"/></animateMotion>`}else tok.setAttribute('opacity',0)};
  const ro=new ResizeObserver(draw);ro.observe(st);
  const sts=$$('.step',el);
  const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){sts.forEach(x=>x.classList.toggle('on',x===e.target));set(+e.target.dataset.s)}}),{rootMargin:matchMedia('(max-width:860px)').matches?'-76% 0px -14% 0px':'-66% 0px -26% 0px'});
  sts.forEach(x=>{so.observe(x);x.addEventListener('click',()=>{sts.forEach(y=>y.classList.toggle('on',y===x));set(+x.dataset.s)})});
  const tg=$('.atog',el);if(tg)tg.onclick=e=>{const off=el.classList.toggle('off');e.target.textContent=off?'Show':'Hide'};
  const bs=$('.aslide',el);if(bs&&a.slide){const src=`local/slides/p${String(a.slide).padStart(3,'0')}.png`;
    fetch(src,{method:'HEAD'}).then(r=>{if(r.ok&&(r.headers.get('content-type')||'').includes('image'))bs.hidden=false}).catch(()=>{});
    bs.onclick=()=>{const box=$('.aimg',el);if(box.hidden){box.innerHTML=`<img src="${src}" alt="Reference image ${a.slide}">`;box.hidden=false;bs.textContent='Hide image'}else{box.hidden=true;bs.textContent='Reference image'}}}
  onLeave(()=>{ro.disconnect();so.disconnect()});
}

/* scroll-telling diagram */
function drawFlow(flow,color){
  const st=$('#stage');let cur=0;
  const steps=flow.steps,n=steps.length;
  const zones=[];steps.forEach(s=>{const z=s.zone||'';if(!zones.includes(z))zones.push(z)});
  const nz=zones.length;
  const rowOf=steps.map((s,i)=>steps.slice(0,i).filter(t=>(t.zone||'')===(s.zone||'')).length);
  const zoneOf=steps.map(s=>zones.indexOf(s.zone||''));
  const maxRows=Math.max(...zones.map(z=>steps.filter(s=>(s.zone||'')===z).length));
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(matchMedia('(max-width:860px)').matches)st.parentElement.style.height=Math.min(460,80+maxRows*104)+'px';
  const draw=()=>{const W=st.clientWidth,H=st.clientHeight;if(!W||!H)return;
    const small=W<560,p=small?10:16,head=small?26:34,gap=small?8:14;
    const zw=(W-p*2-gap*(nz-1))/nz, top=p+head, avail=H-top-p-6;
    const cw=Math.min(zw-(small?10:24),small?96:150);
    const rowH=avail/maxRows, fs=small?11:13, lh=fs+3;
    const noIco=steps.every(s=>!s.icon);let isz=noIco?0:small?28:40, lines=2;
    if(!noIco&&isz+16+lh*2+6>rowH-12){lines=1;isz=Math.max(20,Math.min(isz,rowH-12-16-lh-6))}
    const maxc=Math.max(6,Math.floor((cw-12)/(fs*.56)));
    const wrapT=t=>{const L=[''];t.split(' ').forEach(w=>{const c=(L[L.length-1]+' '+w).trim();if(c.length>maxc&&L[L.length-1])L.push(w);else L[L.length-1]=c});if(L.length>lines){L.length=lines;L[lines-1]=L[lines-1].slice(0,maxc-1)+'…'}return L};
    const ch=noIco?lh*lines+(small?26:30):isz+16+lh*lines+6;
    const pos=steps.map((s,i)=>{const zx=p+zoneOf[i]*(zw+gap)+zw/2;let y;
      if(maxRows===1&&n>2){y=top+ch/2+(avail-ch)*(i/(n-1))}
      else y=top+rowH*(rowOf[i]+.5);
      return [zx,Math.max(top+ch/2,Math.min(H-p-ch/2,y))]});
    let h=`<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:color-mix(in srgb,var(--mute) 60%,transparent)"/></marker><marker id="ahOn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:${color}"/></marker></defs>`;
    zones.forEach((z,zi)=>{const x=p+zi*(zw+gap);h+=`<rect class="zone" x="${x}" y="${p}" width="${zw}" height="${H-p*2}" rx="12"/>${z?`<text class="zl" x="${x+10}" y="${p+(small?16:21)}">${esc(z.length>zw/6.5?z.slice(0,Math.floor(zw/6.5)-1)+'…':z)}</text>`:''}`});
    for(let i=0;i<n-1;i++){const [ax,ay]=pos[i],[bx,by]=pos[i+1];let d;
      if(zoneOf[i]===zoneOf[i+1]){const y1=ay+(by>ay?ch/2:-ch/2),y2=by+(by>ay?-ch/2:ch/2);d=`M${ax} ${y1} L${bx} ${y2}`}
      else{const dir=bx>ax?1:-1,x1=ax+dir*cw/2,x2=bx-dir*cw/2,mx=(x1+x2)/2;d=`M${x1} ${ay} C ${mx} ${ay}, ${mx} ${by}, ${x2} ${by}`}
      h+=`<path class="flow" id="fe${i+1}" data-k="${i+1}" d="${d}" marker-end="url(#ah)"/>`}
    steps.forEach((s,i)=>{const [x,y]=pos[i],x0=x-cw/2,y0=y-ch/2,L=wrapT(s.title);
      h+=`<g class="node" data-k="${i}"><rect class="ncard" x="${x0}" y="${y0}" width="${cw}" height="${ch}" rx="12"/>`+
        (s.icon?`<image href="assets/aws/${encodeURIComponent(s.icon)}.svg" x="${x-isz/2}" y="${y0+10}" width="${isz}" height="${isz}" preserveAspectRatio="xMidYMid meet"/>`:noIco?'':`<rect x="${x-isz/2}" y="${y0+10}" width="${isz}" height="${isz}" rx="8" style="fill:color-mix(in srgb,${color} 18%,transparent);stroke:${color}"/>`)+
        `<circle class="badge" cx="${x0+cw-2}" cy="${y0+2}" r="${small?9:11}" style="fill:${color}"/><text class="bt" x="${x0+cw-2}" y="${y0+(small?6:6.5)}" text-anchor="middle">${i+1}</text>`+
        `<text class="nl" x="${x}" y="${noIco?y-(L.length-1)*lh/2+fs*.35:y0+isz+16+fs}" text-anchor="middle" style="font-size:${fs}px">${L.map((l,k)=>`<tspan x="${x}" dy="${k?lh:0}">${esc(l)}</tspan>`).join('')}</text></g>`});
    h+=`<circle class="tok" r="${small?4:5}" style="fill:${color}" opacity="0"></circle>`;
    st.innerHTML=h;set(cur)};
  const set=s=>{cur=s;
    $$('.flow',st).forEach(e=>{const on=+e.dataset.k<=s;e.classList.toggle('on',on);e.setAttribute('marker-end',on?'url(#ahOn)':'url(#ah)')});
    $$('.node',st).forEach(e=>{const k=+e.dataset.k;e.classList.toggle('cur',k===s);e.classList.toggle('fut',k>s)});
    const tok=$('.tok',st);if(!tok)return;tok.innerHTML='';
    if(s>0&&!rm){tok.setAttribute('opacity',1);tok.innerHTML=`<animateMotion dur="1.6s" repeatCount="indefinite" rotate="auto"><mpath href="#fe${s}"/></animateMotion>`}else tok.setAttribute('opacity',0)};
  const ro=new ResizeObserver(draw);ro.observe(st);
  const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){$$('#flow .step').forEach(x=>x.classList.toggle('on',x===e.target));set(+e.target.dataset.s)}}),{rootMargin:matchMedia('(max-width:860px)').matches?'-76% 0px -14% 0px':'-45% 0px -45% 0px'});
  $$('#flow .step').forEach(e=>so.observe(e));
  $$('#flow .step').forEach(e=>e.addEventListener('click',()=>set(+e.dataset.s)));
  onLeave(()=>{ro.disconnect();so.disconnect()});
}

/* selection → sticky note */
/* quiz blocks (lesson) */
function qBlock(q,i,key){
  const multi=q.answer.length>1;
  return `<div class="card lesson-question" data-key="${esc(key)}" data-ans="${q.answer.join(',')}" role="group" aria-labelledby="quiz-question-${i}">
    <div class="qhead" id="quiz-question-${i}">Question ${i+1}${multi?` · Choose ${q.answer.length}`:''}</div>
    <p>${md(q.q)}</p>
    ${q.options.map((o,j)=>`<button type="button" class="opt" data-j="${j}"${multi?' aria-pressed="false"':''}><i>${'ABCDEF'[j]}</i><span>${md(o)}</span></button>`).join('')}
    ${multi?'<button type="button" class="pri chk">Check answers</button><div class="quiz-message small" role="status"></div>':''}
    <div class="why" tabindex="-1" hidden>${md(q.explain||'')}</div></div>`;
}
function bindQuiz(root){
  if(!root)return;
  const total=$$('.lesson-question',root).length,lesson=CUR.m;
  if(!total)return;
  let answered=0,correct=0;
  root.insertAdjacentHTML('beforeend',`<div class="card lesson-quiz-result" hidden><h4>Quiz complete</h4><p role="status"></p>${$('#fc')&&lesson?`<a class="btn" href="#cards/m${esc(lesson)}">Review this lesson’s flashcards</a>`:''}</div>`);
  root.addEventListener('click',e=>{
    const option=e.target.closest('.opt'),checkButton=e.target.closest('.chk');
    const box=e.target.closest('.lesson-question');
    if(!box||box.dataset.done||(!option&&!checkButton))return;
    const answers=box.dataset.ans.split(',').map(Number),multi=answers.length>1;
    const message=$('.quiz-message',box);
    if(option&&multi){
      option.setAttribute('aria-pressed',String(option.classList.toggle('sel')));
      message.textContent='';
      return;
    }
    const selected=multi?$$('.opt.sel',box).map(button=>+button.dataset.j):[+option.dataset.j];
    if(selected.length!==answers.length){message.textContent=`Choose ${answers.length} answers.`;return}
    const ok=selected.every(i=>answers.includes(i));
    $$('.opt',box).forEach(button=>{
      const i=+button.dataset.j;
      button.classList.remove('sel');
      button.removeAttribute('aria-pressed');
      button.disabled=true;
      if(answers.includes(i))button.classList.add('ok');
      else if(selected.includes(i))button.classList.add('no');
    });
    const feedback=$('.why',box);
    const letters=answers.map(i=>'ABCDEF'[i]).join(', ');
    feedback.insertAdjacentHTML('afterbegin',`<b>${ok?'Correct.':`Correct ${multi?'answers':'answer'}: ${letters}.`}</b> `);
    feedback.hidden=false;
    feedback.focus();
    box.dataset.done=1;
    if(ok){delete S.wrong[box.dataset.key];correct++}
    else S.wrong[box.dataset.key]=Date.now();
    save();
    checkButton?.remove();
    message?.remove();
    if(++answered===total){
      const result=$('.lesson-quiz-result',root);
      result.hidden=false;
      $('p',result).textContent=`${correct} of ${total} correct.`;
    }
  });
}

/* ============ FLASHCARDS (SRS) ============ */
function cards(I,lessonFilter,firstCard){
  const initialFilter=lessonFilter||sessionStorage.getItem('cf')||'due';
  sessionStorage.removeItem('cf');
  const all=allCards(I),ratings=['Again','Hard','Good','Easy'];
  let queue=[],shown=false,previous=null,reviewed=new Set(),tally=[0,0,0,0];
  app.innerHTML=`<div class="wrap sec"><div class="deck card-review">
    <h1>Flashcards</h1>
    <dl class="review-stats" aria-label="Flashcard progress">
      <div><dt>Due</dt><dd data-count="due"></dd></div>
      <div><dt>New</dt><dd data-count="new"></dd></div>
      <div><dt>Studied</dt><dd data-count="studied"></dd></div>
      <div><dt>Mastered</dt><dd data-count="mastered"></dd></div>
    </dl>
    <div class="review-filter"><label for="fm">Deck</label>
      <select id="fm"><option value="due">Due and new</option><option value="hard">Hard cards</option>${S.my.length?`<option value="my">My cards (${S.my.length})</option>`:''}
      <optgroup label="Domains">${[1,2,3,4,5,0].map(d=>`<option value="${d}">${d?`Domain ${d} · ${esc(DOM[d].n)}`:'Exam strategy'}</option>`).join('')}</optgroup>
      <optgroup label="Lessons">${I.modules.map(m=>`<option value="m${esc(m.id)}">Lesson ${m.num} · ${esc(m.title)}</option>`).join('')}</optgroup></select></div>
    <p class="review-status small mute" id="card-status" role="status"></p>
    <div id="cv"></div><button type="button" id="card-undo" disabled>Undo last rating</button></div></div>`;
  const deck=$('#fm'),view=$('#cv'),status=$('#card-status'),undo=$('#card-undo');
  if([...deck.options].some(option=>option.value===initialFilter))deck.value=initialFilter;
  const chooseCards=()=>{
    const filter=deck.value;
    if(filter==='due')return all.filter(c=>isDue(c.id)||!S.srs[c.id]).sort((a,b)=>(S.srs[a.id]?0:1)-(S.srs[b.id]?0:1)||card(a.id).due-card(b.id).due).slice(0,40);
    if(filter==='my')return S.my.slice();
    if(filter==='hard')return all.filter(c=>S.srs[c.id]?.ef<2.3);
    if(filter.startsWith('m'))return all.filter(c=>c.m===filter.slice(1));
    return all.filter(c=>c.d===+filter);
  };
  const paintStats=()=>{
    const due=dueCount(I),studied=all.filter(c=>S.srs[c.id]).length,masteredCount=all.filter(c=>mastered(c.id)).length;
    $('[data-count="due"]').textContent=due;
    $('[data-count="new"]').textContent=all.length-studied;
    $('[data-count="studied"]').textContent=`${studied} / ${all.length}`;
    $('[data-count="mastered"]').textContent=masteredCount;
    undo.disabled=!previous;
    updDue(I);
  };
  const paint=(notice='',focus=false)=>{
    paintStats();
    const current=queue[0];
    status.textContent=[notice,`${queue.length} remaining`,`${reviewed.size} reviewed`].filter(Boolean).join(' · ');
    if(!current){
      const count=reviewed.size;
      const lesson=I.modules.find(m=>`m${m.id}`===deck.value);
      view.innerHTML=`<div class="card review-panel review-summary"><h2 tabindex="-1">${count?'Session complete':'No cards to review'}</h2>
        ${count?`<p>${count} ${count===1?'card':'cards'} reviewed.</p><dl class="review-tally">${ratings.map((rating,i)=>`<div><dt>${rating}</dt><dd>${tally[i]}</dd></div>`).join('')}</dl>`:'<p>Choose a different deck or come back when more cards are due.</p>'}
        <div class="row">${count&&chooseCards().length?'<button type="button" data-restart>Start another session</button>':''}${lesson?`<a class="btn" href="#m${esc(lesson.id)}">Back to lesson ${lesson.num}</a>`:''}</div></div>`;
      if(focus)$('h2',view).focus();
      return;
    }
    const review=card(current.id),lesson=I.modules.find(m=>m.id===current.m);
    view.innerHTML=`<article class="card review-panel" style="--card-domain:${DOM[current.d]?.c||'var(--acc)'}">
      <div class="review-source small mute">${lesson?`<a href="#m${esc(lesson.id)}">Lesson ${lesson.num} · ${esc(lesson.title)}</a>`:''}<span>${S.srs[current.id]?'Review card':'New card'}</span></div>
      <h2 class="review-prompt" tabindex="-1">${md(current.q)}</h2>
      <button class="pri" type="button" id="card-reveal" aria-expanded="${shown}" aria-controls="card-answer" aria-keyshortcuts="Space">${shown?'Hide answer':'Show answer'}</button>
      <div id="card-answer"${shown?'':' hidden'}>
        <h3 tabindex="-1">Answer</h3><div class="review-answer">${md(lessonRefs(I,current.a))}</div>
        <div class="srs review-ratings" role="group" aria-label="Rate your recall">${ratings.map((rating,i)=>`<button type="button" class="${rating.toLowerCase()}" data-g="${i}" aria-keyshortcuts="${i+1}">${rating}<span>${fmtIvl(nextIvl(review,i)[1])}</span></button>`).join('')}</div>
      </div></article>`;
    if(focus)$(shown?'#card-answer h3':'.review-prompt',view).focus();
  };
  const start=(first=null,focus=false)=>{
    queue=chooseCards();
    const index=queue.findIndex(c=>c.id===first);
    if(index>0)queue.unshift(...queue.splice(index,1));
    shown=false;
    previous=null;
    reviewed=new Set();
    tally=[0,0,0,0];
    paint('',focus);
  };
  const revealAnswer=()=>{
    shown=!shown;
    const button=$('#card-reveal',view),answer=$('#card-answer',view);
    button.setAttribute('aria-expanded',String(shown));
    button.textContent=shown?'Hide answer':'Show answer';
    answer.hidden=!shown;
    if(shown)$('h3',answer).focus();
    else button.focus();
  };
  const rate=rating=>{
    if(!shown||!queue.length)return;
    const current=queue[0],id=current.id;
    previous={queue:queue.slice(),id,review:S.srs[id],wasReviewed:reviewed.has(id),rating};
    grade(id,rating);
    reviewed.add(id);
    tally[rating]++;
    queue.shift();
    if(rating===0)queue.splice(Math.min(3,queue.length),0,current);
    shown=false;
    paint('',true);
  };
  undo.onclick=()=>{
    if(!previous)return;
    const {id,review,wasReviewed,rating}=previous;
    if(review)S.srs[id]=review;
    else delete S.srs[id];
    if(!wasReviewed)reviewed.delete(id);
    tally[rating]--;
    queue=previous.queue;
    previous=null;
    shown=true;
    save();
    paint('Rating undone',true);
  };
  view.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.id==='card-reveal')revealAnswer();
    else if(button.hasAttribute('data-g'))rate(+button.dataset.g);
    else if(button.hasAttribute('data-restart'))start(null,true);
  });
  deck.onchange=()=>{
    const filter=deck.value;
    history.replaceState(history.state,'',/^m\d+$/.test(filter)?`#cards/${filter}`:'#cards');
    start();
  };
  view.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!queue.length)return;
    if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();revealAnswer()}
    else if(shown&&/^[1-4]$/.test(e.key)){e.preventDefault();rate(+e.key-1)}
  });
  start(firstCard);
}

/* ============ EXAMS ============ */
const examRequired=(run,i)=>run.qs?.[i]?.answer?.length||1;
const examAnswered=(run,i)=>Array.isArray(run.ans?.[i])&&run.ans[i].length===examRequired(run,i);
const examAnswerCount=run=>Array.isArray(run?.ans)?run.ans.filter((a,i)=>examAnswered(run,i)).length:0;
const activeExamRun=()=>S.run&&Object.hasOwn(EXAMS,S.run.id)&&Array.isArray(S.run.ans)?S.run:null;
const examMode=mode=>mode==='learn'?'Practice':'Timed exam';

function exam(I){
  const run=activeExamRun(),wrongCount=Object.keys(S.wrong||{}).length;
  const history=Object.entries(S.exams||{}).flatMap(([id,runs])=>
    Array.isArray(runs)?runs.filter(r=>r&&r.t>0&&Number.isFinite(r.at)).map(r=>({...r,id})):[])
    .sort((a,b)=>b.at-a.at);
  const sets=Object.entries(EXAMS).filter(([id])=>id==='mix'||id==='wrong'||I.exams.some(e=>e.id===id));
  app.innerHTML=`<div class="wrap sec exam-hub">
    <h1>Practice exams</h1><p class="lead">Start a timed exam or check your answers as you go in practice mode.</p>
    ${run?`<div class="card exam-resume">
      <div><b>${esc(EXAMS[run.id].t)}</b><div class="small mute">${examMode(run.mode)} · ${examAnswerCount(run)}/${run.n||run.ans.length} answered</div></div>
      <a class="btn pri" href="#x-${run.id}">Resume</a>
    </div>`:''}
    <div class="exlist">${sets.map(([id,set])=>{
      const n=id==='wrong'?wrongCount:id==='mix'?Math.min(20,I.quiz.length):I.exams.find(e=>e.id===id).n;
      const scores=history.filter(r=>r.id===id).map(r=>r.c/r.t).filter(Number.isFinite);
      const description=set.d?DOM[set.d].n:({mock:'Single-answer questions',mock2:'Includes multiple-response questions',mix:'Questions from lesson quizzes',wrong:'Questions saved from exams and lesson quizzes'})[id];
      return `<article class="exitem"><h2>${esc(set.t)}</h2><div class="mute small">${esc(description)}</div>
        <div class="small">${n} questions${set.min?` · ${set.min} min timed`:''}${scores.length?` · Best <b>${Math.round(Math.max(...scores)*100)}%</b>`:''}</div>
        <div class="row exam-set-actions">${n?`${set.min?`<a class="btn" href="#x-${id}/timed">Timed exam</a>`:''}<a class="btn" href="#x-${id}/practice">Practice</a>`:'<span class="mute small">No wrong answers saved yet</span>'}</div>
      </article>`;
    }).join('')}</div>
    ${history.length?`<h2 class="exam-history-title">Recent attempts</h2><div class="tbl"><table>
      <thead><tr><th scope="col">Exam</th><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Time</th></tr></thead>
      <tbody>${history.slice(0,8).map(r=>{
        const name=esc(EXAMS[r.id]?.t||r.id);
        const latest=S.examReview?.record?.at===r.at&&S.examReview?.run?.id===r.id&&Object.hasOwn(EXAMS,r.id);
        return `<tr><td>${latest?`<a href="#x-${r.id}/result">${name}</a>`:name}</td>
          <td>${new Date(r.at).toLocaleDateString('en-GB',{dateStyle:'medium'})}</td>
          <td><b>${Number(r.c)}/${Number(r.t)} · ${Math.round(r.c/r.t*100)}%</b></td><td>${Math.round(r.sec/60)} min</td></tr>`;
      }).join('')}</tbody>
    </table></div>`:''}
  </div>`;
}

const validExamQuestion=q=>q&&typeof q.q==='string'&&Array.isArray(q.options)&&q.options.length&&
  Array.isArray(q.answer)&&q.answer.length&&q.answer.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);
const quizExamKey=q=>q.id?`quiz:${q.id}`:null;
function examSnapshot(q,key){
  const {q:question,options,answer,domain,module,id,explain,signal}=q;
  return {q:question,options,answer,domain,module,id,explain:q.explainEn||explain,signal:q.signalEn||signal,examKey:key};
}
async function loadExamQuestions(I,id){
  if(id==='wrong'){
    const wrong=S.wrong||{},keys=Object.keys(wrong);
    const sources=I.exams.filter(e=>keys.some(key=>key.startsWith(e.id+':')));
    const fixed=await Promise.all(sources.map(async e=>
      (await getExam(e.id)).questions.flatMap((q,i)=>wrong[e.id+':'+i]?[examSnapshot(q,e.id+':'+i)]:[])));
    const quizzes=I.quiz.filter(q=>wrong[quizExamKey(q)]).map(q=>examSnapshot(q,quizExamKey(q)));
    return fixed.flat().concat(quizzes);
  }
  if(id==='mix'){
    const qs=[...I.quiz];
    for(let i=qs.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [qs[i],qs[j]]=[qs[j],qs[i]];
    }
    return qs.slice(0,20).map(q=>examSnapshot(q,quizExamKey(q)));
  }
  return (await getExam(id)).questions.map((q,i)=>examSnapshot(q,id+':'+i));
}
async function restoreExamQuestions(I,id,stored){
  const quizzes=new Map(I.quiz.map(q=>[quizExamKey(q),q]));
  const legacyWrong=id==='wrong'&&stored.some(q=>validExamQuestion(q)&&!q.examKey&&!q.id);
  const keys=stored.map(q=>typeof q?.examKey==='string'?q.examKey.split(':')[0]:null);
  if(!['mix','wrong'].includes(id))keys.push(id);
  if(legacyWrong)keys.push(...I.exams.map(e=>e.id));
  const sources=[...new Set(keys.filter(key=>key&&key!=='quiz'&&I.exams.some(e=>e.id===key)))];
  const fixed=new Map(await Promise.all(sources.map(async key=>
    [key,await getExam(key).then(e=>e.questions).catch(()=>[])])));
  const sameQuestion=(a,b)=>a?.q===b.q&&JSON.stringify(a.options)===JSON.stringify(b.options)&&
    JSON.stringify(a.answer)===JSON.stringify(b.answer);
  return stored.map((q,i)=>{
    if(!validExamQuestion(q))return q;
    let key=(typeof q.examKey==='string'&&q.examKey)||quizExamKey(q)||(!['mix','wrong'].includes(id)?id+':'+i:null);
    if(!key&&legacyWrong){
      for(const [source,questions] of fixed){
        const index=questions.findIndex(current=>sameQuestion(current,q));
        if(index>=0){key=source+':'+index;break}
      }
    }
    const [source,index]=(key||'').split(':');
    const current=source==='quiz'?quizzes.get(key):fixed.get(source)?.[+index];
    const snapshot=examSnapshot(q,key);
    if(sameQuestion(current,q)){
      snapshot.explain=current.explainEn||current.explain;
      snapshot.signal=current.signalEn||current.signal;
    }
    return snapshot;
  });
}
function normalizeExamRun(run,id,questions,mode){
  const now=Date.now(),limit=EXAMS[id].min*60;
  const oldElapsed=Number.isFinite(run?.left)?Math.min(limit,Math.max(0,limit-run.left)):0;
  const start=Number.isFinite(run?.start)&&run.start>0?Math.min(run.start,now):now-oldElapsed*1000;
  return {
    id,n:questions.length,qs:questions,mode,start,
    deadline:mode==='exam'?(Number.isFinite(run?.deadline)&&run.deadline>0?run.deadline:start+limit*1000):null,
    cur:Number.isInteger(run?.cur)?Math.min(Math.max(0,run.cur),questions.length-1):0,
    ans:questions.map((q,i)=>{
      const selected=Array.isArray(run?.ans?.[i])?run.ans[i]:[];
      return [...new Set(selected.filter(j=>Number.isInteger(j)&&j>=0&&j<q.options.length))].slice(0,q.answer.length);
    }),
    flag:questions.map((q,i)=>!!run?.flag?.[i]),
    checked:questions.map((q,i)=>mode==='learn'&&!!run?.checked?.[i])
  };
}
let examLaunch;
async function runExam(I,id,section,replace=false){
  if(!Object.hasOwn(EXAMS,id))return exam(I);
  const path=location.hash,generation=routeGeneration,active=activeExamRun();
  const saved=section==='result'&&S.examReview?.run?.id===id&&Number.isFinite(S.examReview?.record?.at)?S.examReview:null;
  const requestedMode=id==='wrong'||section==='practice'?'learn':section==='timed'?'exam':null;
  const launch=examLaunch?.path===path?examLaunch:null;
  const activeMode=active?.id==='wrong'||active?.mode==='learn'?'learn':'exam';
  const resume=!launch&&active?.id===id&&(!requestedMode||activeMode===requestedMode);
  const mode=saved?(saved.run.mode==='learn'?'learn':'exam'):requestedMode||(resume?activeMode:'exam');

  if(section==='result'&&!saved){
    app.innerHTML='<div class="wrap sec"><div class="empty">This result is unavailable. <a href="#exam">Back to practice exams</a></div></div>';
    return;
  }
  if(!saved&&active&&!resume&&!replace){
    app.innerHTML=`<div class="wrap sec exam-page"><div class="card exam-confirm">
      <h1>Replace the current attempt?</h1>
      <p>${esc(EXAMS[active.id].t)} is in progress. Starting ${esc(EXAMS[id].t)} in ${examMode(mode).toLowerCase()} mode will discard that attempt.</p>
      <div class="row"><a class="btn pri" href="#x-${active.id}">Resume current attempt</a><button id="confirm-exam-replace">Start new attempt</button></div>
    </div></div>`;
    $('#confirm-exam-replace').onclick=async e=>{
      const button=e.currentTarget;
      button.disabled=true;
      try{await runExam(I,id,section,true)}catch(error){
        console.error(error);
        if(button.isConnected)toast('Could not load the question set. Please try again.');
      }finally{button.disabled=false}
    };
    return;
  }

  const stored=saved?.run||(resume?active:null);
  examLaunch=null;
  const questions=Array.isArray(stored?.qs)&&stored.qs.length?await restoreExamQuestions(I,id,stored.qs):
    launch?.qs||await loadExamQuestions(I,id);
  if(location.hash!==path||generation!==routeGeneration)return;
  if(!questions.length||!questions.every(validExamQuestion)){
    app.innerHTML='<div class="wrap sec"><div class="empty">This question set is unavailable. <a href="#exam">Back to practice exams</a></div></div>';
    return;
  }

  const Q=questions,R=normalizeExamRun(stored,id,Q,mode),total=Q.length;
  const timed=R.mode==='exam'&&EXAMS[id].min>0;
  let record=null;
  let screen=saved?'result':'question',missedOnly=false,timer;
  if(!saved){
    S.run=R;
    saveNow();
    if(section)history.replaceState(history.state,'',`#x-${id}`);
  }
  app.innerHTML=`<div class="wrap sec exam-page">
    <div class="exam-heading"><a class="small" href="#exam">← Practice exams</a>
      <div><h1>${esc(EXAMS[id].t)}</h1><span class="mute small">${examMode(R.mode)}</span></div>
      <div id="exam-clock" class="exam-clock" hidden><span class="mute small">Time left</span><div role="timer" id="tm" class="timer"></div></div>
    </div>
    <div class="exwrap"><div id="qv"></div>
      <aside class="side card exam-navigator" aria-labelledby="exam-nav-label">
        <h2 id="exam-nav-label">Questions</h2><p class="small mute" id="exam-progress"></p><div id="qg" class="qgrid"></div>
        <div class="exam-legend mute small" id="exam-legend"></div><button class="btn" id="exam-overview"></button>
        <button id="exam-restart">Restart attempt</button>
      </aside>
    </div>
  </div>`;
  const root=$('.exam-page',app),view=$('#qv',root),clock=$('#exam-clock',root);
  const indices=Q.map((q,i)=>i);
  const correct=i=>examAnswered(R,i)&&R.ans[i].every(x=>Q[i].answer.includes(x));
  const missed=()=>indices.filter(i=>!correct(i));
  const shown=()=>missedOnly?missed():indices;
  const fmt=s=>[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0')).join(':');
  const focusHeading=()=>$('.exam-focus',view)?.focus();
  const checked=i=>R.mode==='learn'&&R.checked[i]&&examAnswered(R,i);
  const openQuestion=i=>{
    if(i==null||!ensureTime())return;
    R.cur=i;screen='question';
    if(!record)saveNow();
    render();
    focusHeading();
  };
  const grid=()=>{
    const answerCount=examAnswerCount(R),flagCount=R.flag.filter(Boolean).length;
    $('#exam-progress',root).textContent=record?(missedOnly?`${missed().length} to review`:`${record.c}/${total} correct`):`${answerCount}/${total} answered · ${flagCount} flagged`;
    $('#exam-legend',root).innerHTML=record?
      '<span class="exam-key correct">Correct</span><span class="exam-key incorrect">Missed</span>':
      '<span class="exam-key answered">Answered</span><span class="exam-key flagged">Flagged</span>';
    $('#qg',root).innerHTML=shown().map(i=>{
      const answered=examAnswered(R,i),scored=record||checked(i),ok=correct(i),current=screen==='question'&&i===R.cur;
      const state=scored?(ok?'ok':'no'):(answered?'a':'');
      const label=scored?(ok?'correct':'missed'):(answered?'answered':(R.ans[i].length?'incomplete':'unanswered'));
      return `<button class="${state}${R.flag[i]?' f':''}${current?' cur':''}" data-i="${i}" aria-label="Question ${i+1}, ${label}${R.flag[i]?', flagged':''}" ${current?'aria-current="step"':''}>${i+1}</button>`;
    }).join('');
    const overview=$('#exam-overview',root);
    overview.hidden=screen!=='question';
    overview.textContent=record?'Back to result':R.mode==='learn'?'Review and finish':'Review and submit';
    $('#exam-restart',root).hidden=!!record||screen!=='question';
  };
  function question(){
    const i=R.cur,q=Q[i],reveal=record||checked(i),lesson=I.modules.find(m=>m.id===q.module);
    const required=q.answer.length,selected=R.ans[i],visible=shown(),position=visible.indexOf(i);
    const correctLetters=q.answer.map(j=>String.fromCharCode(65+j)).join(', ');
    const outcome=correct(i)?'Correct':selected.length===0?'Unanswered':examAnswered(R,i)?'Incorrect':'Incomplete answer';
    view.innerHTML=`<article class="card exam-question">
      <div class="qhead"><div><h2 class="exam-focus" tabindex="-1">Question ${i+1} of ${total}</h2>
        <div class="mute small">${Number.isInteger(q.domain)&&q.domain>0&&Object.hasOwn(DOM,q.domain)?`Domain ${q.domain} · `:''}Choose ${required===1?'one answer':`${required} answers`}</div></div>
        ${record?R.flag[i]?'<span class="exam-flag-label">Flagged</span>':'':`<button id="fl" class="exam-flag" aria-pressed="${R.flag[i]}">${flagI} Flag</button>`}
      </div>
      <p class="exam-stem">${md(q.q)}</p>
      <div id="ops" role="group" aria-label="Answer options">${q.options.map((option,j)=>{
        const chosen=selected.includes(j),answer=q.answer.includes(j);
        const status=reveal?(answer?'ok':chosen?'no':''):chosen?'sel':'';
        const content=`<i>${String.fromCharCode(65+j)}</i><span>${md(option)}${reveal&&(answer||chosen)?`<span class="exam-option-status">${answer?'Correct answer':'Your answer'}${answer&&chosen?' · Your answer':''}</span>`:''}</span>`;
        return reveal?`<div class="opt ${status}">${content}</div>`:`<button class="opt ${status}" data-j="${j}" aria-pressed="${chosen}">${content}</button>`;
      }).join('')}</div>
      ${!reveal&&R.mode==='learn'?`<button class="pri exam-check" id="chk" ${selected.length!==required?'disabled':''}>Check answer</button>`:''}
      ${reveal?`<div class="why"><b>${outcome} · Correct ${required===1?'answer':'answers'} ${correctLetters}</b>
        ${q.explain?`<p>${md(q.explain)}</p>`:''}${q.signal?`<p class="sig">${md(q.signal)}</p>`:''}
        <div class="row exam-related">${lesson?`<a href="#m${lesson.id}">Review Lesson ${lesson.num}</a><a href="#cards/m${lesson.id}">Review flashcards</a>`:''}<button id="tonote">Send to notes board</button></div>
      </div>`:''}
      <div class="row exam-question-actions">
        <button id="pv" ${position>0?'':'disabled'}>← Previous</button><span class="spacer"></span>
        ${position<visible.length-1?'<button id="nx" class="pri">Next →</button>':`<button id="exam-next-overview" class="pri">${record?'Back to result':R.mode==='learn'?'Review and finish':'Review and submit'}</button>`}
      </div>
    </article>`;
    $('#ops',root).onclick=e=>{
      const option=e.target.closest('button[data-j]');
      if(!option||reveal||!ensureTime())return;
      const j=+option.dataset.j;
      if(required===1)R.ans[i]=[j];
      else if(selected.includes(j))R.ans[i]=selected.filter(x=>x!==j);
      else if(selected.length<required)R.ans[i]=[...selected,j];
      else return toast('Deselect an answer before choosing another');
      saveNow();render();
      $(`#ops [data-j="${j}"]`,root)?.focus({preventScroll:true});
    };
    $('#chk',root)?.addEventListener('click',()=>{
      if(!examAnswered(R,i))return;
      R.checked[i]=true;mark(i);saveNow();render();focusHeading();
    });
    $('#fl',root)?.addEventListener('click',()=>{
      if(!ensureTime())return;
      R.flag[i]=!R.flag[i];saveNow();render();$('#fl',root)?.focus({preventScroll:true});
    });
    $('#pv',root).onclick=()=>openQuestion(visible[position-1]);
    $('#nx',root)?.addEventListener('click',()=>openQuestion(visible[position+1]));
    $('#exam-next-overview',root)?.addEventListener('click',openOverview);
    $('#tonote',root)?.addEventListener('click',()=>{
      addSticky([q.q,...q.answer.map(j=>q.options[j])].join('\n'),lesson?`Exam review · Lesson ${lesson.num}`:'Exam review');
      toast('Added to the notes board');
    });
  }
  function overview(){
    const pending=indices.filter(i=>!examAnswered(R,i)),flags=indices.filter(i=>R.flag[i]);
    const links=(list,label)=>`<section><h3>${label} (${list.length})</h3><div class="exam-review-links">
      ${list.length?list.map(i=>`<button data-i="${i}" aria-label="Go to question ${i+1}">${i+1}</button>`).join(''):'<span class="small mute">None</span>'}
    </div></section>`;
    view.innerHTML=`<section class="card exam-confirm" aria-labelledby="exam-submit-heading">
      <h2 id="exam-submit-heading" class="exam-focus" tabindex="-1">${R.mode==='learn'?'Finish practice?':'Submit exam?'}</h2>
      <p>${total-pending.length} of ${total} questions answered.${pending.length?' Unanswered and incomplete answers count as incorrect.':''}</p>
      ${links(pending,'Unanswered or incomplete')}${links(flags,'Flagged')}
      <div class="row"><button id="exam-back">Keep answering</button><button class="pri" id="exam-submit">${R.mode==='learn'?'Finish practice':'Submit exam'}</button></div>
    </section>`;
    $('#exam-back',root).onclick=()=>openQuestion(R.cur);
    $('#exam-submit',root).onclick=()=>{if(ensureTime())finish()};
    $$('[data-i]',view).forEach(b=>{b.onclick=()=>openQuestion(+b.dataset.i)});
  }
  function result(){
    const percent=Math.round(record.c/total*100),errors=missed();
    view.innerHTML=`<section class="card exam-result" aria-labelledby="exam-result-heading">
      <h2 id="exam-result-heading" class="exam-focus" tabindex="-1">Result</h2>
      <div class="score">${percent}%</div><p>${record.c} of ${total} correct · ${Math.round(record.sec/60)} min</p>
      ${record.expired?'<p class="small mute">Time expired. Your answers were submitted automatically.</p>':''}
      <div class="exam-result-domains">${Object.entries(record.by||{}).filter(([d])=>+d&&DOM[d]).map(([d,v])=>`<div class="hbar">
        <span>Domain ${d}</span><div class="bar" aria-hidden="true" style="--c:${DOM[d].c}"><i style="width:${v.c/v.t*100}%"></i></div><b>${v.c}/${v.t}</b>
      </div>`).join('')}</div>
      <div class="row exam-result-actions">
        ${errors.length?'<button class="pri" id="exam-review-missed">Review missed questions</button>':''}
        <button id="exam-review-all">Review all questions</button>
        ${errors.length?'<button id="exam-claude">Review with Claude</button>':''}
      </div>
      <div class="row exam-result-actions">
        <button id="exam-retry">Retry this set</button>
        ${errors.length&&(id!=='wrong'||errors.length<total)?'<button id="exam-retry-missed">Practice missed questions</button>':''}
        <a class="btn" href="#exam">Back to exams</a>
      </div>
    </section>`;
    $('#exam-review-missed',root)?.addEventListener('click',()=>{missedOnly=true;openQuestion(errors[0])});
    $('#exam-review-all',root).onclick=()=>{missedOnly=false;openQuestion(0)};
    $('#exam-retry',root).onclick=()=>retry(id,Q,R.mode);
    $('#exam-retry-missed',root)?.addEventListener('click',()=>retry('wrong',errors.map(i=>Q[i]),'learn'));
    $('#exam-claude',root)?.addEventListener('click',()=>{
      const details=errors.map(i=>{
        const q=Q[i],lesson=I.modules.find(m=>m.id===q.module);
        return {n:i+1,domain:q.domain,question:q.q,options:q.options,selected:R.ans[i],answer:q.answer,
          explain:q.explain,lesson:lesson?{id:lesson.id,num:lesson.num,title:lesson.title}:null};
      });
      openExamReview({...record,id:`${id}-${record.at}`,title:EXAMS[id].t,missed:details});
    });
  }
  function retry(next,qs,mode){
    const path=`#x-${next}/${mode==='learn'?'practice':'timed'}`;
    examLaunch={path,qs};
    location.hash=path;
  }
  function mark(i){
    const key=Q[i].examKey;
    if(typeof key!=='string'||!(/^(?:d[1-5]|mock2?):\d+$/.test(key)||/^quiz:[\w-]+$/.test(key)))return;
    if(correct(i))delete S.wrong[key];
    else S.wrong[key]=Date.now();
  }
  function examScore(){
    const by={};
    Q.forEach((q,i)=>{
      const d=Number.isInteger(q.domain)&&Object.hasOwn(DOM,q.domain)?q.domain:0;
      const stats=by[d]||(by[d]={c:0,t:0});
      stats.t++;
      if(correct(i))stats.c++;
    });
    return {c:total-missed().length,t:total,by,mode:R.mode};
  }
  function finish(expired=false){
    if(record)return;
    clearInterval(timer);
    indices.forEach(mark);
    const at=Date.now();
    const elapsed=(timed?Math.min(at,R.deadline):at)-R.start;
    record={...examScore(),at,sec:Math.max(0,Math.round(elapsed/1000)),expired};
    (S.exams[id]=Array.isArray(S.exams[id])?S.exams[id]:[]).push(record);
    if(S.run===R)S.run=null;
    S.examReview={run:R,record};
    saveNow();
    history.replaceState(history.state,'',`#x-${id}/result`);
    openOverview();
  }
  function ensureTime(){
    if(!record&&timed&&Date.now()>=R.deadline){finish(true);return false}
    return true;
  }
  function tick(){
    if(!root.isConnected||record||!ensureTime())return;
    const seconds=Math.ceil((R.deadline-Date.now())/1000),label=$('#tm',root);
    label.textContent=fmt(Math.max(0,seconds));
    label.classList.toggle('warn',seconds<600);
  }
  function render(){
    clock.hidden=!(timed&&!record);
    if(screen==='result')result();
    else if(screen==='submit')overview();
    else if(screen==='restart')restart();
    else question();
    grid();
  }
  function openOverview(){
    if(!ensureTime())return;
    screen=record?'result':'submit';
    missedOnly=false;
    render();focusHeading();
  }
  function restart(){
    view.innerHTML=`<section class="card exam-confirm">
      <h2 class="exam-focus" tabindex="-1">Restart attempt?</h2><p>Your answers and flags for this attempt will be cleared.</p>
      <div class="row"><button id="exam-cancel-restart">Keep answering</button><button class="pri" id="exam-confirm-restart">Restart attempt</button></div>
    </section>`;
    $('#exam-cancel-restart',root).onclick=()=>openQuestion(R.cur);
    $('#exam-confirm-restart',root).onclick=()=>{
      if(!ensureTime())return;
      Object.assign(R,normalizeExamRun(null,id,Q,R.mode));
      openQuestion(0);
      if(timed)tick();
    };
  }
  const key=e=>{
    if(screen!=='question'||e.altKey||e.ctrlKey||e.metaKey||e.repeat||
      e.target.closest?.('input,select,textarea,[contenteditable]')||!$('#tutor')?.hidden)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      const visible=shown(),delta=e.key==='ArrowRight'?1:-1;
      openQuestion(visible[visible.indexOf(R.cur)+delta]);
    }else if(/^[a-f]$/i.test(e.key)){
      const letter=e.key.toUpperCase();
      if(letter==='F'&&Q[R.cur].options.length<6)$('#fl',root)?.click();
      else $(`#ops [data-j="${letter.charCodeAt(0)-65}"]`,root)?.click();
    }
  };
  $('#qg',root).onclick=e=>{
    const b=e.target.closest('button[data-i]');
    if(b)openQuestion(+b.dataset.i);
  };
  $('#exam-overview',root).onclick=openOverview;
  $('#exam-restart',root).onclick=()=>{if(ensureTime()){screen='restart';render();focusHeading()}};
  document.addEventListener('keydown',key);
  onLeave(()=>{clearInterval(timer);document.removeEventListener('keydown',key)});
  if(saved){
    const {at,sec,expired}=saved.record;
    record={...examScore(),at,sec:Number.isFinite(sec)?Math.max(0,sec):0,expired:expired===true};
  }
  render();
  if(timed&&!record){tick();if(!record)timer=setInterval(tick,250)}
}


/* ============ highlights, section notes, my cards ============ */
const HLN=['Yellow','Pink','Green','Blue'];
const hlOf=id=>S.hl[id]||(S.hl[id]=[]);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const allCards=I=>I.cards.concat(S.my);
const HLROOT='#art > .s[id]:not(#fc):not(#qz)';
const txtNodes=root=>{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('svg,button,textarea,.snote,.no-hl')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});const a=[];let n;while(n=w.nextNode())a.push(n);return a};
const posOf=(nodes,c,o)=>{let b=0;const rr=document.createRange();rr.setStart(c,o);for(const n of nodes){if(n===c)return b+o;if(rr.comparePoint(n,0)>=0)return b;b+=n.length}return b};
function anchorOf(root,r){const N=txtNodes(root),full=N.map(n=>n.data).join('');let s=posOf(N,r.startContainer,r.startOffset),e=posOf(N,r.endContainer,r.endOffset);
  while(s<e&&/\s/.test(full[s]))s++;while(e>s&&/\s/.test(full[e-1]))e--;
  if(e-s<2)return null;let b=0,t='',pb=null;for(const n of N){const a=b,z=b+n.length;b=z;if(z<=s||a>=e)continue;const blk=n.parentElement.closest('p,li,td,th,h3,h4,div,blockquote');t+=(pb&&blk!==pb&&!/\s$/.test(t)?' · ':'')+n.data.slice(Math.max(s,a)-a,Math.min(e,z)-a);pb=blk}
  return {q:full.slice(s,e),t:t.replace(/\s+/g,' ').trim(),pre:full.slice(Math.max(0,s-32),s),suf:full.slice(e,e+32)}}
function locate(root,h){const N=txtNodes(root),full=N.map(n=>n.data).join('');let best=-1,bs=-1;
  for(let i=full.indexOf(h.q);i>=0;i=full.indexOf(h.q,i+1)){let sc=0;const p=full.slice(Math.max(0,i-32),i),f=full.slice(i+h.q.length,i+h.q.length+32);
    for(let k=1;k<=Math.min(p.length,h.pre.length)&&p[p.length-k]===h.pre[h.pre.length-k];k++)sc++;for(let k=0;k<Math.min(f.length,h.suf.length)&&f[k]===h.suf[k];k++)sc++;
    if(sc>bs){bs=sc;best=i}}
  return best<0?null:[N,best,best+h.q.length]}
function paintHL(h){const root=document.getElementById(h.sec);if(!root)return false;const L=locate(root,h);if(!L)return false;const [N,s,e]=L;let b=0;const segs=[];
  for(const n of N){const a=b,z=b+n.length;b=z;if(z<=s||a>=e)continue;segs.push([n,Math.max(s,a)-a,Math.min(e,z)-a])}
  segs.forEach(([n,x,y],i)=>{let t=n;if(x>0)t=t.splitText(x);if(y-x<t.length)t.splitText(y-x);const mk=document.createElement('mark');mk.className=`uh hc${h.c}${h.n?.trim()?' nt':''}`;mk.dataset.h=h.id;if(i===segs.length-1)mk.dataset.end='';if(h.n)mk.title=h.n;t.replaceWith(mk);mk.append(t)});
  return segs.length>0}
function unpaintHL(id){$$(`mark.uh[data-h="${id}"]`).forEach(mk=>{const p=mk.parentNode;mk.replaceWith(...mk.childNodes);p.normalize()})}
const repaintHL=h=>{unpaintHL(h.id);paintHL(h)};
const secHead=root=>root.querySelector('h3')?.firstChild?.textContent?.trim()||'';

/* small modal: create or edit a personal flashcard */
function cardDialog(c,onSave,onCancel){let saved=false;const d=document.createElement('div');d.className='sdlg on';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.innerHTML=`<form class="sbox cdlg"><h3>${c.id?'Edit flashcard':'New flashcard'}</h3><label class="small mute" for="cq">Front (question)</label><textarea id="cq" rows="3">${esc(c.q||'')}</textarea><label class="small mute" for="ca">Back (answer)</label><textarea id="ca" rows="4">${esc(c.a||'')}</textarea><div class="row"><span class="mute small">Joins the same review schedule as the other cards.</span><span class="spacer"></span><button type="button" data-x>Cancel</button><button class="pri">Save card</button></div></form>`;
  document.body.append(d);const q=$('#cq',d);q.focus();q.setSelectionRange(q.value.length,q.value.length);
  const close=()=>{d.remove();removeEventListener('keydown',k);if(!saved)onCancel?.()},k=e=>{if(e.key==='Escape')close()};addEventListener('keydown',k);
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))close()});
  $('form',d).onsubmit=e=>{e.preventDefault();const q=$('#cq',d).value.trim(),a=$('#ca',d).value.trim();if(!q||!a){toast('Both a question and an answer are needed');return}
    if(c.id){Object.assign(S.my.find(x=>x.id===c.id)||{},{q,a})}else{c={id:'u-'+uid(),m:c.m,d:c.d,q,a,at:Date.now(),h:c.h};S.my.push(c)}saved=true;save();close();onSave?.(c)}}

/* lesson: highlight toolbar, popover, section notes, jump target */
function lessonNotes(I,m){const id=m.id;
  const list=hlOf(id);list.forEach(h=>{h.lost=!paintHL(h)});
  // section notes
  const SN=S.sn[id]||(S.sn[id]={});
  const noteBox=(sec,focus)=>{const root=document.getElementById(sec),h3=root.querySelector('h3');let ta=root.querySelector('.snote');
    if(!ta){ta=document.createElement('textarea');ta.className='snote';ta.placeholder='Note for this section… (saved automatically; leave empty to delete)';ta.value=SN[sec]?.t||'';h3.after(ta);
      const fit=()=>{ta.style.height='auto';ta.style.height=Math.max(64,ta.scrollHeight+2)+'px'};fit();
      ta.addEventListener('input',()=>{fit();const t=ta.value;if(t.trim())SN[sec]={t,h:secHead(root),at:Date.now()};else delete SN[sec];save()});
      ta.addEventListener('blur',()=>{if(!ta.value.trim())ta.closest('.rnote').remove()});richNote(ta,fit)}
    if(focus){const wrap=ta.closest('.rnote');if(wrap.classList.contains('editing'))ta.focus();else $('.noteview',wrap).click()}};
  $$(HLROOT).forEach(root=>{const h3=root.querySelector('h3');if(!h3)return;const b=document.createElement('button');b.className='snbtn small';b.type='button';b.title='Note for this section';b.setAttribute('aria-label','Note for this section');b.textContent='✎';b.onclick=()=>noteBox(root.id,true);h3.append(b);if(SN[root.id])noteBox(root.id)});
  // selection toolbar
  const tb=document.createElement('div');tb.className='seltb';tb.hidden=true;
  tb.innerHTML=`<span class="hlg">${HLN.map((n,i)=>`<button class="sw hc${i}" data-c="${i}" title="Highlight ${n.toLowerCase()}" aria-label="Highlight ${n.toLowerCase()}"></button>`).join('')}</span><button data-a="note" title="Highlight and add a note">✎ Note</button><button data-a="card" title="Make a flashcard from this text">Flashcard</button><button data-a="sticky" title="Send to the notes board">Sticky</button>`;
  document.body.append(tb);
  let cur=null;const coarse=matchMedia('(pointer:coarse)').matches;
  const hide=()=>{tb.hidden=true;cur=null};
  const show=()=>{const s=getSelection();const t=s?.toString().trim();if(!s||s.isCollapsed||!t||t.length<3||!$('#art')?.contains(s.anchorNode)){hide();return}
    const r=s.getRangeAt(0),a=r.startContainer.parentElement?.closest(HLROOT),z=r.endContainer.parentElement?.closest(HLROOT)||(r.endContainer.closest?.(HLROOT));
    const root=a&&a===z?a:null;cur={root,range:r.cloneRange(),text:t.slice(0,600)};
    $$('.hlg,[data-a=note],[data-a=card]',tb).forEach(x=>x.hidden=!root);tb.hidden=false;
    const rc=r.getBoundingClientRect(),w=tb.offsetWidth;tb.style.left=Math.max(8,Math.min(innerWidth-w-8,rc.left+rc.width/2-w/2))+scrollX+'px';tb.style.top=(coarse?rc.bottom+scrollY+14:rc.top+scrollY-tb.offsetHeight-10)+'px'};
  const make=c=>{if(!cur?.root)return null;const A=anchorOf(cur.root,cur.range);if(!A)return null;const h={id:uid(),sec:cur.root.id,sh:secHead(cur.root),...A,c,n:'',at:Date.now()};list.push(h);save();paintHL(h);getSelection().removeAllRanges();hide();return h};
  tb.addEventListener('mousedown',e=>e.preventDefault());
  tb.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b||!cur)return;
    if(b.dataset.c){make(+b.dataset.c)&&toast('Highlighted. Click it to add a note.');return}
    const a=b.dataset.a;
    if(a==='sticky'){addSticky(cur.text,`Lesson ${m.num}`);toast('Sent to the notes board');getSelection().removeAllRanges();hide()}
    else if(a==='note'){const h=make(0);if(h)openPop(h,true)}
    else if(a==='card'){const h=make(3);if(h)cardDialog({q:h.sh?`${h.sh}: `:'',a:h.t||h.q,m:id,d:m.domain,h:h.id},c=>{h.card=c.id;save();toast('Flashcard added to your review deck')},()=>{list.splice(list.indexOf(h),1);save();unpaintHL(h.id)})}});
  let st;const sel=()=>{clearTimeout(st);st=setTimeout(show,coarse?350:10)};
  document.addEventListener('mouseup',sel);document.addEventListener('touchend',sel);document.addEventListener('selectionchange',()=>{if(coarse)sel();else if(getSelection()?.isCollapsed)hide()});
  // popover for an existing highlight
  const pop=document.createElement('div');pop.className='hlpop';pop.hidden=true;document.body.append(pop);
  function openPop(h,focus){const mk=$(`mark.uh[data-h="${h.id}"]`);if(!mk)return;
    pop.innerHTML=`<div class="row"><span class="hlg">${HLN.map((n,i)=>`<button class="sw hc${i}${i===h.c?' on':''}" data-c="${i}" aria-label="Change to ${n.toLowerCase()}"></button>`).join('')}</span><span class="spacer"></span><button class="small" data-x aria-label="Close">×</button></div>
      <textarea placeholder="Note for this highlight… (saved automatically)">${esc(h.n||'')}</textarea>
      <div class="row"><button class="small" data-a="card">${h.card&&S.my.some(c=>c.id===h.card)?'Edit flashcard':'Make flashcard'}</button><span class="spacer"></span><button class="small danger" data-a="del">Remove highlight</button></div>`;
    pop.hidden=false;const rc=mk.getBoundingClientRect(),w=pop.offsetWidth;pop.style.left=Math.max(8,Math.min(innerWidth-w-8,rc.left))+scrollX+'px';pop.style.top=rc.bottom+scrollY+8+'px';
    const ta=$('textarea',pop);if(focus)ta.focus();richNote(ta);
    ta.oninput=()=>{h.n=ta.value;save();$$(`mark.uh[data-h="${h.id}"]`).forEach(x=>{x.classList.toggle('nt',!!h.n.trim());x.title=h.n})};
    pop.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;
      if(b.dataset.c){h.c=+b.dataset.c;save();repaintHL(h);openPop(h)}
      else if(b.dataset.x!==undefined)closePop();
      else if(b.dataset.a==='del'){list.splice(list.indexOf(h),1);save();unpaintHL(h.id);closePop();toast('Highlight removed')}
      else if(b.dataset.a==='card'){const ex=S.my.find(c=>c.id===h.card);closePop();cardDialog(ex||{q:h.sh?`${h.sh}: `:'',a:(h.t||h.q)+(h.n?`\n\n${h.n}`:''),m:id,d:m.domain,h:h.id},c=>{h.card=c.id;save();toast(ex?'Card saved':'Flashcard added')})}}}
  const closePop=()=>{pop.hidden=true};
  const onDoc=e=>{const mk=e.target.closest?.('mark.uh');if(mk&&getSelection().isCollapsed){const h=list.find(x=>x.id===mk.dataset.h);if(h){openPop(h);return}}if(!pop.hidden&&!pop.contains(e.target))closePop()};
  const onKey=e=>{if(e.key==='Escape'){closePop();hide()}};
  document.addEventListener('click',onDoc);document.addEventListener('keydown',onKey);
  onLeave(()=>{document.removeEventListener('mouseup',sel);document.removeEventListener('touchend',sel);document.removeEventListener('click',onDoc);document.removeEventListener('keydown',onKey);tb.remove();pop.remove()});
  // jump from the notebook
  let j=null;try{j=JSON.parse(sessionStorage.getItem('jump')||'null')}catch(e){}
  if(j&&j.m===id){sessionStorage.removeItem('jump');setTimeout(()=>{const t=(j.h&&$(`mark.uh[data-h="${j.h}"]`))||document.getElementById(j.sec);if(!t)return;t.closest('.reveal')?.classList.remove('pre');t.scrollIntoView({block:'center'});t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash')},350)}
}

/* ============ backup ============ */
const stamp=()=>new Date().toISOString().slice(0,10);
const download=(name,text,type)=>{const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};
const hasData=()=>Boolean(S.run||S.pl?.exam||S.my.length||S.ai?.dg.length||S.ai?.chats.some(c=>c.msgs.length)||
  [S.done,S.srs,S.notes,S.exams,S.wrong].some(record=>Object.values(record).some(value=>Array.isArray(value)?value.length:value))||
  Object.values(S.hl).some(items=>items.length)||Object.values(S.sn).some(notes=>Object.keys(notes).length)||
  Object.values(S.board||{}).some(lane=>lane.length));
function backupNow(){
  S.bk=Date.now();
  download(`sapc03-backup-${stamp()}.json`,JSON.stringify({app:'sapc03-studio',v:1,at:new Date().toISOString(),state:S}),'application/json');
  if($('#save-conflict').hidden)save();
  toast('Backup downloaded');
}
const records=value=>Array.isArray(value)&&value.every(isRecord);
const valuesMatch=(value,check)=>isRecord(value)&&Object.values(value).every(check);
const validNotes=value=>valuesMatch(value,v=>typeof v==='string');
const validBoard=value=>isRecord(value)&&['todo','doing','done'].every(lane=>records(value[lane])&&value[lane].every(note=>note.s==null||typeof note.s==='string'));
function validState(state){
  return ['done','srs','exams','plan','wrong','seen','hl','sn'].every(key=>isRecord(state[key]))&&
    valuesMatch(state.srs,isRecord)&&valuesMatch(state.exams,records)&&valuesMatch(state.hl,records)&&
    valuesMatch(state.sn,notes=>valuesMatch(notes,isRecord))&&validNotes(state.notes)&&records(state.my)&&
    (state.board==null||validBoard(state.board))&&
    (state.run==null||(isRecord(state.run)&&typeof state.run.id==='string'&&Array.isArray(state.run.ans)&&(state.run.qs==null||records(state.run.qs))))&&
    (state.pl==null||(isRecord(state.pl)&&Array.isArray(state.pl.days)&&records(state.pl.tasks)))&&
    (state.ai==null||(isRecord(state.ai)&&records(state.ai.chats)&&records(state.ai.dg)));
}
async function restoreFrom(I,text){
  let payload;
  try{payload=JSON.parse(text)}catch(e){toast('That file is not valid JSON');return}
  let next,message;
  if(payload?.app==='sapc03-studio'){
    if(payload.v!==1||!isRecord(payload.state)){toast('Unsupported backup format');return}
    next={...freshState(),...payload.state};
    if(!validState(next)){toast('The backup contains invalid study data');return}
    if(next.mv!==1)migrateState(I,await getMigration(),next);
    const date=new Date(payload.at);
    const dateLabel=payload.at&&!Number.isNaN(date.getTime())?date.toLocaleString('en-GB'):'an unknown date';
    if(!confirm(`Replace all current study data with the backup from ${dateLabel}?`))return;
    message='Backup restored';
  }else if(isRecord(payload)&&(payload.board||payload.notes)){
    if((payload.board&&!validBoard(payload.board))||(payload.notes&&!validNotes(payload.notes))){toast('The file contains invalid notes');return}
    if(payload.board)moveBoard(I,payload.board);
    const notes={...S.notes};
    for(const [id,text] of Object.entries(moveNotes(I,payload.notes||{}))){
      if(notes[id]!==text)notes[id]=[notes[id],text].filter(Boolean).join('\n\n');
    }
    const board=payload.board?Object.fromEntries(['todo','doing','done'].map(lane=>[lane,[...(S.board?.[lane]||[]),...payload.board[lane]]])):S.board;
    next={...S,notes,board};message='Notes imported';
  }else{toast('Unrecognised file format');return}
  if(!persist(next)){toast('Unable to restore data in this browser.');return}
  clearTimeout(saveT);saveT=null;
  S=next;
  if(!T.busy)T.chat=null;
  toast(message);
  route();
}

/* ============ NOTES ============ */
const LANES={todo:'To review',doing:'Studying',done:'Got it'};
const board=()=>S.board||(S.board={todo:[{t:'Route 53 Resolver: inbound vs outbound endpoint',s:'Lesson 3.5',c:0}],doing:[{t:'SCPs limit principals in the org; RCPs limit who can reach resources',s:'Lesson 1.2',c:3}],done:[{t:'SQS FIFO vs Kinesis: many consumers + replay → Kinesis',s:'Lesson 7.1',c:2}]});
function addSticky(t,s){board().todo.unshift({t,s,c:Math.floor(Math.random()*4)});save()}
function notes(I){
  let tab=sessionStorage.getItem('ntab');
  if(!['book','board','data'].includes(tab))tab='book';
  const nHL=Object.values(S.hl).reduce((t,l)=>t+l.length,0),nSN=Object.values(S.sn).reduce((t,o)=>t+Object.keys(o).length,0),nLN=Object.values(S.notes).filter(x=>x?.trim()).length;
  app.innerHTML=`<div class="wrap sec"><h1>Notes</h1><p class="lead">Select text in a lesson to highlight it, add a note, make a flashcard or send it to the board. Everything is collected here.</p>
    <div class="filters ntabs" id="ntabs" role="tablist"><button class="pill" data-t="book" role="tab">Notebook <span class="mute">${nHL+nSN+nLN+S.my.length}</span></button><button class="pill" data-t="board" role="tab">Board</button><button class="pill" data-t="data" role="tab">Backup</button></div>
    <div id="nv"></div></div>`;
  const paint=()=>{sessionStorage.setItem('ntab',tab);$$('#ntabs .pill').forEach(p=>{p.classList.toggle('on',p.dataset.t===tab);p.setAttribute('aria-selected',p.dataset.t===tab)});({book,board:boardView,data:dataView})[tab]()};
  $('#ntabs').onclick=e=>{const p=e.target.closest('.pill');if(p){tab=p.dataset.t;paint()}};

  /* ---- notebook ---- */
  let F={q:'',k:'all',c:-1,ch:''};
  const entries=()=>{const out=[];I.modules.forEach(m=>{const id=m.id;
    (S.hl[id]||[]).forEach(h=>out.push({k:'hl',m,h,txt:`${h.t||h.q} ${h.n||''} ${h.sh||''}`,at:h.at}));
    Object.entries(S.sn[id]||{}).forEach(([sec,o])=>out.push({k:'sn',m,sec,o,txt:`${o.t} ${o.h}`,at:o.at}));
    if(S.notes[id]?.trim())out.push({k:'ln',m,txt:S.notes[id],at:S.seen[id]||0});
    S.my.filter(c=>c.m===id).forEach(c=>out.push({k:'my',m,c,txt:`${c.q} ${c.a}`,at:c.at}))});return out};
  const KN={hl:'Highlights',sn:'Section notes',ln:'Lesson notes',my:'My cards'};
  function book(){const E=entries();
    $('#nv').innerHTML=E.length?`<div class="nbbar"><input type="search" id="nbq" placeholder="Search the notebook…" value="${esc(F.q)}" aria-label="Search the notebook">
      <select id="nbch" aria-label="Filter by chapter"><option value="">All chapters</option>${I.chapters.filter(c=>E.some(e=>e.m.chapter===c.id)).map(c=>`<option value="${c.id}" ${String(c.id)===F.ch?'selected':''}>${esc(chapterLabel(c))}</option>`).join('')}</select>
      <button id="nbmd">Export Markdown</button></div>
      <div class="filters" id="nbk" style="margin-top:12px"><button class="pill" data-k="all">All</button>${Object.entries(KN).map(([k,n])=>`<button class="pill" data-k="${k}">${n} <span class="mute">${E.filter(e=>e.k===k).length}</span></button>`).join('')}<span class="hlg nbc">${HLN.map((n,i)=>`<button class="sw hc${i}" data-c="${i}" title="Only ${n.toLowerCase()}" aria-label="Show only ${n.toLowerCase()} highlights"></button>`).join('')}</span></div>
      <div id="nbl"></div>`:`<div class="empty" style="margin-top:22px"><h3>The notebook is empty.</h3><p>Open a lesson, select some text and pick a colour, <b>✎ Note</b> or <b>Flashcard</b>. Or use the pencil next to a section heading to note the whole section.</p></div>`;
    if(!E.length)return;
    const list=()=>{const q=norm(F.q.trim()),ws=q?q.split(/\s+/):[];
      const R=E.filter(e=>(F.k==='all'||e.k===F.k)&&(F.c<0||(e.k==='hl'&&e.h.c===F.c))&&(!F.ch||String(e.m.chapter)===F.ch)&&ws.every(w=>norm(e.txt).includes(w)));
      $$('#nbk .pill').forEach(p=>p.classList.toggle('on',p.dataset.k===F.k));$$('#nbk .sw').forEach(p=>p.classList.toggle('on',+p.dataset.c===F.c));
      const by=new Map();R.forEach(e=>{if(!by.has(e.m))by.set(e.m,[]);by.get(e.m).push(e)});
      $('#nbl').innerHTML=R.length?[...by].map(([m,es])=>`<section class="nbm"><h3><a href="#m${m.id}">Lesson ${m.num} · ${esc(m.title)}</a></h3>${es.map(e=>item(e)).join('')}</section>`).join(''):'<div class="empty" style="margin-top:16px">Nothing matches this filter.</div>'};
    const item=e=>{const go=`<button class="small" data-go="${e.m.id}" data-sec="${e.k==='hl'?e.h.sec:e.sec||''}" data-h="${e.k==='hl'?e.h.id:''}">Open in lesson</button>`;
      if(e.k==='hl')return `<div class="nbi hl hc${e.h.c}"><blockquote>${esc(e.h.t||e.h.q)}</blockquote>${e.h.n?.trim()?`<div class="nbn md">${mdHTML(e.h.n)}</div>`:''}<div class="row nbmeta"><span class="mute small">${esc(e.h.sh||'')}${e.h.lost?' · <b>no longer matches the lesson text</b>':''}</span><span class="spacer"></span>${go}<button class="small" data-card="${e.m.id}|${e.h.id}">${e.h.card&&S.my.some(c=>c.id===e.h.card)?'Edit card':'Flashcard'}</button><button class="small danger" data-delh="${e.m.id}|${e.h.id}">Delete</button></div></div>`;
      if(e.k==='sn')return `<div class="nbi sn"><div class="small mute">Section note · ${esc(e.o.h)}</div><div class="nbn md">${mdHTML(e.o.t)}</div><div class="row nbmeta"><span class="spacer"></span>${go}<button class="small danger" data-dels="${e.m.id}|${e.sec}">Delete</button></div></div>`;
      if(e.k==='ln')return `<div class="nbi sn"><div class="small mute">Lesson note</div><div class="nbn md">${mdHTML(S.notes[e.m.id])}</div><div class="row nbmeta"><span class="spacer"></span><button class="small" data-go="${e.m.id}" data-sec="" data-h="">Open lesson</button></div></div>`;
      return `<div class="nbi my"><div class="small mute">My card${S.srs[e.c.id]?` · reviewed ${card(e.c.id).reps}×`:' · not reviewed yet'}</div><p class="nbq">${esc(e.c.q)}</p><div class="nbn md">${mdHTML(e.c.a)}</div><div class="row nbmeta"><span class="spacer"></span><button class="small" data-edc="${e.c.id}">Edit</button><button class="small danger" data-delc="${e.c.id}">Delete</button></div></div>`};
    list();
    let qt;$('#nbq').oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>{F.q=e.target.value;list()},120)};
    $('#nbch').onchange=e=>{F.ch=e.target.value;list()};
    $('#nbk').onclick=e=>{const p=e.target.closest('.pill');if(p){F.k=p.dataset.k;F.c=-1;list();return}const s=e.target.closest('.sw');if(s){F.c=F.c===+s.dataset.c?-1:+s.dataset.c;if(F.c>=0)F.k='all';list()}};
    $('#nbmd').onclick=()=>{download(`sapc03-notes-${stamp()}.md`,toMarkdown(),'text/markdown');toast('Markdown exported')};
    $('#nbl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
      if(D.go){sessionStorage.setItem('jump',JSON.stringify({m:D.go,sec:D.sec,h:D.h}));location.hash='#m'+D.go;return}
      if(D.delh){const [m,h]=D.delh.split('|');S.hl[m]=S.hl[m].filter(x=>x.id!==h);save();book();return}
      if(D.dels){const [m,s]=D.dels.split('|');delete S.sn[m][s];save();book();return}
      if(D.delc){if(!confirm('Delete this card and its review history?'))return;S.my=S.my.filter(c=>c.id!==D.delc);delete S.srs[D.delc];save();book();return}
      if(D.edc){cardDialog(S.my.find(c=>c.id===D.edc),()=>book());return}
      if(D.card){const [mid,hid]=D.card.split('|'),h=S.hl[mid].find(x=>x.id===hid),m=I.modules.find(x=>x.id===mid),ex=S.my.find(c=>c.id===h.card);
        cardDialog(ex||{q:h.sh?`${h.sh}: `:'',a:(h.t||h.q)+(h.n?`\n\n${h.n}`:''),m:mid,d:m.domain,h:h.id},c=>{h.card=c.id;save();book();toast('Card saved')})}}}
  const toMarkdown=()=>{const E=entries(),by=new Map();E.forEach(e=>{if(!by.has(e.m))by.set(e.m,[]);by.get(e.m).push(e)});
    const q=s=>String(s).split('\n').map(l=>'> '+l).join('\n');
    return `# SAP-C03 Studio · Notebook\n\nExported ${new Date().toLocaleString('en-GB')}\n\n`+[...by].map(([m,es])=>`## Lesson ${m.num} · ${m.title}\n\n`+es.map(e=>
      e.k==='hl'?`${q(e.h.t||e.h.q)}\n\n${e.h.sh?`*${e.h.sh}* · `:''}${HLN[e.h.c]}${e.h.n?.trim()?`\n\n${e.h.n}`:''}\n`:
      e.k==='sn'?`**Section note, ${e.o.h}:** ${e.o.t}\n`:
      e.k==='ln'?`**Lesson note:**\n\n${S.notes[e.m.id]}\n`:
      `**Card:** ${e.c.q}\n\n${q(e.c.a)}\n`).join('\n')).join('\n')};

  /* ---- sticky board ---- */
  function boardView(){const B=board();let color=0;const keys=Object.keys(LANES);
    $('#nv').innerHTML=`<p class="mute small" style="margin-top:16px">Drag notes between columns (or use the arrow buttons on a phone).</p><div class="board" id="bd"></div>`;
    const paint=()=>{$('#bd').innerHTML=keys.map((k,ki)=>`<div class="lane" data-k="${k}"><h3>${LANES[k]}<span class="mute small">${B[k].length}</span></h3>
      ${B[k].map((n,i)=>`<div class="sticky" draggable="true" data-k="${k}" data-i="${i}" style="background:${STICK[n.c%4]};--rt:${(i%2?1:-1)*(.4+(i%3)*.4)}deg"><button class="x" data-del aria-label="Delete">×</button><div style="white-space:pre-wrap">${esc(n.t)}</div>${n.s?`<small>${esc(n.s)}</small>`:''}<div class="row" style="gap:4px;margin-top:6px">${ki>0?`<button class="small" data-mv="-1" style="min-height:30px;padding:0 8px;background:transparent">←</button>`:''}${ki<2?`<button class="small" data-mv="1" style="min-height:30px;padding:0 8px;background:transparent">→</button>`:''}</div></div>`).join('')}
      ${k==='todo'?`<form class="addf" id="af"><input type="text" id="na" placeholder="Quick note…" aria-label="New sticky note"><button class="pri">Add</button><div class="colors">${STICK.map((c,i)=>`<button type="button" data-c="${i}" class="${i===color?'on':''}" style="background:${c}" aria-label="Colour ${i+1}"></button>`).join('')}</div></form>`:''}</div>`).join('')};
    paint();
    const bd=$('#bd');let drag=null;
    bd.addEventListener('dragstart',e=>{const n=e.target.closest('.sticky');if(n){drag=[n.dataset.k,+n.dataset.i];e.dataTransfer.effectAllowed='move'}});
    bd.addEventListener('dragover',e=>{e.preventDefault();$$('.lane',bd).forEach(l=>l.classList.toggle('over',l===e.target.closest('.lane')))});
    bd.addEventListener('drop',e=>{e.preventDefault();const l=e.target.closest('.lane');$$('.lane',bd).forEach(x=>x.classList.remove('over'));if(!l||!drag)return;B[l.dataset.k].push(B[drag[0]].splice(drag[1],1)[0]);drag=null;save();paint()});
    bd.addEventListener('click',e=>{const s=e.target.closest('.sticky');
      if(e.target.closest('[data-del]')&&s){B[s.dataset.k].splice(+s.dataset.i,1);save();paint();return}
      const mv=e.target.closest('[data-mv]');if(mv&&s){const k=s.dataset.k,to=keys[keys.indexOf(k)+ +mv.dataset.mv];B[to].unshift(B[k].splice(+s.dataset.i,1)[0]);save();paint();return}
      const c=e.target.closest('[data-c]');if(c){color=+c.dataset.c;$$('[data-c]',bd).forEach(x=>x.classList.toggle('on',x===c))}});
    bd.addEventListener('submit',e=>{e.preventDefault();const v=$('#na').value.trim();if(!v)return;B.todo.unshift({t:v,s:'',c:color});save();paint();$('#na').focus()})}

  /* ---- backup ---- */
  function dataView(){const ago=S.bk?Math.floor((Date.now()-S.bk)/DAY):null;
    const rows=[['Lessons completed',Object.keys(S.done).length],['Cards reviewed',Object.keys(S.srs).length],['My cards',S.my.length],['Highlights',nHL],['Section and lesson notes',nSN+nLN],['Sticky notes',Object.values(S.board||{}).reduce((t,l)=>t+l.length,0)],['Exam attempts',Object.values(S.exams).reduce((t,r)=>t+r.length,0)]];
    $('#nv').innerHTML=`<div class="grid2" style="margin-top:20px">
      <div class="card"><h3>Data in this browser</h3><p class="mute small">All progress lives only in this browser. Clearing browsing data, using a private window or switching devices loses it, so download a backup regularly.</p>
        <table class="kv">${rows.map(([k,v])=>`<tr><td>${k}</td><td><b>${v}</b></td></tr>`).join('')}</table>
        <p class="small ${ago===null||ago>=7?'warn':'mute'}">${ago===null?'Never backed up.':ago===0?'Backed up today.':`Last backup: ${ago} day${ago>1?'s':''} ago.`}</p></div>
      <div class="card"><h3>Backup and restore</h3><p class="mute small">The backup holds everything: completed lessons, flashcard schedule, your own cards, highlights, notes, the board and exam history. Restore it on another device with the button below.</p>
        <div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="pri" id="bkd">Download backup</button><button id="bkr" type="button">Restore from file…</button><input type="file" id="bkf" accept="application/json,.json" hidden></div>
        <p class="mute small" style="margin-top:14px">Restoring overwrites the current data. Older notes-only JSON exports can still be imported and are merged in.</p></div></div>`;
    $('#bkd').onclick=()=>{backupNow();dataView()};
    $('#bkr').onclick=()=>$('#bkf').click();
    $('#bkf').onchange=async e=>{
      const input=e.target,f=input.files[0];if(!f)return;
      try{await restoreFrom(I,await f.text())}catch(error){console.error(error);toast('Could not restore this file')}
      finally{input.value=''}
    }}
  paint();
}

/* ============ search ============ */
const dlg=$('#sdlg'),sq=$('#sq'),sres=$('#sres');let sel=0;
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase();
const openS=()=>{
  if(dlg.open)return;
  setMenu(false);sq.value='';sres.textContent='';dlg.showModal();sq.focus();doS();
};
const closeS=()=>{if(dlg.open)dlg.close()};
const doS=async()=>{
  let I;
  try{I=await getIdx()}catch(e){sres.innerHTML='<div class="empty">Could not load search results.</div>';return}
  if(!dlg.open)return;
  const q=norm(sq.value.trim());let r=[];
  if(!q){r=I.modules.slice(0,8).map(m=>({h:`#m${m.id}`,t:`Lesson ${m.num} · ${m.title}`,s:chapterLabel(I.chapters.find(c=>c.id===m.chapter)),ic:m.services[0]}))}
  else{const ws=q.split(/[\s-]+/).filter(Boolean);const hit=t=>{const target=norm(t);return ws.every(w=>target.includes(w))};
    I.modules.forEach(m=>{if(hit(`Lesson ${m.num} ${m.title} ${m.services.join(' ')}`))r.push({h:`#m${m.id}`,t:`Lesson ${m.num} · ${m.title}`,s:chapterLabel(I.chapters.find(c=>c.id===m.chapter)),ic:m.services[0]})});
    I.search.forEach(x=>{if(r.length<40&&hit(`${x.h} ${x.t}`)){const m=I.modules.find(y=>y.id===x.m);r.push({h:`#m${x.m}/s${x.s}`,t:x.h,s:`Lesson ${m.num} · ${m.title}`,ic:m.services[0]})}});
    allCards(I).forEach(c=>{if(r.length<50&&hit(`${c.q} ${c.a}`))r.push({h:`#cards/m${c.m}/c${encodeURIComponent(c.id)}`,t:c.q.replace(/[*=`]/g,''),s:`Flashcard · Lesson ${lessonNum(I,c.m)}`})})}
  sel=0;sres.innerHTML=r.length?r.slice(0,50).map((x,i)=>`<a href="${esc(x.h)}" class="${i?'':'on'}">${x.ic?ico(x.ic,'sm'):''}<span>${esc(x.t)}<small>${esc(x.s)}</small></span></a>`).join(''):'<div class="empty">No results.</div>'};
let st;sq.addEventListener('input',()=>{clearTimeout(st);st=setTimeout(doS,80)});
function selectSearchResult(a){
  closeS();
  const href=a.getAttribute('href');
  if(href===location.hash)route();else location.hash=href;
}
sres.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();selectSearchResult(a)}});
sq.addEventListener('keydown',e=>{const as=$$('a',sres);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,Math.min(as.length-1,sel+(e.key==='ArrowDown'?1:-1)));as.forEach((a,i)=>a.classList.toggle('on',i===sel));as[sel]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'&&as[sel]){e.preventDefault();selectSearchResult(as[sel])}});
dlg.addEventListener('click',e=>{if(e.target===dlg)closeS()});
$('#sbtn').onclick=openS;
document.addEventListener('keydown',e=>{if(e.target.isContentEditable||e.target.closest('.ne-menu'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openS()}else if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)){e.preventDefault();openS()}});

/* ============ chrome ============ */
function setMenu(open){
  $('#links').classList.toggle('open',open);
  $('#mbtn').setAttribute('aria-expanded',String(open));
}
$('#mbtn').onclick=()=>setMenu(!$('#links').classList.contains('open'));
$('#links').onclick=e=>{if(e.target.closest('a'))setMenu(false)};
$('#backup-conflict').onclick=backupNow;
document.addEventListener('click',e=>{if(!e.target.closest('.nav'))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#links').classList.contains('open')){setMenu(false);$('#mbtn').focus()}
});
tInit();
$('#tbtn').onclick=()=>{const r=document.documentElement;const cur=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');const n=cur==='dark'?'light':'dark';r.dataset.theme=n;try{localStorage.setItem('sapc03-theme',n)}catch(e){}};
route();
}
