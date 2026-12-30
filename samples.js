// Each row contains a label, event count and total opportunities.
const examples=[
{
 id:'payments',name:'Payment declines',field:'Fintech',question:'Where do payments fail?',
 intro:'A checkout team has time to investigate one payment channel. Should it start with the most declines or the highest chance of a decline?',
 unit:'Declines',base:'attempts',rows:[['Web',180,9000],['Mobile',96,1600],['Phone',45,1500],['Portal',56,2800]],
 finding:'Web leads on volume. Mobile has a 6% decline rate, three times the web rate.',
 title:'A smaller channel with a bigger problem',
 method:'Each attempt counts once, including retries. Dividing declines by attempts makes channels comparable. A customer who tries three times can still appear three times.',
 action:'I’d check mobile decline codes by app version first. If mobile matched the web rate, that would mean 64 fewer declines across 1,600 attempts. That estimate assumes the channels serve comparable customers.',
 check:'Group attempts by checkout session and compare eventual success. A retry that succeeds changes the impact on the customer.'
},
{
 id:'pipelines',name:'Late data',field:'Data engineering',question:'Which feed runs late?',
 intro:'A morning dashboard depends on four feeds with different refresh schedules. Frequent jobs get more chances to miss a deadline.',
 unit:'Late runs',base:'scheduled runs',rows:[['Orders',12,240],['Refunds',4,20],['Accounts',3,60],['Ledger',6,100]],
 finding:'Orders missed 12 deadlines. Refunds missed one in five, the least reliable schedule.',
 title:'Measuring the cost of a missed refresh',
 method:'Start with the expected schedule and match each run to a completion time. Count missing runs as late once their deadline passes. A log of completed jobs alone would miss those failures.',
 action:'I’d trace the four late refund runs through their upstream dependencies and add a freshness check before the report refreshes.',
 check:'Measure how many late runs actually delayed a dashboard. A late job can still finish before a reader opens the report.'
},
{
 id:'answers',name:'AI answer review',field:'AI evaluation',question:'Which answers need review?',
 intro:'An internal analytics assistant answers several kinds of questions. A reviewer checks each response against an approved reference answer.',
 unit:'Errors',base:'reviews',rows:[['Definitions',8,200],['Trends',9,100],['Forecasts',6,20],['Lookups',12,400]],
 finding:'Lookups have the most errors. Forecasts fail 6 of 20 checks, a warning from a small sample.',
 title:'Choosing where a person should step in',
 method:'For this example, a response fails if the number, date range or explanation disagrees with the reference. Each response counts once even when several checks fail.',
 action:'I’d route forecast questions to an analyst while testing whether the assistant has access to the right assumptions and time periods.',
 check:'Collect more forecast examples and reserve a separate test set. Check severity alongside frequency because a single misleading answer can matter more than several wording mistakes.'
},
{
 id:'retention',name:'First-month retention',field:'Product analytics',question:'Who comes back?',
 intro:'A launch brought in new customers from four sources. Compare how many returned with the share of each group that came back.',
 unit:'Returners',base:'signups',rows:[['Search',420,1200],['Referrals',180,300],['Partners',220,550],['Social',250,1000]],
 finding:'Search brings back 420 people. Referrals lead on retention at 60%, compared with 35% for search.',
 title:'Separating acquisition size from loyalty',
 method:'Assign each signup to one source. Count a return if the person was active at least once during days 22 through 30. Include only people with a complete 30-day observation window.',
 action:'I’d compare the first actions taken by referred users and search users, then test whether a guided first session helps new users return.',
 check:'Compare similar signup weeks and acquisition costs before moving budget. People who arrive through a friend may already have stronger intent.'
},
{
 id:'support',name:'Support backlog',field:'Service operations',question:'Where is the queue stuck?',
 intro:'At the end of a shift, four queues still have open tickets. Which team needs help clearing requests that have waited more than 24 hours?',
 unit:'Overdue',base:'open tickets',rows:[['Billing',36,240],['Access',14,200],['Disputes',24,60],['Setup',12,100]],
 finding:'Billing has the most overdue tickets. In disputes, 40% of the open queue is already overdue.',
 title:'Choosing between extra capacity and escalation',
 method:'Take one snapshot across all queues. Count each open ticket once and flag tickets older than 24 hours. The denominator includes only open tickets, so this measures backlog age.',
 action:'I’d review the oldest disputes for a common approval bottleneck before assigning more agents. Billing is the first place to look if the goal is clearing the largest number of overdue requests.',
 check:'Compare arrivals, resolutions and reopened tickets across several shifts. A single snapshot cannot tell us whether a queue is growing.'
}];

const el=id=>document.getElementById(id);
const list=document.querySelector('nav > ol');
const more=document.querySelector('nav .more');
const studyIds=Array.from(list.querySelectorAll('a'),a=>a.hash.slice(1));
const pad=n=>String(n).padStart(2,'0');

for(const item of examples){
 const {id,name,field,question,intro,unit,base,title,method,action,check}=item;
 const num=pad(studyIds.push(id));
 more.querySelector('ol').insertAdjacentHTML('beforeend',`<li><a href="#${id}"><small>${num}</small><b>${name} <em>Sample</em></b><span>${field}</span></a></li>`);
 el('profile').insertAdjacentHTML('beforebegin',`<main hidden id="study-${id}">
 <div><small><span class="case-number">Case study &nbsp;/&nbsp; ${num}</span> ${field} &nbsp; / &nbsp; Sample project · fictional data</small>
 <h2>${question}</h2><p>${intro}</p></div>
 <div class="controls"><span>${unit}</span><button class="compare">Show rates</button><button class="quick" aria-expanded="false" aria-controls="tip-${id}">Quick tip</button></div>
 <div class="hint" id="tip-${id}" hidden>Switch between counts and rates. The orange bar marks the largest value. Each rate divides ${unit.toLowerCase()} by ${base}.</div>
 <div class="bars" aria-live="polite"></div>
 <div class="story"><details><summary><span class="expand"><span>Read case study +</span><span>Close case study −</span></span><b>${title}</b></summary>
 <article><h3>How I’d measure it</h3><p>${method}</p></article><article><h3>What I’d do</h3><p>${action}</p></article><article><h3>What to verify</h3><p>${check}</p></article></details></div></main>`);
 el('study-'+id).querySelector('.compare').onclick=e=>{
  drawExample(item,e.currentTarget.getAttribute('aria-pressed')!=='true');
  saveView();
 };
}
function drawExample(item,rates){
 const study=el('study-'+item.id),button=study.querySelector('.compare');
 button.setAttribute('aria-pressed',String(rates));
 button.textContent=rates?'Show counts':'Show rates';
 const values=item.rows.map(([,count,total])=>rates?100*count/total:count);
 const max=Math.max(...values);
 study.querySelector('.bars').innerHTML=item.rows.map(([label,count,total],i)=>
 `<div class="barrow ${values[i]===max?'peak':''}"><span>${label}</span><div><i style="width:${values[i]/max*100}%"></i></div><b>${rates?+values[i].toFixed(1)+'%':count}</b><span>${total.toLocaleString('en-US')} ${item.base}</span></div>`
 ).join('')+'<p>'+item.finding+'</p>';
}


more.querySelector('summary span').textContent='More projects ('+examples.length+')';
function showIndex(id){
 more.open=examples.some(item=>item.id===id);
}
