/* Telegram 资源索引 — 前端逻辑（零依赖） */
(function () {
  "use strict";

  var D = window.TG_DATA;
  if (!D) { return; }

  var ITEMS = D.items;
  var CATS = {};
  (D.cats || []).forEach(function (c) { CATS[c.k + "/" + c.s] = c; });
  var TAGS = D.tags || {};

  var KIND_LABEL = { channel: "频道", group: "群组", bot: "机器人" };
  var MEM_LABEL = { channel: "订阅", group: "成员", bot: "用户" };
  var PAGE = 96;

  var state = { q: "", kind: "all", cat: "all", sort: "members", zh: false, shown: 0, list: [] };

  var el = {
    q: document.getElementById("q"),
    qClear: document.getElementById("qClear"),
    seg: document.getElementById("segKind"),
    sort: document.getElementById("sort"),
    zhOnly: document.getElementById("zhOnly"),
    chips: document.getElementById("chips"),
    grid: document.getElementById("grid"),
    count: document.getElementById("count"),
    empty: document.getElementById("empty"),
    more: document.getElementById("more"),
    sentinel: document.getElementById("sentinel"),
    reset: document.getElementById("resetFilters"),
    themeBtn: document.getElementById("themeBtn")
  };

  /* ---------- 工具 ---------- */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    if (!n) { return "—"; }
    if (n >= 1e8) {
      var y = n / 1e8;
      return (y >= 10 ? y.toFixed(1) : y.toFixed(2)).replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1") + "亿";
    }
    if (n >= 1e4) {
      var w = n / 1e4;
      return (w >= 100 ? w.toFixed(0) : w.toFixed(1)).replace(/\.0$/, "") + "万";
    }
    return String(n);
  }

  function hue(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) % 360; }
    return h;
  }

  function initials(title) {
    var t = (title || "?").trim();
    var m = t.match(/[A-Za-z0-9\u4e00-\u9fa5]/);
    return m ? m[0].toUpperCase() : "?";
  }

  function highlight(text, q) {
    if (!q) { return esc(text); }
    var safe = esc(text);
    var tokens = q.split(/\s+/).filter(Boolean).map(function (t) {
      return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    });
    if (!tokens.length) { return safe; }
    try {
      return safe.replace(new RegExp("(" + tokens.join("|") + ")", "gi"), "<mark>$1</mark>");
    } catch (e) { return safe; }
  }

  function catOf(item) { return CATS[item.k + "/" + item.c] || null; }

  function descOf(item) {
    if (item.z) { return item.z; }
    if (item.d) { return item.d; }
    return "暂无简介，详情请见来源页。";
  }

  function hasZh(item) {
    return item.l === "zh" || !!item.z;
  }

  /* ---------- 筛选 ---------- */

  function match(item, tokens) {
    if (state.kind !== "all" && item.k !== state.kind) { return false; }
    if (state.cat !== "all" && item.c !== state.cat) { return false; }
    if (state.zh && !hasZh(item)) { return false; }
    if (!tokens.length) { return true; }
    var cat = catOf(item);
    var hay = [
      item.t, item.u, item.d, item.z,
      cat ? cat.z : "", cat ? cat.e : "",
      (item.g || []).map(function (g) { return TAGS[g] || g; }).join(" ")
    ].join(" ").toLowerCase();
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) { return false; }
    }
    return true;
  }

  function sortList(list) {
    var s = state.sort;
    if (s === "name") {
      return list.slice().sort(function (a, b) {
        return String(a.t).localeCompare(String(b.t), "zh-Hans-CN");
      });
    }
    if (s === "new") {
      return list.slice().sort(function (a, b) {
        return String(b.ts).localeCompare(String(a.ts)) || (b.m || 0) - (a.m || 0);
      });
    }
    return list.slice().sort(function (a, b) {
      return (b.m || 0) - (a.m || 0);
    });
  }

  function compute() {
    var tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    var list = ITEMS.filter(function (it) { return match(it, tokens); });
    state.list = sortList(list);
    state.shown = 0;
    el.grid.innerHTML = "";
    el.count.textContent = "共 " + state.list.length.toLocaleString("zh-CN") + " 条结果";
    el.empty.hidden = state.list.length !== 0;
    var dirty = state.q || state.kind !== "all" || state.cat !== "all" || state.zh;
    el.reset.hidden = !dirty;
    el.qClear.hidden = !state.q;
    syncURL();
    page();
  }

  function syncURL() {
    if (!window.history || !history.replaceState) { return; }
    var p = new URLSearchParams();
    if (state.q) { p.set("q", state.q); }
    if (state.kind !== "all") { p.set("kind", state.kind); }
    if (state.cat !== "all") { p.set("cat", state.cat); }
    if (state.sort !== "members") { p.set("sort", state.sort); }
    if (state.zh) { p.set("zh", "1"); }
    var qs = p.toString();
    try {
      history.replaceState(null, "", qs ? "?" + qs : location.pathname);
    } catch (e) {}
  }

  /* ---------- 渲染 ---------- */

  function cardHTML(it) {
    var cat = catOf(it);
    var h = hue(it.u);
    var avatar = "https://media.tgbox.cc/avatars/" + encodeURIComponent(it.u) + ".jpg";
    var detail = D.site + "/detail/" + encodeURIComponent(it.u) + "/";
    var tags = (it.g || []).slice(0, 2).map(function (g) { return esc(TAGS[g] || g); });
    var tagHTML = tags.length ? '<span class="tags">' + tags.map(function (t) { return "<span>#</span>" + t; }).join(" ") + "</span>" : "";

    return '<article class="card">' +
      '<a class="thumb" href="' + detail + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true" ' +
        'style="background:hsl(' + h + ' 42% 52%)">' +
        '<span>' + esc(initials(it.t)) + '</span>' +
        '<img src="' + avatar + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" ' +
          'onerror="this.remove()">' +
      '</a>' +
      '<div class="card-main">' +
        '<h3 class="card-title">' +
          '<a class="name" href="' + detail + '" target="_blank" rel="noopener">' + highlight(it.t, state.q) + '</a>' +
          (it.v ? '<svg class="vbadge" viewBox="0 0 24 24" fill="currentColor" aria-label="官方认证"><path d="M12 1.8l2.4 1.9 3-.3 1 2.9 2.6 1.6-1 2.9 1 2.9-2.6 1.6-1 2.9-3-.3L12 22.2l-2.4-1.9-3 .3-1-2.9L3 16.1l1-2.9-1-2.9 2.6-1.6 1-2.9 3 .3z"/><path d="M10.7 15.3l-2.6-2.6 1.3-1.3 1.3 1.3 3.9-3.9 1.3 1.3z" fill="var(--surface)"/></svg>' : '') +
        '</h3>' +
        '<p class="desc">' + esc(descOf(it)) + '</p>' +
        '<div class="meta">' +
          '<span class="mem">' +
            '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-6 1.6-6 3.5V19h12v-2.5c0-1.9-2.7-3.5-6-3.5zm7.5-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm.5 2c-.6 0-1.1.1-1.6.2 1.3.9 2.1 2.1 2.1 3.3V19h5v-2c0-1.7-2.5-3-5.5-3z"/></svg>' +
            fmtNum(it.m) + '<span style="opacity:.6;font-weight:500">' + MEM_LABEL[it.k] + '</span>' +
          '</span>' +
          (cat ? '<span class="cat">' + esc(cat.z) + '</span>' : '') +
          tagHTML +
        '</div>' +
      '</div>' +
      '<a class="tg-link" href="https://t.me/' + encodeURIComponent(it.u) + '" target="_blank" rel="noopener nofollow" title="在 Telegram 中打开" aria-label="在 Telegram 中打开">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3 18.6 20c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.4 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5l18.3-7.1c.8-.3 1.6.2 1.7 1.2z"/></svg>' +
      '</a>' +
    '</article>';
  }

  function page() {
    var next = state.list.slice(state.shown, state.shown + PAGE);
    if (!next.length) {
      el.more.hidden = true;
      return;
    }
    var frag = document.createElement("div");
    frag.innerHTML = next.map(cardHTML).join("");
    while (frag.firstChild) { el.grid.appendChild(frag.firstChild); }
    state.shown += next.length;
    el.more.hidden = state.shown >= state.list.length;
    el.more.textContent = "加载更多（还有 " + (state.list.length - state.shown) + " 条）";
  }

  /* ---------- 分类 chips ---------- */

  function renderChips() {
    // 未限定类型时分类名跨类型重复（如「游戏」既是频道也是机器人分类），故不显示分类条
    if (state.kind === "all") {
      el.chips.hidden = true;
      el.chips.innerHTML = "";
      return;
    }
    el.chips.hidden = false;

    var pool = ITEMS.filter(function (it) { return it.k === state.kind; });
    var counts = {};
    pool.forEach(function (it) { counts[it.c] = (counts[it.c] || 0) + 1; });

    var html = '<button class="chip' + (state.cat === "all" ? " is-on" : "") + '" data-cat="all">全部分类' +
      '<span class="n">' + pool.length + '</span></button>';

    Object.keys(CATS).forEach(function (k) {
      var c = CATS[k];
      if (c.k !== state.kind) { return; }
      var n = counts[c.s] || 0;
      if (!n) { return; }
      html += '<button class="chip' + (state.cat === c.s ? " is-on" : "") + '" data-cat="' + esc(c.s) + '">' +
        esc(c.z) + '<span class="n">' + n + '</span></button>';
    });
    el.chips.innerHTML = html;
  }

  /* ---------- 事件 ---------- */

  var timer = null;
  el.q.addEventListener("input", function () {
    state.q = el.q.value.trim();
    clearTimeout(timer);
    timer = setTimeout(compute, 110);
  });

  el.q.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { el.q.value = ""; state.q = ""; compute(); }
  });

  el.qClear.addEventListener("click", function () {
    el.q.value = ""; state.q = ""; el.q.focus(); compute();
  });

  el.seg.addEventListener("click", function (e) {
    var b = e.target.closest(".seg-btn");
    if (!b) { return; }
    state.kind = b.dataset.kind;
    state.cat = "all";
    [].forEach.call(el.seg.querySelectorAll(".seg-btn"), function (x) {
      var on = x === b;
      x.classList.toggle("is-on", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderChips();
    compute();
  });

  el.chips.addEventListener("click", function (e) {
    var b = e.target.closest(".chip");
    if (!b) { return; }
    state.cat = b.dataset.cat;
    [].forEach.call(el.chips.querySelectorAll(".chip"), function (x) {
      x.classList.toggle("is-on", x === b);
    });
    compute();
    var top = el.chips.hidden ? 0 : Math.max(0, el.chips.offsetTop - 80);
    window.scrollTo({ top: top, behavior: "smooth" });
  });

  el.sort.addEventListener("change", function () {
    state.sort = el.sort.value;
    compute();
  });

  el.zhOnly.addEventListener("change", function () {
    state.zh = el.zhOnly.checked;
    compute();
  });

  el.more.addEventListener("click", page);

  el.reset.addEventListener("click", function () {
    state.q = ""; state.kind = "all"; state.cat = "all"; state.zh = false;
    el.q.value = ""; el.zhOnly.checked = false;
    [].forEach.call(el.seg.querySelectorAll(".seg-btn"), function (x) {
      var on = x.dataset.kind === "all";
      x.classList.toggle("is-on", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
    renderChips();
    compute();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== el.q) {
      e.preventDefault();
      el.q.focus();
    }
  });

  // 自动分页
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && state.shown < state.list.length) { page(); }
      });
    }, { rootMargin: "600px 0px" }).observe(el.sentinel);
  }

  /* ---------- 主题 ---------- */

  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("tg-theme", t); } catch (e) {}
  }

  (function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem("tg-theme"); } catch (e) {}
    if (saved === "dark" || saved === "light") { setTheme(saved); return; }
    var dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(dark ? "dark" : "light");
  })();

  el.themeBtn.addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  /* ---------- 页脚信息 ---------- */

  var stat = D.stats || {};
  document.getElementById("sTotal").textContent = (stat.total || ITEMS.length).toLocaleString("zh-CN");
  document.getElementById("sAll").textContent = (stat.total || 1306).toLocaleString("zh-CN");
  document.getElementById("sCur").textContent = ITEMS.length.toLocaleString("zh-CN");
  if (D.generatedAt) {
    var dt = new Date(D.generatedAt);
    var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
    document.getElementById("generated").textContent =
      "数据更新于 " + dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()) +
      " " + pad(dt.getHours()) + ":" + pad(dt.getMinutes());
  }

  /* ---------- 初始化：读取 URL 参数 ---------- */

  (function initFromURL() {
    var p;
    try { p = new URLSearchParams(location.search); } catch (e) { return; }
    if (p.get("q")) { state.q = p.get("q").trim(); el.q.value = state.q; }
    var k = p.get("kind");
    if (k && KIND_LABEL[k]) { state.kind = k; }
    var c = p.get("cat");
    if (c && CATS[state.kind + "/" + c]) { state.cat = c; }
    var s = p.get("sort");
    if (s === "new" || s === "name" || s === "members") { state.sort = s; el.sort.value = s; }
    if (p.get("zh") === "1") { state.zh = true; el.zhOnly.checked = true; }
    var th = p.get("theme");
    if (th === "dark" || th === "light") { setTheme(th); }

    [].forEach.call(el.seg.querySelectorAll(".seg-btn"), function (x) {
      var on = x.dataset.kind === state.kind;
      x.classList.toggle("is-on", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
  })();

  renderChips();
  compute();
})();
