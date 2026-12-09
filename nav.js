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

  const moonSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  const sunSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;

  // Apply dark mode: default ON unless user has explicitly turned it off
  const savedMode = localStorage.getItem('darkMode');
  const isDarkSaved = savedMode !== '0'; // null (never set) or '1' → dark
  if (isDarkSaved) {
    document.body.classList.add('dark');
    document.documentElement.classList.remove('dark-init');
  }

  const initIcon = isDarkSaved ? sunSVG : moonSVG;
  const initLabel = isDarkSaved ? 'Light' : 'Dark';
  const initMobileLabel = isDarkSaved ? 'Light mode' : 'Dark mode';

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
    <span id="darkToggleIcon">${initIcon}</span>
    <span id="darkToggleLabel">${initLabel}</span>
  </button>
  <button class="nav-toggle" aria-label="Open menu" onclick="document.querySelector('.mobile-menu').classList.add('open')">
    <span></span><span></span><span></span>
  </button>
</nav>
<div class="mobile-menu">
  <button class="mobile-close" onclick="document.querySelector('.mobile-menu').classList.remove('open')">&times;</button>
  <a href="index.html" onclick="document.querySelector('.mobile-menu').classList.remove('open')">Home</a>
  <a href="work.html" onclick="document.querySelector('.mobile-menu').classList.remove('open')">Work</a>
  <a href="about.html" onclick="document.querySelector('.mobile-menu').classList.remove('open')">About</a>
  <a href="resume.html" onclick="document.querySelector('.mobile-menu').classList.remove('open')">Resume</a>
  <button class="mobile-dark-toggle" id="mobileDarkToggle" aria-label="Toggle dark mode" onclick="window.__toggleDark(); document.querySelector('.mobile-menu').classList.remove('open')">
    <span id="mobileDarkToggleIcon">${initIcon}</span>
    <span id="mobileDarkToggleLabel">${initMobileLabel}</span>
  </button>
</div>
`);

  // Global toggle function
  window.__toggleDark = function() {
    const isDark = document.body.classList.toggle('dark');
    localStorage.setItem('darkMode', isDark ? '1' : '0');
    const icon = document.getElementById('darkToggleIcon');
    const label = document.getElementById('darkToggleLabel');
    const mobileIcon = document.getElementById('mobileDarkToggleIcon');
    const mobileLabel = document.getElementById('mobileDarkToggleLabel');
    const svg = isDark ? sunSVG : moonSVG;
    if (icon) icon.innerHTML = svg;
    if (label) label.textContent = isDark ? 'Light' : 'Dark';
    if (mobileIcon) mobileIcon.innerHTML = svg;
    if (mobileLabel) mobileLabel.textContent = isDark ? 'Light mode' : 'Dark mode';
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
// Waits until the page has fully loaded and the tab is visible, then plays when each badge is actually in view.
(function() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.documentElement.classList.add('ai-anim');
    function show(b, delay) { setTimeout(function() { b.classList.add('ai-in'); }, delay || 0); }
    function watch() {
      var badges = document.querySelectorAll('.ai-badge');
      if (!badges.length) return;
      if (!('IntersectionObserver' in window)) {
        badges.forEach(function(b, i) { show(b, i * 150); });
        return;
      }
      var io = new IntersectionObserver(function(entries) {
        var i = 0;
        entries.forEach(function(e) {
          if (e.isIntersecting) {
            show(e.target, i * 150);
            i++;
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.9, rootMargin: '0px 0px -10% 0px' });
      badges.forEach(function(b) { io.observe(b); });
    }
    function whenVisible() {
      if (document.visibilityState === 'hidden') {
        var onVis = function() {
          if (document.visibilityState !== 'hidden') {
            document.removeEventListener('visibilitychange', onVis);
            watch();
          }
        };
        document.addEventListener('visibilitychange', onVis);
      } else {
        watch();
      }
    }
    function afterLoad() {
      // two frames after load so the first paint has happened before anything animates
      requestAnimationFrame(function() { requestAnimationFrame(whenVisible); });
    }
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad);
  } catch (err) {
    document.documentElement.classList.remove('ai-anim');
  }
})();
