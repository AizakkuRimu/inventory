/* Template Link Generator: paste any text, add the hyperlinks used in the loaded templates. Nothing is stored. */
(()=>{
const st=document.createElement('style');st.textContent=`
#lg{display:none;flex:1;min-height:0;overflow-y:auto;padding:22px 28px 40px}
body.lg-mode main{display:none}body.lg-mode #lg{display:block}
body.lg-mode .inv-only,body.lg-mode #menu{display:none!important}
.lg-in{max-width:980px;margin:0 auto}
.lg-in h2{margin:0 0 6px;font:600 22px var(--serif);color:var(--sand)}
.lg-in p{margin:0 0 10px;color:var(--beige2);font-size:14px}
.lg-box{min-height:42vh;max-height:60vh;overflow:auto;padding:14px 16px;font:16px/1.55 var(--serif);outline:0;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}
.lg-box:empty::before{content:attr(data-ph);color:var(--beige2);pointer-events:none}
.lg-box a{color:var(--sand);text-decoration:underline}
.lg-box p{margin:0 0 .8em;color:inherit;font-size:inherit}
.lg-src{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:8px 10px;border-top:1px solid var(--line);font-size:13px;color:var(--beige2)}
#lgOut{margin-top:22px}
.lg-src select{background:var(--ink);color:var(--beige);border:1px solid var(--line);border-radius:3px}
.lg-opt small{display:block;opacity:.75;font-size:12px}`;document.head.append(st);

const sec=el('section');sec.id='lg';
sec.innerHTML=`<div class="lg-in"><h2>Template Link Generator</h2>
<p>Paste your text, then press Generate. Links already in your text are kept.</p>
<div class="composer"><div id="lgIn" class="lg-box" contenteditable="true" aria-label="Your text" data-ph="Paste any text here…"></div>
<div class="lg-src"><span>Take links from:</span><label><input type="checkbox" id="lgS" checked> Inventory sentences</label><label><input type="checkbox" id="lgF" checked> FAQ files</label><button class="btn sm" id="lgLoad">Load all</button><label>Single or generic words need <select id="lgMin"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option></select> matching words</label></div>
<div class="foot"><button class="btn" id="lgClear">Clear</button><button class="btn pri" id="lgGo">Generate</button></div></div>
<div id="lgOut" hidden><p id="lgInfo" role="status"></p><div class="composer"><div id="lgRes" class="lg-box" aria-label="Linked text"></div><div class="foot"><button class="btn pri" id="lgCopy">Copy text with links</button></div></div></div></div>`;
document.body.insertBefore(sec,$('#tpl'));

const tab=el('button',null,'Template Link Generator');tab.id='tabLg';$('.tabs').append(tab);
const oldTab=setTab;
const show=on=>{document.body.classList.toggle('lg-mode',on);tab.classList.toggle('on',on)};
$('#tabInv').onclick=()=>{show(false);oldTab('inv')};
$('#tabTpl').onclick=()=>{show(false);oldTab('tpl')};
tab.onclick=()=>{oldTab('inv');$('#tabInv').classList.remove('on');show(true)};

const box=$('#lgIn'),res=$('#lgRes'),out=$('#lgOut');
box.addEventListener('paste',e=>{e.preventDefault();const cd=e.clipboardData,h=cd.getData('text/html');
 const x=h?clean(h):cd.getData('text/plain').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\r?\n/g,'<br>');
 document.execCommand('insertHTML',false,x)});
box.oninput=()=>{out.hidden=true};
$('#lgS').onchange=$('#lgF').onchange=box.oninput;
sec.addEventListener('change',e=>{if(e.target.id==='lgMin')out.hidden=true});
$('#lgClear').onclick=()=>{box.innerHTML='';res.innerHTML='';out.hidden=true;box.focus()};
$('#lgLoad').onclick=()=>$('#aLoad').click();

// "same text" ignores capitals, extra spaces and curly vs straight quotes
const norm=s=>s.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\s+/g,' ').trim();
const words=t=>[...t.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].map(x=>({w:norm(x[0]),s:x.index,e:x.index+x[0].length}));
// every template link is stored with the words before and after it on the same line
function dictionary(useS,useF){const map=new Map();
 const add=(text,url,from,left=[],right=[])=>{const k=norm(text||'');if(k.length<2||!/^(https?:|mailto:)/i.test(url||''))return;
  if(!map.has(k))map.set(k,new Map());const m=map.get(k);if(!m.has(url))m.set(url,{from:new Set(),ctx:[]});const e=m.get(url);e.from.add(from);e.ctx.push({left,right})};
 const scan=(html,from,seen)=>{let text='',links=[],open=null;
  const flush=()=>{const w=words(text);links.forEach(l=>{const t=text.slice(l.s,l.e);if(seen)seen.add(norm(t)+' '+l.url);
    add(t,l.url,from,w.filter(x=>x.e<=l.s).map(x=>x.w),w.filter(x=>x.s>=l.e).map(x=>x.w))});text='';links=[];open=null};
  (function walk(n){n.childNodes.forEach(c=>{if(c.nodeType===3){text+=c.nodeValue;return}if(c.nodeType!==1)return;
   const block=/^(BR|DIV|P|LI|UL|OL)$/.test(c.tagName);if(block)flush();
   const s=text.length;walk(c);
   if(c.tagName==='A'&&c.hasAttribute('href')){const url=c.getAttribute('href');
    if(open&&open.url===url&&!text.slice(open.e,s).trim())open.e=text.length;else links.push(open={s,e:text.length,url})}
   if(block)flush()})})(new DOMParser().parseFromString(html,'text/html').body);
  flush()};
 if(useS)Object.entries(data.notes).forEach(([key,list])=>{const from=JSON.parse(key).slice(0,4).join(' > ');list.forEach(s=>scan(s.html,from))});
 if(useF)T.files.forEach(f=>f.rows.forEach(r=>{const from=f.title+' > '+r.header,seen=new Set();scan(r.mid,from,seen);scan(r.right,from,seen);
  r.links.forEach(l=>{if(!seen.has(norm(l.text)+' '+l.url))add(l.text,l.url,from)})}));
 return map}

