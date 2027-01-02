/* Haebom Bookstore — storefront logic (vanilla JS, no dependencies) */
(function () {
  'use strict';

  var STORES = { gumroad: 'Gumroad', payhip: 'Payhip', kofi: 'Ko-fi', booth: 'BOOTH', ctee: '크티' };
  var TAB_DEFS = [
    { key: 'all', label: 'All' },
    { key: 'fiction', label: 'Fiction' },
    { key: 'philosophy', label: 'Philosophy' },
    { key: 'history', label: 'History' },
    { key: 'poetry', label: 'Poetry & Drama' },
    { key: 'children', label: 'Children' },
    { key: 'essays', label: 'Essays' },
    { key: 'korean', label: 'Korean Edition' },
    { key: 'live', label: 'LIVE Only' }
  ];
  var PRIORITY = ['en100', 'en098', 'en096', 'en097', 'en099', 'en084', 'en083', 'en080', 'en091', 'en094', 'en095', 'en004', 'en005', 'en006', 'en007', 'en008', 'en009', 'en010'];

  var state = {
    books: [], byId: {}, illustrations: {},
    tab: 'all', sort: 'featured', query: '', page: 1, perPage: 24
  };
  var lastFocus = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── cover markup ─────────────────────────────────────────── */
  function coverHTML(b, lazy) {
    if (b._cover) {
      return '<img src="' + esc(b._cover) + '" alt="Cover of ' + esc(b.title) + ' by ' + esc(b.author) +
        '" loading="' + (lazy ? 'lazy' : 'eager') + '" decoding="async" width="640" height="960">';
    }
    var edition = b.lang === 'ko' ? 'Korean Edition' : (b.edition === 'Edition A' ? 'Edition A' : 'Haebom Edition');
    return '<div class="cover-fallback" role="img" aria-label="' + esc(b.title + ' — ' + b.author + ', typographic cover') + '">' +
      '<div class="cf-k">Haebom · Classic Library</div>' +
      '<div class="cf-t">' + esc(b.title) + '</div>' +
      '<div class="cf-rule"></div>' +
      '<div class="cf-a">' + esc(b.author) + '</div>' +
      '<div class="cf-b">' + esc(edition) + '</div>' +
      '</div>';
  }

  function badgeHTML(b) {
    if (b.live) return '<span class="badge live">Live</span>';
    if (b.lang === 'ko') return '<span class="badge ko">한국어</span>';
    return '<span class="badge">Edition A</span>';
  }

  function cardHTML(b) {
    var n = b.offers.length;
    var stateTxt = b.live
      ? '<span class="c-state on">Available' + (n > 1 ? ' · ' + n + ' stores' : '') + '</span>'
      : '<span class="c-state">Coming soon</span>';
    return '<article class="card" tabindex="0" role="button" data-id="' + esc(b.id) + '" aria-label="' + esc(b.title + ' by ' + b.author + (b.live ? ' — available now' : ' — coming soon')) + '">' +
      '<div class="c-cover">' + coverHTML(b, true) + badgeHTML(b) + '</div>' +
      '<div class="c-title">' + esc(b.title) + '</div>' +
      '<p class="c-author">' + esc(b.author) + '</p>' +
      '<div class="c-foot"><span class="c-price">' + esc(b.priceLabel) + '</span>' + stateTxt + '</div>' +
      '</article>';
  }

  /* ── ordering ─────────────────────────────────────────────── */
  function rankOf(b) {
    var p = PRIORITY.indexOf(b.id);
    if (p >= 0) return p;
    if (b.live) {
      if (b.edition === 'Edition A') return 40 + state.books.indexOf(b);
      if (b.edition === 'English Edition') return 120 + state.books.indexOf(b);
      if (b.edition === 'Korean Edition') return 200 + state.books.indexOf(b);
    }
    return 1000 + state.books.indexOf(b);
  }
  function hasCover(b) { return b._cover ? 0 : 1; }

  function sorted(list) {
    var arr = list.slice();
    if (state.sort === 'price_asc') {
      arr.sort(function (a, b) { return a.price - b.price || rankOf(a) - rankOf(b); });
    } else if (state.sort === 'price_desc') {
      arr.sort(function (a, b) { return b.price - a.price || rankOf(a) - rankOf(b); });
    } else if (state.sort === 'title') {
      arr.sort(function (a, b) { return a.title.localeCompare(b.title); });
    } else {
      arr.sort(function (a, b) {
        if (a.live !== b.live) return a.live ? -1 : 1;
        return rankOf(a) - rankOf(b);
      });
    }
    return arr;
  }

  /* ── hero ─────────────────────────────────────────────────── */
  function renderHero() {
    var f = state.byId['en100'];
    if (!f) return;
    $('#f-cover').innerHTML = coverHTML(f, false);
    $('#f-title').textContent = f.title;
    $('#f-author').innerHTML = '<b>' + esc(f.author) + '</b>' + (f.lifespan ? ' <span>(' + esc(f.lifespan) + ')</span>' : '') + ' · Edited &amp; annotated by Haebom';
    $('#f-blurb').textContent = f.blurb;
    $('#f-meta').innerHTML = '<li class="live">Available now</li><li>PDF · Instant download</li><li>' + esc(f.pages) + ' pages</li><li>Full Text</li><li>Verified Public Domain</li>';
    $('#f-price').innerHTML = esc(f.priceLabel) + '<small>USD · DIGITAL EDITION</small>';
    var buy = f.offers[0];
    var btn = $('#f-buy');
    if (buy) {
      btn.href = buy.url;
      btn.target = '_blank';
      btn.rel = 'noopener';
      btn.textContent = 'Buy on ' + (STORES[buy.store] || buy.store) + ' — ' + buy.price;
    }
    $('#f-detail').onclick = function () { openModal(f.id); };

    var hl = ['en098', 'EN_761', 'B33_05'].map(function (id) { return state.byId[id]; }).filter(Boolean);
    $('#side-hl').innerHTML = hl.map(function (b) {
      var kicker = b.live ? ('LIVE · ' + b.offers.map(function (o) { return STORES[o.store] || o.store; }).join(' · ')) : 'FEATURED';
      var thumb = b._cover
        ? '<img src="' + esc(b._cover) + '" alt="" loading="lazy" decoding="async">'
        : '<span class="hl-ph"></span>';
      return '<button class="hl" data-id="' + esc(b.id) + '" aria-label="Open ' + esc(b.title) + '">' + thumb +
        '<span class="hl-box"><span class="hl-kicker">' + esc(kicker) + '</span>' +
        '<span class="hl-t">' + esc(b.title) + '</span>' +
        '<span class="hl-a">' + esc(b.author) + ' · ' + esc(b.priceLabel) + '</span></span></button>';
    }).join('');
  }

  /* ── shelves ──────────────────────────────────────────────── */
  function renderShelf(blockId, list, limit) {
    var block = $('#' + blockId);
    if (!block) return;
    var scroller = $('.scroller', block);
    scroller.innerHTML = list.slice(0, limit).map(cardHTML).join('');
  }

  function renderShelves() {
    var live = state.books.filter(function (b) { return b.live; });
    var pocket = state.books.filter(function (b) { return b.price <= 3.99 && b._cover; });
    var fiction = state.books.filter(function (b) { return b.group === 'fiction'; });
    var mind = state.books.filter(function (b) { return b.group === 'philosophy' || b.group === 'essays'; });

    renderShelf('shelf-featured', sorted(live), 30);
    renderShelf('shelf-pocket', pocketSorted(pocket), 24);
    renderShelf('shelf-fiction', liveFirst(fiction), 24);
    renderShelf('shelf-mind', liveFirst(mind), 24);

    $('#shelf-featured .count').textContent = live.length;
    $('#shelf-pocket .count').textContent = pocket.length;
    $('#shelf-fiction .count').textContent = fiction.length;
    $('#shelf-mind .count').textContent = mind.length;
    bindShelfNav();
  }

  function liveFirst(list) {
    return list.slice().sort(function (a, b) {
      if (a.live !== b.live) return a.live ? -1 : 1;
      var c = hasCover(a) - hasCover(b);
      if (c !== 0) return c;
      return rankOf(a) - rankOf(b);
    });
  }

  function pocketSorted(list) {
    return list.slice().sort(function (a, b) {
      if (a.live !== b.live) return a.live ? -1 : 1;
      var ap = a.pages || 999, bp = b.pages || 999;
      if (ap !== bp) return ap - bp;
      return rankOf(a) - rankOf(b);
    });
  }

  function bindShelfNav() {
    $all('.shelf').forEach(function (block) {
      var scroller = $('.scroller', block);
      var prev = $('[data-dir="prev"]', block);
      var next = $('[data-dir="next"]', block);
      if (!scroller || block.dataset.nav === '1') return;
      block.dataset.nav = '1';
      if (prev) prev.addEventListener('click', function () { scroller.scrollBy({ left: -Math.round(scroller.clientWidth * 0.82), behavior: 'smooth' }); });
      if (next) next.addEventListener('click', function () { scroller.scrollBy({ left: Math.round(scroller.clientWidth * 0.82), behavior: 'smooth' }); });
    });
  }

  /* ── catalog ──────────────────────────────────────────────── */
  function matchesTab(b, tab) {
    if (tab === 'all') return true;
    if (tab === 'korean') return b.lang === 'ko';
    if (tab === 'live') return b.live;
    return b.group === tab;
  }
  function matchesQuery(b, q) {
    if (!q) return true;
    var tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
    return tokens.every(function (t) { return b._s.indexOf(t) >= 0; });
  }
  function tabCount(key) {
    return state.books.filter(function (b) { return matchesTab(b, key) && matchesQuery(b, state.query); }).length;
  }
  function filtered() {
    var list = state.books.filter(function (b) { return matchesTab(b, state.tab) && matchesQuery(b, state.query); });
    return sorted(list);
  }

  function renderTabs() {
    var tabs = $('#tabs');
    tabs.innerHTML = TAB_DEFS.map(function (t) {
      return '<button class="tab" role="tab" data-tab="' + t.key + '" aria-selected="' + (state.tab === t.key) + '">' +
        esc(t.label) + ' <span class="n">' + tabCount(t.key) + '</span></button>';
    }).join('');
  }

  function pageNumbers(cur, total) {
    if (total <= 7) { var a = []; for (var i = 1; i <= total; i++) a.push(i); return a; }
    var set = [1, total, cur - 1, cur, cur + 1].filter(function (n) { return n >= 1 && n <= total; });
    set = set.filter(function (n, i, arr) { return arr.indexOf(n) === i; }).sort(function (x, y) { return x - y; });
    var out = [];
    for (var k = 0; k < set.length; k++) {
      if (k && set[k] - set[k - 1] > 1) out.push('…');
      out.push(set[k]);
    }
    return out;
  }

  function renderCatalog(scrollTop) {
    renderTabs();
    var list = filtered();
    var total = list.length;
    var pages = Math.max(1, Math.ceil(total / state.perPage));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * state.perPage;
    var slice = list.slice(start, start + state.perPage);

    var grid = $('#grid');
    if (!total) {
      grid.innerHTML = '<div class="empty"><b>No editions match your search.</b>Try another title, author, or category — or clear the search.</div>';
    } else {
      grid.innerHTML = slice.map(cardHTML).join('');
    }

    $('#showing').innerHTML = total
      ? 'Showing <b>' + (start + 1) + '–' + Math.min(start + state.perPage, total) + '</b> of <b>' + total + '</b> editions'
      : 'No results';
    $('#page-info').textContent = 'Page ' + state.page + ' of ' + pages;
    $('#chip-wrap').innerHTML = state.query
      ? '<span class="chip-q">Search: “' + esc(state.query) + '” <button type="button" id="chip-clear" aria-label="Clear search">×</button></span>'
      : '';
    var cc = $('#chip-clear');
    if (cc) cc.onclick = function () { clearQuery(); };

    var pager = $('#pager');
    var html = '';
    html += '<button type="button" data-page="' + (state.page - 1) + '" ' + (state.page === 1 ? 'disabled' : '') + '>← Prev</button>';
    pageNumbers(state.page, pages).forEach(function (p) {
      if (p === '…') html += '<span class="dots">…</span>';
      else html += '<button type="button" data-page="' + p + '"' + (p === state.page ? ' aria-current="page"' : '') + '>' + p + '</button>';
    });
    html += '<button type="button" data-page="' + (state.page + 1) + '" ' + (state.page === pages ? 'disabled' : '') + '>Next →</button>';
    pager.innerHTML = html;

    if (scrollTop) {
      var cat = $('#catalog');
      var head = $('.site-head');
      var offs = (window.getComputedStyle(head).position === 'sticky' ? head.offsetHeight : 0) + 16;
      var y = cat.getBoundingClientRect().top + window.pageYOffset - offs;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  function setTab(tab, scroll) {
    state.tab = tab; state.page = 1;
    renderCatalog(!!scroll);
  }
  function clearQuery() {
    state.query = ''; state.page = 1;
    var inp = $('#q'); if (inp) inp.value = '';
    closeSuggest();
    renderCatalog(false);
  }
  function applyQuery(q, scroll) {
    state.query = (q || '').trim();
    state.tab = 'all'; state.page = 1;
    $('#q').value = state.query;
    closeSuggest();
    renderCatalog(true);
  }

  /* ── search suggestions ───────────────────────────────────── */
  function closeSuggest() { $('#suggest').classList.remove('open'); }
  function renderSuggest() {
    var q = $('#q').value.trim();
    var box = $('#suggest');
    if (!q) { closeSuggest(); return; }
    var hits = state.books.filter(function (b) { return matchesQuery(b, q); });
    var top = sorted(hits).slice(0, 6);
    var html = top.map(function (b) {
      var thumb = b._cover ? '<img src="' + esc(b._cover) + '" alt="" loading="lazy">' : '<span class="sg-ph"></span>';
      return '<button type="button" class="sg" data-id="' + esc(b.id) + '">' + thumb +
        '<span><b>' + esc(b.title) + '</b><small>' + esc(b.author) + ' · ' + esc(b.edition) + ' · ' + (b.live ? 'Live' : 'Coming soon') + '</small></span></button>';
    }).join('');
    html += '<button type="button" class="all" id="sg-all">View all ' + hits.length + ' result' + (hits.length === 1 ? '' : 's') + ' →</button>';
    box.innerHTML = html;
    box.classList.add('open');
  }

  /* ── modal ────────────────────────────────────────────────── */
  function offerBtnHTML(o, idx) {
    var name = STORES[o.store] || o.store;
    var label = 'Buy on ' + name;
    var price = o.price + (o.variant ? ' · ' + o.variant : '');
    return '<a class="obtn' + (idx > 0 ? ' alt' : '') + '" href="' + esc(o.url) + '" target="_blank" rel="noopener">' +
      '<span>' + esc(label) + (o.variant ? '<span class="ov">' + esc(o.variant) + '</span>' : '') + '</span>' +
      '<span class="op">' + esc(o.price) + '</span></a>';
  }

  function openModal(id) {
    var b = state.byId[id];
    if (!b) return;
    lastFocus = document.activeElement;
    var badges = '';
    badges += '<span' + (b.lang === 'ko' ? ' class="ko"' : '') + '>' + esc(b.edition) + '</span>';
    if (b.live) badges += '<span class="live">Available now</span>';

    $('#m-cover').innerHTML = coverHTML(b, false);
    $('#m-badges').innerHTML = badges;
    $('#m-title').textContent = b.title;
    $('#m-sub').textContent = (b.titleKo && b.titleKo !== b.title) ? b.titleKo : '';
    $('#m-sub').style.display = (b.titleKo && b.titleKo !== b.title) ? '' : 'none';
    $('#m-by').innerHTML = '<b>' + esc(b.author) + '</b>' + (b.lifespan ? ' <span>(' + esc(b.lifespan) + ')</span>' : '');
    $('#m-pub').textContent = 'Publisher: Haebom';

    var facts = '';
    facts += '<div><dt>Language</dt><dd>' + (b.lang === 'ko' ? 'Korean' : 'English') + '</dd></div>';
    facts += '<div><dt>Pages</dt><dd>' + (b.pages ? esc(b.pages) + ' pages' : '—') + '</dd></div>';
    facts += '<div><dt>Price</dt><dd>' + esc(b.priceLabel) + '</dd></div>';
    facts += '<div><dt>Scope</dt><dd>' + esc(b.scope) + '</dd></div>';
    if (b.year) facts += '<div><dt>First published</dt><dd>' + esc(b.year) + '</dd></div>';
    if (b.pg) facts += '<div><dt>Source text</dt><dd>Project Gutenberg #' + esc(b.pg) + '</dd></div>';
    $('#m-facts').innerHTML = facts;
    $('#m-blurb').textContent = b.blurb;

    var offers = b.offers || [];
    var buy = $('#m-buy');
    if (offers.length) {
      buy.innerHTML = '<p class="m-buy-h">' + (offers.length > 1 ? 'Available from ' + offers.length + ' verified stores' : 'Available now') + '</p>' +
        '<div class="offers">' + offers.map(offerBtnHTML).join('') + '</div>';
    } else {
      buy.innerHTML = '<div class="coming"><b>Coming soon · Preview</b>' +
        '<span>This edition is prepared and verified, but it is not on sale yet. No purchase link is shown until a store is live.</span></div>';
    }

    var extra = [];
    if (b.fine) extra.push(b.fine);
    $('#m-extra').textContent = extra.join(' ');

    var ov = $('#overlay');
    ov.classList.add('open');
    ov.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var btn = $('.modal-close', ov);
    if (btn) btn.focus();
  }

  function closeModal() {
    var ov = $('#overlay');
    ov.classList.remove('open');
    ov.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ── init ─────────────────────────────────────────────────── */
  function initEvents() {
    document.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('.card, .hl, .sg') : null;
      if (card && card.getAttribute('data-id')) {
        if (card.classList.contains('sg')) closeSuggest();
        openModal(card.getAttribute('data-id'));
        return;
      }
      var tab = e.target.closest ? e.target.closest('.tab') : null;
      if (tab) { setTab(tab.getAttribute('data-tab'), false); return; }
      var pg = e.target.closest ? e.target.closest('#pager button[data-page]') : null;
      if (pg && !pg.disabled) {
        var p = parseInt(pg.getAttribute('data-page'), 10);
        if (p >= 1) { state.page = p; renderCatalog(true); }
        return;
      }
      if (e.target.id === 'overlay') closeModal();
      if (e.target.closest && e.target.closest('.modal-close')) closeModal();
      if (e.target.id === 'sg-all') applyQuery($('#q').value, true);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeModal(); closeSuggest(); }
      var t = e.target;
      if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('card')) {
        e.preventDefault();
        openModal(t.getAttribute('data-id'));
      }
    });

    var q = $('#q');
    var timer = null;
    q.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(renderSuggest, 90);
    });
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyQuery(q.value, true); }
    });
    q.addEventListener('focus', function () { if (q.value.trim()) renderSuggest(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.search')) closeSuggest();
    });

    var sort = $('#sort');
    sort.addEventListener('change', function () { state.sort = sort.value; state.page = 1; renderCatalog(false); });

    $all('.nav a[data-nav], .site-foot a[data-foot-nav]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        clearQuery();
        setTab(a.getAttribute('data-nav') || a.getAttribute('data-foot-nav'), true);
      });
    });
  }

  function boot() {
    Promise.all([
      fetch('data/catalog.json').then(function (r) { return r.json(); }),
      fetch('data/illustrations.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    ]).then(function (res) {
      var data = res[0];
      state.illustrations = res[1] || {};
      state.books = data.books.map(function (b) {
        var c = state.illustrations[b.id] || b.cover || null;
        b._cover = c;
        b._s = (b.title + ' ' + (b.titleKo || '') + ' ' + b.author + ' ' + (b.genre || '') + ' ' + b.edition + ' ' + (b.lang === 'ko' ? 'korean korean edition 한국어' : 'english')).toLowerCase();
        state.byId[b.id] = b;
        return b;
      });
      document.documentElement.classList.add('ready');
      renderHero();
      renderShelves();
      renderCatalog(false);
      initEvents();
    }).catch(function (err) {
      var g = $('#grid');
      if (g) g.innerHTML = '<div class="empty"><b>The catalogue could not load.</b>Please refresh the page.</div>';
      if (window.console && console.error) console.error(err);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
