(() => {
  "use strict";

  /* =========================================================
     NEW YEAR'S EVE — MIDNIGHT DEC 31 (-> JAN 1 00:00:00)
     ========================================================= */
  const FUN_FACTS = [
    "In Spain, people eat twelve grapes at midnight — one for every chime of the clock — for twelve lucky months.",
    "The iconic Times Square Ball has dropped almost every New Year's Eve since December 31, 1907.",
    "Roughly 49 million bottles of sparkling wine are uncorked in the final hours of the year.",
    "Because of time zones, the planet celebrates midnight across 38 consecutive hours from Kiribati to Baker Island.",
    "In Scotland's Hogmanay tradition, the 'first-footer' to cross your threshold after midnight sets the year's fortune.",
    "Sydney Harbour's midnight fireworks display is choreographed down to the tenth of a second.",
    "Click or tap anywhere in the midnight sky to launch a golden burst of champagne fireworks."
  ];

  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  const targetDateLabel = document.getElementById("target-date-label");
  const milestoneBadge = document.getElementById("milestone-badge");
  const finalGiantNum = document.getElementById("final-giant-num");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const progressLabel = document.getElementById("progress-label");
  const factEl = document.getElementById("fact-text");
  const celebrationEl = document.getElementById("celebration");
  const celebrationTitle = document.getElementById("celebration-title");
  const soundBtn = document.getElementById("sound-btn");
  const shareBtn = document.getElementById("share-btn");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const toastEl = document.getElementById("toast");

  const digitContainers = {
    days: document.getElementById("days-digits"),
    hours: document.getElementById("hours-digits"),
    minutes: document.getElementById("minutes-digits"),
    seconds: document.getElementById("seconds-digits")
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const testSeconds = parseInt(params.get("test"), 10);
  const isTestMode = Number.isFinite(testSeconds) && testSeconds > 0;
  const testTargetMs = isTestMode ? Date.now() + testSeconds * 1000 : null;
  const testStartMs = isTestMode ? Date.now() : null;
  let celebrationTriggered = false;

  function getTargetInfo(now) {
    if (isTestMode) {
      return {
        isCelebration: testTargetMs - now.getTime() <= 0,
        target: new Date(testTargetMs),
        prev: new Date(testStartMs),
        upcomingYear: now.getFullYear() + 1
      };
    }

    const year = now.getFullYear();
    const jan1Start = new Date(year, 0, 1, 0, 0, 0, 0);
    const jan1End = new Date(year, 0, 2, 0, 0, 0, 0);

    // Stay in full-screen celebration all day on January 1
    if (now >= jan1Start && now < jan1End) {
      return {
        isCelebration: true,
        target: jan1Start,
        prev: new Date(year - 1, 0, 1, 0, 0, 0, 0),
        upcomingYear: year
      };
    }

    return {
      isCelebration: false,
      target: new Date(year + 1, 0, 1, 0, 0, 0, 0),
      prev: jan1Start,
      upcomingYear: year + 1
    };
  }

  /* Smooth Digit Transitions */
  const prevStrings = { days: "", hours: "", minutes: "", seconds: "" };
  function renderDigits(unit, valueStr) {
    const container = digitContainers[unit];
    const prev = prevStrings[unit];
    if (prev === valueStr) return;

    if (container.children.length !== valueStr.length) {
      container.innerHTML = "";
      for (let i = 0; i < valueStr.length; i++) {
        const slot = document.createElement("span");
        slot.className = "digit-slot";
        const ch = document.createElement("span");
        ch.className = "digit-char active";
        ch.textContent = valueStr[i];
        slot.appendChild(ch);
        container.appendChild(slot);
      }
      prevStrings[unit] = valueStr;
      return;
    }

    for (let i = 0; i < valueStr.length; i++) {
      if (prev[i] === valueStr[i]) continue;
      const slot = container.children[i];
      if (prefersReducedMotion) {
        slot.firstChild.textContent = valueStr[i];
        continue;
      }
      slot.querySelectorAll(".digit-char").forEach((el) => {
        el.classList.remove("active", "enter");
        el.classList.add("exit");
        setTimeout(() => el.remove(), 380);
      });
      const nextEl = document.createElement("span");
      nextEl.className = "digit-char enter";
      nextEl.textContent = valueStr[i];
      slot.appendChild(nextEl);
      void nextEl.offsetHeight;
      nextEl.classList.remove("enter");
      nextEl.classList.add("active");
    }
    prevStrings[unit] = valueStr;
  }

  /* Web Audio: Champagne Crystal Chime & Firework Pop */
  let audioCtx = null;
  let soundEnabled = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playTone(freq, dur = 0.5, vol = 0.06, delay = 0, type = "sine") {
    if (!soundEnabled || !audioCtx) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playSparklePop() {
    playTone(1046.5, 0.35, 0.05, 0, "sine");
    playTone(1567.98, 0.45, 0.035, 0.04, "triangle");
  }

  function playCountdownStrike(sec) {
    playTone(220 + (10 - sec) * 44, 0.42, 0.085, 0, "triangle");
    playTone(440 + (10 - sec) * 88, 0.25, 0.04, 0, "sine");
  }

  function playMidnightFanfare() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
      playTone(f, 1.2, 0.08, idx * 0.11, "triangle");
    });
  }

  /* Fireworks + Rising Champagne Bubbles Canvas */
  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, active: false };
  const bubbles = [];
  const sparks = [];

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initBubbles() {
    bubbles.length = 0;
    const count = prefersReducedMotion ? 24 : Math.min(95, Math.max(45, Math.floor((w * h) / 16000)));
    for (let i = 0; i < count; i++) {
      bubbles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.8,
        vy: 0.4 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.2 + Math.random() * 0.55
      });
    }
  }

  function launchFirework(x, y, count = 44) {
    const colors = ["#fff6d4", "#ffe28a", "#d8af4e", "#ffffff", "#ffb961"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = 1.8 + Math.random() * 5.2;
      sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: 0.012 + Math.random() * 0.014,
        size: 1.5 + Math.random() * 2.6,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }
  }

  let frame = 0;
  function animate() {
    frame++;
    ctx.fillStyle = "rgba(5, 5, 7, 0.24)";
    ctx.fillRect(0, 0, w, h);

    // Rising Champagne Bubbles
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (!prefersReducedMotion) {
        b.y -= b.vy;
        b.x += Math.sin(frame * 0.02 + b.phase) * 0.4;
        if (mouse.active) {
          const dx = b.x - mouse.x;
          const dy = b.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 1) {
            b.x += (dx / d) * (1 - d / 130) * 2.4;
            b.y += (dy / d) * (1 - d / 130) * 2.4;
          }
        }
        if (b.y < -10) {
          b.y = h + 10;
          b.x = Math.random() * w;
        }
      }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 230, 153, ${b.alpha})`;
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Fireworks Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.05;
      s.vx *= 0.98;
      s.life -= s.decay;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Ambient skyline fireworks (more frequent during celebration or final 10s)
    if (!prefersReducedMotion) {
      const interval = celebrationTriggered ? 28 : (document.body.classList.contains("final-ten") ? 42 : 120);
      if (frame % interval === 0) {
        launchFirework(w * (0.14 + Math.random() * 0.72), h * (0.12 + Math.random() * 0.36), celebrationTriggered ? 56 : 34);
      }
    }

    requestAnimationFrame(animate);
  }

  /* Rotating Facts */
  let factIdx = 0;
  factEl.textContent = FUN_FACTS[0];
  setInterval(() => {
    factIdx = (factIdx + 1) % FUN_FACTS.length;
    factEl.classList.add("fading");
    setTimeout(() => {
      factEl.textContent = FUN_FACTS[factIdx];
      factEl.classList.remove("fading");
    }, prefersReducedMotion ? 0 : 300);
  }, 6000);

  let lastFinalSec = null;
  function tick() {
    const now = new Date();
    const info = getTargetInfo(now);

    if (info.isCelebration) {
      if (!celebrationTriggered) {
        celebrationTriggered = true;
        document.body.classList.remove("final-ten");
        celebrationTitle.textContent = `Happy New Year ${info.upcomingYear}!`;
        celebrationEl.hidden = false;
        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        playMidnightFanfare();
        if (!prefersReducedMotion) {
          launchFirework(w * 0.3, h * 0.3, 65);
          launchFirework(w * 0.7, h * 0.3, 65);
          setTimeout(() => launchFirework(w * 0.5, h * 0.25, 75), 320);
        }
      }
      return;
    }

    if (celebrationTriggered) {
      celebrationTriggered = false;
      celebrationEl.hidden = true;
    }

    targetDateLabel.textContent = isTestMode
      ? `TEST MODE · ${testSeconds}S TO MIDNIGHT`
      : `MIDNIGHT · DECEMBER 31, ${info.upcomingYear - 1}`;

    const diffMs = Math.max(0, info.target.getTime() - now.getTime());
    const totalSec = Math.ceil(diffMs / 1000);
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs / 3600000) % 24);
    const minutes = Math.floor((diffMs / 60000) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    const p2 = (n) => String(n).padStart(2, "0");
    renderDigits("days", days >= 100 ? String(days) : p2(days));
    renderDigits("hours", p2(hours));
    renderDigits("minutes", p2(minutes));
    renderDigits("seconds", p2(seconds));

    const span = Math.max(1, info.target.getTime() - info.prev.getTime());
    const pct = Math.min(100, Math.max(0, ((now.getTime() - info.prev.getTime()) / span) * 100));
    progressFill.style.width = `${pct.toFixed(2)}%`;
    progressPercent.textContent = `${pct.toFixed(1)}%`;
    progressLabel.textContent = isTestMode ? "Midnight Preview" : `Year ${info.upcomingYear - 1} Progress`;

    // Milestones
    if ([100, 50, 10, 1].includes(days) && totalSec > 10) {
      milestoneBadge.textContent = days === 1 ? "FINAL DAY OF THE YEAR" : `${days} DAYS UNTIL MIDNIGHT`;
      milestoneBadge.hidden = false;
    } else {
      milestoneBadge.hidden = true;
    }

    // Giant Final 10-Second Takeover
    if (totalSec <= 10 && totalSec > 0) {
      document.body.classList.add("final-ten");
      if (lastFinalSec !== totalSec) {
        lastFinalSec = totalSec;
        finalGiantNum.textContent = String(totalSec);
        finalGiantNum.classList.remove("slam");
        void finalGiantNum.offsetWidth;
        finalGiantNum.classList.add("slam");
        playCountdownStrike(totalSec);
        if (!prefersReducedMotion) launchFirework(w * (0.2 + Math.random() * 0.6), h * 0.28, 36);
      }
    } else {
      document.body.classList.remove("final-ten");
      lastFinalSec = null;
    }
  }

  /* Controls */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundBtn.title = soundEnabled ? "Sound: On" : "Sound: Off";
    if (soundEnabled) {
      ensureAudio();
      playSparklePop();
      showToast("Midnight chimes enabled");
    } else {
      showToast("Sound muted");
    }
  });

  shareBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard");
    } catch {
      showToast("Copy URL from address bar");
    }
  });

  fullscreenBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  document.addEventListener("fullscreenchange", () => {
    document.body.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement));
  });

  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  });
  window.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".controls")) return;
    launchFirework(e.clientX, e.clientY, 44);
    if (soundEnabled) { ensureAudio(); playSparklePop(); }
  });
  window.addEventListener("resize", () => { resize(); initBubbles(); });

  resize();
  initBubbles();
  animate();
  tick();
  setInterval(tick, 200);
})();
