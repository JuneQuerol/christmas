(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const mail = $("mail"), flap = $("flap"), card = $("card"), seal = $("seal"), address = $("address");
  const envelope = [...mail.querySelectorAll(".part")].filter((el) => el !== address);

  function play(el, frames, duration, easing = "ease-in-out", delay = 0) {
    return el.animate(frames, { duration, easing, delay, fill: "both" }).finished;
  }

  function showCard() {
    address.hidden = true;
    card.classList.add("out", "front");
  }

  async function run() {
    // Wait for the artwork (up to 8 seconds) so the card never comes out blank.
    await Promise.race([card.decode().catch(() => {}), new Promise((done) => setTimeout(done, 8000))]);
    mail.classList.add("ready");

    // 1. The envelope drops in with the address facing up.
    await play(mail, [
      { transform: "translate(35vw, -120vh) rotate(24deg)", easing: "cubic-bezier(.2,.7,.3,1)" },
      { transform: "translate(0, 0) rotate(-5deg)", offset: 0.75, easing: "ease-in-out" },
      { transform: "translate(0, 0) rotate(-2deg)" },
    ], 1500);

    // 2. It turns over to show the seal.
    await play(mail, [
      { transform: "perspective(1400px) rotate(-2deg) rotateY(0deg)" },
      { transform: "perspective(1400px) rotate(-1deg) rotateY(90deg)" },
    ], 380, "ease-in", 1200);
    address.hidden = true;
    await play(mail, [
      { transform: "perspective(1400px) rotate(-1deg) rotateY(-90deg)" },
      { transform: "perspective(1400px) rotate(0deg) rotateY(0deg)" },
    ], 420, "ease-out");

    // 3. The seal comes off and the flap opens.
    await play(seal, [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(1.2)", opacity: 1, offset: 0.4 },
      { transform: "scale(0.6) rotate(25deg)", opacity: 0 },
    ], 550, "ease-in-out", 700);
    await play(flap, [
      { transform: "perspective(1200px) rotateX(0deg)" },
      { transform: "perspective(1200px) rotateX(90deg)" },
    ], 380, "ease-in");
    flap.classList.add("open");
    await play(flap, [
      { transform: "perspective(1200px) rotateX(90deg)" },
      { transform: "perspective(1200px) rotateX(180deg)" },
    ], 420, "ease-out");

    // 4. The card slides up while the envelope sinks, so both stay on screen.
    // It is laid out at full size and shrunk to fit the envelope, so it ends up sharp.
    const pocket = envelope[0];
    const w = pocket.offsetWidth, h = pocket.offsetHeight;
    const small = `scale(${Math.min((w * 0.93) / card.offsetWidth, (h * 0.95) / card.offsetHeight)})`;
    const lifted = `translateY(${-h * 0.46}px) ${small}`;
    card.classList.add("out");
    envelope.forEach((el) => play(el, [{ translate: "0 0" }, { translate: `0 ${h * 0.54}px` }], 1300, "cubic-bezier(.4,0,.2,1)"));
    await play(card, [{ transform: `translateY(0px) ${small}` }, { transform: lifted }], 1300, "cubic-bezier(.4,0,.2,1)");

    // 5. The card grows to fill the screen and the envelope falls away.
    card.classList.add("front");
    envelope.forEach((el) => play(el, [{ translate: `0 ${h * 0.54}px` }, { translate: "0 160vh" }], 1000, "ease-in"));
    await play(card, [{ transform: lifted }, { transform: "translateY(0px) scale(1)" }], 1300, "cubic-bezier(.3,0,.15,1)");
  }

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
  let turn = 0, opened = false, nudge;

  // Each letter is its own element so the greeting can land letter by letter.
  greeting.innerHTML = "Merry Christmas".split(" ").map((word) =>
    `<span class="word" aria-hidden="true">${[...word].map((c) => `<span class="letter">${c}</span>`).join("")}</span>`).join(" ");

  // A small wiggle every few seconds invites a tap, without any label.
  function invite() {
    opened = true;
    clearInterval(nudge);
    nudge = setInterval(() => card.animate([
      { transform: "none" }, { transform: "rotate(-1.2deg) scale(1.012)" }, { transform: "rotate(1.2deg) scale(1.012)" },
      { transform: "rotate(-.6deg)" }, { transform: "none" },
    ], { duration: 800, easing: "ease-in-out" }), 3500);
  }

  function nextWish(x = innerWidth / 2, y = innerHeight * 0.75) {
    if (!opened) return;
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

  document.addEventListener("click", (event) => nextWish(event.clientX, event.clientY));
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
  // Browsers block sound until the person taps, so try right away and again on each tap until it plays.
  const music = $("music");
  let started = false;

  function startMusic() {
    if (started) return;
    music.volume = 0.6;
    music.play().then(() => { started = true; }).catch(() => {});
  }

  startMusic();
  ["click", "touchend", "keydown"].forEach((type) => document.addEventListener(type, startMusic));

  // Stop when they leave the page or lock the phone, and carry on when they come back.
  document.addEventListener("visibilitychange", () => {
    if (!started) return;
    if (document.hidden) music.pause(); else music.play().catch(() => {});
  });

  run().catch(() => { mail.classList.add("ready"); showCard(); }).then(invite);
})();
