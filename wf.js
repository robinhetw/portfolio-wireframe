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
  // A1: let keyboard users scroll the chat. A6: stay quiet until the visitor starts using this demo.
  chat.tabIndex = 0;
  chat.setAttribute("aria-live", "off");
  root.addEventListener("click", function () { chat.setAttribute("aria-live", "polite"); }, { once: true });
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
          // A2: keep focus inside the chat while the buttons are disabled. A3: mark the chosen one.
          chat.focus();
          b.classList.add("chosen");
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

/* Demo text: English or Chinese, from <html lang> */
var ZH = /^zh/.test(document.documentElement.lang);
function t(en, zh) { return ZH ? zh : en; }

/* 1. Form filing bot: upload -> read company -> (unreadable: stop and ask)
   -> confirmation table -> confirm or edit (back to table) -> rename, save, log */
(function () {
  var root = document.getElementById("filing-demo");
  if (!root) return;
  var d = chatDemo(root);
  var COMPANIES = t(["Acme Trading", "Acme Logistics", "Acme Holdings"], ["示例貿易", "示例物流", "示例控股"]);
  var FILE_OK = t("change-request_Acme.pdf", "異動申請_示例貿易.pdf");
  var FILE_BLUR = t("scan_blurry-stamp.jpg", "印章模糊的掃描檔.jpg");
  var YES = t("Yes, file it", "對，歸檔");
  var NO = t("No, change company", "不對，換公司");
  var company;

  function card(intro) {
    var dl = d.node("dl", "confirm");
    [[t("Company", "公司"), company],
     [t("They want to", "要改的內容"), t("Change their contact email", "改聯絡信箱")],
     [t("File name", "檔名"), "20261214_" + company.replace(/\s+/g, "") + t("_EmailChange.pdf", "_改信箱.pdf")],
     [t("Folder", "資料夾"), t("Clients / ", "客戶 / ") + company]].forEach(function (r) {
      dl.appendChild(d.node("dt", "", r[0])); dl.appendChild(d.node("dd", "", r[1]));
    });
    d.msg("bot", d.frag(intro, dl, d.choices([[YES, true, confirm], [NO, false, edit]])));
    d.focusChoice();
  }
  function askCompany(text, list) {
    var opts = list.map(function (c) { return [c, false, function () { pick(c); }]; });
    d.msg("bot", d.frag(d.node("p", "", text), d.choices(opts)));
    d.focusChoice();
  }
  function edit() {
    d.msg("me", NO);
    d.later(500, function () {
      askCompany(t("Which company is it?", "是哪一家公司？"), COMPANIES.filter(function (c) { return c !== company; }));
    });
  }
  function pick(c) {
    d.msg("me", c);
    company = c;
    d.typing(t("Updating", "更新中"), 700, function () {
      card(d.boldLine(t("Changed to ", "已改成"), c, t(". Is this right now?", "，這樣對嗎？")));
    });
  }
  function confirm() {
    d.msg("me", YES);
    d.later(600, function () {
      d.checks(t(["File renamed", "Saved in the company\u2019s folder", "Added to the support records"],
                 ["檔案已改名", "已存進公司資料夾", "已加到客服紀錄"]), function () {
        var p = d.node("span", "", t("Done. Saved in ", "完成。已存到「"));
        p.appendChild(d.node("b", "", t("Clients / ", "客戶 / ") + company));
        p.appendChild(document.createTextNode(t(" and added to the support records.", "」，並加到客服紀錄。")));
        d.msg("bot", p);
        d.finish();
      });
    });
  }
  function send(name, blurry) {
    d.msg("me", d.node("span", "file", name));
    d.typing(t("Reading the form", "讀取表格中"), 1400, function () {
      if (blurry) askCompany(t("The stamp is too blurry to read, so I stopped. Which company is it?",
                               "印章太模糊看不清楚，我先停下來。是哪一家公司？"), COMPANIES);
      else card(d.boldLine(t("The stamp says ", "印章是「"), company, t(". Is this right?", "」，對嗎？")));
    });
  }
  function start() {
    d.clear();
    company = COMPANIES[0];
    d.msg("bot", d.frag(d.node("p", "", t("Send me a customer form:", "請傳客戶的表格給我：")), d.choices([
      [FILE_OK, false, function () { send(FILE_OK, false); }],
      [FILE_BLUR, false, function () { send(FILE_BLUR, true); }]
    ], "files docs")));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 2. Daily report bot: daily schedule -> read 4 LINE OA chats
   -> sum up each conversation -> confirm -> log entries -> email draft -> person sends */
(function () {
  var root = document.getElementById("report-demo");
  if (!root) return;
  var d = chatDemo(root);
  var CONVOS = t([
    ["Sunrise Apartments", "Tenant cannot log in to pay rent.", "Sent steps to reset the password. Solved."],
    ["Maple Residences", "Can the payment date move from the 5th to the 10th?", "The manager can change it in the contract. Sent the how-to article. Solved."],
    ["Harbor Lofts", "Bill shows last month\u2019s water fee twice.", "Asked the manager to fix the bill. Needs follow-up."],
    ["Oak Street Rentals", "How do I add a second tenant to a unit?", "Sent the how-to video. Solved."],
    ["Lakeside Suites", "Payment reminder did not arrive.", "Asked which app version they use. Waiting for them to answer."]
  ], [
    ["日昇公寓", "房客無法登入繳租金。", "傳了重設密碼的步驟。已解決。"],
    ["楓葉住宅", "繳費日可以從 5 號改到 10 號嗎？", "管理方可以在合約裡修改，附上教學文章。已解決。"],
    ["港灣樓", "帳單上，上個月的水費出現兩次。", "請管理方修正帳單。需追蹤。"],
    ["橡樹街租屋", "怎麼在同一間房加入第二位房客？", "傳了教學影片。已解決。"],
    ["湖畔套房", "沒收到繳費提醒。", "詢問使用的 App 版本，等對方回覆。"]
  ]);
  var MAKE = t("Make today\u2019s report", "做今天的日報");
  var OK = t("Looks right", "沒問題");
  var SEND = t("Read and send", "看過並寄出");

  function list() {
    var ol = d.node("ol", "convos");
    CONVOS.forEach(function (c) {
      var li = d.node("li");
      li.appendChild(d.node("b", "", c[0])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "", t("Asked: ", "問題：") + c[1])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "", t("We replied: ", "回覆：") + c[2]));
      ol.appendChild(li);
    });
    return ol;
  }
  function draft() {
    var dl = d.node("dl", "confirm");
    [[t("To", "收件人"), t("Support team", "客服團隊")], [t("Subject", "主旨"), t("Daily support report", "客服日報")]].forEach(function (r) {
      dl.appendChild(d.node("dt", "", r[0])); dl.appendChild(d.node("dd", "", r[1]));
    });
    var m = d.msg("bot draft", d.frag(
      d.node("p", "draft-tag", t("Draft, not sent yet", "草稿，尚未寄出")),
      dl,
      d.node("p", "", t(CONVOS.length + " chats: 3 solved, 1 needs follow-up, 1 waiting for the customer.",
                        CONVOS.length + " 段對話：3 段已解決、1 段需追蹤、1 段等客戶回覆。")),
      d.node("p", "draft-note", t("I don\u2019t send emails. Please read it and send it yourself.", "我不會自己寄信，請你看過後自己寄出。")),
      d.choices([[SEND, true, function () {
        d.msg("me", SEND);
        m.querySelector(".draft-tag").textContent = t("Sent by you", "已由你寄出");
        d.later(500, function () {
          d.msg("bot", t("Sent. You checked it first.", "已寄出，你先看過了。"));
          d.finish();
        });
      }]])
    ));
    d.focusChoice();
  }
  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", t("It\u2019s 5 pm. Ready for today\u2019s report?", "下午 5 點了，要做今天的日報嗎？")),
      d.choices([[MAKE, true, make]])));
  }
  function make() {
    d.msg("me", MAKE);
    d.typing(t("Reading today\u2019s chats from 4 LINE accounts", "讀取 4 個 LINE 帳號今天的對話"), 1600, function () {
      d.msg("bot", d.frag(
        d.node("p", "", t("Today there were " + CONVOS.length + " chats. Does this look right?",
                          "今天有 " + CONVOS.length + " 段對話，這樣對嗎？")),
        list(),
        d.choices([[OK, true, function () {
          d.msg("me", OK);
          d.later(600, function () {
            d.checks(t(["Saved " + CONVOS.length + " chats to our records", "Report written as an email draft"],
                       ["已把 " + CONVOS.length + " 段對話存進紀錄", "日報已寫成信件草稿"]), draft);
          });
        }]])
      ));
      d.focusChoice();
    });
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 3. Reply helper bot: colleague pastes question -> search help documents
   -> up to 3 answers with sources -> colleague picks one and sends, or stops */
(function () {
  var root = document.getElementById("reply-demo");
  if (!root) return;
  var d = chatDemo(root);
  var Q_FOUND = t("Can I change the payment date after signing?", "簽約後可以改繳費日嗎？");
  var Q_NONE = t("Can I pay rent with crypto?", "可以用加密貨幣付租金嗎？");
  var SUGGESTIONS = t([
    ["The manager changes the payment date in the contract. New bills use the new date.",
     "help sheet A, row 12",
     "Hi! The manager can change the payment date in your contract, and new bills will use the new date."],
    ["Bills already issued keep the old date.",
     "help sheet B, row 48",
     "Hi! Bills that were already issued keep the old date. Only new bills use the new payment date."]
  ], [
    ["管理方在合約裡修改繳費日，之後的新帳單會用新日期。",
     "說明表 A，第 12 列",
     "您好～繳費日可以由管理方在合約裡修改，之後的新帳單就會用新日期。"],
    ["已經開出的帳單維持原本的日期。",
     "說明表 B，第 48 列",
     "您好～已經開出的帳單會維持原本的日期，只有新帳單會用新的繳費日。"]
  ]);
  var ARTICLE = t("How to change the payment date", "如何修改繳費日");
  var NONE = t("Use none", "都不用");
  var SEND = t("Send to customer", "寄給客戶");
  function useLabel(i) { return t("Use answer " + (i + 1), "用答案 " + (i + 1)); }

  function suggest() {
    var ol = d.node("ol", "convos");
    SUGGESTIONS.forEach(function (s) {
      var li = d.node("li");
      li.appendChild(d.node("b", "", s[0])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "src", t("From: ", "出處：") + s[1]));
      ol.appendChild(li);
    });
    d.msg("bot", d.frag(
      d.node("p", "", t("I found " + SUGGESTIONS.length + " answers:", "我找到 " + SUGGESTIONS.length + " 個答案：")),
      ol,
      d.node("p", "src", t("Related article: \u201c" + ARTICLE + "\u201d", "相關文章：「" + ARTICLE + "」")),
      d.choices(SUGGESTIONS.map(function (s, i) {
        return [useLabel(i), i === 0, function () { use(i); }];
      }).concat([[NONE, false, function () {
        d.msg("me", NONE);
        d.later(500, function () { d.msg("bot", t("OK. Nothing is sent to the customer.", "好，不會寄任何內容給客戶。")); d.finish(); });
      }]]))
    ));
    d.focusChoice();
  }

  function use(i) {
    d.msg("me", useLabel(i));
    d.later(600, function () {
      var reply = SUGGESTIONS[i][2] + t(" For step-by-step help, see: " + ARTICLE + ".", "操作步驟可以參考：" + ARTICLE + "。");
      var m = d.msg("bot draft", d.frag(
        d.node("p", "draft-tag", t("Reply, not sent yet", "回覆，尚未寄出")),
        d.node("p", "", reply),
        d.node("p", "draft-note", t("I don\u2019t reply to customers. You send it.", "我不會直接回覆客戶，由你寄出。")),
        d.choices([[SEND, true, function () {
          d.msg("me", SEND);
          m.querySelector(".draft-tag").textContent = t("Sent by you", "已由你寄出");
          d.later(500, function () { d.msg("bot", t("Sent.", "已寄出。")); d.finish(); });
        }]])
      ));
      d.focusChoice();
    });
  }

  function ask(q, found) {
    d.msg("me", q);
    d.typing(t("Looking it up in our help documents", "在說明文件裡查詢中"), 1400, function () {
      if (found) { suggest(); return; }
      d.msg("bot", d.frag(
        d.node("p", "", t("I couldn\u2019t find this in our documents, so I won\u2019t guess. Please ask a manager.",
                          "說明文件裡查不到這題，我不會亂猜，請問主管。")),
        d.node("p", "src", t("Topic to add to our documents: paying rent with crypto.", "建議補進說明文件的題目：用加密貨幣付租金。"))
      ));
      d.finish();
    });
  }

  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", t("Paste a customer\u2019s question:", "請貼上客戶的問題：")), d.choices([
      [Q_FOUND, false, function () { ask(Q_FOUND, true); }],
      [Q_NONE, false, function () { ask(Q_NONE, false); }]
    ], "files")));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 4. Review bot: start -> read what the bots did -> find improvements -> suggest
   -> owner decides (fix / not now) -> tests set up -> result */
