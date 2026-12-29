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
.lg-maybe{text-decoration:underline dotted;text-underline-offset:3px;cursor:pointer}
.lg-show a::after{content:' (' attr(href) ')';font-size:12px;opacity:.75;word-break:break-all}
.lg-opt small{display:block;opacity:.75;font-size:12px}`;document.head.append(st);

const sec=el('section');sec.id='lg';
sec.innerHTML=`<div class="lg-in"><h2>Template Link Generator</h2>
<p>Paste your text, then press Generate. Links already in your text are kept.</p>
<div class="composer"><div id="lgIn" class="lg-box" contenteditable="true" aria-label="Your text" data-ph="Paste any text here…"></div>
<div class="lg-src"><span>Take links from:</span><label><input type="checkbox" id="lgS" checked> Inventory sentences</label><label><input type="checkbox" id="lgF" checked> FAQ files</label><button class="btn sm" id="lgLoad">Load all</button><label>Single or generic words need <select id="lgMin"><option>0</option><option selected>1</option><option>2</option><option>3</option></select> matching keywords</label><label><input type="checkbox" id="lgShow"> Show full links in brackets</label></div>
<div class="foot"><button class="btn" id="lgClear">Clear</button><button class="btn pri" id="lgGo">Generate</button></div></div>
<div id="lgOut" hidden><p id="lgInfo" role="status"></p><div class="composer"><div id="lgRes" class="lg-box" aria-label="Linked text"></div><div class="foot"><button class="btn" id="lgSel">Link selected text</button><button class="btn pri" id="lgCopy">Copy text with links</button></div></div></div></div>`;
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
$('#lgShow').onchange=e=>res.classList.toggle('lg-show',e.target.checked);
$('#lgClear').onclick=()=>{box.innerHTML='';res.innerHTML='';out.hidden=true;box.focus()};
$('#lgLoad').onclick=()=>$('#aLoad').click();

// "same text" ignores capitals, extra spaces and curly vs straight quotes
const norm=s=>s.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\s+/g,' ').trim();
const words=t=>[...t.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].map(x=>({w:norm(x[0]),s:x.index,e:x.index+x[0].length}));
// every template link is stored with the words before and after it on the same line
function dictionary(useS,useF){const map=new Map();
 const add=(text,url,from,ctx={sent:new Set(),prev:new Set(),line:new Set()})=>{const k=norm(text||'');if(k.length<2||!/^(https?:|mailto:)/i.test(url||''))return;
  if(!map.has(k))map.set(k,new Map());const m=map.get(k);if(!m.has(url))m.set(url,{from:new Set(),text:new Set(),ctx:[]});const e=m.get(url);e.from.add(from);e.text.add(text.trim());e.ctx.push(ctx)};
 const scan=(html,from,seen,last='')=>{let text='',links=[],open=null;
  const flush=()=>{const w=words(text);links.forEach(l=>{const t=text.slice(l.s,l.e);if(seen)seen.add(norm(t)+' '+l.url);
    add(t,l.url,from,context(text,w,l.s,l.e,last))});if(text.trim())last=text;text='';links=[];open=null};
  (function walk(n){n.childNodes.forEach(c=>{if(c.nodeType===3){text+=c.nodeValue;return}if(c.nodeType!==1)return;
   const block=/^(BR|DIV|P|LI|UL|OL)$/.test(c.tagName);if(block)flush();
   const s=text.length;walk(c);
   if(c.tagName==='A'&&c.hasAttribute('href')){const url=c.getAttribute('href');
    if(open&&open.url===url&&!text.slice(open.e,s).trim())open.e=text.length;else links.push(open={s,e:text.length,url})}
   if(block)flush()})})(new DOMParser().parseFromString(html,'text/html').body);
  flush()};
 if(useS)Object.entries(data.notes).forEach(([key,list])=>{const from=JSON.parse(key).slice(0,4).join(' > ');list.forEach(s=>scan(s.html,from))});
 if(useF)T.files.forEach(f=>f.rows.forEach(r=>{const from=f.title+' > '+r.header,seen=new Set();scan(r.mid,from,seen,r.header);scan(r.right,from,seen,r.header);
  r.links.forEach(l=>{if(!seen.has(norm(l.text)+' '+l.url))add(l.text,l.url,from)})}));
 [...map].forEach(([k,m])=>{const w=words(k);let a=0,b=w.length;
  while(a<b&&FILLER.has(w[a].w))a++;while(b>a&&FILLER.has(w[b-1].w))b--;
  if(a>=b||(a===0&&b===w.length))return;const short=k.slice(w[a].s,w[b-1].e);if(short.length<3)return;
  if(!map.has(short))map.set(short,new Map());const to=map.get(short);
  m.forEach((e,url)=>{const t=to.get(url)||{from:new Set(),text:new Set(),ctx:[]};e.from.forEach(x=>t.from.add(x));e.text.forEach(x=>t.text.add(x));
   t.ctx.push(...e.ctx);to.set(url,t)})});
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
function findMatches(root,re){const found=[];let last='';
 runs(root).forEach(nodes=>{const text=nodes.map(n=>n.nodeValue).join(''),w=words(text);
  const at=(pos,end)=>{let i=0;for(const n of nodes){const len=n.nodeValue.length;if(end?pos<=i+len:pos<i+len)return [n,pos-i];i+=len}};
  for(const m of text.matchAll(re)){const s=m.index,e=s+m[0].length,a=at(s),b=at(e,true);
   const r=document.createRange();r.setStart(...a);r.setEnd(...b);
   if(a[0].parentElement.closest('a')||b[0].parentElement.closest('a')||r.cloneContents().querySelector('a'))continue;
   found.push({k:norm(m[0]),a,b,...context(text,w,s,e,last),
    show:(s>60?'…':'')+text.slice(Math.max(0,s-60),s)+'['+m[0]+']'+text.slice(e,e+60)+(e+60<text.length?'…':'')})}
  if(text.trim())last=text});
 return found}

const FILLER=new Set('a an the this that these those our your my here click please see'.split(' '));
const GENERIC=new Set('a the this that our your click here link read more see visit view website page form at on to'.split(' '));
const STOP=new Set(("a about above after again all also am an and any are aren't as at be because been before being below between both but by can can't cannot could did do does doing don't down during each few for from further get had has have having he her here here's hers him his how i i'm if in into is isn't it it's its itself just kindly let may me might more most must my no nor not now of off on once only or other our ours out over own please refer same see she should so some such than that that's the their theirs them then there there's these they they're this those through to too under until up upon us very via was we we'll we're were what when where which while who whom why will with would you you'll you're your yours click link read below visit view find check dear hi hello thank thanks regards").split(' '));
const stem=w=>{w=w.replace(/['’]s$/,'');return w.length>4?w.replace(/ies$/,'y').replace(/(ing|ed)$/,'').replace(/([^s])s$/,'$1'):w.length>3?w.replace(/([^s])s$/,'$1'):w};
const keys=list=>new Set(list.filter(w=>w.length>1&&!STOP.has(w)).map(stem));
// the sentence around a position, the whole line, and for a vague sentence the one before it
const sentences=t=>[...t.matchAll(/.+?(?:[.!?;]+(?=\s|$)|$)/gs)].map(m=>({t:m[0],s:m.index,e:m.index+m[0].length}));
function context(text,all,s,e,last=''){const list=sentences(text);if(!list.length)list.push({t:text,s:0,e:text.length});
 let first=list.findIndex(x=>s<x.e);if(first<0)first=list.length-1;
 const a=list[first].s,b=(list.find(x=>e<=x.e)||list[list.length-1]).e;
 const out=all.filter(x=>x.e<=s||x.s>=e),sent=keys(out.filter(x=>x.s>=a&&x.e<=b).map(x=>x.w));
 let prev=new Set();
 if(sent.size<3){const earlier=sentences(last).concat(list.slice(0,first));
  for(let i=earlier.length-1;i>=0&&!prev.size;i--)prev=keys(words(earlier[i].t).map(x=>x.w))}
 return {sent,prev,line:keys(out.map(x=>x.w))}}
// rank the links of one phrase: rarer keywords (not shared by the other links) count more
function ranked(f,m){const extra=new Map([...m].map(([url,e])=>[url,keys(words([...e.from].join(' ')+' '+url.replace(/^https?:\/\/[^/]+/,'').replace(/[^\p{L}\p{N}]+/gu,' ')).map(x=>x.w))]));
 const df=new Map();m.forEach((e,url)=>{const all=new Set(extra.get(url));e.ctx.forEach(c=>[...c.line,...c.prev].forEach(w=>all.add(w)));all.forEach(w=>df.set(w,(df.get(w)||0)+1))});
 const mine=new Set([...f.sent,...f.prev,...f.line]);
 return [...m].map(([url,e])=>{let rank=0,hits=[];
  for(const c of e.ctx){let total=0;const h=[];
   mine.forEach(w=>{const near=f.sent.has(w)?1:f.prev.has(w)?.8:.3,theirs=c.sent.has(w)?1:c.prev.has(w)?.8:c.line.has(w)?.4:extra.get(url).has(w)?.5:0;
    if(theirs){total+=near*theirs/df.get(w)**2;h.push(w)}});
   if(total>rank){rank=total;hits=h}}
  return {url,e,rank,hits,count:hits.length}}).sort((a,b)=>b.rank-a.rank)}
// links to use automatically; several means "ask", none means leave as a dotted word
function bestFit(f,list,min){const w=words(f.k),weak=w.length<2||w.every(x=>GENERIC.has(x.w));
 const ok=list.filter(x=>!weak||x.count>=min);return ok.filter(x=>ok[0].rank-x.rank<.05)}

// picker: suggestions first, and the search box looks through every template link
function choose(phrase,suggest,map,note){return new Promise(done=>{
 const all=new Map();map.forEach(m=>m.forEach((e,url)=>{const t=all.get(url)||{from:new Set(),text:new Set()};e.from.forEach(x=>t.from.add(x));e.text.forEach(x=>t.text.add(x));all.set(url,t)}));
 const key=words(phrase).map(x=>stem(x.w)).filter(x=>!STOP.has(x)&&!GENERIC.has(x));
 const w=el('div'),q=el('input'),list=el('div','pick');q.type='search';q.placeholder='Search all links by wording, address or title';q.setAttribute('aria-label','Search all links');q.style.cssText='width:100%;background:var(--ink);border:1px solid var(--line);border-radius:3px;padding:7px 10px;color:var(--beige)';
 w.append(el('p',null,note),q,list);let close;const end=v=>{close();done(v)};
 const hay=(url,e)=>(url+' '+[...e.text].join(' ')+' '+[...e.from].join(' ')).toLowerCase();
 const hit=new Map(suggest.map(x=>[x.url,x.hits]));
 const row=(url,e)=>{const b=el('button','opt lg-opt',[...e.text].slice(0,3).join(' / ')||url),where=[...e.from];
  b.append(el('small',null,url),el('small',null,where.slice(0,2).join('; ')+(where.length>2?` and ${where.length-2} more`:'')));if(hit.get(url)?.length)b.append(el('small',null,'Matched words: '+hit.get(url).join(', ')));b.onclick=()=>end(url);list.append(b)};
 const draw=()=>{list.replaceChildren();const t=q.value.toLowerCase().split(/\s+/).filter(Boolean);
  if(t.length)all.forEach((e,url)=>{if(t.every(x=>hay(url,e).includes(x)))row(url,e)});
  else{const seen=new Set();suggest.forEach(x=>{seen.add(x.url);row(x.url,all.get(x.url))});
   all.forEach((e,url)=>{if(!seen.has(url)&&key.some(k=>hay(url,e).includes(k)))row(url,e)});
   if(!list.children.length)all.forEach((e,url)=>row(url,e))}
  if(!list.children.length)list.append(el('div','empty','No links match.'))};
 q.oninput=draw;draw();
 const skip=el('button','btn','Leave unlinked'),cl=el('button','btn','Cancel');skip.onclick=()=>end('');cl.onclick=()=>end(null);
 close=modal('Choose a link',w,[cl,skip],'wide')})}

// result marks: a real link, or a dotted word that has possible links. Tap either to change it.
let lastMap=new Map(),info=new WeakMap();
function mark(url,content,data){const a=el(url?'a':'span',url?null:'lg-maybe');if(url){a.href=url;a.target='_blank';a.rel='noopener noreferrer'}a.append(content);info.set(a,data);return a}
res.addEventListener('click',async e=>{const t=e.target.closest('a,.lg-maybe');if(!t)return;e.preventDefault();if(!getSelection().isCollapsed)return;
 const d=info.get(t)||{k:norm(t.textContent),list:[]};const now=t.getAttribute('href');
 const v=await choose(d.k,d.list,lastMap,now?`"${t.textContent}" now goes to ${now}`:`Link for "${t.textContent}"`);if(v===null||!t.isConnected)return;
 const frag=document.createRange();frag.selectNodeContents(t);t.replaceWith(mark(v,frag.extractContents(),d))});
let picked=null;
document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.rangeCount&&!s.isCollapsed&&res.contains(s.getRangeAt(0).commonAncestorContainer))picked=s.getRangeAt(0).cloneRange()});
$('#lgSel').onclick=async()=>{if(!picked||picked.collapsed||!res.contains(picked.commonAncestorContainer)){toast('Highlight some words in the result first');return}
 const r=picked,text=r.toString().trim(),k=norm(text);
 const frag=r.cloneContents(),start=r.startContainer.parentElement.closest('a'),stop=r.endContainer.parentElement.closest('a');
 if(start||stop||frag.querySelector('a')){toast('That overlaps a link. Tap the link to change it.');return}
 const list=lastMap.has(k)?ranked({k,sent:new Set(),prev:new Set(),line:new Set()},lastMap.get(k)):[];
 const v=await choose(k,list,lastMap,`Link for "${text}"`);if(!v)return;
 const c=r.extractContents();c.querySelectorAll('.lg-maybe').forEach(x=>x.replaceWith(...x.childNodes));r.insertNode(mark(v,c,{k,list}));picked=null;getSelection().removeAllRanges()};

// what gets copied: the text and links only, without the dotted marks
const tidyOut=node=>{node.querySelectorAll('.lg-maybe').forEach(x=>x.replaceWith(...x.childNodes));return node.innerHTML};

const go=$('#lgGo');
go.onclick=async()=>{if(!box.textContent.trim()){toast('Paste some text first');return}
 go.disabled=true;go.textContent='Generating…';
 try{const useF=$('#lgF').checked;
  if(useF&&!T.loaded){if(!T.loading)await tplLoad();while(T.loading)await new Promise(r=>setTimeout(r,150))}
  const map=dictionary($('#lgS').checked,useF);
  if(!map.size){toast('No template links found. Press Load all or add FAQ files first.');return}
  const work=el('div');work.innerHTML=clean(box.innerHTML);
  const found=findMatches(work,matcher(map.keys()));
  const min=+$('#lgMin').value,groups=new Map();
  found.forEach(f=>{const m=map.get(f.k);if(!m)return;f.list=ranked(f,m);const best=bestFit(f,f.list,min);
   if(best.length===1){f.url=best[0].url;return}
   if(!best.length)return;
   const id=f.k+' '+best.map(x=>x.url).join(' ');if(!groups.has(id))groups.set(id,[]);groups.get(id).push(f)});
  let i=0;for(const g of groups.values()){const v=await choose(g[0].k,g[0].list,map,`Choice ${++i} of ${groups.size}, for ${g.length} place${g.length===1?'':'s'}: ${g[0].show}`);if(v===null)return;g.forEach(f=>f.url=v)}
  let n=0,maybe=0;lastMap=map;info=new WeakMap();picked=null;
  for(let j=found.length-1;j>=0;j--){const f=found[j];if(!f.list)continue;
   const r=document.createRange();r.setStart(...f.a);r.setEnd(...f.b);
   r.insertNode(mark(f.url,r.extractContents(),{k:f.k,list:f.list}));f.url?n++:maybe++}
  res.replaceChildren(...work.childNodes);out.hidden=false;
  $('#lgInfo').textContent=`Added ${n} link${n===1?'':'s'}. `+(maybe?`${maybe} dotted word${maybe===1?' has':'s have'} possible links. `:'')+'Tap a link or dotted word to change it, or highlight any words and press Link selected text.';
  out.scrollIntoView({block:'start'})
 }catch(e){toast('Could not generate: '+e.message)}
 finally{go.disabled=false;go.textContent='Generate'}};

$('#lgCopy').onclick=async()=>{await copyRich(tidyOut(res.cloneNode(true)));toast('Copied with links')};
// selecting and copying by hand also gives clean links, without the dark screen colours
res.addEventListener('copy',e=>{const s=getSelection();if(!s.rangeCount||s.isCollapsed)return;
 const d=el('div');d.append(s.getRangeAt(0).cloneContents());e.preventDefault();
 e.clipboardData.setData('text/html',tidyOut(d));e.clipboardData.setData('text/plain',s.toString())});
})();
