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

  // ---------- The wishing star ----------
  // Edit these to change the messages. They show in order, one per tap.
  const WISHES = [
    "May your home be full of laughter, good food and the people you love.",
    "May your family stay healthy, safe and close, wherever each of you may be.",
    "May the worries you carried this year feel lighter tonight.",
    "May your Noche Buena table always have room for one more.",
    "May the new year bring your family good news and many reasons to celebrate.",
    "Thank you for being part of our lives. Maligayang Pasko, from our family to yours!",
  ];
  const star = $("star"), label = $("star-label"), wishes = $("wishes"), wish = $("wish"), greeting = $("greeting");
  let turn = 0;

  // Each letter is its own element so the greeting can land letter by letter.
  greeting.innerHTML = "Merry Christmas".split(" ").map((word) =>
    `<span class="word" aria-hidden="true">${[...word].map((c) => `<span class="letter">${c}</span>`).join("")}</span>`).join(" ");

  function offerStar() {
    star.hidden = false;
    play(star, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], 700, "ease-out");
  }

  function nextWish() {
    if (star.hidden) return;
    if (turn === WISHES.length) {
      turn = 0;
      wishes.hidden = true;
      label.textContent = "Tap the star";
      return;
    }
    const first = turn === 0;
    wishes.hidden = false;
    if (first) {
      play(wishes, [{ opacity: 0 }, { opacity: 1 }], 900);
      greeting.querySelectorAll(".letter").forEach((el, i) => play(el, [
        { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "none" },
      ], 900, "ease-out", 300 + i * 80));
    }
    wish.textContent = WISHES[turn];
    play(wish, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], 600, "ease-out", first ? 2000 : 0);
    turn += 1;
    label.textContent = turn === WISHES.length ? "Back to our card" : "Tap for another wish";
    if (first) drift();
  }

  star.addEventListener("click", nextWish);
  wishes.addEventListener("click", nextWish);
  card.addEventListener("click", nextWish);

  // ---------- A few slow falling stars ----------
  function drift() {
    for (let i = 0; i < 12; i++) {
      const bit = document.createElement("i");
      const size = 8 + Math.random() * 8;
      bit.style.cssText = `left:${4 + i * 8 + Math.random() * 4}%;width:${size}px;height:${size}px`;
      $("drift").append(bit);
      play(bit, [
        { transform: "translateY(-5vh) rotate(0deg)", opacity: 0 },
        { opacity: 0.7, offset: 0.15 },
        { opacity: 0.7, offset: 0.7 },
        { transform: "translateY(100vh) rotate(120deg)", opacity: 0 },
      ], 7000 + Math.random() * 4000, "linear", Math.random() * 2500).then(() => bit.remove());
    }
  }

  run().catch(() => { mail.classList.add("ready"); showCard(); }).then(offerStar);
})();
