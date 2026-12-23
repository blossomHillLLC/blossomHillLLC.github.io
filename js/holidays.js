/* Blossom Hill - holiday themes for the home page (added Dec 2026)
   Each holiday turns on and off by itself, every year, using Minnesota's date. It adds:
     - a greeting above "Welcome to Blossom Hill", ONLY on the holiday itself (Eid and Hanukkah: each day of the holiday)
     - decorations hanging under the menu bar (lights, flags or pictures) that stay on screen while scrolling
     - holiday items sitting on the letters of the headings, and sometimes a hat on the first letter
     - a few holiday pictures floating with the purple petals (they rest while it snows or rains)

   SEE ANY HOLIDAY by adding this to the address, for example:
     blossomhill.life/?holiday=christmas               (the day itself, with the greeting)
     blossomhill.life/?holiday=christmas&day=before    (the days around it: decorations, no greeting)
   Names: newyear, mlk, valentines, stpatrick, easter, eidfitr, mothersday, eidadha, memorial, juneteenth,
          fathersday, july4, laborday, halloween, veterans, thanksgiving, hanukkah, christmas, none

   TO CHANGE ONE: edit its line below. "greet" is the greeting, "pics" float by, "sit" are the items on the letters, "colors" are the decorations.
   "art:flag" is the drawn American flag. "fireworks" are the colors of soft fireworks inside the big photo (slow, never flashing).
   TO TURN ONE OFF: put its name in this list, for example  var OFF = ["laborday", "mlk"]; */
