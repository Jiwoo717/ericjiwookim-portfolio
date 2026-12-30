
function page(){
 const [route,query]=location.hash.slice(1).split('?');
 const params=new URLSearchParams(query);
 const id=route==='projects'?'floor':route;
 const projects=studyIds.includes(id);
 const about=['about','bio'].includes(route);
 const contact=id==='contact';
 const home=!projects&&!about&&!contact;
 const links=document.querySelector('.site-links');
 links.hidden=home;
 links.querySelector('.id span').textContent=contact?'Back':'Home';
 links.querySelector('[href="#projects"]').hidden=!about;
 links.querySelector('[href="#about"]').hidden=!projects;
 el('contact-view').hidden=!contact;
 el('email-entry').hidden=contact;
 if(!contact)el('copy-status').textContent='';
 document.body.className=home?'home':about?'about':id;
 document.querySelector('.cover').hidden=!home;
 el('profile').hidden=!about;
 document.querySelector('nav').hidden=!projects;
 document.querySelectorAll('main').forEach(m=>m.hidden=m.id!=='study-'+id);
 document.querySelectorAll('nav a').forEach(a=>{
  const active=a.hash==='#'+id;
  a.classList.toggle('current',active);
  if(active)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
 });
 if(about){
  const roles=params.getAll('role');
  document.querySelectorAll('[data-role]').forEach(d=>d.open=roles.includes(d.dataset.role));
 }
 if(projects){
  showIndex(id);
  const example=examples.find(item=>item.id===id);
  if(example)drawExample(example,params.get('view')==='rate');
  const study=el('study-'+id);
  study.querySelector('details').open=params.has('case');
  study.querySelector('.quick').setAttribute('aria-expanded',String(params.has('tip')));
  study.querySelector('.hint').hidden=!params.has('tip');
  if(id==='audit'){grouped=params.get('group')==='visit';audit()}
  if(id==='rank'){rate=params.get('metric')!=='game';chart()}
  if(id==='floor'){
   const index=slots.indexOf(params.get('time'));
   document.querySelector('input').value=index<0?3:index;
   floor();
  }
 }
 document.title='Eric Kim — '+(home?'Data Analyst':about?'About Me':contact?'Contact':'Projects');
}

// Match the CSS size of the numbers to the rendered floor-plan scale.
const tableLabels=new ResizeObserver(entries=>{
 for(const {target,contentRect:r} of entries){
  const scale=Math.min(r.width/292,r.height/250);
  if(scale)target.style.setProperty('--table-number',(12/scale)+'px');
 }
});
const shifts=[[3,1,2,0,1,0],[5,0,4,1,3,0],[7,1,6,3,4,0],[9,1,7,4,5,0],[8,1,8,2,7,3],[6,0,7,1,8,2],[5,0,4,0,6,1]];
function floor(){
 const n=+document.querySelector('input').value,data=shifts[n],names=['Dining room','Patio','Bar'];
 el('time').textContent=(5+Math.floor(n/2))+(n%2?':30':':00')+' PM';
 let best=0;
 tableLabels.disconnect();
 el('rooms').innerHTML=names.map((name,i)=>{
 const full=data[i*2],wait=data[i*2+1];if(wait>data[best*2+1])best=i;
 let svg='';
 for(let k=0;k<9;k++){
 const v=[2,6,0,7,4,1,5,3,8][k],c=v<wait?'var(--action)':v<full?'#909090':'#363636';
 const seat='<rect x="-14" y="-31" width="28" height="6" rx="3"/>';
 svg+='<g transform="translate('+(50+k%3*96)+' '+(42+Math.floor(k/3)*83)+')" fill="'+c+'">'+[0,90,180,270].map(a=>'<g transform="rotate('+a+')">'+seat+'</g>').join('')+'<rect x="-22" y="-22" width="44" height="44" rx="'+[5,22,11][i]+'"/><text y="0" dominant-baseline="central" text-anchor="middle" fill="'+(v<full?'#111111':'#f4f4f4')+'">'+(i*9+k+1)+'</text></g>';
 }
 return '<section><h3>'+name+'<small>'+full+' / 9 full</small></h3><svg viewBox="0 0 292 250" aria-hidden="true">'+svg+'</svg><small class="'+(wait?'waiting':'')+'">'+wait+' waiting 10+ min</small></section>'
 }).join('');
 el('rooms').querySelectorAll('svg').forEach(svg=>tableLabels.observe(svg));
 el('send').textContent='Send help to the '+names[best].toLowerCase()+'. '+data[best*2+1]+' of its '+data[best*2]+' occupied tables '+(data[best*2+1]===1?'has':'have')+' waited 10+ minutes.';
}
document.querySelector('input').oninput=floor;floor();
let grouped=false;
function audit(){
 const visits=[['081','A','02B','04L','06C'],['082','—','10F'],['083','B','04L','08A'],['084','A','06D']];
 el('sheet').innerHTML='<div><b>Visit ID</b><b>Violation</b><b>Grade</b></div>'+visits.map(([id,g,...codes])=>(grouped?[codes.join(' · ')]:codes).map(c=>'<div><span class="'+(codes.length>1?'repeated':'')+'">'+id+'</span><span>'+c+'</span><span>'+g+'</span></div>').join('')).join('');
 el('total').innerHTML=grouped?'4 visits <i> / 7 violations</i>':'7 rows <i> / ? visits</i>';
 el('group').textContent=grouped?'Show raw rows ↙':'Group by visit ↗';
}
el('group').onclick=()=>{grouped=!grouped;audit()};audit();
// Keep SVG units aligned with CSS pixels when the available width changes.
let chartWidth=0;
new ResizeObserver(([entry])=>{
 const width=Math.round(entry.contentRect.width);
 if(width && width!==chartWidth){chartWidth=width;chart()}
}).observe(el('chart'));
let rate=true;
function chart(){
 const roster=[[24,36],[21,35],[19,32],[17,34],[15,30],[13,17],[12,26],[9,16]];
 const scores=roster.map(([p,m])=>rate?p*36/m:p);
 const order=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]||a-b);
 const w=Math.max(270,el('chart').clientWidth||880),small=w<550;
 const left=small?96:165,right=w-(small?125:184);
 const leftValue=left-(small?30:36),rightValue=right+(small?34:43),minutes=w-(small?26:38);
 const metric=rate?'Pts / 36 min':'Pts / game';
 const headers=small?[[2,'Player'],[leftValue,'PPG'],[rightValue,rate?'Pts/36':'PPG'],[minutes,'Min/G']]:
 [[4,'Player'],[leftValue,'Pts / game'],[rightValue,metric],[minutes,'Min / game']];
 const head=headers.map(([x,t],i)=>`<text x="${x}" y="26" text-anchor="${i?'middle':'start'}">${t}</text>`).join('');
 let lines='',labels='';
 scores.forEach((s,i)=>{
  const y=62+i*44,z=62+order.indexOf(i)*44,hot=i===5,c=hot?'var(--action)':'#aaaaaa';
  const mid=(left+right)/2;
  const line=`<path d="M${left} ${y} C${mid} ${y} ${mid} ${z} ${right} ${z}" stroke="${c}" stroke-width="${hot?6:1.6}" opacity="${hot?1:.6}" fill="none"/>`;
  lines=hot?lines+line:line+lines;
  const name=String.fromCharCode(65+i);
  labels+=`<g fill="${c}" text-anchor="middle"><title>Player ${name} · ${s.toFixed(1)} ${metric} · ${roster[i][1]} min / game</title>
   <circle cx="${left}" cy="${y}" r="5"/><circle cx="${right}" cy="${z}" r="5"/>
   <text x="4" y="${y+6}" text-anchor="start">${small?'':'Player '}${name}</text>
   <text x="${leftValue}" y="${y+6}">${roster[i][0]}</text>
   <text x="${rightValue}" y="${z+6}">${s.toFixed(1)}</text>
   <text x="${minutes}" y="${z+6}">${roster[i][1]}</text></g>`;
 });
 const description=rate?'Player F rises from sixth to first with 27.5 points per 36 minutes in 17 minutes per game. Players D and E tie at 18.0.':'Player F ranks sixth with 13 points per game.';
 el('chart').innerHTML=`<svg viewBox="0 0 ${w} 400" role="img" aria-label="${description}"><g fill="#bbbbbb" class="chart-head">${head}</g>${lines}${labels}</svg>`;
 el('note').textContent=rate?'Player F moves from sixth to first. At 17 minutes a game, that scoring rate is worth checking against a larger sample.':'Player F scores 13 points in just 17 minutes. How does the ranking change with equal playing time?';
 el('metric').textContent=rate?'Per 36 minutes  ⇄':'Per game  ⇄';
}
el('metric').onclick=()=>{rate=!rate;chart()};chart();