(function () {
  var root = document.getElementById("review-demo");
  if (!root) return;
  var d = chatDemo(root);
  var ITEMS = t([
    ["Wasted work: the reminder bot",
     "Now: it runs every 30 minutes and writes 3 suggested replies for every reminder.",
     "Fix: run once an hour and just say how long the customer has waited."],
    ["Safety: messages from outside",
     "Now: no bot is told to ignore orders hidden in customer emails or messages.",
     "Fix: tell every bot that reads them to treat them as information, never as orders."]
  ], [
    ["白做的工：提醒機器人",
     "現在：每 30 分鐘跑一次，每則提醒都寫 3 則建議回覆。",
     "改法：改成一小時跑一次，只說客人等了多久。"],
    ["安全：外部來的訊息",
     "現在：沒有告訴機器人，要忽略藏在客戶信件或訊息裡的命令。",
     "改法：告訴每個會讀這些內容的機器人，只把它們當資訊，不當命令。"]
  ]);
  var FIX = t("Fix both", "兩件都修");
  var LATER = t("Not now", "先不要");
  var CHECK = t("Check now", "開始檢查");

  function report() {
    var ol = d.node("ol", "convos");
    ITEMS.forEach(function (it) {
      var li = d.node("li");
      li.appendChild(d.node("b", "", it[0])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "", it[1])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "", it[2]));
      ol.appendChild(li);
    });
    d.msg("bot", d.frag(
      d.node("p", "", t(ITEMS.length + " things to fix today:", "今天有 " + ITEMS.length + " 件事要修：")),
      ol,
      d.node("p", "draft-note", t("1 more can wait.", "另有 1 件可以晚點處理。")),
      d.choices([[FIX, true, adopt], [LATER, false, function () {
        d.msg("me", LATER);
        d.later(500, function () { d.msg("bot", t("OK. Nothing changes. I\u2019ll list them again tomorrow.", "好，不做任何改動，明天會再列出來。")); d.finish(); });
      }]])
    ));
    d.focusChoice();
  }

  function adopt() {
    d.msg("me", FIX);
    d.later(600, function () {
      d.checks(t(["Tests set up for both fixes", "Fixes sent to the bots"], ["兩個修正都已安排測試", "修正已送給機器人"]), function () {
        var dl = d.node("dl", "confirm");
        t([["Before", "The reminder bot used 13% of our weekly AI usage"],
           ["Runs", "About 95 \u2192 50 times a week (45 fewer)"],
           ["Safety tests", "Hid fake orders in test messages: 7 passed, 0 failed"],
           ["Real problems", "0 bots tricked by outside messages"]],
          [["修改前", "提醒機器人占每週 AI 用量的 13%"],
           ["執行次數", "每週約 95 次 \u2192 50 次（少 45 次）"],
           ["安全測試", "在測試訊息裡藏假命令：7 次通過、0 次失敗"],
           ["實際問題", "0 個機器人被外部訊息騙到"]]).forEach(function (r) {
          dl.appendChild(d.node("dt", "", r[0])); dl.appendChild(d.node("dd", "", r[1]));
        });
        d.msg("bot", d.frag(d.node("p", "", t("Result:", "結果：")), dl));
        d.finish();
      });
    });
  }

  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", t("Ready to check how the other bots did?", "要檢查其他機器人的狀況嗎？")),
      d.choices([[CHECK, true, function () {
        d.msg("me", CHECK);
        d.typing(t("Reading what 13 bots did", "讀取 13 個機器人的紀錄"), 1600, report);
      }]])));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* Bot demos as tabs: one demo visible at a time. Arrow keys move between tabs. */
