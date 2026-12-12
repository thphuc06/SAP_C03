/* Markdown stays the source of truth. Parsing and rendering also run in Node. */
(function(){
'use strict';
const colors='gray brown orange yellow green blue purple pink red'.split(' ');
const icons=['💡','⚠️','✅','❗','📌','🔥','📝'];
const aliases={note:['📝','blue'],tip:['💡','green'],important:['📌','purple'],warning:['⚠️','yellow'],caution:['❗','red']};
const languages='text bash json yaml python javascript sql'.split(' ');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validURL=u=>/^(?:https:\/\/|#)[^\s<>"'()]+$/.test(u);
const tint=b=>(colors.includes(b.color)?' nc-'+b.color:'')+(colors.includes(b.bg)?' nb-'+b.bg:'');
const block=(type='text',text='',indent=0)=>({type,text,indent,checked:false,open:false,icon:'💡',lang:'text',color:'',bg:''});
const prefixes={text:'',h1:'# ',h2:'## ',h3:'### ',bullet:'- ',number:'1. ',quote:'> ',divider:'---'};
function encode(b){
  let p=prefixes[b.type];
  if(b.type==='toggle')p=b.open?'▾ ':'▸ ';
  if(b.type==='todo')p=b.checked?'- [x] ':'- [ ] ';
  if(b.type==='callout')p='> [!'+b.icon+' '+(b.bg||'yellow')+'] ';
  const suffix=(b.color?' {color='+b.color+'}':'')+(b.bg&&b.type!=='callout'?' {bg='+b.bg+'}':'');
  const pad='  '.repeat(b.indent);
  if(b.type==='code'){
    const fence='`'.repeat(Math.max(3,...Array.from(b.text.matchAll(/^[ \t]*(`+)/gm),m=>m[1].length+1)));
    return pad+fence+b.lang+suffix+'\n'+b.text+'\n'+pad+fence;
  }
  // Two trailing spaces are Markdown hard breaks inside one block.
  const [first,...rest]=b.text.split('\n');
  return [pad+p+first+suffix,...rest].join('  \n');
}
function parse(md){
  const lines=String(md??'').split('\n'),out=[];
  for(let i=0;i<lines.length;i++){
    const start=i,b=block();b.id=i+1;
    let line=lines[i].replace(/\r$/,'');
    b.indent=Math.min(3,Math.floor(line.match(/^ */)[0].length/2));
    line=line.slice(b.indent*2);
    let m,hardBreak=line.endsWith('  ')&&i+1<lines.length;
    if(hardBreak)line=line.slice(0,-2);
    while((m=line.match(/ ?\{(color|bg)=(\w+)\}$/))&&colors.includes(m[2])&&!b[m[1]]){
      // A background immediately following [text] belongs to the inline span.
      if(m[1]==='bg'&&m[0][0]==='{'&&/\[[^\]]+\]$/.test(line.slice(0,m.index)))break;
      b[m[1]]=m[2];line=line.slice(0,m.index);
    }
    if((m=line.match(/^(`{3,})([^\s`]*)\s*$/))){
      b.type='code';b.lang=m[2]||'text';
      const code=[];
      while(++i<lines.length&&lines[i].trim()!==m[1])code.push(lines[i].replace(/\r$/,''));
      b.text=code.join('\n');
    }else{
      if((m=line.match(/^> \[!([^\]]+)\] ?/))&&
        (Object.hasOwn(aliases,m[1].toLowerCase())||(icons.includes(m[1].split(' ')[0])&&colors.includes(m[1].split(' ')[1])&&m[1].split(' ').length===2))){
        b.type='callout';[b.icon,b.bg]=aliases[m[1].toLowerCase()]||m[1].split(' ');line=line.slice(m[0].length);
      }else if((m=line.match(/^(- \[([ xX])\]|#{1,4}|[-*+•]|\d+[.)]|▸|▾|>)\s/))){
        const x=m[1];b.type=m[2]?'todo':x[0]==='#'?'h'+Math.min(3,x.length):/^\d/.test(x)?'number':x==='>'?'quote':/^▸|▾/.test(x)?'toggle':'bullet';
        b.open=x==='▾';b.checked=!!m[2]?.trim();line=line.slice(m[0].length);
      }else if(line==='---'){b.type='divider';line=''}
      while(hardBreak){
        const next=lines[++i].replace(/\r$/,'');
        hardBreak=next.endsWith('  ')&&i+1<lines.length;
        line+='\n'+(hardBreak?next.slice(0,-2):next);
      }
      b.text=line;
    }
    // Keep legacy spelling, whitespace, aliases and unknown syntax until this block changes.
    Object.defineProperties(b,{source:{value:lines.slice(start,i+1).join('\n')},canonical:{value:encode(b)}});
    out.push(b);
  }
  return out;
}
const serialize=blocks=>blocks.map(b=>{const s=encode(b);return s===b.canonical?b.source:s}).join('\n');
const marks={'**':'b','*':'i','++':'u','~~':'s','`':'code','==':'mark'};
function inline(s,depth=0){
  if(depth>10)return esc(s);
  // A single * only opens italics at a word start and closes at a word end, so wildcards such as
  // "iam:*" or "Action * and Resource *" in lesson text stay literal.
  const re=/(`|\*\*|\+\+|~~|==)([^\n]+?)\1|(?<![\w*:])\*(?=[^\s*])([^\n]*?[^\s*])\*(?![\w*])|\[([^\]\n]+)\](?:\(([^)\n]+)\)|\{([a-z]+)?(?: ?bg=([a-z]+))?\})/g;
  let html='',at=0;
  for(const m of s.matchAll(re)){
    const [raw,mark,body,em,label,url,color,bg]=m;
    html+=esc(s.slice(at,m.index));at=m.index+raw.length;
    if(em!==undefined){
      html+='<i>'+inline(em,depth+1)+'</i>';
    }else if(mark){
      const tag=marks[mark];
      html+='<'+tag+'>'+(tag==='code'?esc(body):inline(body,depth+1))+'</'+tag+'>';
    }else if(url&&validURL(url)){
      html+='<a href="'+esc(url)+'"'+(url.startsWith('#')?'':' target="_blank" rel="noopener"')+'>'+inline(label,depth+1)+'</a>';
    }else if((color||bg)&&(!color||colors.includes(color))&&(!bg||colors.includes(bg))){
      html+='<span class="'+tint({color,bg}).trim()+'">'+inline(label,depth+1)+'</span>';
    }else html+=esc(raw);
  }
  return html+esc(s.slice(at));
}
const isList=b=>['bullet','number','todo'].includes(b.type);
function toHTML(md){
  const blocks=parse(md);
  let i=0;
  const table=b=>b?.type==='text'&&/^\s*\|.*\|\s*$/.test(b.text);
  function render(parent){
    let html='';
    while(i<blocks.length&&blocks[i].indent>parent){
      const b=blocks[i++],d=b.indent,t=inline(b.text).replace(/\n/g,'<br>');
      const attr=' class="ne-'+b.type+tint(b)+'"';
      if(table(b)){
        const rows=[b.text];while(table(blocks[i]))rows.push(blocks[i++].text);
        html+='<div class="tbl"><table>'+rows.filter(r=>!/^\s*\|[\s:|-]+\|\s*$/.test(r)).map((r,k)=>{
          const tag=k?'td':'th';return '<tr>'+r.trim().slice(1,-1).split('|').map(c=>'<'+tag+'>'+inline(c.trim())+'</'+tag+'>').join('')+'</tr>';
        }).join('')+'</table></div>';
      }else if(b.type==='toggle')html+='<details'+attr+(b.open?' open':'')+'><summary>'+t+'</summary>'+render(d)+'</details>';
      else if(b.type==='code')html+='<pre'+attr+'><code>'+esc(b.text)+'</code></pre>';
      else if(b.type==='divider')html+='<hr'+attr+'>';
      else if(b.type==='todo')html+='<div'+attr+'><input type="checkbox" disabled'+(b.checked?' checked':'')+'> <span>'+t+'</span></div>';
      else if(isList(b)){
        const tag=b.type==='bullet'?'ul':'ol';
        let item=b;html+='<'+tag+'>';
        for(;;){
          html+='<li class="'+tint(item)+'">'+inline(item.text).replace(/\n/g,'<br>')+render(d)+'</li>';
          if(blocks[i]?.type!==b.type||blocks[i].indent!==d)break;
          item=blocks[i++];
        }
        html+='</'+tag+'>';
      }else if(b.type==='text'){
        if(!b.text.trim())continue;
        let p=t;
        while(blocks[i]?.type==='text'&&blocks[i].indent===d&&blocks[i].text.trim()&&!table(blocks[i])&&tint(blocks[i])===tint(b))p+='<br>'+inline(blocks[i++].text).replace(/\n/g,'<br>');
        html+='<p'+attr+'>'+p+'</p>';
      }else{
        const tag={h1:'h3',h2:'h4',h3:'h5',quote:'blockquote',callout:'div'}[b.type];
        html+='<'+tag+attr+'>'+(b.type==='callout'?b.icon+' ':'')+t+'</'+tag+'>';
      }
    }
    return html;
  }
  return render(-1);
}
const types={
  text:['¶','Text',''],h1:['H1','Heading 1','#'],h2:['H2','Heading 2','##'],h3:['H3','Heading 3','###'],
  todo:['☑','To-do','[]'],bullet:['•','Bulleted list','-'],number:['1.','Numbered list','1.'],
  toggle:['▸','Toggle','>'],quote:['❝','Quote','"'],callout:['💡','Callout',''],code:['<>','Code','```'],divider:['―','Divider','---']
};
const shortcuts=Object.fromEntries(Object.entries(types).filter(([,v])=>v[2]).map(([k,v])=>[v[2],k]));
shortcuts['*']=shortcuts['+']='bullet';
const choices=Object.entries(types).map(([k,[icon,label,hint]])=>[k,label,icon,hint]);
const palette=['','bg'].flatMap(group=>['default',...colors].map(c=>[group+':'+c,c+(group?' background':''),'A']));
const marker=Object.fromEntries(Object.entries(marks).map(([m,t])=>[t.toUpperCase(),m]));
// Recover only supported inline formatting from the editable DOM.
function markdown(node){
  if(node.nodeType===3)return node.data.replace(/\u00a0/g,' ');
  const s=Array.from(node.childNodes,markdown).join('');
  if(!s)return '';
  const m=marker[node.nodeName];
  if(m)return m+s+m;
  if(node.nodeName==='A'&&validURL(node.getAttribute('href')))return '['+s+']('+node.getAttribute('href')+')';
  if(node.nodeName==='SPAN'){
    const c=colors.find(x=>node.classList.contains('nc-'+x)),bg=colors.find(x=>node.classList.contains('nb-'+x));
    if(c||bg)return '['+s+']{'+[c,bg&&'bg='+bg].filter(Boolean).join(' ')+'}';
  }
  return s;
}
function mount(root,{value='',onChange,placeholder="Write your notes… Type '/' for commands"}={}){
  const controller=new AbortController();
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:controller.signal});
  let blocks=parse(value),i=0,last='bg:yellow',popup,drag,typing,previous=value,pending;
  const past=[],future=[],menu=document.createElement('div');
  menu.className='ne-menu';menu.hidden=true;document.body.append(menu);
  root.classList.add('ne-root');
  const row=j=>root.querySelector('[data-index="'+j+'"]');
  const field=j=>row(j)?.querySelector('.ne-field');
  const index=el=>Number(el.closest('[data-index]')?.dataset.index);
  function caret(j,pos=Infinity){
    const el=field(j);if(!el)return;
    i=j;el.focus({preventScroll:true});
    const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    let n;
    while((n=walk.nextNode())){
      if(pos<=n.length){
        if(pos===n.length&&n.parentNode!==el&&!n.nextSibling){
          let end=n;while(end.parentNode!==el&&!end.nextSibling)end=end.parentNode;
          getSelection().collapse(end.parentNode,Array.prototype.indexOf.call(end.parentNode.childNodes,end)+1);
        }else getSelection().collapse(n,pos);
        break;
      }
      pos-=n.length;
    }
    if(!n)getSelection().collapse(el,el.childNodes.length);
    el.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function selection(){
    const el=field(i),sel=getSelection();
    if(!el||!sel.rangeCount)return;
    const r=sel.getRangeAt(0);
    if(!el.contains(r.commonAncestorContainer))return;
    const left=r.cloneRange(),right=r.cloneRange();
    left.selectNodeContents(el);left.setEnd(r.startContainer,r.startOffset);
    right.selectNodeContents(el);right.setStart(r.endContainer,r.endOffset);
    // cloneContents omits ancestors shared by both endpoints, e.g. a selected bold word.
    let fragment=r.cloneContents();
    let parent=r.commonAncestorContainer;
    if(parent.nodeType===3)parent=parent.parentNode;
    while(parent!==el){
      const wrapper=parent.cloneNode(false);
      wrapper.append(fragment);fragment=wrapper;parent=parent.parentNode;
    }
    return {pos:left.toString().length,before:markdown(left.cloneContents()),after:markdown(right.cloneContents()),
      middle:markdown(fragment),text:r.toString(),rect:r.getBoundingClientRect()};
  }
  function close(){popup=null;menu.hidden=true;menu.replaceChildren()}
  function empty(){
    root.classList.toggle('ne-empty',!serialize(blocks).trim());
    const first=field(0);if(first)first.dataset.placeholder=root.classList.contains('ne-empty')?placeholder:"Type '/' for commands";
  }
  function draw(){
    close();
    let hidden=4;
    const counts=[0,0,0,0];
    root.innerHTML=blocks.map((b,j)=>{
      if(b.indent>hidden)return '';
      hidden=b.type==='toggle'&&!b.open?b.indent:4;
      counts.fill(0,b.indent+1);
      if(b.type!=='number')counts[b.indent]=0;
      const control=(act,label,s,more='')=>'<button type="button" data-act="'+act+'" aria-label="'+label+'" '+more+'>'+s+'</button>';
      const lead=b.type==='todo'?'<input type="checkbox" aria-label="Done" '+(b.checked?'checked':'')+'>':
        b.type==='toggle'?control('toggle','Toggle children','▸','aria-expanded="'+b.open+'"'):
        b.type==='callout'?control('emoji','Change emoji',b.icon):
        b.type==='bullet'?'•':b.type==='number'?++counts[b.indent]+'.':'';
      const code=b.type==='code';
      const tools=code?'<div class="ne-tools"><select aria-label="Code language">'+[...new Set([...languages,b.lang])].map(l=>'<option '+(l===b.lang?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>'+control('copy','Copy code','Copy')+'</div>':'';
      return '<div data-index="'+j+'" class="ne-row ne-'+b.type+tint(b)+(b.checked?' checked':'')+'" style="--depth:'+b.indent+'">'+
        '<div class="ne-grip">'+control('add','Insert block','+')+control('handle','Block actions','⋮⋮')+'</div>'+tools+lead+
        '<div class="ne-field" contenteditable="true" role="textbox" aria-multiline="true" aria-label="'+types[b.type][1]+'" data-placeholder="Type \'/\' for commands">'+(code?esc(b.text):inline(b.text))+(b.text.endsWith('\n')?'<br>':'')+'</div></div>';
    }).join('');
    empty();
  }
  const snapshot=()=>({md:serialize(blocks),i,pos:selection()?.pos});
  function record(group=false){
    if(!group||!typing){past.push(snapshot());if(past.length>150)past.shift()}
    clearTimeout(typing);typing=group?setTimeout(()=>typing=null,400):null;
    future.length=0;
  }
  function publish(){
    const md=serialize(blocks);if(md!==previous){previous=md;onChange?.(md)}
    empty();
  }
  function refresh(j=i,pos=Infinity){
    draw();while(j>0&&!field(j))j--;
    caret(j,pos);publish();
  }
  function undo(from,to){
    if(!from.length)return;
    clearTimeout(typing);typing=null;to.push(snapshot());
    const s=from.pop();blocks=parse(s.md);refresh(Math.min(s.i,blocks.length-1),s.pos);
  }
  function end(j){
    let k=j+1;while(k<blocks.length&&blocks[k].indent>blocks[j].indent)k++;return k;
  }
  function insert(j,indent=blocks[i].indent){
    blocks.splice(j,0,block('text','',indent));refresh(j,0);
  }
  function turn(type){
    const b=blocks[i];b.type=type;b.checked=false;
    if(type==='callout'&&!b.bg)b.bg='yellow';
    if(type==='toggle')b.open=true;
    if(type==='divider'){
      const text=b.text;b.text='';blocks.splice(i+1,0,block('text',text,b.indent));refresh(i+1);return;
    }
    refresh();
  }
  function move(j){
    const stop=end(i);if(j>=i&&j<=stop)return;
    record();const part=blocks.splice(i,stop-i);if(j>i)j-=part.length;
    blocks.splice(j,0,...part);refresh(j);
  }
  function position(rect,above){
    const w=menu.offsetWidth,h=menu.offsetHeight;
    menu.style.left=Math.max(6,Math.min(innerWidth-w-6,rect.left))+'px';
    menu.style.top=Math.max(6,Math.min(innerHeight-h-6,(above||rect.bottom+6+h>innerHeight)&&rect.top>h+6?rect.top-h-6:rect.bottom+6))+'px';
  }
  function show(kind,items,s=selection(),anchor){
    const rect=anchor||s?.rect;
    const point=rect?.height?rect:field(i).getBoundingClientRect();
    popup={kind,items,s,point,active:0};
    menu.hidden=false;menu.classList.toggle('ne-bar',kind==='toolbar');
    menu.innerHTML=items.map(([key,label,icon,hint],j)=>{
      const [group,c]=key.split(':');
      const cls=c?tint({[group||'color']:c}):'';
      const heading=kind==='palette'&&c==='default'?'<strong>'+(group?'Background':'Text colour')+'</strong>':'';
      return heading+'<button type="button" data-choice="'+j+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+
        (icon?'<b class="'+cls+'">'+esc(icon)+'</b>':'')+(kind==='toolbar'&&icon?'':esc(label))+(hint?'<small>'+esc(hint)+'</small>':'')+'</button>';
    }).join('');
    menu.scrollTop=0;
    if(kind!=='toolbar')menu.querySelector('button')?.classList.add('active');
    position(point,kind==='toolbar');
  }
  function slash(s,forced=false){
    const match=s?.before.match(/(?:^|\s)\/([\w -]*)$/);
    if(!match&&!forced)return close();
    const q=(match?.[1]||'').toLowerCase().replace(/[- ]/g,'');
    const items=[...choices,...palette].filter(([k,l])=>!q||k===q||l.toLowerCase().replace(/[- ]/g,'').includes(q));
    if(!items.length)return close();
    show('slash',items,{...s,cut:match?match[1].length+1:0});
  }
  function actions(anchor){
    show('block',[['types','Turn into ▸'],['palette','Colour ▸'],['duplicate','Duplicate'],['up','Move up'],['down','Move down'],['delete','Delete']],null,anchor);
  }
  function replace(s,text,pos){
    blocks[i].text=s.before+text+s.after;
    refresh(i,pos??s.pos+text.length);
  }
  function format(key,s){
    if(!s?.text&&key!=='link'){
      pending=pending?.key===key?null:{i,pos:s?.pos,key};
      return;
    }
    if(key==='link'){
      show('link',[],s);menu.innerHTML='<form><input aria-label="Link URL" placeholder="https://… or #m…" required><button>Apply</button></form>';
      const input=menu.querySelector('input');position(popup.point,true);input.focus();
      input.oninput=()=>input.setCustomValidity('');
      menu.firstChild.onsubmit=e=>{
        e.preventDefault();const url=input.value.trim();
        if(!validURL(url)){input.setCustomValidity('Use https:// or a # link');input.reportValidity();return}
        record();replace(s,'['+(s.middle||url)+']('+url+')',s.pos+(s.text||url).length);
      };return;
    }
    record();
    const [group,c]=key.split(':');
    let text=s.middle;
    if(c){
      last=key;
      const old=text.match(/^\[([^\]]+)\]\{([^}]+)\}$/);
      const parts=(old?old[2].split(' '):[]).filter(x=>x.startsWith('bg=')!==!!group);
      if(c!=='default')parts.push((group?'bg=':'')+c);
      text=old?old[1]:text;
      if(parts.length)text='['+text+']{'+parts.sort((a,b)=>a.includes('=')-b.includes('=')).join(' ')+'}';
    }else if(key==='clear')text=s.text;
    else text=text.startsWith(key)&&text.endsWith(key)?text.slice(key.length,-key.length):key+text+key;
    replace(s,text,s.pos+s.text.length);
  }
  function choose(j){
    const {kind,items,s,point}=popup,key=items[j][0];close();
    if(key==='types'||key==='palette')return show(key,key==='types'?choices:palette,s,point);
    if(kind==='toolbar'||(kind==='palette'&&s?.text))return format(key,s);
    if(key==='up'){let n=i-1;while(n>0&&blocks[n].indent>blocks[i].indent)n--;if(n>=0)move(n);return}
    if(key==='down'){const n=end(i);if(n<blocks.length)move(end(n));return}
    record();const b=blocks[i];
    if(kind==='slash')b.text=s.before.slice(0,s.before.length-s.cut)+s.after;
    if(Object.hasOwn(types,key))return turn(key);
    if(key==='duplicate'){
      const n=end(i);blocks.splice(n,0,...parse(serialize(blocks.slice(i,n))));return refresh(n);
    }
    if(key==='delete'){blocks.splice(i,end(i)-i);if(!blocks.length)blocks.push(block());return refresh(Math.min(i,blocks.length-1))}
    const [group,c]=key.split(':');last=key;
    if(!group&&c==='default')b.bg='';
    b[group||'color']=c==='default'?'':c;
    refresh();
  }
  listen(menu,'mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
  listen(menu,'click',e=>{const btn=e.target.closest('[data-choice]');if(btn)choose(+btn.dataset.choice)});
  listen(document,'pointerdown',e=>{if(!menu.contains(e.target))close()});
  listen(document,'selectionchange',()=>{
    if(popup&&popup.kind!=='toolbar')return;
    const s=selection();
    if(!s?.text||blocks[i].type==='code'){if(popup)close();return}
    show('toolbar',[['types','Turn into ▾'],['**','Bold','B'],['*','Italic','I'],['++','Underline','U'],['~~','Strike','S'],['`','Code','<>'],['link','Link','🔗'],['palette','Colour','A▾'],['clear','Clear formatting','Tx']],s);
  });
  listen(root,'focusin',e=>{i=index(e.target);pending=null});
  listen(root,'click',async e=>{
    if(e.target.closest('a'))e.preventDefault();
    const btn=e.target.closest('button');if(!btn)return;
    i=index(btn);const b=blocks[i],a=btn.dataset.act;
    if(a==='handle'){
      if(drag?.moved)return;
      return actions(btn.getBoundingClientRect());
    }
    if(a==='copy'){
      try{await navigator.clipboard.writeText(b.text);btn.textContent='Copied'}catch{btn.textContent='Copy failed'}
      return;
    }
    record();
    if(a==='add'){insert(end(i));slash(selection(),true);return}
    if(a==='toggle')b.open=!b.open;
    if(a==='emoji')b.icon=icons[(icons.indexOf(b.icon)+1)%icons.length];
    refresh();
  });
  listen(root,'change',e=>{
    if(!e.target.matches('input,select'))return;
    i=index(e.target);record();
    if(e.target.matches('select'))blocks[i].lang=e.target.value;
    else blocks[i].checked=e.target.checked;
    refresh();
  });
  listen(root,'pointerdown',e=>{
    if(e.target.dataset.act!=='handle')return;
    i=index(e.target);drag={y:e.clientY};e.target.setPointerCapture(e.pointerId);
  });
  listen(root,'pointermove',e=>{
    if(!drag||!e.buttons||Math.abs(e.clientY-drag.y)<4)return;
    drag.moved=true;drag.line?.classList.remove('ne-drop','ne-end');
    const rows=[...root.children],next=rows.find(el=>{const r=el.getBoundingClientRect();return e.clientY<r.top+r.height/2});
    drag.line=next||rows.at(-1);drag.line.classList.add(next?'ne-drop':'ne-end');drag.to=next?index(next):blocks.length;
  });
  listen(root,'pointerup',()=>{if(drag?.moved){drag.line.classList.remove('ne-drop','ne-end');move(drag.to)}drag=null});
  listen(root,'pointercancel',()=>{drag?.line?.classList.remove('ne-drop','ne-end');drag=null});
  listen(root,'drop',e=>e.preventDefault());
  listen(root,'paste',e=>{
    if(!e.target.isContentEditable)return;
    e.preventDefault();const s=selection();if(!s)return;
    const text=e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');if(!text)return;
    record();const b=blocks[i];
    if(!text.includes('\n')||b.type==='code')return replace(s,text);
    const added=parse(text);
    if(s.before)added.unshift({...b,text:s.before});
    if(s.after)added.push(block('text',s.after,b.indent));
    blocks.splice(i,1,...added);refresh(i+added.length-1);
  });
  listen(root,'beforeinput',e=>{
    // Chromium otherwise extends the previous inline mark at its right edge.
    // Block shortcuts ("## ", "- ", "[] "…) also arrive here, because phone keyboards and some IMEs
    // send no keydown for Space.
    if(e.inputType==='insertText'&&e.data===' '&&!e.isComposing&&blocks[i]?.type==='text'){
      const s=selection();
      if(s&&!s.text&&Object.hasOwn(shortcuts,s.before)){
        e.preventDefault();record();blocks[i].text=s.after;turn(shortcuts[s.before]);return;
      }
    }
    if(e.inputType==='insertText'&&e.data&&!e.isComposing){
      const sel=getSelection(),el=field(i);
      if(pending){
        const s=selection(),p=pending;pending=null;
        if(s&&p.i===i&&p.pos===s.pos&&!s.text){
          e.preventDefault();
          format(p.key,{...s,middle:e.data,text:e.data});
          const last=getSelection();
          if(last.anchorNode===field(i)){
            const mark=last.anchorNode.childNodes[last.anchorOffset-1];
            if(mark?.nodeType===1)last.collapse(mark,mark.childNodes.length);
          }
          return;
        }
      }
      if(sel.isCollapsed&&sel.anchorNode===el&&el.childNodes[sel.anchorOffset-1]?.nodeType===1){
        e.preventDefault();
        const text=document.createTextNode(e.data);
        sel.getRangeAt(0).insertNode(text);sel.collapse(text,text.length);
        el.dispatchEvent(new InputEvent('input',{bubbles:true,data:e.data}));
        return;
      }
    }
    if(e.inputType.startsWith('history')||e.inputType.startsWith('format')||e.inputType==='insertFromDrop'){
      e.preventDefault();
      if(e.inputType==='historyUndo')undo(past,future);
      if(e.inputType==='historyRedo')undo(future,past);
    }
  });
  listen(root,'input',e=>{
    if(!e.target.isContentEditable)return;
    const el=field(i),b=blocks[i],s=selection();
    record(true);b.text=markdown(el);
    if(b.type==='divider'&&b.text){b.type='text';return refresh(i,s?.pos)}
    if(!el.textContent)el.replaceChildren();
    publish();
    if(e.isComposing||b.type==='code'||!s)return;
    if(/[*+`~=})]$/.test(s.before)){
      const tmp=document.createElement('div');tmp.innerHTML=inline(b.text);
      if(tmp.textContent.length<el.textContent.length)return refresh(i,s.pos+tmp.textContent.length-el.textContent.length);
    }
    slash(s);
  });
  function keydown(e){
    if(e.isComposing)return;
    const key=e.key,k=key.toLowerCase(),cmd=e.ctrlKey||e.metaKey;
    const stop=()=>{e.preventDefault();e.stopPropagation()};
    if(popup&&key==='Escape'){stop();const s=popup.s;close();caret(i,s?.pos);return}
    if(popup&&popup.items.length&&popup.kind!=='toolbar'){
      if(key==='Enter'){stop();choose(popup.active);return}
      if(['ArrowDown','ArrowUp'].includes(key)){
        stop();const n=popup.items.length;
        popup.active=(popup.active+(key==='ArrowUp'?-1:1)+n)%n;
        menu.querySelector('.active')?.classList.remove('active');
        const btn=menu.querySelectorAll('button')[popup.active];btn.classList.add('active');btn.scrollIntoView({block:'nearest'});return;
      }
    }
    if(!e.target.isContentEditable)return;
    const b=blocks[i],s=selection(),code=b.type==='code';
    if(!s)return;
    if(cmd){
      if(k==='z'){stop();return e.shiftKey?undo(future,past):undo(past,future)}
      if(k==='/'){stop();return actions(s.rect)}
      if(e.altKey&&/^[0-8]$/.test(k)){stop();record();return turn(choices[+k][0])}
      const mark=(e.shiftKey?{s:'~~',h:last}:{b:'**',i:'*',u:'++',e:'`',k:'link'})[k];
      if(mark){stop();if(!code)format(mark,s);return}
    }
    if(code&&((cmd&&key==='Enter')||key==='Escape')){
      stop();if(field(i+1))return caret(i+1,0);
      record();return insert(i+1);
    }
    if((key===' '||key==='Enter'&&s.before==='---')&&b.type==='text'&&Object.hasOwn(shortcuts,s.before)){
      stop();record();b.text=s.after;return turn(shortcuts[s.before]);
    }
    if(key==='Enter'){
      stop();record();
      if(code||e.shiftKey)return replace(s,'\n');
      if(isList(b)&&!b.text)return turn('text');
      b.text=s.before;
      const child=b.type==='toggle'&&b.open;
      blocks.splice(i+1,0,block(isList(b)?b.type:'text',s.after,Math.min(3,b.indent+Number(child))));
      return refresh(i+1,0);
    }
    if(key==='Tab'){
      if(code){stop();record();return replace(s,'  ')}
      if(isList(b)||b.indent||blocks[i-1]?.type==='toggle'||blocks[i-1]?.indent>b.indent){
        stop();record();b.indent=Math.min(3,Math.max(0,b.indent+(e.shiftKey?-1:1)));
        if(blocks[i-1]?.type==='toggle'&&b.indent>blocks[i-1].indent)blocks[i-1].open=true;
        refresh(i,s.pos);
      }
      return;
    }
    if(key==='Backspace'&&!s.pos&&!s.text&&!code){
      stop();record();
      if(b.type!=='text')return turn('text');
      if(b.indent){b.indent--;return refresh(i,0)}
      if(i){
        const j=index(row(i).previousElementSibling),p=blocks[j],pos=field(j).textContent.length;
        if(p.type==='divider')blocks.splice(j,1);
        else {p.text+=b.text;blocks.splice(i,1)}
        refresh(j,pos);
      }
    }
    if(!e.shiftKey&&(key==='ArrowUp'||key==='ArrowDown')){
      const up=key==='ArrowUp',el=field(i),rect=el.getBoundingClientRect(),line=parseFloat(getComputedStyle(el).lineHeight);
      const next=up?row(i).previousElementSibling:row(i).nextElementSibling;
      if(next&&(!el.textContent||(up?s.rect.top-rect.top:rect.bottom-s.rect.bottom)<line)){
        stop();caret(index(next),up?Infinity:0);
      }
    }
  }
  listen(root,'keydown',keydown);listen(menu,'keydown',keydown);
  draw();
  return {dismiss:close,get:()=>serialize(blocks),set(md){blocks=parse(md);previous=md;i=0;past.length=future.length=0;clearTimeout(typing);typing=null;draw()},
    focus:()=>caret(i),destroy(){clearTimeout(typing);controller.abort();menu.remove();root.replaceChildren();root.classList.remove('ne-root','ne-empty')}};
}
const api={parse,serialize,toHTML,inline,mount};
if(typeof window!=='undefined')window.NoteEditor=api;
if(typeof module!=='undefined')module.exports=api;
})();
