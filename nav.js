// Shared navigation injector
(function () {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  function isActive(page) {
    return currentPage === page ? ' class="active"' : '';
  }

  // Photography sub-pages share "photography" active state
  const photoPages = ['fashion.html','engagement.html','kids-newborn.html'];
  const isPhotoActive = photoPages.includes(currentPage);
  const isWorkActive = currentPage === 'work.html' || isPhotoActive || currentPage === 'videography.html' || currentPage === 'logos.html';

  // One persistent icon that morphs between sun and moon (the icon shows the current state).
  // Sun: small solid circle + 8 rays. Moon: circle grows, a second circle slides in to carve the crescent, rays retract.
  function themeIcon(id, isMoon) {
    let rays = '';
    for (let a = 0; a < 360; a += 45) {
      rays += `<line x1="12" y1="2" x2="12" y2="4.2" transform="rotate(${a} 12 12)"/>`;
    }
    return `<svg class="theme-icon${isMoon ? ' is-moon' : ''}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">` +
      `<mask id="${id}"><rect width="24" height="24" fill="#fff"/><circle class="tm-cut" cx="18" cy="7" r="7" fill="#000"/></mask>` +
      `<circle class="tm-core" cx="12" cy="12" r="8" fill="currentColor" mask="url(#${id})"/>` +
      `<g class="tm-rays" stroke="currentColor" stroke-width="2" stroke-linecap="round">${rays}</g></svg>`;
  }

  // Apply dark mode: default ON unless user has explicitly turned it off
  const savedMode = localStorage.getItem('darkMode');
  const isDarkSaved = savedMode !== '0'; // null (never set) or '1' → dark
  if (isDarkSaved) {
    document.body.classList.add('dark');
    document.documentElement.classList.remove('dark-init');
  }

  const initMoon = isDarkSaved; // shows the CURRENT state: moon in dark mode, sun in light mode
  const initLabel = isDarkSaved ? 'Dark' : 'Light';
  const initMobileLabel = isDarkSaved ? 'Dark mode' : 'Light mode';

  document.write(`
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
<nav>
  <a class="nav-logo" href="index.html"><img src="images/ml-logo.webp" alt="Marc Laurente" class="nav-logo-img" /></a>
  <ul class="nav-links">
    <li><a href="index.html"${isActive('index.html')}>Home</a></li>
    <li><a href="work.html"${isWorkActive ? ' class="active"' : ''}>Work</a></li>
    <li><a href="about.html"${isActive('about.html')}>About</a></li>
    <li><a href="resume.html"${isActive('resume.html')}>Resume</a></li>
  </ul>
  <button class="dark-toggle" id="darkToggle" aria-label="Toggle dark mode" onclick="window.__toggleDark()">
    <span id="darkToggleIcon">${themeIcon("tm-d", initMoon)}</span>
    <span id="darkToggleLabel">${initLabel}</span>
  </button>
  <button class="nav-toggle" aria-label="Open menu" aria-expanded="false" onclick="window.__toggleMenu()">
    <span></span><span></span><span></span>
  </button>
</nav>
<div class="mobile-menu">
  
  <a href="index.html" onclick="window.__setMenu(false)">Home</a>
  <a href="work.html" onclick="window.__setMenu(false)">Work</a>
  <a href="about.html" onclick="window.__setMenu(false)">About</a>
  <a href="resume.html" onclick="window.__setMenu(false)">Resume</a>
  <button class="mobile-dark-toggle" id="mobileDarkToggle" aria-label="Toggle dark mode" onclick="window.__toggleDark(); window.__setMenu(false)">
    <span id="mobileDarkToggleIcon">${themeIcon("tm-m", initMoon)}</span>
    <span id="mobileDarkToggleLabel">${initMobileLabel}</span>
  </button>
</div>
`);

  // Mobile menu: the hamburger button morphs into an X and closes the menu
  window.__setMenu = function(open) {
    var menu = document.querySelector('.mobile-menu');
    var btn = document.querySelector('.nav-toggle');
    if (!menu || !btn) return;
    menu.classList.toggle('open', !!open);
    btn.classList.toggle('is-open', !!open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  window.__toggleMenu = function() {
    var menu = document.querySelector('.mobile-menu');
    window.__setMenu(!(menu && menu.classList.contains('open')));
  };
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape') window.__setMenu(false); });
  window.addEventListener('resize', function() { if (window.innerWidth > 900) window.__setMenu(false); });

  // Global toggle function
  window.__toggleDark = function() {
    const isDark = document.body.classList.toggle('dark');
    localStorage.setItem('darkMode', isDark ? '1' : '0');
    const icon = document.getElementById('darkToggleIcon');
    const label = document.getElementById('darkToggleLabel');
    const mobileIcon = document.getElementById('mobileDarkToggleIcon');
    const mobileLabel = document.getElementById('mobileDarkToggleLabel');
    document.querySelectorAll('.theme-icon').forEach(function(s) { s.classList.toggle('is-moon', isDark); });
    if (label) label.textContent = isDark ? 'Dark' : 'Light';
    if (mobileLabel) mobileLabel.textContent = isDark ? 'Dark mode' : 'Light mode';
  };

  // Border trace animation — fires once per browser session on first page load
  if (!sessionStorage.getItem('toggleSeen')) {
    sessionStorage.setItem('toggleSeen', '1');
    setTimeout(function() {
      const btn = document.getElementById('darkToggle');
      if (btn) {
        btn.classList.add('show-trace');
        setTimeout(function() { btn.classList.remove('show-trace'); }, 2400);
      }
    }, 800);
  }

})();
// (patch applied below — border trace on first session visit)

// AI badge entrance animation: fade up, then one shimmer.
// Each badge is picked up the moment it is parsed (no waiting for the whole page or its images),
// and plays as soon as it is actually in view and the tab is visible.
(function() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.documentElement.classList.add('ai-anim');
    var seen = [];
    var io = null;
    // Let the page paint and settle first, so the entrance is actually seen.
    // Right after page load: wait for fonts + a short beat. Later (scrolling): play almost immediately.
    function show(b) {
      var early = performance.now() < 2500;
      var fontsReady = (early && document.fonts && document.fonts.ready)
        ? Promise.race([document.fonts.ready, new Promise(function(r) { setTimeout(r, 1200); })])
        : Promise.resolve();
      fontsReady.then(function() {
        requestAnimationFrame(function() {
          requestAnimationFrame(function() {
            setTimeout(function() { b.classList.add('ai-in'); }, early ? 450 : 100);
          });
        });
      });
    }
    function makeObserver() {
      if (io || !('IntersectionObserver' in window)) return;
      io = new IntersectionObserver(function(entries) {
        entries.forEach(function(e) {
          if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
        });
      }, { threshold: 0.9, rootMargin: '0px 0px -10% 0px' });
    }
    function pick() {
      var badges = document.querySelectorAll('.ai-badge');
      for (var i = 0; i < badges.length; i++) {
        var b = badges[i];
        if (seen.indexOf(b) !== -1) continue;
        seen.push(b);
        if (!('IntersectionObserver' in window)) { show(b); continue; }
        makeObserver();
        io.observe(b);
      }
    }
    // Only start watching once the tab is visible (a tab opened in the background waits until you switch to it)
    var started = false;
    var mo = null;
    function begin() {
      if (started) return;
      started = true;
      pick();
      if ('MutationObserver' in window && document.readyState === 'loading') {
        mo = new MutationObserver(pick);
        mo.observe(document.documentElement, { childList: true, subtree: true });
        document.addEventListener('DOMContentLoaded', function() { pick(); if (mo) mo.disconnect(); });
      }
    }
    if (document.visibilityState === 'hidden') {
      var onVis = function() {
        if (document.visibilityState !== 'hidden') {
          document.removeEventListener('visibilitychange', onVis);
          begin();
        }
      };
      document.addEventListener('visibilitychange', onVis);
    } else {
      begin();
    }
  } catch (err) {
    document.documentElement.classList.remove('ai-anim');
  }
})();
