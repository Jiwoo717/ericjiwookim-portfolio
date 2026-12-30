(()=>{
 const sky=document.getElementById('oc-sky'),ctx=sky.getContext('2d');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const shades=['#111111','#303030','#737373','#dedede'];
 const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
 let observation=null,next=0,frame=0,timer=0;
 function daylight(now){
  const [h,m]=clock.format(now).split(':').map(Number);
  const day=(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-Date.UTC(now.getUTCFullYear(),0,0))/86400000;
  const rad=Math.PI/180,lat=33.68*rad,dec=23.44*rad*Math.sin(2*Math.PI*(day-81)/365);
  const b=2*Math.PI*(day-81)/364;
  const eq=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b);
  const utc=now.getUTCHours()*60+now.getUTCMinutes();
  const offset=((h*60+m-utc+2160)%1440)-720;
  const angle=(h*60+m-offset+eq-117.87*4-720)*rad/4;
  return Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(angle)>-.0145;
 }
 function weather(p){
  if(!p||!(Math.abs(Date.now()-Date.parse(p.timestamp))<10800000))return 'clear';
  const text=(p.textDescription||'')+' '+(p.icon||'');
  const speed=w=>(w?.value||0)*(w?.unitCode?.endsWith('m_s-1')?3.6:1);
  if(/rain|drizzle|shower|thunder|tsra/i.test(text))return 'rain';
  if(speed(p.windSpeed)>=25||speed(p.windGust)>=39||/wind|breezy/i.test(text))return 'wind';
  if(/cloud|fog|overcast|mist|\/bkn|\/ovc/i.test(text)||p.cloudLayers?.some(c=>['SCT','BKN','OVC'].includes(c.amount)))return 'cloud';
  return 'clear';
 }
 function report(p){
  const output=document.getElementById('reading');
  const stamp=Date.parse(p?.timestamp);
  const temp=p?.temperature;
  if(!Number.isFinite(stamp)||Math.abs(Date.now()-stamp)>10800000||!Number.isFinite(temp?.value)){
   output.textContent='Weather unavailable';
   return;
  }
  const f=Math.round(temp.unitCode?.endsWith('degF')?temp.value:temp.value*1.8+32);
  const time=new Date(stamp).toLocaleTimeString('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit'});
  output.textContent=[f+'°F',p.textDescription?.trim()||'Conditions unavailable',time+' PT'].join('  ·  ');
 }
 async function refresh(){
  if(simulating||Date.now()<next)return;
  next=Date.now()+900000;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch('https://api.weather.gov/stations/KSNA/observations/latest',{signal:controller.signal,referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error();
   observation=(await response.json()).properties;
  }catch{next=Date.now()+300000}
  finally{clearTimeout(timeout);report(observation);if(active())draw()}
 }
 function rect(x,y,w,h,c){ctx.fillStyle=shades[c];ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 function cloud(x,y,c){
  const rows=[[9,15],[7,18],[6,19],[3,23],[2,25],[1,26],[0,27],[1,26]];
  rows.forEach(([a,b],i)=>rect(x+a,y+i,b-a,1,i>5?1:c));
 }

 const params=new URLSearchParams(location.search);
 const presets={sun:['clear','morning',80],cloud:['cloud','morning',68],rain:['rain','afternoon',62],wind:['wind','morning',65],cold:['clear','morning',48],nap:['clear','afternoon',70],night:['clear','night',64]};
 const preset=Object.hasOwn(presets,params.get('scene'))?presets[params.get('scene')]:null;
 const simulating=!!preset||params.has('preview');
 const controls=document.getElementById('sim');
 const conditions=document.getElementById('conditions'),period=document.getElementById('period'),temp=document.getElementById('temp');
 let simulated;
 function simulate(){
  const degrees=Number(temp.value);
  simulated={temperature:{value:degrees,unitCode:'degF'},timestamp:new Date().toISOString()};
  document.getElementById('degrees').textContent=degrees+'°F';
  document.getElementById('reading').textContent=degrees+'°F · '+conditions.selectedOptions[0].text+' · '+period.selectedOptions[0].text;
  const url=new URL(location.href);
  url.search=new URLSearchParams({preview:'1',sky:conditions.value,time:period.value,temp:temp.value});
  history.replaceState(null,'',url);
  draw();
 }
 function pose(p,mode,day,hour){
  if(mode==='wind'||mode==='rain')return mode;
  const temp=p?.temperature;
  const c=temp?.unitCode?.endsWith('degF')?(temp.value-32)/1.8:temp?.value;
  if(c!=null&&c<(60-32)/1.8&&Math.abs(Date.now()-Date.parse(p.timestamp))<10800000)return 'cold';
  if(!day)return 'night';
  if(hour>=14&&hour<18&&(mode==='cloud'||(c!=null&&c<24)))return 'nap';
  return mode==='cloud'?'cloud':'sun';
 }
 function sprite(x,y,rows,lean=0){
  rows.forEach((row,i)=>{
   const shift=Math.round(lean*(1-i/rows.length));
   for(let j=0;j<row.length;j++)if(row[j]!=='.')rect(x+j+shift,y+i,1,1,+row[j]);
  });
 }
 function tree(x,y,h,wind){
  rect(x,y-h,2,h,1);
  for(let i=0;i<5;i++){
   const w=[4,7,9,8,5][i];
   rect(x-w+wind,y-h-6+i*3,w*2+2,4,1);
  }
  rect(x-5+wind,y-h-4,4,1,2);rect(x-7+wind,y-h-3,2,2,2);
  rect(x,y-h+4,1,h-4,2);
 }
 // A quick crouch, upright stretch and steady gaze, drawn on the same grid.
 let attention=null;
 function alertCat(x,y,state,elapsed){
  const lift=elapsed<65?-3:elapsed<160?4:2;
  const top=y-18-lift;
  rect(x+12,y-3,5,2,2);
  rect(x+16,y-10-lift,2,9+lift,2);
  rect(x+15,y-12-lift,3,3,3);
  rect(x+3,top+9,8,y-top-10,2);
  rect(x+5,top+9,4,y-top-10,3);
  if(state==='cold'){
   rect(x+2,top+10,10,4,2);
   rect(x+2,top+11,10,1,3);
  }
  for(const j of [2,9]){
   rect(x+j,y-2,3,2,3);
   rect(x+j+1,top+11,1,y-top-12,3);
  }
  sprite(x,top,[
   '.3..........3.',
   '.33........33.',
   '.323333333323.',
   '.333333333333.',
   '33333333333333',
   '33333333333333',
   '33333333333333',
   '33333333333333',
   '.333330033333.',
   '..3333333333..',
   '...22222222...'
  ]);
  for(const j of [3,9]){
   rect(x+j,top+5,2,elapsed<65?1:3,0);
   if(elapsed>=65)rect(x+j,top+5,1,1,2);
  }
  if(elapsed>=65&&elapsed<290){
   for(const j of [-2,15]){
    rect(x+j,top-1,1,2,3);
    rect(x+j+(j<0?-1:1),top-2,1,1,3);
   }
  }
 }
 function cat(x,y,state,t,peek=null){
  const wave=Math.sin(t*2.2),blink=t%4<.18,wind=state==='wind',rain=state==='rain';
  const lean=wind?Math.round(3+wave):0;
  const bob=peek===null?Math.round(wave*.65):0;
  // Curled tail, anchored paws and head move independently.
  rect(x+12,y-3,6,2,2);rect(x+17,y-5,2,3,2);
  rect(x+17,y-7+bob,2,3,3);
  const asleep=state==='nap'||state==='night';
  if(asleep){
   const rise=Math.sin(t*1.65)>.25?1:0;
   rect(x+1,y-6,15,6,2);
   rect(x+4,y-8-rise,11,5+rise,2);
   rect(x+9,y-9-rise,5,3,3);
   rect(x,y-2,5,2,3);rect(x+7,y-2,5,2,3);
   const z=Math.floor(t*2)%10;
   sprite(x-5-Math.floor(z/3),y-18-z,['333','..3','.3.','3..','333']);
  }else{
   rect(x+2,y-2,4,2,3);rect(x+10,y-2,4,2,3);
   rect(x+3,y-9,10,7,2);
   rect(x+5,y-8,6,6,3);
  }
  if(state==='cold'){
   rect(x+1,y-8,14,5,2);rect(x+2,y-9,12,2,3);
   for(let j=0;j<5;j++)rect(x+3+j*2,y-6+j%2,1,1,3);
   rect(x+3,y-4,10,1,3);
   if(t%3<1.7)rect(x-3-Math.floor(t%3*2),y-12-Math.floor(t%3*2),2,1,2);
  }
  if(wind){
   rect(x+2,y-9,12,2,3);
   for(let j=0;j<12;j++)rect(x+13+j,y-9+Math.round(2*Math.sin(j*.45-t*6)),1,2,3);
   rect(x-1,y-6,5,2,3);
  }
  const top=asleep?y-13:y-18+bob;
  if(asleep)x-=1;
  sprite(x,top,[
   '.3..........3.',
   '.33........33.',
   '.323333333323.',
   '.333333333333.',
   '33333333333333',
   '33333333333333',
   '33333333333333',
   '33333333333333',
   '.333330033333.',
   '..3333333333..',
   '...22222222...'
  ],lean);
  const face=x+Math.round(lean*.45);
  if(asleep){
   for(const j of [2,9])rect(face+j,top+6,3,1,0);
  }else if(state==='sun'){
   // The paw reaches the temple first, then lifts the frames onto the forehead.
   const lift=peek===null?0:Math.round(4*Math.min(1,Math.max(0,(peek-100)/160)));
   const rim=top+5-lift;
   if(peek!==null){
    for(const j of [3,9]){
     rect(face+j,top+5,2,3,0);
     rect(face+j,top+5,1,1,2);
    }
    const reach=Math.min(1,peek/100);
    const paw=Math.round(y-5-(y-5-rim-1)*reach);
    for(let py=paw;py<y-5;py++){
     const dx=Math.min(4,Math.floor((py-paw)/3));
     rect(face+14-dx,py,2,1,2);
    }
    rect(face+13,paw-1,3,3,3);
    rect(face+13,paw+1,1,1,2);
   }
   rect(face,rim,14,1,0);
   for(const j of [1,8]){
    rect(face+j,rim,5,3,0);
    rect(face+j+1,rim,1,1,2);
   }
  }else{
   for(const j of [3,10])rect(face+j,top+5,wind||blink?2:1,wind||blink?1:2,0);
  }
  if(rain){
   rect(x+14,y-24,1,19,3);
   rect(x+12,y-6,3,2,3);
   const widths=[4,8,10,12,13,14];
   widths.forEach((w,i)=>rect(x+8-w,y-26+i,w*2,1,i<2?3:2));
   for(let j=0;j<5;j++)rect(x-5+j*6,y-20,4,1,3);
   rect(x+7,y-28,2,2,3);
  }
 }
 function draw(){
  const W=sky.width,H=sky.height,now=new Date(),t=reduce.matches?0.6:frame/10;
  const day=simulating?period.value!=='night':daylight(now);
  const mode=simulating?conditions.value:weather(observation);
  const hour=simulating?({morning:10,afternoon:15,night:22})[period.value]:Number(clock.format(now).slice(0,2));
  const state=pose(simulating?simulated:observation,mode,day,hour);
  const ground=H-9,wind=mode==='wind',rain=mode==='rain';
  const x=Math.round(W*.14),y=Math.max(11,Math.round(H*.105)),r=7;
  ctx.clearRect(0,0,W,H);
  if(!day)for(let i=0;i<28;i++)rect((i*79+9)%W,(i*17+6)%Math.max(20,Math.floor(H*.17)),1,1,(t+i)%7<.5?3:1);
  if(!rain){
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    if(i*i+j*j<=r*r&&(day||(i-3)**2+(j+3)**2>42))rect(x+i,y+j,1,1,j>4?2:3);
   }
   if(day)for(let i=0;i<8;i++){
    const a=i*Math.PI/4,d=10+Math.round(Math.sin(t*2));
    for(let j=0;j<2;j++)rect(x+Math.cos(a)*(d+j),y+Math.sin(a)*(d+j),1,1,2);
   }
  }
  // Shared drift prevents overtaking. Local variation stays inside each cloud's slot.
  const span=W+36,drift=t*(wind?28:11);
  const n=Math.min(rain||mode==='cloud'?6:3,Math.max(1,Math.floor(span/35)));
  const gap=span/n;
  for(let i=0;i<n;i++){
   const offset=.07*Math.sin(t*.13+i*2.4);
   const left=((i+.45+offset)*gap+drift)%span-30;
   const height=[.35,1.95,.05,1.4,.82,2.25][i];
   cloud(left,4+height*Math.max(4,H*.039),i%2||rain?1:2);
  }
  if(rain){
   ctx.save();
   ctx.globalAlpha=.8;
   const rainTime=t*.88;
   for(let i=0;i<W*.7;i++){
    const a=(i*47+Math.floor(rainTime*5))%W,b=(i*31+Math.floor(rainTime*(46+i%3*6)))%ground;
    if(a<W*.17||a>W*.83||b<H*.2||b>H*.82)rect(a,b,1,3,i%4?1:2);
   }
   ctx.restore();
  }
  if(wind)for(let i=0;i<12;i++){
   const a=(i*67+t*48)%(W+42)-42,b=i%2?ground-4-i*2:4+i*2;
   rect(a,b,18,1,2);rect(a+18,b-1,6,1,2);rect(a+5,b+3,8,1,1);
  }
  rect(0,ground,W,9,1);rect(0,ground,W,1,2);
  for(let i=0;i<W;i+=7){
   rect(i,ground+3+i%5,2,1,0);
   if(i%3===0){rect(i,ground-2,1,2,2);rect(i+2,ground-1,1,1,2)}
  }
  const bend=wind?Math.round(2+Math.sin(t*5)):0;
  tree(W*.09,ground,19,bend);tree(W*.91,ground,16,bend);
  if(W>230)tree(W*.16,ground,12,bend);
  const bench=Math.round(W*.32);
  rect(bench,ground-5,27,2,2);
  for(const j of [2,23])rect(bench+j,ground-12,2,12,1);
  rect(bench,ground-12,27,2,2);rect(bench,ground-9,27,2,2);
  const catX=Math.round(W*.64)-7;
  if(attention===null)cat(catX,ground,state,t);
  else if(state==='sun')cat(catX,ground,state,t,performance.now()-attention);
  else alertCat(catX,ground,state,performance.now()-attention);
 }
 function active(){return document.body.classList.contains('home')&&!document.hidden}
 function tick(){
  clearTimeout(timer);
  if(!active())return;
  refresh();draw();
  if(!reduce.matches)frame++;
  timer=setTimeout(tick,reduce.matches?60000:attention!==null?32:100);
 }
 function resize(){
  const scale=Math.min(innerWidth<680?3:5,Math.max(2,Math.floor(innerHeight/205)));
  sky.width=Math.ceil(innerWidth/scale);sky.height=Math.ceil(sky.clientHeight/scale);tick();
 }
 if(simulating){
  const [skyName,part,f]=preset||[params.get('sky'),params.get('time'),params.get('temp')||80];
  conditions.value=skyName;period.value=part;temp.value=f;
  if(!conditions.value)conditions.value='clear';
  if(!period.value)period.value='morning';
  document.getElementById('weather-tools').hidden=false;
  document.querySelector('#oc-weather strong').textContent='OC · Preview';
  document.getElementById('oc-weather').removeAttribute('title');
  controls.addEventListener('input',simulate);
  simulate();
 }
 let pending='',fade=null;
 function resetTransition(){
  fade?.cancel();
  fade=null;pending='';attention=null;
 }
 document.querySelectorAll('.choices a').forEach(link=>{
  link.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||
      reduce.matches||!document.body.animate||!active())return;
   event.preventDefault();
   if(pending)return;
   fade?.cancel();
   pending=link.hash;
   attention=performance.now();
   tick();
   fade=document.body.animate([{opacity:1},{opacity:0}],{
    delay:480,duration:230,easing:'ease-in',fill:'forwards'
   });
   fade.onfinish=()=>{if(pending&&document.body.classList.contains('home'))location.hash=pending};
  });
 });
 // Route changes share the same fade. Filters within Projects stay immediate.
 function reveal(){
  resetTransition();
  page();
  window.scrollTo({top:0,behavior:'instant'});
  const selector={home:'.cover h1',about:'.portrait-intro h2',contact:'#contact-view h1'};
  const heading=document.querySelector(selector[document.body.className]||'#project-heading');
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
  if(!reduce.matches&&document.body.animate&&!document.hidden){
   fade=document.body.animate([{opacity:0},{opacity:1}],{duration:290,easing:'ease-out'});
  }
 }
 window.transitionPage=()=>{
  const route=location.hash.slice(1).split('?')[0];
  const section=name=>document.getElementById('study-'+name)||name==='projects'?'projects':
   name==='bio'||name==='about'?'about':name==='contact'?'contact':'home';
  const arrived=pending&&location.hash===pending;
  const same=section(route)===section(document.body.className);
  resetTransition();
  if(same){page();return}
  if(arrived||reduce.matches||!document.body.animate||document.hidden){reveal();return}
  const target=location.hash;
  fade=document.body.animate([{opacity:1},{opacity:0}],{
   duration:230,easing:'ease-in',fill:'forwards'
  });
  fade.onfinish=()=>{if(location.hash===target)reveal()};
 };
 window.addEventListener('pagehide',resetTransition);
 window.addEventListener('pageshow',tick);
 new MutationObserver(resize).observe(document.body,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',resize);
 new ResizeObserver(resize).observe(sky);
 document.addEventListener('visibilitychange',tick);
 reduce.addEventListener('change',tick);
 resize();
})();
