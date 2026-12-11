'use strict';

const logo = document.querySelector('.art-mark');
const panel = logo.closest('.hero-art');
const tiles = [...logo.querySelectorAll('i')];
const steps = [...panel.querySelectorAll('.sequence li')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animations = [];

function playHeroSequence() {
  if (reducedMotion.matches) return;

  animations.forEach(animation => animation.cancel());
  const tileDuration = 650;
  const tileStagger = 70;
  const stepsStart = tileDuration + (tiles.length - 1) * tileStagger + 40;
  const tileAnimations = tiles.map((tile, index) => tile.animate([
    { opacity: 0, transform: 'translateY(.6rem) scale(.85)' },
    { opacity: 1, transform: 'none' }
  ], {
    duration: tileDuration,
    delay: index * tileStagger,
    easing: 'cubic-bezier(.2,.75,.25,1)',
    fill: 'backwards'
  }));
  const stepAnimations = steps.map((step, index) => step.animate([
    {},
    {
      offset: .38,
      backgroundColor: '#543b82',
      borderColor: '#e7dcffb8',
      boxShadow: '0 .6rem 1.1rem #170f3355, 0 0 1.1rem #d6c4ff55'
    },
    {}
  ], {
    duration: 500,
    delay: stepsStart + index * 400,
    easing: 'ease-in-out'
  }));
  animations = [...tileAnimations, ...stepAnimations];
}

function updateMotionPreference() {
  logo.disabled = reducedMotion.matches;
  if (reducedMotion.matches) animations.forEach(animation => animation.cancel());
}

logo.addEventListener('click', playHeroSequence);
reducedMotion.addEventListener('change', updateMotionPreference);
updateMotionPreference();

const viewThreshold = .25;
const firstView = new IntersectionObserver(entries => {
  if (!entries.some(entry => entry.intersectionRatio >= viewThreshold)) return;

  firstView.disconnect();
  playHeroSequence();
}, { threshold: viewThreshold });

firstView.observe(panel);

const featureView = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio < .4) continue;

    featureView.unobserve(entry.target);
    if (!reducedMotion.matches) entry.target.classList.add('in-view');
  }
}, { threshold: .4 });

document.querySelectorAll('.feature-illustration').forEach(illustration => featureView.observe(illustration));
