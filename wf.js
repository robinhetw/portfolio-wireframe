/* Wireframe: mobile menu toggle */
(function () {
  var header = document.querySelector("header");
  var btn = header && header.querySelector(".menu-btn");
  if (!btn) return;
  var openLabel = btn.getAttribute("aria-label");
  var closeLabel = btn.getAttribute("data-close-label") || openLabel;
  function setOpen(open) {
    header.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? closeLabel : openLabel);
    btn.textContent = open ? "✕" : "☰";
  }
  btn.addEventListener("click", function () {
    setOpen(!header.classList.contains("open"));
  });
  header.querySelectorAll("nav a").forEach(function (a) {
    a.addEventListener("click", function () { setOpen(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("open")) {
      setOpen(false);
      btn.focus();
    }
  });
})();

/* Wireframe: bot demos (sample data). Without JS the static transcripts stay. */
function chatDemo(root) {
  var chat = root.querySelector(".chat");
  var replayBtn = root.querySelector('[data-act="replay"]');
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timers = [];
  var d = {
    root: root,
    replayBtn: replayBtn,
    later: function (ms, fn) { timers.push(setTimeout(fn, reduce ? 0 : ms)); },
    node: function (tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    },
    scroll: function () { chat.scrollTop = chat.scrollHeight; },
    msg: function (who, content) {
      var m = d.node("div", "msg " + who);
      if (typeof content === "string") m.textContent = content; else m.appendChild(content);
      chat.appendChild(m);
      d.scroll();
      return m;
    },
    frag: function () {
      var f = document.createDocumentFragment();
      for (var i = 0; i < arguments.length; i++) f.appendChild(arguments[i]);
      return f;
    },
    boldLine: function (before, bold, after) {
      var p = d.node("p", "", before);
      p.appendChild(d.node("b", "", bold));
      if (after) p.appendChild(document.createTextNode(after));
      return p;
    },
    choices: function (list, extra) { // [label, primary, handler]
      var box = d.node("div", "choices" + (extra ? " " + extra : ""));
      list.forEach(function (c) {
        var b = d.node("button", "btn" + (c[1] ? " primary" : ""), c[0]);
        b.type = "button";
        b.addEventListener("click", function () {
          box.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
          c[2]();
        });
        box.appendChild(b);
      });
      return box;
    },
    focusChoice: function () {
      var bs = chat.querySelectorAll(".choices button:not(:disabled)");
      if (bs.length) bs[0].focus();
    },
    typing: function (text, ms, then) {
      var t = d.msg("bot typing", text);
      var dots = d.node("span", "dots", "…");
      dots.setAttribute("aria-hidden", "true");
      t.appendChild(dots);
      d.later(ms, function () { t.remove(); then(); });
    },
    checks: function (steps, then) {
      var ul = d.node("ul", "checks");
      d.msg("bot", ul);
      steps.forEach(function (s, i) {
        d.later(i * 700, function () { ul.appendChild(d.node("li", "", "✓ " + s)); d.scroll(); });
      });
      d.later(steps.length * 700, then);
    },
    finish: function () { replayBtn.hidden = false; replayBtn.focus(); },
    clear: function () {
      timers.forEach(clearTimeout); timers = [];
      chat.textContent = "";
      replayBtn.hidden = true;
    }
  };
  root.classList.add("on");
  return d;
}

/* 1. Form filing bot: upload -> read company -> (unreadable: stop and ask)
   -> confirmation table -> confirm or edit (back to table) -> rename, save, log */
(function () {
  var root = document.getElementById("filing-demo");
  if (!root) return;
  var d = chatDemo(root);
  var COMPANIES = ["Acme Trading", "Acme Logistics", "Acme Holdings"];
  var company;

  function card(intro) {
    var dl = d.node("dl", "confirm");
    [["Company", company], ["They want to", "Change their contact email"],
     ["File name", "20261214_" + company.replace(/\s+/g, "") + "_EmailChange.pdf"],
     ["Folder", "Clients / " + company]].forEach(function (r) {
      dl.appendChild(d.node("dt", "", r[0])); dl.appendChild(d.node("dd", "", r[1]));
    });
    d.msg("bot", d.frag(intro, dl, d.choices([["Yes, file it", true, confirm], ["No, change company", false, edit]])));
    d.focusChoice();
  }
  function askCompany(text, list) {
    var opts = list.map(function (c) { return [c, false, function () { pick(c); }]; });
    d.msg("bot", d.frag(d.node("p", "", text), d.choices(opts)));
    d.focusChoice();
  }
  function edit() {
    d.msg("me", "No, change company");
    d.later(500, function () {
      askCompany("Which company is it?", COMPANIES.filter(function (c) { return c !== company; }));
    });
  }
  function pick(c) {
    d.msg("me", c);
    company = c;
    d.typing("Updating", 700, function () {
      card(d.boldLine("Changed to ", c, ". Is this right now?"));
    });
  }
  function confirm() {
    d.msg("me", "Yes, file it");
    d.later(600, function () {
      d.checks(["File renamed", "Saved in the company\u2019s folder", "Added to the support records"], function () {
        var p = d.node("span", "", "Done. Saved in ");
        p.appendChild(d.node("b", "", "Clients / " + company));
        p.appendChild(document.createTextNode(" and added to the support records."));
        d.msg("bot", p);
        d.finish();
      });
    });
  }
  function send(name, blurry) {
    d.msg("me", d.node("span", "file", "▤ " + name));
    d.typing("Reading the form", 1400, function () {
      if (blurry) askCompany("The stamp is too blurry to read, so I stopped. Which company is it?", COMPANIES);
      else card(d.boldLine("The stamp says ", company, ". Is this right?"));
    });
  }
  function start() {
    d.clear();
    company = COMPANIES[0];
    d.msg("bot", d.frag(d.node("p", "", "Send me a customer form:"), d.choices([
      ["▤ change-request_Acme.pdf", false, function () { send("change-request_Acme.pdf", false); }],
      ["▤ scan_blurry-stamp.jpg", false, function () { send("scan_blurry-stamp.jpg", true); }]
    ], "files")));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 2. Daily report bot: daily schedule -> read 4 LINE OA chats
   -> sum up each conversation -> confirm -> log entries -> email report */
(function () {
  var root = document.getElementById("report-demo");
  if (!root) return;
  var d = chatDemo(root);
  var CONVOS = [
    ["Sunrise Apartments", "Tenant cannot log in to pay rent.", "Sent steps to reset the password. Solved."],
    ["Maple Residences", "Can the payment date move from the 5th to the 10th?", "The manager can change it in the contract. Sent the how-to article. Solved."],
    ["Harbor Lofts", "Bill shows last month\u2019s water fee twice.", "Asked the manager to fix the bill. Needs follow-up."],
    ["Oak Street Rentals", "How do I add a second tenant to a unit?", "Sent the how-to video. Solved."],
    ["Lakeside Suites", "Payment reminder did not arrive.", "Asked which app version they use. Waiting for them to answer."]
  ];

  function list() {
    var ol = d.node("ol", "convos");
    CONVOS.forEach(function (c) {
      var li = d.node("li");
      li.appendChild(d.node("b", "", c[0]));
      li.appendChild(d.node("span", "", "Asked: " + c[1]));
      li.appendChild(d.node("span", "", "We replied: " + c[2]));
      ol.appendChild(li);
    });
    return ol;
  }
  function draft() {
    var dl = d.node("dl", "confirm");
    [["To", "Support team"], ["Subject", "Daily support report"]].forEach(function (r) {
      dl.appendChild(d.node("dt", "", r[0])); dl.appendChild(d.node("dd", "", r[1]));
    });
    var m = d.msg("bot draft", d.frag(
      d.node("p", "draft-tag", "Draft, not sent yet"),
      dl,
      d.node("p", "", CONVOS.length + " chats: 3 solved, 1 needs follow-up, 1 waiting for the customer."),
      d.node("p", "draft-note", "I don\u2019t send emails. Please read it and send it yourself."),
      d.choices([["Read and send", true, function () {
        d.msg("me", "Read and send");
        m.querySelector(".draft-tag").textContent = "Sent by you";
        d.later(500, function () {
          d.msg("bot", "Sent. You checked it first.");
          d.finish();
        });
      }]])
    ));
    d.focusChoice();
  }
  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", "It\u2019s 5 pm. Ready for today\u2019s report?"),
      d.choices([["Make today\u2019s report", true, make]])));
  }
  function make() {
    d.msg("me", "Make today\u2019s report");
    d.typing("Reading today\u2019s chats from 4 LINE accounts", 1600, function () {
      d.msg("bot", d.frag(
        d.node("p", "", "Today there were " + CONVOS.length + " chats. Does this look right?"),
        list(),
        d.choices([["Looks right", true, function () {
          d.msg("me", "Looks right");
          d.later(600, function () {
            d.checks(["Saved " + CONVOS.length + " chats to our records", "Report written as an email draft"], draft);
          });
        }]])
      ));
      d.focusChoice();
    });
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 3. Reply helper bot: colleague pastes question -> search knowledge base
   -> up to 3 suggestions with sources -> colleague adopts (and sends) or stops */
(function () {
  var root = document.getElementById("reply-demo");
  if (!root) return;
  var d = chatDemo(root);
  var Q_FOUND = "Can I change the payment date after signing?";
  var Q_NONE = "Can I pay rent with crypto?";
  var SUGGESTIONS = [
    ["The manager changes the payment date in the contract. New bills use the new date.",
     "help sheet A, row 12",
     "Hi! The manager can change the payment date in your contract, and new bills will use the new date."],
    ["Bills already issued keep the old date.",
     "help sheet B, row 48",
     "Hi! Bills that were already issued keep the old date. Only new bills use the new payment date."]
  ];
  var ARTICLE = "How to change the payment date";

  function srcLine(text) { return d.node("span", "src", text); }

  function suggest() {
    var ol = d.node("ol", "convos");
    SUGGESTIONS.forEach(function (s) {
      var li = d.node("li");
      li.appendChild(d.node("b", "", s[0]));
      li.appendChild(srcLine("From: " + s[1]));
      ol.appendChild(li);
    });
    d.msg("bot", d.frag(
      d.node("p", "", "I found " + SUGGESTIONS.length + " answers:"),
      ol,
      d.node("p", "src", "Related article: \u201c" + ARTICLE + "\u201d"),
      d.choices(SUGGESTIONS.map(function (s, i) {
        return ["Use answer " + (i + 1), i === 0, function () { use(i); }];
      }).concat([["Use none", false, function () {
        d.msg("me", "Use none");
        d.later(500, function () { d.msg("bot", "OK. Nothing is sent to the customer."); d.finish(); });
      }]]))
    ));
    d.focusChoice();
  }

  function use(i) {
    d.msg("me", "Use answer " + (i + 1));
    d.later(600, function () {
      var reply = SUGGESTIONS[i][2] + " For step-by-step help, see: " + ARTICLE + ".";
      var m = d.msg("bot draft", d.frag(
        d.node("p", "draft-tag", "Reply, not sent yet"),
        d.node("p", "", reply),
        d.node("p", "draft-note", "I don\u2019t reply to customers. You send it."),
        d.choices([["Send to customer", true, function () {
          d.msg("me", "Send to customer");
          m.querySelector(".draft-tag").textContent = "Sent by you";
          d.later(500, function () { d.msg("bot", "Sent."); d.finish(); });
        }]])
      ));
      d.focusChoice();
    });
  }

  function ask(q, found) {
    d.msg("me", q);
    d.typing("Looking it up in our help documents", 1400, function () {
      if (found) { suggest(); return; }
      d.msg("bot", d.frag(
        d.node("p", "", "I couldn\u2019t find this in our documents, so I won\u2019t guess. Please ask a manager."),
        d.node("p", "src", "Topic to add to our documents: paying rent with crypto.")
      ));
      d.finish();
    });
  }

  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", "Paste a customer\u2019s question:"), d.choices([
      [Q_FOUND, false, function () { ask(Q_FOUND, true); }],
      [Q_NONE, false, function () { ask(Q_NONE, false); }]
    ], "files")));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 4. Review bot: start -> read bot logs -> find improvements -> suggest
   -> owner confirms (adopt / skip) -> test tickets, owner pastes the fix */
(function () {
  var root = document.getElementById("review-demo");
  if (!root) return;
  var d = chatDemo(root);
  var ITEMS = [
    ["Wasted work: the reminder bot",
     "Now: it runs every 30 minutes and writes 3 suggested replies for every reminder.",
     "Fix: run once an hour and just say how long the customer has waited."],
    ["Safety: messages from outside",
     "Now: no bot is told to ignore orders hidden in customer emails or messages.",
     "Fix: tell every bot that reads them to treat them as information, never as orders."]
  ];

  function report() {
    var ol = d.node("ol", "convos");
    ITEMS.forEach(function (it) {
      var li = d.node("li");
      li.appendChild(d.node("b", "", it[0]));
      li.appendChild(d.node("span", "", it[1]));
      li.appendChild(d.node("span", "", it[2]));
      ol.appendChild(li);
    });
    d.msg("bot", d.frag(
      d.node("p", "", ITEMS.length + " things to fix today:"),
      ol,
      d.node("p", "draft-note", "1 more can wait."),
      d.choices([["Fix both", true, adopt], ["Not now", false, function () {
        d.msg("me", "Not now");
        d.later(500, function () { d.msg("bot", "OK. Nothing changes. I\u2019ll list them again tomorrow."); d.finish(); });
      }]])
    ));
    d.focusChoice();
  }

  function adopt() {
    d.msg("me", "Fix both");
    d.later(600, function () {
      d.checks(["Tests set up for both fixes", "Fixes sent to the bots"], function () {
        var dl = d.node("dl", "confirm");
        [["Before", "The reminder bot used 13% of our weekly AI usage"],
         ["Runs", "About 95 \u2192 50 times a week (45 fewer)"],
         ["Safety tests", "Hid fake orders in test messages: 7 passed, 0 failed"],
         ["Real problems", "0 bots tricked by outside messages"]].forEach(function (r) {
          dl.appendChild(d.node("dt", "", r[0])); dl.appendChild(d.node("dd", "", r[1]));
        });
        d.msg("bot", d.frag(d.node("p", "", "Result:"), dl));
        d.finish();
      });
    });
  }

  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", "Ready to check how the other bots did?"),
      d.choices([["Check now", true, function () {
        d.msg("me", "Check now");
        d.typing("Reading what 13 bots did", 1600, report);
      }]])));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();
