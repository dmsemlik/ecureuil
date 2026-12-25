(function () {
  "use strict";

  const AVATARS = [
    { id: "ufo", icon: "🛸", name: "Yıldız Gemisi", color: "#22d3ee" },
    { id: "rocket", icon: "🚀", name: "Hiper Roket", color: "#fbbf24" },
    { id: "mech", icon: "🤖", name: "Siber Robot", color: "#a855f7" },
    { id: "ninja", icon: "🥷", name: "Gölge Ninja", color: "#f43f5e" },
    { id: "knight", icon: "⚔️", name: "Zindan Şövalyesi", color: "#34d399" },
    { id: "dragon", icon: "🐉", name: "Ateş Ejderi", color: "#fb923c" },
    { id: "alien", icon: "👾", name: "8-Bit İstila", color: "#38bdf8" },
    { id: "racer", icon: "🏎️", name: "Turbo Pilot", color: "#ec4899" }
  ];

  const DIFFS = {
    easy: { id: "easy", label: "Kolay", speedMult: 0.78, scoreMult: 0.85, bonusHp: 1, color: "#34d399" },
    normal: { id: "normal", label: "Normal", speedMult: 1.0, scoreMult: 1.0, bonusHp: 0, color: "#38bdf8" },
    hard: { id: "hard", label: "Efsanevi", speedMult: 1.32, scoreMult: 1.5, bonusHp: 0, color: "#f43f5e" }
  };

  const STAGES = [
    { id: 1, name: "Bölüm 1 · Neon Üs", bg: "#050816", accent: "#22d3ee", density: 1.0 },
    { id: 2, name: "Bölüm 2 · Plazma Çekirdek", bg: "#120720", accent: "#c084fc", density: 1.25 },
    { id: 3, name: "Bölüm 3 · Kızıl Galaksi", bg: "#1a0710", accent: "#fb7185", density: 1.5 }
  ];

  function getParam(k) {
    try { return new URLSearchParams(window.location.search).get(k); } catch (e) { return null; }
  }

  function getConfig() {
    const diffKey = getParam("diff") || localStorage.getItem("ec_arcade_diff") || "normal";
    const stageNum = parseInt(getParam("stage") || localStorage.getItem("ec_arcade_stage") || "1", 10);
    const avatarId = getParam("avatar") || localStorage.getItem("ec_arcade_avatar") || "ufo";
    const diff = DIFFS[diffKey] || DIFFS.normal;
    const stage = STAGES.find(s => s.id === stageNum) || STAGES[0];
    const avatar = AVATARS.find(a => a.id === avatarId) || AVATARS[0];
    return { diff, stage, avatar, AVATARS, DIFFS, STAGES };
  }

  function setConfig(patch) {
    if (patch.diff && DIFFS[patch.diff]) localStorage.setItem("ec_arcade_diff", patch.diff);
    if (patch.stage && STAGES.some(s => s.id === Number(patch.stage))) localStorage.setItem("ec_arcade_stage", String(patch.stage));
    if (patch.avatar && AVATARS.some(a => a.id === patch.avatar)) localStorage.setItem("ec_arcade_avatar", patch.avatar);
  }

  // Gamepad API -> Keyboard bridge (works in hub AND standalone games)
  let gpPrev = {};
  function pollGamepad() {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && pads[0];
      if (gp) {
        const axX = gp.axes[0] || 0, axY = gp.axes[1] || 0;
        const map = {
          ArrowLeft: axX < -0.45 || (gp.buttons[14] && gp.buttons[14].pressed),
          ArrowRight: axX > 0.45 || (gp.buttons[15] && gp.buttons[15].pressed),
          ArrowUp: axY < -0.45 || (gp.buttons[12] && gp.buttons[12].pressed),
          ArrowDown: axY > 0.45 || (gp.buttons[13] && gp.buttons[13].pressed),
          Space: (gp.buttons[0] && gp.buttons[0].pressed) || (gp.buttons[2] && gp.buttons[2].pressed),
          Enter: gp.buttons[9] && gp.buttons[9].pressed
        };
        for (const [code, pressed] of Object.entries(map)) {
          if (pressed && !gpPrev[code]) {
            window.dispatchEvent(new KeyboardEvent("keydown", { code, key: code === "Space" ? " " : code, bubbles: true }));
          } else if (!pressed && gpPrev[code]) {
            window.dispatchEvent(new KeyboardEvent("keyup", { code, key: code === "Space" ? " " : code, bubbles: true }));
          }
          gpPrev[code] = pressed;
        }
      }
    } catch (e) {}
    requestAnimationFrame(pollGamepad);
  }
  if (typeof window !== "undefined") requestAnimationFrame(pollGamepad);

  // Standalone game enhancement: inject compact live difficulty/stage/avatar bar when inside iframe/standalone game
  function mountStandaloneBar() {
    if (typeof document === "undefined" || document.getElementById("games-grid")) return;
    const cfg = getConfig();
    const bar = document.createElement("div");
    bar.id = "ec-stage-bar";
    bar.style.cssText = "position:fixed;bottom:8px;right:8px;z-index:9999;display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(5,8,20,0.86);border:1px solid rgba(56,189,248,0.45);color:#f1f5f9;font:700 11px/1.2 ui-monospace,monospace;backdrop-filter:blur(6px);box-shadow:0 6px 20px rgba(0,0,0,0.5);pointer-events:auto;";
    bar.innerHTML = `<span title="Pilot İkonu">${cfg.avatar.icon}</span><span style="color:${cfg.diff.color}">${cfg.diff.label.toUpperCase()}</span><span style="opacity:.45">·</span><span style="color:${cfg.stage.accent}">${cfg.stage.name}</span>`;
    document.body.appendChild(bar);
    // Apply stage subtle atmosphere filter on canvas for Course 2 & 3 distinction
    if (cfg.stage.id === 2) {
      document.documentElement.style.filter = "hue-rotate(28deg) saturate(1.12)";
    } else if (cfg.stage.id === 3) {
      document.documentElement.style.filter = "hue-rotate(-26deg) contrast(1.06)";
    }
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountStandaloneBar);
    else mountStandaloneBar();
  }

  window.EC_ARCADE = { getConfig, setConfig, AVATARS, DIFFS, STAGES };
})();
