{
/* ============ constants ============ */
const DOM = {
  1:{n:'Kiến trúc cloud‑native',en:'Architecture Design and Implementation Built for the Cloud',w:25,c:'#8C4FFF',ic:['Amazon-EventBridge','Amazon-Simple-Queue-Service','Amazon-Elastic-Kubernetes-Service','Amazon-Bedrock','AWS-Transit-Gateway','Amazon-DynamoDB'],
     t:['1.1 Kiến trúc built for the cloud','1.2 Tích hợp AI/ML','1.3 Hybrid cloud','1.4 Kiến trúc mạng','1.5 Dữ liệu, storage, database']},
  2:{n:'Bảo mật, tuân thủ, quản trị',en:'Security, Compliance, and Governance',w:25,c:'#DD344C',ic:['AWS-Identity-and-Access-Management','AWS-Key-Management-Service','AWS-Organizations','AWS-Security-Hub','Amazon-GuardDuty'],
     t:['2.1 Identity security','2.2 Mã hoá và quản lý khoá','2.3 Quản trị multi‑account','2.4 Đáp ứng compliance','2.5 Bảo mật và responsible AI']},
  3:{n:'Tối ưu chi phí',en:'Cost-Optimized Architecture Design',w:15,c:'#7AA116',ic:['AWS-Cost-Explorer','Savings-Plans','AWS-Budgets','AWS-Compute-Optimizer'],
     t:['3.1 Mô hình giá','3.2 Chi phí truyền dữ liệu và mạng','3.3 Phân bổ và theo dõi chi phí','3.4 Chi phí storage và database']},
  4:{n:'Resilience, migration, DR',en:'Resilience, Migration, and Business Continuity',w:15,c:'#ED7100',ic:['AWS-Application-Migration-Service','AWS-Elastic-Disaster-Recovery','AWS-Backup','AWS-Resilience-Hub'],
     t:['4.1 Chiến lược migration','4.2 Disaster recovery','4.3 Business continuity']},
  5:{n:'Vận hành và tự động hoá',en:'Operational Excellence and Automation',w:20,c:'#E7157B',ic:['AWS-CloudFormation','AWS-CodePipeline','Amazon-CloudWatch','AWS-Systems-Manager','AWS-X-Ray'],
     t:['5.1 Infrastructure as code','5.2 CI/CD và DevSecOps','5.3 Observability','5.4 Tự động hoá vận hành']},
  0:{n:'Chiến lược thi và tổng hợp',en:'Cross-cutting and exam technique',w:0,c:'#0f172a',ic:['AWS-Well-Architected-Tool'],t:[]}
};
const EXAMS = {
  d1:{t:'Đề luyện Domain 1',min:96,d:1}, d2:{t:'Đề luyện Domain 2',min:96,d:2}, d3:{t:'Đề luyện Domain 3',min:96,d:3},
  d4:{t:'Đề luyện Domain 4',min:96,d:4}, d5:{t:'Đề luyện Domain 5',min:96,d:5},
  mock:{t:'Full mock 75 câu',min:180,d:0}, mock2:{t:'Full mock 2 · 75 câu',min:180,d:0}, mix:{t:'Trộn ngẫu nhiên 20 câu',min:48,d:0}, wrong:{t:'Ôn lại câu đã sai',min:0,d:0}
};
const STICK = ['var(--y)','var(--p)','var(--g)','var(--b)'];
const $ = (s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md = s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/==(.+?)==/g,'<mark>$1</mark>').replace(/`(.+?)`/g,'<code>$1</code>');
const ico = (k,cls='')=>k?`<img class="aws ${cls}" src="assets/aws/${encodeURIComponent(k)}.svg" alt="${esc(k.replace(/-/g,' '))}" title="${esc(k.replace(/-/g,' '))}" loading="lazy" width="34" height="34">`:'';
const svc = k=>k.replace(/^(Amazon|AWS)-/,'').replace(/-/g,' ');
const serviceChips=keys=>keys.map(k=>`<span class="chip">${ico(k)}${svc(k)}</span>`).join('');
const today = ()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const DAY = 864e5, MIN = 6e4;
const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const flagI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4h11l-2 4 2 4H6"/></svg>';

/* ============ state ============ */
const KEY='sapc03-v1';
let S;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
S = Object.assign({done:{},srs:{},notes:{},board:null,exams:{},plan:{},run:null,wrong:{},seen:{}},S||{});
let saveT;
const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},150)};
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

function migrateState(I,map){
  const done={},seen={},srs={},wrong={};
  for(const m of I.modules){
    if(S.done[m.id]||m.from.every(id=>S.done[id])){
      done[m.id]=S.done[m.id]||Math.max(...m.from.map(id=>S.done[id]));
    }
    const last=Math.max(S.seen[m.id]||0,...m.from.map(id=>S.seen[id]||0));
    if(last)seen[m.id]=last;
  }
  for(const [id,review] of Object.entries(S.srs)){
    const target=map.cards[id]||id;
    if(!srs[target]||review.ivl>srs[target].ivl)srs[target]=review;
  }
  for(const [key,at] of Object.entries(S.wrong)){
    const id=key.startsWith('quiz:')&&map.quiz[key.slice(5)];
    const target=id?`quiz:${id}`:key;
    wrong[target]=Math.max(wrong[target]||0,at);
  }
  moveBoard(I,S.board);
  for(const q of S.run?.qs||[]){
    if(map.modules[q.module])q.module=map.modules[q.module];
    if(map.quiz[q.id])q.id=map.quiz[q.id];
  }
  Object.assign(S,{done,notes:moveNotes(I,S.notes),seen,srs,wrong,mv:1});
  save();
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
const fmtIvl=ms=>ms<60*MIN?`${Math.round(ms/MIN)} phút`:ms<DAY?`${Math.round(ms/36e5)} giờ`:`${Math.round(ms/DAY)} ngày`;
const grade=(id,g)=>{const c=card(id);const [ivl,ms,ef]=nextIvl(c,g);S.srs[id]={ivl,ef,due:Date.now()+ms,reps:g===0?0:c.reps+1,last:Date.now()};save()};
const isDue=id=>{const c=S.srs[id];return c&&c.due<=Date.now()};
const dueCount=I=>I.cards.filter(c=>isDue(c.id)).length;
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
const routes={home,learn,cards,exam,notes};
let cleanup=[];
const onLeave=f=>cleanup.push(f);
async function route(){
  cleanup.forEach(f=>{try{f()}catch(e){}});cleanup=[];
  let h=(location.hash||'#home').slice(1);
  $('#links').classList.remove('open');
  try{
    const legacy=h.match(/^m(\d{2})$/);
    const [I,map]=await Promise.all([getIdx(),(S.mv!==1||legacy)?getMigration():null]);
    if(S.mv!==1)migrateState(I,map);
    if(legacy&&map.modules[legacy[1]]){
      h=`m${map.modules[legacy[1]]}`;
      history.replaceState(null,'',`#${h}`);
    }
    $$('.nav a.l').forEach(a=>a.classList.toggle('on',h.startsWith(a.dataset.r)||(a.dataset.r==='learn'&&/^(m|d)\d/.test(h))||(a.dataset.r==='exam'&&h.startsWith('x-'))));
    let m;
    if((m=h.match(/^m(\d{4})$/))&&lessonNum(I,m[1])) await lesson(I,m[1]);
    else if(m=h.match(/^d(\d)$/)) domain(I,+m[1]);
    else if(m=h.match(/^x-(\w+)$/)) await runExam(I,m[1]);
    else (routes[h]||home)(I);
    updDue(I);
  }catch(e){console.error(e);app.innerHTML=`<div class="wrap sec"><div class="empty">Không tải được nội dung này. ${esc(e.message)}</div></div>`}
  app.firstElementChild?.classList.add('view');
  window.scrollTo(0,0);
  reveal();
}
addEventListener('hashchange',route);
const updDue=I=>{const n=dueCount(I);const b=$('#due');b.hidden=!n;b.textContent=n};
const reveal=()=>{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pre');io.unobserve(e.target)}}),{threshold:0,rootMargin:'0px 0px -8% 0px'});
  $$('.reveal',app).forEach((e,i)=>{e.classList.add('pre');io.observe(e)});onLeave(()=>io.disconnect())};

/* ============ HOME ============ */
function home(I){
  const done=Object.keys(S.done).length, total=I.modules.length;
  const dues=dueCount(I);
  const R=[1,2,3,4,5].map(d=>readiness(I,d));
  const overall=R.reduce((t,r,i)=>t+r*DOM[i+1].w,0)/100;
  const next=I.modules.find(m=>!S.done[m.id])||I.modules[0];
  const weak=[1,2,3,4,5].sort((a,b)=>R[a-1]-R[b-1])[0];
  const td=today();
  const items=[
    ['les',`Học bài ${next.num}: ${next.titleVi||next.title}`,`#m${next.id}`,!!S.done[next.id]&&S.plan[td]?.les],
    ['card',`Ôn ${dues||'các'} thẻ flashcard đến hạn`,'#cards',dues===0&&Object.keys(S.srs).length>0],
    ['ex',`Làm đề luyện Domain ${weak} (domain yếu nhất)`,`#x-d${weak}`,false],
    ['note','Chép câu sai vào bảng ghi chú','#notes',false]];
  const P=S.plan[td]||(S.plan[td]={});
  const lastRun=Object.entries(S.exams).flatMap(([id,r])=>r.map(x=>({...x,id}))).sort((a,b)=>b.at-a.at)[0];
  // rings
  let rs='';[86,74,62,50,38].forEach((r,i)=>{const L=2*Math.PI*r;rs+=`<circle cx="100" cy="100" r="${r}" fill="none" stroke="var(--soft)" stroke-width="9"/><circle cx="100" cy="100" r="${r}" fill="none" stroke="${DOM[i+1].c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L}" data-to="${L*(1-Math.max(.005,R[i]))}" transform="rotate(-90 100 100)" style="transition:stroke-dashoffset 1.3s cubic-bezier(.2,.7,.2,1) ${i*110}ms"/>`});
  app.innerHTML=`<div>
  <section class="wrap" style="padding-top:clamp(32px,6vw,72px)">
    <h1>Ôn AWS Solutions Architect Professional</h1>
    <p class="lead">${total} bài học trong ${I.chapters.length} chương. Theo dõi mức sẵn sàng theo 5 domain của kỳ thi SAP‑C03.</p>
    <div class="stats"><div><b>65 + 10</b><span>câu chấm điểm + câu không chấm</span></div><div><b>180 phút</b><span>thời gian làm bài</span></div><div><b>750 / 1000</b><span>điểm đỗ (thang 100–1000)</span></div><div><b>5 domain</b><span>AI xuất hiện ở mọi domain</span></div></div>
    <div class="map">${[1,2,3,4,5].map(d=>{const D=DOM[d],ms=I.modules.filter(m=>m.domain===d),dn=ms.filter(m=>S.done[m.id]).length;
      return `<a class="dcol reveal" href="#d${d}" style="--c:${D.c};--p:${Math.round(R[d-1]*100)}%;height:${42+D.w*2.3}%;transition-delay:${d*70}ms"><div class="fill" style="height:${Math.max(4,R[d-1]*100)}%"></div><div class="pct">${D.w}%</div><div class="nm">Domain ${d}<br>${D.n}</div><div class="pr">${dn}/${ms.length} bài · sẵn sàng ${Math.round(R[d-1]*100)}%</div><div class="ic">${D.ic.map(k=>ico(k)).join('')}</div></a>`}).join('')}</div>
  </section>
  <section class="wrap sec">
    <h2>Hôm nay</h2>
    <div class="today">
      <div class="card plan reveal"><div class="row"><h3>Kế hoạch học</h3><span class="hand mute" style="font-size:22px">${new Date().toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'numeric'})}</span></div>
        <ul>${items.map(([k,t,href,auto],i)=>`<li class="${P[k]||auto?'done':''}"><input type="checkbox" id="pl-${k}" data-k="${k}" ${P[k]||auto?'checked':''}><label for="pl-${k}">${esc(t)}</label><span class="spacer"></span><a class="small mute" href="${href}">Mở</a></li>`).join('')}</ul></div>
      <div class="card reveal"><div class="ring"><svg viewBox="0 0 200 200" id="rings">${rs}</svg><div><div class="big">${Math.round(overall*100)}%</div><div class="mute small">mức sẵn sàng, tính theo trọng số domain từ bài đã học, thẻ đã thuộc và điểm đề</div></div></div></div>
      <div class="card reveal"><div class="big">${dues}</div><div class="mute small">thẻ đến hạn ôn hôm nay</div>
        <div class="bar" style="margin:14px 0 6px"><i style="width:${total?done/total*100:0}%"></i></div><div class="small mute">${done}/${total} bài đã học</div>
        ${lastRun?`<div class="small" style="margin-top:10px">Đề gần nhất: <b>${esc(EXAMS[lastRun.id]?.t||lastRun.id)}</b> · ${Math.round(lastRun.c/lastRun.t*100)}%</div>`:''}
        <div class="row" style="margin-top:14px"><a class="btn pri" href="#m${next.id}">Học tiếp bài ${next.num}</a><a class="btn" href="#cards">Ôn thẻ</a></div></div>
    </div>
  </section>
  <section class="wrap sec" style="padding-top:0">
    <h2>Cách dùng trang này</h2>
    <div class="grid3" style="margin-top:20px">
      <div class="card reveal"><h4>1. Học theo bài</h4><p class="mute small">Mỗi bài: ý cốt lõi, sơ đồ chạy theo khi cuộn, bảng so sánh, câu "trên đề thi", ví dụ tình huống và bẫy hay gặp. Bấm <b>Đánh dấu đã học</b> khi xong.</p></div>
      <div class="card reveal"><h4>2. Ôn bằng flashcard</h4><p class="mute small">Thẻ của mọi bài vào chung một bộ lặp lại ngắt quãng. Chọn Quên / Khó / Nhớ / Dễ, thẻ khó quay lại sớm hơn. Phím tắt: Space lật, 1–4 chấm.</p></div>
      <div class="card reveal"><h4>3. Thi thử và ghi chú</h4><p class="mute small">Đề luyện 40 câu mỗi domain và 2 đề full mock 75 câu có đồng hồ. Câu sai được lưu để ôn lại, có thể đẩy thẳng sang bảng ghi chú.</p></div>
    </div>
  </section></div>`;
  requestAnimationFrame(()=>requestAnimationFrame(()=>$$('#rings [data-to]').forEach(c=>c.style.strokeDashoffset=c.dataset.to)));
  $('.plan').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;P[k]=e.target.checked;e.target.closest('li').classList.toggle('done',e.target.checked);save()});
}

