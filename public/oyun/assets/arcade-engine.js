// Écureuil Arcade — 14 Klasik 8-Bit Oyun Motoru (Mobil + Masaüstü)
window.ECUREUIL_ENGINES = (function () {
  function createEngines(ctx, canvas, keys, _rawSetHud, _rawSaveBest, getBest, beep, drawOverlay, restartFn) {
    const _cfg = (typeof window !== "undefined" && window.EC_ARCADE) ? window.EC_ARCADE.getConfig() : {
      diff: { id: "normal", label: "Normal", speedMult: 1, scoreMult: 1, bonusHp: 0 },
      stage: { id: 1, name: "Bölüm 1", bg: "#050816", accent: "#22d3ee", density: 1 },
      avatar: { icon: "🛸", name: "Pilot", color: "#22d3ee" }
    };
    const setHud = (txt) => _rawSetHud(`${_cfg.avatar.icon} [${_cfg.diff.label} · B${_cfg.stage.id}] ${txt}`);
    const saveBest = (id, sc) => _rawSaveBest(id, Math.round((Number(sc) || 0) * (_cfg.diff.scoreMult || 1)));

    // 7. ZOMBİ ARENA (360° Hayatta Kalma + 3 Silah + Boss)
    function arena() {
      canvas.width = 600; canvas.height = 420;
      let px = 300, py = 210, hp = 100, score = 0, wave = 1, wep = 0, cd = 0, over = false;
      let aimX = 360, aimY = 210;
      let bullets = [], enemies = [], drops = [];
      const WEPS = [
        { name: "Tabanca", cd: 12, count: 1, spread: 0.05, spd: 8, dmg: 1, col: "#00f5d4" },
        { name: "Pompalı", cd: 26, count: 5, spread: 0.35, spd: 7, dmg: 1, col: "#ffd166" },
        { name: "Plazma", cd: 6, count: 1, spread: 0.08, spd: 10, dmg: 1, col: "#ff4d6d" }
      ];
      function spawnWave(w) {
        const n = w % 3 === 0 ? 4 : 5 + w * 2;
        for (let i = 0; i < n; i++) {
          const ang = (Math.PI * 2 * i) / n;
          const boss = w % 3 === 0 && i === 0;
          enemies.push({
            x: 300 + Math.cos(ang) * 280, y: 210 + Math.sin(ang) * 200,
            hp: boss ? 16 + w * 3 : 2 + Math.floor(w / 2), maxHp: boss ? 16 + w * 3 : 2 + Math.floor(w / 2),
            spd: boss ? 1.1 : 1.3 + w * 0.12, r: boss ? 22 : 13, boss
          });
        }
      }
      spawnWave(wave);

      function shoot() {
        if (over) { restartFn(); return; }
        const w = WEPS[wep];
        if (cd > 0) return;
        cd = w.cd;
        const base = Math.atan2(aimY - py, aimX - px);
        for (let i = 0; i < w.count; i++) {
          const a = base + (Math.random() - 0.5) * w.spread;
          bullets.push({ x: px, y: py, vx: Math.cos(a) * w.spd, vy: Math.sin(a) * w.spd, dmg: w.dmg, col: w.col, life: 60 });
        }
        beep(360 + wep * 120, 0.05, "square", 0.05);
      }

      let raf;
      function loop() {
        if (!over) {
          if (keys.ArrowLeft || keys.KeyA) px -= 3.6;
          if (keys.ArrowRight || keys.KeyD) px += 3.6;
          if (keys.ArrowUp || keys.KeyW) py -= 3.6;
          if (keys.ArrowDown || keys.KeyS) py += 3.6;
          px = Math.max(18, Math.min(582, px)); py = Math.max(18, Math.min(402, py));
          if (cd > 0) cd--;
          // Auto-aim nearest enemy if Space held
          if (enemies.length) {
            let near = enemies[0], nd = 9999;
            enemies.forEach(e => { const d = Math.hypot(e.x - px, e.y - py); if (d < nd) { nd = d; near = e; } });
            if (keys.Space) { aimX = near.x; aimY = near.y; shoot(); }
          }
          bullets = bullets.filter(b => { b.x += b.vx; b.y += b.vy; b.life--; return b.life > 0; });
          enemies.forEach(e => {
            const dx = px - e.x, dy = py - e.y, d = Math.hypot(dx, dy) || 1;
            e.x += (dx / d) * e.spd; e.y += (dy / d) * e.spd;
            if (d < e.r + 14) {
              hp -= e.boss ? 0.6 : 0.35;
              if (hp <= 0) { hp = 0; over = true; saveBest("arena", score); beep(120, 0.22, "sawtooth"); }
            }
            bullets.forEach(b => {
              if (b.life > 0 && Math.hypot(b.x - e.x, b.y - e.y) < e.r + 4) {
                b.life = 0; e.hp -= b.dmg;
                if (e.hp <= 0) {
                  score += e.boss ? 500 : 60; saveBest("arena", score); beep(560, 0.05, "triangle");
                  if (Math.random() < 0.25) drops.push({ x: e.x, y: e.y, kind: Math.random() < 0.5 ? "hp" : "wep" });
                }
              }
            });
          });
          enemies = enemies.filter(e => e.hp > 0);
          drops = drops.filter(dr => {
            if (Math.hypot(dr.x - px, dr.y - py) < 22) {
              if (dr.kind === "hp") hp = Math.min(100, hp + 25);
              else wep = (wep + 1) % WEPS.length;
              beep(740, 0.07, "triangle");
              return false;
            }
            return true;
          });
          if (enemies.length === 0) { wave++; spawnWave(wave); beep(780, 0.14, "triangle"); }
        }
        ctx.fillStyle = "#0a0d18"; ctx.fillRect(0, 0, 600, 420);
        ctx.strokeStyle = "rgba(255,255,255,0.04)";
        for (let x = 0; x < 600; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 420); ctx.stroke(); }
        for (let y = 0; y < 420; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(600, y); ctx.stroke(); }
        drops.forEach(dr => {
          ctx.fillStyle = dr.kind === "hp" ? "#06d6a0" : "#ffd166";
          ctx.fillRect(dr.x - 8, dr.y - 8, 16, 16);
        });
        enemies.forEach(e => {
          ctx.fillStyle = e.boss ? "#9b5de5" : "#ff4d6d";
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#000"; ctx.fillRect(e.x - e.r, e.y - e.r - 7, e.r * 2, 4);
          ctx.fillStyle = "#06d6a0"; ctx.fillRect(e.x - e.r, e.y - e.r - 7, e.r * 2 * (e.hp / e.maxHp), 4);
        });
        bullets.forEach(b => { ctx.fillStyle = b.col; ctx.fillRect(b.x - 3, b.y - 3, 6, 6); });
        ctx.font = "24px system-ui"; ctx.textAlign = "center"; ctx.fillText("🤖", px, py + 8); ctx.textAlign = "start";
        setHud(`Dalga ${wave} • ${WEPS[wep].name} • Can ${Math.ceil(hp)} • Skor ${score}`);
        if (over) drawOverlay("ARENA BİTTİ", `Skor: ${score} — Yeniden için ATEŞ / Space`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (c === "Space") shoot(); if (c === "Digit1") wep = 0; if (c === "Digit2") wep = 1; if (c === "Digit3") wep = 2; },
        onPointer(t, x, y) { aimX = x; aimY = y; if (t === "down") shoot(); }
      };
    }

    // 8. 8-BİT TANK SAVAŞI (Battle City Tarzı)
    function tank() {
      canvas.width = 520; canvas.height = 440;
      let p = { x: 244, y: 376, dir: 0, cd: 0 }, hp = 3, score = 0, over = false, won = false;
      const DIRS = [[0,-1],[1,0],[0,1],[-1,0]];
      let walls = [];
      for (let c = 2; c < 11; c += 2) for (let r = 2; r < 8; r++) {
        if (r === 5 && c === 6) continue;
        walls.push({ x: c * 40, y: r * 40, w: 36, h: 36, alive: true });
      }
      // Base shield
      [[200,360],[240,360],[280,360],[200,400],[280,400]].forEach(([x,y]) => walls.push({ x, y, w: 36, h: 36, alive: true }));
      const base = { x: 244, y: 404, w: 32, h: 32, alive: true };
      let enemies = [{ x: 40, y: 20, dir: 2, cd: 40 }, { x: 244, y: 20, dir: 2, cd: 60 }, { x: 444, y: 20, dir: 2, cd: 80 }];
      let bullets = [], leftToSpawn = 7;

      function hitWall(x, y, sz) {
        if (x < 4 || y < 4 || x + sz > 516 || y + sz > 436) return true;
        return walls.some(w => w.alive && x < w.x + w.w && x + sz > w.x && y < w.y + w.h && y + sz > w.y);
      }
      function fire(ent, fromPlayer) {
        const [dx, dy] = DIRS[ent.dir];
        bullets.push({ x: ent.x + 14 + dx * 16, y: ent.y + 14 + dy * 16, vx: dx * 6, vy: dy * 6, fromPlayer, alive: true });
        if (fromPlayer) beep(300, 0.06, "square");
      }

      let raf;
      function loop() {
        if (!over && !won) {
          let md = -1;
          if (keys.ArrowUp || keys.KeyW) md = 0;
          else if (keys.ArrowRight || keys.KeyD) md = 1;
          else if (keys.ArrowDown || keys.KeyS) md = 2;
          else if (keys.ArrowLeft || keys.KeyA) md = 3;
          if (md >= 0) {
            p.dir = md;
            const nx = p.x + DIRS[md][0] * 3, ny = p.y + DIRS[md][1] * 3;
            if (!hitWall(nx, ny, 28)) { p.x = nx; p.y = ny; }
          }
          if (p.cd > 0) p.cd--;
          if (keys.Space && p.cd <= 0) { fire(p, true); p.cd = 18; }

          enemies.forEach(e => {
            const nx = e.x + DIRS[e.dir][0] * 1.6, ny = e.y + DIRS[e.dir][1] * 1.6;
            if (!hitWall(nx, ny, 28) && Math.random() > 0.015) { e.x = nx; e.y = ny; }
            else e.dir = Math.floor(Math.random() * 4);
            e.cd--;
            if (e.cd <= 0) { fire(e, false); e.cd = 55 + Math.floor(Math.random() * 40); }
          });

          bullets.forEach(b => {
            b.x += b.vx; b.y += b.vy;
            if (b.x < 0 || b.x > 520 || b.y < 0 || b.y > 440) b.alive = false;
            walls.forEach(w => {
              if (b.alive && w.alive && b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
                w.alive = false; b.alive = false; beep(220, 0.04, "sawtooth", 0.03);
              }
            });
            if (b.alive && b.x > base.x && b.x < base.x + base.w && b.y > base.y && b.y < base.y + base.h) {
              base.alive = false; b.alive = false; over = true; saveBest("tank", score); beep(110, 0.25, "sawtooth");
            }
            if (b.alive && b.fromPlayer) {
              enemies.forEach(e => {
                if (b.alive && b.x > e.x && b.x < e.x + 28 && b.y > e.y && b.y < e.y + 28) {
                  e.dead = true; b.alive = false; score += 150; saveBest("tank", score); beep(580, 0.08, "triangle");
                }
              });
            } else if (b.alive && !b.fromPlayer) {
              if (b.x > p.x && b.x < p.x + 28 && b.y > p.y && b.y < p.y + 28) {
                b.alive = false; hp--; beep(140, 0.15, "sawtooth");
                if (hp <= 0) { over = true; saveBest("tank", score); }
              }
            }
          });
          bullets = bullets.filter(b => b.alive);
          enemies = enemies.filter(e => !e.dead);
          while (enemies.length < 3 && leftToSpawn > 0) {
            leftToSpawn--;
            enemies.push({ x: [40, 244, 444][leftToSpawn % 3], y: 18, dir: 2, cd: 50 });
          }
          if (enemies.length === 0 && leftToSpawn === 0) { won = true; score += 500; saveBest("tank", score); }
        }
        ctx.fillStyle = "#080b12"; ctx.fillRect(0, 0, 520, 440);
        walls.forEach(w => { if (w.alive) { ctx.fillStyle = "#b45309"; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.fillStyle = "#d97706"; ctx.fillRect(w.x + 3, w.y + 3, w.w - 6, 8); } });
        ctx.fillStyle = base.alive ? "#ffd166" : "#475569"; ctx.fillRect(base.x, base.y, base.w, base.h);
        ctx.font = "20px system-ui"; ctx.fillText("🌰", base.x + 5, base.y + 23);

        function drawTank(t, col) {
          ctx.fillStyle = col; ctx.fillRect(t.x, t.y, 28, 28);
          ctx.fillStyle = "#080b12"; ctx.fillRect(t.x + 7, t.y + 7, 14, 14);
          ctx.fillStyle = col;
          const [dx, dy] = DIRS[t.dir];
          ctx.fillRect(t.x + 11 + dx * 12, t.y + 11 + dy * 12, 6, 6);
        }
        drawTank(p, "#00f5d4");
        enemies.forEach(e => drawTank(e, "#ff4d6d"));
        ctx.fillStyle = "#ffd166"; bullets.forEach(b => ctx.fillRect(b.x - 3, b.y - 3, 6, 6));
        setHud(`Can ${hp} • Kalan Tank ${enemies.length + leftToSpawn} • Skor ${score}`);
        if (over || won) drawOverlay(won ? "ÜS KURTULDU!" : "ÜS DÜŞTÜ!", `Skor: ${score} — Yeniden için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if ((over || won) && c === "Space") restartFn(); else if (c === "Space" && p.cd <= 0) { fire(p, true); p.cd = 18; } },
        onPointer(t) { if ((over || won) && t === "down") restartFn(); }
      };
    }

    // 9. NEON YILAN DELUXE
    function snake() {
      canvas.width = 480; canvas.height = 440;
      const S = 20, cols = 24, rows = 22;
      let sn = [{ x: 10, y: 11 }, { x: 9, y: 11 }, { x: 8, y: 11 }];
      let dir = { x: 1, y: 0 }, nd = { x: 1, y: 0 }, food = { x: 17, y: 11, gold: false };
      let score = 0, over = false, acc = 0, last = performance.now();
      function place() {
        do { food = { x: (Math.random() * cols) | 0, y: (Math.random() * rows) | 0, gold: Math.random() < 0.25 }; }
        while (sn.some(s => s.x === food.x && s.y === food.y));
      }
      let raf;
      function loop(now) {
        const dt = (now - last) / 1000; last = now;
        const rate = Math.max(0.055, 0.125 - score * 0.0003) * (keys.Space ? 0.6 : 1);
        if (!over) {
          acc += dt;
          while (acc >= rate) {
            acc -= rate; dir = nd;
            const h = { x: (sn[0].x + dir.x + cols) % cols, y: (sn[0].y + dir.y + rows) % rows };
            if (sn.some(s => s.x === h.x && s.y === h.y)) { over = true; saveBest("snake", score); beep(130, 0.2, "sawtooth"); break; }
            sn.unshift(h);
            if (h.x === food.x && h.y === food.y) {
              score += food.gold ? 30 : 10; saveBest("snake", score); beep(food.gold ? 880 : 620, 0.06, "triangle"); place();
            } else sn.pop();
          }
        }
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, 480, 440);
        ctx.fillStyle = food.gold ? "#ffd166" : "#ff4d6d";
        ctx.beginPath(); ctx.arc(food.x * S + 10, food.y * S + 10, 8, 0, Math.PI * 2); ctx.fill();
        sn.forEach((s, i) => { ctx.fillStyle = i === 0 ? "#00f5d4" : "#06d6a0"; ctx.fillRect(s.x * S + 2, s.y * S + 2, S - 4, S - 4); });
        setHud(`Skor: ${score} • Rekor: ${getBest("snake")}`);
        if (over) drawOverlay("OYUN BİTTİ", `Skor: ${score} — Yeniden için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) {
          if (over && c === "Space") { restartFn(); return; }
          if ((c === "ArrowUp" || c === "KeyW") && dir.y === 0) nd = { x: 0, y: -1 };
          if ((c === "ArrowDown" || c === "KeyS") && dir.y === 0) nd = { x: 0, y: 1 };
          if ((c === "ArrowLeft" || c === "KeyA") && dir.x === 0) nd = { x: -1, y: 0 };
          if ((c === "ArrowRight" || c === "KeyD") && dir.x === 0) nd = { x: 1, y: 0 };
        },
        onPointer(t) { if (over && t === "down") restartFn(); }
      };
    }

    // 10. BLOK YAĞMURU PRO (Tetromino)
    function tetris() {
      canvas.width = 360; canvas.height = 480;
      const COLS = 10, ROWS = 20, BS = 22, OX = 70, OY = 20;
      const SH = [[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
      const COL = ["#00f5d4","#ffd166","#9b5de5","#38bdf8","#fb923c","#06d6a0","#ff4d6d"];
      const bd = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
      let cur = null, score = 0, lines = 0, over = false, acc = 0, last = performance.now();
      function col(m, ox, oy) {
        for (let r = 0; r < m.length; r++) for (let c = 0; c < m[r].length; c++) {
          if (!m[r][c]) continue;
          const x = ox + c, y = oy + r;
          if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && bd[y][x])) return true;
        }
        return false;
      }
      function spawn() {
        const i = (Math.random() * SH.length) | 0;
        cur = { m: SH[i].map(r => [...r]), c: i + 1, x: 3, y: 0 };
        if (col(cur.m, cur.x, cur.y)) { over = true; saveBest("tetris", score); beep(120, 0.2, "sawtooth"); }
      }
      function merge() {
        cur.m.forEach((row, r) => row.forEach((v, c) => { if (v && cur.y + r >= 0) bd[cur.y + r][cur.x + c] = cur.c; }));
        let cl = 0;
        for (let r = ROWS - 1; r >= 0; r--) if (bd[r].every(v => v > 0)) { bd.splice(r, 1); bd.unshift(Array(COLS).fill(0)); cl++; r++; }
        if (cl) { lines += cl; score += [0, 100, 300, 500, 800][cl]; saveBest("tetris", score); beep(700, 0.1, "triangle"); }
        spawn();
      }
      function rot() { const r = cur.m[0].map((_, i) => cur.m.map(row => row[i]).reverse()); if (!col(r, cur.x, cur.y)) { cur.m = r; beep(420, 0.04, "sine"); } }
      spawn();
      let raf;
      function loop(now) {
        const dt = (now - last) / 1000; last = now;
        const sp = Math.max(0.11, 0.52 - lines * 0.015) * (keys.ArrowDown || keys.KeyS ? 0.16 : 1);
        if (!over) { acc += dt; if (acc >= sp) { acc = 0; if (!col(cur.m, cur.x, cur.y + 1)) cur.y++; else merge(); } }
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, 360, 480);
        ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.strokeRect(OX - 1, OY - 1, COLS * BS + 2, ROWS * BS + 2);
        bd.forEach((row, r) => row.forEach((v, c) => { if (v) { ctx.fillStyle = COL[v - 1]; ctx.fillRect(OX + c * BS + 1, OY + r * BS + 1, BS - 2, BS - 2); } }));
        if (cur) {
          let gy = cur.y; while (!col(cur.m, cur.x, gy + 1)) gy++;
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          cur.m.forEach((row, r) => row.forEach((v, c) => { if (v) ctx.fillRect(OX + (cur.x + c) * BS + 1, OY + (gy + r) * BS + 1, BS - 2, BS - 2); }));
          ctx.fillStyle = COL[cur.c - 1];
          cur.m.forEach((row, r) => row.forEach((v, c) => { if (v) ctx.fillRect(OX + (cur.x + c) * BS + 1, OY + (cur.y + r) * BS + 1, BS - 2, BS - 2); }));
        }
        setHud(`Skor: ${score} • Satır: ${lines}`);
        if (over) drawOverlay("OYUN BİTTİ", `Skor: ${score} — Yeniden için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) {
          if (over) { if (c === "Space") restartFn(); return; }
          if ((c === "ArrowLeft" || c === "KeyA") && !col(cur.m, cur.x - 1, cur.y)) cur.x--;
          if ((c === "ArrowRight" || c === "KeyD") && !col(cur.m, cur.x + 1, cur.y)) cur.x++;
          if (c === "ArrowUp" || c === "KeyW" || c === "Space") rot();
        },
        onPointer(t) { if (over && t === "down") restartFn(); }
      };
    }

    // 11. TUĞLA KIRICI DX
    function breakout() {
      canvas.width = 560; canvas.height = 420;
      let px = 230, pw = 104, bx = 280, by = 330, vx = 3.3, vy = -3.5, score = 0, lives = 3, lvl = 1, over = false;
      let bricks = [], pups = [];
      function build() {
        bricks = []; const cols = ["#ff4d6d","#fb923c","#ffd166","#06d6a0","#38bdf8"];
        for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) bricks.push({ x: 24 + c * 58, y: 42 + r * 24, w: 52, h: 16, alive: true, col: cols[r] });
      }
      build();
      let raf;
      function loop() {
        if (!over) {
          if (keys.ArrowLeft || keys.KeyA) px -= 6.5;
          if (keys.ArrowRight || keys.KeyD) px += 6.5;
          px = Math.max(0, Math.min(560 - pw, px));
          bx += vx; by += vy;
          if (bx < 8 || bx > 552) { vx = -vx; beep(340, 0.04, "sine"); }
          if (by < 8) { vy = -vy; beep(340, 0.04, "sine"); }
          if (by > 390 && bx > px && bx < px + pw && vy > 0) { vx = ((bx - (px + pw / 2)) / (pw / 2)) * 4.8; vy = -Math.abs(vy); beep(480, 0.05, "triangle"); }
          if (by > 428) { lives--; beep(140, 0.18, "sawtooth"); if (lives <= 0) { over = true; saveBest("breakout", score); } else { bx = px + pw / 2; by = 330; vx = 3.3; vy = -3.5; } }
          bricks.forEach(b => {
            if (b.alive && bx > b.x && bx < b.x + b.w && by > b.y && by < b.y + b.h) {
              b.alive = false; vy = -vy; score += 20; saveBest("breakout", score); beep(620, 0.05, "square");
              if (Math.random() < 0.16) pups.push({ x: b.x + 26, y: b.y + 8 });
            }
          });
          pups = pups.filter(p => {
            p.y += 2.6;
            if (p.y > 390 && p.x > px && p.x < px + pw) { pw = Math.min(160, pw + 22); score += 50; beep(800, 0.07, "triangle"); return false; }
            return p.y < 430;
          });
          if (bricks.every(b => !b.alive)) { lvl++; vx *= 1.08; vy *= 1.08; build(); }
        }
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, 560, 420);
        bricks.forEach(b => { if (b.alive) { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, b.w, b.h); } });
        ctx.fillStyle = "#ffd166"; pups.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = "#00f5d4"; ctx.fillRect(px, 396, pw, 12);
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
        setHud(`Seviye ${lvl} • Can ${lives} • Skor ${score}`);
        if (over) drawOverlay("OYUN BİTTİ", `Skor: ${score} — Yeniden için Tık / Space`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (over && c === "Space") restartFn(); },
        onPointer(t, x) { if (over && t === "down") { restartFn(); return; } px = Math.max(0, Math.min(560 - pw, x - pw / 2)); }
      };
    }

    // 12. UZAY İSTİLACILARI 1978
    function invaders() {
      canvas.width = 560; canvas.height = 420;
      let px = 260, score = 0, lives = 3, wave = 1, dir = 1, over = false, cd = 0;
      let bullets = [], eb = [], aliens = [];
      function spawn() { aliens = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) aliens.push({ x: 52 + c * 48, y: 46 + r * 34, alive: true, row: r }); }
      spawn();
      function fire() { if (over) { restartFn(); return; } if (cd > 0) return; bullets.push({ x: px + 18, y: 374 }); cd = 13; beep(720, 0.05, "square"); }
      let raf;
      function loop() {
        if (!over) {
          if (keys.ArrowLeft || keys.KeyA) px -= 5;
          if (keys.ArrowRight || keys.KeyD) px += 5;
          px = Math.max(10, Math.min(514, px));
          if (keys.Space) fire(); if (cd > 0) cd--;
          let edge = false; const spd = 0.75 + wave * 0.25;
          aliens.forEach(a => { if (!a.alive) return; a.x += dir * spd; if (a.x < 16 || a.x > 520) edge = true; if (a.y > 350) { over = true; saveBest("invaders", score); } });
          if (edge) { dir = -dir; aliens.forEach(a => a.y += 14); }
          if (Math.random() < 0.025) { const al = aliens.filter(a => a.alive); if (al.length) { const s = al[(Math.random() * al.length) | 0]; eb.push({ x: s.x + 12, y: s.y + 18 }); } }
          bullets = bullets.filter(b => { b.y -= 7; return b.y > 0; });
          eb = eb.filter(b => { b.y += 4; return b.y < 420; });
          bullets.forEach(b => aliens.forEach(a => { if (a.alive && b.x > a.x && b.x < a.x + 26 && b.y > a.y && b.y < a.y + 18) { a.alive = false; b.y = -20; score += 30; saveBest("invaders", score); beep(420, 0.06, "triangle"); } }));
          eb.forEach(b => { if (b.x > px && b.x < px + 36 && b.y > 380 && b.y < 398) { b.y = 999; lives--; beep(130, 0.16, "sawtooth"); if (lives <= 0) { over = true; saveBest("invaders", score); } } });
          if (aliens.every(a => !a.alive)) { wave++; spawn(); }
        }
        ctx.fillStyle = "#060812"; ctx.fillRect(0, 0, 560, 420);
        const rc = ["#ff4d6d","#fb923c","#ffd166","#00f5d4"];
        aliens.forEach(a => { if (!a.alive) return; ctx.fillStyle = rc[a.row]; ctx.fillRect(a.x, a.y, 26, 16); ctx.fillStyle = "#060812"; ctx.fillRect(a.x + 5, a.y + 4, 4, 4); ctx.fillRect(a.x + 17, a.y + 4, 4, 4); });
        ctx.fillStyle = "#00f5d4"; ctx.fillRect(px, 382, 36, 14); ctx.fillRect(px + 14, 374, 8, 8);
        ctx.fillStyle = "#ffd166"; bullets.forEach(b => ctx.fillRect(b.x - 2, b.y, 4, 10));
        ctx.fillStyle = "#ff4d6d"; eb.forEach(b => ctx.fillRect(b.x - 2, b.y, 4, 10));
        setHud(`Dalga ${wave} • Can ${lives} • Skor ${score}`);
        if (over) drawOverlay("İSTİLA TAMAMLANDI", `Skor: ${score} — Yeniden için Space / ATEŞ`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return { destroy() { cancelAnimationFrame(raf); }, onKey(c) { if (c === "Space") fire(); }, onPointer(t, x) { if (t === "down") fire(); px = Math.max(10, Math.min(514, x - 18)); } };
    }

    // 13. FLAPPY SİNCAP
    function flappy() {
      canvas.width = 420; canvas.height = 480;
      let y = 210, vy = 0, score = 0, over = false, f = 0, pipes = [];
      function flap() { if (over) { restartFn(); return; } vy = -6.6; beep(520, 0.06, "sine"); }
      let raf;
      function loop() {
        f++;
        if (!over) {
          vy += 0.34; y += vy;
          if (f % 90 === 0) pipes.push({ x: 420, top: 55 + Math.random() * 210, gap: 128, passed: false });
          pipes.forEach(p => {
            p.x -= 2.7;
            if (!p.passed && p.x + 52 < 96) { p.passed = true; score++; saveBest("flappy", score); beep(760, 0.06, "triangle"); }
            if (110 > p.x && 82 < p.x + 52 && (y - 14 < p.top || y + 14 > p.top + p.gap)) { over = true; saveBest("flappy", score); beep(140, 0.2, "sawtooth"); }
          });
          pipes = pipes.filter(p => p.x > -60);
          if (y < 12 || y > 468) { over = true; saveBest("flappy", score); beep(140, 0.2, "sawtooth"); }
        }
        const bg = ctx.createLinearGradient(0, 0, 0, 480); bg.addColorStop(0, "#0b1a28"); bg.addColorStop(1, "#080b14");
        ctx.fillStyle = bg; ctx.fillRect(0, 0, 420, 480);
        pipes.forEach(p => { ctx.fillStyle = "#06d6a0"; ctx.fillRect(p.x, 0, 52, p.top); ctx.fillRect(p.x, p.top + p.gap, 52, 480 - p.top - p.gap); });
        ctx.font = "28px system-ui"; ctx.textAlign = "center"; ctx.fillText("🤖", 96, y + 10); ctx.textAlign = "start";
        setHud(`Skor: ${score} • Rekor: ${getBest("flappy")}`);
        if (over) drawOverlay("ÇARPTIN!", `Skor: ${score} — Zıplamak için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return { destroy() { cancelAnimationFrame(raf); }, onKey(c) { if (c === "Space" || c === "ArrowUp") flap(); }, onPointer(t) { if (t === "down") flap(); } };
    }

    // 14. 2048 RETRO
    function g2048() {
      canvas.width = 400; canvas.height = 400;
      let grid = Array.from({ length: 4 }, () => Array(4).fill(0)), score = 0, over = false;
      const TC = { 0:"#141a29",2:"#1e293b",4:"#334155",8:"#0f766e",16:"#06d6a0",32:"#0284c7",64:"#2563eb",128:"#7c3aed",256:"#c026d3",512:"#e11d48",1024:"#ea580c",2048:"#ffd166" };
      function add() { const em = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) em.push([r, c]); if (em.length) { const [r, c] = em[(Math.random() * em.length) | 0]; grid[r][c] = Math.random() < 0.9 ? 2 : 4; } }
      add(); add();
      function slide(row) { const a = row.filter(v => v); for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); } while (a.length < 4) a.push(0); return a; }
      function move(d) {
        if (over) return; const b = JSON.stringify(grid);
        if (d === "L") grid = grid.map(slide);
        if (d === "R") grid = grid.map(r => slide([...r].reverse()).reverse());
        if (d === "U") for (let c = 0; c < 4; c++) { const col = slide([grid[0][c], grid[1][c], grid[2][c], grid[3][c]]); for (let r = 0; r < 4; r++) grid[r][c] = col[r]; }
        if (d === "D") for (let c = 0; c < 4; c++) { const col = slide([grid[3][c], grid[2][c], grid[1][c], grid[0][c]]).reverse(); for (let r = 0; r < 4; r++) grid[r][c] = col[r]; }
        if (JSON.stringify(grid) !== b) { add(); saveBest("g2048", score); beep(460, 0.04, "sine"); }
        draw();
      }
      function draw() {
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, 400, 400);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          const v = grid[r][c]; ctx.fillStyle = TC[v] || "#ffd166"; ctx.fillRect(12 + c * 96, 12 + r * 96, 86, 86);
          if (v) { ctx.fillStyle = v >= 2048 || v === 16 ? "#041312" : "#f8f9fa"; ctx.font = `800 ${v >= 1000 ? 24 : 30}px 'Courier New',monospace`; ctx.textAlign = "center"; ctx.fillText(String(v), 55 + c * 96, 65 + r * 96); }
        }
        ctx.textAlign = "start"; setHud(`Skor: ${score} • Rekor: ${getBest("g2048")}`);
      }
      draw();
      return {
        onKey(c) {
          if (c === "ArrowLeft" || c === "KeyA") move("L");
          if (c === "ArrowRight" || c === "KeyD") move("R");
          if (c === "ArrowUp" || c === "KeyW") move("U");
          if (c === "ArrowDown" || c === "KeyS") move("D");
        }
      };
    }

    // 15. ASTEROİT FIRTINASI
    function asteroids() {
      canvas.width = 580; canvas.height = 420;
      let ship = { x: 290, y: 210, vx: 0, vy: 0, a: -Math.PI / 2, inv: 60 }, bullets = [], rocks = [], score = 0, lives = 3, over = false, cd = 0;
      function spawn(n) { for (let i = 0; i < n; i++) { let x = Math.random() * 580, y = Math.random() * 420; if (Math.hypot(x - ship.x, y - ship.y) < 110) x = (x + 220) % 580; rocks.push({ x, y, vx: (Math.random() - 0.5) * 2.4, vy: (Math.random() - 0.5) * 2.4, r: 28 }); } }
      spawn(5);
      function shoot() { if (over) { restartFn(); return; } if (cd > 0) return; bullets.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: Math.cos(ship.a) * 7, vy: Math.sin(ship.a) * 7, life: 55 }); cd = 12; beep(660, 0.05, "square"); }
      function wrap(o) { if (o.x < 0) o.x += 580; if (o.x > 580) o.x -= 580; if (o.y < 0) o.y += 420; if (o.y > 420) o.y -= 420; }
      let raf;
      function loop() {
        if (!over) {
          if (keys.ArrowLeft || keys.KeyA) ship.a -= 0.07;
          if (keys.ArrowRight || keys.KeyD) ship.a += 0.07;
          if (keys.ArrowUp || keys.KeyW) { ship.vx += Math.cos(ship.a) * 0.18; ship.vy += Math.sin(ship.a) * 0.18; }
          if (keys.Space) shoot();
          ship.vx *= 0.99; ship.vy *= 0.99; ship.x += ship.vx; ship.y += ship.vy; wrap(ship);
          if (ship.inv > 0) ship.inv--; if (cd > 0) cd--;
          bullets = bullets.filter(b => { b.x += b.vx; b.y += b.vy; wrap(b); b.life--; return b.life > 0; });
          const add = [];
          rocks.forEach(r => {
            r.x += r.vx; r.y += r.vy; wrap(r);
            bullets.forEach(b => { if (b.life > 0 && Math.hypot(b.x - r.x, b.y - r.y) < r.r) { b.life = 0; r.dead = true; score += 40; saveBest("asteroids", score); beep(320, 0.07, "triangle"); if (r.r > 15) for (let k = 0; k < 2; k++) add.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 3.2, vy: (Math.random() - 0.5) * 3.2, r: r.r * 0.58 }); } });
            if (!r.dead && ship.inv <= 0 && Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 10) { lives--; ship.inv = 90; ship.x = 290; ship.y = 210; ship.vx = 0; ship.vy = 0; beep(120, 0.2, "sawtooth"); if (lives <= 0) { over = true; saveBest("asteroids", score); } }
          });
          rocks = rocks.filter(r => !r.dead).concat(add);
          if (rocks.length === 0) spawn(6);
        }
        ctx.fillStyle = "#05070f"; ctx.fillRect(0, 0, 580, 420);
        ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2; rocks.forEach(r => { ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); });
        if (ship.inv % 6 < 4) { ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a); ctx.strokeStyle = "#00f5d4"; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-6, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.stroke(); ctx.restore(); }
        ctx.fillStyle = "#ffd166"; bullets.forEach(b => ctx.fillRect(b.x - 2, b.y - 2, 4, 4));
        setHud(`Can ${lives} • Skor ${score}`);
        if (over) drawOverlay("GEMİ İMHA OLDU", `Skor: ${score} — Yeniden için Space / ATEŞ`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return { destroy() { cancelAnimationFrame(raf); }, onKey(c) { if (c === "Space") shoot(); }, onPointer(t) { if (t === "down") shoot(); } };
    }

    // 16. LABİRENT KAÇIŞI (Pac-Sincap)
    function maze() {
      canvas.width = 456; canvas.height = 456;
      const S = 24;
      const BASE = ["1111111111111111111","1222222221222222221","1311211121211121131","1222222222222222221","1211212111112121121","1222212221222122221","1111211101011121111","0001210000000121000","1111210110110121111","0000200100010020000","1111210111110121111","0001210000000121000","1111210111110121111","1222222221222222221","1211211121211121121","1321222220222221231","1121212111112121211","1222212221222122221","1111111111111111111"];
      let grid = BASE.map(r => r.split("").map(Number)), pac = { x: 9, y: 15, dx: 0, dy: 0, nx: 0, ny: 0 };
      let ghosts = [{ x: 9, y: 9, dx: 1, dy: 0, col: "#ff4d6d" }, { x: 8, y: 9, dx: -1, dy: 0, col: "#38bdf8" }, { x: 10, y: 9, dx: 0, dy: -1, col: "#fb923c" }];
      let score = 0, power = 0, over = false, won = false, tick = 0, acc = 0, last = performance.now();
      function free(x, y) { return y >= 0 && y < 19 && grid[y][(x + 19) % 19] !== 1; }
      let raf;
      function loop(now) {
        const dt = (now - last) / 1000; last = now;
        if (!over) {
          acc += dt;
          while (acc >= 0.14) {
            acc -= 0.14; tick++;
            if (free(pac.x + pac.nx, pac.y + pac.ny)) { pac.dx = pac.nx; pac.dy = pac.ny; }
            if (free(pac.x + pac.dx, pac.y + pac.dy)) { pac.x = (pac.x + pac.dx + 19) % 19; pac.y += pac.dy; }
            const v = grid[pac.y][pac.x];
            if (v === 2) { grid[pac.y][pac.x] = 0; score += 10; beep(520, 0.03, "sine", 0.03); }
            if (v === 3) { grid[pac.y][pac.x] = 0; score += 50; power = 45; beep(780, 0.1, "triangle"); }
            saveBest("maze", score); if (power > 0) power--;
            if (tick % 2 === 0) ghosts.forEach(g => {
              const o = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => free(g.x + dx, g.y + dy) && !(dx === -g.dx && dy === -g.dy));
              const p = o.length ? o[(Math.random() * o.length) | 0] : [-g.dx, -g.dy];
              g.dx = p[0]; g.dy = p[1]; g.x = (g.x + g.dx + 19) % 19; g.y += g.dy;
            });
            ghosts.forEach(g => { if (g.x === pac.x && g.y === pac.y) { if (power > 0) { g.x = 9; g.y = 9; score += 200; beep(840, 0.09, "square"); } else { over = true; beep(130, 0.2, "sawtooth"); } } });
            if (!grid.some(r => r.some(c => c === 2 || c === 3))) { won = true; over = true; }
          }
        }
        ctx.fillStyle = "#060812"; ctx.fillRect(0, 0, 456, 456);
        for (let r = 0; r < 19; r++) for (let c = 0; c < 19; c++) {
          const v = grid[r][c];
          if (v === 1) { ctx.fillStyle = "#1e3a5f"; ctx.fillRect(c * S + 2, r * S + 2, S - 4, S - 4); }
          if (v === 2) { ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.arc(c * S + 12, r * S + 12, 2.5, 0, Math.PI * 2); ctx.fill(); }
          if (v === 3) { ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(c * S + 12, r * S + 12, 6, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(pac.x * S + 12, pac.y * S + 12, 9, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(pac.x * S + 12, pac.y * S + 12); ctx.fill();
        ghosts.forEach(g => { ctx.fillStyle = power > 0 ? "#38bdf8" : g.col; ctx.beginPath(); ctx.arc(g.x * S + 12, g.y * S + 12, 9, 0, Math.PI * 2); ctx.fill(); });
        setHud(`Skor: ${score}${power > 0 ? " • GÜÇ AKTİF!" : ""}`);
        if (over) drawOverlay(won ? "KAZANDIN!" : "YAKALANDIN!", `Skor: ${score} — Yeniden için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) {
          if (over && c === "Space") { restartFn(); return; }
          if (c === "ArrowUp" || c === "KeyW") { pac.nx = 0; pac.ny = -1; }
          if (c === "ArrowDown" || c === "KeyS") { pac.nx = 0; pac.ny = 1; }
          if (c === "ArrowLeft" || c === "KeyA") { pac.nx = -1; pac.ny = 0; }
          if (c === "ArrowRight" || c === "KeyD") { pac.nx = 1; pac.ny = 0; }
        },
        onPointer(t) { if (over && t === "down") restartFn(); }
      };
    }

    // 17. KURBAĞA GEÇİŞİ (Frogger 8-Bit)
    function frogger() {
      canvas.width = 480; canvas.height = 440;
      const S = 40;
      let fx = 220, fy = 400, score = 0, lives = 3, over = false;
      const lanes = [
        { y: 320, spd: 2.2, w: 64, col: "#ff4d6d", type: "car", items: [40, 220, 380] },
        { y: 280, spd: -2.8, w: 56, col: "#ffd166", type: "car", items: [80, 280] },
        { y: 240, spd: 3.1, w: 72, col: "#38bdf8", type: "car", items: [0, 240] },
        { y: 160, spd: 1.8, w: 110, col: "#92400e", type: "log", items: [20, 240] },
        { y: 120, spd: -2.2, w: 100, col: "#92400e", type: "log", items: [60, 280] },
        { y: 80,  spd: 2.5, w: 110, col: "#92400e", type: "log", items: [0, 250] }
      ];
      function die() { lives--; fx = 220; fy = 400; beep(130, 0.2, "sawtooth"); if (lives <= 0) { over = true; saveBest("frogger", score); } }
      let raf;
      function loop() {
        if (!over) {
          let onLog = false;
          lanes.forEach(l => {
            l.items = l.items.map(x => {
              let nx = x + l.spd;
              if (nx > 500) nx = -l.w; if (nx < -l.w - 20) nx = 490;
              if (fy === l.y && fx + 28 > nx && fx + 4 < nx + l.w) {
                if (l.type === "car") die();
                else { onLog = true; fx = Math.max(0, Math.min(440, fx + l.spd)); }
              }
              return nx;
            });
          });
          if (fy >= 80 && fy <= 160 && !onLog) die();
          if (fy <= 40) { score += 100; saveBest("frogger", score); fx = 220; fy = 400; beep(780, 0.12, "triangle"); }
        }
        ctx.fillStyle = "#064e3b"; ctx.fillRect(0, 0, 480, 80);
        ctx.fillStyle = "#0c4a6e"; ctx.fillRect(0, 80, 480, 120);
        ctx.fillStyle = "#14532d"; ctx.fillRect(0, 200, 480, 40);
        ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 240, 480, 120);
        ctx.fillStyle = "#14532d"; ctx.fillRect(0, 360, 480, 80);
        lanes.forEach(l => { ctx.fillStyle = l.col; l.items.forEach(x => ctx.fillRect(x, l.y + 6, l.w, 28)); });
        ctx.font = "28px system-ui"; ctx.fillText("🐸", fx + 4, fy + 30);
        setHud(`Can ${lives} • Skor ${score} • Rekor ${getBest("frogger")}`);
        if (over) drawOverlay("OYUN BİTTİ", `Skor: ${score} — Yeniden için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) {
          if (over) { if (c === "Space") restartFn(); return; }
          if (c === "ArrowUp" || c === "KeyW") { fy = Math.max(40, fy - S); beep(420, 0.03); }
          if (c === "ArrowDown" || c === "KeyS") fy = Math.min(400, fy + S);
          if (c === "ArrowLeft" || c === "KeyA") fx = Math.max(0, fx - S);
          if (c === "ArrowRight" || c === "KeyD") fx = Math.min(440, fx + S);
        },
        onPointer(t) { if (over && t === "down") restartFn(); }
      };
    }

    // 18. 8-BİT PONG ŞAMPİYONASI
    function pong() {
      canvas.width = 580; canvas.height = 380;
      let py = 150, ay = 150, bx = 290, by = 190, vx = 4.6, vy = 3.2, ps = 0, as = 0, over = false;
      function resetBall(dir) { bx = 290; by = 190; vx = 4.6 * dir; vy = (Math.random() - 0.5) * 6; }
      let raf;
      function loop() {
        if (!over) {
          if (keys.ArrowUp || keys.KeyW) py -= 6;
          if (keys.ArrowDown || keys.KeyS) py += 6;
          py = Math.max(10, Math.min(290, py));
          ay += Math.max(-4.3, Math.min(4.3, (by - (ay + 40)) * 0.14));
          ay = Math.max(10, Math.min(290, ay));
          bx += vx; by += vy;
          if (by < 8 || by > 372) { vy = -vy; beep(360, 0.04, "sine"); }
          if (bx < 30 && by > py && by < py + 80 && vx < 0) { vx = Math.min(9.5, -vx * 1.05); vy = ((by - (py + 40)) / 40) * 5.2; beep(520, 0.05, "square"); }
          if (bx > 550 && by > ay && by < ay + 80 && vx > 0) { vx = Math.max(-9.5, -vx * 1.05); vy = ((by - (ay + 40)) / 40) * 5.2; beep(420, 0.05, "square"); }
          if (bx < 0) { as++; beep(150, 0.16, "sawtooth"); if (as >= 7) over = true; else resetBall(1); }
          if (bx > 580) { ps++; saveBest("pong", ps); beep(740, 0.1, "triangle"); if (ps >= 7) over = true; else resetBall(-1); }
        }
        ctx.fillStyle = "#060812"; ctx.fillRect(0, 0, 580, 380);
        ctx.fillStyle = "rgba(255,255,255,0.18)"; for (let y = 10; y < 370; y += 22) ctx.fillRect(288, y, 4, 12);
        ctx.fillStyle = "#00f5d4"; ctx.fillRect(16, py, 12, 80);
        ctx.fillStyle = "#ff4d6d"; ctx.fillRect(552, ay, 12, 80);
        ctx.fillStyle = "#ffd166"; ctx.fillRect(bx - 6, by - 6, 12, 12);
        setHud(`Sen ${ps} — ${as} Bilgisayar (7'de Biter)`);
        if (over) drawOverlay(ps >= 7 ? "🏆 ŞAMPİYON!" : "RAKİP KAZANDI", "Yeniden için Space / Tık");
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (over && c === "Space") restartFn(); },
        onPointer(t, x, y) { if (over && t === "down") { restartFn(); return; } py = Math.max(10, Math.min(290, y - 40)); }
      };
    }

    // 19. HAFIZA KARTLARI (8-Bit Piksel)
    function memory() {
      canvas.width = 440; canvas.height = 440;
      const ICONS = ["🤖","🚀","🔥","💧","👾","🏆","⚡","🍄"];
      let cards = [...ICONS, ...ICONS].sort(() => Math.random() - 0.5).map((ic, i) => ({ ic, open: false, done: false, r: (i / 4) | 0, c: i % 4 }));
      let picked = [], moves = 0, lock = false, won = false;
      function draw() {
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, 440, 440);
        cards.forEach(cd => {
          const x = 16 + cd.c * 104, y = 16 + cd.r * 104;
          ctx.fillStyle = cd.done ? "#064e3b" : cd.open ? "#1e293b" : "#171c33";
          ctx.fillRect(x, y, 92, 92);
          ctx.strokeStyle = cd.done ? "#06d6a0" : cd.open ? "#ffd166" : "#3a4578";
          ctx.lineWidth = 3; ctx.strokeRect(x, y, 92, 92);
          ctx.font = "36px system-ui"; ctx.textAlign = "center";
          ctx.fillText(cd.open || cd.done ? cd.ic : "?", x + 46, y + 58);
        });
        ctx.textAlign = "start";
        setHud(`Hamle: ${moves} • Eşleşen: ${cards.filter(c => c.done).length / 2}/8`);
        if (won) drawOverlay("TEBRİKLER!", `${moves} hamlede tamamladın — Tıkla / Space`);
      }
      draw();
      return {
        onKey(c) { if (won && c === "Space") restartFn(); },
        onPointer(t, x, y) {
          if (t !== "down") return;
          if (won) { restartFn(); return; }
          if (lock) return;
          const c = Math.floor((x - 16) / 104), r = Math.floor((y - 16) / 104);
          const cd = cards.find(k => k.r === r && k.c === c);
          if (!cd || cd.open || cd.done) return;
          cd.open = true; picked.push(cd); beep(520, 0.04, "sine"); draw();
          if (picked.length === 2) {
            moves++; lock = true;
            if (picked[0].ic === picked[1].ic) {
              picked[0].done = picked[1].done = true; picked = []; lock = false; beep(780, 0.09, "triangle");
              if (cards.every(k => k.done)) { won = true; saveBest("memory", Math.max(100, 1000 - moves * 25)); }
              draw();
            } else {
              setTimeout(() => { picked[0].open = picked[1].open = false; picked = []; lock = false; draw(); }, 550);
            }
          }
        }
      };
    }

    // 20. MAYIN TARLASI RETRO
    function mines() {
      canvas.width = 400; canvas.height = 400;
      const N = 10, S = 40, MINES = 14;
      let bd = Array.from({ length: N }, () => Array.from({ length: N }, () => ({ m: false, o: false, f: false, n: 0 })));
      let placed = 0, flagMode = false, over = false, won = false;
      while (placed < MINES) {
        const r = (Math.random() * N) | 0, c = (Math.random() * N) | 0;
        if (!bd[r][c].m) { bd[r][c].m = true; placed++; }
      }
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        let cnt = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if (bd[r + dr] && bd[r + dr][c + dc] && bd[r + dr][c + dc].m) cnt++;
        }
        bd[r][c].n = cnt;
      }
      function reveal(r, c) {
        if (r < 0 || r >= N || c < 0 || c >= N) return;
        const cell = bd[r][c];
        if (cell.o || cell.f) return;
        cell.o = true;
        if (cell.m) { over = true; beep(120, 0.25, "sawtooth"); return; }
        if (cell.n === 0) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) reveal(r + dr, c + dc);
        if (bd.flat().filter(x => !x.m).every(x => x.o)) { won = true; over = true; saveBest("mines", 500); beep(780, 0.16, "triangle"); }
      }
      const NC = ["","#38bdf8","#06d6a0","#ff4d6d","#a855f7","#ffd166","#fb923c","#fff","#fff"];
      function draw() {
        ctx.fillStyle = "#080b14"; ctx.fillRect(0, 0, 400, 400);
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          const cell = bd[r][c], x = c * S, y = r * S;
          ctx.fillStyle = cell.o ? (cell.m ? "#dc2626" : "#111827") : "#1e293b";
          ctx.fillRect(x + 2, y + 2, S - 4, S - 4);
          ctx.textAlign = "center";
          if (cell.o && cell.m) { ctx.font = "20px system-ui"; ctx.fillText("💣", x + 20, y + 27); }
          else if (cell.o && cell.n > 0) { ctx.fillStyle = NC[cell.n]; ctx.font = "bold 20px 'Courier New',monospace"; ctx.fillText(String(cell.n), x + 20, y + 27); }
          else if (cell.f) { ctx.font = "18px system-ui"; ctx.fillText("🚩", x + 20, y + 26); }
        }
        ctx.textAlign = "start";
        setHud(`Mayın: ${MINES} • Mod: ${flagMode ? "🚩 Bayrak" : "⛏️ Kaz"} (Space: Değiştir)`);
        if (over) drawOverlay(won ? "TARLA TEMİZLENDİ!" : "MAYINA BASTIN!", "Yeniden için Tık / Yenile");
      }
      draw();
      return {
        onKey(c) { if (c === "Space") { if (over) restartFn(); else { flagMode = !flagMode; draw(); } } },
        onPointer(t, x, y) {
          if (t !== "down") return;
          if (over) { restartFn(); return; }
          const c = (x / S) | 0, r = (y / S) | 0;
          if (!bd[r] || !bd[r][c]) return;
          if (flagMode) { if (!bd[r][c].o) bd[r][c].f = !bd[r][c].f; beep(420, 0.04); }
          else { reveal(r, c); beep(560, 0.04, "sine"); }
          draw();
        }
      };
    }


    function bomberman() {
      canvas.width = 560; canvas.height = 420;
      const W = canvas.width, H = canvas.height;
      const COLS = 13, ROWS = 11, T = 36;
      const ox = ((W - COLS * T) / 2) | 0, oy = ((H - ROWS * T) / 2) | 0;
      const grid = [];
      for (let r = 0; r < ROWS; r++) {
        grid[r] = [];
        for (let c = 0; c < COLS; c++) {
          if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) grid[r][c] = 1;
          else if ((r <= 2 && c <= 2) || (r >= ROWS - 3 && c >= COLS - 3)) grid[r][c] = 0;
          else grid[r][c] = Math.random() < 0.55 ? 2 : 0;
        }
      }
      const pl = { r: 1, c: 1 };
      const enemies = [
        { r: 1, c: COLS - 2, alive: true, cd: 0 },
        { r: ROWS - 2, c: 1, alive: true, cd: 0 },
        { r: ROWS - 2, c: COLS - 2, alive: true, cd: 0 },
        { r: 5, c: 7, alive: true, cd: 0 }
      ];
      grid[5][7] = 0; grid[1][COLS - 2] = 0; grid[ROWS - 2][1] = 0;
      const bombs = [], flames = [];
      let score = 0, over = false, won = false, moveCd = 0, raf = 0, lastT = performance.now();

      function dropBomb() {
        if (over || bombs.length >= 2) return;
        if (!bombs.some(b => b.r === pl.r && b.c === pl.c)) {
          bombs.push({ r: pl.r, c: pl.c, t: 2.1 });
          beep(220, 0.08, "square");
        }
      }
      function explode(br, bc) {
        beep(95, 0.22, "sawtooth", 0.12);
        const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
        for (const [dr, dc] of dirs) {
          for (let step = 0; step <= (dr === 0 && dc === 0 ? 0 : 2); step++) {
            const nr = br + dr * step, nc = bc + dc * step;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] === 1) break;
            flames.push({ r: nr, c: nc, t: 0.35 });
            if (grid[nr][nc] === 2) { grid[nr][nc] = 0; score += 30; break; }
          }
        }
      }
      function loop(now) {
        const dt = Math.min(0.05, ((now || performance.now()) - lastT) / 1000);
        lastT = now || performance.now();
        if (!over) {
          moveCd = Math.max(0, moveCd - dt);
          if (moveCd <= 0) {
            let dr = 0, dc = 0;
            if (keys["ArrowUp"] || keys["KeyW"]) dr = -1;
            else if (keys["ArrowDown"] || keys["KeyS"]) dr = 1;
            else if (keys["ArrowLeft"] || keys["KeyA"]) dc = -1;
            else if (keys["ArrowRight"] || keys["KeyD"]) dc = 1;
            if (dr || dc) {
              const nr = pl.r + dr, nc = pl.c + dc;
              if (grid[nr] && grid[nr][nc] === 0 && !bombs.some(b => b.r === nr && b.c === nc)) {
                pl.r = nr; pl.c = nc; moveCd = 0.14;
              }
            }
          }
          for (let i = bombs.length - 1; i >= 0; i--) {
            bombs[i].t -= dt;
            if (bombs[i].t <= 0) { const b = bombs.splice(i, 1)[0]; explode(b.r, b.c); }
          }
          for (let i = flames.length - 1; i >= 0; i--) {
            flames[i].t -= dt;
            if (flames[i].r === pl.r && flames[i].c === pl.c) { over = true; won = false; saveBest("bomberman", score); }
            for (const e of enemies) {
              if (e.alive && e.r === flames[i].r && e.c === flames[i].c) { e.alive = false; score += 200; }
            }
            if (flames[i].t <= 0) flames.splice(i, 1);
          }
          let aliveE = 0;
          for (const e of enemies) {
            if (!e.alive) continue;
            aliveE++;
            e.cd -= dt;
            if (e.cd <= 0) {
              e.cd = 0.42;
              const opts = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dr, dc]) => grid[e.r + dr] && grid[e.r + dr][e.c + dc] === 0 && !bombs.some(b => b.r === e.r + dr && b.c === e.c + dc));
              if (opts.length) { const [dr, dc] = opts[(Math.random() * opts.length) | 0]; e.r += dr; e.c += dc; }
            }
            if (e.r === pl.r && e.c === pl.c) { over = true; won = false; saveBest("bomberman", score); }
          }
          if (aliveE === 0 && !over) { over = true; won = true; score += 500; saveBest("bomberman", score); }
        }
        ctx.fillStyle = "#0b1120"; ctx.fillRect(0, 0, W, H);
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const x = ox + c * T, y = oy + r * T;
          ctx.fillStyle = grid[r][c] === 1 ? "#475569" : (grid[r][c] === 2 ? "#b45309" : "#14532d");
          ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
        }
        for (const b of bombs) {
          ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(ox + b.c * T + T/2, oy + b.r * T + T/2, 12, 0, Math.PI*2); ctx.fill();
          ctx.fillStyle = "#facc15"; ctx.fillRect(ox + b.c * T + T/2 - 2, oy + b.r * T + 4, 4, 6);
        }
        for (const f of flames) { ctx.fillStyle = "#f97316"; ctx.fillRect(ox + f.c * T + 3, oy + f.r * T + 3, T - 6, T - 6); }
        for (const e of enemies) if (e.alive) {
          ctx.fillStyle = "#ec4899"; ctx.fillRect(ox + e.c * T + 6, oy + e.r * T + 6, T - 12, T - 12);
        }
        ctx.fillStyle = "#38bdf8"; ctx.fillRect(ox + pl.c * T + 6, oy + pl.r * T + 6, T - 12, T - 12);
        setHud(`Skor: ${score} • Düşman: ${enemies.filter(e => e.alive).length} • Space: Bomba`);
        if (over) drawOverlay(won ? "ARENA TEMİZLENDİ!" : "PATLADIN!", `Skor: ${score} • Yeniden için Tık / Space`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (c === "Space") { if (over) restartFn(); else dropBomb(); } },
        onPointer(t) { if (t === "down") { if (over) restartFn(); else dropBomb(); } }
      };
    }


    // 16. GEZEGEN SAVUNUCUSU (Defender)
    function defender() {
      canvas.width = 580; canvas.height = 380;
      const W = canvas.width, H = canvas.height;
      let py = H / 2, score = 0, hp = 3, over = false, raf = 0, cd = 0;
      const shots = [], enemies = [];
      let spawnT = 0;
      function fire() {
        if (over) { restartFn(); return; }
        if (cd > 0) return;
        cd = 10; shots.push({ x: 64, y: py, vx: 9 }); beep(660, 0.05, "square");
      }
      function loop() {
        if (!over) {
          if (keys["ArrowUp"] || keys["KeyW"]) py = Math.max(24, py - 5);
          if (keys["ArrowDown"] || keys["KeyS"]) py = Math.min(H - 36, py + 5);
          if (keys["Space"]) fire();
          cd = Math.max(0, cd - 1);
          spawnT++;
          if (spawnT % 42 === 0) enemies.push({ x: W + 20, y: 30 + Math.random() * (H - 80), vx: -(2.4 + Math.min(3, score / 800)) });
          for (let i = shots.length - 1; i >= 0; i--) {
            shots[i].x += shots[i].vx;
            if (shots[i].x > W + 10) { shots.splice(i, 1); continue; }
            for (let j = enemies.length - 1; j >= 0; j--) {
              if (Math.hypot(shots[i].x - enemies[j].x, shots[i].y - enemies[j].y) < 18) {
                enemies.splice(j, 1); shots.splice(i, 1); score += 100; beep(240, 0.08, "sawtooth"); break;
              }
            }
          }
          for (let j = enemies.length - 1; j >= 0; j--) {
            enemies[j].x += enemies[j].vx;
            if (enemies[j].x < 56 && Math.abs(enemies[j].y - py) < 20) {
              enemies.splice(j, 1); hp--; beep(95, 0.18, "sawtooth");
              if (hp <= 0) { over = true; saveBest("defender", score); }
            } else if (enemies[j].x < -20) enemies.splice(j, 1);
          }
        }
        ctx.fillStyle = "#080618"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#4c1d95"; ctx.fillRect(0, H - 24, W, 24);
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath(); ctx.moveTo(64, py); ctx.lineTo(36, py - 12); ctx.lineTo(36, py + 12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#facc15"; for (const s of shots) ctx.fillRect(s.x, s.y - 2, 12, 4);
        ctx.fillStyle = "#f43f5e"; for (const e of enemies) { ctx.beginPath(); ctx.arc(e.x, e.y, 12, 0, Math.PI * 2); ctx.fill(); }
        setHud(`Skor: ${score} • Can: ${"♥".repeat(Math.max(0, hp))} • ↑/↓ + Space`);
        if (over) drawOverlay("GEZEGEN DÜŞTÜ!", `Skor: ${score} • Tekrar için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return { destroy() { cancelAnimationFrame(raf); }, onKey(c) { if (c === "Space") fire(); }, onPointer(t, x, y) { py = Math.max(24, Math.min(H - 36, y)); if (t === "down") fire(); } };
    }

    // 17. SİBER KOŞUCU 8-BİT (Dino Runner)
    function dino() {
      canvas.width = 580; canvas.height = 320;
      const W = canvas.width, H = canvas.height, GY = H - 54;
      let py = GY - 36, vy = 0, jumps = 0, score = 0, spd = 5.2, over = false, raf = 0, t = 0;
      const obs = [];
      function jump() {
        if (over) { restartFn(); return; }
        if (jumps < 2) { vy = -11.2; jumps++; beep(460, 0.08, "square"); }
      }
      function loop() {
        if (!over) {
          t++; score++; spd = 5.2 + Math.min(5, score / 500);
          vy += 0.62; py += vy;
          if (py >= GY - 36) { py = GY - 36; vy = 0; jumps = 0; }
          if (t % 75 === 0) obs.push({ x: W + 20, w: 20 + (Math.random() * 14 | 0), h: 28 + (Math.random() * 20 | 0) });
          for (let i = obs.length - 1; i >= 0; i--) {
            obs[i].x -= spd;
            if (obs[i].x < 88 && obs[i].x + obs[i].w > 56 && py + 36 > GY - obs[i].h) {
              over = true; saveBest("dino", score); beep(90, 0.22, "sawtooth");
            }
            if (obs[i].x < -40) obs.splice(i, 1);
          }
        }
        ctx.fillStyle = "#0c0a1e"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#312e81"; ctx.fillRect(0, GY, W, H - GY);
        ctx.fillStyle = "#ec4899"; ctx.fillRect(0, GY, W, 3);
        ctx.fillStyle = "#22d3ee"; ctx.fillRect(56, py, 32, 36);
        ctx.fillStyle = "#f43f5e"; for (const o of obs) ctx.fillRect(o.x, GY - o.h, o.w, o.h);
        setHud(`Mesafe: ${score} m • Çift Zıplama: Space / ↑`);
        if (over) drawOverlay("ENGELE ÇARPTIN!", `Skor: ${score} • Tekrar için Space / Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return { destroy() { cancelAnimationFrame(raf); }, onKey(c) { if (c === "Space" || c === "ArrowUp" || c === "KeyW") jump(); }, onPointer(t) { if (t === "down") jump(); } };
    }

    // 18. KANYON HELİKOPTERİ
    function heli() {
      canvas.width = 560; canvas.height = 360;
      const W = canvas.width, H = canvas.height;
      let py = H / 2, vy = 0, score = 0, over = false, raf = 0, hold = false, tick = 0;
      const walls = [];
      function loop() {
        if (!over) {
          tick++; score++;
          vy += (hold || keys["Space"] || keys["ArrowUp"]) ? -0.45 : 0.38;
          vy = Math.max(-5.5, Math.min(5.5, vy));
          py += vy;
          if (tick % 48 === 0) walls.push({ x: W + 20, y: 70 + Math.random() * (H - 160), h: 68 });
          if (py < 24 || py > H - 44) { over = true; saveBest("heli", score); beep(95, 0.2, "sawtooth"); }
          for (let i = walls.length - 1; i >= 0; i--) {
            walls[i].x -= 4.2;
            if (walls[i].x < 104 && walls[i].x + 24 > 64 && py + 20 > walls[i].y && py < walls[i].y + walls[i].h) {
              over = true; saveBest("heli", score); beep(95, 0.2, "sawtooth");
            }
            if (walls[i].x < -30) walls.splice(i, 1);
          }
        }
        ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#78350f"; ctx.fillRect(0, 0, W, 22); ctx.fillRect(0, H - 22, W, 22);
        ctx.fillStyle = "#ef4444"; for (const w of walls) ctx.fillRect(w.x, w.y, 24, w.h);
        ctx.fillStyle = "#facc15"; ctx.fillRect(64, py, 38, 18);
        ctx.fillStyle = "#e2e8f0"; ctx.fillRect(58, py - 5, 50, 3);
        setHud(`Skor: ${score} • Yükselmek için Basılı Tut (Space / Tık)`);
        if (over) drawOverlay("HELİKOPTER DÜŞTÜ!", `Skor: ${score} • Yeniden için Tık`);
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (c === "Space" && over) restartFn(); },
        onPointer(t) { if (t === "down") { if (over) restartFn(); else hold = true; } if (t === "up") hold = false; }
      };
    }

    // 19. RETRO HAFIZA SİNYALİ (Simon Says)
    function simon() {
      canvas.width = 440; canvas.height = 420;
      const W = canvas.width, H = canvas.height;
      const PADS = [
        { x: 40, y: 40, col: "#22c55e", hi: "#86efac", f: 330 },
        { x: 230, y: 40, col: "#ef4444", hi: "#fca5a5", f: 440 },
        { x: 40, y: 220, col: "#eab308", hi: "#fef08a", f: 554 },
        { x: 230, y: 220, col: "#38bdf8", hi: "#bae6fd", f: 659 }
      ];
      let seq = [Math.random() * 4 | 0], idx = 0, lit = -1, showing = true, showStep = 0, timer = 0, over = false, raf = 0;
      function draw() {
        ctx.fillStyle = "#080c18"; ctx.fillRect(0, 0, W, H);
        PADS.forEach((p, i) => {
          ctx.fillStyle = lit === i ? p.hi : p.col;
          ctx.fillRect(p.x, p.y, 170, 160);
        });
        setHud(`Seviye: ${seq.length} • ${showing ? "İzle..." : "Sıra Sende! (1-4 veya Tık)"}`);
        if (over) drawOverlay("YANLIŞ SİNYAL!", `Seviye: ${seq.length} • Tekrar için Tık`);
      }
      function press(i) {
        if (over) { restartFn(); return; }
        if (showing) return;
        lit = i; beep(PADS[i].f, 0.14, "triangle");
        setTimeout(() => { lit = -1; }, 180);
        if (seq[idx] === i) {
          idx++;
          if (idx >= seq.length) {
            saveBest("simon", seq.length * 100);
            seq.push(Math.random() * 4 | 0); idx = 0; showing = true; showStep = 0; timer = -25;
          }
        } else { over = true; beep(90, 0.3, "sawtooth"); }
      }
      function loop() {
        if (showing && !over) {
          timer++;
          if (timer === 10) { lit = seq[showStep]; beep(PADS[lit].f, 0.18, "triangle"); }
          if (timer === 32) { lit = -1; }
          if (timer >= 42) { timer = 0; showStep++; if (showStep >= seq.length) showing = false; }
        }
        draw();
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (c === "Digit1") press(0); if (c === "Digit2") press(1); if (c === "Digit3") press(2); if (c === "Digit4") press(3); },
        onPointer(t, x, y) {
          if (t !== "down") return;
          if (over) { restartFn(); return; }
          PADS.forEach((p, i) => { if (x >= p.x && x <= p.x + 170 && y >= p.y && y <= p.y + 160) press(i); });
        }
      };
    }

    // 20. UZAY DÜELLOSU 2P (1P vs AI veya Aynı Klavyede 2P!)
    function duel() {
      canvas.width = 580; canvas.height = 380;
      const W = canvas.width, H = canvas.height;
      let p1 = { y: H / 2, hp: 5, cd: 0 }, p2 = { y: H / 2, hp: 5, cd: 0 }, twoP = false, over = false, winner = "", raf = 0;
      const shots = [];
      function fire1() { if (p1.cd <= 0 && !over) { p1.cd = 18; shots.push({ x: 56, y: p1.y, vx: 8.5, p: 1 }); beep(520, 0.06); } }
      function fire2() { if (p2.cd <= 0 && !over) { p2.cd = 18; shots.push({ x: W - 56, y: p2.y, vx: -8.5, p: 2 }); beep(360, 0.06); } }
      function loop() {
        if (!over) {
          p1.cd = Math.max(0, p1.cd - 1); p2.cd = Math.max(0, p2.cd - 1);
          if (keys["KeyW"]) p1.y = Math.max(26, p1.y - 5);
          if (keys["KeyS"]) p1.y = Math.min(H - 26, p1.y + 5);
          if (keys["Space"] || keys["KeyF"]) fire1();
          if (twoP) {
            if (keys["ArrowUp"]) p2.y = Math.max(26, p2.y - 5);
            if (keys["ArrowDown"]) p2.y = Math.min(H - 26, p2.y + 5);
            if (keys["Enter"] || keys["KeyL"]) fire2();
          } else {
            if (p2.y < p1.y - 12) p2.y += 3.1; else if (p2.y > p1.y + 12) p2.y -= 3.1;
            if (Math.abs(p2.y - p1.y) < 36) fire2();
          }
          for (let i = shots.length - 1; i >= 0; i--) {
            const s = shots[i]; s.x += s.vx;
            if (s.x < 0 || s.x > W) { shots.splice(i, 1); continue; }
            if (s.p === 1 && s.x > W - 56 && Math.abs(s.y - p2.y) < 22) {
              p2.hp--; shots.splice(i, 1); beep(160, 0.12, "sawtooth");
              if (p2.hp <= 0) { over = true; winner = "1. OYUNCU KAZANDI!"; saveBest("duel", 500); }
            } else if (s.p === 2 && s.x < 56 && Math.abs(s.y - p1.y) < 22) {
              p1.hp--; shots.splice(i, 1); beep(120, 0.12, "sawtooth");
              if (p1.hp <= 0) { over = true; winner = twoP ? "2. OYUNCU KAZANDI!" : "YAPAY ZEKA KAZANDI!"; }
            }
          }
        }
        ctx.fillStyle = "#050816"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#38bdf8"; ctx.fillRect(32, p1.y - 18, 22, 36);
        ctx.fillStyle = "#f43f5e"; ctx.fillRect(W - 54, p2.y - 18, 22, 36);
        for (const s of shots) { ctx.fillStyle = s.p === 1 ? "#38bdf8" : "#fb7185"; ctx.fillRect(s.x - 6, s.y - 3, 12, 6); }
        setHud(`P1: ${"♥".repeat(Math.max(0, p1.hp))} | ${twoP ? "P2" : "YZ"}: ${"♥".repeat(Math.max(0, p2.hp))} • [2]: 1P/2P Değiştir`);
        if (over) drawOverlay(winner, "Tekrar için Space / Tık");
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
      return {
        destroy() { cancelAnimationFrame(raf); },
        onKey(c) { if (c === "Digit2") twoP = !twoP; if (c === "Space" && over) restartFn(); },
        onPointer(t, x, y) { p1.y = Math.max(26, Math.min(H - 26, y)); if (t === "down") { if (over) restartFn(); else fire1(); } }
      };
    }

    return { arena, tank, snake, tetris, breakout, invaders, flappy, g2048, asteroids, maze, frogger, pong, mines, bomberman, defender, dino, heli, duel };
  }
  return { createEngines };
})();
