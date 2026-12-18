document.addEventListener('DOMContentLoaded', function () {
  const body = document.body;
  const themeBtn = document.querySelector('.theme-btn');
  const menuBtn = document.querySelector('.menu-btn');
  const links = document.querySelector('.links');
  const isSubPage = document.querySelector('script[src*="../js/script.js"]') !== null;
  const basePath = isSubPage ? '../' : '';

  // 1. Dynamic Footer Year
  document.querySelectorAll('#year, .js-year').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // 2. Theme Switcher (Dark / Light)
  function applyTheme(mode) {
    const isLight = mode === 'light';
    body.classList.toggle('light', isLight);
    if (themeBtn) {
      themeBtn.innerHTML = isLight ? '&#9728; Light' : '&#9790; Dark';
    }
  }

  applyTheme(localStorage.getItem('mode') || 'dark');

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const nextMode = body.classList.contains('light') ? 'dark' : 'light';
      localStorage.setItem('mode', nextMode);
      applyTheme(nextMode);
      showToast(`Switched to ${nextMode} mode`);
    });
  }

  // 3. Accent Color Persistence
  const savedAccent = localStorage.getItem('accent');
  if (savedAccent && savedAccent !== 'cyan') {
    body.setAttribute('data-accent', savedAccent);
  }

  document.querySelectorAll('[data-set-accent]').forEach((btn) => {
    const val = btn.dataset.setAccent;
    if ((savedAccent || 'cyan') === val) btn.classList.add('active');
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-set-accent]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (val === 'cyan') {
        body.removeAttribute('data-accent');
      } else {
        body.setAttribute('data-accent', val);
      }
      localStorage.setItem('accent', val);
      showToast(`Accent color updated to ${val}`);
    });
  });

  // 4. Mobile Menu & Fixed Dropdown Behavior
  if (menuBtn && links) {
    menuBtn.addEventListener('click', () => {
      links.classList.toggle('open');
      menuBtn.textContent = links.classList.contains('open') ? 'Close' : 'Menu';
    });
  }

  const dropdowns = document.querySelectorAll('.dropdown');
  dropdowns.forEach((dd) => {
    const btn = dd.querySelector('.dropbtn');
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const wasOpen = dd.classList.contains('open');
        dropdowns.forEach((other) => other.classList.remove('open'));
        if (!wasOpen) dd.classList.add('open');
      });
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown')) {
      dropdowns.forEach((dd) => dd.classList.remove('open'));
    }
  });

  // 5. Cursor Spotlight Effect on Cards
  document.querySelectorAll('.spotlight-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
  });

  // 6. Smooth Scroll Reveal via IntersectionObserver
  const revealEls = document.querySelectorAll('.show');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('done');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('done'));
  }

  // 7. Generic Interactive Tabs
  document.querySelectorAll('[data-tab-group]').forEach((group) => {
    const groupName = group.dataset.tabGroup;
    const buttons = group.querySelectorAll('[data-tab]');
    const panels = document.querySelectorAll(`[data-tab-panel="${groupName}"]`);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        panels.forEach((panel) => {
          panel.classList.toggle('active', panel.dataset.tabId === target);
        });
      });
    });
  });

  // 8. FAQ Accordions
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      item.parentElement.querySelectorAll('.faq-item').forEach((el) => el.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });

  // 9. Copy-to-Clipboard Buttons
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Copied: ${text}`);
      } catch {
        showToast('Could not copy automatically — please copy manually');
      }
    });
  });

  // 10. Toast Notification Helper
  let toastContainer = document.querySelector('.toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    body.appendChild(toastContainer);
  }

  window.showToast = function (message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = '0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 2600);
  };

  // 11. Global SaaS Command Palette (Ctrl+K / Cmd+K)
  const commands = [
    { label: 'Home — Overview & Live Preview', hint: 'Page', url: `${basePath}index.html` },
    { label: 'About — Story, Skills & Workflow', hint: 'Page', url: `${basePath}about.html` },
    { label: 'Services — Capabilities & Project Estimator', hint: 'Page', url: `${basePath}services.html` },
    { label: 'Projects Hub — All Interactive Apps', hint: 'Page', url: `${basePath}projects.html` },
    { label: 'Resume — Interactive CV & PDF Export', hint: 'Page', url: `${basePath}resume.html` },
    { label: 'Blog — Engineering Articles & Guides', hint: 'Page', url: `${basePath}blog.html` },
    { label: 'Contact — Inquiry Form & Direct Links', hint: 'Page', url: `${basePath}contact.html` },
    { label: 'App: Scientific Calculator Pro', hint: 'Live App', url: `${basePath}projects/calculator.html` },
    { label: 'App: TaskFlow Kanban & To-Do', hint: 'Live App', url: `${basePath}projects/todo.html` },
    { label: 'App: ChronoSuite World Clock & Timer', hint: 'Live App', url: `${basePath}projects/clock.html` },
    { label: 'App: Color & Gradient Studio', hint: 'Live App', url: `${basePath}projects/studio.html` },
    {
      label: 'Toggle Dark / Light Theme',
      hint: 'Action',
      action: () => {
        if (themeBtn) themeBtn.click();
      }
    },
    {
      label: 'Open GitHub Profile (AjayGaikwad-07)',
      hint: 'External',
      action: () => window.open('https://github.com/AjayGaikwad-07', '_blank', 'noopener')
    }
  ];

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.id = 'cmd-palette';
  backdrop.innerHTML = `
    <div class="modal-card" role="dialog" aria-label="Quick Command Palette">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <span class="small">Quick Navigation</span>
        <button type="button" class="btn sm-btn alt-btn" id="cmd-close">ESC</button>
      </div>
      <input type="text" id="cmd-input" class="input-field" placeholder="Type a page, app, or action (e.g. calculator, resume, theme)..." autocomplete="off" />
      <div class="cmd-list" id="cmd-results"></div>
    </div>
  `;
  body.appendChild(backdrop);

  const cmdInput = backdrop.querySelector('#cmd-input');
  const cmdResults = backdrop.querySelector('#cmd-results');
  const cmdClose = backdrop.querySelector('#cmd-close');

  function renderCommands(filter = '') {
    const q = filter.trim().toLowerCase();
    const filtered = commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
    cmdResults.innerHTML = '';
    if (filtered.length === 0) {
      cmdResults.innerHTML = '<p class="text2" style="padding:12px;">No matching commands found.</p>';
      return;
    }
    filtered.forEach((cmd) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-item';
      btn.innerHTML = `<span>${cmd.label}</span><span class="pill">${cmd.hint}</span>`;
      btn.addEventListener('click', () => {
        closeCmdPalette();
        if (cmd.url) {
          window.location.href = cmd.url;
        } else if (cmd.action) {
          cmd.action();
        }
      });
      cmdResults.appendChild(btn);
    });
  }

  function openCmdPalette() {
    backdrop.classList.add('open');
    cmdInput.value = '';
    renderCommands();
    setTimeout(() => cmdInput.focus(), 40);
  }

  function closeCmdPalette() {
    backdrop.classList.remove('open');
  }

  document.querySelectorAll('.cmd-btn, [data-open-cmd]').forEach((btn) => {
    btn.addEventListener('click', openCmdPalette);
  });

  cmdClose.addEventListener('click', closeCmdPalette);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeCmdPalette();
  });
  cmdInput.addEventListener('input', (e) => renderCommands(e.target.value));

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (backdrop.classList.contains('open')) {
        closeCmdPalette();
      } else {
        openCmdPalette();
      }
    } else if (e.key === 'Escape' && backdrop.classList.contains('open')) {
      closeCmdPalette();
    }
  });
});