/* ============ LEARN ============ */
const modCard=m=>`<a class="mod reveal" href="#m${m.id}" style="--c:${DOM[m.domain].c}"><div class="top"><span><span class="domain-dot" role="img" aria-label="${m.domain?`Domain ${m.domain}`:DOM[0].n}" title="${m.domain?`Domain ${m.domain}`:DOM[0].n}"></span>Lesson ${m.num}${m.c03?' <b class="dd">C03</b>':''}${m.task?` · Task ${m.task}`:''}</span><span class="done-dot ${S.done[m.id]?'on':''}">${S.done[m.id]?check:''}</span></div><div class="t">${esc(m.titleVi||m.title)}</div>${m.titleVi?`<div class="small mute">${esc(m.title)}</div>`:(m.core?`<div class="small mute">${esc(m.core.replace(/[*=`]/g,'').slice(0,110))}${m.core.length>110?'…':''}</div>`:'')}<div class="ic">${m.services.slice(0,6).map(k=>ico(k)).join('')}</div></a>`;
const modGrid=ms=>`<div class="mods">${ms.map(modCard).join('')}</div>`;
function learn(I){
  app.innerHTML=`<div class="wrap sec"><h1>Bài học</h1><p class="lead">${I.modules.length} bài trong ${I.chapters.length} chương. Bài đã học có dấu tích.</p>
  ${I.chapters.map(chapter=>{
    const ms=I.modules.filter(m=>m.chapter===chapter.id);
    const done=ms.filter(m=>S.done[m.id]).length;
    return `<section class="chapter" id="c${chapter.id}"><header class="chapter-head">${ico(chapter.icon)}<h2>${esc(chapterLabel(chapter))}</h2><span class="mute small">${done}/${ms.length} bài</span></header>${modGrid(ms)}</section>`;
  }).join('')}</div>`;
}

/* ============ DOMAIN ============ */
function domain(I,d){
  const D=DOM[d];if(!D)return learn(I);
  const ms=I.modules.filter(m=>m.domain===d), r=readiness(I,d);
  const cs=I.cards.filter(c=>c.d===d);
  app.innerHTML=`<div class="wrap sec" style="--c:${D.c}">
    <div class="crumb"><a href="#learn">Bài học</a><span>/</span><span>Domain ${d}</span></div>
    <div class="dhead" style="margin-top:14px">${d?`<div class="pct">${D.w}%</div>`:''}<div><h1 style="font-size:clamp(28px,4vw,44px)">${d?`Domain ${d}: `:''}${D.n}</h1><div class="mute">${D.en}</div></div><span class="spacer"></span><div class="chips">${serviceChips(D.ic)}</div></div>
    ${D.t.length?`<div class="tasks">${D.t.map(t=>`<div>${esc(t)}</div>`).join('')}</div>`:''}
    <div class="grid3" style="margin-top:24px">
      <div class="card"><div class="big">${Math.round(r*100)}%</div><div class="mute small">mức sẵn sàng</div><div class="bar" style="margin-top:10px"><i style="width:${r*100}%"></i></div></div>
      <div class="card"><div class="big">${cs.filter(c=>mastered(c.id)).length}/${cs.length}</div><div class="mute small">flashcard đã thuộc</div><a class="btn" style="margin-top:10px" href="#cards" data-d="${d}" id="dcards">Ôn thẻ domain này</a></div>
      <div class="card"><div class="big">${d?15:'—'}</div><div class="mute small">câu đề luyện của domain</div>${d?`<a class="btn pri" style="margin-top:10px" href="#x-d${d}">Làm đề Domain ${d}</a>`:''}</div>
    </div>
    ${modGrid(ms)}</div>`;
  $('#dcards')?.addEventListener('click',()=>{sessionStorage.setItem('cf',String(d))});
}

/* ============ LESSON ============ */
async function lesson(I,id){
  const m=await getMod(id), D=DOM[m.domain];
  const ix=I.modules.findIndex(x=>x.id===id), prev=I.modules[ix-1], next=I.modules[ix+1];
  const chapter=I.chapters.find(chapter=>chapter.id===m.chapter);
  S.seen[id]=Date.now();save();
  const secs=m.sections||[];
  const dgm=d=>`<figure class="dgm"><div class="dgr">${d.nodes.map((n,k)=>`${k?`<div class="dar"${d.nodes[k-1].edge?'':' data-e=""'}><span>${esc(d.nodes[k-1].edge||'')}</span><i></i></div>`:''}<div class="dnode">${n.icon?`<img src="assets/aws/${encodeURIComponent(n.icon)}.svg" alt="" loading="lazy">`:`<span class="dnb">${k+1}</span>`}<div class="dnt"><b>${esc(n.label)}</b>${n.sub?`<small>${esc(n.sub)}</small>`:''}</div></div>`).join('')}</div>${d.caption?`<figcaption>${md(d.caption)}</figcaption>`:''}</figure>`;
  const archList=s=>!s.arch?[]:Array.isArray(s.arch)?s.arch:[s.arch];
  const archHTML=(a,i,k)=>{const st=a.steps||[];return `<div class="arch${S.archOff?' off':''}" data-ai="${i}-${k}"><div class="ahead"><span class="atag">Diagram</span><b>${esc(a.title||'Architecture')}</b><span class="spacer"></span>${a.slide?`<button class="small aslide" hidden>Reference image</button>`:''}<button class="small atog">${S.archOff?'Show':'Hide'}</button></div>
    <div class="abody">${a.caption?`<p class="mute small acap">${md(a.caption)}</p>`:''}${st.length?`<div class="story astory"><div class="steps">${st.map((x,j)=>`<div class="step" data-s="${j}"><small>Step ${j+1}</small><h3>${esc(x.title)}</h3><p>${md(x.text)}</p></div>`).join('')}</div><div class="stage"><svg role="img" aria-label="${esc(a.title||'Architecture diagram')}"></svg></div></div>`:`<div class="stage astatic"><svg role="img" aria-label="${esc(a.title||'Architecture diagram')}"></svg></div>`}<div class="aimg" hidden></div></div></div>`};
  const paragraphs=text=>text?text.split('\n\n').map(p=>`<p>${md(p)}</p>`).join(''):'';
  const table=t=>`<div class="tbl"><table><thead><tr>${t.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r=>`<tr>${r.map(c=>`<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const sec=(s,i)=>`<div class="s reveal" id="s${i}"><h3>${esc(s.heading)}</h3>${paragraphs(s.body)}
    ${s.services?.length?`<div class="chips">${serviceChips(s.services)}</div>`:''}
    ${s.points?.length?`<ul>${s.points.map(p=>`<li>${md(p)}</li>`).join('')}</ul>`:''}
    ${s.steps?.length?`<ol class="section-steps">${s.steps.map(step=>`<li>${ico(step.icon,'sm')}<b>${esc(step.title)}</b>${step.zone?` <span class="mute small">· ${esc(step.zone)}</span>`:''}<p>${md(step.text)}</p></li>`).join('')}</ol>`:''}
    ${[s.diagram,...(s.diagrams||[])].filter(Boolean).map(dgm).join('')}${archList(s).map((a,k)=>archHTML(a,i,k)).join('')}
    ${[s.table,...(s.tables||[])].filter(Boolean).map(table).join('')}
    ${s.exam?`<div class="exam">${flagI}<div><b>On the exam</b>${paragraphs(s.exam)}</div></div>`:''}</div>`;
  const flow=m.flow?.steps?.length>=2?m.flow:null;
  app.innerHTML=`<div style="--c:${D.c}">
  <div class="wrap lhead">
    <div class="crumb"><a href="#learn">Bài học</a><span>/</span><a href="#d${m.domain}">${m.domain?`Domain ${m.domain}`:'Chiến lược thi'}</a><span>/</span><span>Lesson ${m.num}${m.c03?' · C03':''}${m.task?` · Task ${m.task}`:''}</span></div>
    <div class="row chapter-label">${ico(chapter.icon,'sm')}<span>${esc(chapterLabel(chapter))}</span></div>
    <h1 style="margin-top:14px">${esc(m.titleVi||m.title)}</h1>
    ${m.titleVi?`<div class="mute" style="margin-top:6px">${esc(m.title)}</div>`:`<div class="mute" style="margin-top:6px">${m.domain?`Domain ${m.domain} · ${DOM[m.domain].en}`:'Cross-cutting and exam technique'}</div>`}
    ${m.core?`<p class="core">${md(m.core)}</p>`:''}
    <div class="chips" style="margin-top:18px">${serviceChips(m.services)}</div>
    <nav class="toc" id="toc">${flow?'<a href="#" data-t="flow">Diagram</a>':''}${secs.map((s,i)=>`<a href="#" data-t="s${i}">${esc(s.heading)}</a>`).join('')}${m.example?'<a href="#" data-t="ex">Scenario</a>':''}${m.traps?.length?'<a href="#" data-t="tr">Traps</a>':''}${m.flashcards?.length?'<a href="#" data-t="fc">Flashcards</a>':''}${m.quiz?.length?'<a href="#" data-t="qz">Quiz</a>':''}</nav>
  </div>
  ${flow?`<section class="wrap" id="flow" style="padding-top:20px"><h2>${esc(flow.title||'Architecture flow')}</h2><p class="lead">Scroll down: the diagram follows each step. Click a step to jump to it.</p>
    <div class="story"><div class="steps">${flow.steps.map((s,i)=>`<div class="step" data-s="${i}"><small>Step ${i+1}${s.zone?` · ${esc(s.zone)}`:''}</small><h3>${esc(s.title)}</h3><p>${md(s.text)}</p></div>`).join('')}</div><div class="stage"><svg id="stage" role="img" aria-label="Architecture flow diagram"></svg></div></div></section>`:''}
  <div class="wrap lbody">
    <article id="art">
      ${secs.map(sec).join('')}
      ${m.example?`<div class="s reveal" id="ex"><h3>Worked scenario</h3><div class="scen"><div class="q">${md(m.example.scenario)}</div><div class="a"><span class="mute small">Answer</span><div class="ans">${md(m.example.answer)}</div><div>${md(m.example.why)}</div></div></div></div>`:''}
      ${m.traps?.length?`<div class="s reveal" id="tr"><h3>Common traps</h3><div class="traps">${m.traps.map((t,i)=>`<div class="sticky" style="background:${STICK[i%4]};--rt:${i%2?1:-1}deg"><span class="hand">Trap ${i+1}</span>${md(t)}</div>`).join('')}</div></div>`:''}
      ${m.flashcards?.length?`<div class="s" id="fc"><div class="row"><h3>Lesson flashcards</h3><span class="spacer"></span><span class="mute small" id="fcn"></span></div>
        <div class="flip" id="flip" tabindex="0" aria-label="Flashcard, click to flip"><div class="in"><div class="face"><div class="meta"><span>Question</span><span>Click or press Space to flip</span></div><div class="qq" id="fq"></div></div><div class="face back"><div class="meta"><span>Answer</span></div><div class="aa" id="fa"></div></div></div></div>
        <div class="row" style="margin-top:12px"><button id="fp">← Prev</button><button id="ff">Flip</button><button id="fn">Next →</button><span class="spacer"></span><a class="btn" href="#cards" id="fall">Review with spaced repetition</a></div></div>`:''}
      ${m.quiz?.length?`<div class="s" id="qz"><h3>Check your understanding</h3><div id="quiz"></div></div>`:''}
      <div class="row lesson-nav">${prev?`<a class="btn" href="#m${prev.id}">← Lesson ${prev.num}</a>`:''}<span class="spacer"></span>${next?`<a class="btn pri" href="#m${next.id}">Lesson ${next.num}: ${esc(next.titleVi||next.title)} →</a>`:''}</div>
    </article>
    <aside class="aside">
      <button class="${S.done[id]?'':'pri'}" id="done">${S.done[id]?'✓ Completed':'Mark as completed'}</button>
      <div class="card mynote"><div class="row"><b>Your notes</b><span class="spacer"></span><span class="saved" id="sv"></span></div><textarea id="note" placeholder="Write your own notes for this lesson… Saved automatically.">${esc(S.notes[id]||'')}</textarea>
        <div class="row" style="margin-top:8px"><button id="tob" class="small">Send to notes board</button></div><p class="mute small" style="margin:8px 0 0">Tip: select any text in the lesson to save it as a sticky note.</p></div>
      ${secs.some(x=>x.arch)?`<button class="small" id="atall">${S.archOff?'Show all diagrams':'Hide all diagrams'}</button>`:''}
      <div class="card small"><b>In this lesson</b><div class="mute">${secs.length} sections · ${m.flashcards?.length||0} flashcards · ${m.quiz?.length||0} questions</div></div>
    </aside>
  </div></div>`;
  // toc
  $('#toc').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();document.getElementById(a.dataset.t)?.scrollIntoView({behavior:'smooth'})});
  const tocIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){$$('#toc a').forEach(a=>a.classList.toggle('on',a.dataset.t===e.target.id));const a=$(`#toc a[data-t="${e.target.id}"]`),tc=$('#toc');if(a&&tc){const ar=a.getBoundingClientRect(),tr=tc.getBoundingClientRect();tc.scrollTo({left:tc.scrollLeft+ar.left-tr.left-tc.clientWidth/2+ar.width/2,behavior:'smooth'})}}}),{rootMargin:'-30% 0px -60% 0px'});
  $$('#art > .s, #flow').forEach(s=>tocIO.observe(s));onLeave(()=>tocIO.disconnect());
  // reading progress
  const pb=$('#pbar');const onSc=()=>{const h=document.documentElement;pb.style.width=Math.min(100,h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%'};
  addEventListener('scroll',onSc,{passive:true});onLeave(()=>{removeEventListener('scroll',onSc);pb.style.width=0});
  // done
  $('#done').onclick=e=>{if(S.done[id])delete S.done[id];else{S.done[id]=Date.now();toast(`Lesson ${m.num} marked as completed`)}save();e.target.className=S.done[id]?'':'pri';e.target.textContent=S.done[id]?'✓ Completed':'Mark as completed'};
  // note
  let nt;$('#note').addEventListener('input',e=>{S.notes[id]=e.target.value;save();clearTimeout(nt);$('#sv').textContent='Saving…';nt=setTimeout(()=>$('#sv').textContent='Saved',500)});
  $('#tob').onclick=()=>{const v=$('#note').value.trim();if(!v)return toast('Note is empty');addSticky(v,`Lesson ${m.num}`);toast('Added to notes board')};
  // selection → sticky
  selectionToNote(m.num);
  // flow
  if(flow) drawFlow(flow,D.c);
  // architecture diagrams
  $$('.arch').forEach(el=>{const [i,k]=el.dataset.ai.split('-').map(Number);const a=archList(secs[i])[k];drawArch(el,a,D.c,`a${i}_${k}`)});
  const atAll=$('#atall');if(atAll){atAll.onclick=()=>{S.archOff=!S.archOff;save();atAll.textContent=S.archOff?'Show all diagrams':'Hide all diagrams';$$('.arch').forEach(el=>{el.classList.toggle('off',!!S.archOff);$('.atog',el).textContent=S.archOff?'Show':'Hide'})}}
  // flashcards
  if(m.flashcards?.length){let fi=0;const fl=$('#flip');
    const sh=()=>{const c=m.flashcards[fi];$('#fq').innerHTML=md(c.q);$('#fa').innerHTML=md(lessonRefs(I,c.a));$('#fcn').textContent=`${fi+1} / ${m.flashcards.length}`;fl.classList.remove('on')};
    fl.onclick=()=>fl.classList.toggle('on');$('#ff').onclick=()=>fl.classList.toggle('on');
    $('#fn').onclick=()=>{fi=(fi+1)%m.flashcards.length;sh()};$('#fp').onclick=()=>{fi=(fi-1+m.flashcards.length)%m.flashcards.length;sh()};
    fl.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fl.classList.toggle('on')}if(e.key==='ArrowRight')$('#fn').click();if(e.key==='ArrowLeft')$('#fp').click()};
    $('#fall').onclick=()=>sessionStorage.setItem('cf','m'+id);sh()}
  // quiz
  if(m.quiz?.length) $('#quiz').innerHTML=m.quiz.map((q,i)=>qBlock(q,i,`quiz:${id}-q${i}`)).join('');
  bindQuiz($('#quiz'));
}

