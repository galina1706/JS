const slider = document.getElementById('slider');
const track = slider.querySelector('.slider__track');
const slides = slider.querySelectorAll('.slide');
const prevBtn = slider.querySelector('.slider__btn--prev');
const nextBtn = slider.querySelector('.slider__btn--next');
const pauseBtn = slider.querySelector('.slider__pause');
const dotsContainer = slider.querySelector('.slider__dots');

const INTERVAL = 3000;
const SWIPE_LIMIT = 50;

let current = 0;
let timerId = null;
let isPlaying = true;

slides.forEach((_, i) => {
  const dot = document.createElement('button');
  dot.className = 'dot';
  dot.setAttribute('aria-label', `Слайд ${i + 1}`);
  dot.addEventListener('click', () => {
    goTo(i);
    restart();
  });
  dotsContainer.appendChild(dot);
});
const dots = dotsContainer.querySelectorAll('.dot');

function goTo(index) {
  current = (index + slides.length) % slides.length;
  track.style.transform = `translateX(-${current * 100}%)`;
  dots.forEach((dot, i) => dot.classList.toggle('active', i === current));
}

const next = () => goTo(current + 1);
const prev = () => goTo(current - 1);

function play() {
  stop();
  timerId = setInterval(next, INTERVAL);
}

function stop() {
  clearInterval(timerId);
}

function restart() {
  if (isPlaying) play();
}

function togglePlay() {
  isPlaying = !isPlaying;
  pauseBtn.textContent = isPlaying ? '❚❚' : '▶';
  pauseBtn.setAttribute('aria-label', isPlaying ? 'Пауза' : 'Відтворити');
  isPlaying ? play() : stop();
}

nextBtn.addEventListener('click', () => { next(); restart(); });
prevBtn.addEventListener('click', () => { prev(); restart(); });
pauseBtn.addEventListener('click', togglePlay);

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { next(); restart(); }
  if (e.key === 'ArrowLeft') { prev(); restart(); }
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlay();
  }
});

let startX = 0;
let deltaX = 0;
let isDragging = false;

slider.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  isDragging = true;
  startX = e.clientX;
  deltaX = 0;
  slider.classList.add('dragging');
  slider.setPointerCapture(e.pointerId);
  stop();
});

slider.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  deltaX = e.clientX - startX;
  const offset = -current * slider.offsetWidth + deltaX;
  track.style.transform = `translateX(${offset}px)`;
});

function endDrag() {
  if (!isDragging) return;
  isDragging = false;
  slider.classList.remove('dragging');

  if (deltaX < -SWIPE_LIMIT) next();
  else if (deltaX > SWIPE_LIMIT) prev();
  else goTo(current);

  restart();
}

slider.addEventListener('pointerup', endDrag);
slider.addEventListener('pointercancel', endDrag);

slider.addEventListener('dragstart', (e) => e.preventDefault());

goTo(0);
play();
