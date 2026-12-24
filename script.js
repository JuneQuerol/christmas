(() => {
  "use strict";

  const PAPERS = {
    fiesta: { name: "Fiesta", a: "#e5266e", b: "#ffc928", c: "#19b37a" },
    capiz: { name: "Capiz", a: "#f5efdc", b: "#8fd3e8", c: "#ffc928" },
    mango: { name: "Mango", a: "#ff8a1f", b: "#fff0a8", c: "#e5266e" },
    sampaguita: { name: "Sampaguita", a: "#19b37a", b: "#f5f2ff", c: "#ffc928" },
  };
  const PATTERNS = { burst: "Burst", spin: "Spin", steady: "Steady" };
  const STORE = "christmas-street";
  const MAX = 12;

  const $ = (id) => document.getElementById(id);
  const point = (radius, degrees) => {
    const r = (degrees * Math.PI) / 180;
    return [+(radius * Math.cos(r)).toFixed(1), +(radius * Math.sin(r)).toFixed(1)];
  };
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // ---------- Lantern drawing ----------
  function facets(R, light, dark) {
    const r = R * 0.382;
    return range(5).map((i) => {
      const deg = -90 + i * 72;
      const tip = point(R, deg);
      return `<path class="${light}" d="M0 0L${point(r, deg - 36)}L${tip}Z"/>` +
             `<path class="${dark}" d="M0 0L${tip}L${point(r, deg + 36)}Z"/>`;
    }).join("");
  }

  function tail(x, y, colors) {
    const strips = range(7).map((i) => {
      const spread = (i - 3) * 9;
      const length = 150 - Math.abs(i - 3) * 12;
      return `<path class="strip" stroke="${colors[i % 3]}" d="M${x} ${y + 14}Q${x + spread} ${y + 50} ${x + spread} ${y + length}"/>`;
    }).join("");
    return `${strips}<circle class="heart" cx="${x}" cy="${y + 12}" r="15"/>`;
  }

  function parol(design, on, label) {
    const { a, b, c, name } = PAPERS[design.paper];
    const scallops = range(30).map((i) => {
      const [x, y] = point(212, i * 12);
      return `<circle class="scallop" cx="${x}" cy="${y}" r="13"/>`;
    }).join("");
    const petals = range(10).map((i) => {
      const [x, y] = point(34, i * 36);
      return `<circle class="petal" cx="${x}" cy="${y}" r="13"/>`;
    }).join("");
    // Ten arms of bulbs: long ones run to the star's tips, short ones fill the gaps.
    const bulbs = range(10).map((arm) =>
      range(5).map((ring) => {
        const [x, y] = point(66 + ring * 29, -90 + arm * 36);
        return `<circle class="bulb" style="--arm:${arm};--ring:${ring}" cx="${x}" cy="${y}" r="${5.5 - ring * 0.4}"/>`;
      }).join("")
    ).join("");
    const [lx, ly] = point(200, 126);
    const [rx, ry] = point(200, 54);
    const text = label || `${name} parol, lights ${on ? "on" : "off"}`;

    return `<svg class="parol ${design.pattern}${on ? "" : " off"}" viewBox="-235 -290 470 670" preserveAspectRatio="xMidYMin meet" role="img" aria-label="${text}" style="--a:${a};--b:${b};--c:${c}">
      <defs><radialGradient id="halo"><stop offset="0" stop-color="#ffc928" stop-opacity="0.42"/><stop offset="1" stop-color="#ffc928" stop-opacity="0"/></radialGradient></defs>
      <circle class="halo" r="330" fill="url(#halo)"/>
      <line class="cord" x1="0" y1="-290" x2="0" y2="-205"/>
      <g class="paper">
        ${scallops}<circle class="ring" r="200"/>
        ${tail(lx, ly, [a, b, c])}${tail(rx, ry, [a, b, c])}
        ${facets(200, "facet-a", "facet-b")}
        ${petals}<circle class="heart" r="26"/>
      </g>
      ${bulbs}
    </svg>`;
  }

  // ---------- Workshop ----------
  const current = { paper: "fiesta", pattern: "burst" };
  let on = true;

  function draw() {
    $("stage").innerHTML = parol(current, on);
    $("power").textContent = on ? "Turn lights off" : "Turn lights on";
  }

  function choice(group, value, label, swatch = "") {
    const checked = current[group] === value ? " checked" : "";
    return `<label class="choice"><input type="radio" name="${group}" value="${value}"${checked}><span>${swatch}${label}</span></label>`;
  }

  $("papers").innerHTML = Object.entries(PAPERS).map(([key, p]) =>
    choice("paper", key, p.name,
      `<svg class="swatch" viewBox="0 0 26 18" aria-hidden="true"><path fill="${p.a}" d="M0 0h10v18H0z"/><path fill="${p.b}" d="M10 0h8v18h-8z"/><path fill="${p.c}" d="M18 0h8v18h-8z"/></svg>`)
  ).join("");
  $("patterns").innerHTML = Object.entries(PATTERNS).map(([key, name]) => choice("pattern", key, name)).join("");

  $("controls").addEventListener("change", (event) => {
    current[event.target.name] = event.target.value;
    if (event.target.name === "pattern") on = true;
    draw();
  });
  $("controls").addEventListener("submit", (event) => event.preventDefault());
  $("power").addEventListener("click", () => { on = !on; draw(); });

  // ---------- Street ----------
  function load() {
    const starter = [
      { paper: "mango", pattern: "steady" },
      { paper: "fiesta", pattern: "steady" },
      { paper: "sampaguita", pattern: "steady" },
      { paper: "capiz", pattern: "steady" },
      { paper: "fiesta", pattern: "steady" },
    ];
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      if (!Array.isArray(saved)) return starter;
      return saved
        .filter((d) => d && Object.hasOwn(PAPERS, d.paper) && Object.hasOwn(PATTERNS, d.pattern))
        .slice(0, MAX);
    } catch {
      return starter;
    }
  }

  let street = load();

  function drawStreet() {
    $("empty").hidden = street.length > 0;
    $("wire").innerHTML = street.map((d, i) => {
      const name = PAPERS[d.paper].name;
      return `<li>${parol(d, true, `${name} parol`)}<button type="button" class="take-down" data-index="${i}" aria-label="Take down ${name} parol ${i + 1}">Take down</button></li>`;
    }).join("");
  }

  function saveStreet() {
    try { localStorage.setItem(STORE, JSON.stringify(street)); } catch { /* Storage is blocked: the street lasts until reload. */ }
    drawStreet();
  }

  $("hang").addEventListener("click", () => {
    if (street.length >= MAX) {
      $("status").textContent = `The street holds ${MAX} parols. Take one down to make room.`;
      return;
    }
    street.push({ ...current });
    saveStreet();
    $("status").textContent = `${PAPERS[current.paper].name} parol hung. Your street has ${street.length}.`;
  });

  $("wire").addEventListener("click", (event) => {
    const button = event.target.closest(".take-down");
    if (!button) return;
    const index = Number(button.dataset.index);
    street.splice(index, 1);
    saveStreet();
    const buttons = $("wire").querySelectorAll(".take-down");
    (buttons[Math.min(index, buttons.length - 1)] || $("hang")).focus();
  });

  // ---------- Countdown to Noche Buena (midnight on Christmas Eve, visitor's time) ----------
  function countdown() {
    const now = new Date();
    if (now.getMonth() === 11 && now.getDate() === 25) {
      $("countdown").textContent = "It's Christmas Day. Maligayang Pasko!";
      return;
    }
    let target = new Date(now.getFullYear(), 11, 25);
    if (now > target) target = new Date(now.getFullYear() + 1, 11, 25);
    const minutes = Math.ceil((target - now) / 60000);
    const parts = [
      [Math.floor(minutes / 1440), "day"],
      [Math.floor(minutes / 60) % 24, "hour"],
      [minutes % 60, "minute"],
    ].filter(([n]) => n > 0).map(([n, unit]) => `${n} ${unit}${n === 1 ? "" : "s"}`);
    $("countdown").textContent = `${parts.join(", ")} until Noche Buena, the midnight feast`;
  }

  // ---------- Step diagrams ----------
  function diagram(step) {
    const tips = (dx, dy) => range(5).map((i) => {
      const [x, y] = point(80, -90 + i * 72);
      return [x + dx, y + dy];
    });
    const star = (cls, dx, dy) => {
      const t = tips(dx, dy);
      return `<path class="${cls}" fill="none" stroke-width="5" stroke-linejoin="round" d="M${[0, 2, 4, 1, 3].map((i) => t[i]).join("L")}Z"/>`;
    };
    const ties = tips(0, 0).map(([x, y]) => `<circle class="new" fill="none" stroke-width="4" cx="${x}" cy="${y}" r="8"/>`).join("");
    const spacers = range(5).map((i) => {
      const [x, y] = point(30.6, -54 + i * 72);
      return `<path class="new" stroke-width="7" stroke-linecap="round" d="M${x} ${y}l14 -12"/>`;
    }).join("");
    const cover = facets(80, "sheet", "sheet-dark");
    const tassels = [54, 126].map((deg) => {
      const [x, y] = point(80, deg);
      return [-8, 0, 8].map((d) => `<path class="new" fill="none" stroke-width="5" stroke-linecap="round" d="M${x} ${y}q${d} 12 ${d} 38"/>`).join("");
    }).join("");

    const art = [
      star("front", 0, 0),
      star("back", 6, -5) + star("front", 0, 0) + ties,
      star("back", 14, -12) + star("front", 0, 0) + spacers,
      cover + star("front", 0, 0),
      tassels + cover + star("front", 0, 0),
    ][step];
    return `<svg class="diagram" viewBox="-95 -100 195 215" aria-hidden="true">${art}</svg>`;
  }
  $("steps").querySelectorAll("li").forEach((li, i) => li.insertAdjacentHTML("afterbegin", diagram(i)));

  draw();
  drawStreet();
  countdown();
  setInterval(countdown, 10000);
})();
