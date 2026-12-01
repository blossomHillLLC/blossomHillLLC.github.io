/* Blossom Hill Helper (added Dec 2026)
   A small chat helper in the bottom-right corner of every page.
   - Points visitors to the right page (tours, pricing, availability, services, gallery and more).
   - Asks the tour, message and referral questions one at a time, then sends the answers
     through the SAME Formspree forms the website already uses (same inbox, same field names).
   To change the phone number or form addresses, edit the settings right below. */
(function () {
    "use strict";
    if (window.__bhHelper) return; window.__bhHelper = true;

    var PHONE = "763-285-9666", TEL = "tel:+17632859666";
    var CONTACT_FORM = "https://formspree.io/f/mannblne";   // same as the Contact page form
    var REFERRAL_FORM = "https://formspree.io/f/mannblne";  // same as the Referrals page form
    var LOGO = "/img/BlossomHill/Top3-260.webp";

    function track(n) { try { if (window.bhTrack) window.bhTrack(n, { page: location.pathname }); } catch (e) {} }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function phoneOk(v) { var d = v.replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1); return /^[0-9\s().+\-]+$/.test(v) && d.length === 10 && /^[2-9]\d{2}[2-9]/.test(d) && !/^(\d)\1{9}$/.test(d); }
    function emailOk(v) { return /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(v); }

    // ---------- look ----------
    var css = "" +
    ".bhh-launch{position:fixed;right:22px;bottom:22px;z-index:1050;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;background:#9529D1;color:#fff;font:600 16px 'Open Sans',sans-serif;padding:8px 20px 8px 8px;box-shadow:0 8px 24px rgba(80,20,120,.35);cursor:pointer}" +
    ".bhh-launch img{width:44px;height:44px;border-radius:50%;background:#fff;padding:3px;object-fit:contain}" +
    ".bhh-launch:hover{background:#7d1fb3}.bhh-launch:focus-visible,.bhh-panel button:focus-visible,.bhh-panel a:focus-visible,.bhh-panel input:focus-visible{outline:3px solid #f5a623;outline-offset:2px}" +
    ".bhh-tease{position:fixed;right:22px;bottom:88px;z-index:1050;background:#fff;color:#3A0017;border-radius:16px 16px 4px 16px;padding:12px 38px 12px 16px;box-shadow:0 6px 20px rgba(0,0,0,.15);font:15px/1.4 'Open Sans',sans-serif;max-width:250px;cursor:pointer}" +
    ".bhh-tease button{position:absolute;right:6px;top:6px;border:0;background:none;font-size:18px;line-height:1;color:#777;width:28px;height:28px;cursor:pointer}" +
    ".bhh-panel{position:fixed;right:22px;bottom:22px;z-index:1060;width:min(400px,calc(100vw - 24px));height:min(640px,calc(100vh - 44px));display:flex;flex-direction:column;background:#fff9fb;border-radius:22px;box-shadow:0 14px 44px rgba(50,10,80,.3);font:16px/1.45 'Open Sans',sans-serif;color:#2b1a33;overflow:hidden}" +
    ".bhh-panel[hidden],.bhh-launch[hidden],.bhh-tease[hidden]{display:none}" +
    ".bhh-head{display:flex;align-items:center;gap:12px;padding:16px 16px 14px;background:#fff;border-bottom:1px solid #f0e2f7}" +
    ".bhh-head img{width:50px;height:50px;border-radius:50%;box-shadow:0 0 0 1px #eee;padding:4px;object-fit:contain;background:#fff}" +
    ".bhh-head b{display:block;font-size:17px}.bhh-head span{font-size:13px;color:#6c5f73}" +
    ".bhh-x{margin-left:auto;border:0;background:none;font-size:30px;line-height:1;color:#6c5f73;width:44px;height:44px;cursor:pointer}" +
    ".bhh-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}" +
    ".bhh-bot,.bhh-me{max-width:86%;padding:11px 15px;border-radius:18px;white-space:pre-line}" +
    ".bhh-bot{align-self:flex-start;background:#f6e6f8;border-bottom-left-radius:6px}" +
    ".bhh-me{align-self:flex-end;background:#9529D1;color:#fff;border-bottom-right-radius:6px}" +
    ".bhh-bot a{color:#7d1fb3;font-weight:600}" +
    ".bhh-opts{display:flex;flex-direction:column;gap:8px;margin-top:2px}" +
    ".bhh-opt{border:0;border-radius:12px;background:#9529D1;color:#fff;font:600 16px 'Open Sans',sans-serif;padding:13px 14px;min-height:48px;cursor:pointer;text-align:center;text-decoration:none;display:block}" +
    ".bhh-opt:hover{background:#7d1fb3;color:#fff}.bhh-opt.alt{background:#fff;color:#7d1fb3;border:2px solid #e3c6f2}.bhh-opt.alt:hover{background:#f6e6f8}" +
    ".bhh-foot{display:flex;gap:8px;align-items:center;padding:10px 12px;border-top:1px solid #f0e2f7;background:#fff}" +
    ".bhh-foot input{flex:1;min-width:0;border:2px solid #ead2fb;border-radius:999px;padding:10px 16px;font:16px 'Open Sans',sans-serif;background:#fff}" +
    ".bhh-send{border:0;border-radius:50%;width:46px;height:46px;background:#9529D1;color:#fff;font-size:20px;cursor:pointer;flex:none}" +
    ".bhh-note{font-size:12px;color:#7a6c80;text-align:center;padding:0 12px 8px;background:#fff}" +
    ".back-to-top{bottom:96px!important}" +
    "@keyframes bhhIn{0%{transform:translateX(140%);opacity:0}70%{transform:translateX(-8px);opacity:1}100%{transform:none;opacity:1}}" +
    "@keyframes bhhUp{from{transform:translateY(24px) scale(.96);opacity:0}to{transform:none;opacity:1}}" +
    ".bhh-launch{animation:bhhIn .7s ease-out both}.bhh-tease:not([hidden]){animation:bhhIn .7s ease-out both}.bhh-panel:not([hidden]){animation:bhhUp .35s ease-out both;transform-origin:bottom right}" +
    "@media(prefers-reduced-motion:reduce){.bhh-launch,.bhh-tease:not([hidden]),.bhh-panel:not([hidden]){animation:none}}" +
    "@media(max-width:767.98px){.bhh-launch{bottom:86px;right:14px;padding:6px}.bhh-launch span{display:none}.bhh-launch img{width:46px;height:46px}.bhh-tease{right:14px;bottom:150px}.back-to-top{bottom:150px!important}.bhh-panel{right:6px;left:6px;bottom:6px;width:auto;height:calc(100% - 12px);border-radius:18px}}" +
    "@media print{.bhh-launch,.bhh-panel,.bhh-tease{display:none!important}}";
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

    var launch = document.createElement("button");
    launch.type = "button"; launch.className = "bhh-launch"; launch.setAttribute("aria-label", "Open the Blossom Hill helper");
    launch.innerHTML = '<img src="' + LOGO + '" alt=""><span>Questions? Ask us</span>';
    var tease = document.createElement("div"); tease.className = "bhh-tease"; tease.hidden = true;
    tease.innerHTML = 'Hi! Looking for a home for a loved one? I can help you book a tour. <button type="button" aria-label="Close">&times;</button>';
    var panel = document.createElement("div");
    panel.className = "bhh-panel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Blossom Hill helper");
    panel.innerHTML = '<div class="bhh-head"><img src="' + LOGO + '" alt=""><div><b>Community Helper</b><span>Blossom Hill Assisted Living</span></div><button type="button" class="bhh-x" aria-label="Close">&times;</button></div>' +
        '<div class="bhh-log" aria-live="polite"></div>' +
        '<form class="bhh-foot"><input type="text" placeholder="Ask us something" aria-label="Type your answer or question" autocomplete="off"><button type="submit" class="bhh-send" aria-label="Send">&#10148;</button></form>' +
        '<div class="bhh-note">Or call us anytime: <a href="' + TEL + '">' + PHONE + '</a></div>';
    document.body.appendChild(tease); document.body.appendChild(launch); document.body.appendChild(panel);

    var log = panel.querySelector(".bhh-log"), input = panel.querySelector("input"), started = false, waiting = null;

    function scroll() { log.scrollTop = log.scrollHeight; }
    function bot(html) { var d = document.createElement("div"); d.className = "bhh-bot"; d.innerHTML = html; log.appendChild(d); scroll(); }
    function me(text) { var d = document.createElement("div"); d.className = "bhh-me"; d.textContent = text; log.appendChild(d); scroll(); }
    function clearOpts() { log.querySelectorAll(".bhh-opts").forEach(function (o) { o.remove(); }); }
    // options: [label, function or href, alt-style]
    function opts(list) {
        clearOpts();
        var box = document.createElement("div"); box.className = "bhh-opts";
        list.forEach(function (o) {
            var el;
            if (typeof o[1] === "string") { el = document.createElement("a"); el.href = o[1]; if (/^https?:/.test(o[1])) { el.target = "_blank"; el.rel = "noopener"; } }
            else { el = document.createElement("button"); el.type = "button"; el.onclick = function () { me(o[0]); clearOpts(); o[1](); }; }
            el.className = "bhh-opt" + (o[2] ? " alt" : ""); el.textContent = o[0]; box.appendChild(el);
        });
        log.appendChild(box); scroll();
    }

    function open(auto) {
        panel.hidden = false; launch.hidden = true; tease.hidden = true; try { sessionStorage.setItem("bhhSeen", "1"); } catch (e) {}
        if (!started) { started = true; home(true); track("chat_opened"); }
        if (auto !== true) setTimeout(function () { input.focus(); }, 50);
    }
    function close() { panel.hidden = true; launch.hidden = false; launch.focus(); }
    launch.onclick = function () { open(); }; panel.querySelector(".bhh-x").onclick = close;
    var dismissed = false;
    tease.onclick = function (e) { if (e.target.tagName === "BUTTON") { tease.hidden = true; dismissed = true; try { sessionStorage.setItem("bhhSeen", "1"); } catch (x) {} return; } open(); };
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    // When the page loads: the bubble slides in from the right, then 5 seconds later the chat opens by itself.
    // The chat opens by itself only once per visit (on computers and tablets), so it never keeps popping up on every page.
    var seen = false; try { seen = !!sessionStorage.getItem("bhhSeen"); } catch (e) {}
    setTimeout(function () { if (panel.hidden) tease.hidden = false; }, 500);
    if (!seen && !window.matchMedia("(max-width: 767.98px)").matches)
        setTimeout(function () { if (panel.hidden && !dismissed) open(true); }, 5500);

    // ---------- menus ----------
    function home(first) {
        waiting = null;
        bot(first ? "Hi there! 👋 How can I help you today?" : "Is there anything else I can help with?");
        opts([["Schedule a Tour", tour], ["Pricing & Payment", pricing], ["Check Open Rooms", availability], ["Show More", more, 1]]);
    }
    function more() {
        bot("Here's more I can help with:");
        opts([["Our Care & Services", "/services.html"], ["Life at Blossom Hill", "/life.html"], ["Photos & Video Tour", "/gallery.html"],
              ["Steps to Move In", "/moving-in.html"], ["Location & Nearby", "/location.html"], ["I'm a Case Manager", referral],
              ["Leave a Message", message], ["Jobs at Blossom Hill", "/careers.html"], ["Back to Start", function () { home(); }, 1]]);
    }
    function pricing() {
        bot("We accept the CADI and Brain Injury (BI) waivers, and private pay. Because every resident's care is different, we share private-pay rates by phone.\n\nWould you like us to call you, or would you rather call us now?");
        opts([["Please call me", callback], ["Call " + PHONE, TEL], ["How waivers work", "/guide-cadi-bi-waiver-washington-county.html", 1], ["Back to Start", function () { home(); }, 1]]);
    }
    function availability() {
        bot("Blossom Hill is a small home for up to 5 residents, so rooms open up from time to time. You can see what's open now, or we can save you a tour.");
        opts([["See Open Rooms", "/availability.html"], ["Schedule a Tour", tour], ["Back to Start", function () { home(); }, 1]]);
    }

    // ---------- question-by-question forms ----------
    // each step: { key, q, type: text|phone|email|choice|optional, choices }
    function ask(steps, done) {
        var ans = {}, i = 0;
        function next() {
            if (i >= steps.length) { done(ans); return; }
            var s = steps[i];
            bot(s.q);
            if (s.type === "choice") {
                opts(s.choices.map(function (c) { return [c, function () { ans[s.key] = c; i++; next(); }]; }));
                waiting = null;
            } else {
                if (s.type === "optional") opts([["Skip", function () { ans[s.key] = ""; i++; next(); }, 1]]);
                waiting = function (v) {
                    if (s.type === "phone" && !phoneOk(v)) { bot("Hmm, that doesn't look like a phone number. Please type a 10-digit number, like " + PHONE + "."); return; }
                    if (s.type === "email" && !emailOk(v)) { bot("Please type an email address, like name@example.com."); return; }
                    clearOpts(); ans[s.key] = v; i++; next();
                };
                input.focus();
            }
        }
        next();
    }
    function review(lines, sendFn, restart) {
        waiting = null;
        bot("Here's what I have:\n\n" + lines.map(function (l) { return "• " + esc(l[0]) + ": " + esc(l[1] || "—"); }).join("\n") + "\n\nShall I send this to our team?");
        opts([["Yes, send it", sendFn], ["Start over", restart, 1]]);
    }
    function post(url, fields, eventName) {
        bot("Sending…");
        var fd = new FormData(); Object.keys(fields).forEach(function (k) { fd.append(k, fields[k]); });
        fetch(url, { method: "POST", body: fd, headers: { Accept: "application/json" } })
            .then(function (r) { if (!r.ok) throw 0; track(eventName);
                bot("✅ Sent! Thank you. Our team will reach out soon. Please keep an eye on your phone and email (and your spam folder, just in case).");
                opts([["Back to Start", function () { home(); }, 1]]); })
            .catch(function () { bot("Sorry, that didn't go through. Please try again, or call us at <a href=\"" + TEL + "\">" + PHONE + "</a>.");
                opts([["Try again", function () { post(url, fields, eventName); }], ["Back to Start", function () { home(); }, 1]]); });
    }

    function tour() {
        ask([
            { key: "who", q: "Wonderful! Who is the tour for?", type: "choice", choices: ["Myself", "A family member", "A client (I'm a case manager)", "A friend"] },
            { key: "name", q: "What is your name?", type: "text" },
            { key: "phone", q: "What's the best phone number to reach you?", type: "phone" },
            { key: "email", q: "And your email address?", type: "email" },
            { key: "when", q: "When would you like to visit?", type: "choice", choices: ["Weekday morning", "Weekday afternoon", "Weekday evening", "Weekend", "As soon as possible"] },
            { key: "pay", q: "How do you expect to pay for care?", type: "choice", choices: ["CADI waiver", "Brain Injury (BI) waiver", "Private pay", "Not sure yet"] },
            { key: "notes", q: "Anything else we should know? (Optional, please no private health details.)", type: "optional" }
        ], function (a) {
            var lines = [["Tour for", a.who], ["Name", a.name], ["Phone", a.phone], ["Email", a.email], ["Best time", a.when], ["Paying with", a.pay], ["Notes", a.notes]];
            review(lines, function () {
                post(CONTACT_FORM, { _subject: "Website: TOUR REQUEST (chat helper)", name: a.name, phone: a.phone, email: a.email, subject: "Tour request",
                    message: lines.map(function (l) { return l[0] + ": " + (l[1] || "-"); }).join("\n") + "\n\n(Sent from the website chat helper)" }, "chat_tour_request");
            }, tour);
        });
    }
    function callback() {
        ask([
            { key: "name", q: "Happy to call you! What is your name?", type: "text" },
            { key: "phone", q: "What number should we call?", type: "phone" },
            { key: "email", q: "And your email address? (So we can follow up in writing too.)", type: "email" },
            { key: "when", q: "When is a good time to call?", type: "choice", choices: ["Morning", "Afternoon", "Evening", "Anytime"] }
        ], function (a) {
            var lines = [["Name", a.name], ["Phone", a.phone], ["Email", a.email], ["Best time to call", a.when]];
            review(lines, function () {
                post(CONTACT_FORM, { _subject: "Website: CALL BACK about pricing (chat helper)", name: a.name, phone: a.phone, email: a.email, subject: "Please call me about pricing",
                    message: lines.map(function (l) { return l[0] + ": " + l[1]; }).join("\n") + "\n\n(Sent from the website chat helper)" }, "chat_callback_request");
            }, callback);
        });
    }
    function message() {
        ask([
            { key: "name", q: "Sure! What is your name?", type: "text" },
            { key: "phone", q: "Your phone number?", type: "phone" },
            { key: "email", q: "Your email address?", type: "email" },
            { key: "subject", q: "What is it about?", type: "choice", choices: ["Tours & move-in", "Pricing & waivers", "Visiting a resident", "Jobs", "Something else"] },
            { key: "msg", q: "Please type your message.", type: "text" }
        ], function (a) {
            review([["Name", a.name], ["Phone", a.phone], ["Email", a.email], ["About", a.subject], ["Message", a.msg]], function () {
                post(CONTACT_FORM, { _subject: "New Message (chat helper)", name: a.name, phone: a.phone, email: a.email, subject: a.subject, message: a.msg + "\n\n(Sent from the website chat helper)" }, "chat_message_sent");
            }, message);
        });
    }
    function referral() {
        bot("Thank you for thinking of Blossom Hill! I'll ask the same questions as our referral form. Please don't include the person's name or private health details.");
        ask([
            { key: "referrer_name", q: "What is your name?", type: "text" },
            { key: "organization", q: "What organization are you with?", type: "text" },
            { key: "role", q: "What is your role?", type: "choice", choices: ["County case manager", "Hospital social worker or discharge planner", "Assisted living locator", "Family member or guardian", "Other"] },
            { key: "phone", q: "Your phone number?", type: "phone" },
            { key: "email", q: "Your email address?", type: "email" },
            { key: "funding", q: "How will care be funded?", type: "choice", choices: ["CADI waiver", "Brain Injury (BI) waiver", "Private pay", "Other or not sure yet"] },
            { key: "timing", q: "When is the move-in needed?", type: "choice", choices: ["As soon as possible", "Within 2 weeks", "Within a month", "Planning ahead"] },
            { key: "needs", q: "Briefly describe the general care needs (for example: woman in her 60s, uses a wheelchair, needs help with bathing).", type: "text" }
        ], function (a) {
            review([["Your name", a.referrer_name], ["Organization", a.organization], ["Role", a.role], ["Phone", a.phone], ["Email", a.email], ["Funding", a.funding], ["Move-in timing", a.timing], ["General needs", a.needs]], function () {
                var f = { _subject: "Website: NEW REFERRAL", form_name: "Case manager referral (chat helper)" };
                ["referrer_name", "organization", "role", "phone", "email", "funding", "timing", "needs"].forEach(function (k) { f[k] = a[k]; });
                post(REFERRAL_FORM, f, "referral_form_sent");
            }, referral);
        });
    }

    // ---------- typed questions ----------
    var TOPICS = [
        [/tour|visit (the|your)|see the (home|house)|come (by|see)|schedule/i, tour],
        [/price|pricing|cost|rate|afford|pay|money|insurance|medicaid|waiver|cadi|\bbi\b|elderly waiver/i, pricing],
        [/open|availab|vacan|bed|room/i, availability],
        [/refer|case manager|social worker|discharge|placement/i, referral],
        [/job|career|hiring|work (for|at)|employ|apply/i, function () { bot("We'd love to hear from you! You can see open jobs and apply online."); opts([["See Jobs", "/careers.html"], ["Back to Start", function () { home(); }, 1]]); }],
        [/menu|food|meal|eat|breakfast|lunch|dinner|supper|cook/i, function () { bot("Meals are home-cooked in our kitchen. Breakfast, lunch at noon and supper at 5 PM. You can see this week's menu on our Life page."); opts([["See This Week's Menu", "/life.html"], ["Back to Start", function () { home(); }, 1]]); }],
        [/visiting|visitor|family visit|hours/i, function () { bot("Families and friends are welcome to visit anytime. Late at night, we just ask everyone to help keep the house quiet so residents can rest."); opts([["Schedule a Tour", tour], ["Back to Start", function () { home(); }, 1]]); }],
        [/pet|dog|cat/i, function () { bot("Pets are considered case by case. Ask us about your loved one's pet before move-in."); opts([["Leave a Message", message], ["Back to Start", function () { home(); }, 1]]); }],
        [/where|address|location|direction|near|park|hospital/i, function () { bot("We're at 6765 Buckingham Road in Woodbury, MN, about a 5-minute drive from Woodwinds Hospital and a short walk from Carver Lake Park."); opts([["Location & Map", "/location.html"], ["Get Directions", "https://www.google.com/maps/dir/?api=1&destination=6765+Buckingham+Road,+Woodbury,+MN+55125"], ["Back to Start", function () { home(); }, 1]]); }],
        [/photo|picture|gallery|video|look like/i, function () { bot("Take a look around!"); opts([["Photos & Video Tour", "/gallery.html"], ["Back to Start", function () { home(); }, 1]]); }],
        [/wheelchair|accessib|ramp|ada|walker|transfer/i, function () { bot("Our home is wheelchair accessible, with a ramp, roll-in shower, wide doorways and grab bars. We can also help residents who need two-person transfers."); opts([["Accessibility Details", "/accessibility.html"], ["Schedule a Tour", tour], ["Back to Start", function () { home(); }, 1]]); }],
        [/brain|injury|tbi|stroke/i, function () { bot("We are a Brain Injury (BI) waiver provider. Our family guide explains what to look for in assisted living after a brain injury."); opts([["Read the Guide", "/guide-assisted-living-after-brain-injury.html"], ["Schedule a Tour", tour], ["Back to Start", function () { home(); }, 1]]); }],
        [/nurse|medic|care|service|help with|bath|dress|24/i, function () { bot("We provide 24-hour care: help with bathing, dressing and daily living, medication administration, meals, housekeeping and laundry. A registered nurse oversees each care plan."); opts([["Our Care & Services", "/services.html"], ["Schedule a Tour", tour], ["Back to Start", function () { home(); }, 1]]); }],
        [/move|moving|admission|paperwork|start/i, function () { bot("Here's how moving in works, step by step."); opts([["Steps to Move In", "/moving-in.html"], ["Schedule a Tour", tour], ["Back to Start", function () { home(); }, 1]]); }],
        [/call|phone|talk|speak|contact|human|person/i, function () { bot("You can call us anytime at <a href=\"" + TEL + "\">" + PHONE + "</a>, or leave a message and we'll reach out."); opts([["Call " + PHONE, TEL], ["Leave a Message", message], ["Back to Start", function () { home(); }, 1]]); }],
        [/^(hi|hello|hey|salam|assalam)/i, function () { home(true); }]
    ];
    panel.querySelector("form").addEventListener("submit", function (e) {
        e.preventDefault();
        var v = input.value.trim(); if (!v) return; input.value = "";
        me(v);
        if (waiting) { waiting(v); return; }
        clearOpts();
        for (var k = 0; k < TOPICS.length; k++) if (TOPICS[k][0].test(v)) { TOPICS[k][1](); return; }
        bot("Good question! I'm not sure about that one, but our team can answer it.");
        opts([["Leave a Message", message], ["Call " + PHONE, TEL], ["Back to Start", function () { home(); }, 1]]);
    });
})();
