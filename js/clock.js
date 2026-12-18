document.addEventListener('DOMContentLoaded', function () {
  // 1. LIVE & WORLD CLOCK
  let use24Hour = false;
  const formatBtn = document.getElementById('format-toggle');
  const mainClock = document.getElementById('main-clock');
  const mainDate = document.getElementById('main-date');
  const worldNodes = document.querySelectorAll('.world-time[data-tz]');

  function renderClocks() {
    const now = new Date();
    mainClock.textContent = now.toLocaleTimeString('en-US', {
      hour12: !use24Hour,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    mainDate.textContent = now.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    worldNodes.forEach((node) => {
      node.textContent = now.toLocaleTimeString('en-US', {
        timeZone: node.dataset.tz,
        hour12: !use24Hour,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    });
  }

  formatBtn.addEventListener('click', () => {
    use24Hour = !use24Hour;
    formatBtn.textContent = use24Hour ? '24H Mode' : '12H Mode';
    renderClocks();
  });

  renderClocks();
  setInterval(renderClocks, 1000);

  // 2. PRECISION LAP STOPWATCH
  const swDisplay = document.getElementById('sw-display');
  const swStartBtn = document.getElementById('sw-start');
  const swLapBtn = document.getElementById('sw-lap');
  const swResetBtn = document.getElementById('sw-reset');
  const swLapsEl = document.getElementById('sw-laps');

  let swRunning = false;
  let swStartTime = 0;
  let swElapsed = 0;
  let swInterval = null;
  let laps = [];

  function formatStopwatch(ms) {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const centis = Math.floor((ms % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  }

  swStartBtn.addEventListener('click', () => {
    if (!swRunning) {
      swRunning = true;
      swStartTime = Date.now() - swElapsed;
      swInterval = setInterval(() => {
        swElapsed = Date.now() - swStartTime;
        swDisplay.textContent = formatStopwatch(swElapsed);
      }, 30);
      swStartBtn.textContent = 'Pause';
      swLapBtn.disabled = false;
    } else {
      swRunning = false;
      clearInterval(swInterval);
      swStartBtn.textContent = 'Resume';
    }
  });

  swLapBtn.addEventListener('click', () => {
    if (!swRunning) return;
    laps.unshift(formatStopwatch(swElapsed));
    swLapsEl.innerHTML = laps
      .map((val, idx) => `<div class="lap-row mono"><span>Lap ${laps.length - idx}</span><span>${val}</span></div>`)
      .join('');
  });

  swResetBtn.addEventListener('click', () => {
    swRunning = false;
    clearInterval(swInterval);
    swElapsed = 0;
    laps = [];
    swDisplay.textContent = '00:00.00';
    swStartBtn.textContent = 'Start';
    swLapBtn.disabled = true;
    swLapsEl.innerHTML = '';
  });

  // 3. FOCUS TIMER
  const tmDisplay = document.getElementById('tm-display');
  const tmProgress = document.getElementById('tm-progress');
  const tmStartBtn = document.getElementById('tm-start');
  const tmResetBtn = document.getElementById('tm-reset');
  const presetBtns = document.querySelectorAll('.preset-btn');

  let totalSeconds = 25 * 60;
  let remaining = totalSeconds;
  let tmRunning = false;
  let tmInterval = null;

  function playChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // Ignore if audio context blocked
    }
  }

  function updateTimerUI() {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    tmDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    const pct = totalSeconds > 0 ? (remaining / totalSeconds) * 100 : 0;
    tmProgress.style.width = `${pct}%`;
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      presetBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      clearInterval(tmInterval);
      tmRunning = false;
      tmStartBtn.textContent = 'Start Focus';
      totalSeconds = Number(btn.dataset.mins) * 60;
      remaining = totalSeconds;
      updateTimerUI();
    });
  });

  tmStartBtn.addEventListener('click', () => {
    if (!tmRunning) {
      if (remaining <= 0) remaining = totalSeconds;
      tmRunning = true;
      tmStartBtn.textContent = 'Pause';
      tmInterval = setInterval(() => {
        remaining--;
        updateTimerUI();
        if (remaining <= 0) {
          clearInterval(tmInterval);
          tmRunning = false;
          tmStartBtn.textContent = 'Start Focus';
          playChime();
          if (window.showToast) window.showToast('Focus session complete!');
        }
      }, 1000);
    } else {
      tmRunning = false;
      clearInterval(tmInterval);
      tmStartBtn.textContent = 'Resume';
    }
  });

  tmResetBtn.addEventListener('click', () => {
    clearInterval(tmInterval);
    tmRunning = false;
    remaining = totalSeconds;
    tmStartBtn.textContent = 'Start Focus';
    updateTimerUI();
  });

  updateTimerUI();
});