/* architecture diagram (AWS-style): group boxes, grid-placed icons, routed and numbered edges, notes, step highlighting */
const GK={cloud:['AWS-Cloud','#232F3E'],region:['Region','#00868A',1],vpc:['Virtual-private-cloud-VPC','#7B3FE4'],public:['Public-subnet','#5A7A0F'],private:['Private-subnet','#00868A'],account:['AWS-Account','#E7157B'],onprem:['Corporate-data-center','#7D8998'],asg:['Auto-Scaling-group','#ED7100',1],az:[null,'#147EBA',1],ou:[null,'#E7157B',1],org:[null,'#E7157B',1],spot:['Spot-Fleet','#ED7100'],server:['Server-contents','#7D8998'],ec2:['EC2-instance-contents','#ED7100'],edge:[null,'#ED7100',1],box:[null,'#7D8998',1]};
function drawArch(el,a,color,uid){
  const st=$('.stage',el),svg=$('svg',st),steps=a.steps||[];let cur=-1;
  const N={};(a.nodes||[]).forEach(n=>N[n.id]=n);
  const E=(a.edges||[]).map(e=>({...e,id:e.id||`${e.from}-${e.to}`}));
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw=()=>{const SW=st.clientWidth;if(!SW)return;const mob=innerWidth<860,p=mob?6:12;
    const maxH=$('.astory',el)?Math.min(innerHeight*(mob?.5:.56),mob?420:560):Math.min(innerHeight*.8,680);
    const bb=[a.w,a.h,0,0],ext=(x0,y0,x1,y1)=>{bb[0]=Math.min(bb[0],x0);bb[1]=Math.min(bb[1],y0);bb[2]=Math.max(bb[2],x1);bb[3]=Math.max(bb[3],y1)};
    (a.groups||[]).forEach(g=>ext(g.x,g.y,g.x+g.w,g.y+g.h));(a.nodes||[]).forEach(n=>ext(n.x-.35,n.y-.05,n.x+1.35,n.y+(n.sub?1.45:1.25)));(a.notes||[]).forEach(n=>ext(n.x,n.y,n.x+(n.w||3),n.y+Math.max(.8,String(n.text).length/((n.w||3)*9))));
    const bx0=Math.max(0,bb[0]-.15),by0=Math.max(0,bb[1]-.15),AW=Math.min(a.w,bb[2]+.15)-bx0,AH=Math.min(a.h,bb[3]+.15)-by0;
    const u0=Math.min((SW-p*2)/AW,(maxH-p*2)/AH,mob?90:120),u=mob?Math.max(40,u0):u0,CW=Math.max(SW,Math.ceil(u*AW+p*2)),ox=(CW-u*AW)/2-bx0*u,oy=p-by0*u,H=Math.ceil(u*AH+p*2);
    st.style.height=H+'px';st.classList.toggle('pan',CW>SW+1);svg.setAttribute('viewBox',`0 0 ${CW} ${H}`);svg.setAttribute('height',H);svg.style.width=CW+'px';
    const X=v=>ox+v*u,Y=v=>oy+v*u,isz=Math.max(20,Math.min(48,u*.6)),fs=u<56?10:u<80?11:12,lh=fs+2;
    const maxc=Math.max(7,Math.floor(u*1.8/(fs*.56)));
    const wrap=(t,n=2,mc=maxc)=>{const L=[''];String(t||'').split(' ').forEach(w=>{const c=(L[L.length-1]+' '+w).trim();if(c.length>mc&&L[L.length-1])L.push(w);else L[L.length-1]=c});if(L.length>n){L.length=n;L[n-1]=L[n-1].slice(0,mc-1)+'…'}return L};
    const C=n=>[X(n.x+.5),Y(n.y+.5)-(n.label?lh*.6:0)],R=isz/2+6;
    let h=`<defs>${['m','on'].map(t=>`<marker id="${uid}${t}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${t==='on'?color:'#545B64'}"/></marker>`).join('')}</defs><rect class="cv" x="0" y="0" width="${CW}" height="${H}"/>`;
    const OB=[],hit=(r,q)=>r[0]<q[2]&&q[0]<r[2]&&r[1]<q[3]&&q[1]<r[3],area=(r,q)=>hit(r,q)?(Math.min(r[2],q[2])-Math.max(r[0],q[0]))*(Math.min(r[3],q[3])-Math.max(r[1],q[1]))*(q[4]||1):0;
    [...(a.groups||[])].sort((g1,g2)=>g2.w*g2.h-g1.w*g1.h).forEach(g=>{const [gi,gc,gd]=GK[g.kind]||GK.box,gx=X(g.x),gy=Y(g.y),gs=Math.max(16,Math.min(24,u*.32));OB.push([gx,gy,gx+(gi?gs+6:8)+String(g.label||'').length*fs*.6,gy+gs]);
      h+=`<g class="ag"><rect x="${gx}" y="${gy}" width="${g.w*u}" height="${g.h*u}" fill="${g.kind==='public'?'#7AA11612':g.kind==='private'?'#00A4A612':'none'}" stroke="${gc}" stroke-width="1.4" ${gd?'stroke-dasharray="6 4"':''}/>${gi?`<image href="assets/aws/grp/${gi}.svg" x="${gx}" y="${gy}" width="${gs}" height="${gs}"/>`:''}<text x="${gx+(gi?gs+6:8)}" y="${gy+gs*.5+4}" style="fill:${gc};font-size:${fs}px;font-weight:700">${esc(g.label||'')}</text></g>`});
    Object.values(N).forEach(n=>{const [cx,cy]=C(n),L=wrap(n.label),tw=Math.max(isz,...L.map(l=>l.length*fs*.56),n.sub?n.sub.length*(fs-1.5)*.56:0);OB.push([cx-isz/2-4,cy-isz/2-4,cx+isz/2+4,cy+isz/2+4,12],[cx-tw/2-2,cy+isz/2,cx+tw/2+2,cy+isz/2+fs+5+(L.length-1)*lh+(n.sub?lh:0)])});
    (a.notes||[]).forEach(n=>{const nw=(n.w||3)*u,L=wrap(n.text,8,Math.max(10,Math.floor(nw/(fs*.52))));OB.push([X(n.x),Y(n.y),X(n.x)+Math.min(nw,Math.max(...L.map(l=>l.length))*fs*.56),Y(n.y)+L.length*lh+4]);h+=`<g class="anote"><text x="${X(n.x)}" y="${Y(n.y)+fs}" style="font-size:${fs}px">${L.map((l,j)=>`<tspan x="${X(n.x)}" dy="${j?lh:0}">${md(esc(l)).replace(/<[^>]+>/g,'')}</tspan>`).join('')}</text></g>`});
    E.forEach(e=>{const A=N[e.from],B=N[e.to];if(!A||!B)return;const [ax,ay]=C(A),[bx,by]=C(B),r=e.route||'straight';
      const cut=(x1,y1,x2,y2,r1,r2)=>{const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1;return [x1+dx/L*r1,y1+dy/L*r1,x2-dx/L*r2,y2-dy/L*r2]};
      let pts;if(r==='hv')pts=[[ax,ay],[bx,ay],[bx,by]];else if(r==='vh')pts=[[ax,ay],[ax,by],[bx,by]];else if(r==='hvh'){const mx=(ax+bx)/2;pts=[[ax,ay],[mx,ay],[mx,by],[bx,by]]}else if(r==='vhv'){const my=(ay+by)/2;pts=[[ax,ay],[ax,my],[bx,my],[bx,by]]}else pts=[[ax,ay],[bx,by]];
      pts=pts.filter((q,i)=>!i||Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1])>.5);
      const k=pts.length-1,lb=n=>{const L=wrap(n.label);return fs+6+(L.length-1)*lh+(n.sub?lh:0)},dn=pts[1][1]-pts[0][1]>Math.abs(pts[1][0]-pts[0][0]),up=pts[k-1][1]-pts[k][1]>Math.abs(pts[k-1][0]-pts[k][0]),[s0x,s0y]=cut(...pts[0],...pts[1],R+(dn?lb(A):0),0),[,,ekx,eky]=cut(...pts[k-1],...pts[k],0,R+(up?lb(B):0));pts[0]=[s0x,s0y];pts[k]=[ekx,eky];
      const d='M'+pts.map(q=>q.join(' ')).join(' L');let best=0,bl=0;for(let i=0;i<k;i++){const l=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);if(l>bl){bl=l;best=i}}
      const lab=e.label||'',tw=lab.length*fs*.56,bw=(e.n?fs*1.6:0)+(lab?tw+8:0);let lx=(pts[best][0]+pts[best+1][0])/2,ly=(pts[best][1]+pts[best+1][1])/2;
      if(bw){const segs=[...Array(k).keys()].sort((i,j)=>Math.hypot(pts[j+1][0]-pts[j][0],pts[j+1][1]-pts[j][1])-Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]));
        LP:for(const off of [0,-1,1])for(const i of segs)for(const f of [.5,.38,.62,.26,.74]){const hz=Math.abs(pts[i+1][1]-pts[i][1])<Math.abs(pts[i+1][0]-pts[i][0]),o=Math.sign(off)*(Math.abs(off)>1?(hz?isz/2+fs:bw/2+isz/2+4):(hz?fs*1.1:bw/2+4)),x=pts[i][0]+(pts[i+1][0]-pts[i][0])*f+(hz?0:o),y=pts[i][1]+(pts[i+1][1]-pts[i][1])*f+(hz?o:0),rr=[x-bw/2-2,y-fs*.8-2,x+bw/2+2,y+fs*.8+2],sc=OB.reduce((t,q)=>t+area(rr,q),0);if(!sc){lx=x;ly=y;break LP}}
        OB.push([lx-bw/2-2,ly-fs*.8-2,lx+bw/2+2,ly+fs*.8+2])}
      h+=`<g class="ae" data-e="${esc(e.id)}"><path id="${uid}p${esc(e.id)}" d="${d}" class="${e.dash?'dash':''}" marker-end="url(#${uid}m)" ${e.both?`marker-start="url(#${uid}m)"`:''}/>${bw?`<g class="el"><rect x="${lx-bw/2}" y="${ly-fs*.8}" width="${bw}" height="${fs*1.6}" rx="${fs*.8}"/>${e.n?`<circle cx="${lx-bw/2+fs*.8}" cy="${ly}" r="${fs*.68}" style="fill:${color}"/><text class="en" x="${lx-bw/2+fs*.8}" y="${ly+fs*.36}" text-anchor="middle" style="font-size:${fs-1}px">${esc(e.n)}</text>`:''}${lab?`<text class="elt" x="${lx-bw/2+(e.n?fs*1.6:0)+4+tw/2}" y="${ly+fs*.36}" text-anchor="middle" style="font-size:${fs-.5}px">${esc(lab)}</text>`:''}</g>`:''}</g>`});
    Object.values(N).forEach(n=>{const [cx,cy]=C(n),L=wrap(n.label);h+=`<g class="an" data-n="${esc(n.id)}"><rect class="nh" x="${cx-isz/2-5}" y="${cy-isz/2-5}" width="${isz+10}" height="${isz+10}" rx="9"/>${n.icon?`<image href="assets/aws/${encodeURIComponent(n.icon)}.svg" x="${cx-isz/2}" y="${cy-isz/2}" width="${isz}" height="${isz}"/>`:`<rect x="${cx-isz/2}" y="${cy-isz/2}" width="${isz}" height="${isz}" rx="8" class="nb"/>`}<text class="nlb" x="${cx}" y="${cy+isz/2+fs+3}" text-anchor="middle" style="font-size:${fs}px">${L.map((l,j)=>`<tspan x="${cx}" dy="${j?lh:0}">${esc(l)}</tspan>`).join('')}${n.sub?`<tspan class="nsub" x="${cx}" dy="${lh}" style="font-size:${fs-1.5}px">${esc(n.sub)}</tspan>`:''}</text></g>`});
    h+=`<circle class="tok" r="5" style="fill:${color}" opacity="0"></circle>`;
    svg.innerHTML=h;G={ox,u};set(cur)};
  let G={ox:0,u:1};
  const set=k=>{cur=k;const has=k>=0&&steps.length;const vis={n:new Set(),e:new Set()},now={n:new Set(steps[k]?.nodes||[]),e:new Set(steps[k]?.edges||[])};
    if(has)steps.slice(0,k+1).forEach(s=>{(s.nodes||[]).forEach(x=>vis.n.add(x));(s.edges||[]).forEach(x=>vis.e.add(x))});
    $$('.an',svg).forEach(g=>{const id=g.dataset.n;g.classList.toggle('cur',has&&now.n.has(id));g.classList.toggle('fut',has&&!vis.n.has(id))});
    $$('.ae',svg).forEach(g=>{const id=g.dataset.e,on=has&&now.e.has(id);g.classList.toggle('cur',on);g.classList.toggle('fut',has&&!vis.e.has(id));$('path',g)?.setAttribute('marker-end',`url(#${uid}${on?'on':'m'})`)});
    if(has&&st.classList.contains('pan')&&now.n.size){const xs=[...now.n].map(i=>N[i]).filter(Boolean).map(n=>G.ox+(n.x+.5)*G.u);if(xs.length)st.scrollTo({left:(Math.min(...xs)+Math.max(...xs))/2-st.clientWidth/2,behavior:rm?'auto':'smooth'})}
    const tok=$('.tok',svg);if(!tok)return;tok.innerHTML='';const fe=[...now.e][0];
    if(has&&fe&&!rm&&svg.querySelector(`[id="${uid}p${CSS.escape(fe)}"]`)){tok.setAttribute('opacity',1);tok.innerHTML=`<animateMotion dur="1.5s" repeatCount="indefinite"><mpath href="#${uid}p${fe}"/></animateMotion>`}else tok.setAttribute('opacity',0)};
  const ro=new ResizeObserver(draw);ro.observe(st);
  const sts=$$('.step',el);
  const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){sts.forEach(x=>x.classList.toggle('on',x===e.target));set(+e.target.dataset.s)}}),{rootMargin:'-66% 0px -26% 0px'});
  sts.forEach(x=>{so.observe(x);x.addEventListener('click',()=>{sts.forEach(y=>y.classList.toggle('on',y===x));set(+x.dataset.s)})});
  $('.atog',el).onclick=e=>{const off=el.classList.toggle('off');e.target.textContent=off?'Show':'Hide'};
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
    let isz=small?28:40, lines=2;
    if(isz+16+lh*2+6>rowH-12){lines=1;isz=Math.max(20,Math.min(isz,rowH-12-16-lh-6))}
    const maxc=Math.max(6,Math.floor((cw-12)/(fs*.56)));
    const wrapT=t=>{const L=[''];t.split(' ').forEach(w=>{const c=(L[L.length-1]+' '+w).trim();if(c.length>maxc&&L[L.length-1])L.push(w);else L[L.length-1]=c});if(L.length>lines){L.length=lines;L[lines-1]=L[lines-1].slice(0,maxc-1)+'…'}return L};
    const ch=isz+16+lh*lines+6;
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
        (s.icon?`<image href="assets/aws/${encodeURIComponent(s.icon)}.svg" x="${x-isz/2}" y="${y0+10}" width="${isz}" height="${isz}" preserveAspectRatio="xMidYMid meet"/>`:`<rect x="${x-isz/2}" y="${y0+10}" width="${isz}" height="${isz}" rx="8" fill="${color}"/>`)+
        `<circle class="badge" cx="${x0+cw-2}" cy="${y0+2}" r="${small?9:11}" style="fill:${color}"/><text class="bt" x="${x0+cw-2}" y="${y0+(small?6:6.5)}" text-anchor="middle">${i+1}</text>`+
        `<text class="nl" x="${x}" y="${y0+isz+16+fs}" text-anchor="middle" style="font-size:${fs}px">${L.map((l,k)=>`<tspan x="${x}" dy="${k?lh:0}">${esc(l)}</tspan>`).join('')}</text></g>`});
    h+=`<circle class="tok" r="${small?4:5}" style="fill:${color}" opacity="0"></circle>`;
    st.innerHTML=h;set(cur)};
  const set=s=>{cur=s;
    $$('.flow',st).forEach(e=>{const on=+e.dataset.k<=s;e.classList.toggle('on',on);e.setAttribute('marker-end',on?'url(#ahOn)':'url(#ah)')});
    $$('.node',st).forEach(e=>{const k=+e.dataset.k;e.classList.toggle('cur',k===s);e.classList.toggle('fut',k>s)});
    const tok=$('.tok',st);if(!tok)return;tok.innerHTML='';
    if(s>0&&!rm){tok.setAttribute('opacity',1);tok.innerHTML=`<animateMotion dur="1.6s" repeatCount="indefinite" rotate="auto"><mpath href="#fe${s}"/></animateMotion>`}else tok.setAttribute('opacity',0)};
  const ro=new ResizeObserver(draw);ro.observe(st);
  const so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){$$('#flow .step').forEach(x=>x.classList.toggle('on',x===e.target));set(+e.target.dataset.s)}}),{rootMargin:'-45% 0px -45% 0px'});
  $$('#flow .step').forEach(e=>so.observe(e));
  $$('#flow .step').forEach(e=>e.addEventListener('click',()=>set(+e.dataset.s)));
  onLeave(()=>{ro.disconnect();so.disconnect()});
}

