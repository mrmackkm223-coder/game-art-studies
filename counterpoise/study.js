const study = document.querySelector('main');
const plates = [...study.querySelectorAll('figure')];
const controls = study.querySelector('.selector');
const [previous, next] = controls.querySelectorAll('.current button');
const thumbs = [...controls.querySelectorAll('.thumbs button')];
const count = controls.querySelector('.count');
const caption = controls.querySelector('.pose');
const note = controls.querySelector('.note');
const stage = document.querySelector('.plates');
const total = plates.length;
let current = 0;

function show(index) {
  current = (index + total) % total;
  plates.forEach((plate, i) => {
    plate.hidden = i !== current;
    thumbs[i].setAttribute('aria-pressed', String(i === current));
  });
  count.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
  caption.textContent = plates[current].querySelector('figcaption span').textContent;
  note.textContent = plates[current].querySelector('figcaption small').textContent;
  if (study.classList.contains('interactive') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    plates[current].animate?.([{ opacity: .63 }, { opacity: 1 }], { duration: 190, easing: 'ease-out' });
  }
}

thumbs.forEach((thumb, i) => thumb.addEventListener('click', () => show(i)));
previous.addEventListener('click', () => show(current - 1));
next.addEventListener('click', () => show(current + 1));
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
  const targets = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: total - 1 };
  if (!Object.hasOwn(targets, event.key)) return;
  if ((event.key === 'Home' || event.key === 'End') && !study.contains(event.target)) return;
  event.preventDefault();
  show(targets[event.key]);
  if (thumbs.includes(event.target)) thumbs[current].focus();
  if (event.target.closest('figure')) plates[current].querySelector('a').focus();
});

let touch;
let swipeTime = -Infinity;
stage.addEventListener('pointerdown', event => {
  touch = event.pointerType === 'touch' && event.isPrimary ? event : null;
});
stage.addEventListener('pointercancel', () => { touch = null; });
stage.addEventListener('pointerup', event => {
  if (!touch || event.pointerId !== touch.pointerId) return;
  const dx = event.clientX - touch.clientX;
  const dy = event.clientY - touch.clientY;
  touch = null;
  if (Math.abs(dx) > Math.max(48, 1.7 * Math.abs(dy))) {
    swipeTime = performance.now();
    show(current + (dx < 0 ? 1 : -1));
  }
});
stage.addEventListener('click', event => {
  if (event.detail && performance.now() - swipeTime < 300) event.preventDefault();
});

show(0);
controls.hidden = false;
study.classList.add('interactive');
