'use strict';

const logo = document.querySelector('.art-mark');
const panel = logo.closest('.hero-art');
const tiles = [...logo.querySelectorAll('i')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animations = [];

function replayLogo() {
  if (reducedMotion.matches) return;

  animations.forEach(animation => animation.cancel());
  animations = tiles.map((tile, index) => tile.animate([
    { opacity: 0, transform: 'translateY(.6rem) scale(.85)' },
    { opacity: 1, transform: 'none' }
  ], {
    duration: 650,
    delay: index * 70,
    easing: 'cubic-bezier(.2,.75,.25,1)',
    fill: 'backwards'
  }));
}

function updateMotionPreference() {
  logo.disabled = reducedMotion.matches;
  if (reducedMotion.matches) animations.forEach(animation => animation.cancel());
}

logo.addEventListener('click', replayLogo);
reducedMotion.addEventListener('change', updateMotionPreference);
updateMotionPreference();

const viewThreshold = .25;
const firstView = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.intersectionRatio >= viewThreshold)) return;

  firstView.disconnect();
  replayLogo();
}, { threshold: viewThreshold });

firstView.observe(panel);