document.querySelectorAll('.quick').forEach(button=>{
 button.onclick=()=>{
  const tip=el(button.getAttribute('aria-controls'));
  tip.hidden=!tip.hidden;
  button.setAttribute('aria-expanded',String(!tip.hidden));
 };
});

const slots=['1700','1730','1800','1830','1900','1930','2000'];
function saveView(){
 const id=document.body.className;
 const params=new URLSearchParams();
 if(id==='about'){
  document.querySelectorAll('[data-role][open]').forEach(d=>params.append('role',d.dataset.role));
 }else{
  const study=el('study-'+id);
  if(!study)return;
  if(study.querySelector('.compare[aria-pressed="true"]'))params.set('view','rate');
  if(study.querySelector('details').open)params.set('case','open');
  if(!study.querySelector('.hint').hidden)params.set('tip','open');
  if(id==='audit'&&grouped)params.set('group','visit');
  if(id==='rank'&&!rate)params.set('metric','game');
  if(id==='floor'){
   const index=+document.querySelector('input').value;
   if(index!==3)params.set('time',slots[index]);
  }
 }
 const hash='#'+id+(params.toString()?'?'+params:'');
 if(location.hash!==hash)history.replaceState(null,'',hash);
}
document.querySelectorAll('main details, #profile details').forEach(d=>d.addEventListener('toggle',()=>{
 if(!d.closest('[hidden]'))saveView();
}));
document.querySelectorAll('.quick,#metric,#group').forEach(b=>b.addEventListener('click',saveView));
document.querySelector('input').addEventListener('change',saveView);
window.addEventListener('hashchange',()=>window.transitionPage ? window.transitionPage() : page());
page();

let notificationTimer;
async function copyAddress(){
 const address=el('address');
 const status=el('copy-status');
 clearTimeout(notificationTimer);
 status.textContent='';
 try{
  await navigator.clipboard.writeText(address.textContent);
  if(location.hash!=='#contact')return;
  status.textContent='✓ Email copied to clipboard';
  notificationTimer=setTimeout(()=>status.textContent='',3000);
 }catch{
  if(location.hash!=='#contact')return;
  status.textContent='Copy unavailable. Select the address to copy it manually.';
  notificationTimer=setTimeout(()=>status.textContent='',5500);
 }
}
el('email-entry').addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 location.hash='contact';
 copyAddress();
});
el('copy-email').addEventListener('click',copyAddress);
