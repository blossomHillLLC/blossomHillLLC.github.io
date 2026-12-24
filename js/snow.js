/* Blossom Hill - live weather on the home page (added Dec 2026)
   The page follows the real weather in Woodbury, MN, read from the National Weather Service (free, no key):
     snow           falling snow that piles up on the big letters and purple buttons
     rain, storms   falling rain that splashes on the letters and buttons (harder in a storm; never any flashing)
     sleet          rain and snow together
     fog            soft mist drifting by
     cloudy         a few soft clouds near the top
     any other time purple blossom petals floating by (the standard look; they blow faster when it is windy)
   The mouse blows the snow around, brushes it off the piles, and keeps the rain off like an umbrella.

   SEE ANY WEATHER YOU LIKE by adding this to the address:
     blossomhill.life/?weather=snow    (or rain, storm, sleet, fog, cloudy, petals, windy)

   THINGS YOU CAN CHANGE: */
(function () {
    "use strict";
    var SHOW = { snow: true, rain: true, sleet: true, fog: true, cloudy: true, petals: true };   // false = never show that one
    var FLAKES = 1;            // how much falls: 0.5 = half, 2 = double
    var PILE = 1;              // how deep the snow piles are: 0.5 = thin, 1.5 = thick
    var GROW_SECONDS = 9;      // how long the piles take to build up
    var BUILD_SECONDS = 150;   // snow starts light and reaches its heaviest after this many seconds
    var BRUSH = 24;            // how wide the mouse brushes the piles, in pixels (0 = the mouse does nothing to them)
    var REFILL_SECONDS = 7;    // how long a brushed spot takes to fill back in
    var STATIONS = ["KSTP", "K21D", "KMSP"];   // weather stations, tried in order: St. Paul, Lake Elmo and Minneapolis-St. Paul airports
    var PLACE = [44.8915, -92.95];             // Woodbury, used for the forecast if no station answers
    var CHECK_MINUTES = 10;    // how often the weather is checked again while the page stays open
    /* ------------------------------------------------------------------ */

    if (window.bhSnow || !window.ResizeObserver || !window.fetch) return;
    window.bhSnow = true;
    var NS = "http://www.w3.org/2000/svg";
    var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   // visitor asked for less motion: piles only, nothing moving
    var paused = calm;
    try { if (localStorage.getItem("bh_snow_off") === "1") paused = true; } catch (e) {}

    var css = document.createElement("style");
    css.textContent =
        ".bh-snowcap{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:2;filter:drop-shadow(0 1px 1.5px rgba(50,75,140,.5))}" +
        ".bh-snowcap path{fill:url(#bh-snow-fill);stroke:#e6eefc;stroke-width:.8;stroke-linejoin:round}" +
        ".bh-snowy{position:relative}.bh-snowcap.none{visibility:hidden}" +
        "#bh-snowfall{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1020}" +
        "#bh-sky{position:absolute;left:0;top:0;pointer-events:none;z-index:0}" +
        "#bh-snowbtn{position:fixed;left:14px;bottom:14px;z-index:1021;width:44px;height:44px;border-radius:50%;border:2px solid #9529d1;background:#fff;color:#7a1fb0;font-size:20px;line-height:1;padding:0;opacity:.85;cursor:pointer}" +
        ".bh-sit{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:3;filter:drop-shadow(0 1px 1.5px rgba(40,30,70,.4))}.bh-sit .hop{transform-box:fill-box;transform-origin:50% 100%}.bh-sit .go{animation:bh-hop .7s ease-out}@keyframes bh-hop{0%,100%{transform:none}25%{transform:translateY(-30%) rotate(-9deg)}50%{transform:none}70%{transform:translateY(-10%) rotate(6deg)}}" +
        "#bh-snowbtn:hover,#bh-snowbtn:focus-visible{opacity:1}#bh-snowbtn.off{filter:grayscale(1)}" +
        "@media (max-width:991px){#bh-snowbtn{bottom:88px;width:40px;height:40px}}" +
        "@media print{.bh-snowcap,#bh-snowfall,#bh-sky,#bh-snowbtn{display:none!important}}";
    document.head.appendChild(css);
    var defs = document.createElementNS(NS, "svg");
    defs.setAttribute("aria-hidden", "true"); defs.setAttribute("width", "0"); defs.setAttribute("height", "0"); defs.style.position = "absolute";
    defs.innerHTML = '<linearGradient id="bh-snow-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f1ff"/><stop offset=".3" stop-color="#fff"/><stop offset=".6" stop-color="#f6f9ff"/><stop offset="1" stop-color="#bfd2f3"/></linearGradient>';
    document.body.appendChild(defs);

    /* ---------- the shape of a pile: base = [[x,y],...] along the surface it sits on ---------- */
    function bumps() {   // a smooth random up and down
        var a = Math.random() * 6.3, b = Math.random() * 6.3, c = Math.random() * 6.3;
        return function (x) { return 1 + 0.16 * Math.sin(x * 0.055 + a) + 0.1 * Math.sin(x * 0.13 + b) + 0.05 * Math.sin(x * 0.31 + c); };
    }
    function pilePath(p, g) {
        var n = p.base.length, up = [], f = function (v) { return v.toFixed(1); };
        for (var i = 0; i < n; i++) {
            var t = i / (n - 1), round = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), p.edge);
            up.push([p.base[i][0], p.base[i][1] - p.depth * g * round * p.bump(p.base[i][0]) * p.h[i]]);
        }
        var d = "M" + f(up[0][0]) + " " + f(up[0][1] + p.sink * 0.5 * Math.min(1, p.h[0]));
        for (i = 1; i < n - 1; i++) d += "Q" + f(up[i][0]) + " " + f(up[i][1]) + " " + f((up[i][0] + up[i + 1][0]) / 2) + " " + f((up[i][1] + up[i + 1][1]) / 2);
        d += "L" + f(up[n - 1][0]) + " " + f(up[n - 1][1] + p.sink * 0.5 * Math.min(1, p.h[n - 1]));
        for (i = n - 2; i > 0; i--) d += "L" + f(p.base[i][0]) + " " + f(p.base[i][1] + p.sink * g * Math.min(1, p.h[i]) * (0.75 + 0.5 * Math.abs(p.bump(p.base[i][0] * 1.7 + 40) - 0.8)));
        return d + "Z";
    }

    /* ---------- letters: find the flat and gently curved tops of each letter ---------- */
    var cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true }), cache = {};
    function tops(ch, font, size) {
        var key = font + "|" + ch; if (cache[key]) return cache[key];
        var S = Math.max(1, Math.min(3, 160 / size)), pad = Math.ceil(size * 0.3);
        cx.font = font; var m = cx.measureText(ch), w = Math.ceil((m.width + pad * 2) * S), h = Math.ceil(size * 1.7 * S), by = size * 1.2;
        cv.width = w; cv.height = h; cx.setTransform(S, 0, 0, S, 0, 0); cx.font = font; cx.textBaseline = "alphabetic"; cx.fillText(ch, pad, by);
        var px = cx.getImageData(0, 0, w, h).data, top = [], out = [], run = null, x, y;
        for (x = 0; x < w; x++) { top[x] = -1; for (y = 0; y < h; y++) if (px[(y * w + x) * 4 + 3] > 120) { top[x] = y; break; } }
        function close() { if (run && run.length / S > size * 0.05) out.push(run.map(function (q) { return [q[0] / S - pad, q[1] / S - by]; })); run = null; }
        for (x = 0; x < w; x++) {
            if (top[x] < 0) { close(); continue; }
            if (run && Math.abs(top[x] - top[Math.max(0, x - 2)]) > 2.6) close();
            (run = run || []).push([x, top[x]]);
        }
        close();
        // letters with a sharp point, such as A: make sure the very top always counts
        var peak = -1; for (x = 0; x < w; x++) if (top[x] >= 0 && (peak < 0 || top[x] < top[peak])) peak = x;
        if (peak >= 0 && !out.some(function (o) { return o.some(function (q) { return q[1] < top[peak] / S - by + size * 0.04; }); })) {
            var a = peak, z = peak, lim = top[peak] + size * 0.07 * S; while (a > 0 && top[a - 1] >= 0 && top[a - 1] <= lim) a--; while (z < w - 1 && top[z + 1] >= 0 && top[z + 1] <= lim) z++;
            run = []; for (x = a; x <= z; x++) run.push([x / S - pad, top[x] / S - by]); while (run.length < 5) run.push([run[run.length - 1][0] + 0.4, run[run.length - 1][1]]); out.push(run); run = null;
        }
        return (cache[key] = { runs: out, asc: m.fontBoundingBoxAscent, desc: m.fontBoundingBoxDescent });
    }
    function thin(run, step) {   // fewer points: smoother and lighter
        var o = [], n = Math.max(4, Math.round((run[run.length - 1][0] - run[0][0]) / step));
        for (var i = 0; i <= n; i++) o.push(run[Math.round(i * (run.length - 1) / n)]);
        return o;
    }
    function letterPiles(el, box, k) {
        var s = getComputedStyle(el), size = parseFloat(s.fontSize), font = s.fontStyle + " " + s.fontWeight + " " + size + "px " + s.fontFamily, out = [];
        var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node, r = document.createRange(), id = 0;
        while ((node = walk.nextNode())) for (var i = 0; i < node.data.length; i++) {
            var ch = node.data[i]; if (/[\s.,\-'\u2019]/.test(ch)) continue;
            r.setStart(node, i); r.setEnd(node, i + 1); var b = r.getBoundingClientRect(); if (!b.width) continue;
            id++; var T = tops(ch, font, size), x0 = (b.left - box.left) / k, y0 = (b.top - box.top) / k + (b.height / k) * T.asc / (T.asc + T.desc);
            T.runs.forEach(function (run) {
                var w = run[run.length - 1][0] - run[0][0];
                out.push({ ch: ch, mark: id, size: size, base: thin(run, size * 0.035).map(function (q) { return [q[0] + x0, q[1] + y0]; }), bump: bumps(), edge: 0.5, sink: Math.max(1, size * 0.045 - 0.4),
                    depth: PILE * size * 0.105 * Math.min(1, 0.35 + w / (size * 0.45)) });
            });
        }
        return out;
    }

    /* ---------- buttons: one long lumpy pile along the top, following the rounded corners ---------- */
    function buttonPiles(el, w, h) {
        var s = getComputedStyle(el), r = Math.min(parseFloat(s.borderTopLeftRadius) || 0, h / 2, w / 2), bl = parseFloat(s.borderLeftWidth) || 0, bt = parseFloat(s.borderTopWidth) || 0;
        if (/%/.test(s.borderTopLeftRadius)) r = Math.min(w, h) / 2;
        var round = w < h * 1.4, a = r * (round ? 0.42 : 0.3), z = w - a, n = Math.max(10, Math.round((z - a) / 5)), base = [];
        for (var i = 0; i <= n; i++) {
            var x = a + (z - a) * i / n, dx = x < r ? r - x : x > w - r ? x - (w - r) : 0;
            base.push([x - bl, r - Math.sqrt(Math.max(0, r * r - dx * dx)) - bt]);
        }
        return [{ base: base, bump: bumps(), edge: round ? 0.6 : 0.3, sink: round ? 3 : 2.8, depth: PILE * Math.min(8, h * (round ? 0.13 : 0.16)) }];
    }

    /* ---------- put the piles on the page and keep them in place ---------- */
    var spots = [], level = 0, goal = 0, levelTimer = null;
    function paint(sp, g) { sp.paths.forEach(function (q) { q.el.setAttribute("d", pilePath(q.p, g)); }); sp.g = g; }
    function growth() { return level <= 0 ? 0 : 0.12 + 0.88 * (1 - (1 - level) * (1 - level)); }
    function repaint() { var g = growth(); spots.forEach(function (sp) { if (sp.svg) { sp.svg.classList.toggle("none", !g); if (g) paint(sp, g); } }); }
    function pileTo(want) {   // 1 = snow piles up, 0 = it melts away
        goal = want; clearInterval(levelTimer); if (calm) level = goal; repaint(); if (level === goal) return;
        levelTimer = setInterval(function () {
            var d = 0.2 / GROW_SECONDS; level = Math.abs(goal - level) <= d ? goal : level + (goal > level ? d : -d);
            if (level === goal) clearInterval(levelTimer); repaint();
        }, 200);
    }
    function build(sp) {
        var el = sp.el, w = el.offsetWidth, h = el.offsetHeight, box = el.getBoundingClientRect(), k = box.width / w;
        if (!w || !h) return;
        if (!(k > 0.2)) { clearTimeout(sp.wait); sp.wait = setTimeout(function () { build(sp); }, 400); return; }   // still zooming in
        if (sp.svg) sp.svg.remove(); if (sp.sit) { sp.sit.remove(); sp.sit = null; }
        var piles = sp.button ? buttonPiles(el, w, h) : letterPiles(el, box, k), svg = document.createElementNS(NS, "svg");
        svg.setAttribute("class", "bh-snowcap"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
        sp.paths = piles.map(function (p) { p.h = p.base.map(function () { return 1; }); var q = document.createElementNS(NS, "path"); svg.appendChild(q); return { el: q, p: p }; });
        if (getComputedStyle(el).position === "static") el.classList.add("bh-snowy");
        el.appendChild(svg); sp.svg = svg; if (!sp.button) sitOn(sp, piles); svg.classList.toggle("none", !level); paint(sp, growth());
    }
    /* ---------- on a holiday (js/holidays.js): pumpkins, gifts and so on sit on the letters ---------- */
    var HATS = {   // drawn 100 wide, sitting on the point 0,0
        santa: '<g transform="rotate(-9)"><path d="M-40 -14C-34 -58 -8 -84 26 -78C48 -74 58 -56 60 -36C50 -46 42 -48 36 -44C42 -32 42 -24 40 -14Z" fill="#d32f2f"/><path d="M4 -70C22 -66 32 -56 36 -44C42 -32 42 -24 40 -14L22 -14C24 -38 18 -56 4 -70Z" fill="#a91f1f" opacity=".55"/><rect x="-48" y="-20" width="96" height="22" rx="11" fill="#fff"/><path d="M-42 -3H42" stroke="#cfd8ea" stroke-width="4" stroke-linecap="round"/><circle cx="61" cy="-31" r="12" fill="#fff"/></g>',
        witch: '<g transform="rotate(-8)"><ellipse cx="0" cy="-7" rx="56" ry="10" fill="#3d1b5c"/><path d="M-32 -10C-22 -34 -14 -62 4 -92C10 -98 30 -96 34 -86C22 -88 18 -82 19 -74C22 -50 26 -28 32 -10C14 -3 -16 -3 -32 -10Z" fill="#4f2478"/><path d="M-32 -11C-29 -18 -27 -23 -25 -28C-8 -21 10 -21 27 -27L32 -11C14 -4 -16 -4 -32 -11Z" fill="#f28c28"/><rect x="-8" y="-25" width="16" height="14" rx="2" fill="none" stroke="#ffd54a" stroke-width="4"/></g>',
        party: '<g transform="rotate(-10)"><path d="M-32 0L0 -84L32 0Q0 11 -32 0Z" fill="#9529d1"/><path d="M-22 -26Q2 -15 21 -28L15 -44Q0 -34 -16 -42Z" fill="#ffd54a"/><circle cx="-13" cy="-9" r="5" fill="#fff"/><circle cx="12" cy="-10" r="5" fill="#ffd54a"/><circle cx="1" cy="-56" r="4.5" fill="#fff"/><circle cx="0" cy="-86" r="11" fill="#ffd54a"/></g>',
        green: '<g transform="rotate(-8)"><path d="M-31 -10L-28 -66Q0 -74 28 -66L31 -10Z" fill="#2e9e5b"/><path d="M-31 -10L-30 -27Q0 -20 30 -27L31 -10Z" fill="#1c4f31"/><rect x="-11" y="-29" width="22" height="17" rx="2" fill="none" stroke="#ffd54a" stroke-width="5"/><ellipse cx="0" cy="-7" rx="52" ry="9" fill="#268a4e"/></g>'
    };
    function sitOn(sp, piles) {
        if (sp.sit) { sp.sit.remove(); sp.sit = null; }
        var H = window.bhHoliday; if (!H || !H.sit || !H.sit.length || !piles.length) return;
        var hero = sp.el.classList.contains("display-1") || sp.el.tagName === "H1", size = piles[0].size, wide = size * (hero ? (size > 50 ? 0.46 : 0.62) : 0.62), html = "", taken = [], letters = {}, order = [];
        piles.forEach(function (p) {   // the highest part of every letter, and how far it reaches left and right
            var L = letters[p.mark]; if (!L) { L = letters[p.mark] = { ch: p.ch, x0: 1e9, x1: -1e9, y: 1e9, n: p.mark }; order.push(L); }
            var y = Math.min.apply(null, p.base.map(function (q) { return q[1]; })); L.x0 = Math.min(L.x0, p.base[0][0]); L.x1 = Math.max(L.x1, p.base[p.base.length - 1][0]);
            if (y < L.y - size * 0.06) { L.y = y; L.a = p.base[0][0]; L.b = p.base[p.base.length - 1][0]; }
        });
        if (hero && H.hat && HATS[H.hat]) {
            var f = order[0], z = size * (size > 50 ? 0.0062 : 0.0072), hx = (f.x0 + f.x1) / 2; taken.push([hx, f.y]);
            html += '<g transform="translate(' + hx.toFixed(1) + " " + (f.y + size * 0.13).toFixed(1) + ") scale(" + z.toFixed(3) + ')"><g class="hop">' + HATS[H.hat] + "</g></g>";
        }
        var good = order.filter(function (L) {   // letters with room on top: nothing taller right beside them, no tail hanging from the line above
            if (/[ijltf!?&()]/.test(L.ch)) return false; var x = (L.a + L.b) / 2;
            return order.every(function (o) {
                if (o === L || o.x1 < x - wide * 0.5 || o.x0 > x + wide * 0.5) return true;
                if (Math.abs(o.y - L.y) < size * 0.6) return o.y > L.y - size * 0.1;
                return !(o.y < L.y && L.y - o.y < size * 1.7 && /[gjpqy]/.test(o.ch));
            });
        });
        var many = hero ? Math.max(3, Math.min(6, Math.round(order.length / 5))) : 1, pic = 0;
        for (var i = 0; i < many && good.length; i++) {
            var L = good[hero ? Math.min(good.length - 1, Math.round((i + 0.5) * good.length / many)) : good.length - 1], x = (L.a + L.b) / 2;
            if (taken.some(function (t) { return Math.abs(t[0] - x) < size * 0.95 && Math.abs(t[1] - L.y) < size * 0.9; })) continue;
            taken.push([x, L.y]);
            var it = H.sit[pic++ % H.sit.length], art = /^art:/.test(it) && window.bhArt && window.bhArt[it.slice(4)];
            html += '<g transform="translate(' + x.toFixed(1) + " " + (L.y + size * 0.045).toFixed(1) + ') rotate(' + [-5, 4, -2, 6][i % 4] + ')"><g class="hop">' + (art ? '<g transform="scale(' + (wide * 1.2 / 100).toFixed(3) + ')">' + art + "</g>" : '<text text-anchor="middle" y="' + (-wide * 0.12).toFixed(1) + '" font-size="' + wide.toFixed(1) + '" style="text-shadow:none;font-weight:400;font-family:\'Segoe UI Emoji\',\'Apple Color Emoji\',\'Noto Color Emoji\',sans-serif">' + it + "</text>") + "</g></g>";
        }
        if (!html) return;
        var svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "bh-sit"); svg.setAttribute("aria-hidden", "true"); svg.innerHTML = html;
        sp.el.appendChild(svg); sp.sit = svg;
    }
    var lastHop = 0;
    function hop(x, y) {   // they give a little hop when the mouse goes over them
        document.querySelectorAll(".bh-sit .hop:not(.go)").forEach(function (g) {
            var b = g.getBoundingClientRect(); if (!b.width || x < b.left - 4 || x > b.right + 4 || y < b.top - 4 || y > b.bottom + 4) return;
            g.classList.add("go"); setTimeout(function () { g.classList.remove("go"); }, 750);
        });
    }
    function isPurple(el) {
        var c = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []).map(Number);
        return c.length >= 3 && (c.length < 4 || c[3] > 0.5) && c[2] > 140 && c[0] > 80 && c[1] < 110 && c[2] > c[0];
    }
    function start() {
        var seen = new ResizeObserver(function (list) { list.forEach(function (e) { var sp = e.target.bhSnowSpot; if (sp) { clearTimeout(sp.wait); sp.wait = setTimeout(function () { build(sp); }, 60); } }); });
        function add(el, button) { if (el.bhSnowSpot) return; var sp = { el: el, button: button, paths: [] }; el.bhSnowSpot = sp; spots.push(sp); seen.observe(el); }
        document.querySelectorAll(".display-1, h1.display-6, h2.display-6").forEach(function (el) { add(el, false); });
        document.querySelectorAll("a, button").forEach(function (el) { if (!el.closest(".dropdown-menu, .bhh-panel") && isPurple(el)) add(el, true); });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cache = {}; spots.forEach(build); });
        sky(); follow();
    }

    /* ---------- the mouse: brushes snow off the piles and blows the falling flakes around ---------- */
    var mouse = { x: -999, y: -999, vx: 0, vy: 0, at: 0 }, puffs = [], stirred = [], settling = false, lastSettle = 0;
    function puff(x, y, vx, vy) { if (!paused && puffs.length < 140) puffs.push({ x: x, y: y, vx: vx, vy: vy, r: 1.2 + Math.random() * 2, t: 0, life: 0.7 + Math.random() * 0.8 }); }
    function brush(x0, y0, x1, y1, vx, vy) {
        var len = Math.hypot(x1 - x0, y1 - y0), speed = Math.hypot(vx, vy); if (!BRUSH || !level || len < 0.5) return;
        spots.forEach(function (sp) {
            if (!sp.svg || !sp.el.offsetWidth) return;
            var b = sp.el.getBoundingClientRect(), m = BRUSH + 8;
            if (Math.max(x0, x1) < b.left - m || Math.min(x0, x1) > b.right + m || Math.max(y0, y1) < b.top - m || Math.min(y0, y1) > b.bottom + m) return;
            var o = sp.svg.getBoundingClientRect(), k = b.width / sp.el.offsetWidth || 1, ox = o.left, oy = o.top, hit = false, dir = vx > 0 ? 1 : -1;
            sp.paths.forEach(function (q) {
                var p = q.p, n = p.base.length, moved = 0, last = -1;
                for (var i = 0; i < n; i++) {
                    var px = ox + p.base[i][0] * k, py = oy + (p.base[i][1] - p.depth * 0.4) * k;
                    var t = Math.max(0, Math.min(1, ((px - x0) * (x1 - x0) + (py - y0) * (y1 - y0)) / (len * len))), d = Math.hypot(px - x0 - t * (x1 - x0), py - y0 - t * (y1 - y0));
                    var near = 1 - d / BRUSH; if (near <= 0) continue;
                    var off = Math.min(p.h[i], near * Math.min(1, 0.12 + len / 26)); if (off < 0.01) continue;
                    p.h[i] -= off; moved += off; last = i; hit = true;
                    if (Math.random() < off * 0.55) puff(px, py - 2, vx * (0.15 + Math.random() * 0.3) + (Math.random() - 0.5) * 50, vy * 0.2 - 25 - Math.random() * Math.min(90, 30 + speed * 0.08));
                }
                // part of the snow is pushed into a little heap just ahead of the mouse
                if (last >= 0 && n > 14) { var step = Math.abs(p.base[1][0] - p.base[0][0]) * k || 5, c = Math.round((x1 + dir * BRUSH * 1.05 - ox) / k); for (var j = 0; j < n; j++) { var e = Math.abs(p.base[j][0] - c) * k; if (e < 16) p.h[j] = Math.min(1.7, p.h[j] + moved * 0.16 * (1 - e / 16) * Math.min(1, step / 5)); } }
            });
            if (hit && stirred.indexOf(sp) < 0) stirred.push(sp);
        });
        if (stirred.length && !settling) { settling = true; lastSettle = performance.now(); requestAnimationFrame(settle); }
    }
    function settle(now) {   // edges slump smooth and the brushed spots slowly fill in again
        var dt = Math.min(0.05, Math.max(0, (now - lastSettle) / 1000)); lastSettle = now;
        stirred = stirred.filter(function (sp) {
            var busy = false;
            sp.paths.forEach(function (q) {
                var h = q.p.h, old = h.slice(), n = h.length;
                for (var i = 0; i < n; i++) {
                    var side = ((i ? old[i - 1] : old[i]) + (i < n - 1 ? old[i + 1] : old[i])) / 2 - old[i];
                    h[i] += side * Math.min(0.4, dt * 5) + Math.max(-1, Math.min(1, (1 - old[i]) * 2.2)) * dt * (old[i] > 1 ? 0.5 : 1 / REFILL_SECONDS);
                    if (Math.abs(1 - h[i]) > 0.02) busy = true;
                }
                if (!busy) for (i = 0; i < n; i++) if (Math.abs(1 - h[i]) <= 0.02) h[i] = 1;
            });
            paint(sp, growth()); return busy;
        });
        if (stirred.length) requestAnimationFrame(settle); else settling = false;
    }
    function watchMouse() {
        addEventListener("pointermove", function (e) {
            var now = performance.now(), dt = (now - mouse.at) / 1000, fresh = dt < 0.25;
            if (fresh && dt < 0.012) return;   // enough detail, less work
            var vx = fresh ? (e.clientX - mouse.x) / dt : 0, vy = fresh ? (e.clientY - mouse.y) / dt : 0, top = 1800;
            vx = Math.max(-top, Math.min(top, vx)); vy = Math.max(-top, Math.min(top, vy));
            if (fresh && now - lastHop > 60) { lastHop = now; hop(e.clientX, e.clientY); }
            if (fresh) brush(mouse.x, mouse.y, e.clientX, e.clientY, vx, vy);
            mouse.x = e.clientX; mouse.y = e.clientY; mouse.vx = vx; mouse.vy = vy; mouse.at = now;
        }, { passive: true });
    }

    /* ---------- the sky: everything that moves, drawn on one see-through sheet over the page ---------- */
    var now = { kind: "none", n: 1, wind: 0, clouds: 0, petals: false, words: "" }, wake = function () {}, label = function () {};
    var ICON = { snow: "\u2744\uFE0F", rain: "\uD83C\uDF27\uFE0F", sleet: "\uD83C\uDF28\uFE0F", fog: "\uD83C\uDF2B\uFE0F", cloudy: "\u2601\uFE0F", petals: "\uD83C\uDF38" };
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function picture(w, h, draw) { var p = document.createElement("canvas"); p.width = w; p.height = h; draw(p.getContext("2d")); return p; }
    function glow(q, x, y, r, stops) { var a = q.createRadialGradient(x, y, 0, x, y, r); stops.forEach(function (s) { a.addColorStop(s[0], s[1]); }); q.fillStyle = a; q.beginPath(); q.arc(x, y, r, 0, 6.3); q.fill(); }
    var PIC = {
        flake: picture(32, 32, function (q) { glow(q, 16, 16, 16, [[0, "#fff"], [0.35, "#f4f8ff"], [0.62, "rgba(196,212,243,.95)"], [1, "rgba(176,196,236,0)"]]); }),
        dot: picture(48, 48, function (q) { glow(q, 24, 24, 24, [[0, "#fff"], [0.56, "#fff"], [0.74, "rgba(150,172,220,.85)"], [0.88, "rgba(120,145,200,.3)"], [1, "rgba(120,145,200,0)"]]); }),
        crystal: picture(96, 96, function (q) {   // a six-pointed snowflake: white, with a soft blue edge so it shows on light backgrounds
            q.translate(48, 48); q.lineCap = "round"; q.lineJoin = "round";
            [["rgba(104,130,188,.62)", 13], ["#ffffff", 6.4]].forEach(function (pen) {
                q.strokeStyle = pen[0]; q.lineWidth = pen[1]; q.beginPath();
                for (var i = 0; i < 6; i++) {
                    var a = i * Math.PI / 3, at = function (d, side) { return [Math.sin(a) * d + Math.cos(a) * side, -Math.cos(a) * d + Math.sin(a) * side]; }, p = at(38, 0), m = at(20, 0), l = at(30, -10), n = at(30, 10);
                    q.moveTo(0, 0); q.lineTo(p[0], p[1]); q.moveTo(l[0], l[1]); q.lineTo(m[0], m[1]); q.lineTo(n[0], n[1]);
                }
                q.stroke();
            });
        }),
        cloud: picture(520, 220, function (q) {
            [[110, 140, 70], [190, 100, 88], [285, 88, 86], [370, 118, 80], [430, 146, 58], [250, 146, 72], [330, 150, 66], [170, 152, 60]].forEach(function (b) { glow(q, b[0], b[1] + 8, b[2], [[0, "rgba(176,190,214,.5)"], [0.6, "rgba(186,199,221,.3)"], [1, "rgba(186,199,221,0)"]]); });
            [[110, 132, 62], [190, 92, 80], [285, 80, 78], [370, 110, 72], [428, 138, 50], [250, 136, 64], [330, 140, 58]].forEach(function (b) { glow(q, b[0], b[1], b[2], [[0, "rgba(255,255,255,.95)"], [0.55, "rgba(255,255,255,.7)"], [1, "rgba(255,255,255,0)"]]); });
        }),
        mist: picture(256, 256, function (q) { glow(q, 128, 128, 128, [[0, "rgba(226,231,240,.9)"], [0.5, "rgba(222,228,238,.5)"], [1, "rgba(222,228,238,0)"]]); }),
        petal: picture(40, 28, function (q) { var a = q.createLinearGradient(0, 0, 40, 28); a.addColorStop(0, "#c79be6"); a.addColorStop(1, "#8b34c4"); q.fillStyle = a; q.beginPath(); q.moveTo(2, 14); q.quadraticCurveTo(14, -4, 38, 13); q.quadraticCurveTo(16, 32, 2, 14); q.fill(); })
    };

    // on a holiday (js/holidays.js) some of the petals become holiday pictures
    var HOL = window.bhHoliday || null, HOLPICS = ((HOL && HOL.pics) || []).map(function (e) {
        if (/^art:/.test(e)) return picture(128, 128, function (q) { var im = new Image(); im.onload = function () { q.drawImage(im, 0, 0, 128, 128); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-56 -106 112 112">' + ((window.bhArt || {})[e.slice(4)] || "") + "</svg>"); });
        return picture(64, 64, function (q) { q.font = '46px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(e, 32, 35); });
    });

    function sky() {
        var c = document.createElement("canvas"), g = c.getContext("2d"), back = document.createElement("canvas"), k = back.getContext("2d"), BW = 0, BH = 0, W, H, R, last = 0, going = false, t = 0;
        var flakes = [], drops = [], clouds = [], mists = [], petals = [], snowed = 0, fade = { fog: 0, clouds: 0 }, tops = [], topsAt = 0;
        c.id = "bh-snowfall"; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c);
        back.id = "bh-sky"; back.setAttribute("aria-hidden", "true");
        // clouds and mist go inside the big photo at the top, behind the words, so nothing gets hard to read
        function place() {
            var slide = document.querySelector("#header-carousel .carousel-item.active"), photo = slide && slide.offsetWidth ? slide.querySelector("video, img") : null, home = slide;
            if (!photo) { photo = document.querySelector("picture > img[fetchpriority]"); home = photo && photo.offsetWidth ? photo.closest("div") : null; }
            if (!home) { BW = 0; back.remove(); return; }
            var after = photo.closest("picture") || photo; if (after.nextElementSibling !== back) { if (getComputedStyle(home).position === "static") home.style.position = "relative"; after.after(back); }
            var w = home.offsetWidth, h = photo.offsetHeight; if (w !== BW || h !== BH) { var fresh = Math.abs(w - BW) > 40 || !BH; BW = w; BH = h; back.width = w * R; back.height = h * R; back.style.width = w + "px"; back.style.height = h + "px"; if (fresh) scenery(); }
        }
        // small soft dots and slowly spinning snowflakes, drifting down gently; bigger ones fall a little faster
        function flake(any) {
            var six = Math.random() < 0.24, z = Math.pow(Math.random(), 1.5), d = six ? rnd(13, 17) : 2.4 + z * 5.6;
            return { x: rnd(-60, W + 60), y: any ? rnd(-20, H) : rnd(-60, -14), d: d, six: six, v: six ? rnd(46, 68) : 19 + z * 48, s: rnd(8, 30), w: Math.PI / rnd(1.6, 5), p: rnd(0, 6.3), drift: rnd(-2, 4), a: rnd(0, 6.3), turn: (Math.random() < 0.5 ? -1 : 1) * 6.283 / rnd(6.5, 18), vx: 0, vy: 0, o: six ? rnd(0.82, 1) : 0.55 + z * 0.45, seen: any ? 0 : 1 };
        }
        function drop(any) { var z = Math.random(), lean = Math.abs(now.wind) * H * 0.35; return { x: rnd(-lean, W + lean), y: any ? rnd(-H, 0) : rnd(-60, -10), v: 620 + z * 380, l: 13 + z * 13, near: z > 0.4 }; }
        function petal() { return { x: (now.wind < 0 ? W + 20 : -20) - (now.wind < 0 ? -1 : 1) * rnd(0, W * 0.6), y: rnd(-0.1, 0.8) * H, v: rnd(90, 190), a: rnd(0, 6.3), s: rnd(0.4, 0.8), p: rnd(0, 6.3), pic: HOLPICS.length && Math.random() < (W < 700 ? 0.35 : 0.5) ? HOLPICS[Math.floor(Math.random() * HOLPICS.length)] : null }; }
        function base() { return Math.min(110, Math.max(28, W * H / 15000)) * FLAKES; }
        function wants() {
            var k = now.kind, b = base() * now.n, area = Math.min(1.5, Math.max(0.36, W * H / 1000000)) * FLAKES * now.n;
            var storm = Math.min(1, snowed / BUILD_SECONDS);   // snow starts light and slowly gets heavier
            return { flakes: Math.min(340, Math.round(k === "snow" ? area * (110 + 115 * storm) : k === "sleet" ? area * 60 : 0)), drops: Math.min(420, Math.round(k === "rain" ? b * 2.2 : k === "sleet" ? b * 0.9 : 0)), petals: now.petals ? (W < 700 ? 7 : 14) : 0 };
        }
        function size() { W = innerWidth; H = innerHeight; R = Math.min(2, devicePixelRatio || 1); c.width = W * R; c.height = H * R; }
        function scenery() {   // things that sit still or drift slowly
            var small = BW < 700, z = small ? 0.5 : 1;
            clouds = []; for (var i = 0; i < 5; i++) clouds.push({ x: (((i * 2) % 5) / 5 + rnd(-0.08, 0.1)) * BW, y: rnd(0.02, small ? 0.3 : 0.2) * BH, w: rnd(260, 440) * z, v: rnd(5, 13) });
            mists = []; for (i = 0; i < 10; i++) mists.push({ x: rnd(-0.1, 1.1) * BW, y: rnd(0.2, 1) * BH, w: rnd(0.6, 1) * Math.max(BW, 500), v: rnd(8, 22) * (i % 2 ? 1 : -1) });
        }
        function findTops() {   // where rain can splash: the tops of the letters and buttons on the screen now
            tops = [];
            spots.forEach(function (sp) {
                if (!sp.svg || !sp.el.offsetWidth) return; var b = sp.el.getBoundingClientRect(); if (b.bottom < 0 || b.top > H) return;
                var o = sp.svg.getBoundingClientRect(), k = b.width / sp.el.offsetWidth || 1;
                sp.paths.forEach(function (q) { var a = q.p.base, m = a[a.length >> 1]; tops.push([o.left + a[0][0] * k, o.left + a[a.length - 1][0] * k, o.top + m[1] * k]); });
            });
        }
        function splash(x, y) { for (var i = 0; i < 3 && puffs.length < 160; i++) puffs.push({ x: x, y: y - 1, vx: rnd(-70, 70), vy: rnd(-130, -50), r: rnd(0.8, 1.5), t: 0, life: rnd(0.2, 0.38), wet: true }); }

        function scene(dt) {
            var a = fade;
            if (a.clouds > 0.01) clouds.slice(0, now.clouds || 5).forEach(function (q) {
                q.x += q.v * (1 + Math.abs(now.wind) * 2) * (now.wind < 0 ? -1 : 1) * dt; if (q.x > BW + 20) q.x = -q.w; if (q.x < -q.w - 20) q.x = BW;
                k.globalAlpha = a.clouds * 0.95; k.drawImage(PIC.cloud, q.x, q.y, q.w, q.w * 0.42);
            });
            if (a.fog > 0.01) mists.forEach(function (q) {
                q.x += q.v * dt; if (q.x > BW + q.w / 2) q.x = -q.w / 2; if (q.x < -q.w / 2) q.x = BW + q.w / 2;
                k.globalAlpha = a.fog * 0.75; k.drawImage(PIC.mist, q.x - q.w / 2, q.y - q.w * 0.2, q.w, q.w * 0.4);
            });
        }

        // fireworks for the 4th of July: each one opens slowly and fades away, only two or three at a time, no flashes
        var rockets = [], nextRocket = 0;
        function fireworks(dt) {
            nextRocket -= dt; var small = BW < 700;
            if (nextRocket <= 0 && rockets.length < 3) {
                nextRocket = rnd(1.3, 2.2); var f = { x: (Math.random() < 0.5 ? rnd(0.06, 0.3) : rnd(0.7, 0.94)) * BW, y: rnd(0.24, 0.5) * BH, t: -0.9, r: rnd(100, 160) * (small ? 0.5 : 1), c: HOL.fireworks[Math.floor(Math.random() * HOL.fireworks.length)], c2: HOL.fireworks[Math.floor(Math.random() * HOL.fireworks.length)], a: rnd(0, 1), n: small ? 16 : 24 };
                rockets.push(f);
            }
            k.lineCap = "round";
            rockets = rockets.filter(function (f) {
                f.t += dt;
                if (f.t < 0) { var y = f.y + (BH - f.y) * Math.pow(-f.t / 0.9, 1.6); k.globalAlpha = 0.8 * Math.min(1, (0.9 + f.t) * 4); k.strokeStyle = "#ffd98a"; k.lineWidth = 3; k.beginPath(); k.moveTo(f.x, y); k.lineTo(f.x, Math.min(BH, y + 26)); k.stroke(); return true; }
                var life = 3.1, u = f.t / life; if (u >= 1) return false;
                var grow = 1 - Math.pow(1 - Math.min(1, u * 1.5), 3), show = Math.min(1, f.t * 3) * Math.min(1, (1 - u) * 1.9), fall = 46 * u * u;
                [[1, f.c, 0], [0.7, f.c2, 0.5], [0.4, "#ffd54a", 0.25]].forEach(function (ring, ri) {
                    for (var i = 0; i < f.n; i++) {
                        var t = (i + ring[2]) / f.n * 6.283 + f.a, wob = 0.86 + 0.14 * Math.sin(i * 7.3 + f.a * 9), len = f.r * ring[0] * wob * grow, cx = Math.cos(t), sy = Math.sin(t), tail = 0.42 + 0.4 * u;
                        var x1 = f.x + cx * len, y1 = f.y + sy * len + fall, x0 = f.x + cx * len * tail, y0 = f.y + sy * len * tail + fall * 0.55, mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - fall * 0.12, w = small ? 1.7 : 2.8;
                        [["#33225a", show * 0.28, w + 2], [ring[1], show, w]].forEach(function (p) { k.globalAlpha = p[1]; k.strokeStyle = p[0]; k.lineWidth = p[2]; k.beginPath(); k.moveTo(x0, y0); k.quadraticCurveTo(mx, my, x1, y1); k.stroke(); });   // the dark edge keeps it visible on light walls
                        if (ri === 0) { k.fillStyle = "#fff3c4"; k.globalAlpha = show; k.beginPath(); k.arc(x1, y1, w * 0.95, 0, 6.3); k.fill(); }
                    }
                });
                return true;
            });
        }

        function step(time) {
            if (paused || document.hidden) { going = false; return; }
            var dt = Math.min(0.05, (time - last) / 1000 || 0), want = wants(), up = window.pageYOffset || 0, i; last = time; t += dt; snowed = now.kind === "snow" ? snowed + dt : 0;
            g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H);
            fade.fog += ((now.kind === "fog" ? 1 : 0) - fade.fog) * Math.min(1, dt * 1.2);
            fade.clouds += ((now.clouds ? 1 : 0) - fade.clouds) * Math.min(1, dt * 1.2);

            place();
            if (BW && BH) { k.setTransform(R, 0, 0, R, 0, 0); k.clearRect(0, 0, BW, BH); if (up < BH + 150) { scene(dt); if (HOL && HOL.fireworks) fireworks(dt); } }

            // snow
            for (i = 0; i < 6 && flakes.length < want.flakes; i++) flakes.push(flake(true));   // they fade in, spread over the screen
            var gust = time - mouse.at < 120, slow = Math.pow(0.12, dt), REACH = 110;
            flakes = flakes.filter(function (f) {
                var x = f.x + Math.sin(f.p) * f.s;
                if (gust) {   // flakes near a moving mouse are swept along and pushed aside
                    var dx = x - mouse.x, dy = f.y - mouse.y, d = Math.hypot(dx, dy) || 1, n = 1 - d / REACH;
                    if (n > 0) { var sp = Math.min(1, Math.hypot(mouse.vx, mouse.vy) / 500); f.vx += (mouse.vx * 2.2 + dx / d * 1100 * sp) * n * dt; f.vy += (mouse.vy * 2.2 + dy / d * 1100 * sp) * n * dt; }
                }
                f.vx = Math.max(-420, Math.min(420, f.vx * slow)); f.vy = Math.max(-420, Math.min(420, f.vy * slow));
                f.x += (f.vx + f.drift + now.wind * 34) * dt; f.y += (f.v + f.vy) * dt; f.p += dt * f.w; f.a += dt * f.turn; f.seen = Math.min(1, f.seen + dt / 3); x = f.x + Math.sin(f.p) * f.s;
                if (f.y > H + 8 || x < -140 || x > W + 140) { if (flakes.length > want.flakes) { want.flakes++; return false; } var q = flake(false); for (var k in q) f[k] = q[k]; return true; }
                g.globalAlpha = f.o * f.seen * f.seen;
                if (f.six) { var c6 = Math.cos(f.a) * R, s6 = Math.sin(f.a) * R, h6 = f.d * 0.6; g.setTransform(c6, s6, -s6, c6, x * R, f.y * R); g.drawImage(PIC.crystal, -h6, -h6, h6 * 2, h6 * 2); g.setTransform(R, 0, 0, R, 0, 0); }
                else { var hd = f.d * 0.68; g.drawImage(PIC.dot, x - hd, f.y - hd, hd * 2, hd * 2); }
                return true;
            });

            // rain
            while (drops.length < want.drops) drops.push(drop(true));
            if (drops.length) {
                if (time - topsAt > 200) { topsAt = time; findTops(); }
                var lean = now.wind * 0.35, dry = time - mouse.at < 5000 ? 40 : 0, extra = drops.length - want.drops;
                g.lineCap = "round"; g.strokeStyle = "rgb(104,138,190)";
                drops = drops.filter(function (f) {
                    var y0 = f.y, hit = false; f.y += f.v * dt; f.x += f.v * lean * dt;
                    if (dry && f.y > mouse.y - dry && y0 < mouse.y && Math.abs(f.x - mouse.x) < dry && f.y >= mouse.y - Math.sqrt(dry * dry - Math.pow(f.x - mouse.x, 2))) { splash(f.x, f.y); hit = true; }   // the mouse is an umbrella
                    if (!hit && f.near) for (i = 0; i < tops.length; i++) { var p = tops[i]; if (y0 <= p[2] && f.y >= p[2] && f.x >= p[0] && f.x <= p[1]) { splash(f.x, p[2]); hit = true; break; } }
                    if (hit || f.y > H + 20) { if (extra > 0) { extra--; return false; } var q = drop(false); for (var k in q) f[k] = q[k]; return true; }
                    g.globalAlpha = f.near ? 0.75 : 0.42; g.lineWidth = f.near ? 2 : 1.3; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x - f.l * lean, f.y - f.l); g.stroke(); return true;
                });
            }

            // blossom petals: the everyday look, faster when it is windy
            while (petals.length < want.petals) petals.push(petal());
            petals = petals.filter(function (f) {
                var dir = now.wind < 0 ? -1 : 1; f.x += dir * f.v * (0.55 + Math.abs(now.wind) * 1.1) * dt; f.y += (16 + Math.sin(t * 1.3 + f.p) * 34) * dt; f.a += dt * 1.4;
                if (f.x > W + 30 || f.x < -W || f.x > W * 2 || (dir < 0 && f.x < -30) || f.y > H + 20) { if (petals.length > want.petals) { want.petals++; return false; } var q = petal(); for (var k in q) f[k] = q[k]; return true; }
                if (f.pic) { var z = (22 + f.s * 16) * (W < 700 ? 0.72 : 1); g.save(); g.translate(f.x, f.y); g.rotate(Math.sin(f.a * 0.6) * 0.3); if (f.pic.width > 64) z *= 1.35; g.globalAlpha = 0.95; g.drawImage(f.pic, -z / 2, -z / 2, z, z); g.restore(); return true; }
                g.save(); g.translate(f.x, f.y); g.rotate(Math.sin(f.a) * 1.1); g.scale(f.s, f.s * (0.55 + 0.45 * Math.abs(Math.cos(f.a * 0.8)))); g.globalAlpha = 0.85; g.drawImage(PIC.petal, -20, -14); g.restore(); return true;
            });

            // bits of snow knocked off the piles, and rain splashes
            g.fillStyle = "rgb(112,148,204)";
            puffs = puffs.filter(function (f) {
                f.t += dt; f.vy += (f.wet ? 620 : 260) * dt; f.vx *= Math.pow(0.3, dt); f.x += f.vx * dt; f.y += f.vy * dt; if (f.t > f.life) return false;
                g.globalAlpha = Math.min(1, (f.life - f.t) * (f.wet ? 6 : 3)) * (f.wet ? 0.8 : 1);
                if (f.wet) { g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); } else g.drawImage(PIC.flake, f.x - f.r * 1.5, f.y - f.r * 1.5, f.r * 3, f.r * 3); return true;
            });
            g.globalAlpha = 1;
            if (now.kind === "none" && !flakes.length && !drops.length && !petals.length && !puffs.length && fade.fog + fade.clouds < 0.03) { g.clearRect(0, 0, W, H); k.clearRect(0, 0, BW, BH); going = false; return; }
            requestAnimationFrame(step);
        }
        wake = function () { if (!calm && !going && !paused && !document.hidden) { going = true; last = performance.now(); requestAnimationFrame(step); } };
        size(); addEventListener("resize", size);
        document.addEventListener("visibilitychange", function () { wake(); });
        if (calm) return;
        watchMouse();
        // small button to stop or restart the moving weather (accessibility: moving things need a way to stop)
        var b = document.createElement("button"); b.id = "bh-snowbtn"; b.type = "button"; b.style.display = "none";
        label = function () {
            b.style.display = now.kind === "none" ? "none" : ""; b.textContent = (now.kind === "petals" && HOL ? HOL.icon : ICON[now.kind]) || ""; document.documentElement.classList.toggle("bh-still", paused);
            var s = now.words + ". " + (paused ? "Click to show it moving on the page." : "Click to stop the moving weather."); b.title = s; b.setAttribute("aria-label", s); b.classList.toggle("off", paused);
        };
        b.onclick = function () { paused = !paused; try { localStorage.setItem("bh_snow_off", paused ? "1" : "0"); } catch (e) {} if (paused) { puffs = []; g.clearRect(0, 0, W, H); k.clearRect(0, 0, BW, BH); } label(); wake(); };
        document.body.appendChild(b);
    }
    function change(w) { if (w.kind !== "petals" && !SHOW[w.kind]) { w.kind = "petals"; w.clouds = 0; w.petals = true; } if (!SHOW.petals) { w.petals = false; if (w.kind === "petals") w.kind = "none"; } now = w; pileTo(w.kind === "snow" ? 1 : w.kind === "sleet" ? 0.4 : 0); label(); wake(); }

    /* ---------- reading the real weather ---------- */
    // turns the weather service's words, such as "Light Snow and Fog/Mist", into what the page shows
    function read(text, tempC, kmh, from) {
        var s = String(text || "").toLowerCase().split(/\s+and\s+|;/).filter(function (x) { return !/vicinity|chance|chc|recent|haze|smoke|dust/.test(x); }).join(" and ");
        var w = { kind: "petals", n: 1, wind: 0, clouds: 0, petals: true };
        if (kmh != null && from != null) w.wind = Math.max(-1, Math.min(1, -Math.sin(from * Math.PI / 180) * kmh / 40));
        var cold = tempC != null && tempC <= 1, snow = /snow|flurr|blizzard/.test(s), rain = /rain|drizzle|shower|thunder|storm/.test(s.replace(/snow showers?|snow ?storm/g, "snow")), ice = /sleet|ice pellets|freezing (rain|drizzle)|wintry|hail/.test(s);
        if (/unknown precip/.test(s)) { snow = cold; rain = !cold; }
        w.n = /heavy|blizzard|thunder|storm/.test(s) ? 1.8 : /light|flurr|drizzle/.test(s) ? 0.65 : 1.1;
        if (ice || (snow && rain)) w.kind = "sleet";
        else if (snow) w.kind = "snow";
        else if (rain) w.kind = "rain";
        else if (/fog|mist/.test(s) && !/patches|shallow/.test(s)) w.kind = "fog";
        else if (/overcast|mostly cloudy|considerable|^cloudy|broken/.test(s)) { w.kind = "cloudy"; w.clouds = /overcast/.test(s) ? 5 : 4; }
        else if (/partly|few clouds|scattered|mostly (sunny|clear)/.test(s)) { w.kind = "cloudy"; w.clouds = 2; }
        w.petals = !/snow|rain|sleet/.test(w.kind);   // petals are the standard look; they only rest while it rains or snows
        return w;
    }
    function words(text, tempC) { return String(text).replace(/^./, function (x) { return x.toUpperCase(); }) + " in Woodbury right now" + (tempC == null ? "" : ", " + Math.round(tempC * 9 / 5 + 32) + "\u00B0F"); }
    function get(url) {
        var stop = window.AbortController ? new AbortController() : null, late = stop && setTimeout(function () { stop.abort(); }, 8000);
        return fetch(url, stop ? { signal: stop.signal } : {}).then(function (r) { clearTimeout(late); if (!r.ok) throw 0; return r.json(); });
    }
    function station(id) {
        return get("https://api.weather.gov/stations/" + id + "/observations/latest").then(function (o) {
            var p = o.properties, v = function (x) { return x && typeof x.value === "number" ? x.value : null; }; if (!p) throw 0;
            if (!p.textDescription || Date.now() - Date.parse(p.timestamp) > 2.5 * 3600000) throw 0;   // no reading, or an old one: try the next station
            var temp = v(p.temperature), kmh = v(p.windSpeed); if (kmh != null && /m_s-1/.test(p.windSpeed.unitCode || "")) kmh *= 3.6;
            var w = read(p.textDescription, temp, kmh, v(p.windDirection)); w.words = words(p.textDescription, temp); return w;
        });
    }
    function forecast() {   // only used when none of the stations answers
        return get("https://api.weather.gov/points/" + PLACE.join(",")).then(function (o) { return get(o.properties.forecastHourly); }).then(function (o) {
            var p = o.properties.periods.filter(function (x) { return Date.parse(x.endTime) > Date.now(); })[0], temp = p.temperatureUnit === "F" ? (p.temperature - 32) * 5 / 9 : p.temperature;
            var w = read(p.shortForecast, temp, (parseFloat(p.windSpeed) || 0) * 1.609, { N: 0, E: 90, S: 180, W: 270 }[String(p.windDirection || "").slice(-1)]); w.words = words(p.shortForecast, temp); return w;
        });
    }
    function follow() {
        var pick = (/[?&]weather=(\w+)/.exec(location.search) || [])[1];
        if (pick) {   // looking at one kind of weather on purpose
            var say = { snow: "Snow", rain: "Rain", storm: "Thunderstorm", sleet: "Sleet", fog: "Fog", cloudy: "Overcast", petals: "Clear", clear: "Clear", windy: "Clear" }[pick.toLowerCase()];
            if (say) { var w = read(say, 0, pick === "windy" ? 40 : 10, 270); w.words = "Preview: " + pick; change(w); return; }
        }
        function check() {
            var old = null; try { old = JSON.parse(localStorage.getItem("bh_weather2") || "null"); } catch (e) {}
            if (old && old.w && Date.now() - old.at < (CHECK_MINUTES - 1) * 60000 && Date.now() >= old.at) { change(old.w); return; }
            var tries = STATIONS.map(function (id) { return function () { return station(id); }; }).concat([forecast]);
            (function next() { var go = tries.shift(); if (!go) { if (!old || Date.now() - old.at > 3 * 3600000) change({ kind: "petals", n: 1, wind: 0.2, clouds: 0, petals: true, words: "Blossom petals" }); return; }
                go().then(function (w) { try { localStorage.setItem("bh_weather2", JSON.stringify({ at: Date.now(), w: w })); } catch (e) {} change(w); }, next); })();
        }
        check(); setInterval(function () { if (!document.hidden) check(); }, CHECK_MINUTES * 60000);
        document.addEventListener("visibilitychange", function () { if (!document.hidden) check(); });
    }

    function soon() { setTimeout(start, 300); }   // after the page has finished loading, so the page stays fast
    if (document.readyState === "complete") soon(); else addEventListener("load", soon);
})();
