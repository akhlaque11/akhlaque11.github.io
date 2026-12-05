/* akhlaque.dev: theme switch, navigation, reveal-on-scroll, reviews carousel, contact form */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var THEME_COLORS = { dark: '#070b19', light: '#f7f8fc' };

  function onMediaChange(mql, handler) {
    if (mql.addEventListener) mql.addEventListener('change', handler);
    else if (mql.addListener) mql.addListener(handler);
  }

  function forEach(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  /* ---------- Theme (dark / light) ---------- */
  var themeToggle = document.querySelector('[data-theme-toggle]');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function savedTheme() {
    try {
      var value = localStorage.getItem('theme');
      return value === 'light' || value === 'dark' ? value : null;
    } catch (e) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      /* private mode: the choice just won't be remembered */
    }
  }

  function currentTheme() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', THEME_COLORS[theme]);
    if (themeToggle) {
      var label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
  }

  function switchTheme(theme, origin) {
    if (reduceMotion.matches) {
      applyTheme(theme);
      return;
    }

    // Browsers without View Transitions: quick colour cross-fade
    if (typeof document.startViewTransition !== 'function' || !origin) {
      root.classList.add('theme-anim');
      applyTheme(theme);
      window.setTimeout(function () {
        root.classList.remove('theme-anim');
      }, 450);
      return;
    }

    // Modern browsers: the new theme grows as a circle from the toggle button
    var rect = origin.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var transition = document.startViewTransition(function () {
      applyTheme(theme);
    });

    transition.ready
      .then(function () {
        root.animate(
          {
            clipPath: [
              'circle(0px at ' + x + 'px ' + y + 'px)',
              'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'
            ]
          },
          {
            duration: 650,
            easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      })
      .catch(function () {});
  }

  applyTheme(currentTheme());

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      switchTheme(next, themeToggle);
    });
  }

  // Follow the device setting until the visitor picks a theme themselves
  onMediaChange(window.matchMedia('(prefers-color-scheme: light)'), function (event) {
    if (!savedTheme()) switchTheme(event.matches ? 'light' : 'dark', null);
  });

  /* ---------- Header & mobile navigation ---------- */
  var header = document.querySelector('[data-header]');
  var nav = document.querySelector('[data-nav]');
  var navToggle = document.querySelector('[data-nav-toggle]');

  function setNav(open) {
    nav.classList.toggle('is-open', open);
    if (header) header.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (nav && navToggle) {
    navToggle.addEventListener('click', function () {
      setNav(!nav.classList.contains('is-open'));
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setNav(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setNav(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (nav.classList.contains('is-open') && header && !header.contains(event.target)) setNav(false);
    });

    onMediaChange(window.matchMedia('(min-width: 1024px)'), function (event) {
      if (event.matches) setNav(false);
    });
  }

  if (header) {
    var updateHeader = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  /* ---------- Highlight the section in view ---------- */
  if (nav && 'IntersectionObserver' in window) {
    var links = {};
    forEach(nav.querySelectorAll('a[href^="#"]'), function (link) {
      links[link.getAttribute('href').slice(1)] = link;
    });

    var setActive = function (id) {
      Object.keys(links).forEach(function (key) {
        var active = key === id;
        links[key].classList.toggle('is-active', active);
        if (active) links[key].setAttribute('aria-current', 'location');
        else links[key].removeAttribute('aria-current');
      });
    };

    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );

    forEach(document.querySelectorAll('main section[id]'), function (section) {
      sectionObserver.observe(section);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  forEach(document.querySelectorAll('[data-stagger]'), function (group) {
    forEach(group.children, function (child, index) {
      child.setAttribute('data-reveal', '');
      child.style.setProperty('--reveal-delay', (index % 4) * 90 + 'ms');
    });
  });

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.1 }
    );

    // Only hide what is still below the fold, so nothing on screen ever blinks
    var fold = window.innerHeight * 0.92;
    forEach(document.querySelectorAll('[data-reveal]'), function (el) {
      if (el.getBoundingClientRect().top < fold) return;
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }

  /* ---------- Reviews carousel ---------- */
  var track = document.querySelector('[data-carousel-track]');
  var prevButton = document.querySelector('[data-carousel-prev]');
  var nextButton = document.querySelector('[data-carousel-next]');

  if (track && prevButton && nextButton) {
    var stepSize = function () {
      var first = track.firstElementChild;
      var gap = parseFloat(window.getComputedStyle(track).columnGap) || 20;
      return first ? first.getBoundingClientRect().width + gap : track.clientWidth;
    };

    var updateButtons = function () {
      var max = track.scrollWidth - track.clientWidth - 2;
      prevButton.disabled = track.scrollLeft <= 2;
      nextButton.disabled = track.scrollLeft >= max;
    };

    var scrollCards = function (direction) {
      track.scrollBy({ left: direction * stepSize(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    };

    prevButton.addEventListener('click', function () {
      scrollCards(-1);
    });
    nextButton.addEventListener('click', function () {
      scrollCards(1);
    });

    var ticking = false;
    track.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          updateButtons();
          ticking = false;
        });
      },
      { passive: true }
    );
    window.addEventListener('resize', updateButtons);
    updateButtons();
  }

  /* ---------- Contact form (Web3Forms, falls back to the visitor's email app) ---------- */
  var form = document.querySelector('[data-contact-form]');

  if (form) {
    var CONTACT_EMAIL = 'akhlaque@akhlaque.dev';
    var NEEDS_WEBSITE = ['Free website check', 'Fix a problem on my website'];
    var topicSelect = form.elements.topic;
    var websiteInput = form.elements.website;
    var websiteOptional = form.querySelector('[data-website-optional]');
    var statusBox = form.querySelector('[data-form-status]');
    var submitButton = form.querySelector('[type="submit"]');

    var value = function (name) {
      var el = form.elements[name];
      return el && el.value ? el.value.trim() : '';
    };

    // The website link is only required when the request is about an existing site
    var syncWebsite = function () {
      var required = NEEDS_WEBSITE.indexOf(topicSelect.value) !== -1;
      websiteInput.required = required;
      if (websiteOptional) websiteOptional.hidden = required;
    };

    var showStatus = function (type, message) {
      statusBox.hidden = false;
      statusBox.className = 'form-status is-' + type;
      statusBox.textContent = message;
    };

    topicSelect.addEventListener('change', syncWebsite);
    syncWebsite();

    // Buttons such as "Get a free website check" pre-select the matching option
    forEach(document.querySelectorAll('a[data-topic]'), function (link) {
      link.addEventListener('click', function () {
        topicSelect.value = link.getAttribute('data-topic');
        syncWebsite();
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (form.elements.botcheck && form.elements.botcheck.checked) return;

      var topic = value('topic');
      var hasKey = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value('access_key'));

      // No Web3Forms key yet (or a very old browser): open an email with the details filled in
      if (!hasKey || !window.fetch || !window.FormData) {
        var body = [
          'Name: ' + value('name'),
          'Email: ' + value('email'),
          'Need: ' + topic,
          'Website: ' + (value('website') || '-'),
          '',
          value('message')
        ].join('\n');
        window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(topic + ' request') + '&body=' + encodeURIComponent(body);
        showStatus('info', 'Your email app should open with your details filled in. If it doesn\'t, email ' + CONTACT_EMAIL + ' or message me on WhatsApp.');
        return;
      }

      form.elements.subject.value = topic + ' request from akhlaque.dev';
      submitButton.disabled = true;
      form.setAttribute('aria-busy', 'true');
      showStatus('info', 'Sending your request...');

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      })
        .then(function (response) {
          return response.json().then(function (data) {
            if (!response.ok || !data.success) throw new Error(data.message || 'Request failed');
          });
        })
        .then(function () {
          form.reset();
          syncWebsite();
          showStatus('success', 'Thanks! Your request was sent. I\'ll reply by email.');
        })
        .catch(function () {
          showStatus('error', 'Sorry, the request could not be sent. Please email ' + CONTACT_EMAIL + ' or message me on WhatsApp.');
        })
        .then(function () {
          submitButton.disabled = false;
          form.removeAttribute('aria-busy');
        });
    });
  }

  /* ---------- Footer year ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
})();