/* selection → sticky note */
function selectionToNote(num){
  let b=document.createElement('button');b.className='pri';b.textContent='+ Sticky note';
  Object.assign(b.style,{position:'absolute',zIndex:40,display:'none',minHeight:'36px',fontSize:'14px',padding:'0 12px'});
  document.body.append(b);
  const hide=()=>b.style.display='none';
  const up=()=>setTimeout(()=>{const s=getSelection();const t=s?.toString().trim();if(!t||t.length<4||!$('#art')?.contains(s.anchorNode)){hide();return}
    const r=s.getRangeAt(0).getBoundingClientRect();b.style.left=Math.max(8,r.left+scrollX+r.width/2-60)+'px';b.style.top=(r.top+scrollY-46)+'px';b.style.display='block';b.dataset.t=t.slice(0,400)},10);
  b.onmousedown=e=>e.preventDefault();
  b.onclick=()=>{addSticky(b.dataset.t,`Lesson ${num}`);toast('Saved to notes board');hide();getSelection().removeAllRanges()};
  document.addEventListener('mouseup',up);document.addEventListener('touchend',up);
  onLeave(()=>{document.removeEventListener('mouseup',up);document.removeEventListener('touchend',up);b.remove()});
}

/* quiz blocks (lesson) */
function qBlock(q,i,key){
  const multi=q.answer.length>1;
  return `<div class="card" style="margin-top:14px" data-key="${key}" data-ans="${q.answer.join(',')}" data-multi="${multi?1:0}">
    <div class="qhead"><span>Question ${i+1}${multi?` · choose ${q.answer.length}`:''}</span></div>
    <p style="margin:8px 0 2px">${md(q.q)}</p>
    ${q.options.map((o,j)=>`<button class="opt" data-j="${j}"><i>${'ABCDEF'[j]}</i><span>${md(o)}</span></button>`).join('')}
    ${multi?'<button class="pri chk" style="margin-top:10px">Check</button>':''}
    <div class="why" hidden>${md(q.explain||'')}</div></div>`;
}
function bindQuiz(root){
  if(!root)return;
  root.addEventListener('click',e=>{const o=e.target.closest('.opt'),c=e.target.closest('.chk'),box=e.target.closest('[data-ans]');if(!box||box.dataset.done)return;
    const ans=box.dataset.ans.split(',').map(Number),multi=box.dataset.multi==='1';
    if(o){if(multi){o.classList.toggle('sel');return}o.classList.add('sel')}
    if(o&&!multi||c){const sel=$$('.opt.sel',box).map(x=>+x.dataset.j);if(multi&&sel.length!==ans.length)return toast(`Choose ${ans.length} answers`);
      const ok=sel.length===ans.length&&sel.every(x=>ans.includes(x));
      $$('.opt',box).forEach(x=>{const j=+x.dataset.j;x.classList.remove('sel');if(ans.includes(j))x.classList.add('ok');else if(sel.includes(j))x.classList.add('no')});
      const w=$('.why',box);w.hidden=false;w.insertAdjacentHTML('afterbegin',`<b>${ok?'Correct.':'Not quite.'}</b> `);box.dataset.done=1;
      if(ok)delete S.wrong[box.dataset.key];else S.wrong[box.dataset.key]=Date.now();save();c?.remove()}});
}

