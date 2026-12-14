/* ==========================================================================
   AgencyIO — Premium GSAP motion system
   Requires: js/gsap.min.js + js/ScrollTrigger.min.js (GSAP 3.12.5)
   Everything here is additive: no component markup or CSS is modified.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var body = doc.body;
  var PRELOADER = doc.getElementById('preloader');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var visited = false;
  try { visited = window.sessionStorage.getItem('agencyio-preloaded') === '1'; } catch (err) { /* private mode */ }

  function qs(selector, scope) {
    return (scope || doc).querySelector(selector);
  }
  function qsa(selector, scope) {
    return Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
  }
  function releasePage() {
    if (PRELOADER) PRELOADER.classList.add('is-done');
    body.classList.remove('gsap-locked');
  }

  /* Graceful fallback: never trap the page behind the preloader */
  if (!window.gsap) {
    releasePage();
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger || null;

  if (ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });
  body.classList.add('gsap-locked');

  /* Fallback for browsers without `overflow-x: clip`: avoid keeping the
     legacy wrapper as a nested scroll container that can swallow wheel
     gestures over animated components. */
  if (window.CSS && window.CSS.supports && !window.CSS.supports('overflow-x', 'clip')) {
    var pageWrap = qs('.overflow-wrp');
    if (pageWrap) pageWrap.style.overflow = 'visible';
  }

  /* Some components use `transition: all`, which fights GSAP's staggered
     from() reveals (later targets capture the already-hidden state as their
     end value). Normalise those elements to the properties they actually
     animate on hover so the design stays identical but GSAP stays in full
     control of opacity/transform. */
  [
    ['.nav-link', 'color 0.3s linear, background-color 0.3s linear'],
    ['.h-btn2', 'color 0.4s linear, background-color 0.4s linear, border-color 0.4s linear'],
    ['.filter-btn', 'background-color 0.3s linear, color 0.3s linear'],
    ['.top-cart', 'border-color 0.4s linear'],
    ['.service-item a', 'background-color 0.4s linear, color 0.4s linear'],
    ['.service-view-btn a', 'background-color 0.4s linear, color 0.4s linear'],
    ['.p-btn a', 'background-color 0.3s linear, color 0.3s linear'],
    ['.p-increment-btn, .p-decrement-btn', 'background-color 0.4s linear, color 0.4s linear'],
    ['.checkout-btn', 'background-color 0.2s linear'],
    ['.side-filter', 'width 0.4s ease-in, opacity 0.4s ease-in, visibility 0.4s ease-in']
  ].forEach(function (entry) {
    gsap.set(entry[0], { transition: entry[1] });
  });

  if (reduceMotion) {
    releasePage();
    try { window.sessionStorage.setItem('agencyio-preloaded', '1'); } catch (err) { /* ignore */ }
    return;
  }

  /* ------------------------------------------------------------------ */
  /*  Text splitting (aria-safe, layout-safe)                            */
  /* ------------------------------------------------------------------ */

  function splitWords(el) {
    if (!el || el.dataset.gsapSplit === 'words' || el.children.length) return [];
    var text = el.textContent;
    if (!text || !text.trim()) return [];
    el.setAttribute('aria-label', text.replace(/\s+/g, ' ').trim());
    var frag = doc.createDocumentFragment();
    var inners = [];
    text.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (!part.trim()) {
        frag.appendChild(doc.createTextNode(' '));
        return;
      }
      var mask = doc.createElement('span');
      mask.className = 'gsap-word';
      var inner = doc.createElement('span');
      inner.className = 'gsap-word-inner';
      inner.textContent = part;
      mask.appendChild(inner);
      frag.appendChild(mask);
      inners.push(inner);
    });
    el.textContent = '';
    el.appendChild(frag);
    el.dataset.gsapSplit = 'words';
    return inners;
  }

  function splitChars(el) {
    if (!el || el.dataset.gsapSplit === 'chars' || el.children.length) return [];
    var text = el.textContent.trim();
    if (!text) return [];
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var inners = [];
    text.split('').forEach(function (ch) {
      var mask = doc.createElement('span');
      mask.className = 'gsap-char';
      var inner = doc.createElement('span');
      inner.className = 'gsap-char-inner';
      inner.textContent = ch === ' ' ? '\u00A0' : ch;
      mask.appendChild(inner);
      el.appendChild(mask);
      inners.push(inner);
    });
    el.dataset.gsapSplit = 'chars';
    return inners;
  }

  /* Split only plain-text nodes (keeps styled <span> runs intact) */
  qsa('.hs-title, .h-des, .p-title, #privacy h1, .big-des-title h4').forEach(splitWords);
  qsa('.h-title').forEach(splitChars);

  /* ------------------------------------------------------------------ */
  /*  Reusable motion helpers                                            */
  /* ------------------------------------------------------------------ */

  function float(el, distance, duration, delay) {
    if (!el) return;
    gsap.to(el, {
      y: distance,
      duration: duration || 3.4,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      delay: delay || 0
    });
  }

  function scrollIn(target, vars, triggerEl, start) {
    if (!target) return null;
    var isList = target instanceof Array;
    if (isList && !target.length) return null;
    vars = vars || {};
    if (ScrollTrigger) {
      vars.scrollTrigger = {
        trigger: triggerEl || (isList ? target[0] : target),
        start: start || 'top 88%',
        toggleActions: 'play none none none'
      };
    }
    return gsap.from(target, vars);
  }

  function hoverTilt(elements, max, lift) {
    elements.forEach(function (el) {
      if (!el || el.dataset.tilt === '1') return;
      el.dataset.tilt = '1';
      el.classList.add('gsap-tilt');
      gsap.set(el, { transformPerspective: 1000 });
      var rotX = gsap.quickTo(el, 'rotationX', { duration: 0.5, ease: 'power2.out' });
      var rotY = gsap.quickTo(el, 'rotationY', { duration: 0.5, ease: 'power2.out' });
      var moveY = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power2.out' });
      var active = false;
      el.addEventListener('mouseenter', function () {
        active = true;
        moveY(-(lift || 10));
      });
      el.addEventListener('mousemove', function (event) {
        if (!active) return;
        var rect = el.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width - 0.5;
        var py = (event.clientY - rect.top) / rect.height - 0.5;
        rotY(px * max * 2);
        rotX(-py * max * 2);
      });
      el.addEventListener('mouseleave', function () {
        active = false;
        rotX(0);
        rotY(0);
        moveY(0);
      });
    });
  }

  function initCardZoom(cards) {
    cards.forEach(function (card) {
      var img = qs('img', card);
      if (!img || img.dataset.zoom === '1') return;
      img.dataset.zoom = '1';
      card.addEventListener('mouseenter', function () {
        gsap.to(img, { scale: 1.07, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
      });
      card.addEventListener('mouseleave', function () {
        gsap.to(img, { scale: 1, duration: 0.7, ease: 'power2.out', overwrite: 'auto' });
      });
    });
  }

  function countUp(el) {
    if (!el || el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var node = null;
    while (walker.nextNode()) {
      var candidate = walker.currentNode;
      if (!/\d/.test(candidate.nodeValue)) continue;
      if (candidate.parentElement && candidate.parentElement.closest('del')) continue;
      node = candidate;
      break;
    }
    if (!node) {
      delete el.dataset.counted;
      return;
    }
    var original = node.nodeValue;
    var match = original.match(/\d[\d,]*(\.\d+)?/);
    if (!match) return;
    var raw = match[0].replace(/,/g, '');
    var target = parseFloat(raw);
    if (!isFinite(target)) return;
    var decimals = raw.indexOf('.') > -1 ? raw.split('.')[1].length : 0;
    var counter = { v: 0 };
    var paint = function () {
      node.nodeValue = original.replace(match[0], counter.v.toFixed(decimals));
    };
    paint();
    var tween = { v: target, duration: 1.4, ease: 'power2.out', onUpdate: paint };
    if (ScrollTrigger) {
      tween.scrollTrigger = { trigger: el, start: 'top 94%', once: true };
    }
    gsap.to(counter, tween);
  }

  /* ------------------------------------------------------------------ */
  /*  Preloader                                                          */
  /* ------------------------------------------------------------------ */

  function initPreloader(done) {
    if (!PRELOADER || visited) {
      releasePage();
      done();
      return;
    }

    var brand = qs('#preloader-brand', PRELOADER);
    if (brand && !brand.children.length) {
      'AgencyIO'.split('').forEach(function (ch, i) {
        var span = doc.createElement('span');
        span.className = 'pl-char' + (i > 5 ? ' pl-accent' : '');
        span.textContent = ch;
        brand.appendChild(span);
      });
    }

    var chars = qsa('.pl-char', PRELOADER);
    var fill = qs('.preloader-fill', PRELOADER);
    var num = qs('.preloader-count-num', PRELOADER);
    var inner = qs('.preloader-inner', PRELOADER);
    var glow = qs('.preloader-glow', PRELOADER);
    var orbits = qsa('.preloader-orbit', PRELOADER);
    var metas = qsa('.preloader-meta', PRELOADER);
    var tagline = qs('.preloader-tagline', PRELOADER);
    var panels = qsa('.preloader-panels span', PRELOADER);
    var counter = { v: 0 };
    var exiting = false;

    gsap.set(chars, { yPercent: 125, rotate: 8, opacity: 0 });
    gsap.set([tagline].concat(metas), { opacity: 0, y: 10 });
    gsap.set([num, fill], { opacity: 0 });
    gsap.set(fill, { scaleX: 0 });
    gsap.set(orbits, { scale: 0.82, opacity: 0 });

    gsap.timeline()
      .to(chars, { yPercent: 0, rotate: 0, opacity: 1, duration: 0.9, stagger: 0.045, ease: 'power3.out' }, 0.1)
      .to(orbits, { scale: 1, opacity: 1, duration: 1.2, stagger: 0.12, ease: 'power2.out' }, 0.15)
      .to([num, fill], { opacity: 1, duration: 0.4 }, 0.4)
      .to(tagline, { opacity: 1, y: 0, duration: 0.7 }, 0.5)
      .to(metas, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 }, 0.6)
      .to(counter, {
        v: 100,
        duration: 1.85,
        ease: 'power2.inOut',
        onUpdate: function () {
          if (num) num.textContent = Math.round(counter.v);
          gsap.set(fill, { scaleX: counter.v / 100 });
        }
      }, 0.35)
      .add(exit, '+=0.2');

    if (orbits[0]) gsap.to(orbits[0], { rotate: 360, duration: 14, repeat: -1, ease: 'none' });
    if (orbits[1]) gsap.to(orbits[1], { rotate: -360, duration: 20, repeat: -1, ease: 'none' });
    if (glow) gsap.to(glow, { scale: 1.15, opacity: 0.72, duration: 3, yoyo: true, repeat: -1, ease: 'sine.inOut' });

    function exit() {
      if (exiting) return;
      exiting = true;
      gsap.timeline({
        onComplete: function () {
          releasePage();
          try { window.sessionStorage.setItem('agencyio-preloaded', '1'); } catch (err) { /* ignore */ }
          done();
        }
      })
        .to(inner, { y: -30, opacity: 0, duration: 0.55, ease: 'power2.in' }, 0)
        .to([glow].concat(orbits), { opacity: 0, duration: 0.5 }, 0)
        .to(metas, { opacity: 0, duration: 0.3 }, 0)
        .to(panels, {
          yPercent: -100,
          duration: 0.95,
          ease: 'power4.inOut',
          stagger: { each: 0.06, from: 'center' }
        }, 0.3);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Page entrance                                                      */
  /* ------------------------------------------------------------------ */

  function initIntro() {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.05 });
    var nav = qs('nav');

    if (nav) {
      tl.from(nav, { y: -90, opacity: 0, duration: 0.9 }, 0)
        .from(qsa('.navbar-brand'), { scale: 0.6, opacity: 0, rotate: -6, duration: 0.8, ease: 'back.out(1.7)' }, 0.1)
        .from(qsa('.navbar-collapse .nav-link'), { y: -16, opacity: 0, duration: 0.55, stagger: 0.05 }, 0.2)
        .from(qsa('.navbar-collapse .nav-search, .navbar-collapse .nav-cart'), { y: -12, opacity: 0, duration: 0.55, stagger: 0.08 }, 0.32);
    }

    var hero = qs('.hero');
    if (!hero) return;

    tl.fromTo(hero,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'power4.inOut', clearProps: 'clipPath' }, 0.1)
      .from(qsa('.hs-title .gsap-word-inner'), { yPercent: 130, opacity: 0, duration: 0.8, stagger: 0.06 }, 0.55)
      .from(qsa('.h-title .gsap-char-inner'), { yPercent: 130, rotate: 8, duration: 1, stagger: 0.05, ease: 'power4.out' }, 0.65)
      .from(qsa('.h-des .gsap-word-inner'), { yPercent: 130, opacity: 0, duration: 0.7, stagger: 0.012 }, 0.85)
      .from(qsa('.h-button > a'), { y: 26, opacity: 0, duration: 0.7, stagger: 0.1, ease: 'back.out(1.6)' }, 1.05)
      .from(qsa('.h-right'), { x: 70, opacity: 0, duration: 1.1 }, 0.6)
      .from(qsa('.h-right img'), { scale: 1.16, duration: 1.3, ease: 'power3.out' }, 0.6)
      .add(function () { float(qs('.h-right img'), 16, 3.6); }, 1.9);
  }

  /* ------------------------------------------------------------------ */
  /*  Scroll choreography                                                */
  /* ------------------------------------------------------------------ */

  function initMastheads() {
    qsa('.common-title, .main-common-title, .big-des-title, .search-title').forEach(function (head) {
      var overlay = qs('.title-overlay', head);
      var mainTitle = qs('.main-title', head);
      var words = qsa('.gsap-word-inner', head);
      var config = ScrollTrigger
        ? { scrollTrigger: { trigger: head, start: 'top 90%', toggleActions: 'play none none none' } }
        : {};
      var tl = gsap.timeline(config);

      if (overlay) {
        tl.fromTo(overlay,
            { opacity: 0, scale: 1.16, filter: 'blur(14px)' },
            { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.2 }, 0);
        if (ScrollTrigger) {
          gsap.to(overlay, {
            yPercent: -16,
            ease: 'none',
            scrollTrigger: { trigger: head, start: 'top bottom', end: 'bottom top', scrub: true }
          });
        }
      }

      if (words.length) {
        tl.from(words, { yPercent: 140, opacity: 0, duration: 0.9, stagger: 0.05, ease: 'power4.out' }, 0.15);
      } else {
        var target = mainTitle || qs('h1, h2', head) || head;
        tl.fromTo(target,
            { clipPath: 'inset(-12% 100% -12% 0%)', opacity: 0.3 },
            { clipPath: 'inset(-12% 0% -12% 0%)', opacity: 1, duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' }, 0.1);
      }
    });
  }

  function initLandingSections() {
    var filterBar = qs('.service-cat');
    if (filterBar) {
      scrollIn(qsa('.filter-btn', filterBar), {
        y: 18, opacity: 0, scale: 0.8, duration: 0.55, stagger: 0.06, ease: 'back.out(1.8)'
      }, filterBar, 'top 92%');
    }

    var carts = qs('.service-carts');
    if (carts) {
      var serviceCards = qsa('.service-item', carts);
      scrollIn(serviceCards, {
        y: 80, opacity: 0, rotateX: -12, transformPerspective: 900, duration: 1, stagger: 0.12
      }, carts, 'top 88%');
      hoverTilt(serviceCards, 6, 10);
      initCardZoom(serviceCards);
    }

    var viewBtn = qs('.service-view-btn a');
    if (viewBtn) scrollIn(viewBtn, { y: 26, opacity: 0, duration: 0.7 }, '.service-view-btn', 'top 96%');

    var pricingRow = qs('.pricing-all');
    if (pricingRow) {
      var priceCards = qsa('.price-cart', pricingRow);
      scrollIn(priceCards, {
        y: 90, opacity: 0, rotateY: -12, transformPerspective: 900, duration: 1.05, stagger: 0.14
      }, pricingRow, 'top 86%');
      hoverTilt(priceCards, 5, 12);
      scrollIn(qsa('.p-point-list li', pricingRow), {
        x: -14, opacity: 0, duration: 0.45, stagger: 0.04
      }, pricingRow, 'top 78%');
      qsa('.p-price', pricingRow).forEach(countUp);
    }

    var ptTag = qs('.pt-tag');
    if (ptTag) float(ptTag, -8, 3, 0.4);

    var contact = qs('.contact-wrp');
    if (contact) {
      scrollIn(qsa('.con-left > div', contact), {
        x: -40, opacity: 0, duration: 0.8, stagger: 0.12
      }, contact, 'top 85%');

      var form = qs('.con-right form', contact);
      if (form) {
        var formTl = gsap.timeline(ScrollTrigger
          ? { scrollTrigger: { trigger: contact, start: 'top 85%' } }
          : {});
        formTl.fromTo(form,
            { clipPath: 'inset(0% 0% 100% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power4.inOut', clearProps: 'clipPath' }, 0)
          .from(qsa('.form-group', form), { y: 26, opacity: 0, duration: 0.6, stagger: 0.08 }, 0.25)
          .from(qs('button', form), { y: 20, opacity: 0, scale: 0.9, duration: 0.6, ease: 'back.out(1.6)' }, 0.65);
      }
    }

    if (ScrollTrigger && qs('.hero')) {
      gsap.to(qs('.h-right'), {
        yPercent: -9,
        ease: 'none',
        scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: 0.6 }
      });
    }
  }

  function initListingSections() {
    var srFilter = qs('.sr-filter');
    if (srFilter) {
      scrollIn(Array.prototype.slice.call(srFilter.children), {
        y: 20, opacity: 0, duration: 0.6, stagger: 0.1
      }, srFilter, 'top 94%');
    }

    qsa('.side-filter').forEach(function (side) {
      scrollIn(side, { x: -50, opacity: 0, duration: 1 }, '.service-wrp', 'top 88%');
      scrollIn(qsa('.tag-title, .top-title', side), { y: 18, opacity: 0, duration: 0.6 }, side, 'top 88%');
      scrollIn(qsa('.tag-item', side), {
        scale: 0.7, opacity: 0, duration: 0.5, stagger: 0.04, ease: 'back.out(2)'
      }, side, 'top 86%');
      scrollIn(qsa('.top-cart', side), {
        x: -26, opacity: 0, duration: 0.7, stagger: 0.1
      }, side, 'top 80%');
      initCardZoom(qsa('.top-cart', side));
    });

    qsa('.service-list').forEach(function (list) {
      var items = qsa('.service-single', list);
      scrollIn(items, {
        y: 70, opacity: 0, scale: 0.96, duration: 0.85, stagger: 0.08
      }, list, 'top 92%');
      hoverTilt(items, 5, 8);
      initCardZoom(items);
    });

    var pager = qsa('.page-counter a');
    if (pager.length) {
      scrollIn(pager, {
        y: 16, opacity: 0, scale: 0.6, duration: 0.5, stagger: 0.04, ease: 'back.out(2)'
      }, '.page-counter', 'top 96%');
    }

    qsa('.page-result').forEach(countUp);
  }

  function initProductSections() {
    var box = qs('#product-box');
    if (box) {
      var imageWrap = qs('.product-img', box);
      var image = qs('img', box);

      if (image) {
        gsap.fromTo(image,
            { clipPath: 'inset(0% 0% 100% 0%)', scale: 1.12 },
            {
              clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.3,
              ease: 'power4.out', clearProps: 'clipPath,transform',
              scrollTrigger: ScrollTrigger ? { trigger: box, start: 'top 92%' } : undefined
            });
      }

      scrollIn(qsa('.product-details > *', box), {
        y: 34, opacity: 0, duration: 0.8, stagger: 0.1
      }, box, 'top 88%');
      scrollIn(qsa('.p-title .gsap-word-inner', box), {
        yPercent: 140, opacity: 0, duration: 0.9, stagger: 0.04, ease: 'power4.out'
      }, box, 'top 90%');
      qsa('.ps-price', box).forEach(countUp);
      scrollIn(qsa('.p-tags p', box), {
        scale: 0.7, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'back.out(2)'
      }, '.p-tags', 'top 96%');

      if (imageWrap && ScrollTrigger) {
        gsap.to(imageWrap, {
          yPercent: -6,
          ease: 'none',
          scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
        });
      }
    }

    var desc = qs('.big-decription');
    if (desc) {
      scrollIn(qsa('.desc-left p, .desc-left li', desc), {
        y: 24, opacity: 0, duration: 0.7, stagger: 0.06
      }, desc, 'top 88%');

      var video = qs('.desc-right a', desc);
      if (video) {
        gsap.timeline(ScrollTrigger
          ? { scrollTrigger: { trigger: desc, start: 'top 85%' } }
          : {})
          .fromTo(video,
            { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0 },
            { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' }, 0);
      }

      var descRight = qs('.desc-right', desc);
      if (descRight && ScrollTrigger) {
        gsap.to(descRight, {
          yPercent: -5,
          ease: 'none',
          scrollTrigger: { trigger: desc, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
        });
      }

      var play = qs('.desc-right i', desc);
      if (play) gsap.to(play, { opacity: 0.72, duration: 1.3, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }

    qsa('.rel-ser-wrp').forEach(function (wrap) {
      var items = qsa('.service-single', wrap);
      scrollIn(items, { y: 70, opacity: 0, duration: 0.85, stagger: 0.1 }, wrap, 'top 90%');
      hoverTilt(items, 5, 8);
      initCardZoom(items);
    });
  }

  function initCartSections() {
    var main = qs('#cart-main');
    if (!main) return;

    var cards = qsa('.product-card', main);
    scrollIn(cards, { x: -60, opacity: 0, duration: 0.8, stagger: 0.1 }, '.cart-product', 'top 90%');
    hoverTilt(cards, 3, 6);
    initCardZoom(cards);

    scrollIn(qs('.cart-checkout', main), { x: 70, opacity: 0, duration: 1 }, main, 'top 82%');
    scrollIn(qsa('.cart-checkout > *', main), {
      y: 24, opacity: 0, duration: 0.6, stagger: 0.09
    }, '.cart-checkout', 'top 84%');

    qsa('.card-price, .order-amount h4, .total-discount h4, .total-ammount h4', main).forEach(countUp);
  }

  function initMobilePage() {
    var wrap = qs('.mobile');
    if (!wrap) return;

    scrollIn(qsa('.mobile-details > *', wrap), {
      y: 40, opacity: 0, duration: 0.9, stagger: 0.12
    }, wrap, 'top 88%');
    scrollIn(qsa('.app-download a', wrap), {
      y: 24, opacity: 0, scale: 0.8, duration: 0.6, stagger: 0.12, ease: 'back.out(1.8)'
    }, wrap, 'top 78%');

    var mockup = qs('.mobile-mockup', wrap);
    var mockupImg = qs('img', wrap);
    if (mockup) {
      gsap.fromTo(mockup,
          { opacity: 0, y: 60 },
          {
            opacity: 1, y: 0, duration: 1.2, ease: 'power3.out',
            scrollTrigger: ScrollTrigger ? { trigger: wrap, start: 'top 85%' } : undefined,
            onComplete: function () { float(mockupImg, 14, 4.2); }
          });
      if (ScrollTrigger) {
        gsap.to(mockup, {
          yPercent: -7,
          ease: 'none',
          scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
        });
      }
    }
  }

  function initLegalSections() {
    var privacy = qs('#privacy');
    if (!privacy) return;

    var title = qs('h1', privacy);
    if (title) {
      var words = qsa('.gsap-word-inner', title);
      if (words.length) {
        scrollIn(words, {
          yPercent: 140, opacity: 0, duration: 1, stagger: 0.05, ease: 'power4.out'
        }, title, 'top 94%');
      } else {
        scrollIn(title, { y: 30, opacity: 0, duration: 0.9 }, title, 'top 94%');
      }
    }

    scrollIn(qsa('p', privacy), { y: 28, opacity: 0, duration: 0.85, stagger: 0.14 }, privacy, 'top 86%');
  }

  function initFooter() {
    qsa('#footer').forEach(function (footer) {
      var tl = gsap.timeline(ScrollTrigger
        ? { scrollTrigger: { trigger: footer, start: 'top 92%' } }
        : {});

      tl.from(qs('.f-col1', footer), { y: 60, opacity: 0, duration: 1 }, 0)
        .from(qsa('.f-col1 p', footer), { y: 24, opacity: 0, duration: 0.8 }, 0.2)
        .from(qs('.f-col2', footer), { x: 50, opacity: 0, duration: 0.9 }, 0.1)
        .from(qsa('.f-col2 li', footer), { x: 26, opacity: 0, duration: 0.5, stagger: 0.06 }, 0.3)
        .from(qsa('.f-col3 > *', footer), { y: 28, opacity: 0, duration: 0.7, stagger: 0.1 }, 0.2)
        .from(qs('.f-copy', footer), { opacity: 0, y: 12, duration: 0.6 }, 0.5);

      var brand = qs('.f-col1 h2', footer);
      if (brand && ScrollTrigger) {
        gsap.to(brand, {
          yPercent: -10,
          ease: 'none',
          scrollTrigger: { trigger: footer, start: 'top bottom', end: 'bottom bottom', scrub: 0.8 }
        });
      }
    });
  }

  function initScroll() {
    if (ScrollTrigger) {
      var progress = doc.createElement('div');
      progress.className = 'gsap-progress';
      progress.innerHTML = '<span></span>';
      body.appendChild(progress);
      gsap.to(progress.firstChild, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: body, start: 'top top', end: 'bottom bottom', scrub: 0.35 }
      });

      var nav = qs('nav');
      if (nav) {
        ScrollTrigger.create({
          trigger: body,
          start: 'top -40',
          end: 99999,
          onEnter: function () { nav.classList.add('gsap-nav-scrolled'); },
          onLeaveBack: function () { nav.classList.remove('gsap-nav-scrolled'); }
        });
      }
    }

    initMastheads();
    initLandingSections();
    initListingSections();
    initProductSections();
    initCartSections();
    initMobilePage();
    initLegalSections();
    initFooter();

    qsa('.p-price, .ps-price, .card-price, .page-result, .top-cart p, .service-single p').forEach(countUp);
  }

  /* ------------------------------------------------------------------ */
  /*  Micro-interactions                                                 */
  /* ------------------------------------------------------------------ */

  function magnetic(elements, strength) {
    elements.forEach(function (el) {
      if (!el || el.dataset.magnet === '1') return;
      el.dataset.magnet = '1';
      var moveX = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
      var moveY = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
      el.addEventListener('mousemove', function (event) {
        var rect = el.getBoundingClientRect();
        moveX(((event.clientX - rect.left) / rect.width - 0.5) * strength * 2);
        moveY(((event.clientY - rect.top) / rect.height - 0.5) * strength * 2);
      });
      el.addEventListener('mouseleave', function () {
        moveX(0);
        moveY(0);
      });
    });
  }

  function initInteractions() {
    var burger = qs('#nav-burger');
    if (burger) {
      burger.addEventListener('click', function () {
        gsap.fromTo('.mobile-nav-list li',
          { x: 55, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.55, stagger: 0.06, delay: 0.15, ease: 'power3.out', overwrite: 'auto' });
        gsap.fromTo('.mobile-nav-list li a',
          { y: 18 },
          { y: 0, duration: 0.5, stagger: 0.06, delay: 0.15, ease: 'power3.out', overwrite: 'auto' });
        gsap.fromTo('#nav-cross',
          { rotate: -90, scale: 0.6, opacity: 0 },
          { rotate: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)', overwrite: 'auto' });
        gsap.fromTo('#mobile-nav-menu .nav-search',
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.5, delay: 0.1, overwrite: 'auto' });
      });
    }

    qsa('.filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        gsap.fromTo(btn, { scale: 0.88 }, {
          scale: 1, duration: 0.5, ease: 'back.out(2.4)', overwrite: 'auto'
        });
        var visible = qsa('.service-item').filter(function (item) {
          return item.style.display !== 'none';
        });
        if (!visible.length) return;
        gsap.fromTo(visible, { y: 28, scale: 0.94 }, {
          y: 0, scale: 1, duration: 0.7, stagger: 0.05, ease: 'power2.out',
          overwrite: 'auto', clearProps: 'transform'
        });
      });
    });

    qsa('.cart-trash').forEach(function (trash) {
      trash.addEventListener('mouseenter', function () {
        gsap.to(trash, { rotate: -12, scale: 1.15, duration: 0.3, overwrite: 'auto' });
      });
      trash.addEventListener('mouseleave', function () {
        gsap.to(trash, { rotate: 0, scale: 1, duration: 0.3, overwrite: 'auto' });
      });
      trash.addEventListener('click', function () {
        var card = trash.closest ? trash.closest('.product-card') : null;
        if (!card) return;
        gsap.to(card, {
          x: 70, opacity: 0, scale: 0.94, duration: 0.45, ease: 'power2.in',
          onComplete: function () { card.remove(); }
        });
      });
    });

    qsa('button, .h-btn1, .h-btn2, .p-btn a, .service-view-btn a, .service-item a, .checkout-btn, .page-counter a')
      .forEach(function (el) {
        if (el.dataset.press === '1') return;
        el.dataset.press = '1';
        el.addEventListener('pointerdown', function () {
          gsap.to(el, { scale: 0.94, duration: 0.16, overwrite: 'auto' });
        });
        el.addEventListener('pointerup', function () {
          gsap.to(el, { scale: 1, duration: 0.45, ease: 'back.out(3)', overwrite: 'auto' });
        });
        el.addEventListener('pointerleave', function () {
          gsap.to(el, { scale: 1, duration: 0.3, overwrite: 'auto' });
        });
      });

    if (!window.matchMedia('(pointer: coarse)').matches) {
      magnetic(qsa('.h-btn1, .h-btn2, .service-view-btn a, .p-btn a, .checkout-btn, .social-links a, .social-links-footer a, .page-counter a'), 8);
    }
  }

  function initPageTransition() {
    var links = qsa('a[href]').filter(function (link) {
      var href = link.getAttribute('href') || '';
      if (!href || href.charAt(0) === '#') return false;
      if (/^(mailto:|tel:|javascript:)/i.test(href)) return false;
      if (link.target === '_blank' || link.hasAttribute('download')) return false;
      return /\.html(?:#.*)?$/i.test(href);
    });

    links.forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (typeof event.button === 'number' && event.button !== 0) return;
        var href = link.getAttribute('href');
        if (!href) return;

        /* Same-page hash links keep the native smooth scroll */
        try {
          var target = new URL(link.href, window.location.href);
          var here = new URL(window.location.href);
          if (target.pathname === here.pathname && target.hash) return;
        } catch (err) { /* ignore URL parsing issues */ }

        event.preventDefault();

        var overlay = doc.createElement('div');
        overlay.className = 'gsap-transition';
        overlay.innerHTML = '<span></span><span></span><span></span><span></span><span></span>';
        body.appendChild(overlay);

        var panels = qsa('span', overlay);
        gsap.set(panels, { yPercent: 101 });
        try { window.sessionStorage.setItem('agencyio-preloaded', '1'); } catch (err) { /* ignore */ }

        gsap.to(panels, {
          yPercent: 0,
          duration: 0.7,
          ease: 'power4.inOut',
          stagger: { each: 0.05, from: 'edges' },
          onComplete: function () { window.location.href = href; }
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  Boot                                                               */
  /* ------------------------------------------------------------------ */

  initInteractions();
  initPageTransition();

  initPreloader(function () {
    initIntro();
    initScroll();
    if (ScrollTrigger) {
      window.addEventListener('load', function () { ScrollTrigger.refresh(); });
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(function () { ScrollTrigger.refresh(); });
      }
    }
  });
})();
