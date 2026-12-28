// High-Definition Multi-Color 3D ASCII Rendering Engine (13 Detailed Themes)

const ASCII_TEMPLATES = [
  {
    id: "seraphim",
    name: "Biblical Seraphim",
    description: "6-winged celestial seraphim with eye-studded golden Ophanim wheels, corona rays, and fiery core.",
    preview: " \\\\  .-=(O)=-.  //\n  \\\\/ (o)@(o) \\// \n  //\\  '-=-'  /\\\\ \n //   / | | \\   \\\\"
  },
  {
    id: "butterfly",
    name: "Morpho Butterfly",
    description: "Detailed flapping swallowtail butterfly with iridescent blue wings, eyespots, and gold margins.",
    preview: "  .-==-.  .-==-. \n /##@@##\\/##@@##\\\n \\==@@==/\\==@@==/\n   '--'    '--'  "
  },
  {
    id: "buildings",
    name: "Neon Skyline",
    description: "High-detail 3D skyscrapers with neon bands, lit amber/cyan windows, spires, and cyber grid.",
    preview: "    |   |===|    \n  |=|*| |#:#| |*|\n  |#:#| |#:#| |#|\n  ==============="
  },
  {
    id: "rocket",
    name: "Starship Rocket",
    description: "Detailed silver-crimson starship with interstage rings, glowing porthole, 4 fins, and jet plume.",
    preview: "       /\\       \n      |()|      \n     /|##|\\     \n      *^^*      "
  },
  {
    id: "sword",
    name: "Excalibur Sword",
    description: "Diamond-beveled steel blade with central fuller, ruby-set gold crossguard, and ribbed hilt.",
    preview: "        ^        \n       |||       \n    ===+++===    \n        #        "
  },
  {
    id: "squares",
    name: "Tesseract Squares",
    description: "High-res 4D-projected nested geometric squares with luminous vertices and prismatic edges.",
    preview: " +-------------+ \n | +---------+ | \n | |  [###]  | | \n +-------------+ "
  },
  {
    id: "shapes",
    name: "Sacred Polyhedra",
    description: "Crystalline octahedron with glowing inner core and twin counter-rotating orbital rings.",
    preview: "       /\\       \n     /##\\\\     \n     \\@@//     \n       \\/       "
  },
  {
    id: "torus",
    name: "Chromatic Torus",
    description: "Ultra-smooth 3D ASCII torus with iridescent metallic copper-gold, cyan, and violet reflections.",
    preview: "   .::===::.\n .==##@@@##==.\n ==@@:: ::@@==\n '==##@@@##=='"
  },
  {
    id: "cube",
    name: "Prismatic Cube",
    description: "Detailed spinning 3D cube with beveled recessed frames and 6 luminous jewel-toned faces.",
    preview: "  +---------+\n /|  #####  /|\n+---------+ |\n| /       |/"
  },
  {
    id: "terrain",
    name: "Alpine Terrain",
    description: "High-res topographic 3D mountain waves from shimmering ocean valleys to snow-capped peaks.",
    preview: "  . . : : * * :\n . : = # @ # = .\n: = # @ @ @ # =\n . : = # = : ."
  },
  {
    id: "planet",
    name: "Saturn Planet",
    description: "Banded gas giant with Great Storm oval and multi-ring icy system with Cassini division.",
    preview: "    .::===::.\n---==##@@@##==---\n  '==##@@@##=='\n    '::===::'"
  },
  {
    id: "helix",
    name: "Bio DNA Helix",
    description: "High-detail twin-strand cyan & magenta molecular helix with phosphate beads and glowing rungs.",
    preview: "  @---===---#\n   #--===--@\n    @--=--#\n   #--===--@"
  },
  {
    id: "mobius",
    name: "Möbius Ribbon",
    description: "High-density twisted 3D Möbius strip with bright luminous borders and spectral shading.",
    preview: "  .==##@@##==.\n /@@--    --##\\\n \\##--    --@@/\n  '==##@@##=='"
  }
];

const THEME_COLORS = {
  realistic: null,
  violet: [155, 135, 245],
  emerald: [61, 220, 151],
  amber: [246, 185, 59],
  cyan: [56, 217, 245],
  crimson: [255, 94, 126],
  cyberpunk90s: [255, 42, 164],
  fruity90s: [0, 218, 255],
  win95: [0, 188, 188]
};

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255)
  ];
}

