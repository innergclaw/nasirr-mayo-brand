/*! hub-nav.js v2.0.5 (2026-12-05) ~ INNERG INTEL shared navigation.
 * Canonical source: innergclaw/innerg-intel-study, assets/hub-nav.js + assets/hub-nav.css.
 * Every INNERG INTEL site keeps an identical copy of both files (sync with
 * scripts/sync-hub-nav.sh in innerg-intel-study). Edit links ONLY in LINKS below.
 *
 * Add once per page, before </body>:
 *   <script src="hub-nav.js" defer></script>
 * The script loads hub-nav.css from the same folder (works under style-src 'self').
 *
 * Two modes:
 *  1. Shell (default). Injects a sticky sidebar at 960px and up, an Explore button +
 *     drawer below 960px, the standard Stay informed footer (Pulse + Newsletter), and
 *     a scroll-to-top arrow. No HTML changes needed beyond the script tag.
 *  2. Mount. If the page has elements with [data-innerg-nav="side"] or
 *     [data-innerg-nav="footer"], [data-innerg-nav="signup"], or [data-innerg-nav="band"], the script fills
 *     those and leaves the page shell in place (innergintel.study, research).
 *
 * Optional data-* on the script tag:
 *   data-no-top     the page has its own scroll-to-top: skip the arrow
 *   data-footer="off"  skip the injected footer (for example an unsubscribe page)
 *   data-layout="drawer"  no persistent sidebar on wide screens (full-screen apps)
 *   data-left data-bottom data-m-bottom data-z   px offsets / z-index, as in v1
 * v1 palette attributes (data-bg, data-ink, ...) are accepted and ignored:
 * the shared frame is always Style A.
 */