(function () {
    "use strict";
    var OFF = [];

    var XMAS = ["#e53935", "#2e9e5b", "#ffc93c", "#3f7fe0", "#a53fe0"], USA = ["#c62828", "#ffffff", "#24479c"];
    // when: [first day, last day] counted from the holiday itself, so [-3, 0] = three days before until the day itself
    var LIST = [
        { key: "newyear",      day: fixed(1, 1),    when: [-5, 1],  greet: "Happy New Year from Blossom Hill", icon: "\uD83C\uDF89", pics: ["\uD83C\uDF89", "\uD83C\uDF88", "\u2728"], look: "lights", colors: ["#ffd54a", "#ffffff", "#b45be0"], sit: ["\uD83C\uDF88", "\uD83C\uDF89", "\u2B50"], hat: "party" },
        { key: "mlk",          day: nth(1, 1, 3),   when: [0, 0],   greet: "Honoring Dr. Martin Luther King Jr.", icon: "\uD83D\uDC9C", pics: [], look: "", colors: [], sit: ["\uD83D\uDD4A\uFE0F"] },
        { key: "valentines",   day: fixed(2, 14),   when: [-4, 0],  greet: "Happy Valentine\u2019s Day from Blossom Hill", icon: "\u2764\uFE0F", pics: ["\u2764\uFE0F", "\uD83D\uDC9C", "\uD83D\uDC97"], look: "hang", hang: ["\u2764\uFE0F", "\uD83D\uDC97", "\uD83D\uDC9C"], colors: [], sit: ["\u2764\uFE0F", "\uD83C\uDF39", "\uD83D\uDC9C"] },
        { key: "stpatrick",    day: fixed(3, 17),   when: [-3, 0],  greet: "Happy St. Patrick\u2019s Day from Blossom Hill", icon: "\uD83C\uDF40", pics: ["\uD83C\uDF40", "\u2618\uFE0F"], look: "flags", colors: ["#2e9e5b", "#ffffff", "#f29a2e"], sit: ["\uD83C\uDF40", "\uD83C\uDF08"], hat: "green" },
        { key: "easter",       day: easter,         when: [-4, 0],  greet: "Happy Easter from Blossom Hill", icon: "\uD83D\uDC23", pics: ["\uD83D\uDC23", "\uD83C\uDF37", "\uD83D\uDC30"], look: "hang", hang: ["\uD83C\uDF37", "\uD83D\uDC23", "\uD83C\uDF3C"], colors: [], sit: ["\uD83D\uDC30", "\uD83D\uDC23", "\uD83C\uDF37"] },
        { key: "eidfitr",      other: ["islamic-umalqura", 10, 1, 3],  greet: "Eid Mubarak from Blossom Hill", icon: "\uD83C\uDF19", pics: ["\uD83C\uDF19", "\u2B50"], look: "hang", hang: ["\uD83C\uDF19", "\u2B50"], colors: [], sit: ["\uD83C\uDF19", "\u2B50", "\uD83D\uDD4C"] },
        { key: "eidadha",      other: ["islamic-umalqura", 12, 10, 4], greet: "Eid Mubarak from Blossom Hill", icon: "\uD83D\uDC11", pics: ["\uD83D\uDC11", "\uD83D\uDC11", "\uD83C\uDF19"], look: "hang", hang: ["\uD83D\uDC11", "\uD83C\uDF19", "\uD83D\uDC11", "\u2B50"], colors: [], sit: ["\uD83D\uDC11"] },
        { key: "mothersday",   day: nth(5, 0, 2),   when: [-3, 0],  greet: "Happy Mother\u2019s Day from Blossom Hill", icon: "\uD83D\uDC90", pics: ["\uD83D\uDC90", "\uD83C\uDF38", "\uD83D\uDC97"], look: "hang", hang: ["\uD83C\uDF38", "\uD83D\uDC97", "\uD83C\uDF37"], colors: [], sit: ["\uD83D\uDC90", "\uD83C\uDF38", "\uD83D\uDC97"] },
        { key: "memorial",     day: last(5, 1),     when: [-3, 0],  greet: "Memorial Day: remembering those who gave their lives in service", icon: "\uD83D\uDC9C", pics: [], look: "flags", colors: USA, sit: ["\uD83C\uDF39"] },
        { key: "juneteenth",   day: fixed(6, 19),   when: [-1, 0],  greet: "Happy Juneteenth from Blossom Hill", icon: "\u2B50", pics: ["\u2B50"], look: "flags", colors: ["#c62828", "#222222", "#2e7d32"], sit: ["\u2B50"] },
        { key: "fathersday",   day: nth(6, 0, 3),   when: [-3, 0],  greet: "Happy Father\u2019s Day from Blossom Hill", icon: "\uD83D\uDC99", pics: ["\uD83D\uDC99", "\u2B50"], look: "hang", hang: ["\uD83D\uDC99", "\u2B50"], colors: [], sit: ["\uD83D\uDC99", "\u2B50", "\uD83D\uDC54"] },
        { key: "july4",        day: fixed(7, 4),    when: [-3, 0],  greet: "Happy 4th of July from Blossom Hill", icon: "\uD83C\uDF86", pics: ["art:flag", "\uD83C\uDF2D", "\uD83C\uDF54", "art:burst", "\u2B50", "\uD83C\uDF3D"], look: "hang", hang: ["art:flag", "\uD83C\uDF2D", "\u2B50", "art:flag", "\uD83C\uDF54", "art:burst"], colors: [], sit: ["art:flag", "\uD83C\uDF2D", "art:burst", "\uD83C\uDF54", "art:flag", "\uD83C\uDF49"], fireworks: ["#e53935", "#ffffff", "#2f6fe0", "#ffc93c"] },
        { key: "laborday",     day: nth(9, 1, 1),   when: [-2, 0],  greet: "Happy Labor Day from Blossom Hill", icon: "\u2B50", pics: ["\u2B50"], look: "flags", colors: USA, sit: ["\u2B50"] },
        { key: "halloween",    day: fixed(10, 31),  when: [-7, 0],  greet: "Happy Halloween from Blossom Hill", icon: "\uD83C\uDF83", pics: ["\uD83C\uDF83", "\uD83C\uDF42", "\uD83C\uDF6C"], look: "hang", hang: ["\uD83C\uDF83", "\uD83C\uDF42", "\uD83C\uDF6C"], colors: [], sit: ["\uD83C\uDF83", "\uD83D\uDC7B", "\uD83C\uDF6C"], hat: "witch" },
        { key: "veterans",     day: fixed(11, 11),  when: [-1, 0],  greet: "Thank you, veterans, for your service", icon: "\u2B50", pics: [], look: "flags", colors: USA, sit: ["\u2B50"] },
        { key: "thanksgiving", day: nth(11, 4, 4),  when: [-7, 0],  greet: "Happy Thanksgiving from Blossom Hill", icon: "\uD83E\uDD83", pics: ["\uD83C\uDF41", "\uD83C\uDF42", "\uD83E\uDD83"], look: "hang", hang: ["\uD83C\uDF41", "\uD83C\uDF42", "\uD83C\uDF3D"], colors: [], sit: ["\uD83E\uDD83", "\uD83C\uDF41", "\uD83C\uDF3D", "\uD83E\uDD67"] },
        { key: "hanukkah",     other: ["hebrew", "Kislev", 25, 8],     greet: "Happy Hanukkah from Blossom Hill", icon: "\uD83D\uDD4E", pics: ["\u2728", "\uD83D\uDC99"], look: "lights", colors: ["#2f6fe0", "#ffffff", "#ffd54a"], sit: ["\uD83D\uDD4E", "\uD83D\uDC99", "\u2728"] },
        { key: "christmas",    day: fixed(12, 25),  when: [-24, 1], greet: "Merry Christmas from Blossom Hill", icon: "\uD83C\uDF84", pics: ["\uD83C\uDF84", "\uD83C\uDF81", "\u2B50"], look: "lights", colors: XMAS, sit: ["\uD83C\uDF81", "\uD83C\uDF84", "\u26C4"], hat: "santa" }
    ];

    // drawn pictures, used as "art:name" (Windows shows the flag emoji as the letters US, so the flag is drawn here)
    function flag() {
        function wave(x) { return -6 * Math.sin(x / 84 * Math.PI * 1.9); }
        function band(x0, x1, y0, y1, c) { var a = "", b = "", i, x; for (i = 0; i <= 14; i++) { x = x0 + (x1 - x0) * i / 14; a += (i ? "L" : "M") + x.toFixed(1) + " " + (y0 + wave(x + 42)).toFixed(1); } for (i = 14; i >= 0; i--) { x = x0 + (x1 - x0) * i / 14; b += "L" + x.toFixed(1) + " " + (y1 + wave(x + 42)).toFixed(1); } return '<path d="' + a + b + 'Z" fill="' + c + '"/>'; }
        var h = 52 / 13, o = "", i, j, x; for (i = 0; i < 13; i++) o += band(-42, 42, -92 + i * h, -92 + (i + 1) * h + 0.3, i % 2 ? "#ffffff" : "#c8202f");
        o += band(-42, -6, -92, -92 + 7 * h, "#24407f"); for (i = 0; i < 4; i++) for (j = 0; j < 5; j++) { x = -37 + j * 6.6 + (i % 2) * 2; o += '<circle cx="' + x.toFixed(1) + '" cy="' + (-88 + i * 6.7 + wave(x + 42)).toFixed(1) + '" r="1.7" fill="#fff"/>'; }
        return '<path d="M-44 -97V0" stroke="#b98a3a" stroke-width="5" stroke-linecap="round"/><circle cx="-44" cy="-99" r="4.5" fill="#ffc93c"/>' + o;
    }
    function burst() {   // a little firework
        var o = "", c = ["#e53935", "#2f6fe0", "#ffb81c"], i, t; for (i = 0; i < 18; i++) { t = i / 18 * 6.283; var a = i % 2 ? 17 : 14, b = i % 2 ? 44 : 31; o += '<path d="M' + (a * Math.cos(t)).toFixed(1) + " " + (a * Math.sin(t) - 46).toFixed(1) + "L" + (b * Math.cos(t)).toFixed(1) + " " + (b * Math.sin(t) - 46).toFixed(1) + '" stroke="' + c[i % 3] + '" stroke-width="5.5" stroke-linecap="round"/>'; }
        return o + '<circle cy="-46" r="6" fill="#ffb81c"/>';
    }
    window.bhArt = { flag: flag(), burst: burst() };

    /* ---------- working out the dates ---------- */
    var DAY = 86400000;
    function utc(y, m, d) { return Date.UTC(y, m - 1, d); }
    function fixed(m, d) { return function (y) { return utc(y, m, d); }; }
    function nth(m, wd, n) { return function (y) { var f = new Date(utc(y, m, 1)).getUTCDay(); return utc(y, m, 1 + (wd - f + 7) % 7 + (n - 1) * 7); }; }   // wd: 0 = Sunday
    function last(m, wd) { return function (y) { var e = new Date(Date.UTC(y, m, 0)); return e.getTime() - ((e.getUTCDay() - wd + 7) % 7) * DAY; }; }
    function easter(y) {
        var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
        return utc(y, Math.floor((h + l - 7 * m + 114) / 31), (h + l - 7 * m + 114) % 31 + 1);
    }
    function onOther(o, t) {   // holidays that follow the Islamic or Hebrew calendar, worked out by the browser
        try {
            var f = new Intl.DateTimeFormat("en-u-ca-" + o[0], { month: o[0] === "hebrew" ? "long" : "numeric", day: "numeric", timeZone: "UTC" });
            if (f.resolvedOptions().calendar.indexOf(o[0]) !== 0) return false;
            for (var i = 0; i < o[3]; i++) { var p = {}; f.formatToParts(new Date(t - i * DAY)).forEach(function (x) { p[x.type] = x.value; }); if (String(p.month) === String(o[1]) && +p.day === o[2]) return true; }
        } catch (e) {}
        return false;
    }
    function today() { var p = {}; new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; }); return utc(p.year, p.month, p.day); }
    function find(t) {   // the holiday for a day; when two overlap, the one happening that very day wins, then the nearest one coming up
        var y = new Date(t).getUTCFullYear(), best = null, score = 1e9;
        LIST.forEach(function (h) {
            if (OFF.indexOf(h.key) >= 0) return;
            if (h.other) { if (onOther(h.other, t) && score > 0.5) { best = h; score = 0.5; } return; }
            [y, y + 1].forEach(function (yr) {
                var d = Math.round((t - h.day(yr)) / DAY); if (d < h.when[0] || d > h.when[1]) return;
                var s = d === 0 || (h.key === "christmas" && d === -1) || (h.key === "newyear" && d === -1) ? 0 : d < 0 ? -d : d + 0.6; if (s < score) { best = h; score = s; }
            });
        });
        return best;
    }
    function isTheDay(h, t) { return !!h.other || h.day(new Date(t).getUTCFullYear()) === t; }   // the greeting shows only then
    window.bhHolidayOn = function (y, m, d) { var t = utc(y, m, d), h = find(t); return h && h.key + (isTheDay(h, t) ? " +greeting" : ""); };   // for checking dates

    var pick = (/[?&]holiday=(\w+)/.exec(location.search) || [])[1];
    var hol = pick ? LIST.filter(function (h) { return h.key === pick.toLowerCase(); })[0] : find(today());
    if (!hol) return;
    var sayIt = pick ? !/[?&]day=before\b/.test(location.search) : isTheDay(hol, today());
    window.bhHoliday = hol;   // js/snow.js reads this to float the holiday pictures with the petals

    /* ---------- decorations ---------- */
    var css = document.createElement("style");
    css.textContent =
        ".bh-greet{display:inline-block;background:rgba(255,255,255,.94);color:#5b1782;font-weight:700;font-size:1.15rem;line-height:1.35;border:2px solid #9529d1;border-radius:26px;padding:.4rem 1.2rem;margin:0 0 .9rem;text-shadow:none;box-shadow:0 3px 12px rgba(60,20,90,.18)}" +
        ".bh-string{position:fixed;left:0;top:0;width:100%;height:110px;overflow:visible;pointer-events:none;z-index:1019;filter:drop-shadow(0 1px 2px rgba(40,30,70,.25))}" +
        ".bh-string .bulb{animation:bh-glow 4.5s ease-in-out infinite}.bh-string .sway{transform-box:fill-box;transform-origin:50% 0;animation:bh-sway 5s ease-in-out infinite alternate}" +
        "@keyframes bh-glow{0%,100%{opacity:1}50%{opacity:.6}}@keyframes bh-sway{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}" +
        ".bh-still .bh-string *{animation-play-state:paused!important}" +
        "@media (max-width:767px){.bh-greet{font-size:1rem;padding:.35rem 1rem}}" +
        "@media (prefers-reduced-motion:reduce){.bh-string *{animation:none!important}}@media print{.bh-string{display:none}}";
    document.head.appendChild(css);

    function string(w) {   // one garland, hung in even swoops
        var small = w < 700, swoops = Math.max(3, Math.round(w / (small ? 125 : 190))), sw = w / swoops, sag = small ? 17 : 27, s = "", items = "", k = 0;
        function at(u) { return 4 + 4 * sag * u * (1 - u); }
        for (var i = 0; i < swoops; i++) {
            s += (i ? "" : "M0 4") + "Q" + ((i + 0.5) * sw).toFixed(1) + " " + (4 + sag * 2) + " " + ((i + 1) * sw).toFixed(1) + " 4";
            var n = hol.look === "hang" ? (small ? 2 : 3) : Math.round(sw / (hol.look === "flags" ? (small ? 24 : 32) : (small ? 22 : 30)));
            for (var j = 0; j < n; j++) {
                var u = (j + 0.5) / n, x = (i + u) * sw, y = at(u), c = hol.colors[k % (hol.colors.length || 1)], z = small ? 0.75 : 1;
                if (hol.look === "lights") items += '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + z + ')"><rect x="-3" y="-1" width="6" height="6" rx="1.5" fill="#3b4a3f"/><g class="bulb" style="animation-delay:-' + (k * 1.37 % 4.5).toFixed(2) + 's"><circle cy="13" r="15" fill="' + c + '" opacity=".28"/><path d="M0 4C6 6 7 12 5 17C3 22 1 24 0 25C-1 24 -3 22 -5 17C-7 12 -6 6 0 4Z" fill="' + c + '" stroke="rgba(60,60,80,.25)" stroke-width=".7"/><ellipse cx="-2" cy="11" rx="1.3" ry="3" fill="#fff" opacity=".75"/></g></g>';
                else if (hol.look === "flags") { var f = small ? 9 : 12; items += '<path d="M' + (x - f).toFixed(1) + " " + y.toFixed(1) + "L" + (x + f).toFixed(1) + " " + y.toFixed(1) + "L" + x.toFixed(1) + " " + (y + f * 2.2).toFixed(1) + 'Z" fill="' + c + '" stroke="rgba(40,40,70,.3)" stroke-width="1" stroke-linejoin="round"/>'; }
                else { var drop = 10 + (k % 3) * 9 * z; var it = hol.hang[k % hol.hang.length], art = /^art:/.test(it) && window.bhArt[it.slice(4)]; items += '<g class="sway" style="animation-delay:-' + (k * 1.1 % 5).toFixed(1) + 's"><path d="M' + x.toFixed(1) + " " + y.toFixed(1) + "v" + drop.toFixed(1) + '" stroke="rgba(90,60,120,.65)" stroke-width="1.2"/>' + (art ? '<g transform="translate(' + (x + 13 * z).toFixed(1) + " " + (y + drop + 33 * z).toFixed(1) + ") scale(" + (0.33 * z).toFixed(3) + ')">' + art + "</g>" : '<text x="' + x.toFixed(1) + '" y="' + (y + drop + 26 * z).toFixed(1) + '" font-size="' + (28 * z) + '" text-anchor="middle">' + it + "</text>") + "</g>"; }
                k++;
            }
        }
        return '<path d="' + s + '" fill="none" stroke="' + (hol.look === "lights" ? "#3b4a3f" : "rgba(90,60,120,.65)") + '" stroke-width="2"/>' + items;
    }
    // One garland under the menu bar. It stays on the screen while the page scrolls: it follows the bottom of
    // the menu bar, and rests at the very top of the screen whenever the menu bar has slid away.
    var strand = null, wide = 0, spot = null, until = 0, moving = false, bar = document.getElementById("navbar");
    function draw() { var w = document.documentElement.clientWidth; if (strand && w && Math.abs(w - wide) > 2) { wide = w; strand.innerHTML = string(w); } }
    function put() { var y = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0; if (y !== spot) { spot = y; strand.style.transform = "translateY(" + y.toFixed(1) + "px)"; until = performance.now() + 250; } }
    function glide() { put(); if (performance.now() < until) requestAnimationFrame(glide); else moving = false; }
    function follow() { until = performance.now() + 800; if (!moving) { moving = true; requestAnimationFrame(glide); } }   // keeps up while the menu bar slides in or out
    if (hol.look) {
        strand = document.createElementNS("http://www.w3.org/2000/svg", "svg"); strand.setAttribute("class", "bh-string"); strand.setAttribute("aria-hidden", "true");
        document.body.appendChild(strand); put();
        addEventListener("scroll", follow, { passive: true }); addEventListener("resize", function () { draw(); follow(); }); addEventListener("load", function () { draw(); follow(); });
        if (window.ResizeObserver && bar) new ResizeObserver(function () { draw(); follow(); }).observe(bar);
    }
    function greet(before) { if (!sayIt) return; var box = document.createElement("div"), p = document.createElement("p"); p.className = "bh-greet"; p.textContent = hol.icon + " " + hol.greet; box.appendChild(p); before.parentNode.insertBefore(box, before); }

    // the big photo on computers has several slides; phones have one photo
    document.querySelectorAll("#header-carousel .carousel-item").forEach(function (item) {
        var hello = item.querySelector(".carousel-caption p"); if (hello) greet(hello);
    });
    var pic = document.querySelector("picture > img[fetchpriority]"); if (pic) { var hello = pic.closest("div").querySelector("p"); if (hello) greet(hello); }
    draw();
})();