/* ============ FLASHCARDS (SRS) ============ */
function cards(I){
  let f=sessionStorage.getItem('cf')||'due';sessionStorage.removeItem('cf');
  let queue=[],cur=null,shown=false,doneN=0;
  const build=()=>{let cs=I.cards;
    if(f==='due')cs=cs.filter(c=>isDue(c.id)||!S.srs[c.id]).sort((a,b)=>(S.srs[a.id]?0:1)-(S.srs[b.id]?0:1)||(card(a.id).due-card(b.id).due)).slice(0,40);
    else if(f.startsWith('m'))cs=cs.filter(c=>c.m===f.slice(1));
    else if(/^\d$/.test(f))cs=cs.filter(c=>c.d===+f);
    else if(f==='hard')cs=cs.filter(c=>{const s=S.srs[c.id];return s&&s.ef<2.3});
    queue=[...cs];doneN=0;next()};
  const next=()=>{cur=queue.shift();shown=false;paint()};
  const total=I.cards.length,learned=I.cards.filter(c=>S.srs[c.id]).length,mast=I.cards.filter(c=>mastered(c.id)).length;
  app.innerHTML=`<div class="wrap sec"><div class="deck">
    <h1>Flashcard</h1><p class="lead">Lặp lại ngắt quãng: thẻ bạn quên sẽ quay lại sau vài phút, thẻ nhớ chắc giãn dần ra nhiều ngày.</p>
    <div class="row" style="margin-top:18px;gap:24px"><div><div class="big">${dueCount(I)}</div><div class="mute small">đến hạn</div></div><div><div class="big">${learned}</div><div class="mute small">đã học / ${total}</div></div><div><div class="big">${mast}</div><div class="mute small">đã thuộc (≥ 3 ngày)</div></div></div>
    <div class="filters" style="margin-top:20px" id="flt">
      <button class="pill" data-f="due">Đến hạn + thẻ mới</button>${[1,2,3,4,5,0].map(d=>`<button class="pill" data-f="${d}">${d?`Domain ${d}`:'Chiến lược'}</button>`).join('')}<button class="pill" data-f="hard">Thẻ khó</button>
      <select id="fm" aria-label="Chọn bài"><option value="">Theo bài…</option>${I.modules.map(m=>`<option value="m${m.id}">Lesson ${m.num} · ${esc(m.titleVi||m.title)}</option>`).join('')}</select></div>
    <div id="cv"></div></div></div>`;
  const paint=()=>{$$('#flt .pill').forEach(p=>p.classList.toggle('on',p.dataset.f===f));$('#fm').value=f.startsWith('m')?f:'';
    const v=$('#cv');
    if(!cur){v.innerHTML=`<div class="empty" style="margin-top:22px"><h3>Xong rồi${doneN?`: ${doneN} thẻ`:''}.</h3><p>Không còn thẻ nào trong bộ lọc này. Chọn domain khác, hoặc quay lại sau.</p></div>`;updDue(I);return}
    const c=card(cur.id),m=I.modules.find(x=>x.id===cur.m);
    const opts=[['again','Quên',0],['hard','Khó',1],['good','Nhớ',2],['easy','Dễ',3]].map(([cl,l,g])=>`<button class="${cl}" data-g="${g}" ${shown?'':'disabled'}>${l}<span>${fmtIvl(nextIvl(c,g)[1]||MIN)} · phím ${g+1}</span></button>`).join('');
    v.innerHTML=`<div class="row small mute" style="margin-top:22px"><span>Còn ${queue.length+1} thẻ</span><span class="spacer"></span><span>${S.srs[cur.id]?`ôn lần ${c.reps+1}`:'thẻ mới'}</span></div>
      <div class="flip ${shown?'on':''}" id="flip" tabindex="0"><div class="in"><div class="face" style="border-top:4px solid ${DOM[cur.d].c}"><div class="meta"><span>${cur.d?`Domain ${cur.d}`:'Chiến lược'} · Lesson ${m.num}</span><span>Space để lật</span></div><div class="qq">${md(cur.q)}</div><div class="meta"><span>${esc(m.titleVi||m.title)}</span><span></span></div></div><div class="face back"><div class="meta"><span>Đáp án</span><a href="#m${cur.m}" class="small">Mở Lesson ${m.num}</a></div><div class="mute small">${md(cur.q)}</div><div class="aa">${md(lessonRefs(I,cur.a))}</div></div></div></div>
      <div class="srs">${opts}</div>`;
    $('#flip').onclick=e=>{if(e.target.closest('a'))return;shown=!shown;$('#flip').classList.toggle('on',shown);$$('.srs button').forEach(b=>b.disabled=!shown)};
    $('.srs').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;rate(+b.dataset.g)}};
  const rate=g=>{grade(cur.id,g);doneN++;if(g===0)queue.splice(Math.min(3,queue.length),0,cur);next()};
  const key=e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName))return;if(!cur)return;
    if(e.key===' '){e.preventDefault();$('#flip')?.click()}else if(shown&&/^[1-4]$/.test(e.key))rate(+e.key-1)};
  document.addEventListener('keydown',key);onLeave(()=>document.removeEventListener('keydown',key));
  $('#flt').addEventListener('click',e=>{const p=e.target.closest('.pill');if(p){f=p.dataset.f;build()}});
  $('#fm').onchange=e=>{if(e.target.value){f=e.target.value;build()}};
  build();
}