(function () {
  'use strict';
  if (window.__hubNav) return;
  window.__hubNav = true;

  var HOME = 'https://innergintel.study/';
  var PULSE_FORM = 'https://pulse.innergintel.study/#signup-panel';
  var NEWSLETTER = 'https://innergintelligence.substack.com/subscribe';
  var NEWSLETTER_EMBED = 'https://innergintelligence.substack.com/embed';

  // The one canonical link set. Order = order in the sidebar.
  // An optional third item { side: false } keeps a link in the footer only.
  var LINKS = [
    { label: 'INNERG INTEL', items: [
      ['Home', 'https://innergintel.study/'],
      ['About INNERG INTEL', 'https://innergintel.study/#about']
    ]},
    { label: 'Research + news', items: [
      ['INNERG RESEARCH', 'https://research.innergintel.study/'],
      ['INNERG PULSE', 'https://pulse.innergintel.study/'],
      ['INNERG JOBS', 'https://pulse.innergintel.study/labor/', { side: false }]
    ]},
    { label: 'Read + watch', items: [
      ['INNERG NEWSLETTER', 'https://innergintelligence.substack.com/'],
      ['YouTube', 'https://www.youtube.com/@innergintel']
    ]},
    { label: 'Community', items: [
      ['INNERG ID MEMBERSHIP', 'https://nasirr.innergintel.study/membership/']
    ]}
  ];
  var script = document.currentScript;
  var d = (script && script.dataset) || {};
  if ('homeNav' in d) {
    LINKS = LINKS.filter(function (group) { return group.label !== 'Community'; });
    LINKS.forEach(function (group) {
      group.items.forEach(function (item) {
        if (item[1] === 'https://www.youtube.com/@innergintel') item[0] = 'YOUTUBE';
      });
    });
  }
  window.INNERG_NAV_LINKS = LINKS;
  var root = document.documentElement;
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function svg(path, cls) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 10 10');
    s.setAttribute('width', '9');
    s.setAttribute('height', '9');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    s.setAttribute('class', cls || 'ext');
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', path);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.4');
    s.appendChild(p);
    return s;
  }
  var EXT = 'M2 8 8 2M3.5 2H8v4.5';

  // Pages are compared by host (without www) + path, so http/https and index.html do not matter.
  function key(u) {
    var x = new URL(u, location.href);
    var path = x.pathname.replace(/index\.html$/, '');
    if (path.charAt(path.length - 1) !== '/') path += path.indexOf('.') === -1 ? '/' : '';
    return x.hostname.replace(/^www\./, '') + path;
  }
  var MOUNT = !!document.querySelector('[data-innerg-nav]');
  var here = key(location.href);
  var hereHost = location.hostname.replace(/^www\./, '');

  // Which link is "this site": the longest link (without a hash) that prefixes the page URL.
  var currentHref = '';
  LINKS.forEach(function (g) {
    g.items.forEach(function (it) {
      var u = it[1];
      if (u.indexOf('#') !== -1 || u.indexOf('youtube.com') !== -1 || u.indexOf('substack.com') !== -1) return;
      var nu = key(u);
      if (here.indexOf(nu) === 0 && nu.length > currentHref.length) currentHref = nu;
    });
  });

  function linkFor(item) {
    var url = new URL(item[1]);
    var a = el('a');
    var samePage = key(url.href) === here;
    if (samePage && url.hash) {
      a.href = url.hash;
      a.setAttribute('data-spy', url.hash.slice(1));
    } else if (samePage && MOUNT && document.getElementById('top')) {
      // A page with its own scrollspy (mount mode): Home scrolls to the top section.
      a.href = '#top';
      a.setAttribute('data-spy', 'top');
    } else if (samePage) {
      a.href = url.pathname === '/' ? './' : url.href;
      a.setAttribute('aria-current', 'page');
    } else {
      a.href = item[1];
      if (key(item[1]) === currentHref) a.setAttribute('aria-current', 'page');
    }
    a.appendChild(document.createTextNode(item[0]));
    if (url.hostname.replace(/^www\./, '') !== hereHost) a.appendChild(svg(EXT));
    return a;
  }

  // before/after: page-local blocks ([data-innerg-local="before"|"after"]) kept around the canonical set.
  function renderSide(container, before, after) {
    container.textContent = '';
    if (before) container.appendChild(before);
    LINKS.forEach(function (g, i) {
      var items = g.items.filter(function (it) { return !(it[2] && it[2].side === false); });
      if (!items.length) return;
      if (i > 0 || before) container.appendChild(el('p', 'side-label', g.label));
      var ul = el('ul');
      items.forEach(function (it) { var li = el('li'); li.appendChild(linkFor(it)); ul.appendChild(li); });
      container.appendChild(ul);
    });
    if (after) container.appendChild(after);
  }

  function renderFooter(container) {
    container.textContent = '';
    LINKS.forEach(function (g) {
      var col = el('div');
      col.appendChild(el('p', 'foot-label', g.label));
      var ul = el('ul');
      g.items.forEach(function (it) { var li = el('li'); li.appendChild(linkFor(it)); ul.appendChild(li); });
      col.appendChild(ul);
      container.appendChild(col);
    });
  }

  function fillMounts() {
    var mounts = document.querySelectorAll('[data-innerg-nav]');
    if (!mounts.length) return false;
    Array.prototype.forEach.call(mounts, function (m) {
      var kind = m.getAttribute('data-innerg-nav');
      if (kind === 'footer') renderFooter(m);
      else if (kind === 'signup') renderSignup(m);
      else if (kind === 'band') {
        var built = buildFooter();
        m.id = 'ig-foot';
        m.classList.add('ig-foot');
        m.setAttribute('aria-label', 'INNERG INTEL');
        m.innerHTML = built.innerHTML;
        root.classList.add('ig-has-foot');
      } else renderSide(m, m.querySelector('[data-innerg-local="before"]'), m.querySelector('[data-innerg-local="after"]'));
    });
    root.setAttribute('data-hub-nav', 'mount');
    return true;
  }

  // ---- Shell mode ----
  var PX = { left: '--hn-left', bottom: '--hn-bottom', mBottom: '--hn-m-bottom', mLinkBottom: '--hn-m-link-bottom', linkBottom: '--hn-link-bottom', z: '--hn-z' };
  Object.keys(PX).forEach(function (k) {
    if (/^\d+$/.test(d[k] || '')) root.style.setProperty(PX[k], k === 'z' ? d[k] : d[k] + 'px');
  });

  // Frames the Substack embed only when no page CSP would block it.
  function embedAllowed() {
    var meta = document.querySelector('meta[http-equiv="Content-Security-Policy" i]');
    if (!meta) return true;
    return /substack\.com/.test(meta.getAttribute('content') || '');
  }


  function plus() {
    var s = el('span', 'ig-plus');
    s.setAttribute('aria-hidden', 'true');
    return s;
  }

  // Stay informed card, matching the innergintel.study footer.
  function renderSignup(container) {
    container.textContent = '';
    container.classList.add('ig-signup');
    if (!container.id) container.id = 'ig-signup';
    container.setAttribute('aria-labelledby', 'ig-signup-title');
    container.appendChild(el('p', 'ig-kicker', 'Stay close'));
    var card = el('div', 'ig-card');
    var h = el('h2', '', 'Stay informed.');
    h.id = 'ig-signup-title';
    card.appendChild(h);
    card.appendChild(el('p', 'ig-desc', 'Market news from INNERG Pulse. Longer reads from the INNERG Newsletter. Pick one or both.'));
    var set = el('fieldset', 'ig-topics');
    var leg = el('legend', '', 'Choose your emails');
    set.appendChild(leg);
    var row = el('div', 'ig-chips');
    var pulseBtn = el('button', 'ig-chip');
    pulseBtn.type = 'button';
    pulseBtn.setAttribute('aria-pressed', 'false');
    pulseBtn.appendChild(plus());
    pulseBtn.appendChild(document.createTextNode('INNERG Pulse'));
    var newsBtn = el('button', 'ig-chip');
    newsBtn.type = 'button';
    newsBtn.setAttribute('aria-pressed', 'false');
    newsBtn.appendChild(plus());
    newsBtn.appendChild(document.createTextNode('INNERG Newsletter'));
    row.appendChild(pulseBtn);
    row.appendChild(newsBtn);
    set.appendChild(row);
    card.appendChild(set);
    var hint = el('p', 'ig-hint', 'Choose an option above to open its signup form.');
    card.appendChild(hint);
    var pulsePanel = el('div', 'ig-panel');
    pulsePanel.hidden = true;
    var local = document.getElementById('signup-panel');
    if (local) {
      pulsePanel.appendChild(el('p', 'ig-panel-copy', 'The Pulse signup form is on this page.'));
      var go = el('a', 'ig-panel-link', 'Go to the Pulse form');
      go.href = '#signup-panel';
      pulsePanel.appendChild(go);
    } else {
      pulsePanel.appendChild(el('p', 'ig-panel-copy', 'Sign up for market news on INNERG Pulse.'));
      var go = el('a', 'ig-panel-link', 'Open the Pulse signup');
      go.href = PULSE_FORM;
      go.appendChild(svg(EXT));
      pulsePanel.appendChild(go);
    }
    card.appendChild(pulsePanel);
    var newsPanel = el('div', 'ig-panel');
    newsPanel.hidden = true;
    newsPanel.appendChild(el('p', 'ig-panel-copy', 'Subscribe to the INNERG Newsletter on Substack. This step is separate from Pulse.'));
    if (embedAllowed()) {
      var fr = el('iframe', 'ig-embed');
      fr.src = NEWSLETTER_EMBED;
      fr.title = 'Subscribe to the INNERG Newsletter on Substack';
      fr.loading = 'lazy';
      fr.referrerPolicy = 'strict-origin-when-cross-origin';
      fr.width = '480';
      fr.height = '300';
      newsPanel.appendChild(fr);
    }
    var newsLink = el('a', 'ig-panel-link', 'Open Substack signup');
    newsLink.href = NEWSLETTER;
    newsLink.appendChild(svg(EXT));
    newsPanel.appendChild(newsLink);
    card.appendChild(newsPanel);
    function show(which) {
      var pulseOn = pulseBtn.getAttribute('aria-pressed') === 'true';
      var newsOn = newsBtn.getAttribute('aria-pressed') === 'true';
      if (which === 'pulse') pulseOn = !pulseOn;
      if (which === 'news') newsOn = !newsOn;
      pulseBtn.setAttribute('aria-pressed', pulseOn ? 'true' : 'false');
      newsBtn.setAttribute('aria-pressed', newsOn ? 'true' : 'false');
      pulsePanel.hidden = !pulseOn;
      newsPanel.hidden = !newsOn;
      hint.hidden = pulseOn || newsOn;
      if (which === 'pulse' && pulseOn && local) {
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        try { local.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); } catch (e) {}
      }
    }
    pulseBtn.addEventListener('click', function () { show('pulse'); });
    newsBtn.addEventListener('click', function () { show('news'); });
    container.appendChild(card);
    return container;
  }

  function buildSidebar() {
    var side = el('div', 'ig-side');
    side.id = 'ig-side';
    side.setAttribute('aria-label', 'INNERG INTEL');
    var inner = el('div', 'ig-side-inner');
    var head = el('div', 'ig-side-head');
    var brand = el('a', 'ig-brand');
    brand.href = HOME;
    brand.appendChild(el('span', 'ig-mark'));
    brand.appendChild(el('span', '', 'INNERG INTEL'));
    head.appendChild(brand);
    var close = el('button', 'ig-close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close menu');
    head.appendChild(close);
    inner.appendChild(head);
    var nav = el('nav', 'side-nav');
    nav.setAttribute('aria-label', 'INNERG INTEL sites');
    renderSide(nav);
    var stay = el('p', 'side-label', 'Stay close');
    var ul = el('ul'); var li = el('li'); var a = el('a', '', 'Sign up for emails');
    if (d.footer === 'off') {
      a.href = PULSE_FORM;
      a.appendChild(svg(EXT));
    } else {
      a.href = '#ig-signup';
    }
    li.appendChild(a); ul.appendChild(li);
    nav.appendChild(stay); nav.appendChild(ul);
    inner.appendChild(nav);
    var foot = el('div', 'ig-side-foot');
    var motto = el('p');
    ['Learn the system.', 'Recode the mind.', 'Build the future.'].forEach(function (t, i) {
      if (i) motto.appendChild(el('br'));
      motto.appendChild(document.createTextNode(t));
    });
    foot.appendChild(motto);
    inner.appendChild(foot);
    side.appendChild(inner);
    return { side: side, close: close };
  }

  function buildFooter() {
    var f = el('footer', 'ig-foot');
    f.id = 'ig-foot';
    f.setAttribute('aria-label', 'INNERG INTEL');
    var grid = el('div', 'ig-foot-grid');
    var sec = el('section');
    renderSignup(sec);
    grid.appendChild(sec);
    var links = el('nav', 'ig-foot-links');
    links.setAttribute('aria-label', 'INNERG INTEL footer');
    renderFooter(links);
    grid.appendChild(links);
    f.appendChild(grid);
    var base = el('div', 'ig-foot-base');
    var b = el('a', 'ig-brand'); b.href = HOME;
    b.appendChild(el('span', 'ig-mark')); b.appendChild(el('span', '', 'INNERG INTEL'));
    base.appendChild(b);
    base.appendChild(el('p', '', 'Philadelphia, PA'));
    base.appendChild(el('p', 'ig-motto', 'Learn the system. Recode the mind. Build the future.'));
    f.appendChild(base);
    return f;
  }

  function build() {
    var drawerOnly = d.layout === 'drawer';
    root.classList.add('ig-has-nav');
    if (drawerOnly) root.classList.add('ig-drawer-only');

    var parts = buildSidebar();
    var side = parts.side;
    var scrim = el('div', 'ig-scrim');
    scrim.id = 'ig-scrim';
    scrim.hidden = true;
    var menu = el('button', 'ig-menu');
    menu.id = 'ig-menu';
    menu.type = 'button';
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-controls', 'ig-side');
    menu.appendChild(el('span', 'ig-bars'));
    menu.appendChild(el('span', '', 'Explore'));
    menu.setAttribute('aria-label', 'Explore INNERG INTEL');

    var body = document.body;
    var others = [];
    function setOpen(open, restore) {
      side.classList.toggle('is-open', open);
      scrim.hidden = !open;
      menu.setAttribute('aria-expanded', String(open));
      if (open) {
        side.setAttribute('role', 'dialog');
        side.setAttribute('aria-modal', 'true');
        others = Array.prototype.filter.call(body.children, function (c) { return c !== side && c !== scrim && !c.inert; });
        others.forEach(function (c) { c.inert = true; });
        root.classList.add('ig-lock');
        parts.close.focus();
      } else {
        side.removeAttribute('role');
        side.removeAttribute('aria-modal');
        others.forEach(function (c) { c.inert = false; });
        others = [];
        root.classList.remove('ig-lock');
        if (restore) menu.focus();
      }
    }
    var isOpen = function () { return side.classList.contains('is-open'); };
    menu.addEventListener('click', function () { setOpen(true); });
    parts.close.addEventListener('click', function () { setOpen(false, true); });
    scrim.addEventListener('click', function () { setOpen(false, true); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) setOpen(false, true); });
    side.addEventListener('click', function (e) { if (isOpen() && e.target.closest('a')) setOpen(false); });
    var wide = window.matchMedia('(min-width: 960px)');
    var onWide = function () { if (wide.matches && !drawerOnly && isOpen()) setOpen(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);

    body.insertBefore(side, body.firstChild);
    body.insertBefore(scrim, side.nextSibling);
    body.appendChild(menu);
    if (d.footer !== 'off') { root.classList.add('ig-has-foot'); body.appendChild(buildFooter()); }

    if ('noTop' in d) return;
    var top = el('button', 'ig-top');
    top.id = 'ig-top';
    top.type = 'button';
    top.setAttribute('aria-label', 'Back to top');
    top.appendChild(el('span', 'ig-arrow-up'));
    body.appendChild(top);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, left: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
      var first = side.querySelector('a');
      if (first && wide.matches && !drawerOnly) first.focus({ preventScroll: true });
      else menu.focus({ preventScroll: true });
    });
    var setVisible = function (on) { top.toggleAttribute('data-visible', on); };
    if ('IntersectionObserver' in window) {
      var sentinel = el('div', 'ig-sentinel');
      sentinel.setAttribute('aria-hidden', 'true');
      root.appendChild(sentinel);
      new IntersectionObserver(function (en) { setVisible(!en[en.length - 1].isIntersecting); }).observe(sentinel);
    } else {
      var onScroll = function () { setVisible((window.pageYOffset || 0) > 320); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  function start() {
    if (!script || !script.src) return;
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = script.src.replace(/hub-nav\.js(\?.*)?$/, 'hub-nav.css$1');
    var ran = false;
    function go() { if (ran) return; ran = true; if (!fillMounts()) build(); }
    css.addEventListener('load', go);
    css.addEventListener('error', go);
    document.head.appendChild(css);
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
