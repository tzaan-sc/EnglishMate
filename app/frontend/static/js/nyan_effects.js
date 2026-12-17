/* ==========================================================================
   ENGLISHMATE NYAN-STYLE INTERACTIVE EFFECTS ENGINE
   - Random Cute Palette Cat Switcher (Warm Olive / Lavender / Sakura / Sky)
   - Interactive Falling Manifest Cloud ("Bấm thử nè" -> Umbrella Cat!)
   - Interactive Pettable Hero Hoodie Cat (squish, > < eyes, hearts, quotes!)
   - Morphing Floating Pill Landing Navbar + Trailing Scroll Paw Prints
   - Day / Night / Winter Sky Toggle on Landing Page
   - Draggable Floating Pocket Cat Widget (#supportFab)
   - Cat-Perched Onboarding Spotlight Tour Enhancement
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = function () {
    return (
      document.documentElement.classList.contains('reduce-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  };

  /* ------------------------------------------------ 1. Palette Cat Cycler */
  var PALETTES = [
    { id: 'warm',     label: 'Matcha Olive & Mật Ong' },
    { id: 'lavender', label: 'Oải Hương Mộng Mơ' },
    { id: 'sakura',   label: 'Hoa Anh Đào Ngọt Ngào' },
    { id: 'sky',      label: 'Bầu Trời Bạc Hà' },
    { id: 'sunset',   label: 'Hoàng Hôn Ấm Áp' }
  ];

  function applyPalette(schemeId, announce) {
    var root = document.documentElement;
    if (!schemeId || schemeId === 'warm' || schemeId === 'emerald') {
      root.removeAttribute('data-scheme');
      try { localStorage.setItem('em_scheme', 'warm'); } catch (e) {}
    } else {
      root.setAttribute('data-scheme', schemeId);
      try { localStorage.setItem('em_scheme', schemeId); } catch (e) {}
    }

    document.querySelectorAll('.scheme-btn').forEach(function (b) {
      var val = b.getAttribute('data-scheme');
      var active = (val === schemeId) || (schemeId === 'warm' && (val === 'warm' || val === 'emerald'));
      b.classList.toggle('active', active);
    });

    if (announce && typeof window.showToastNotification === 'function') {
      var info = PALETTES.find(function (p) { return p.id === schemeId; });
      if (info) {
        window.showToastNotification('Đã đổi sang bảng màu <strong>' + info.label + '</strong> 🐱', 'info', 'Đổi áo mới cho mèo');
      }
    }
  }

  function initPaletteCatButton() {
    document.querySelectorAll('[data-palette-cycle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var current = localStorage.getItem('em_scheme') || 'warm';
        if (current === 'emerald') current = 'warm';
        var idx = PALETTES.findIndex(function (p) { return p.id === current; });
        var next = PALETTES[(idx + 1) % PALETTES.length];
        btn.classList.remove('is-spinning');
        void btn.offsetWidth;
        btn.classList.add('is-spinning');
        applyPalette(next.id, true);
      });
    });
  }

  /* -------------------------------------------- 2. Goal Falling Manifests */
  var MANIFEST_DROPS = [
    { text: '♥ Aim', bg: '#f497b6', color: '#3a3450' },
    { text: 'Manifest 8.0', bg: '#fce4a6', color: '#3a3450' },
    { text: 'TOEIC 900+', bg: '#b8e8d1', color: '#1f3b2c' },
    { text: 'Idol IELTS', bg: '#d4ccff', color: '#2d2457' },
    { text: 'Tự tin giao tiếp', bg: '#ffd2b3', color: '#452414' },
    { text: '+50 XP ✨', bg: '#fff3c4', color: '#4a3500' }
  ];

  function initGoalCloudDrops() {
    var cloudBtn = document.getElementById('nyanGoalCloudBtn');
    var zone = document.getElementById('nyanGoalDropZone');
    if (!cloudBtn || !zone) return;

    var dropIdx = 0;

    function spawnDrop(extraOffset) {
      if (reduceMotion()) return;
      var item = MANIFEST_DROPS[dropIdx % MANIFEST_DROPS.length];
      dropIdx += 1;

      var pill = document.createElement('span');
      pill.className = 'nyan-falling-badge';
      pill.textContent = item.text;
      pill.style.background = item.bg;
      pill.style.color = item.color;
      var jitter = (Math.random() * 44 - 22) + (extraOffset || 0);
      pill.style.left = 'calc(50% + ' + jitter.toFixed(0) + 'px)';
      zone.appendChild(pill);

      setTimeout(function () {
        if (pill.parentNode) pill.parentNode.removeChild(pill);
      }, 2700);
    }

    cloudBtn.addEventListener('click', function () {
      spawnDrop(-12);
      setTimeout(function () { spawnDrop(14); }, 180);
    });

    // Gentle ambient drop every 3.8s when page is visible
    setTimeout(function () { spawnDrop(0); }, 900);
    setInterval(function () {
      if (!document.hidden && !reduceMotion()) spawnDrop(0);
    }, 3800);
  }

  /* -------------------------------------- 3. Dynamic Time-of-Day Rhythm Sky */
  function initRhythmSky() {
    var card = document.getElementById('nyanRhythmCard');
    if (!card) return;
    var hr = new Date().getHours();
    card.classList.remove('sky-morning', 'sky-afternoon', 'sky-night');
    if (hr >= 5 && hr < 12) card.classList.add('sky-morning');
    else if (hr >= 12 && hr < 18) card.classList.add('sky-afternoon');
    else card.classList.add('sky-night');
  }

  /* -------------------------------- 4. Landing Sky, Morph Nav, Pettable Cat */
  var PET_QUOTES = [
    'Meow~ Học 15 phút mỗi ngày nha! 🐾',
    'Purr~ Xoa đầu nữa đi, nhớ từ siêu nhanh luôn!',
    'Cố lên nào! Tiếng Anh không phụ bạn đâu ✨',
    'Meow! Hôm nay thử 10 từ vựng mới hong? 💛',
    'You got this! Mèo Mate tin bạn làm được 🎉'
  ];

  function initLandingExperience() {
    if (!document.body.classList.contains('landing-page')) return;

    // A. Morphing Floating Pill Navbar on Scroll
    var nav = document.querySelector('.landing-page .app-navbar');
    var pawSteps = document.querySelectorAll('.nyan-paw-step');

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (nav) nav.classList.toggle('is-scrolled', y > 48);

      // Reveal trailing golden paw prints gradually as user scrolls!
      if (pawSteps.length) {
        pawSteps.forEach(function (paw, i) {
          var threshold = 240 + i * 160;
          paw.classList.toggle('is-visible', y > threshold);
        });
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // B. Auto Day vs Starry Night Sky + Toggle Button
    var skyToggle = document.getElementById('nyanSkyToggle');
    var savedSky = null;
    try { savedSky = localStorage.getItem('em_landing_sky'); } catch (e) {}
    var hr = new Date().getHours();
    var isDay = savedSky ? (savedSky === 'day') : (hr >= 6 && hr < 18 && document.documentElement.getAttribute('data-theme') !== 'dark');

    function syncSky(dayMode) {
      document.body.classList.toggle('sky-day-mode', dayMode);
      if (skyToggle) {
        skyToggle.innerHTML = dayMode
          ? '<i class="ph-bold ph-moon-stars"></i>'
          : '<i class="ph-bold ph-sun"></i>';
        skyToggle.title = dayMode ? 'Đổi sang bầu trời đêm tuyết rơi' : 'Đổi sang bầu trời ban ngày';
      }
    }
    syncSky(isDay);

    if (skyToggle) {
      skyToggle.addEventListener('click', function () {
        isDay = !isDay;
        try { localStorage.setItem('em_landing_sky', isDay ? 'day' : 'night'); } catch (e) {}
        syncSky(isDay);
      });
    }

    // C. Spawn Snowflakes / Petals in Landing Sky
    var snowLayer = document.getElementById('nyanSnowLayer');
    if (snowLayer && !reduceMotion()) {
      var glyphs = ['❄', '✦', '•', '❄', '·'];
      for (var i = 0; i < 22; i++) {
        var f = document.createElement('span');
        f.className = 'nyan-snowflake';
        f.textContent = glyphs[i % glyphs.length];
        f.style.left = (Math.random() * 98).toFixed(1) + '%';
        f.style.fontSize = (9 + Math.random() * 11).toFixed(0) + 'px';
        f.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
        f.style.animationDelay = (-Math.random() * 12).toFixed(1) + 's';
        snowLayer.appendChild(f);
      }
    }

    // D. Pettable Giant Hoodie Cat!
    var heroCat = document.getElementById('nyanHeroCatBtn');
    var petBubble = document.getElementById('nyanPetBubble');
    var petCount = 0;
    var bubbleTimer = null;

    if (heroCat) {
      heroCat.addEventListener('click', function (ev) {
        heroCat.classList.remove('is-petted');
        void heroCat.offsetWidth;
        heroCat.classList.add('is-petted');

        // Happy > < eyes briefly!
        var normalEyes = heroCat.querySelector('.nyan-cat-eyes-normal');
        var happyEyes = heroCat.querySelector('.nyan-cat-eyes-happy');
        if (normalEyes && happyEyes) {
          normalEyes.style.display = 'none';
          happyEyes.style.display = 'inline';
          setTimeout(function () {
            normalEyes.style.display = 'inline';
            happyEyes.style.display = 'none';
          }, 1100);
        }

        // Speech bubble
        if (petBubble) {
          petBubble.textContent = PET_QUOTES[petCount % PET_QUOTES.length];
          petBubble.classList.add('is-visible');
          clearTimeout(bubbleTimer);
          bubbleTimer = setTimeout(function () {
            petBubble.classList.remove('is-visible');
          }, 2600);
        }
        petCount += 1;

        // Floating hearts at pointer!
        if (!reduceMotion()) {
          var hearts = ['💗', '✨', '💛', '🐾'];
          for (var h = 0; h < 3; h++) {
            var span = document.createElement('span');
            span.className = 'nyan-floating-heart';
            span.textContent = hearts[(petCount + h) % hearts.length];
            var cx = (ev.clientX || window.innerWidth * 0.72) + (Math.random() * 54 - 27);
            var cy = (ev.clientY || window.innerHeight * 0.6) - 10;
            span.style.left = cx + 'px';
            span.style.top = cy + 'px';
            document.body.appendChild(span);
            (function (el) {
              setTimeout(function () {
                if (el.parentNode) el.parentNode.removeChild(el);
              }, 980);
            })(span);
          }
        }
      });
    }
  }

  /* ----------------------------- 5. Draggable Floating Pocket Cat (#supportFab) */
  function initDraggablePocketCat() {
    var fab = document.getElementById('supportFab');
    if (!fab) return;

    // Restore session drag position if stored
    try {
      var saved = JSON.parse(sessionStorage.getItem('em_pocket_pos') || 'null');
      if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
        var maxX = Math.max(12, window.innerWidth - 72);
        var maxY = Math.max(12, window.innerHeight - 72);
        fab.style.left = Math.min(Math.max(12, saved.x), maxX) + 'px';
        fab.style.top = Math.min(Math.max(12, saved.y), maxY) + 'px';
        fab.style.right = 'auto';
        fab.style.bottom = 'auto';
      }
    } catch (e) {}

    var startX = 0, startY = 0, origX = 0, origY = 0;
    var dragging = false, moved = false;

    fab.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      moved = false;
      var rect = fab.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origX = rect.left;
      origY = rect.top;
      fab.setPointerCapture && fab.setPointerCapture(e.pointerId);
    });

    fab.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        moved = true;
        fab.classList.add('is-dragging');
      }
      if (!moved) return;
      var nx = Math.min(Math.max(8, origX + dx), window.innerWidth - 68);
      var ny = Math.min(Math.max(8, origY + dy), window.innerHeight - 68);
      fab.style.left = nx + 'px';
      fab.style.top = ny + 'px';
      fab.style.right = 'auto';
      fab.style.bottom = 'auto';
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove('is-dragging');
      if (moved) {
        var r = fab.getBoundingClientRect();
        try {
          sessionStorage.setItem('em_pocket_pos', JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) }));
        } catch (e) {}
      }
    }
    fab.addEventListener('pointerup', endDrag);
    fab.addEventListener('pointercancel', endDrag);

    // Prevent Bootstrap modal from opening when user just dragged the cat!
    fab.addEventListener('click', function (e) {
      if (moved) {
        e.preventDefault();
        e.stopImmediatePropagation();
        moved = false;
      }
    }, true);
  }

  /* ------------------------------- 6. Sidebar Collapse Button Hook */
  function initSidebarCollapseBtn() {
    document.querySelectorAll('[data-sidebar-collapse]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var sidebar = document.querySelector('.app-sidebar');
        if (!sidebar) return;
        var collapsed = sidebar.classList.toggle('collapsed');
        try { localStorage.setItem('sidebar_collapsed', collapsed ? 'true' : 'false'); } catch (err) {}
      });
    });
  }

  /* ------------------- 7. Cat Perched on Onboarding Spotlight Tour */
  function initTourCatObserver() {
    if (!window.MutationObserver) return;
    var obs = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType === 1 && node.classList && node.classList.contains('em-tour-overlay')) {
            var card = node.querySelector('.em-tour-card');
            if (card && !card.querySelector('.nyan-tour-perched-cat')) {
              var cat = document.createElement('div');
              cat.className = 'nyan-tour-perched-cat';
              cat.innerHTML =
                '<svg viewBox="0 0 110 72" fill="none" class="w-100 h-100" aria-hidden="true">' +
                '<path d="M22 38L20 12L44 26Z" fill="#8e8e8e"/><path d="M88 38L90 12L66 26Z" fill="#8e8e8e"/>' +
                '<path d="M12 72C12 40 28 22 55 22C82 22 98 40 98 72Z" fill="#8e8e8e"/>' +
                '<circle cx="42" cy="45" r="3" fill="#fff"/><circle cx="68" cy="45" r="3" fill="#fff"/>' +
                '<path d="M48 51C50 54.5 53.5 54.5 55 51.5C56.5 54.5 60 54.5 62 51" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' +
                '<ellipse cx="28" cy="68" rx="10" ry="6" fill="#a2a2a2"/><ellipse cx="82" cy="68" rx="10" ry="6" fill="#a2a2a2"/>' +
                '</svg>';
              card.appendChild(cat);
            }
          }
        });
      });
    });
    obs.observe(document.body, { childList: true });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initPaletteCatButton();
    initGoalCloudDrops();
    initRhythmSky();
    initLandingExperience();
    initDraggablePocketCat();
    initSidebarCollapseBtn();
    initTourCatObserver();
  });
})();