/* ============ EXAM hub ============ */
function exam(I){
  const best=id=>{const r=S.exams[id];if(!r?.length)return null;return Math.max(...r.map(x=>x.c/x.t))};
  const wrongN=Object.keys(S.wrong).length;
  const items=[...[1,2,3,4,5].map(d=>({id:`d${d}`,n:40,c:DOM[d].c,sub:DOM[d].n,min:96})),{id:'mock',n:75,c:'var(--ink)',sub:'Trọng số như đề thật, 3 phần × 25 câu',min:180},{id:'mock2',n:75,c:'var(--ink)',sub:'Đề thứ hai, có câu chọn 2 đáp án',min:180},{id:'mix',n:20,c:'var(--acc)',sub:'Lấy ngẫu nhiên từ câu hỏi cuối mỗi bài',min:48}];
  app.innerHTML=`<div class="wrap sec"><h1>Thi thử</h1><p class="lead">Chế độ thi: có đồng hồ, đánh dấu câu, nộp bài mới xem đáp án. Chế độ luyện: xem giải thích ngay sau mỗi câu. Đề gốc bằng tiếng Anh như đề thật, có nút xem bản dịch.</p>
  ${S.run?`<div class="card" style="margin-top:20px;border-color:var(--acc)"><div class="row"><b>Đang làm dở: ${esc(EXAMS[S.run.id]?.t||S.run.id)}</b><span class="mute small">${S.run.ans.filter(a=>a?.length).length}/${S.run.n} câu đã trả lời</span><span class="spacer"></span><a class="btn pri" href="#x-${S.run.id}">Tiếp tục</a><button id="drop">Huỷ</button></div></div>`:''}
  <div class="exlist">${items.map(x=>{const b=best(x.id);const ok=I.exams.some(e=>e.id===x.id)||x.id==='mix';return `<div class="exitem reveal" style="--c:${x.c}"><div class="n">${esc(EXAMS[x.id].t)}</div><div class="mute small">${esc(x.sub)}</div><div class="small">${x.n} câu · ${x.min} phút${b!=null?` · tốt nhất <b>${Math.round(b*100)}%</b>`:''}</div>
    <div class="row" style="margin-top:auto">${ok?`<a class="btn pri" href="#x-${x.id}" data-mode="exam">Thi</a><a class="btn" href="#x-${x.id}" data-mode="learn">Luyện</a>`:'<span class="mute small">Chưa có dữ liệu</span>'}</div></div>`}).join('')}
    <div class="exitem reveal" style="--c:var(--d2)"><div class="n">Ôn lại câu đã sai</div><div class="mute small">Tất cả câu bạn từng trả lời sai, ở đề luyện lẫn câu hỏi cuối bài</div><div class="small">${wrongN} câu</div><div class="row" style="margin-top:auto">${wrongN?'<a class="btn pri" href="#x-wrong" data-mode="learn">Luyện</a>':'<span class="mute small">Chưa có câu sai</span>'}</div></div>
  </div>
  ${histHTML()}</div>`;
  app.addEventListener('click',e=>{const a=e.target.closest('[data-mode]');if(a)sessionStorage.setItem('xm',a.dataset.mode)});
  $('#drop')?.addEventListener('click',()=>{S.run=null;save();exam(I)});
}
const histHTML=()=>{const runs=Object.entries(S.exams).flatMap(([id,r])=>r.map(x=>({...x,id}))).sort((a,b)=>b.at-a.at).slice(0,8);
  if(!runs.length)return'';return `<h2 style="margin-top:44px">Lịch sử</h2><div class="tbl"><table><thead><tr><th>Đề</th><th>Ngày</th><th style="text-align:right">Điểm</th><th style="text-align:right">Thời gian</th></tr></thead><tbody>${runs.map(r=>`<tr><td>${esc(EXAMS[r.id]?.t||r.id)}</td><td>${new Date(r.at).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})}</td><td style="text-align:right" class="${r.c/r.t>=.75?'pass':'fail'}"><b>${r.c}/${r.t} · ${Math.round(r.c/r.t*100)}%</b></td><td style="text-align:right">${Math.round(r.sec/60)} phút</td></tr>`).join('')}</tbody></table></div>`};

