const gallery = document.querySelector('#work');
const toolbar = document.querySelector('.browse');
const [back, forward] = toolbar.querySelectorAll('button');
const statusText = toolbar.querySelector('output');
function measure() {
  const step = gallery.children.length > 1
    ? gallery.children[1].offsetLeft - gallery.children[0].offsetLeft
    : gallery.clientWidth;
  const visible = Math.max(1, Math.round(gallery.clientWidth / step));
  const start = Math.round(gallery.scrollLeft / step);
  return {step,visible,start};
}
function update() {
  const {visible,start} = measure();
  const total = gallery.children.length;
  toolbar.hidden = total <= visible;
  back.disabled = start === 0;
  forward.disabled = start + visible >= total;
  statusText.textContent = (start+1) + '–' + Math.min(start+visible,total) + ' / ' + total;
}
function move(direction) {
  const {step,visible,start} = measure();
  gallery.scrollTo({left:(start + direction*visible)*step,
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
back.onclick = () => move(-1);
forward.onclick = () => move(1);
gallery.addEventListener('scroll',update);
gallery.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  const item = event.target.closest('.print');
  if (!item) return;
  const next = event.key==='ArrowRight'?item.nextElementSibling:item.previousElementSibling;
  next?.focus();
});
new ResizeObserver(update).observe(gallery);
update();