// longest phrases first, whole words only
function matcher(keys){const src=[...keys].sort((a,b)=>b.length-a.length).map(k=>{
  const p=k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+').replace(/'/g,"['\u2018\u2019]").replace(/"/g,'["\u201c\u201d]');
  return (/^[\p{L}\p{N}]/u.test(k)?'(?<![\\p{L}\\p{N}])':'')+p+(/[\p{L}\p{N}]$/u.test(k)?'(?![\\p{L}\\p{N}])':'')});
 return new RegExp(src.join('|'),'giu')}

// each line or paragraph is one run, so partly bold phrases and the surrounding words are all seen
function runs(root){const all=[];let cur=[];const cut=()=>{if(cur.length)all.push(cur);cur=[]};
 (function walk(n){n.childNodes.forEach(c=>{if(c.nodeType===3){cur.push(c);return}
  const block=/^(BR|DIV|P|LI|UL|OL)$/.test(c.tagName);if(block)cut();walk(c);if(block)cut()})})(root);
 cut();return all}
function findMatches(root,re){const found=[];
 runs(root).forEach(nodes=>{const text=nodes.map(n=>n.nodeValue).join(''),w=words(text);
  const at=(pos,end)=>{let i=0;for(const n of nodes){const len=n.nodeValue.length;if(end?pos<=i+len:pos<i+len)return [n,pos-i];i+=len}};
  for(const m of text.matchAll(re)){const s=m.index,e=s+m[0].length,a=at(s),b=at(e,true);
   const r=document.createRange();r.setStart(...a);r.setEnd(...b);
   if(a[0].parentElement.closest('a')||b[0].parentElement.closest('a')||r.cloneContents().querySelector('a'))continue;
   found.push({k:norm(m[0]),a,b,left:w.filter(x=>x.e<=s).map(x=>x.w),right:w.filter(x=>x.s>=e).map(x=>x.w),
    show:(s>60?'…':'')+text.slice(Math.max(0,s-60),s)+'['+m[0]+']'+text.slice(e,e+60)+(e+60<text.length?'…':'')})}});
 return found}

// matching words in a row, counting the link and its neighbours on both sides, up to 10
const GENERIC=new Set('a the this that our your click here link read more see visit view website page form at on to'.split(' '));
function score(f,entry){const n=words(f.k).length;let best=n;
 for(const c of entry.ctx){let l=0,r=0;
  while(l<f.left.length&&l<c.left.length&&f.left[f.left.length-1-l]===c.left[c.left.length-1-l])l++;
  while(r<f.right.length&&r<c.right.length&&f.right[r]===c.right[r])r++;
  best=Math.max(best,n+l+r)}
 return Math.min(10,best)}
// the links with the longest match; none if a single or generic word has too little around it
function bestFit(f,m,min){const w=words(f.k),weak=w.length<2||w.every(x=>GENERIC.has(x.w));
 const all=[...m].map(([url,e])=>[url,e,score(f,e)]),top=Math.max(...all.map(x=>x[2]));
 return weak&&top<min?[]:all.filter(x=>x[2]===top)}

