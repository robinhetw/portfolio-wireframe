(function () {
/* Bot demos (sample data). Without JS the static transcripts stay. */
function chatDemo(root) {
  var chat = root.querySelector(".chat");
  var replayBtn = root.querySelector('[data-act="replay"]');
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timers = [];
  // A1: let keyboard users scroll the chat. A6: stay quiet until the visitor starts using this demo.
  chat.tabIndex = 0;
  // chat frame: light background with a faint pixel computer watermark behind the messages (same for every bot)
  var shell = document.createElement("div"); shell.className = "chat-shell";
  chat.parentNode.insertBefore(shell, chat);
  var wm = document.createElement("span"); wm.className = "chat-wm mi mi-bot"; wm.setAttribute("aria-hidden", "true");
  shell.appendChild(wm); shell.appendChild(chat);
  // once a reply is picked, its row leaves the bar (the choice shows up as your message)
  // "more below" hint while part of the conversation is out of view
  var moreBtn = document.createElement("button");
  moreBtn.type = "button"; moreBtn.className = "chat-more"; moreBtn.hidden = true;
  moreBtn.textContent = t("More", "更多");
  moreBtn.addEventListener("click", function () { chat.scrollTo({ top: chat.scrollHeight, behavior: reduce ? "auto" : "smooth" }); });
  shell.appendChild(moreBtn);
  function more() {
    var left = chat.scrollHeight - chat.clientHeight - chat.scrollTop;
    moreBtn.hidden = left < 6;
    if (!moreBtn.hidden) moreBtn.style.top = (chat.offsetTop + chat.offsetHeight - moreBtn.offsetHeight - 8) + "px";
  }
  chat.addEventListener("scroll", more);
  // content keeps changing after a message lands (typing, late buttons): re-check then
  if (window.MutationObserver) new MutationObserver(function () { setTimeout(more, 0); }).observe(chat, { childList: true, subtree: true, characterData: true });
  window.addEventListener("resize", more);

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
    scroll: function () { chat.scrollTop = chat.scrollHeight; more(); },
    msg: function (who, content) {
      var m = d.node("div", "msg " + who);
      if (typeof content === "string") m.textContent = content; else m.appendChild(content);
      chat.appendChild(m);
      // a message taller than the chat starts at its first line; shorter ones keep the chat at the bottom
      if (m.offsetHeight > chat.clientHeight - 16) { chat.scrollTop = m.offsetTop - 8; more(); }
      else d.scroll();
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
      // Win98-style: hourglass cursor + block progress bar
      var t = d.msg("bot typing", text);
      var bar = d.node("span", "progress");
      var fill = d.node("span", "progress-fill");
      fill.style.animationDuration = ms + "ms";
      bar.setAttribute("aria-hidden", "true");
      bar.appendChild(fill);
      t.appendChild(bar);
      chat.classList.add("busy");
      d.later(ms, function () { chat.classList.remove("busy"); t.remove(); then(); });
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


/* 0. Front desk bot: colleague asks in Slack -> work out the request -> look up which bot handles it
   -> no bot: say who to ask / bot found: pass it on -> if the action changes records, that bot asks for OK */
(function () {
  var root = document.getElementById("desk-demo");
  if (!root) return;
  var d = chatDemo(root);
  var FILING = t("Form filing bot", "表格歸檔機器人");
  var REPORT = t("Daily report bot", "日報機器人");
  var REQS = [
    [t("File this customer form", "幫我歸檔這份客戶表格"), "filing"],
    [t("Where\u2019s today\u2019s support report?", "今天的客服日報在哪？"), "report"],
    [t("Order lunch for the team", "幫團隊訂午餐"), "none"]
  ];
  var YES = t("Yes, file it", "好，歸檔");
  var NO = t("Don\u2019t file", "先不要");
  function from(bot, text) { return d.frag(d.node("b", "", bot + t(": ", "：")), document.createTextNode(text)); }
  function handOff(bot) { d.msg("bot", t("That\u2019s a job for the " + bot + ". Passing it on.", "這是" + bot + "的工作，幫你轉過去。")); }

  function route(req) {
    d.msg("me", req[0]);
    d.typing(t("Checking which bot handles this", "查看哪個機器人負責"), 1200, function () {
      if (req[1] === "none") {
        // Win98-style message box inside the chat (not a browser alert)
        var box = d.node("div", "msgbox");
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", t("Front desk", "總機"));
        var bar = d.node("div", "title-bar");
        bar.appendChild(d.node("p", "title-bar-text", t("Front desk", "總機")));
        box.appendChild(bar);
        var body = d.node("div", "msgbox-body");
        var icon = d.node("span", "msgbox-icon", "i");
        icon.setAttribute("aria-hidden", "true");
        body.appendChild(icon);
        body.appendChild(d.node("p", "", t("None of our bots handle this, so I won\u2019t try. Please ask the office manager.",
                       "這件事沒有機器人負責，我不會硬做。請找行政同事。")));
        box.appendChild(body);
        box.appendChild(d.choices([[t("OK", "確定"), true, function () { d.finish(); }]]));
        d.msg("sysbox", box);
        d.focusChoice();
        return;
      }
      if (req[1] === "report") {
        handOff(REPORT);
        d.later(700, function () {
          d.msg("bot", from(REPORT, t("Today\u2019s report draft is in your email drafts. Nothing changes, so no OK is needed.",
                                      "今天的日報草稿在你的信件草稿裡。這只是查看，不用你同意。")));
          d.finish();
        });
        return;
      }
      handOff(FILING);
      d.later(700, function () {
        d.msg("bot", d.frag(
          d.boldLine("", FILING + t(": ", "："), t("Filing changes our records, so I need your OK first.",
                                                   "歸檔會改動我們的紀錄，要先經過你同意。")),
          d.choices([
            [YES, true, function () {
              d.msg("me", YES);
              d.later(500, function () { d.msg("bot", t("Done. Filed after you said OK.", "完成，已在你同意後歸檔。")); d.finish(); });
            }],
            [NO, false, function () {
              d.msg("me", NO);
              d.later(500, function () { d.msg("bot", t("Stopped. Nothing was changed.", "已停止，沒有改動任何資料。")); d.finish(); });
            }]
          ])
        ));
        d.focusChoice();
      });
    });
  }

  function start() {
    d.clear();
    d.msg("bot", d.frag(d.node("p", "", t("Hi, I\u2019m the front desk. What do you need?", "你好，我是總機，需要什麼幫忙？")),
      d.choices(REQS.map(function (r) { return [r[0], false, function () { route(r); }]; }), "files")));
  }
  d.replayBtn.addEventListener("click", function () { start(); d.focusChoice(); });
  start();
})();

/* 1. Form filing bot: upload -> read company -> (unreadable: stop and ask)
   -> confirmation table -> confirm or edit (back to table) -> rename, save, log */
(function () {
  var root = document.getElementById("filing-demo");
  if (!root) return;
  var d = chatDemo(root);
  var COMPANIES = t(["Acme Trading", "Acme Logistics", "Acme Holdings"], ["範例貿易", "範例物流", "範例控股"]);
  var FILE_OK = t("change-request_Acme.pdf", "異動申請_範例貿易.pdf");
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
  // name, kind, question, reply
  var CONVOS = t([
    ["Gaoda Realty","Bug","Bill shows last month’s water fee twice.","Reported the bug to the engineers. Needs follow-up."],
    ["Oak Street Rentals","How-to","How do I add a second tenant to a unit?","Sent the how-to video. Solved."],
    ["Lakeside Leasing","Suggestion","Could rent reminders also go out by text message?","Passed the idea to the product team."]
  ], [
    ["高達房屋","系統問題","帳單上，上個月的水費出現兩次。","已回報工程師修正，需追蹤。"],
    ["橡樹街租屋","操作問題","怎麼在同一間房加入第二位房客？","傳了教學影片。已解決。"],
    ["湖畔租賃","使用者建議","繳租提醒可以也用簡訊寄嗎？","已把建議轉給產品團隊。"]
  ]);
  var MAKE = t("Make today\u2019s report", "做今天的日報");
  var OK = t("Looks right", "沒問題");
  var SEND = t("Read and send", "看過並寄出");

  function list() {
    var ol = d.node("ol", "convos");
    CONVOS.forEach(function (c) {
      var li = d.node("li");
      // type + company on one line
      li.appendChild(d.node("span", "kind", c[1])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("b", "", c[0])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "", t("Asked: ", "問題：") + c[2])); li.appendChild(document.createTextNode(" "));
      li.appendChild(d.node("span", "", t("We replied: ", "回覆：") + c[3]));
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
      d.node("p", "", t("3 chats: 1 solved, 1 needs follow-up, 1 idea passed to the product team.", "3 段對話：1 段已解決、1 段需追蹤、1 則建議已轉給產品團隊。")),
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
    "desk-demo": t("1. Front desk", "1. 總機"),
    "filing-demo": t("2. Filing", "2. 歸檔"),
    "review-demo": t("3. Review", "3. 檢查"),
    "report-demo": t("4. Report", "4. 日報"),
    "reply-demo": t("5. Reply", "5. 回覆")
  };
  var tabs = panels.map(function (p, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.id = "tab-" + p.id;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", p.id);
    var full = p.querySelector(".demo-title").textContent.trim();
    var ICON = { "desk-demo": "mi-bot", "filing-demo": "mi-folder", "review-demo": "mi-doc", "report-demo": "mi-hero", "reply-demo": "mi-mail" };
    if (ICON[p.id]) { var ic = document.createElement("span"); ic.className = "mi " + ICON[p.id]; ic.setAttribute("aria-hidden", "true"); b.appendChild(ic); }
    b.appendChild(document.createTextNode(SHORT[p.id] || full));
    // property-sheet group boxes: the chat, and what the bot does for real
    [[".chat-shell, .chat", t("Try it", "試用")], [".demo-foot", t("In real use", "實際運作")]].forEach(function (g) {
      var el = p.querySelector(g[0]);
      if (!el) return;
      var fs = document.createElement("fieldset"), lg = document.createElement("legend");
      fs.className = "group"; lg.textContent = g[1];
      el.parentNode.insertBefore(fs, el); fs.appendChild(lg); fs.appendChild(el);
    });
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
  // every tab gets the height of the tallest description and "in real use" box, so switching never moves the layout
  function lockTo(sel) {
    var vis = panels.filter(function (p) { return !p.hidden; })[0], ref = vis && vis.querySelector(sel);
    if (!ref || !ref.getClientRects().length) return;   // window minimized / closed: keep the old lock, measure when it shows again
    var probe = ref.cloneNode(false), max = 0;
    probe.style.cssText = "position:absolute;visibility:hidden;left:-9999px;top:0;min-height:0;width:" + ref.getBoundingClientRect().width + "px";
    ref.parentNode.appendChild(probe);
    panels.forEach(function (p) {
      var el = p.querySelector(sel); if (!el) return;
      probe.innerHTML = el.innerHTML;
      probe.querySelectorAll("[hidden]").forEach(function (x) { x.removeAttribute("hidden"); });
      max = Math.max(max, probe.offsetHeight);
    });
    probe.parentNode.removeChild(probe);
    panels.forEach(function (p) { var el = p.querySelector(sel); if (el) el.style.minHeight = max + "px"; });
  }
  function lock() { lockTo(".demo-desc"); lockTo(".demo-foot"); }
  lock();
  window.addEventListener("resize", lock);
  window.addEventListener("robin98-relayout", lock);   // its window was resized or put back (effects.js)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lock);
})();

})();
