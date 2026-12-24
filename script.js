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

  run().catch(() => { mail.classList.add("ready"); showCard(); });
})();
