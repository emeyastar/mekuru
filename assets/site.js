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