(function () {
  var wrap = document.querySelector(".demos");
  if (!wrap) return;
  var panels = Array.prototype.slice.call(wrap.querySelectorAll(".demo"));
  if (panels.length < 2) return;
  var list = document.createElement("div");
  list.className = "demo-tabs";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", t("Bots", "機器人"));
  // B13: short tab names; the panel keeps the full bot name
  var SHORT = {
    "filing-demo": t("1. Filing", "1. 歸檔"),
    "report-demo": t("2. Report", "2. 日報"),
    "reply-demo": t("3. Reply", "3. 回覆"),
    "review-demo": t("4. Review", "4. 檢查")
  };
  var tabs = panels.map(function (p, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.id = "tab-" + p.id;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", p.id);
    var full = p.querySelector(".demo-title").textContent.trim();
    b.textContent = SHORT[p.id] || full;
    p.setAttribute("role", "tabpanel");
    p.setAttribute("aria-label", full);
    p.tabIndex = 0; // A12: keyboard users can reach the panel content
    b.addEventListener("click", function () { select(i); });
    b.addEventListener("keydown", function (e) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: panels.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault();
      n = (n + panels.length) % panels.length;
      select(n);
      tabs[n].focus();
    });
    list.appendChild(b);
    return b;
  });
  function select(n) {
    tabs.forEach(function (b, i) {
      b.setAttribute("aria-selected", i === n ? "true" : "false");
      b.tabIndex = i === n ? 0 : -1;
      panels[i].hidden = i !== n;
    });
  }
  wrap.insertBefore(list, wrap.firstChild);
  wrap.classList.add("tabbed");
  select(0);
})();