/* ============ EXAM runner ============ */
async function runExam(I,id){
  if(!EXAMS[id])return exam(I);
  const mode=sessionStorage.getItem('xm')||'exam';sessionStorage.removeItem('xm');
  let R=S.run&&S.run.id===id?S.run:null;
  let E;
  if(R&&R.qs){E={id,questions:R.qs}}else{E=await getExam(id);}
  const Q=E.questions;
  if(!Q?.length){app.innerHTML=`<div class="wrap sec"><div class="empty">Đề này chưa có câu hỏi.</div></div>`;return}
  if(!R){R={id,n:Q.length,ans:Q.map(()=>[]),flag:[],cur:0,left:EXAMS[id].min*60,start:Date.now(),mode,checked:[],qs:(id==='mix'||id==='wrong')?Q:null};}
  if(R.mode==='exam'){S.run=R;save()}
  let review=false;
  const total=Q.length;
  app.innerHTML=`<div class="wrap sec" style="padding-top:28px"><div class="row"><a href="#exam" class="small">← Thi thử</a><span class="mute small">/ ${esc(EXAMS[id].t)} · ${R.mode==='exam'?'Chế độ thi':'Chế độ luyện'}</span></div>
    <div class="exwrap"><div id="qv"></div><aside class="side card"><div class="mute small">${R.mode==='exam'&&EXAMS[id].min?'Thời gian còn lại':'Tiến độ'}</div><div class="timer" id="tm"></div><div class="qgrid" id="qg"></div>
    <div class="small mute" style="margin-top:10px"><span class="kbd">←</span> <span class="kbd">→</span> chuyển câu · <span class="kbd">A</span>–<span class="kbd">E</span> chọn · <span class="kbd">F</span> đánh dấu</div>
    <button class="pri" id="sub" style="width:100%;margin-top:14px">${R.mode==='exam'?'Nộp bài':'Kết thúc'}</button></aside></div></div>`;
  const fmt=s=>[Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(v=>String(v).padStart(2,'0')).join(':');
  const tick=()=>{if(R.mode==='exam'&&EXAMS[id].min){R.left=Math.max(0,R.left-1);$('#tm').textContent=fmt(R.left);$('#tm').classList.toggle('warn',R.left<600);if(R.left===0){clearInterval(iv);finish()}if(R.left%10===0)save()}else $('#tm').textContent=`${R.ans.filter(a=>a.length).length} / ${total}`};
  const iv=setInterval(tick,1000);onLeave(()=>{clearInterval(iv);save()});tick();
  const grid=()=>{$('#qg').innerHTML=Q.map((q,i)=>{let c='';if(review){c=isOk(i)?'ok':'no'}else{if(R.ans[i].length)c='a';if(R.mode==='learn'&&R.checked[i])c=isOk(i)?'ok':'no'}return `<button class="${c} ${R.flag[i]?'f':''} ${i===R.cur?'cur':''}" data-i="${i}" aria-label="Câu ${i+1}">${i+1}</button>`}).join('')};
  const isOk=i=>{const a=Q[i].answer,s=R.ans[i];return s.length===a.length&&s.every(x=>a.includes(x))};
  const show=()=>{const i=R.cur,q=Q[i],multi=q.answer.length>1,reveal=review||(R.mode==='learn'&&R.checked[i]),num=lessonNum(I,q.module);
    $('#qv').innerHTML=`<div class="card"><div class="qhead"><span>Câu ${i+1} / ${total}${q.domain?` · Domain ${q.domain}`:''}${multi?` · <b>Chọn ${q.answer.length}</b>`:''}</span><span class="row" style="gap:6px"><button id="vi" class="small" style="min-height:34px">Bản dịch</button><button id="fl" class="small" style="min-height:34px">${R.flag[i]?'Bỏ đánh dấu':'Đánh dấu'}</button></span></div>
      <p style="margin:12px 0 4px;font-size:17px">${md(q.q)}</p><div class="qvi" id="qvi" hidden>${md(q.qVi||'')}</div>
      <div id="ops">${q.options.map((o,j)=>{let c=R.ans[i].includes(j)?'sel':'';if(reveal){c=q.answer.includes(j)?'ok':(R.ans[i].includes(j)?'no':'')}return `<button class="opt ${c}" data-j="${j}"><i>${'ABCDEF'[j]}</i><span>${md(o)}</span></button>`}).join('')}</div>
      ${R.mode==='learn'&&!reveal?`<button class="pri" id="chk" style="margin-top:12px">Kiểm tra</button>`:''}
      ${reveal?`<div class="why"><b>${isOk(i)?'Đúng.':'Sai.'}</b> ${md(q.explain||'')}${q.signal?`<span class="sig">Tín hiệu: ${md(q.signal)}</span>`:''}${num?`<span class="sig"><a href="#m${q.module}">Xem lại Lesson ${num}</a> · <a href="#" id="tonote">Đẩy vào bảng ghi chú</a></span>`:''}</div>`:''}
      <div class="row" style="margin-top:16px"><button id="pv" ${i?'':'disabled'}>← Câu trước</button><span class="spacer"></span><button id="nx" class="${i<total-1?'pri':''}" ${i<total-1?'':'disabled'}>Câu sau →</button></div></div>`;
    grid();
    $('#ops').onclick=e=>{const o=e.target.closest('.opt');if(!o||reveal)return;const j=+o.dataset.j;
      if(multi){const s=R.ans[i];R.ans[i]=s.includes(j)?s.filter(x=>x!==j):[...s,j].slice(-q.answer.length)}else R.ans[i]=[j];
      save();show()};
    $('#chk')?.addEventListener('click',()=>{if(!R.ans[i].length)return toast('Chọn đáp án trước');R.checked[i]=1;mark(i);show()});
    $('#pv').onclick=()=>{R.cur--;show()};$('#nx').onclick=()=>{R.cur++;show()};
    $('#fl').onclick=()=>{R.flag[i]=!R.flag[i];save();show()};
    $('#vi').onclick=()=>{$('#qvi').hidden=!$('#qvi').hidden};
    $('#tonote')?.addEventListener('click',e=>{e.preventDefault();addSticky(`${q.qVi||q.q}\n→ ${q.options[q.answer[0]]}`,`Câu sai · Lesson ${num}`);toast('Đã thêm vào bảng ghi chú')});
  };
  const wkey=(q,i)=>id==='mix'||id==='wrong'?(q.id?`quiz:${q.id}`:null):`${id}:${i}`;
  const mark=i=>{const k=wkey(Q[i],i);if(!k)return;if(isOk(i))delete S.wrong[k];else S.wrong[k]=Date.now();save()};
  const finish=()=>{clearInterval(iv);review=true;
    if(id!=='wrong')Q.forEach((q,i)=>mark(i));
    const by={};Q.forEach((q,i)=>{const d=q.domain||0;by[d]=by[d]||{c:0,t:0};by[d].t++;if(isOk(i))by[d].c++});
    const c=Q.filter((q,i)=>isOk(i)).length;
    const rec={at:Date.now(),c,t:total,by,sec:Math.round((Date.now()-R.start)/1000)};
    (S.exams[id]=S.exams[id]||[]).push(rec);S.run=null;save();
    const pct=c/total;
    $('#qv').innerHTML=`<div class="card"><div class="mute">Kết quả</div><div class="score ${pct>=.75?'pass':'fail'}">${Math.round(pct*100)}%</div><div>${c}/${total} câu đúng · ${Math.round(rec.sec/60)} phút</div>
      <p class="mute small">Đề thật chấm theo thang 100–1000, đỗ từ 750, không quy đổi tuyến tính. Mốc tham khảo khi luyện: ổn định trên 75% là tốt.</p>
      ${Object.entries(by).filter(([d])=>+d).map(([d,v])=>`<div class="hbar"><span>Domain ${d}</span><div class="bar" style="--c:${DOM[d].c}"><i style="width:${v.c/v.t*100}%"></i></div><b>${v.c}/${v.t}</b></div>`).join('')}
      <div class="row" style="margin-top:18px"><button class="pri" id="rv">Xem lại từng câu</button><button id="rw">Chỉ câu sai</button><a class="btn" href="#exam">Về danh sách đề</a></div></div>`;
    $('#sub').textContent='Xem kết quả';grid();
    $('#rv').onclick=()=>{R.cur=0;show()};$('#rw').onclick=()=>{const w=Q.findIndex((q,i)=>!isOk(i));if(w<0)return toast('Không có câu sai');R.cur=w;show()};
  };
  $('#qg').onclick=e=>{const b=e.target.closest('button');if(b){R.cur=+b.dataset.i;show()}};
  $('#sub').onclick=()=>{if(review)return;const un=R.ans.filter(a=>!a.length).length;
    if(R.mode==='exam'&&un&&!$('#sub').dataset.c){$('#sub').dataset.c=1;$('#sub').textContent=`Còn ${un} câu trống. Bấm lần nữa để nộp`;return}finish()};
  const key=e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName))return;
    if(e.key==='ArrowRight'&&R.cur<total-1){R.cur++;show()}else if(e.key==='ArrowLeft'&&R.cur>0){R.cur--;show()}
    else if(/^[a-e]$/i.test(e.key)){const b=$$('#ops .opt')['abcde'.indexOf(e.key.toLowerCase())];b?.click()}
    else if(e.key.toLowerCase()==='f'&&!review){$('#fl')?.click()}};
  document.addEventListener('keydown',key);onLeave(()=>document.removeEventListener('keydown',key));
  show();
}