class Ascii3DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.template = "seraphim";
    this.theme = "realistic";
    this.speed = 1.0;
    this.scaleFactor = 1.0;
    this.running = false;
    this.time = 0;
    this.lastTs = 0;
    // Rich 20-step luminance ramp for crisp, high-definition shading
    this.chars = " .'`^,:;~-+*=?%#&$@";
    this.cols = 140;
    this.rows = 58;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width - 32));
    const h = Math.max(240, Math.floor(rect.height - 32));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = w;
    this.viewH = h;

    // Higher-definition monospace cell grid
    this.cellW = 6.5;
    this.cellH = 11.5;
    this.cols = Math.max(64, Math.min(196, Math.floor(w / this.cellW)));
    this.rows = Math.max(30, Math.min(84, Math.floor(h / this.cellH)));
  }

  setTemplate(tpl) {
    if (ASCII_TEMPLATES.some((t) => t.id === tpl)) {
      this.template = tpl;
    }
  }

  setTheme(theme) {
    if (theme in THEME_COLORS) {
      this.theme = theme;
    }
  }

  setSpeed(speed) {
    this.speed = Math.max(0.2, Math.min(3.0, Number(speed) || 1.0));
  }

  setScale(scale) {
    this.scaleFactor = Math.max(0.4, Math.min(2.0, Number(scale) || 1.0));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.time += dt * this.speed;
      this.renderFrame();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }

  fitScale(cols, rows) {
    return Math.min((cols * 0.44) / 1.65, rows * 0.37) * this.scaleFactor;
  }

  renderFrame() {
    const { cols, rows, ctx, viewW, viewH } = this;
    const total = cols * rows;
    const zbuf = new Float32Array(total).fill(-1e9);
    const lbuf = new Float32Array(total).fill(-1);
    const rbuf = new Uint8Array(total);
    const gbuf = new Uint8Array(total);
    const bbuf = new Uint8Array(total);

    const tint = THEME_COLORS[this.theme];

    const plot = (x, y, z, lum, rgb = [155, 135, 245]) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if (ix < 0 || ix >= cols || iy < 0 || iy >= rows) return;
      const idx = iy * cols + ix;
      if (z > zbuf[idx]) {
        zbuf[idx] = z;
        lbuf[idx] = Math.max(0.1, Math.min(1, lum));
        if (tint) {
          rbuf[idx] = Math.round(rgb[0] * 0.35 + tint[0] * 0.65);
          gbuf[idx] = Math.round(rgb[1] * 0.35 + tint[1] * 0.65);
          bbuf[idx] = Math.round(rgb[2] * 0.35 + tint[2] * 0.65);
        } else {
          rbuf[idx] = rgb[0];
          gbuf[idx] = rgb[1];
          bbuf[idx] = rgb[2];
        }
      }
    };

    switch (this.template) {
      case "seraphim": this.renderSeraphim(plot, cols, rows, this.time); break;
      case "butterfly": this.renderButterfly(plot, cols, rows, this.time); break;
      case "buildings": this.renderBuildings(plot, cols, rows, this.time); break;
      case "rocket": this.renderRocket(plot, cols, rows, this.time); break;
      case "sword": this.renderSword(plot, cols, rows, this.time); break;
      case "squares": this.renderSquares(plot, cols, rows, this.time); break;
      case "shapes": this.renderShapes(plot, cols, rows, this.time); break;
      case "cube": this.renderCube(plot, cols, rows, this.time); break;
      case "terrain": this.renderTerrain(plot, cols, rows, this.time); break;
      case "planet": this.renderPlanet(plot, cols, rows, this.time); break;
      case "helix": this.renderHelix(plot, cols, rows, this.time); break;
      case "mobius": this.renderMobius(plot, cols, rows, this.time); break;
      case "torus":
      default:
        this.renderTorus(plot, cols, rows, this.time);
        break;
    }

    ctx.clearRect(0, 0, viewW, viewH);
    const offsetX = (viewW - cols * this.cellW) * 0.5;
    const offsetY = (viewH - rows * this.cellH) * 0.44;

    ctx.font = `600 10.5px "SF Mono", "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = "top";

    const maxIdx = this.chars.length - 1;
    for (let y = 0; y < rows; y++) {
      const py = offsetY + y * this.cellH;
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const lum = lbuf[idx];
        if (lum < 0) continue;
        const ch = this.chars[Math.min(maxIdx, Math.floor(lum * maxIdx))];
        const alpha = 0.38 + lum * 0.62;
        ctx.fillStyle = `rgba(${rbuf[idx]}, ${gbuf[idx]}, ${bbuf[idx]}, ${alpha.toFixed(2)})`;
        ctx.fillText(ch, offsetX + x * this.cellW, py);
      }
    }
  }

  project3D(x, y, z, ax, ay, dist, scale, cols, rows) {
    const cx = Math.cos(ax), sx = Math.sin(ax);
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x2 = x * cy + z1 * sy;
    const z2 = -x * sy + z1 * cy;
    const ooz = 1 / (z2 + dist);
    return {
      px: cols * 0.5 + scale * ooz * x2 * 1.68,
      py: rows * 0.45 - scale * ooz * y1 * 0.94,
      ooz,
      z2
    };
  }

  // 1. BIBLICALLY ACCURATE SERAPHIM (High-detail 6 feathered wings + 3 eye-studded Ophanim wheels + corona rays)
  renderSeraphim(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.48;
    const baseAy = Math.sin(t * 0.45) * 0.35;
    const baseAx = 0.14 + Math.cos(t * 0.35) * 0.08;

    // Radiant celestial corona rays behind the core
    for (let ray = 0; ray < 12; ray++) {
      const ra = (ray / 12) * Math.PI * 2 + t * 0.25;
      const len = 0.85 + 0.22 * Math.sin(t * 3 + ray);
      for (let r = 0.58; r <= len; r += 0.05) {
        const p = this.project3D(r * Math.cos(ra), r * Math.sin(ra), -0.1, baseAx, baseAy, 5.4, scale, cols, rows);
        plot(p.px, p.py, p.ooz, 0.72 * (1 - (r - 0.55) / 0.65), [255, 224, 130]);
      }
    }

    // Central Watching Eye & White-Hot Celestial Core
    const coreR = 0.56;
    for (let lat = -Math.PI / 2; lat <= Math.PI / 2; lat += 0.065) {
      for (let lon = 0; lon < Math.PI * 2; lon += 0.065) {
        const x = coreR * Math.cos(lat) * Math.sin(lon);
        const y = coreR * Math.sin(lat);
        const z = coreR * Math.cos(lat) * Math.cos(lon);
        const p = this.project3D(x, y, z, baseAx, baseAy, 5.4, scale, cols, rows);

        const frontDist = Math.hypot(x * 1.2, y * 1.65);
        let rgb = [255, 214, 96];
        let lum = 0.9;
        if (z > 0.18 && frontDist < 0.3) {
          if (frontDist < 0.08) { rgb = [18, 30, 52]; lum = 0.45; }        // Deep pupil
          else if (frontDist < 0.16) { rgb = [64, 240, 255]; lum = 1.0; }  // Glowing cyan iris
          else { rgb = [255, 255, 255]; lum = 0.98; }                      // Pure white sclera
        } else if (z < 0) {
          rgb = [255, 128, 42];
          lum = 0.62;
        }
        plot(p.px, p.py, p.ooz + 0.008, lum, rgb);
      }
    }

    // 3 Interlocking Gyroscopic Golden Ophanim Wheels Studded with Detailed Eyes
    const rings = [
      { r: 1.12, rx: t * 0.85, ry: t * 0.55, band: 0.13, eyeCount: 10 },
      { r: 1.56, rx: -t * 0.6, ry: t * 0.95, band: 0.14, eyeCount: 14 },
      { r: 1.98, rx: t * 0.42, ry: -t * 0.72, band: 0.12, eyeCount: 18 }
    ];

    for (const ring of rings) {
      const crx = Math.cos(ring.rx), srx = Math.sin(ring.rx);
      const cry = Math.cos(ring.ry), sry = Math.sin(ring.ry);

      for (let a = 0; a < Math.PI * 2; a += 0.028) {
        const eyePhase = ((a / (Math.PI * 2)) * ring.eyeCount) % 1;
        const eyeOffset = Math.abs(eyePhase - 0.5);
        const isEye = eyeOffset < 0.15;
        const isIris = eyeOffset < 0.065;
        const isPupil = eyeOffset < 0.025;

        for (let b = -ring.band; b <= ring.band; b += 0.036) {
          const x0 = (ring.r + b) * Math.cos(a);
          const y0 = (ring.r + b) * Math.sin(a);
          const z0 = b * 0.35;

          const y1 = y0 * crx - z0 * srx;
          const z1 = y0 * srx + z0 * crx;
          const x2 = x0 * cry + z1 * sry;
          const z2 = -x0 * sry + z1 * cry;

          const p = this.project3D(x2, y1, z2, baseAx, baseAy, 5.4, scale, cols, rows);
          let rgb;
          let lum;
          if (isPupil && Math.abs(b) < 0.03) {
            rgb = [20, 32, 58];
            lum = 0.5;
          } else if (isIris && Math.abs(b) < 0.055) {
            rgb = [72, 242, 255];
            lum = 1.0;
          } else if (isEye && Math.abs(b) < 0.095) {
            rgb = [255, 252, 242];
            lum = 0.96;
          } else {
            const isRim = Math.abs(Math.abs(b) - ring.band) < 0.038;
            const fire = 0.5 + 0.5 * Math.sin(a * 5 + t * 3);
            rgb = isRim ? [255, 236, 150] : (fire > 0.45 ? [255, 194, 62] : [245, 110, 38]);
            lum = isRim ? 0.92 : (0.55 + 0.38 * fire);
          }
          plot(p.px, p.py, p.ooz, lum, rgb);
        }
      }
    }

    // 6 Sweeping Feathered Seraphim Wings (detailed feather barbs & glowing quills)
    const wingPairs = [
      { yOff: 0.58, tilt: 0.62, span: 2.38, phase: 0.0 },
      { yOff: 0.0, tilt: 0.04, span: 2.65, phase: 0.8 },
      { yOff: -0.58, tilt: -0.52, span: 2.25, phase: 1.6 }
    ];

    for (const pair of wingPairs) {
      const flap = Math.sin(t * 2.5 + pair.phase) * 0.3;
      for (const side of [-1, 1]) {
        for (let u = 0.2; u <= 1.0; u += 0.032) {
          const featherWidth = Math.sin(u * Math.PI) * 0.54;
          for (let v = -featherWidth; v <= featherWidth; v += 0.042) {
            const barb = Math.sin(u * 26 + Math.abs(v) * 14);
            const localX = u * pair.span;
            const localY = pair.yOff + localX * Math.sin(pair.tilt) + v;
            const localZ = -0.35 - Math.sin(u * Math.PI * 0.85) * 0.55 + localX * Math.sin(flap) * 0.45;
            const x3 = side * localX * Math.cos(flap * 0.65);

            const p = this.project3D(x3, localY, localZ, baseAx, baseAy, 5.4, scale, cols, rows);
            const isTip = u > 0.83;
            const isQuill = Math.abs(v) < 0.045;
            const rgb = isTip
              ? [255, 108, 52]
              : (isQuill ? [255, 252, 232] : (barb > 0 ? [250, 230, 184] : [224, 186, 128]));
            const lum = isTip ? 0.94 : (isQuill ? 0.98 : 0.6 + 0.28 * (1 - u) + barb * 0.08);
            plot(p.px, p.py, p.ooz, lum, rgb);
          }
        }
      }
    }
  }

  // 2. MORPHO BUTTERFLY (Swallowtail wings, iridescent blue gradient, eyespots, dark veins, segmented body)
  renderButterfly(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.56;
    const flap = Math.sin(t * 4.0) * 0.72 + 0.15;
    const ay = Math.sin(t * 0.65) * 0.42;
    const ax = 0.24 + Math.cos(t * 0.5) * 0.1;

    for (const side of [-1, 1]) {
      for (let u = 0.08; u <= 1.0; u += 0.03) {
        for (let a = -1.3; a <= 1.38; a += 0.036) {
          const lobe = a >= 0
            ? (1.82 * Math.sin(a * 1.28 + 0.42) + 0.52)
            : (1.32 * Math.cos(a * 1.38) + 0.36 + (Math.abs(a + 0.9) < 0.18 ? 0.38 : 0)); // Swallowtail tip
          const wx = u * Math.max(0.14, lobe);
          const wy = u * Math.sin(a) * 1.48 + 0.14;
          const x3 = side * wx * Math.cos(flap);
          const z3 = wx * Math.sin(flap);

          const p = this.project3D(x3, wy, z3, ax, ay, 5.2, scale, cols, rows);
          const isOuterBorder = u > 0.87;
          const isSpot = isOuterBorder && Math.sin(a * 14) > 0.55;
          const isEyespot = Math.hypot((u - 0.62) * 2.2, (a + 0.45) * 1.1) < 0.26;
          const isVein = Math.abs(Math.sin(a * 6.5)) < 0.095;

          let rgb;
          let lum;
          if (isSpot) { rgb = [255, 224, 112]; lum = 0.98; }
          else if (isOuterBorder) { rgb = [38, 44, 86]; lum = 0.45; }
          else if (isEyespot) { rgb = [255, 186, 66]; lum = 0.95; }
          else if (isVein) { rgb = [34, 48, 96]; lum = 0.4; }
          else if (u < 0.45) { rgb = [56, 230, 255]; lum = 0.82 + 0.16 * Math.cos(flap); }
          else { rgb = [62, 132, 255]; lum = 0.65 + 0.3 * Math.cos(flap); }

          plot(p.px, p.py, p.ooz, lum, rgb);
        }
      }
    }

    // Segmented thorax & abdomen + clubbed antennae
    for (let by = -1.08; by <= 0.95; by += 0.045) {
      const r = by > 0.2 && by < 0.7 ? 0.12 : 0.075;
      for (let a = 0; a < Math.PI * 2; a += 0.6) {
        const p = this.project3D(r * Math.cos(a), by, r * Math.sin(a) + 0.06, ax, ay, 5.2, scale, cols, rows);
        const stripe = Math.sin(by * 18) > 0;
        plot(p.px, p.py, p.ooz + 0.01, 0.9, stripe ? [242, 184, 96] : [140, 96, 52]);
      }
    }
    for (const side of [-1, 1]) {
      for (let s = 0; s <= 1; s += 0.06) {
        const p = this.project3D(side * s * 0.48, 0.95 + s * 0.56, s * 0.22, ax, ay, 5.2, scale, cols, rows);
        plot(p.px, p.py, p.ooz + 0.012, s > 0.85 ? 1.0 : 0.82, [255, 220, 118]);
      }
    }
  }

  // 3. NEON CITY SKYLINE (Ultra-dense skyscrapers + neon bands + lit windows + spires + ground grid)
  renderBuildings(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.46;
    const ay = Math.sin(t * 0.42) * 0.52;
    const ax = 0.24;
    const yBase = -1.35;

    const towers = [
      { x: -1.9, z: -0.35, w: 0.34, h: 1.45, hue: [88, 128, 198], neon: [255, 64, 152] },
      { x: -1.08, z: 0.25, w: 0.42, h: 2.15, hue: [106, 152, 224], neon: [56, 232, 255] },
      { x: -0.15, z: -0.15, w: 0.5, h: 2.8, hue: [92, 142, 218], neon: [255, 198, 72] },
      { x: 0.88, z: 0.22, w: 0.42, h: 2.02, hue: [104, 148, 216], neon: [185, 118, 255] },
      { x: 1.75, z: -0.32, w: 0.34, h: 1.52, hue: [86, 124, 194], neon: [61, 220, 151] }
    ];

    // Luminous cyber city ground grid
    for (let gx = -2.5; gx <= 2.5; gx += 0.11) {
      for (let gz = -1.15; gz <= 1.15; gz += 0.16) {
        const isGridLine = Math.abs((gx * 2) % 1) < 0.14 || Math.abs((gz * 2) % 1) < 0.16;
        if (!isGridLine) continue;
        const p = this.project3D(gx, yBase, gz, ax, ay, 5.4, scale, cols, rows);
        plot(p.px, p.py, p.ooz, 0.46, [56, 198, 255]);
      }
    }

    for (const b of towers) {
      const yTop = yBase + b.h;
      const step = 0.048;

      for (let y = yBase; y <= yTop; y += step) {
        const winRow = Math.floor((y - yBase) * 6.0) % 2 === 0;
        const isRoofEdge = yTop - y < step * 1.25;
        const isNeonBand = Math.abs(y - (yTop - 0.35)) < step * 1.1;

        for (let s = -b.w; s <= b.w; s += step) {
          const winCol = Math.floor((s + b.w) * 7.0) % 2 === 0;
          const isCorner = Math.abs(Math.abs(s) - b.w) < step * 1.15;
          const isLit = !isCorner && !isRoofEdge && !isNeonBand && winRow && winCol && Math.sin(b.x * 11 + y * 9 + s * 6) > -0.28;
          const winColor = Math.sin(b.x * 5 + y * 4) > 0 ? [255, 214, 96] : [64, 232, 255];
          const edgeColor = [184, 218, 255];

          const faces = [
            [b.x + s, y, b.z + b.w],
            [b.x + s, y, b.z - b.w],
            [b.x + b.w, y, b.z + s],
            [b.x - b.w, y, b.z + s]
          ];
          for (const [fx, fy, fz] of faces) {
            const p = this.project3D(fx, fy, fz, ax, ay, 5.4, scale, cols, rows);
            const col = isNeonBand ? b.neon : (isRoofEdge || isCorner ? edgeColor : (isLit ? winColor : b.hue));
            const lum = isNeonBand ? 1.0 : (isLit ? 0.96 : (isRoofEdge || isCorner ? 0.84 : 0.42));
            plot(p.px, p.py, p.ooz, lum, col);
          }
        }
      }

      if (b.h > 1.8) {
        for (let sy = yTop; sy <= yTop + 0.48; sy += 0.045) {
          const p = this.project3D(b.x, sy, b.z, ax, ay, 5.4, scale, cols, rows);
          plot(p.px, p.py, p.ooz + 0.004, 0.85, [212, 232, 255]);
        }
        const beacon = this.project3D(b.x, yTop + 0.5, b.z, ax, ay, 5.4, scale, cols, rows);
        const blink = 0.62 + 0.38 * Math.sin(t * 5.5 + b.x * 3);
        plot(beacon.px, beacon.py, beacon.ooz + 0.01, blink, [255, 64, 92]);
      }
    }
  }

  // 4. STARSHIP ROCKET (Metallic hull + interstage rings + porthole rim + 4 fins + layered fiery jet)
  renderRocket(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.6;
    const ay = t * 1.05;
    const ax = 0.18;
    const hover = Math.sin(t * 3.5) * 0.1;

    for (let y = -0.95; y <= 1.65; y += 0.045) {
      const r = y > 0.72 ? Math.max(0.03, 0.56 * (1 - (y - 0.72) / 0.96)) : 0.56;
      const isRing = Math.abs(y + 0.35) < 0.05 || Math.abs(y - 0.72) < 0.05;
      for (let a = 0; a < Math.PI * 2; a += 0.095) {
        const x = r * Math.cos(a);
        const z = r * Math.sin(a);
        const p = this.project3D(x, y + hover, z, ax, ay, 5.2, scale, cols, rows);

        const portDist = Math.hypot((y - 0.25) * 1.25, Math.sin(a - Math.PI / 2) * 0.55);
        let rgb = [224, 232, 244];
        let lum = Math.max(0.28, (x * 0.52 + z * 0.68 + 0.92) / 1.72);

        if (y > 0.78) { rgb = [242, 72, 92]; }
        else if (isRing) { rgb = [110, 128, 158]; lum = 0.72; }
        else if (z > 0.32 && portDist < 0.26) {
          rgb = portDist < 0.18 ? [64, 224, 255] : [255, 214, 96]; // Cyan glass + gold rim
          lum = 1.0;
        }
        plot(p.px, p.py, p.ooz, lum, rgb);
      }
    }

    // 4 Swept Crimson Fins with white leading trim
    for (let f = 0; f < 4; f++) {
      const fa = (f * Math.PI) / 2;
      for (let r = 0.56; r <= 1.16; r += 0.055) {
        const yTop = -0.22 - (r - 0.56) * 0.82;
        for (let y = -1.08; y <= yTop; y += 0.055) {
          const isTrim = yTop - y < 0.07;
          const p = this.project3D(r * Math.cos(fa), y + hover, r * Math.sin(fa), ax, ay, 5.2, scale, cols, rows);
          plot(p.px, p.py, p.ooz, isTrim ? 0.98 : 0.82, isTrim ? [245, 248, 255] : [235, 64, 86]);
        }
      }
    }

    // Layered multi-tone fiery exhaust plume
    for (let y = -1.0; y >= -2.25; y -= 0.05) {
      const d = -1.0 - y;
      const spread = Math.max(0.04, 0.44 * (1 - d / 1.32));
      for (let a = 0; a < Math.PI * 2; a += 0.26) {
        const jitter = Math.sin(t * 19 + y * 12 + a * 2) * 0.07;
        const p = this.project3D((spread + jitter) * Math.cos(a), y + hover, (spread + jitter) * Math.sin(a), ax, ay, 5.2, scale, cols, rows);
        const rgb = d < 0.35 ? [255, 255, 210] : (d < 0.78 ? [255, 184, 52] : [255, 72, 42]);
        plot(p.px, p.py, p.ooz, Math.max(0.25, 0.98 - d * 0.5), rgb);
      }
    }
  }

  // 5. EXCALIBUR SWORD (Diamond-beveled steel blade + central fuller + ruby-set gold crossguard + ribbed hilt)
  renderSword(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.56;
    const ay = t * 1.0;
    const ax = 0.16;

    // Beveled Steel Blade with central fuller groove
    for (let y = -0.55; y <= 2.12; y += 0.042) {
      const halfW = y > 1.56 ? 0.26 * (1 - (y - 1.56) / 0.58) : 0.26;
      for (let x = -halfW; x <= halfW; x += 0.032) {
        const z = (halfW - Math.abs(x)) * 0.58;
        const isEdge = Math.abs(Math.abs(x) - halfW) < 0.04;
        const isFuller = Math.abs(x) < 0.045 && y < 1.35;
        for (const zs of [-z, z]) {
          const p = this.project3D(x, y, zs, ax, ay, 5.4, scale, cols, rows);
          const rgb = isEdge ? [250, 253, 255] : (isFuller ? [118, 146, 178] : [184, 206, 228]);
          plot(p.px, p.py, p.ooz, isEdge ? 1.0 : (isFuller ? 0.55 : 0.8), rgb);
        }
      }
    }

    // Ornate Winged Gold Crossguard + Central Ruby Gem
    for (let x = -1.02; x <= 1.02; x += 0.045) {
      const curve = Math.abs(x) * 0.12;
      for (let y = -0.74; y <= -0.5; y += 0.045) {
        const isRuby = Math.hypot(x * 1.8, (y + 0.62) * 2.2) < 0.22;
        const p = this.project3D(x, y + curve, 0.08, ax, ay, 5.4, scale, cols, rows);
        plot(p.px, p.py, p.ooz + 0.006, 0.98, isRuby ? [255, 58, 96] : [255, 208, 76]);
      }
    }

    // Ribbed Crimson-Gold Grip + Faceted Pommel
    for (let y = -1.7; y <= -0.72; y += 0.045) {
      const isPommel = y < -1.44;
      const r = isPommel ? 0.23 * Math.sin(((y + 1.7) / 0.26) * Math.PI) + 0.06 : 0.12;
      const isGoldWrap = !isPommel && Math.sin(y * 28) > 0.55;
      for (let a = 0; a < Math.PI * 2; a += 0.35) {
        const p = this.project3D(r * Math.cos(a), y, r * Math.sin(a), ax, ay, 5.4, scale, cols, rows);
        const rgb = isPommel || isGoldWrap ? [255, 208, 76] : [208, 52, 76];
        plot(p.px, p.py, p.ooz, isPommel ? 0.95 : 0.84, rgb);
      }
    }
  }

  // 6. TESSERACT / NESTED SQUARES (High-res glowing edges + bright corner vertices)
  renderSquares(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const layers = [
      { size: 1.38, speed: 0.7, rgb: [56, 217, 245] },
      { size: 0.96, speed: -1.0, rgb: [185, 118, 255] },
      { size: 0.56, speed: 1.35, rgb: [255, 198, 72] }
    ];

    const drawEdge = (p1, p2, rgb) => {
      for (let s = 0; s <= 1; s += 0.025) {
        const x = p1[0] + (p2[0] - p1[0]) * s;
        const y = p1[1] + (p2[1] - p1[1]) * s;
        const z = p1[2] + (p2[2] - p1[2]) * s;
        const pr = this.project3D(x, y, z, t * 0.45, t * 0.75, 5.0, scale, cols, rows);
        plot(pr.px, pr.py, pr.ooz, 0.95, rgb);
      }
    };

    const corners = [];
    for (const layer of layers) {
      const h = layer.size;
      const a = t * layer.speed;
      const c = Math.cos(a), s = Math.sin(a);
      const pts = [
        [-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h],
        [-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]
      ].map(([x, y, z]) => [x * c - z * s, y, x * s + z * c]);
      corners.push(pts);

      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7]
      ];
      for (const [i, j] of edges) drawEdge(pts[i], pts[j], layer.rgb);
      for (const pt of pts) {
        const pr = this.project3D(pt[0], pt[1], pt[2], t * 0.45, t * 0.75, 5.0, scale, cols, rows);
        plot(pr.px, pr.py, pr.ooz + 0.01, 1.0, [255, 255, 255]);
      }
    }
    for (let i = 0; i < 8; i++) {
      drawEdge(corners[0][i], corners[1][i], [61, 220, 151]);
      drawEdge(corners[1][i], corners[2][i], [255, 94, 158]);
    }
  }

  // 7. SACRED POLYHEDRA (Dense Octahedron + glowing inner crystal + twin counter-rotating rings)
  renderShapes(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const ay = t * 0.9;
    const ax = t * 0.42;
    const R = 1.48;
    const faceColors = [[56, 217, 245], [61, 220, 151], [255, 198, 72], [255, 94, 126]];

    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const color = faceColors[(sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)];
          for (let u = 0; u <= 1; u += 0.05) {
            for (let v = 0; v <= 1 - u; v += 0.05) {
              const w = 1 - u - v;
              const p = this.project3D(sx * u * R, sy * v * R, sz * w * R, ax, ay, 5.2, scale, cols, rows);
              const isEdge = u < 0.06 || v < 0.06 || w < 0.06;
              plot(p.px, p.py, p.ooz, isEdge ? 1.0 : 0.7, isEdge ? [255, 255, 255] : color);
            }
          }
        }
      }
    }

    // Twin counter-rotating orbital diamond rings
    for (let a = 0; a < Math.PI * 2; a += 0.032) {
      const p1 = this.project3D(2.08 * Math.cos(a), 0.35 * Math.sin(a * 2 + t), 2.08 * Math.sin(a), 0.42, -t * 0.6, 5.2, scale, cols, rows);
      plot(p1.px, p1.py, p1.ooz, 0.94, [255, 214, 96]);
      const p2 = this.project3D(1.85 * Math.cos(a), 1.85 * Math.sin(a), 0.25 * Math.cos(a * 3), -0.5, t * 0.75, 5.2, scale, cols, rows);
      plot(p2.px, p2.py, p2.ooz, 0.86, [72, 232, 255]);
    }
  }

  // 8. CHROMATIC TORUS (Ultra-smooth iridescent metallic reflections)
  renderTorus(plot, cols, rows, t) {
    const A = t * 0.9, B = t * 0.55;
    const cosA = Math.cos(A), sinA = Math.sin(A);
    const cosB = Math.cos(B), sinB = Math.sin(B);
    const R1 = 1.0, R2 = 2.15, K2 = 5.8;
    const scale = this.fitScale(cols, rows) * 1.38;

    for (let theta = 0; theta < Math.PI * 2; theta += 0.048) {
      const cosT = Math.cos(theta), sinT = Math.sin(theta);
      for (let phi = 0; phi < Math.PI * 2; phi += 0.025) {
        const cosP = Math.cos(phi), sinP = Math.sin(phi);
        const cx = R2 + R1 * cosT, cy = R1 * sinT;
        const x = cx * (cosB * cosP + sinA * sinB * sinP) - cy * cosA * sinB;
        const y = cx * (sinB * cosP - sinA * cosB * sinP) + cy * cosA * cosB;
        const z = K2 + cosA * cx * sinP + cy * sinA;
        const ooz = 1 / z;
        const xp = cols * 0.5 + scale * ooz * x * 1.68;
        const yp = rows * 0.45 - scale * ooz * y * 0.94;
        const lum = (cosP * cosT * sinB - cosA * cosT * sinP - sinA * sinT + cosB * (cosA * sinT - cosT * sinA * sinP) + 1.45) / 2.75;
        const rgb = hslToRgb((phi * 57 + theta * 28 + t * 40) % 360, 0.82, 0.6);
        plot(xp, yp, ooz, lum, rgb);
      }
    }
  }

  // 9. PRISMATIC CUBE (Dense jewel-toned faces with beveled inner frames)
  renderCube(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const ax = t * 0.72, ay = t * 1.0;
    const half = 1.18;
    for (let u = -half; u <= half; u += 0.082) {
      for (let v = -half; v <= half; v += 0.082) {
        const au = Math.abs(u), av = Math.abs(v);
        const isEdge = Math.abs(au - half) < 0.1 || Math.abs(av - half) < 0.1;
        const isInnerFrame = Math.abs(Math.max(au, av) - half * 0.58) < 0.08;
        const faces = [
          [u, v, half, [56, 217, 245]],
          [u, v, -half, [155, 135, 245]],
          [half, u, v, [61, 220, 151]],
          [-half, u, v, [255, 94, 126]],
          [u, half, v, [246, 185, 59]],
          [u, -half, v, [235, 132, 82]]
        ];
        for (const [fx, fy, fz, col] of faces) {
          const p = this.project3D(fx, fy, fz, ax, ay, 4.8, scale, cols, rows);
          plot(p.px, p.py, p.ooz, isEdge ? 1.0 : (isInnerFrame ? 0.9 : 0.62), isEdge ? [255, 255, 255] : col);
        }
      }
    }
  }

  // 10. ALPINE TERRAIN (High-density topographic ocean -> forest -> rock -> snow peaks)
  renderTerrain(plot, cols, rows, t) {
    const pitch = 0.72;
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const scale = this.fitScale(cols, rows) * 1.48;

    for (let gz = -2.4; gz <= 2.4; gz += 0.095) {
      for (let gx = -3.2; gx <= 3.2; gx += 0.075) {
        const wave =
          Math.sin(gx * 1.35 + t * 1.5) * 0.45 +
          Math.cos(gz * 1.5 - t * 1.2) * 0.4 +
          Math.sin((gx + gz) * 0.9 + t) * 0.25;
        const yRot = wave * cosP - gz * sinP;
        const zRot = wave * sinP + gz * cosP + 5.2;
        const ooz = 1 / zRot;
        const px = cols * 0.5 + scale * ooz * gx * 1.65;
        const py = rows * 0.46 - scale * ooz * yRot * 0.96;
        const norm = (wave + 1.1) / 2.2;
        let rgb;
        if (norm < 0.28) rgb = [46, 134, 245];
        else if (norm < 0.56) rgb = [54, 208, 136];
        else if (norm < 0.78) rgb = [214, 152, 92];
        else rgb = [248, 252, 255];
        plot(px, py, ooz, Math.max(0.28, norm), rgb);
      }
    }
  }

  // 11. SATURN PLANET (Storm bands + Great Storm oval + multi-ring Cassini division)
  renderPlanet(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const tilt = 0.42;
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const R = 1.12;

    for (let lat = -Math.PI / 2; lat <= Math.PI / 2; lat += 0.052) {
      const cosLat = Math.cos(lat), sinLat = Math.sin(lat);
      const band = Math.sin(lat * 8);
      for (let lon = 0; lon < Math.PI * 2; lon += 0.045) {
        const rotLon = lon + t * 0.55;
        const x = R * cosLat * Math.cos(rotLon);
        const y = R * sinLat;
        const z = R * cosLat * Math.sin(rotLon);
        const ooz = 1 / (z + 4.8);
        const px = cols * 0.5 + scale * ooz * x * 1.68;
        const py = rows * 0.45 - scale * ooz * y * 0.94;
        const isStorm = Math.hypot((lat + 0.35) * 3.2, Math.sin(lon - 1.2) * 2.4) < 0.42;
        const rgb = isStorm
          ? [242, 112, 74]
          : (band > 0.25 ? [248, 206, 128] : (band > -0.25 ? [220, 160, 96] : [188, 122, 82]));
        const lum = Math.max(0.18, (x * 0.55 + y * 0.45 - z * 0.7 + 1.12) / 2.08);
        plot(px, py, ooz, lum, rgb);
      }
    }

    // Multi-ring system with crisp Cassini division gap
    for (let r = 1.48; r <= 2.42; r += 0.065) {
      if (r > 1.88 && r < 2.02) continue; // Cassini Division gap
      const ringRgb = r < 1.88 ? [174, 228, 250] : [224, 242, 255];
      for (let a = 0; a < Math.PI * 2; a += 0.03) {
        const rx = r * Math.cos(a + t * 0.85);
        const rz0 = r * Math.sin(a + t * 0.85);
        const ry = -rz0 * sinT;
        const rz = rz0 * cosT;
        const ooz = 1 / (rz + 4.8);
        const px = cols * 0.5 + scale * ooz * rx * 1.68;
        const py = rows * 0.45 - scale * ooz * ry * 0.94;
        plot(px, py, ooz, 0.58 + 0.35 * Math.sin(a * 3 + t * 2), ringRgb);
      }
    }
  }

  // 12. BIO DNA HELIX (Thick double-strand tubes + phosphate beads + glowing base-pair rungs)
  renderHelix(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const radius = 1.08;

    for (let y = -2.2; y <= 2.2; y += 0.042) {
      const angle = y * 2.1 + t * 1.45;
      for (let strand = 0; strand < 2; strand++) {
        const a = angle + strand * Math.PI;
        const x = radius * Math.cos(a);
        const z = radius * Math.sin(a);
        const ooz = 1 / (z + 4.8);
        const px = cols * 0.5 + scale * ooz * x * 1.72;
        const py = rows * 0.45 - scale * ooz * y * 0.94;
        const lum = 0.5 + 0.5 * ((1 - z / radius) * 0.5);
        const rgb = strand === 0 ? [56, 224, 255] : [255, 94, 162];
        plot(px, py, ooz, lum, rgb);
        plot(px + 1, py, ooz - 0.001, lum * 0.9, rgb);
        plot(px - 1, py, ooz - 0.002, lum * 0.82, rgb);
      }

      if (Math.abs((y * 10) % 3.2) < 0.38) {
        for (let s = -1; s <= 1; s += 0.085) {
          const x = s * radius * Math.cos(angle);
          const z = s * radius * Math.sin(angle);
          const ooz = 1 / (z + 4.8);
          const px = cols * 0.5 + scale * ooz * x * 1.72;
          const py = rows * 0.45 - scale * ooz * y * 0.94;
          const isMid = Math.abs(s) < 0.14;
          plot(px, py, ooz, isMid ? 0.95 : 0.72, isMid ? [255, 255, 255] : (s < 0 ? [61, 224, 154] : [255, 198, 68]));
        }
      }
    }
  }

  // 13. MÖBIUS RIBBON (High-density twisted surface + bright luminous edge borders)
  renderMobius(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.48;
    const ax = t * 0.55, ay = t * 0.85;
    const R = 1.68;

    for (let u = 0; u < Math.PI * 2; u += 0.032) {
      for (let v = -0.62; v <= 0.62; v += 0.065) {
        const x = (R + v * Math.cos(u / 2)) * Math.cos(u);
        const y = (R + v * Math.cos(u / 2)) * Math.sin(u);
        const z = v * Math.sin(u / 2);
        const p = this.project3D(x, y, z, ax, ay, 5.4, scale, cols, rows);
        const isBorder = Math.abs(Math.abs(v) - 0.62) < 0.07;
        const rgb = isBorder ? [255, 255, 255] : hslToRgb((u * 57 + t * 50) % 360, 0.84, 0.62);
        plot(p.px, p.py, p.ooz, isBorder ? 1.0 : (0.55 + 0.4 * Math.abs(v / 0.62)), rgb);
      }
    }
  }
}

window.ASCII_TEMPLATES = ASCII_TEMPLATES;
window.Ascii3DEngine = Ascii3DEngine;
