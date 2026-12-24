(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const mail = $("mail"), flap = $("flap"), card = $("card"), seal = $("seal"), address = $("address"), tilt = $("tilt");
  const envelope = [...mail.querySelectorAll(".part")].filter((el) => el !== address);
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // ---------- Opening the envelope ----------
  let arriving = true, rushing = false;
  const active = new Set();
  let openIt;
  const tapped = new Promise((resolve) => { openIt = resolve; });

  // The first tap opens the mailbox. It is also what allows the letter to be heard arriving.
  const mailbox = $("mailbox");
  let letterOut = false, deliver;
  const collected = new Promise((resolve) => { deliver = resolve; });

  function hurry(animation) {
    // Skip any pause still to come, then speed up: quickly to the seal, a little calmer from there.
    const { delay } = animation.effect.getTiming();
    if ((animation.currentTime || 0) < delay) animation.currentTime = delay;
    animation.playbackRate = arriving ? 5 : 1.7;
  }

  function play(el, frames, duration, easing = "ease-in-out", delay = 0) {
    const animation = el.animate(frames, { duration, easing, delay, fill: "both" });
    active.add(animation);
    if (rushing) hurry(animation);
    return animation.finished.finally(() => active.delete(animation));
  }

  // The envelope waits for a tap. Tapping before it has settled hurries it along and opens it.
  function forceOpen() {
    if (!letterOut) return deliver();
    openIt();
    if (rushing || mail.classList.contains("waiting")) return;
    rushing = true;
    active.forEach(hurry);
  }

  // ---------- Paper sound ----------
  const Sound = window.AudioContext || window.webkitAudioContext;
  const sound = Sound && new Sound();
  const clips = {}; // "delivery" plays while the letter arrives, "paper" while it opens.
  if (sound) {
    ["delivery", "paper"].forEach((name) => fetch($(name).href).then((reply) => reply.arrayBuffer())
      .then((data) => sound.decodeAudioData(data, (decoded) => { clips[name] = decoded; }, () => {})).catch(() => {}));
  }

  function wakeSound() {
    if (sound && sound.state !== "running") sound.resume().catch(() => {});
  }

  function rustle(volume, speed, name = "paper") {
    if (!clips[name] || sound.state !== "running" || document.hidden) return;
    const source = sound.createBufferSource(), gain = sound.createGain();
    source.buffer = clips[name];
    source.playbackRate.value = speed;
    gain.gain.value = volume;
    source.connect(gain).connect(sound.destination);
    source.start();
  }

  // For the arrival: skipped when a tap has already hurried the envelope past this moment.
  const rustleLater = (ms) => setTimeout(() => { if (!rushing) rustle(0.7, 1, "delivery"); }, ms);

  ["click", "touchend", "keydown"].forEach((type) => document.addEventListener(type, wakeSound));

  function showCard() {
    address.hidden = true;
    envelope.concat(seal).forEach((el) => { el.style.display = "none"; });
    card.classList.add("out", "front");
  }

  async function run() {
    // Wait for the artwork (up to 8 seconds) so the card never comes out blank.
    const within = (ms, promise) => Promise.race([promise, new Promise((done) => setTimeout(done, ms))]);
    const artwork = within(8000, $("art").decode().catch(() => {}));
    await collected;

    // The door drops open while the sound wakes up.
    mailbox.classList.add("opened");
    await Promise.all([
      artwork,
      play($("door"), [{ transform: "scaleY(1)" }, { transform: "scaleY(-.32)" }], 380, "ease-in"),
      sound && within(600, sound.resume().catch(() => {})),
    ]);
    letterOut = true;
    mailbox.classList.add("sent");
    mail.classList.add("ready");

    // 1. The letter flies out of the mailbox, with the address facing up.
    // One crackle as it leaves and one as it lands.
    [0, 1800].forEach(rustleLater);
    play(mailbox, [{ transform: "none", opacity: 1 }, { transform: "translateY(110vh)", opacity: 1 }], 900, "ease-in", 450)
      .then(() => { mailbox.hidden = true; });
    await play(mail, [
      { transform: "translate(0, 8vh) rotate(-5deg) scale(.2)", easing: "ease-out" },
      { transform: "translate(-16vw, -24vh) rotate(-20deg) scale(.42)", offset: 0.3, easing: "ease-in-out" },
      { transform: "translate(14vw, -12vh) rotate(14deg) scale(.72)", offset: 0.62, easing: "ease-in-out" },
      { transform: "translate(0, 0) rotate(-5deg) scale(1.04)", offset: 0.88, easing: "ease-in-out" },
      { transform: "translate(0, 0) rotate(-2deg) scale(1)" },
    ], 2100);

    // 2. It turns over to show the seal.
    await play(mail, [
      { transform: "perspective(1400px) rotate(-2deg) rotateY(0deg)" },
      { transform: "perspective(1400px) rotate(-1deg) rotateY(90deg)" },
    ], 380, "ease-in", 800);
    address.hidden = true;
    await play(mail, [
      { transform: "perspective(1400px) rotate(-1deg) rotateY(-90deg)" },
      { transform: "perspective(1400px) rotate(0deg) rotateY(0deg)" },
    ], 420, "ease-out");
    arriving = false;
    mail.classList.add("waiting");
    await tapped;
    mail.classList.remove("waiting");

    // 3. The seal comes off and the flap opens.
    await play(seal, [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(1.2)", opacity: 1, offset: 0.4 },
      { transform: "scale(0.6) rotate(25deg)", opacity: 0 },
    ], 450);
    rustle(0.7, 0.95);
    await play(flap, [
      { transform: "perspective(1200px) rotateX(0deg)" },
      { transform: "perspective(1200px) rotateX(90deg)" },
    ], 380, "ease-in");
    flap.classList.add("open");
    await play(flap, [
      { transform: "perspective(1200px) rotateX(90deg)" },
      { transform: "perspective(1200px) rotateX(180deg)" },
    ], 420, "ease-out");

    // 4. The card slides up while the envelope sinks. All positions are measured from the screen centre.
    // A tall card is longer than the envelope, so whatever would poke out below is clipped away.
    const w = envelope[0].offsetWidth, h = envelope[0].offsetHeight, H = card.offsetHeight;
    const k = (w * 0.9) / card.offsetWidth, tall = H * k;
    const sink = Math.min(tall / 2 + 6, innerHeight / 2 - 50) + h / 2;
    const from = -h / 2 + h * 0.05 + tall / 2, to = sink - h / 2 - tall / 2 - 6;
    const clip = (y, env) => `inset(-300px -300px ${(y + tall / 2 - (env + h / 2 - 8)) / k}px -300px)`;
    const move = "cubic-bezier(.4,0,.2,1)", lifted = `translateY(${to}px) scale(${k})`;
    card.classList.add("out");
    envelope.forEach((el) => play(el, [{ translate: "0 0" }, { translate: `0 ${sink}px` }], 1400, move));
    await play(card, [
      { transform: `translateY(${from}px) scale(${k})`, clipPath: clip(from, 0) },
      { transform: lifted, clipPath: clip(to, sink) },
    ], 1400, move);

    // 5. The card grows to fill the screen and the envelope falls away.
    card.classList.add("front");
    envelope.forEach((el) => play(el, [{ translate: `0 ${sink}px` }, { translate: "0 160vh" }], 900, "ease-in"));
    await play(card, [
      { transform: lifted, clipPath: "inset(-300px)" },
      { transform: "translateY(0px) scale(1)", clipPath: "inset(-300px)" },
    ], 1100, "cubic-bezier(.3,0,.15,1)");
  }

  // ---------- Flashing lights ----------
  // These positions match the bulbs and lanterns drawn in card.webp and card-portrait.webp.
  const BULBS = ["#ffc928", "#ff4f5e", "#2fcf93", "#ffc928", "#ff8a2b"];

  function stringOf(points, sag, n) {
    return points.slice(1).flatMap(([x2, y2], k) => {
      const [x1, y1] = points[k], cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag * 2;
      return range(n - 1).map((j) => {
        const i = j + 1, t = i / n, at = (a, c, b) => (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b;
        const x = at(x1, cx, x2), y = at(y1, cy, y2) + 13, color = BULBS[(i + k) % 5];
        return `<ellipse cx="${x}" cy="${y}" rx="7.500" ry="10" fill="#6d4a32" opacity=".75"/>
          <g class="lit" style="animation-delay:${((i + k) % 2) * -0.65}s"><circle cx="${x}" cy="${y}" r="30" fill="${color}" opacity=".28"/><circle cx="${x}" cy="${y}" r="17" fill="${color}" opacity=".45"/><ellipse cx="${x}" cy="${y}" rx="8.500" ry="11" fill="${color}"/><ellipse cx="${x}" cy="${y}" rx="3.500" ry="5.500" fill="#fff"/></g>`;
      });
    }).join("");
  }

  function lantern(x, y, s, late) {
    const dot = (r, deg, size, delay) => {
      const a = (deg * Math.PI) / 180;
      return `<circle class="chase" style="animation-delay:${delay}s" cx="${x + r * s * Math.cos(a)}" cy="${y + r * s * Math.sin(a)}" r="${size * s}" fill="#fffbe0" stroke="#ffc928" stroke-width="${5 * s}"/>`;
    };
    return `<circle class="halo" style="animation-delay:${late}s" cx="${x}" cy="${y}" r="${175 * s}" fill="url(#lantern-glow)"/>` +
      range(24).map((i) => dot(110, i * 15 - 90, 8, (i % 8) * 0.2 - 1.6)).join("") +
      range(5).flatMap((i) => range(3).map((r) => dot(38 + r * 20, -90 + i * 72, 5, r * 0.25 - 1.6))).join("");
  }

  function lamps(shape, box, inner) {
    return `<svg class="lamps ${shape}" viewBox="${box}"><defs><radialGradient id="lantern-glow"><stop offset="0" stop-color="#ffd84d" stop-opacity=".75"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient></defs>${inner}</svg>`;
  }

  $("lights").innerHTML =
    lamps("wide", "0 0 1536 1024", stringOf([[-10, 12], [380, 4], [768, 4], [1156, 4], [1546, 12]], 22, 7) + lantern(125, 200, 0.88, 0) + lantern(1411, 200, 0.88, -1.1)) +
    lamps("tall", "0 0 1080 1700", stringOf([[-10, 30], [360, 18], [720, 18], [1090, 30]], 42, 7) + lantern(160, 225, 1.05, 0) + lantern(920, 225, 1.05, -1.1));

  const wire = [[-10, 20], [240, 8], [490, 20]];
  $("garland").innerHTML = `<svg viewBox="0 0 480 90"><path fill="none" stroke="#0a2418" stroke-width="3" d="M-10 20Q115 74 240 8Q365 74 490 20"/>${stringOf(wire, 30, 8)}</svg>`;

  // ---------- The card follows a finger or the mouse ----------
  let hold = null, dragged = false;

  function lean(event) {
    if (!opened) return;
    const box = card.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const py = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
    const dx = hold ? (event.clientX - hold.x) * 0.45 : 0, dy = hold ? (event.clientY - hold.y) * 0.45 : 0;
    if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 12) dragged = true;
    clearInterval(nudge);
    tilt.classList.add("held");
    tilt.style.setProperty("--sx", `${px * 100}%`);
    tilt.style.setProperty("--sy", `${py * 100}%`);
    tilt.style.transform = `perspective(1000px) translate(${dx}px, ${dy}px) rotateY(${(px - 0.5) * 24}deg) rotateX(${(0.5 - py) * 20}deg) scale(${hold ? 0.97 : 1})`;
  }

  function release() {
    hold = null;
    tilt.classList.remove("held");
    tilt.style.transform = "";
    if (opened && wishes.hidden) invite();
  }

  document.addEventListener("pointerdown", (event) => { hold = { x: event.clientX, y: event.clientY }; dragged = false; lean(event); });
  document.addEventListener("pointermove", (event) => { if (hold || event.pointerType === "mouse") lean(event); });
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  document.documentElement.addEventListener("pointerleave", release);

  // ---------- Wishes: tap anywhere on the open card ----------
  // Edit these to change the messages. They show in order, one per tap.
  const WISHES = [
    "May your home be full of laughter, good food and the people you love.",
    "May your family stay healthy, safe and close, wherever each of you may be.",
    "May the worries you carried this year feel lighter tonight.",
    "May your Noche Buena table always have room for one more.",
    "May the new year bring your family good news and many reasons to celebrate.",
    "Thank you for being part of our lives. Maligayang Pasko, from our family to yours!",
  ];
  const wishes = $("wishes"), wish = $("wish"), greeting = $("greeting");
  let turn = 0, opened = false, jumping = false, nudge;

  // Each letter is its own element so the greeting can land letter by letter.
  greeting.innerHTML = "Merry Christmas".split(" ").map((word) =>
    `<span class="word" aria-hidden="true">${[...word].map((c) => `<span class="letter">${c}</span>`).join("")}</span>`).join(" ");

  // Phones set to larger text make the lettering wider than planned, so measure it and shrink it to fit.
  function fit() {
    [document.querySelector(".got-mail"), greeting].forEach((el) => {
      el.style.setProperty("--fit", 1);
      const width = el.offsetWidth;
      if (width) el.style.setProperty("--fit", Math.min(1, (innerWidth * 0.88) / width));
    });
  }
  fit();
  document.fonts.ready.then(fit);
  document.fonts.addEventListener?.("loadingdone", fit);
  addEventListener("resize", fit);

  // A small wiggle every few seconds invites a tap, without any label.
  function invite() {
    opened = true;
    rushing = false;
    clearInterval(nudge);
    nudge = setInterval(() => card.animate([
      { transform: "none" }, { transform: "rotate(-1.2deg) scale(1.012)" }, { transform: "rotate(1.2deg) scale(1.012)" },
      { transform: "rotate(-.6deg)" }, { transform: "none" },
    ], { duration: 800, easing: "ease-in-out" }), 3500);
  }

  function nextWish(x = innerWidth / 2, y = innerHeight * 0.75) {
    if (!opened) return forceOpen();
    if (jumping) return;
    clearInterval(nudge);
    if (turn === WISHES.length) {
      turn = 0;
      wishes.hidden = true;
      invite();
      return;
    }
    const first = turn === 0;
    wishes.hidden = false;
    if (first) {
      fit();
      play(wishes, [{ opacity: 0 }, { opacity: 1 }], 500);
      greeting.querySelectorAll(".letter").forEach((el, i) => play(el, [
        { opacity: 0, transform: "translateY(26px) scale(.7)" },
        { opacity: 1, transform: "translateY(-5px) scale(1.06)", offset: 0.65 },
        { opacity: 1, transform: "none" },
      ], 650, "ease-out", 200 + i * 65));
    }
    wish.textContent = WISHES[turn];
    play(wish, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], 600, "ease-out", first ? 1400 : 0);
    turn += 1;
    if (first) drift();
    pop(first ? 26 : 16, x, y);
  }

  document.addEventListener("click", async (event) => {
    if (dragged) { dragged = false; return; } // They were moving the card, not tapping it.
    if (opened && wishes.hidden && !jumping) {
      jumping = true;
      clearInterval(nudge);
      const side = event.clientX < innerWidth / 2 ? -1 : 1;
      await card.animate([
        { transform: "none" }, { transform: `translateY(-26px) rotate(${side * 5}deg) scale(1.04)`, offset: 0.35 },
        { transform: `translateY(6px) rotate(${side * -2.5}deg) scale(.98)`, offset: 0.7 }, { transform: "none" },
      ], { duration: 650, easing: "ease-in-out" }).finished;
      jumping = false;
    }
    nextWish(event.clientX, event.clientY);
  });
  document.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && !event.repeat) nextWish();
  });

  // ---------- Stars: a small pop where the person tapped, and a few that drift down ----------
  const COLORS = ["#e9a92f", "#e0356f", "#27a57f", "#c3222e"];

  function pop(count, fromX, fromY) {
    const reach = Math.min(innerHeight * 0.34, 300);
    for (let i = 0; i < count; i++) {
      const bit = document.createElement("i");
      const size = 9 + Math.random() * 11;
      const angle = Math.PI * (1.08 + (0.84 * (i + Math.random())) / count), far = reach * (0.45 + Math.random() * 0.55);
      const x = Math.cos(angle) * far, y = Math.sin(angle) * far;
      bit.style.cssText = `left:${fromX - size / 2}px;top:${fromY - size / 2}px;width:${size}px;height:${size}px;background:${COLORS[i % 4]}`;
      $("drift").append(bit);
      play(bit, [
        { transform: "translate(0, 0) scale(.3)", opacity: 1, easing: "cubic-bezier(.1,.7,.3,1)" },
        { transform: `translate(${x}px, ${y}px) rotate(120deg)`, opacity: 1, offset: 0.5, easing: "ease-in" },
        { transform: `translate(${x * 1.15}px, ${y + 70}px) rotate(200deg)`, opacity: 0 },
      ], 1500 + Math.random() * 500).then(() => bit.remove());
    }
  }

  function drift() {
    for (let i = 0; i < 18; i++) {
      const bit = document.createElement("i");
      const size = 8 + Math.random() * 8;
      bit.style.cssText = `left:${2 + i * 5.4 + Math.random() * 3}%;width:${size}px;height:${size}px;background:${COLORS[i % 4]}`;
      $("drift").append(bit);
      play(bit, [
        { transform: "translateY(-5vh) rotate(0deg)", opacity: 0 },
        { opacity: 0.7, offset: 0.15 },
        { opacity: 0.7, offset: 0.7 },
        { transform: "translateY(100vh) rotate(120deg)", opacity: 0 },
      ], 7000 + Math.random() * 4000, "linear", Math.random() * 2500).then(() => bit.remove());
    }
  }

  // ---------- Music ----------
  // Browsers block sound until the person taps, so the tap that opens the envelope starts it (not the one on the mailbox).
  const music = $("music");
  let started = false;

  function startMusic() {
    if (started || !letterOut) return;
    music.volume = 0.6;
    music.play().then(() => { started = true; }).catch(() => {});
  }

  ["click", "touchend", "keydown"].forEach((type) => document.addEventListener(type, startMusic));

  // Stop when they leave the page or lock the phone, and carry on when they come back.
  document.addEventListener("visibilitychange", () => {
    if (!started) return;
    if (document.hidden) music.pause(); else music.play().catch(() => {});
  });

  run().catch(() => { mail.classList.add("ready"); mailbox.hidden = true; letterOut = true; showCard(); }).then(invite);
})();
