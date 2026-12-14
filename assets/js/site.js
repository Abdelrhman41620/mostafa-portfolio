/* Mostafa Ragab — portfolio interactions */
(function () {
  'use strict';

  /* ---------- menu ---------- */
  var menu = document.querySelector('.menu');
  var scrim = document.querySelector('.menu-scrim');
  function openMenu() {
    if (!menu) return;
    menu.classList.add('open');
    if (scrim) scrim.classList.add('open');
    document.body.classList.add('locked');
  }
  function closeMenu() {
    if (menu) menu.classList.remove('open');
    if (scrim) scrim.classList.remove('open');
    document.body.classList.remove('locked');
  }
  document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.addEventListener('click', openMenu); });
  document.querySelectorAll('[data-menu-close]').forEach(function (b) { b.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- hover preview on work tiles ---------- */
  var canHover = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (canHover) {
    var hoverTimer = null;
    var activeTile = null;
    function stopPreview() {
      if (hoverTimer) { clearTimeout(hoverTimer); hoverTimer = null; }
      if (activeTile) {
        var box = activeTile.querySelector('.preview');
        if (box) { box.innerHTML = ''; box.style.display = 'none'; }
        activeTile = null;
      }
    }
    document.addEventListener('mouseover', function (e) {
      var tile = e.target.closest('.tile[data-vimeo]');
      if (!tile || tile === activeTile) return;
      stopPreview();
      hoverTimer = setTimeout(function () {
        var box = tile.querySelector('.preview');
        if (!box) return;
        var f = document.createElement('iframe');
        f.src = 'https://player.vimeo.com/video/' + tile.dataset.vimeo +
          '?h=' + tile.dataset.hash +
          '&background=1&autoplay=1&muted=1&loop=1&autopause=0&title=0&byline=0&portrait=0&dnt=1';
        f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
        f.setAttribute('loading', 'lazy');
        f.setAttribute('title', 'Preview: ' + (tile.dataset.title || ''));
        box.appendChild(f);
        box.style.display = 'block';
        activeTile = tile;
      }, 320);
    });
    document.addEventListener('mouseout', function (e) {
      var tile = e.target.closest('.tile[data-vimeo]');
      if (tile && tile === activeTile && !tile.contains(e.relatedTarget)) stopPreview();
    });
    window.addEventListener('scroll', stopPreview, { passive: true });
  }

  /* ---------- endless drag canvas (/work) ---------- */
  var canvas = document.querySelector('.canvas-wrap');
  if (canvas) {
    var field = canvas.querySelector('#field');
    var tile = canvas.querySelector('#tile');
    var hint = canvas.querySelector('#canvas-hint');
    var base = Array.prototype.slice.call(tile.querySelectorAll('.drag-card'));
    var pan = { x: 0, y: 0 };
    var fw = 1, fh = 1, raf = null, drag = null, lastPt = null, lastT = 0;
    var vel = { x: 0, y: 0 };

    function apply() {
      field.style.transform = 'translate3d(' + pan.x.toFixed(2) + 'px,' + pan.y.toFixed(2) + 'px,0)';
    }
    /* keep the pan inside one tile: a whole-tile shift looks identical, so the field never ends */
    function wrapPan() {
      pan.x = pan.x % fw; if (pan.x > 0) pan.x -= fw;
      pan.y = pan.y % fh; if (pan.y > 0) pan.y -= fh;
    }
    var LAYOUT = (function () {
      var el = document.getElementById('layout');
      try { return el ? JSON.parse(el.textContent) : null; } catch (err) { return null; }
    })();
    function hash(str) {
      var h = 2166136261;
      for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
      return h;
    }
    function build() {
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!LAYOUT) { return; }
      /* big enough that a whole cover fits the screen height, with about 3 cm between tiles */
      var W = cw >= 1024 ? Math.round(cw * 0.29) : Math.max(140, Math.round(cw * 0.38));
      var gap = cw >= 1024
        ? Math.min(140, Math.max(104, Math.round(cw * 0.082)))
        : Math.max(24, Math.round(cw * 0.08));
      var H = Math.round(W * 16 / 9);
      var cellW = W + gap, cellH = H + gap;
      var conf = (cw >= 1024 && ch <= cw * 1.35) ? LAYOUT.desk : LAYOUT.phone;
      var bySlug = {};
      base.forEach(function (c) { bySlug[c.dataset.slug] = c; c.style.width = W + 'px'; });
      fw = conf.cols * cellW;
      fh = Math.max(conf.rows * cellH, ch + H + 60);
      var jit = Math.max(4, Math.round(gap * 0.1));
      conf.cells.forEach(function (cell) {
        var c = bySlug[cell.slug];
        if (!c) return;
        var h = hash(cell.slug);
        var jx = (((h % 100) / 100) - 0.5) * 2 * jit;
        var jy = ((((h >>> 9) % 100) / 100) - 0.5) * 2 * jit;
        c.style.left = Math.round(cell.c * cellW + jit + jx) + 'px';
        c.style.top = Math.round(cell.r * cellH + jit + jy) + 'px';
      });
      tile.style.width = fw + 'px';
      tile.style.height = fh + 'px';
      var nx = Math.ceil(cw / fw) + 2;
      var ny = Math.ceil(ch / fh) + 2;
      while (field.firstChild) field.removeChild(field.firstChild);
      /* the live tile sits at the field origin so the playing card is on screen at rest */
      tile.style.left = '0px';
      tile.style.top = '0px';
      field.appendChild(tile);
      for (var j = 0; j < ny; j++) {
        for (var i = 0; i < nx; i++) {
          if (i === 1 && j === 1) continue;
          var copy = tile.cloneNode(true);
          copy.removeAttribute('id');
          copy.style.left = ((i - 1) * fw) + 'px';
          copy.style.top = ((j - 1) * fh) + 'px';
          copy.setAttribute('aria-hidden', 'true');
          /* only the real tile plays: every repeat keeps the still cover */
          Array.prototype.forEach.call(copy.querySelectorAll('.reel'), function (b) {
            b.innerHTML = ''; b.removeAttribute('data-on');
          });
          Array.prototype.forEach.call(copy.querySelectorAll('a'), function (a) { a.setAttribute('tabindex', '-1'); });
          field.appendChild(copy);
        }
      }
      wrapPan();
      apply();
      mountHero();
    }

    /* the middle card plays its video, muted and looping, once the field is built */
    function mountHero() {
      var hero = tile.querySelector('.drag-card.reel-card');
      if (!hero || !hero.dataset.vimeo) return;
      var box = hero.querySelector('.reel');
      if (!box || box.getAttribute('data-on') === '1') return;
      var f = document.createElement('iframe');
      f.src = 'https://player.vimeo.com/video/' + hero.dataset.vimeo +
        '?h=' + hero.dataset.hash +
        '&background=1&autoplay=1&muted=1&loop=1&autopause=0&title=0&byline=0&portrait=0&dnt=1';
      f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
      f.setAttribute('tabindex', '-1');
      f.setAttribute('aria-hidden', 'true');
      f.setAttribute('title', '');
      box.appendChild(f);
      box.setAttribute('data-on', '1');
    }

    function onMove(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 6) {
        drag.moved = true;
        canvas.classList.add('dragging');
        if (hint) hint.classList.add('hide');
      }
      if (!drag.moved) return;
      pan.x = drag.px + dx;
      pan.y = drag.py + dy;
      wrapPan();
      apply();
      var now = performance.now(), dt = now - lastT;
      if (dt > 0) {
        vel.x = (e.clientX - lastPt.x) / dt;
        vel.y = (e.clientY - lastPt.y) / dt;
        lastPt = { x: e.clientX, y: e.clientY };
        lastT = now;
      }
    }
    function endDrag() {
      if (!drag) return;
      var moved = drag.moved;
      drag = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      canvas.classList.remove('dragging');
      if (moved) {
        canvas.dataset.moved = '1';
        if (Math.abs(vel.x) > 0.06 || Math.abs(vel.y) > 0.06) glide();
      }
    }
    function glide() {
      var step = function () {
        pan.x += vel.x * 16;
        pan.y += vel.y * 16;
        vel.x *= 0.93;
        vel.y *= 0.93;
        wrapPan();
        apply();
        if (Math.abs(vel.x) > 0.02 || Math.abs(vel.y) > 0.02) { raf = requestAnimationFrame(step); }
        else { raf = null; }
      };
      raf = requestAnimationFrame(step);
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
      canvas.dataset.moved = '';
      lastPt = { x: e.clientX, y: e.clientY };
      lastT = performance.now();
      vel.x = 0; vel.y = 0;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    });
    canvas.addEventListener('click', function (e) {
      if (canvas.dataset.moved === '1') {
        e.preventDefault();
        e.stopPropagation();
        canvas.dataset.moved = '';
      }
    }, true);

    var rz = null;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(build, 160); });
    build();
  }

  /* ---------- project player ---------- */
  var stage = document.querySelector('.p-stage[data-vimeo]');
  if (stage) {
    var poster = stage.querySelector('.play');
    function start() {
      var f = document.createElement('iframe');
      f.src = 'https://player.vimeo.com/video/' + stage.dataset.vimeo +
        '?h=' + stage.dataset.hash +
        '&autoplay=1&controls=0&title=0&byline=0&portrait=0&dnt=1';
      f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('title', stage.dataset.title || 'Video');
      stage.innerHTML = '';
      stage.appendChild(f);
      stage.classList.add('playing');
    }
    if (poster) poster.addEventListener('click', start);
    stage.addEventListener('click', function (e) {
      if (!stage.classList.contains('playing') && e.target.tagName !== 'IFRAME') start();
    });
    /* if the URL asks for autoplay (deep link from the work grid), start straight away */
    if (location.search.indexOf('play=1') > -1) start();
  }

  /* ---------- contact form -> WhatsApp ---------- */
  var form = document.getElementById('wa-form');
  if (form) {
    var msg = document.getElementById('wa-text');
    var ref = new URLSearchParams(location.search).get('ref');
    if (ref && msg && !msg.value) {
      msg.value = 'Hi Mostafa, I want a video like ' + ref + '. ';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (document.getElementById('wa-name') || {}).value || '';
      var email = (document.getElementById('wa-email') || {}).value || '';
      var body = (msg && msg.value || '').trim();
      var lines = [];
      if (name.trim()) lines.push('Name: ' + name.trim());
      if (email.trim()) lines.push('Email: ' + email.trim());
      if (body) lines.push(body);
      var text = lines.join('\n') || 'Hi Mostafa, I want to talk about a video project.';
      window.open('https://wa.me/201227665736?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
