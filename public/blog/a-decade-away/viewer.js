// The picture viewer: drag to compare, scroll or pinch to zoom, drag to move when zoomed, double-tap to go in or back out.
// Scrolling must never trap someone reading down the page, so the wheel only zooms when they have moved the mouse
// onto the picture since the page last scrolled, and scrolling down over a whole picture always scrolls the page.
let pageMoved=0;addEventListener('scroll',()=>pageMoved=performance.now(),{passive:true});
// A story's frames are stacked in one tall image (img/x.webp). Some stories also have a sharper file per frame, loaded only when you zoom in.
const pics=new Map(),load=u=>{if(!pics.has(u))pics.set(u,new Promise((ok,no)=>{const i=new Image();i.onload=()=>{pics.get(u).done=1;ok(u)};i.onerror=()=>{pics.delete(u);no()};i.src=u}));return pics.get(u)};
// Phones, also when held sideways, get the smaller pictures: the full strips are up to 22 megapixels each.
const phone=()=>innerWidth<700||matchMedia('(pointer:coarse) and (max-height:500px)').matches;
function viewer(v){
  const n=+v.dataset.n,pair=v.dataset.k=='pair',hi=v.dataset.hi?v.dataset.hi.split(','):null,px=[...v.querySelectorAll('.px')],pins=[...v.querySelectorAll('.pin')],line=v.querySelector('input'),tags=[...v.querySelectorAll('.d')],Z=hi?12:5;
  let z=1,k=1,all=false,moved=false,x=0,y=0,cut=+(v.dataset.x||50),frame=n-1,seen=false,mode='',anim=0,armed=false,last=0,wheelT=0,g0=1;const P=new Map();
  // Wide pictures would be tiny on an upright phone, so there they fill a square, centred on what the labels point at.
  // k is how many times wider than the box the picture is; pinch, drag or 'Show the whole picture' reveals the sides.
  const R0=parseFloat(getComputedStyle(v).getPropertyValue('--r'))||1.5,xs=pins.map(p=>+p.dataset.px),fx=+v.dataset.fx||(xs.length?(Math.min(...xs)+Math.max(...xs))/2:.5),fits=v.parentElement.querySelector(':scope>.bar .fit');
  const fit=()=>{const o=k,wide=innerWidth<700&&innerHeight>innerWidth&&R0>1.15;k=wide&&!all?R0:1;v.style.aspectRatio=k>1?'1':'';px.forEach(p=>p.style.width=k*100+'%');
    if(fits){fits.hidden=!wide;fits.setAttribute('aria-pressed',all);v.parentElement.classList.toggle('all',all)}
    if(k!=o){z=1;y=0;x=fx-.5/k}};
  const base=()=>v.dataset.f+(phone()&&z<1.3?'-s':'')+'.webp';
  const paint=(p,k)=>{
    const use=(u,own)=>{if(p.dataset.u!=u){p.dataset.u=u;p.style.backgroundImage=`url("${u}")`}
      p.style.backgroundSize=own?'100% 100%':`100% ${n*100}%`;p.style.backgroundPosition=own?'0 0':`0 ${k/(n-1)*100}%`};
    const want=z>1.3&&hi?hi[k]+'.webp':base();
    if(pics.get(want)?.done){use(want,want!=base()&&!!hi&&z>1.3);p.dataset.ok=1;v.classList.add('ok');return}
    if(p.dataset.u&&!p.dataset.u.includes('/hi/'))use(p.dataset.u,false);
    else{const s=[v.dataset.f+'-s.webp',v.dataset.f+'.webp'].find(u=>pics.get(u)?.done);if(s)use(s,false)}
    load(want).then(draw,()=>{})};
  // Put each label on whichever side of its ring is free. A date that would cover a label moves to the bottom corner.
  const tidy=()=>{const W=v.clientWidth,H=v.clientHeight,put=[],ready=document.fonts.status=='loaded',hit=(a,b)=>a[0]<b[1]&&b[0]<a[1]&&Math.abs(a[2]-b[2])<19&&(a[3]==b[3]||a[3]=='both'||b[3]=='both');
    const all=pins.filter(p=>!p.hidden).map(p=>{const X=(p.dataset.px-x)*z*k*W,Y=(p.dataset.py-y)*z*H,on=p.dataset.on,w=p._w||p.offsetWidth;if(ready)p._w=w;return{p,X,ring:[X-8,X+8,Y,on],side:f=>f?[X-w+7,X+7,Y,on]:[X-7,X+w-7,Y,on]}});
    const dates=tags.map((t,i)=>{const w=t.offsetWidth,on=i?'b':'a',box=Y=>i?[W-14-w,W,Y,on]:[0,14+w,Y,on];
      if(z<1.02)t.classList.toggle('low',all.some(o=>hit(box(23),o.side(o.X>W*.62))));return box(t.classList.contains('low')?H-23:23)});
    for(const o of all){const knob=line&&Math.abs(o.ring[2]-(H-36))<32,bad=b=>(b[0]<0||b[1]>W?3:0)+(knob&&b[0]<cut/100*W+24&&b[1]>cut/100*W-24?1:0)+(dates.some(d=>hit(d,b))?1:0)+(put.some(q=>hit(q,b))||all.some(q=>q!=o&&hit(q.ring,b))?2:0);
      let f=o.X>W*.62;if(bad(o.side(!f))<bad(o.side(f)))f=!f;o.p.classList.toggle('f',f);put.push(o.side(f))}
    // the line cuts labels that belong to one year only: turn them away from it, or show just the ring until the line moves on
    if(line)all.forEach((o,i)=>{const on=o.p.dataset.on;if(on=='both')return o.p.classList.remove('bare');const lost=(b,c)=>on=='b'?b[0]<c+4:b[1]>c-4,c=cut/100*W;let b=put[i];
      if(lost(b,c)){const g=!o.p.classList.contains('f'),t=o.side(g);if(!lost(t,c)&&t[0]>2&&t[1]<W-2&&!put.some((q,j)=>j!=i&&hit(q,t))){o.p.classList.toggle('f',g);put[i]=t;b=t}}
      o.p.classList.toggle('bare',lost(b,c))})};
  // where the line starts: near the middle, but where it hides the fewest labels
  const start=()=>{if(!pair||moved||v.dataset.x!='50'||!pins.some(p=>p.dataset.on!='both')||z>1.02)return;let best=1e9,at0=50;
    for(const c of[50,44,56,38,62,32,68]){cut=c;tidy();const n=pins.filter(p=>!p.hidden&&(p.classList.contains('bare')||p.dataset.on!='both'&&(p.dataset.on=='b')==((p.dataset.px-x)*z*k*100<c))).length*10+Math.abs(c-50)/10;if(n<best){best=n;at0=c}}cut=at0};
  document.fonts.ready.then(()=>draw());
  function draw(){
    if(!seen)return;
    x=Math.min(Math.max(x,0),1-1/(z*k));y=Math.min(Math.max(y,0),1-1/z);
    v.style.setProperty('--x',cut+'%');v.classList.toggle('in',z>1.01);v.parentElement.classList.toggle('zoomed',z>1.01);
    px.forEach((p,i)=>{p.style.transform=`translate(${-x*z*100}%,${-y*z*100}%) scale(${z})`;paint(p,pair?i:frame)});
    for(const p of pins){const X=(p.dataset.px-x)*z*k,Y=(p.dataset.py-y)*z,on=p.dataset.on;
      p.style.left=X*100+'%';p.style.top=Y*100+'%';p.classList.toggle('f',X>.62);
      p.hidden=X<0||X>1||Y<0||Y>1||z<(p.dataset.m||0)||(!pair&&(on=='b'&&frame!=n-1||on=='a'&&frame!=0))}
    start();tidy();v.style.setProperty('--x',cut+'%');
    // a date label goes away once the line reaches it, so at either end only the year you're looking at is left
    if(line){line.value=cut;const W=v.clientWidth,c=cut/100*W;tags.forEach((t,i)=>t.classList.toggle('off',i?c>W-14-t.offsetWidth:c<14+t.offsetWidth))}}
  const at=e=>{const r=v.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  const zoom=(f,cx=.5,cy=.5)=>{const nz=Math.min(Math.max(z*f,1),Z);x+=(cx/z-cx/nz)/k;y+=cy/z-cy/nz;z=nz;draw()};
  const glide=(f,a,b)=>{cancelAnimationFrame(anim);const t0=performance.now(),z0=z,x0=x,y0=y,z1=Math.min(Math.max(f,1),Z),x1=Math.min(Math.max(a-.5/z1/k,0),1-1/z1/k),y1=Math.min(Math.max(b-.5/z1,0),1-1/z1);
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){z=z1;x=x1;y=y1;return draw()}
    const s=t=>{let q=Math.min((t-t0)/650,1);q=q*q*(3-2*q);z=z0*(z1/z0)**q;const w=Math.abs(1/z1-1/z0)<1e-6?q:(1/z-1/z0)/(1/z1-1/z0);x=x0+(x1-x0)*w;y=y0+(y1-y0)*w;draw();if(q<1)anim=requestAnimationFrame(s)};anim=requestAnimationFrame(s)};
  let tap=null,tap0=null,touched=-1e4;const twice=e=>z>1.02?glide(1,fx,.5):glide(3,x+at(e)[0]/z/k,y+at(e)[1]/z);
  v.addEventListener('pointerdown',e=>{
    if(e.button)return;cancelAnimationFrame(anim);P.set(e.pointerId,at(e));const w=v.clientWidth;
    mode=P.size==2?'pinch':pair&&(z<1.02||Math.abs(at(e)[0]-cut/100)*w<30)?'line':z>1.02?'pan':'';
    // a finger only moves the line once it goes sideways, so swiping up the page leaves the line where it was
    if(mode=='line'&&e.pointerType=='touch'&&z<1.02)mode='wait';
    if(P.size==1)tap={x:e.clientX,y:e.clientY,t:e.timeStamp};else tap=null;
    if(mode)try{v.setPointerCapture(e.pointerId)}catch{}
    if(mode=='line'&&e.pointerType=='mouse'){moved=true;cut=at(e)[0]*100;draw()}});
  v.addEventListener('pointermove',e=>{
    if(!P.has(e.pointerId))return;
    if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)tap.moved=1;
    if(mode=='wait'){const dx=Math.abs(e.clientX-tap.x),dy=Math.abs(e.clientY-tap.y);if(dx<6||dx<=dy)return;mode='line'}
    const a=P.get(e.pointerId),b=at(e);
    if(mode=='line')moved=true,cut=Math.min(Math.max(b[0]*100,0),100);
    else if(mode=='pan'){x-=(b[0]-a[0])/z/k;y-=(b[1]-a[1])/z}
    else if(mode=='pinch'&&P.size==2){const o=[...P].find(([i])=>i!=e.pointerId)[1],d=q=>Math.hypot((q[0]-o[0])*v.clientWidth,(q[1]-o[1])*v.clientHeight);
      const c=[(b[0]+o[0])/2,(b[1]+o[1])/2];x-=(b[0]-a[0])/2/z/k;y-=(b[1]-a[1])/2/z;zoom(d(b)/Math.max(d(a),1),...c)}
    P.set(e.pointerId,b);if(mode)draw()});
  for(const k of['pointerup','pointercancel'])v.addEventListener(k,e=>{P.delete(e.pointerId);mode=P.size&&z>1.02?'pan':'';
    if(e.pointerType!='touch'||P.size)return;touched=e.timeStamp;
    if(z>1&&z<1.08){z=1;draw()} // almost whole counts as whole, or the page wouldn't scroll under the finger
    // double tap, done by hand because iOS Safari doesn't reliably send dblclick
    if(k=='pointerup'&&tap&&!tap.moved&&e.timeStamp-tap.t<300){if(tap0&&tap.t-tap0.t<400&&Math.hypot(tap.x-tap0.x,tap.y-tap0.y)<40){tap0=null;twice(e)}else tap0=tap}else tap0=null});
  // two fingers always belong to the picture, never to the page
  for(const k of['touchstart','touchmove'])v.addEventListener(k,e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
  v.addEventListener('pointermove',e=>{if(e.pointerType=='mouse'&&(e.movementX||e.movementY)&&performance.now()-pageMoved>150)armed=true});
  v.addEventListener('pointerleave',()=>armed=false);
  addEventListener('scroll',()=>{if(z<1.02)armed=false},{passive:true});
  v.addEventListener('wheel',e=>{const pinch=e.ctrlKey||e.metaKey,now=performance.now(),inn=e.deltaY<0;
    if(!pinch){if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
      if(z<1.02&&(!armed||!inn)){if(now-last<350&&now-wheelT<350){e.preventDefault();wheelT=now}return}}
    e.preventDefault();wheelT=now;cancelAnimationFrame(anim);const d=Math.max(-60,Math.min(60,e.deltaY*(e.deltaMode==1?16:1)));
    zoom(Math.exp(-d*(pinch?.012:.0045)),...at(e));if(z<1.02){z=1;draw()}last=now},{passive:false});
  // Safari on a Mac reports trackpad pinches with its own events
  v.addEventListener('gesturestart',e=>{e.preventDefault();g0=1});v.addEventListener('gesturechange',e=>{e.preventDefault();if(P.size)return;zoom(e.scale/g0,...at(e));g0=e.scale});
  v.addEventListener('dblclick',e=>{if(e.timeStamp-touched>800)twice(e)});
  const whole=v.parentElement.querySelector('.whole');whole.onclick=()=>glide(1,fx,.5);
  if(fits)fits.onclick=()=>{all=!all;fit();draw()};
  line?.addEventListener('keydown',e=>{if(e.key=='+'||e.key=='=')glide(z*1.8,x+.5/z/k,y+.5/z);else if(e.key=='-')glide(z/1.8,x+.5/z/k,y+.5/z);else if(e.key=='0'||e.key=='Escape')glide(1,fx,.5)});
  line?.addEventListener('input',()=>{moved=true;cut=+line.value;draw()});
  // on a phone, a picture that is only flicked past isn't downloaded
  let near=0;new IntersectionObserver((es,o)=>{const e=es.at(-1),go=()=>{o.disconnect();seen=true;fit();draw()};clearTimeout(near);
    if(e.isIntersecting)phone()&&scrollY>0?near=setTimeout(go,200):go()},{rootMargin:'700px'}).observe(v);
  addEventListener('resize',()=>{if(seen)fit();draw()});
  return{go:k=>{frame=k;draw()},glide,ready:()=>px[0].dataset.ok};
}
