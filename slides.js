const strip=document.querySelector('.slides');
const buttons=document.querySelectorAll('.controls button');
const current=()=>Math.round(strip.scrollLeft/strip.clientWidth);
const count=strip.children.length;
function step(dir){
 const index=(current()+dir+count)%count;
 strip.scrollTo({left:index*strip.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
buttons.forEach((button,i)=>button.onclick=()=>step(i?1:-1));
strip.onscroll=()=>document.querySelector('.controls output').value=(current()+1)+' / '+count;
strip.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
};