/* ============ NOTES board ============ */
const LANES={todo:'Cần ôn',doing:'Đang học',done:'Đã nắm'};
const board=()=>S.board||(S.board={todo:[{t:'Route 53 Resolver: inbound vs outbound endpoint',s:'Lesson 3.5',c:0}],doing:[{t:'SCP giới hạn principal trong org; RCP giới hạn ai truy cập resource',s:'Lesson 1.2',c:3}],done:[{t:'SQS FIFO vs Kinesis: nhiều consumer + replay → Kinesis',s:'Lesson 7.1',c:2}]});
function addSticky(t,s){board().todo.unshift({t,s,c:Math.floor(Math.random()*4)});save()}
function notes(I){
  const B=board();let color=0;
  const per=I.modules.filter(m=>S.notes[m.id]?.trim());
  app.innerHTML=`<div class="wrap sec"><h1>Ghi chú</h1><p class="lead">Kéo giấy note giữa các cột (hoặc dùng nút mũi tên trên điện thoại). Bôi đen chữ trong bài học để dán nhanh vào đây.</p>
    <div class="board" id="bd"></div>
    <div class="row" style="margin-top:18px"><button id="exp">Sao chép tất cả (JSON)</button><button id="imp">Nhập từ JSON</button><span class="mute small">Dùng để chuyển ghi chú sang máy khác.</span></div>
    ${per.length?`<h2 style="margin-top:44px">Ghi chú theo bài</h2><div class="grid2" style="margin-top:16px">${per.map(m=>`<a class="card" href="#m${m.id}" style="text-decoration:none;background:var(--y)"><div class="small mute">Lesson ${m.num} · ${esc(m.titleVi||m.title)}</div><div style="white-space:pre-wrap;margin-top:6px">${esc(S.notes[m.id])}</div></a>`).join('')}</div>`:''}</div>`;
  const keys=Object.keys(LANES);
  const paint=()=>{$('#bd').innerHTML=keys.map((k,ki)=>`<div class="lane" data-k="${k}"><h3>${LANES[k]}<span class="mute small">${B[k].length}</span></h3>
    ${B[k].map((n,i)=>`<div class="sticky" draggable="true" data-k="${k}" data-i="${i}" style="background:${STICK[n.c%4]};--rt:${(i%2?1:-1)*(.4+(i%3)*.4)}deg"><button class="x" data-del aria-label="Xoá">×</button><div style="white-space:pre-wrap">${esc(n.t)}</div>${n.s?`<small>${esc(n.s)}</small>`:''}<div class="row" style="gap:4px;margin-top:6px">${ki>0?`<button class="small" data-mv="-1" style="min-height:30px;padding:0 8px;background:transparent">←</button>`:''}${ki<2?`<button class="small" data-mv="1" style="min-height:30px;padding:0 8px;background:transparent">→</button>`:''}</div></div>`).join('')}
    ${k==='todo'?`<form class="addf" id="af"><input type="text" id="na" placeholder="Ghi nhanh…" aria-label="Giấy note mới"><button class="pri">Dán</button><div class="colors">${STICK.map((c,i)=>`<button type="button" data-c="${i}" class="${i===color?'on':''}" style="background:${c}" aria-label="Màu ${i+1}"></button>`).join('')}</div></form>`:''}</div>`).join('')};
  paint();
  const bd=$('#bd');let drag=null;
  bd.addEventListener('dragstart',e=>{const n=e.target.closest('.sticky');if(n){drag=[n.dataset.k,+n.dataset.i];e.dataTransfer.effectAllowed='move'}});
  bd.addEventListener('dragover',e=>{e.preventDefault();$$('.lane',bd).forEach(l=>l.classList.toggle('over',l===e.target.closest('.lane')))});
  bd.addEventListener('drop',e=>{e.preventDefault();const l=e.target.closest('.lane');$$('.lane',bd).forEach(x=>x.classList.remove('over'));if(!l||!drag)return;B[l.dataset.k].push(B[drag[0]].splice(drag[1],1)[0]);drag=null;save();paint()});
  bd.addEventListener('click',e=>{const s=e.target.closest('.sticky');
    if(e.target.closest('[data-del]')&&s){B[s.dataset.k].splice(+s.dataset.i,1);save();paint();return}
    const mv=e.target.closest('[data-mv]');if(mv&&s){const k=s.dataset.k,to=keys[keys.indexOf(k)+ +mv.dataset.mv];B[to].unshift(B[k].splice(+s.dataset.i,1)[0]);save();paint();return}
    const c=e.target.closest('[data-c]');if(c){color=+c.dataset.c;$$('[data-c]',bd).forEach(x=>x.classList.toggle('on',x===c))}});
  bd.addEventListener('submit',e=>{e.preventDefault();const v=$('#na').value.trim();if(!v)return;B.todo.unshift({t:v,s:'',c:color});save();paint();$('#na').focus()});
  $('#exp').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify({board:S.board,notes:S.notes},null,1));toast('Đã sao chép')}catch(e){toast('Trình duyệt chặn sao chép')}};
  $('#imp').onclick=()=>{const box=document.createElement('div');box.className='card';box.style.marginTop='14px';box.innerHTML='<textarea id="ij" placeholder="Dán JSON đã sao chép vào đây"></textarea><div class="row" style="margin-top:8px"><button class="pri" id="ido">Nhập</button></div>';$('#imp').closest('.row').after(box);
    $('#ido').onclick=()=>{try{const j=JSON.parse($('#ij').value);if(j.board){moveBoard(I,j.board);S.board=j.board}if(j.notes)Object.assign(S.notes,moveNotes(I,j.notes));save();notes(I);toast('Đã nhập')}catch(e){toast('JSON không hợp lệ')}}};
}

/* ============ search ============ */
const dlg=$('#sdlg'),sq=$('#sq'),sres=$('#sres');let sel=0;
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').toLowerCase();
const openS=()=>{dlg.classList.add('on');sq.value='';doS();sq.focus()};
const closeS=()=>dlg.classList.remove('on');
const doS=async()=>{const I=await getIdx();const q=norm(sq.value.trim());let r=[];
  if(!q){r=I.modules.slice(0,8).map(m=>({h:`#m${m.id}`,t:`Lesson ${m.num} · ${m.titleVi||m.title}`,s:chapterLabel(I.chapters.find(c=>c.id===m.chapter)),ic:m.services[0]}))}
  else{const ws=q.split(/\s+/);const hit=t=>ws.every(w=>norm(t).includes(w));
    I.modules.forEach(m=>{if(hit(`Lesson ${m.num} ${m.title} ${m.titleVi} ${m.services.join(' ')}`))r.push({h:`#m${m.id}`,t:`Lesson ${m.num} · ${m.titleVi||m.title}`,s:chapterLabel(I.chapters.find(c=>c.id===m.chapter)),ic:m.services[0]})});
    I.search.forEach(x=>{if(r.length<40&&hit(`${x.h} ${x.t}`)){const m=I.modules.find(y=>y.id===x.m);r.push({h:`#m${x.m}`,t:x.h,s:`Lesson ${m.num} · ${m.titleVi||m.title}`,ic:m.services[0],sec:x.s})}});
    I.cards.forEach(c=>{if(r.length<50&&hit(`${c.q} ${c.a}`))r.push({h:'#cards',t:c.q.replace(/[*=`]/g,''),s:`Flashcard · Lesson ${lessonNum(I,c.m)}`,ic:null,cf:'m'+c.m})})}
  sel=0;sres.innerHTML=r.length?r.slice(0,50).map((x,i)=>`<a href="${x.h}" data-sec="${x.sec??''}" data-cf="${x.cf||''}" class="${i?'':'on'}">${x.ic?ico(x.ic,'sm'):'<span class="aws sm"></span>'}<span>${esc(x.t)}<small>${esc(x.s)}</small></span></a>`).join(''):'<div class="empty">Không tìm thấy.</div>'};
let st;sq.addEventListener('input',()=>{clearTimeout(st);st=setTimeout(doS,80)});
sres.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;if(a.dataset.cf)sessionStorage.setItem('cf',a.dataset.cf);goSec(a);closeS()});
const goSec=a=>{const s=a.dataset.sec;if(s!==''){const target=a.getAttribute('href');if(location.hash===target){setTimeout(()=>document.getElementById('s'+s)?.scrollIntoView({behavior:'smooth'}),50)}else{const once=()=>{removeEventListener('hashchange',once);setTimeout(()=>document.getElementById('s'+s)?.scrollIntoView(),400)};addEventListener('hashchange',once)}}};
sq.addEventListener('keydown',e=>{const as=$$('a',sres);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,Math.min(as.length-1,sel+(e.key==='ArrowDown'?1:-1)));as.forEach((a,i)=>a.classList.toggle('on',i===sel));as[sel]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'&&as[sel]){if(as[sel].dataset.cf)sessionStorage.setItem('cf',as[sel].dataset.cf);goSec(as[sel]);location.hash=as[sel].getAttribute('href');closeS()}if(e.key==='Escape')closeS()});
dlg.addEventListener('click',e=>{if(e.target===dlg)closeS()});
$('#sbtn').onclick=openS;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openS()}else if(e.key==='/'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)){e.preventDefault();openS()}else if(e.key==='Escape')closeS()});

/* ============ chrome ============ */
$('#mbtn').onclick=()=>$('#links').classList.toggle('open');
$('#tbtn').onclick=()=>{const r=document.documentElement;const cur=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');const n=cur==='dark'?'light':'dark';r.dataset.theme=n;try{localStorage.setItem('sapc03-theme',n)}catch(e){}};
route();
}
