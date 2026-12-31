{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Texts are English. If data.js also carries "sw" texts, a language switch appears at the top.
const TWO=!!DATA.U.play.sw;if(TWO)$('#m').insertAdjacentHTML('beforebegin','<nav><div class="lang" role="group" aria-label="Language / Lugha"><button id="en" type="button">English</button><button id="sw" type="button">Kiswahili</button></div></nav>');
const T=(o,tag='span',cls='')=>o?`<${tag}${cls?` class="${cls}"`:''} data-en="${esc(o.en)}"${TWO?` data-sw="${esc(o.sw)}"`:''}></${tag}>`:'';
const aria=o=>`data-aria-en="${esc(o.en)}"${TWO?` data-aria-sw="${esc(o.sw)}"`:''}`;
const MO={en:['Jan','Feb','March','April','May','June','July','Aug','Sept','Oct','Nov','Dec'],sw:['Januari','Februari','Machi','Aprili','Mei','Juni','Julai','Agosti','Septemba','Oktoba','Novemba','Desemba']};
const when=d=>/^\d{4}$/.test(d)?{en:d,sw:d}:Object.fromEntries(['en','sw'].map(l=>[l,`${MO[l][+d.slice(5,7)-1]} ${d.slice(0,4)}`]));
const {U,MAP,HERO,HOME,PEOPLE,CHAPTERS,CITIES,LIFE,CLOSE,END}=DATA;
if(matchMedia('(pointer:coarse)').matches){U.hint={en:'Pinch the picture to zoom',sw:U.hint.sw};for(const q of HERO.p)q.en=q.en.replace('with your mouse wheel or two fingers','with two fingers')}
let uid=0;
const pin=l=>`<span class="pin" data-px="${l.x}" data-py="${l.y}" data-on="${l.on||'both'}" data-m="${l.m||0}">${T(l)}</span>`;
const bar=hint=>`<div class="bar">${hint?T(U.hint,'span','hint'):''}<button type="button" class="fit" hidden><span class="f1">${T({en:'Show the whole picture'})}</span><span class="f2">${T({en:'Make it bigger'})}</span></button><button type="button" class="whole">${T(U.zall)}</button></div>`;
const frame=(s,x)=>{const L=s.labels||[],on=k=>L.filter(l=>(l.on||'both')===k).map(pin).join(''),px=`<div class="px" role="img" ${aria(s.title)}></div>`,at=`class="v" data-n="${s.kind=='series'?s.years.length:2}" data-f="${s.img}" ${s.hi?`data-hi="${s.hi}"`:''}${s.focus?` data-fx="${s.focus}"`:''} style="--r:${s.r}"`;
 return s.kind=='series'?`<div ${at} data-k="series">${px}${L.map(pin).join('')}</div>`
 :`<div ${at} data-k="pair" data-x="${x||50}">${px}<div class="a">${on('a')}</div><div class="b">${px}${on('b')}</div>${on('both')}<span class="d l">${T(when(s.dates[0]))}</span><span class="d r">${T(when(s.dates[1]))}</span><div class="h"></div><input id="r${++uid}" type="range" min="0" max="100" ${aria(U.compare)}></div>`};
const spots=s=>s.spots?`<div class="spots">${T(U.closer)}${s.spots.map(p=>`<button type="button" data-s="${p.x},${p.y},${p.m}">${T(p)}</button>`).join('')}</div>`:'';
const show=(s,x)=>`<div class="show">${frame(s,x)}${bar(s.spots)}${s.kind=='series'?`<div class="c" data-years="${s.years}"><button class="play" type="button"><span class="p1">${T(U.play)}</span><span class="p2">${T(U.pause)}</span></button><button class="st" type="button" data-d="-1" ${aria(U.prev)}>‹</button><output>${s.years.at(-1)}</output><button class="st" type="button" data-d="1" ${aria(U.next)}>›</button><input id="r${++uid}" type="range" min="0" max="${s.years.length-1}" value="${s.years.length-1}" ${aria(U.year)}></div>`:''}${spots(s)}${s.ground?'<div class="ground" data-g="'+s.id+'" aria-live="polite"></div>':''}</div>`;
const land=`<path d="${MAP.out}"/>`;
const loc=(l,title='')=>l?`<div class="loc"><svg viewBox="0 0 200 193" aria-hidden="true">${land}<rect x="${l.x-l.w/2}" y="${l.y-l.w/2}" width="${l.w}" height="${l.w}"/></svg><div>${title}${T(l.name,'b')}${T(l.near)}</div></div>`:'';
const src=a=>a?.length?`<details class="src"><summary>${T(U.sources)}</summary><ul>${a.map(u=>`<li><a href="${esc(u)}">${esc(new URL(u).hostname.replace('www.',''))}</a></li>`).join('')}</ul></details>`:'';
// small columns that show how the last decade compares with the ones before it
const cols=c=>{if(!c)return'';const m=Math.max(...c.v),k=c.v.length,few=k<8;return`<figure class="cols${few?' few':''}" style="--k:${k}"><div class="cb">${c.v.map((v,i)=>`<div${i>=c.hot?' class="hot"':''} title="${esc(c.t[i]||`${c.l[i]}: ${c.n[i]}`)}">${c.n[i]?`<b>${esc(c.n[i])}</b>`:''}<i style="height:calc((100% - ${few?22:0}px)*${Math.max(v/m,.008).toFixed(4)})"></i></div>`).join('')}</div><div class="cl">${Object.entries(c.l).map(([i,t])=>`<span style="grid-column:${few?`${+i+1}`:+i>k-3?'span 4/-1;text-align:right':`${+i+1}/span 4`}">${esc(t)}</span>`).join('')}</div>${c.g.length?`<div class="cg">${c.g.map(([a,b,t],i)=>`<span${i==c.g.length-1?' class="hot"':''} style="grid-column:${a+1}/${b+1}">${esc(t)}</span>`).join('')}</div>`:''}${c.cap.en?T(c.cap,'figcaption'):''}</figure>`};
// the title and the little map of Tanzania come first, so you know what you're looking at
const head=(s,h='h3')=>`<div class="head">${loc(s.loc,T(s.title,h))||T(s.title,h)}</div>`;
const words=s=>`<div class="t"><div>${T(s.text,'p')}${T(s.caveat,'small')}${src(s.sources)}</div><div>${s.number?`<div class="n">${T(s.number.value)}</div>${T(s.number.label,'p')}${T(s.number.aside,'p','aside')}${cols(s.number.cols)}${s.number.bars?`<div class="cmp">${s.number.bars.map(b=>`<div class="m${b.me}">${T(b.n)}<i style="width:${b.v/Math.max(...s.number.bars.map(x=>x.v))*100}%"></i><b>${Math.round(b.v)}%</b></div>`).join('')}</div>`:''}`:''}</div></div>`;
const story=(s,h)=>`<article class="story" id="${s.id}" style="--r:${s.r}">${head(s,h)}${show(s)}${words(s)}</article>`;
$('#m').innerHTML=`
<header class="night hero"><div class="w"><div>${T(HERO.h,'h1')}${T(HERO.sub,'div','sub')}${$('#m').dataset.date?`<div class="when">${esc($('#m').dataset.date)}</div>`:''}${HERO.p.map(p=>T(p,'p')).join('')}${T(HERO.note,'small')}</div><div>${show(HERO.pair,60)}</div></div></header>
<section class="night">${story(HERO.series,'h2')}</section>
<section class="earth band"><div class="w two"><div>${T(PEOPLE.h,'h2')}${T(PEOPLE.p,'p','lead')}${cols(PEOPLE.cols)}${T(PEOPLE.note,'small')}</div><div class="dots" role="img" ${aria(PEOPLE.h)}>${Array.from({length:100},(_,i)=>`<i${i<PEOPLE.k?' class="k"':''}></i>`).join('')}</div></div></section>
<section class="band" style="padding-bottom:0"><div class="w" style="padding-bottom:28px">${T(HOME.h,'h2')}${T(HOME.p,'p','lead')}</div>${HOME.stories.map(s=>story(s)).join('')}</section>
${CHAPTERS.map(c=>`<section class="band ${c.cls||''}" style="padding-bottom:0"><div class="w" style="padding-bottom:28px">${T(c.h,'h2')}${T(c.p,'p','lead')}</div>${c.stories.map(s=>story(s)).join('')}</section>`).join('')}
<section class="earth band"><div class="w"><div class="two reg"><div>${T(PEOPLE.rh,'h2')}${T(PEOPLE.rp,'p','lead')}<svg id="rm" viewBox="0 0 200 193" aria-hidden="true">${PEOPLE.regions.map(r=>`<path d="${r.path}" data-r="${esc(r.id)}" ${/Unguja|Pemba|Mjini/.test(r.id)?'class="isl"':''}/>`).join('')}</svg><div id="rt" aria-live="polite"></div></div><div><div class="tabs"><button type="button" id="bp" aria-pressed="true">${T(U.bypct)}</button><button type="button" id="bn" aria-pressed="false">${T(U.bynum)}</button></div><div id="rows"></div><button type="button" id="more" class="play"></button>${T(PEOPLE.rnote,'small')}</div></div></div></section>
<section class="band" id="cities"><div class="w">${T(U.cityh,'h2')}${T(U.cityp,'p','lead')}<div class="pick">${CITIES.map((c,i)=>`<button type="button" data-c="${i}">${T(c.title)}</button>`).join('')}</div></div><div id="city"></div></section>
<section class="night band"><div class="w">${T(U.lifeh,'h2')}${T(U.lifep,'p','lead')}<div class="life">${LIFE.map(l=>`<div>${T(l.h,'h3')}<div class="n">${T(l.a)} <span class="arr">→</span> ${T(l.b)}</div>${cols(l.cols)}${T(l.p,'p')}${T(l.note,'small')}</div>`).join('')}</div></div></section>
<section class="band close"><div class="w">${T(CLOSE.h,'h2')}${CLOSE.p.map(x=>T(x,'p')).join('')}</div></section>
<section class="band end"><div class="w">${T(END.h,'h2')}<ul>${END.li.map(l=>T(l,'li')).join('')}</ul></div></section>`;
// contents: short lines at the edge that open into a list (a round button on phones)
const SECT=[...document.querySelectorAll('#m>header,#m>section')],SHORT={0:{en:'Start',sw:'Mwanzo'},2:{en:'Born since 2017',sw:'Waliozaliwa tangu 2017'},5:{en:'The move to Dodoma',sw:'Kuhamia Dodoma'},10:{en:'Changes you may have missed',sw:'Mabadiliko mengine'},11:{en:'People, region by region',sw:'Watu, mkoa kwa mkoa'},14:{en:'How much changed',sw:'Kimebadilika kiasi gani'}};
const HEAD=[0,HERO.series.title,0,HOME.h,...CHAPTERS.map(c=>c.h),0,U.cityh,U.lifeh,CLOSE.h,END.h];
$('#m').insertAdjacentHTML('beforebegin',`<aside class="toc" role="navigation" ${aria({en:'Contents',sw:'Yaliyomo'})}><button type="button" class="tb" aria-expanded="false" aria-controls="tl" ${aria({en:'Contents',sw:'Yaliyomo'})}>${SECT.map(()=>'<i></i>').join('')}</button><div class="tl" id="tl">${T({en:'On this page',sw:'Kwenye ukurasa huu'},'p','tt')}<ol><li class="top"><a href="#">↑ ${T({en:'Top',sw:'Juu'})}</a></li>${SECT.map((s,i)=>`<li><a href="#s${i}">${T(SHORT[i]||HEAD[i])}</a></li>`).join('')}</ol></div></aside>`);
let lang='en';
const say=(root=document)=>{root.querySelectorAll('[data-en]').forEach(e=>e.textContent=e.dataset[lang]);const c=lang=='en'?'ariaEn':'ariaSw';root.querySelectorAll('[data-aria-en]').forEach(e=>e.setAttribute('aria-label',e.dataset[c]))};
const pick=l=>{lang=l;document.documentElement.lang=l;say();if(TWO){for(const k of['en','sw'])$('#'+k).setAttribute('aria-pressed',k==l);try{localStorage.setItem('lang',l)}catch{}}};
if(TWO){$('#en').onclick=()=>pick('en');$('#sw').onclick=()=>pick('sw')}
// a tapped place on the tree map: the same spot from above, then and now
const ground=(el,k)=>{const s=CHAPTERS.flatMap(c=>c.stories).find(s=>s.id==el.dataset.g).ground[k];el.innerHTML=`${T(s.title,'h4')}${T(s.text,'p')}${show(s)}`;wire(el);say(el);el.parentNode.querySelectorAll(':scope>.spots button').forEach((b,i)=>b.setAttribute('aria-pressed',i==k))};
const wire=root=>root.querySelectorAll('.show').forEach(w=>{
 const v=viewer(w.querySelector('.v')),c=w.querySelector('.c'),g=w.querySelector('.ground');
 w.querySelectorAll('.spots button').forEach(b=>b.onclick=()=>{const[x,y,m]=b.dataset.s.split(',').map(Number);v.glide(m,x,y);if(g)ground(g,[...b.parentNode.querySelectorAll('button')].indexOf(b))});
 if(!c)return;const i=c.querySelector('input'),o=c.querySelector('output'),y=c.dataset.years.split(','),n=y.length-1,b=c.querySelector('.play');let t=0;
 const go=k=>{i.value=k;o.value=y[k];v.go(k)},stop=()=>{clearInterval(t);t=0;c.classList.remove('on')};
 b.onclick=()=>{if(t)return stop();if(+i.value==n)go(0);c.classList.add('on');t=setInterval(()=>{if(!v.ready())return;go(+i.value+1);if(+i.value==n)stop()},1000)};
 c.querySelectorAll('.st').forEach(s=>s.onclick=()=>{stop();go(Math.min(Math.max(+i.value+ +s.dataset.d,0),n))});
 i.addEventListener('input',()=>{stop();go(+i.value)})});
wire(document);
// regions: by percent or by number, with a map that shows where each one is
let by='pct',all=false,cur='Katavi',open=false;const narrow=matchMedia('(max-width:760px)'),calm=matchMedia('(prefers-reduced-motion:reduce)');const num=v=>v.toLocaleString('en-GB'),R=PEOPLE.regions;
const rows=()=>{const k=r=>by=='pct'?r.pct:r.p22-r.p12,s=[...R].sort((a,b)=>k(b)-k(a)),keep=all?s:s.filter((r,i)=>i<6||i>s.length-5||r.id=='Arusha'||r.id==cur),m=k(s[0]);
 $('#rows').innerHTML=keep.map(r=>`<button type="button" class="row${r.id==cur?' me':''}" data-r="${esc(r.id)}"><span>${T(r.n)}<small>${num(r.p12)} → ${num(r.p22)}</small></span><i style="width:${k(r)/m*100}%"></i><b>${by=='pct'?`+${Math.round(r.pct)}%`:`+${num(r.p22-r.p12)}`}</b></button>`).join('');
 const r=R.find(r=>r.id==cur);document.querySelectorAll('#rm path').forEach(p=>p.classList.toggle('on',p.dataset.r==cur));
 const about=`${T({en:`From ${num(r.p12)} people in 2012 to ${num(r.p22)} in 2022.`,sw:`Kutoka watu ${num(r.p12)} mwaka 2012 hadi ${num(r.p22)} mwaka 2022.`})} ${T(r.about)}`;
 $('#rt').innerHTML=`${T(r.n,'b')}<p>${about}</p>`;
 // on a phone the map is off the screen when you tap a row, so the text opens under that row as well
 if(open&&narrow.matches)$('#rows .me').insertAdjacentHTML('afterend',`<p class="rd">${r.about?.en?T(r.about):about}</p>`);
 $('#more').innerHTML=T(all?U.less:U.allreg);$('#bp').setAttribute('aria-pressed',by=='pct');$('#bn').setAttribute('aria-pressed',by!='pct');
 document.querySelectorAll('.row').forEach(b=>b.onclick=()=>{const y=b.getBoundingClientRect().top;open=!(open&&cur==b.dataset.r);cur=b.dataset.r;rows();const me=$('#rows .me');me.focus({preventScroll:true});if(narrow.matches)scrollBy({top:me.getBoundingClientRect().top-y,behavior:'auto'})});say($('.reg'))};
document.querySelectorAll('#rm path').forEach(p=>p.onclick=()=>{cur=p.dataset.r;open=false;rows()});
$('#bp').onclick=()=>{by='pct';rows()};$('#bn').onclick=()=>{by='num';rows()};$('#more').onclick=()=>{all=!all;rows()};
const city=k=>{const c=$('#city');c.innerHTML=story(CITIES[k]);wire(c);say(c);document.querySelectorAll('.pick button').forEach((b,i)=>b.setAttribute('aria-pressed',i==k))};
document.querySelectorAll('.pick button').forEach(b=>b.onclick=()=>{city(+b.dataset.c);if(!narrow.matches)return;
 // bring the new picture fully onto the screen
 const d=$('#city .v').getBoundingClientRect().bottom+12-innerHeight;if(d>0)scrollBy({top:d,behavior:calm.matches?'auto':'smooth'})});city(0);rows();
{const t=$('.toc'),b=$('.tb'),L=[...t.querySelectorAll('i')],A=[...t.querySelectorAll('li:not(.top) a')];let last=scrollY,at=-1,q=0,hold=0;
 const open=o=>{t.classList.toggle('open',o);b.setAttribute('aria-expanded',o);if(o&&at>=0){const l=$('#tl');l.scrollTop=A[at].offsetTop-l.clientHeight/2}};
 const mark=()=>{q=0;const r=SECT.map(s=>s.getBoundingClientRect()),y=scrollY,end=y+innerHeight>=document.documentElement.scrollHeight-4;
  let k=r.findLastIndex(r=>r.top<=innerHeight*.4);if(end)k=r.length-1;if(k<0)k=0;
  if(k!=at){at=k;L.forEach((l,i)=>l.classList.toggle('on',i==k));A.forEach((a,i)=>i==k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
  // each line takes the colour that shows up on whatever it is lying over
  const R=L.map(l=>l.getBoundingClientRect().top);L.forEach((l,i)=>{const s=SECT[r.findIndex(r=>r.top<=R[i]&&r.bottom>R[i])];l.classList.toggle('lt',!!s&&/night|earth/.test(s.className))});
  // on phones the button comes when you scroll back up, so it never covers what you're reading
  if(Math.abs(y-last)>6){if(performance.now()>hold)t.classList.toggle('up',y<last&&y>innerHeight*.6);last=y}};
 const ask=()=>{q||=requestAnimationFrame(mark)};addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);mark();
 b.onclick=()=>open(!t.classList.contains('open'));
 A.forEach((a,i)=>a.onclick=e=>{e.preventDefault();open(false);const s=SECT[i],d=s.getBoundingClientRect().top;hold=performance.now()+900;t.classList.add('up');s.tabIndex=-1;s.focus({preventScroll:true});scrollTo({top:i?scrollY+d:0,behavior:calm.matches||Math.abs(d)>innerHeight*2.5?'auto':'smooth'})});
 // "Top" in the list and "Back to top" at the end both go to the very top
 // From far down, jump to a screen from the top and glide the rest, so a long page (and Safari) can't stall halfway.
 // Listening on the document also catches the end-of-page link, which comes after this script.
 document.addEventListener('click',e=>{const a=e.target.closest('.tl .top a,a[data-top]');if(!a)return;e.preventDefault();open(false);hold=performance.now()+900;history.replaceState(null,'',location.pathname+location.search);if(calm.matches)return scrollTo(0,0);if(scrollY>innerHeight*1.5)scrollTo(0,innerHeight);scrollTo({top:0,behavior:'smooth'})});
 addEventListener('pointerdown',e=>{if(!t.contains(e.target))open(false)});addEventListener('keydown',e=>{if(e.key=='Escape'&&t.classList.contains('open')){open(false);b.focus()}})}
let first=location.hash=='#sw'?'sw':null;try{first??=localStorage.getItem('lang')}catch{}pick(TWO&&first=='sw'?'sw':'en');
}
