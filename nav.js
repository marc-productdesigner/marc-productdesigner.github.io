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

  // Chat item entrance animation plays once per browser (again only after 12 hours); every other page load shows it already settled
  try {
    var seenAt = parseInt(localStorage.getItem('chatNavSeenAt') || '0', 10);
    if (seenAt && Date.now() - seenAt < 12 * 3600 * 1000) document.documentElement.classList.add('chat-seen');
    else localStorage.setItem('chatNavSeenAt', String(Date.now()));
  } catch (e) {}

  // AI sparkle (one big four point star and one small), filled with the shared blue to purple gradient
  const aiStar = '<svg class="ai-star" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path class="s1" d="M10 4 Q10.8 11.2 18 12 Q10.8 12.8 10 20 Q9.2 12.8 2 12 Q9.2 11.2 10 4 Z"/>' +
    '<path class="s2" d="M19 1.6 Q19.4 4.6 22.4 5 Q19.4 5.4 19 8.4 Q18.6 5.4 15.6 5 Q18.6 4.6 19 1.6 Z"/></svg>';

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
<svg class="ai-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs><linearGradient id="aiGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--ai-a)"/><stop offset="1" style="stop-color:var(--ai-b)"/></linearGradient></defs></svg>
<nav>
  <a class="nav-logo" href="index.html" aria-label="Marc Laurente, home"><img src="images/ml-logo.webp" alt="Marc Laurente" class="nav-logo-img" /><span class="nav-logo-name" hidden aria-hidden="true">Marc Laurente</span></a>
  <ul class="nav-links">
    <li><a href="index.html"${isActive('index.html')}>Home</a></li>
    <li><a href="work.html"${isWorkActive ? ' class="active"' : ''}>Work</a></li>
    <li><a href="about.html"${isActive('about.html')}>About</a></li>
    <li><a href="resume.html"${isActive('resume.html')}>Resume</a></li>
    <li><a href="chat.html" class="nav-chat"><span class="nc-t">Chat</span>${aiStar}</a></li>
  </ul>
  <a href="chat.html" class="nav-chat nav-chat-pill" aria-label="Chat with Milo, Marc's AI assistant"><span class="nc-t">Chat</span>${aiStar}</a>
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

  // Chat entry point tracking: which button sent the visitor to the chat page (rows in page_views at /chat.html/enter/<source>)
  document.addEventListener('click', function(e) {
    try {
      var a = e.target && e.target.closest ? e.target.closest('a[href="chat.html"]') : null;
      if (!a) return;
      var src = a.closest('.mobile-menu') ? 'menu' : a.classList.contains('nav-chat-pill') ? 'nav-mobile' : a.closest('.nav-links') ? 'nav' : a.classList.contains('hero-learn-more') ? 'hero' : 'other';
      if (localStorage.getItem('_owner') === '1') return;
      if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) { console.log('[chat entry tracking, local preview: not sent]', src); return; }
      var loc = null; try { loc = JSON.parse(sessionStorage.getItem('_loc') || 'null'); } catch (x) {}
      var sid = sessionStorage.getItem('_sid') || (function() { var i = Math.random().toString(36).slice(2); sessionStorage.setItem('_sid', i); return i; })();
      fetch('https://xzprnvdfvzvwuumqythy.supabase.co/rest/v1/page_views', {
        method: 'POST', keepalive: true,
        headers: { 'apikey': 'sb_publishable_LdH4UHznTdm6dcs8g6UcTw_Lm1MR23j', 'Authorization': 'Bearer sb_publishable_LdH4UHznTdm6dcs8g6UcTw_Lm1MR23j', 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify({ page: location.origin + '/chat.html/enter/' + src, referrer: location.href, session_id: sid, scroll_depth: 0, time_on_page: 0, city: loc && loc.city || null, country: loc && loc.country || null, user_agent: navigator.userAgent })
      });
    } catch (err) {}
  }, true);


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
            setTimeout(function() { b.classList.add('ai-in'); setTimeout(function() { b.classList.add('ai-done'); }, 2600); }, early ? 450 : 100);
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

// Project rows: the cover presses flat only while the pointer is over the cover itself
// (not the title or copy). The hit area is the cover's layout box plus its 6px shadow gap,
// so the press does not flicker at the bottom/right edge as the cover moves away.
(function() {
  function init() {
  try {
    document.querySelectorAll('.projects-list .project-row-image').forEach(function(img) {
      var on = false;
      function inside(x, y) {
        var r = img.getBoundingClientRect();
        var off = on ? 6 : 0;
        var l = r.left - off, t = r.top - off;
        return x >= l && x <= l + r.width + 6 && y >= t && y <= t + r.height + 6;
      }
      function set(v) { if (v !== on) { on = v; img.classList.toggle('is-pressed', v); } }
      var row = img.closest('.project-row') || img;
      row.addEventListener('pointermove', function(e) { set(inside(e.clientX, e.clientY)); });
      row.addEventListener('pointerleave', function() { set(false); });
    });
  } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// Owner mode indicator: shown only in a browser marked as mine (opened once with ?me=1), so I can see tracking is off there
(function () {
  function show() {
    try {
      if (localStorage.getItem('_owner') !== '1') return;
      if (document.getElementById('ownerPill')) return;
      var p = document.createElement('div');
      p.id = 'ownerPill';
      p.textContent = 'Owner mode: my visits are not counted';
      p.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;pointer-events:none;background:rgba(26,26,26,.88);color:#fff;font:600 11px/1 system-ui,-apple-system,sans-serif;padding:7px 11px;border-radius:999px;letter-spacing:.01em;opacity:.92;max-width:calc(100vw - 24px);white-space:nowrap';
      document.body.appendChild(p);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
})();