// one question for a phrase that has several different links; resolves to a url, '' (no link) or null (cancel)
function choose(phrase,m,n,total,show,times){return new Promise(done=>{
 const w=el('div'),q=el('input'),list=el('div','pick');q.type='search';q.placeholder='Search the links';q.setAttribute('aria-label','Search the links');q.style.cssText='width:100%;background:var(--ink);border:1px solid var(--line);border-radius:3px;padding:7px 10px;color:var(--beige)';
 w.append(el('p',null,`Choice ${n} of ${total}. "${phrase}" could go to ${m.size} links. Your choice applies to ${times} place${times===1?'':'s'}.`),el('p',null,show),q,list);
 let close;const end=v=>{close();done(v)};
 const draw=()=>{list.replaceChildren();const t=q.value.toLowerCase().split(/\s+/).filter(Boolean);
  m.forEach((entry,url)=>{const where=[...entry.from];if(!t.every(x=>(url+' '+where.join(' ')).toLowerCase().includes(x)))return;
   const b=el('button','opt lg-opt',url);b.append(el('small',null,where.slice(0,3).join('; ')+(where.length>3?` and ${where.length-3} more`:'')));b.onclick=()=>end(url);
   const o=el('a',null,'Open link');o.href=url;o.target='_blank';o.rel='noopener noreferrer';o.style.cssText='display:block;padding:2px 10px 6px;font-size:12px;color:var(--beige2)';list.append(b,o)});
  if(!list.children.length)list.append(el('div','empty','No links match.'))};
 q.oninput=draw;draw();
 const skip=el('button','btn','Leave unlinked'),cl=el('button','btn','Cancel');skip.onclick=()=>end('');cl.onclick=()=>end(null);
 close=modal('Choose a link',w,[cl,skip],'wide');q.focus()})}

const go=$('#lgGo');
go.onclick=async()=>{if(!box.textContent.trim()){toast('Paste some text first');return}
 go.disabled=true;go.textContent='Generating…';
 try{const useF=$('#lgF').checked;
  if(useF&&!T.loaded){if(!T.loading)await tplLoad();while(T.loading)await new Promise(r=>setTimeout(r,150))}
  const map=dictionary($('#lgS').checked,useF);
  if(!map.size){toast('No template links found. Press Load all or add FAQ files first.');return}
  const work=el('div');work.innerHTML=clean(box.innerHTML);
  const found=findMatches(work,matcher(map.keys()));
  const min=+$('#lgMin').value,groups=new Map(),skipped=new Set();
  found.forEach(f=>{const m=map.get(f.k);if(!m)return;const best=bestFit(f,m,min);
   if(!best.length){skipped.add(f.k);return}
   if(best.length===1){f.url=best[0][0];return}
   const id=f.k+' '+best.map(x=>x[0]).join(' ');if(!groups.has(id))groups.set(id,{m:new Map(best.map(x=>[x[0],x[1]])),list:[]});groups.get(id).list.push(f)});
  let i=0;for(const g of groups.values()){const v=await choose(g.list[0].k,g.m,++i,groups.size,g.list[0].show,g.list.length);if(v===null)return;g.list.forEach(f=>f.url=v)}
  let n=0;
  for(let j=found.length-1;j>=0;j--){const f=found[j];if(!f.url)continue;
   const r=document.createRange();r.setStart(...f.a);r.setEnd(...f.b);
   const a=el('a');a.href=f.url;a.target='_blank';a.rel='noopener noreferrer';a.append(r.extractContents());r.insertNode(a);n++}
  res.innerHTML=work.innerHTML;out.hidden=false;
  $('#lgInfo').textContent=n?`Added ${n} link${n===1?'':'s'}.`:'No links were added.';
  if(skipped.size)$('#lgInfo').textContent+=` Left unlinked because the words around did not match: ${[...skipped].join(', ')}.`;
  out.scrollIntoView({block:'start'})
 }catch(e){toast('Could not generate: '+e.message)}
 finally{go.disabled=false;go.textContent='Generate'}};

$('#lgCopy').onclick=async()=>{await copyRich(res.innerHTML);toast('Copied with links')};
// selecting and copying by hand also gives clean links, without the dark screen colours
res.addEventListener('copy',e=>{const s=getSelection();if(!s.rangeCount||s.isCollapsed)return;
 const d=el('div');d.append(s.getRangeAt(0).cloneContents());e.preventDefault();
 e.clipboardData.setData('text/html',d.innerHTML);e.clipboardData.setData('text/plain',s.toString())});
})();
