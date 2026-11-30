/* 条目详情页 */
(function () {
  "use strict";

  var D = window.TG_DATA;
  if (!D) { return; }

  var ITEMS = D.items;
  var CATS = {};
  (D.cats || []).forEach(function (c) { CATS[c.k + "/" + c.s] = c; });
  var TAGS = D.tags || {};
  var KIND_LABEL = { channel: "频道", group: "群组", bot: "机器人" };
  var LANG_LABEL = {
    zh: "中文", en: "英文", ja: "日文", ru: "俄文", fa: "波斯文", ar: "阿拉伯文",
    fr: "法文", de: "德文", es: "西班牙文", pt: "葡萄牙文", id: "印尼文", tr: "土耳其文",
    it: "意大利文", nl: "荷兰文", sw: "斯瓦希里文", sv: "瑞典文", ko: "韩文", vi: "越南文"
  };
  var MEM_LABEL = { channel: "订阅", group: "成员", bot: "用户" };

  var el = {
    view: document.getElementById("view"),
    crumb: document.getElementById("crumb"),
    themeBtn: document.getElementById("themeBtn")
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtNum(n) {
    if (!n) { return "—"; }
    if (n >= 1e8) {
      var y = n / 1e8;
      return (y >= 10 ? y.toFixed(1) : y.toFixed(2)).replace(/\.0+$/, "").replace(/(\.\d)0$/, "$1") + " 亿";
    }
    if (n >= 1e4) {
      var w = n / 1e4;
      return (w >= 100 ? w.toFixed(0) : w.toFixed(1)).replace(/\.0$/, "") + " 万";
    }
    return n.toLocaleString("zh-CN");
  }

  function exact(n) { return n ? n.toLocaleString("zh-CN") : "—"; }

  function hue(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) % 360; }
    return h;
  }

  function catOf(it) { return CATS[it.k + "/" + it.c] || null; }

  /* ---------- 主题 ---------- */

  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("tg-theme", t); } catch (e) {}
  }

  (function initTheme() {
    var p = new URLSearchParams(location.search).get("theme");
    if (p === "dark" || p === "light") { setTheme(p); return; }
    var saved = null;
    try { saved = localStorage.getItem("tg-theme"); } catch (e) {}
    if (saved === "dark" || saved === "light") { setTheme(saved); return; }
    var dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(dark ? "dark" : "light");
  })();

  el.themeBtn.addEventListener("click", function () {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- 取数据 ---------- */

  var params = new URLSearchParams(location.search);
  var uname = (params.get("u") || "").replace(/^@/, "").trim();
  var item = null;
  for (var i = 0; i < ITEMS.length; i++) {
    if (ITEMS[i].u.toLowerCase() === uname.toLowerCase()) { item = ITEMS[i]; break; }
  }

  if (!item) {
    document.title = "未找到该条目 · 电报资源索引";
    el.crumb.innerHTML = '<a href="./">首页</a><span>/</span><span>未找到</span>';
    el.view.innerHTML =
      '<div class="dempty">' +
        '<h1>没有这个条目</h1>' +
        '<p>链接可能拼错了，或者该条目已从数据集中移除。</p>' +
        '<a class="btn btn-primary" href="./">回到索引</a>' +
      '</div>';
    return;
  }

  /* ---------- 渲染 ---------- */

  var cat = catOf(item);
  var link = "https://t.me/" + encodeURIComponent(item.u);
  var h = hue(item.u);
  var avatar = "https://media.tgbox.cc/avatars/" + encodeURIComponent(item.u) + ".jpg";

  document.title = item.t + " · 电报资源索引";
  var md = document.querySelector('meta[name="description"]');
  if (md) { md.setAttribute("content", (item.z || item.d || item.t).slice(0, 140)); }

  el.crumb.innerHTML =
    '<a href="./">首页</a><span>/</span>' +
    '<a href="./?kind=' + esc(item.k) + (cat ? '&amp;cat=' + esc(item.c) : '') + '">' +
      esc(KIND_LABEL[item.k] || "全部") + (cat ? " · " + esc(cat.z) : "") +
    '</a><span>/</span><span class="crumb-cur">' + esc(item.t) + '</span>';

  var tagLinks = (item.g || []).map(function (g) {
    var name = TAGS[g] || g;
    return '<a class="chip" href="./?q=' + encodeURIComponent(name) + '">' + esc(name) + '</a>';
  }).join("");

  var descZh = item.z || "";
  var descRaw = item.d || "";
  var showBoth = descRaw && descZh && descRaw !== descZh;
  var descHTML = descZh || descRaw || "暂无简介。";

  var rows = [
    ["类型", KIND_LABEL[item.k] || "—"],
    ["分类", cat ? cat.z : "—"],
    ["简介语言", LANG_LABEL[item.l] || "未标注"],
    ["用户名", "@" + item.u],
    ["收录日期", item.ts || "—"]
  ];

  el.view.innerHTML =
    '<section class="dcard">' +
      '<div class="dhead">' +
        '<span class="davatar" style="background:hsl(' + h + ' 42% 52%)">' +
          '<span>' + esc((item.t.match(/[A-Za-z0-9\u4e00-\u9fa5]/) || ["?"])[0].toUpperCase()) + '</span>' +
          '<img src="' + avatar + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' +
        '</span>' +
        '<div class="dhead-main">' +
          '<h1 class="dtitle">' + esc(item.t) +
            (item.v ? '<svg class="vbadge vbadge-lg" viewBox="0 0 24 24" fill="currentColor" aria-label="官方认证"><path d="M12 1.8l2.4 1.9 3-.3 1 2.9 2.6 1.6-1 2.9 1 2.9-2.6 1.6-1 2.9-3-.3L12 22.2l-2.4-1.9-3 .3-1-2.9L3 16.1l1-2.9-1-2.9 2.6-1.6 1-2.9 3 .3z"/><path d="M10.7 15.3l-2.6-2.6 1.3-1.3 1.3 1.3 3.9-3.9 1.3 1.3z" fill="var(--surface)"/></svg>' : '') +
          '</h1>' +
          '<p class="duser">' +
            '<span>@' + esc(item.u) + '</span>' +
            '<button class="copy" id="copyUser" type="button">复制</button>' +
          '</p>' +
          '<div class="dpills">' +
            '<span class="pill">' + esc(KIND_LABEL[item.k] || "条目") + '</span>' +
            (cat ? '<span class="pill pill-accent">' + esc(cat.z) + '</span>' : '') +
            (item.v ? '<span class="pill">已认证</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="dstat">' +
        '<div class="dstat-num">' + fmtNum(item.m) + '</div>' +
        '<div class="dstat-label">' + esc(MEM_LABEL[item.k]) + '数 <span>约 ' + exact(item.m) + '</span></div>' +
      '</div>' +

      '<div class="dactions">' +
        '<a class="btn btn-primary" href="' + link + '" target="_blank" rel="noopener nofollow">' +
          '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3 18.6 20c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.4 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5l18.3-7.1c.8-.3 1.6.2 1.7 1.2z"/></svg>' +
          '在 Telegram 中打开' +
        '</a>' +
        '<button class="btn btn-ghost" id="copyLink" type="button">复制链接</button>' +
      '</div>' +
    '</section>' +

    '<section class="dsection">' +
      '<h2>资料</h2>' +
      '<dl class="dmeta">' +
        rows.map(function (r) {
          return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
        }).join("") +
      '</dl>' +
    '</section>' +

    '<section class="dsection">' +
      '<h2>简介</h2>' +
      '<p class="ddesc">' + esc(descHTML) + '</p>' +
      (showBoth ? '<details class="dmore"><summary>展开原文简介</summary><p class="ddesc ddesc-en">' + esc(descRaw) + '</p></details>' : '') +
      (tagLinks ? '<div class="dtags"><span class="dtags-label">标签</span>' + tagLinks + '</div>' : '') +
    '</section>' +

    '<section class="dsection" id="related"></section>';

  /* ---------- 复制 ---------- */

  function flash(btn, text) {
    var old = btn.textContent;
    btn.textContent = text;
    btn.disabled = true;
    setTimeout(function () { btn.textContent = old; btn.disabled = false; }, 1400);
  }

  function copy(text, btn, okText) {
    var done = function () { flash(btn, okText || "已复制"); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text, btn); });
    } else {
      fallback(text, btn);
    }
  }

  function fallback(text, btn) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); flash(btn, "已复制"); }
    catch (e) { flash(btn, "请手动复制"); }
    document.body.removeChild(ta);
  }

  document.getElementById("copyUser").addEventListener("click", function () {
    copy(item.u, this, "已复制");
  });
  document.getElementById("copyLink").addEventListener("click", function () {
    copy(link, this, "已复制");
  });

  /* ---------- 同类推荐 ---------- */

  var related = ITEMS.filter(function (x) {
    return x.u !== item.u && x.k === item.k && x.c === item.c;
  }).sort(function (a, b) { return (b.m || 0) - (a.m || 0); }).slice(0, 6);

  if (related.length < 6) {
    ITEMS.filter(function (x) {
      return x.u !== item.u && x.k === item.k && x.c !== item.c;
    }).sort(function (a, b) { return (b.m || 0) - (a.m || 0); }).slice(0, 6 - related.length).forEach(function (x) {
      related.push(x);
    });
  }

  if (related.length) {
    document.getElementById("related").innerHTML =
      '<h2>你也可能想看</h2>' +
      '<div class="rel">' +
        related.map(function (x) {
          var c2 = catOf(x);
          var xh = hue(x.u);
          return '<a class="rel-item" href="./detail.html?u=' + encodeURIComponent(x.u) + '">' +
            '<span class="rel-av" style="background:hsl(' + xh + ' 42% 52%)">' +
              '<span>' + esc((x.t.match(/[A-Za-z0-9\u4e00-\u9fa5]/) || ["?"])[0].toUpperCase()) + '</span>' +
              '<img src="https://media.tgbox.cc/avatars/' + encodeURIComponent(x.u) + '.jpg" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' +
            '</span>' +
            '<span class="rel-main">' +
              '<span class="rel-name">' + esc(x.t) + '</span>' +
              '<span class="rel-meta">' + fmtNum(x.m) + ' ' + MEM_LABEL[x.k] + (c2 ? ' · ' + esc(c2.z) : '') + '</span>' +
            '</span>' +
          '</a>';
        }).join("") +
      '</div>';
  }

  var back = document.querySelector(".back");
  if (back) {
    back.addEventListener("click", function (e) {
      if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) {
        e.preventDefault();
        history.back();
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) { history.back(); }
      else { location.href = "./"; }
    }
  });
})();
