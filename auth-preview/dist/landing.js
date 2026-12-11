'use strict';

(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const headline = document.getElementById('hero-title');
  const liveLayers = [...document.querySelectorAll('.typing-live-layer')];
  const underline = document.getElementById('hero-underline-path');
  const toggle = document.getElementById('toggle-typing-btn');
  const toggleLabel = document.getElementById('toggle-typing-label');
  const toggleIcon = document.getElementById('toggle-typing-icon');
  const lines = ['Know what', 'matters today.', 'Make time for it.'];
  const chars = [];
  const offsets = [];
  let count = reducedMotion.matches ? lines.join('').length : 0;
  let paused = reducedMotion.matches;
  let direction = 1;
  let typingTimer = 0;

  // Keep the complete headline visible if JavaScript is unavailable; animation is progressive enhancement.
  if (headline && !reducedMotion.matches) headline.classList.add('typing-enhanced');
  lines.forEach((line, index) => {
    const layer = liveLayers[index];
    if (!layer) return;
    offsets[index] = chars.length;
    for (const character of line) {
      const span = document.createElement('span');
      span.className = 'type-char';
      span.textContent = character === ' ' ? '\u00a0' : character;
      layer.appendChild(span);
      chars.push(span);
    }
  });
  const total = chars.length;
  count = reducedMotion.matches ? total : 0;
  const caret = document.createElement('span');
  caret.className = 'typing-caret';
  caret.setAttribute('aria-hidden', 'true');

  function renderTyping() {
    chars.forEach((char, index) => char.classList.toggle('is-typed', index < count));
    const start = offsets[2] ?? 0;
    const progress = Math.max(0, Math.min(1, (count - start) / lines[2].length));
    if (underline) underline.style.strokeDashoffset = String(310 * (1 - progress));
    if (count === 0) liveLayers[0]?.prepend(caret);
    else chars[Math.min(count - 1, total - 1)]?.after(caret);
  }

  function tick() {
    window.clearTimeout(typingTimer);
    if (paused || !total) return;
    if (direction === 1 && count < total) {
      count += 1;
      renderTyping();
      const last = chars[count - 1]?.textContent || '';
      typingTimer = window.setTimeout(tick, last === '.' ? 190 : last === '\u00a0' ? 42 : 56);
    } else if (direction === 1) {
      direction = -1;
      typingTimer = window.setTimeout(tick, 2400);
    } else if (count > 0) {
      count -= 1;
      renderTyping();
      typingTimer = window.setTimeout(tick, 26);
    } else {
      direction = 1;
      typingTimer = window.setTimeout(tick, 480);
    }
  }

  renderTyping();
  if (!paused) typingTimer = window.setTimeout(tick, 350);

  function setTypingPaused(value) {
    paused = value;
    toggle?.setAttribute('aria-pressed', String(paused));
    caret.classList.toggle('is-paused', paused);
    if (paused && count < total * .5) {
      count = total;
      direction = -1;
      renderTyping();
    }
    if (toggleLabel) toggleLabel.textContent = paused ? 'Resume typing' : 'Pause typing';
    if (toggleIcon) {
      toggleIcon.innerHTML = paused
        ? '<path d="M8 5v14l11-7z"/>'
        : '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
    }
    if (!paused) tick();
    else window.clearTimeout(typingTimer);
  }
  toggle?.addEventListener('click', () => setTypingPaused(!paused));

  // Reveal content only when the observer is available; otherwise keep the page fully visible.
  const revealTargets = document.querySelectorAll('.reveal-section');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    document.body.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .12 });
    revealTargets.forEach(target => revealObserver.observe(target));
  } else {
    revealTargets.forEach(target => target.classList.add('is-visible'));
  }

  // Three-step visual choreography in the hero stage.
  const stage = document.getElementById('hero-indigo-stage');
  const pills = [...document.querySelectorAll('[data-stage-step]')];
  const cursor = document.getElementById('stage-cursor');
  const caption = document.getElementById('stage-status-caption');
  const tiles = [0, 1, 3].map(index => document.getElementById('tile-' + index));
  const stageStates = [
    { caption: 'Step 1: Add a task', left: '26%', top: '22%', tile: 0 },
    { caption: 'Step 2: Choose a priority', left: '68%', top: '53%', tile: 2 },
    { caption: 'Step 3: Start focus', left: '28%', top: '80%', tile: 1 }
  ];
  let stageIndex = 0;
  let stageTimer = 0;

  function setStageStep(index) {
    stageIndex = index;
    const state = stageStates[index];
    pills.forEach((pill, i) => {
      pill.classList.toggle('active-pill', i === index);
      pill.setAttribute('aria-pressed', String(i === index));
    });
    tiles.forEach((tile, i) => tile?.classList.toggle('tile-active', i === state.tile));
    if (cursor) {
      cursor.style.left = state.left;
      cursor.style.top = state.top;
    }
    if (caption) caption.textContent = state.caption;
  }
  function startStageCycle() {
    window.clearInterval(stageTimer);
    if (reducedMotion.matches) return;
    stageTimer = window.setInterval(() => setStageStep((stageIndex + 1) % stageStates.length), 3200);
  }
  pills.forEach((pill, index) => pill.addEventListener('click', () => {
    setStageStep(index);
    startStageCycle();
  }));
  if (stage && window.matchMedia('(pointer: fine)').matches && !reducedMotion.matches) {
    stage.addEventListener('pointermove', event => {
      const rect = stage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      stage.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
    });
    stage.addEventListener('pointerleave', () => {
      stage.style.transform = 'perspective(900px) rotateY(0deg) rotateX(0deg)';
    });
  }
  setStageStep(0);
  startStageCycle();

  // Small, self-contained demonstrations in the product cards.
  const taskButton = document.getElementById('demo-task-check');
  const taskLabel = document.getElementById('demo-task-label');
  taskButton?.addEventListener('click', () => {
    const done = taskButton.classList.toggle('is-done');
    taskButton.setAttribute('aria-pressed', String(done));
  });

  const priorityButton = document.getElementById('demo-priority-pill');
  const prioritySub = document.getElementById('demo-priority-sub');
  let scheduled = false;
  priorityButton?.addEventListener('click', () => {
    scheduled = !scheduled;
    prioritySub.textContent = scheduled ? '25 minutes · Scheduled for 10:00 AM' : '25 minutes · Not scheduled';
    priorityButton.setAttribute('aria-pressed', String(scheduled));
  });

  const focusButton = document.getElementById('demo-focus-card');
  const focusTime = document.getElementById('demo-focus-time');
  const focusRing = document.getElementById('demo-focus-ring');
  const focusHint = document.getElementById('demo-focus-hint');
  const circumference = 163.36;
  const totalSeconds = 25 * 60;
  let remaining = totalSeconds;
  let focusTimer = 0;
  focusButton?.addEventListener('click', () => {
    if (focusTimer) {
      window.clearInterval(focusTimer);
      focusTimer = 0;
      focusHint.textContent = 'Paused · Tap to resume';
      return;
    }
    focusHint.textContent = 'Focusing · Tap to pause';
    focusTimer = window.setInterval(() => {
      if (remaining > 0) {
        remaining -= 1;
        focusTime.textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
        focusRing.style.strokeDashoffset = String(circumference * (1 - remaining / totalSeconds));
      } else {
        window.clearInterval(focusTimer);
        focusTimer = 0;
        remaining = totalSeconds;
        focusTime.textContent = '25:00';
        focusRing.style.strokeDashoffset = '0';
        focusHint.textContent = 'Done · Tap to restart';
      }
    }, 1000);
  });

  // Area examples deliberately include study, professional and everyday-life tasks.
  const areaButtons = [...document.querySelectorAll('[data-area]')];
  const areaDot = document.getElementById('area-preview-dot');
  const areaText = document.getElementById('area-preview-text');
  const areaExamples = {
    study: { color: '#6c5ce7', label: 'Classes & study:', task: 'Review lecture notes · 45m' },
    skills: { color: '#1f7a5c', label: 'Skills & learning:', task: 'Practice a new skill · 30m' },
    projects: { color: '#a8557a', label: 'Personal projects:', task: 'Make progress on a project · 60m' },
    life: { color: '#4c5b9c', label: 'Everyday life:', task: 'Evening walk & groceries · 40m' }
  };
  areaButtons.forEach(button => button.addEventListener('click', () => {
    const example = areaExamples[button.dataset.area];
    if (!example) return;
    areaButtons.forEach(item => {
      const selected = item === button;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    if (areaDot) areaDot.style.backgroundColor = example.color;
    if (areaText) {
      areaText.replaceChildren();
      const label = document.createElement('strong');
      label.textContent = example.label + ' ';
      areaText.append(label, document.createTextNode(example.task));
    }
  }));
  areaButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === 0)));

  reducedMotion.addEventListener?.('change', event => {
    if (!event.matches) return;
    window.clearTimeout(typingTimer);
    window.clearInterval(stageTimer);
    if (focusTimer) window.clearInterval(focusTimer);
    paused = true;
    count = total;
    renderTyping();
    revealTargets.forEach(target => target.classList.add('is-visible'));
  });
})();
