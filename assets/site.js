// Mekuru's website (M12.90): the few things CSS can't do. Nothing is fetched or stored, and nothing is counted.
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var scrollTimeline = window.CSS && CSS.supports && CSS.supports("animation-timeline: view()");

  // Parts turn in as they come into view, where scroll-driven animations aren't available.
  if (!scrollTimeline && !still.matches && "IntersectionObserver" in window) {
    var turning = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("seen");
          entry.target.classList.remove("wait");
          turning.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".turn").forEach(function (part) {
      var box = part.getBoundingClientRect();
      if (box.top > window.innerHeight) {
        part.classList.add("wait");
        turning.observe(part);
      }
    });
  }

  // The app preview plays while it's on screen, never with Reduce Motion (then it has controls instead).
  document.querySelectorAll("video[data-play]").forEach(function (video) {
    if (still.matches || !("IntersectionObserver" in window)) {
      video.controls = true;
      return;
    }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var playing = video.play();
          if (playing && playing.catch) playing.catch(function () { video.controls = true; });
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.25 }).observe(video);
  });

  // Level pages: the pace chips work out how long the level takes.
  document.querySelectorAll("[data-pace]").forEach(function (box) {
    // A plain number; any thousands separator is dropped, since Number("2,059") is NaN (M12.90e).
    var words = Number(String(box.getAttribute("data-words")).replace(/\D/g, ""));
    var out = box.querySelector("[data-pace-out]");
    box.querySelectorAll("button[data-per-day]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var perDay = Number(chip.getAttribute("data-per-day"));
        var days = Math.ceil(words / perDay);
        box.querySelectorAll("button[data-per-day]").forEach(function (other) {
          other.setAttribute("aria-pressed", String(other === chip));
        });
        // The page gives the words in its own language: data-weeks="about {w} weeks ({d} days)".
        var text = box.getAttribute(days < 14 ? "data-days" : "data-weeks");
        out.textContent = text.replace("{w}", String(Math.round(days / 7))).replace("{d}", String(days));
      });
    });
  });

  // The look-up demo types its word: the caret stops right after the text, whatever the font.
  function measure() {
    document.querySelectorAll("[data-type]").forEach(function (typed) {
      typed.style.setProperty("--w", typed.scrollWidth + "px");
    });
  }
  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  // 0.2.0's look (direction A). The reading line under the bar fills as you read, where CSS can't drive it
  // (no scroll timelines, or Reduce Motion, which switches the CSS animation off).
  var line = document.querySelector(".progress i");
  if (line && (still.matches || !(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()")))) {
    var follow = function () {
      var room = document.documentElement.scrollHeight - window.innerHeight;
      line.style.setProperty("--p", room > 0 ? String(Math.min(1, window.scrollY / room)) : "0");
    };
    window.addEventListener("scroll", follow, { passive: true });
    follow();
  }

  // The Features menu and the phone's menu close on a click outside them, on Escape, and after a link is chosen.
  var menus = document.querySelectorAll("details.feat, details.sheet");
  function closeMenus(except) {
    menus.forEach(function (menu) { if (menu !== except) menu.open = false; });
  }
  document.addEventListener("click", function (event) {
    var inside = event.target.closest && event.target.closest("details.feat, details.sheet");
    closeMenus(inside);
    if (event.target.closest && event.target.closest(".menu a, .cards a")) closeMenus(null);
  });
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") closeMenus(null); });

  // What's new: the three cards are dealt in as they come into view, where CSS can't do it on scroll.
  if (!scrollTimeline && !still.matches && "IntersectionObserver" in window) {
    var dealing = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var cards = entry.target.querySelectorAll(".deal");
        cards.forEach(function (card, index) {
          setTimeout(function () { card.classList.add("seen"); card.classList.remove("wait"); }, index * 120);
        });
        dealing.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -15% 0px" });
    document.querySelectorAll(".news").forEach(function (hand) {
      if (hand.getBoundingClientRect().top > window.innerHeight) {
        hand.querySelectorAll(".deal").forEach(function (card) { card.classList.add("wait"); });
        dealing.observe(hand);
      }
    });
  }

  // The tour: one phone stays put and turns to the page of the step in the middle of the screen.
  var pages = document.querySelectorAll(".pages img");
  if (pages.length && "IntersectionObserver" in window) {
    var showing = 0;
    var turnTo = function (index) {
      if (index === showing) return;
      pages.forEach(function (page, i) {
        page.classList.toggle("on", i === index);
        page.classList.toggle("gone", i < index);
      });
      showing = index;
    };
    var steps = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) turnTo(Number(entry.target.getAttribute("data-page")));
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    document.querySelectorAll(".tour .step[data-page]").forEach(function (step) { steps.observe(step); });
  }

  // Try a question: the choice is marked in red ink's colours, the stamp presses in, then the explanation.
  document.querySelectorAll(".qcard").forEach(function (card) {
    var answer = card.getAttribute("data-answer");
    var choices = card.querySelectorAll(".choice");
    var why = card.querySelector(".why");
    var stamp = null;
    choices.forEach(function (choice) {
      choice.addEventListener("click", function () {
        var right = choice.getAttribute("data-n") === answer;
        choices.forEach(function (other) {
          other.disabled = true;
          var mark = other.querySelector(".m");
          if (other.getAttribute("data-n") === answer) { other.classList.add("right"); mark.textContent = "✓"; }
          else if (other === choice) { other.classList.add("wrong"); mark.textContent = "✗"; }
        });
        stamp = document.createElement("div");
        stamp.className = "hanko " + (right ? "ok" : "more");
        stamp.setAttribute("aria-hidden", "true");
        stamp.innerHTML = '<span class="kl" lang="ja">' + card.getAttribute(right ? "data-ok" : "data-more") + "</span>";
        card.appendChild(stamp);
        why.hidden = false;
        var said = card.querySelector("[data-said]");
        if (said) said.textContent = card.getAttribute(right ? "data-right" : "data-wrong");
      });
    });
    var again = card.querySelector("[data-again]");
    if (again) again.addEventListener("click", function () {
      choices.forEach(function (choice) {
        choice.disabled = false;
        choice.classList.remove("right", "wrong");
        choice.querySelector(".m").textContent = "";
      });
      if (stamp) stamp.remove();
      why.hidden = true;
      choices[0].focus();
    });
  });

  // Speaker buttons use this device's own Japanese voice, and stay hidden where it has none.
  var speech = window.speechSynthesis;
  var buttons = document.querySelectorAll("button[data-say]");
  if (!speech || !buttons.length || typeof SpeechSynthesisUtterance === "undefined") return;
  function japaneseVoice() {
    return speech.getVoices().filter(function (voice) { return /^ja/i.test(voice.lang); })[0];
  }
  function show() {
    var voice = japaneseVoice();
    if (!voice) return;
    buttons.forEach(function (button) {
      button.hidden = false;
      button.onclick = function () {
        var line = new SpeechSynthesisUtterance(button.getAttribute("data-say"));
        line.lang = "ja-JP";
        line.voice = japaneseVoice() || null;
        speech.cancel();
        speech.speak(line);
      };
    });
  }
  show();
  if (speech.addEventListener) speech.addEventListener("voiceschanged", show);
})();
