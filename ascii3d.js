// Real-time Multi-Color 3D ASCII Rendering Engine (14 Iconic Templates)

const ASCII_TEMPLATES = [
  {
    id: "seraphim",
    name: "Biblical Seraphim",
    description: "6-winged celestial seraphim with interlocking eye-studded golden wheels and fiery core.",
    preview: " \\\\  .-=(O)=-.  //\n  \\\\/ (o)@(o) \\// \n  //\\  '-=-'  /\\\\ \n //   / | | \\   \\\\"
  },
  {
    id: "butterfly",
    name: "Morpho Butterfly",
    description: "Flapping 3D iridescent blue butterfly with gold wingtips and obsidian veins.",
    preview: "  .-==-.  .-==-. \n /##@@##\\/##@@##\\\n \\==@@==/\\==@@==/\n   '--'    '--'  "
  },
  {
    id: "buildings",
    name: "Neon Skyline",
    description: "Orbiting 3D city skyscrapers with dense lit amber/cyan windows, spires, and beacons.",
    preview: "    |   |===|    \n  |=|*| |#:#| |*|\n  |#:#| |#:#| |#|\n  ==============="
  },
  {
    id: "rocket",
    name: "Starship Rocket",
    description: "Spinning 3D silver-crimson rocket with glowing porthole and fiery exhaust.",
    preview: "       /\\       \n      |()|      \n     /|##|\\     \n      *^^*      "
  },
  {
    id: "sword",
    name: "Excalibur Sword",
    description: "Gleaming 3D steel broadsword with gilded gold crossguard and ruby hilt.",
    preview: "        ^        \n       |||       \n    ===+++===    \n        #        "
  },
  {
    id: "squares",
    name: "Tesseract Squares",
    description: "4D-projected rotating nested geometric squares with prismatic neon edges.",
    preview: " +-------------+ \n | +---------+ | \n | |  [###]  | | \n +-------------+ "
  },
  {
    id: "shapes",
    name: "Sacred Polyhedra",
    description: "Multi-colored rotating 3D octahedron and orbiting crystalline diamond rings.",
    preview: "       /\\       \n     /##\\\\     \n     \\@@//     \n       \\/       "
  },
  {
    id: "torus",
    name: "Chromatic Torus",
    description: "Classic 3D ASCII donut with iridescent copper-gold and cyan reflections.",
    preview: "   .::===::.\n .==##@@@##==.\n ==@@:: ::@@==\n '==##@@@##=='"
  },
  {
    id: "cube",
    name: "Prismatic Cube",
    description: "Spinning 3D cube with distinct jewel-toned faces and luminous edges.",
    preview: "  +---------+\n /|  #####  /|\n+---------+ |\n| /       |/"
  },
  {
    id: "terrain",
    name: "Alpine Terrain",
    description: "Topographic 3D wave landscape: ocean blue valleys to snow-white peaks.",
    preview: "  . . : : * * :\n . : = # @ # = .\n: = # @ @ @ # =\n . : = # = : ."
  },
  {
    id: "planet",
    name: "Saturn Planet",
    description: "Golden-banded 3D gas giant encircled by shimmering icy cyan rings.",
    preview: "    .::===::.\n---==##@@@##==---\n  '==##@@@##=='\n    '::===::'"
  },
  {
    id: "helix",
    name: "Bio DNA Helix",
    description: "Rotating twin-strand cyan & magenta molecular helix with glowing rungs.",
    preview: "  @---===---#\n   #--===--@\n    @--=--#\n   #--===--@"
  },
  {
    id: "mobius",
    name: "Möbius Ribbon",
    description: "Classic demoscene twisted 3D Möbius strip with spectral rainbow shading.",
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
    this.template = "butterfly";
    this.theme = "realistic";
    this.speed = 1.0;
    this.scaleFactor = 1.0;
    this.running = false;
    this.time = 0;
    this.lastTs = 0;
    this.chars = " .,-~:;=!*#$@";
    this.cols = 110;
    this.rows = 44;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width - 40));
    const h = Math.max(240, Math.floor(rect.height - 40));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = w;
    this.viewH = h;

    this.cellW = 8;
    this.cellH = 14;
    this.cols = Math.max(56, Math.min(156, Math.floor(w / this.cellW)));
    this.rows = Math.max(26, Math.min(68, Math.floor(h / this.cellH)));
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
    return Math.min((cols * 0.44) / 1.65, rows * 0.36) * this.scaleFactor;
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
        lbuf[idx] = Math.max(0.08, Math.min(1, lum));
        if (tint) {
          // Subtle blend with user-selected phosphor color
          rbuf[idx] = Math.round(rgb[0] * 0.28 + tint[0] * 0.72);
          gbuf[idx] = Math.round(rgb[1] * 0.28 + tint[1] * 0.72);
          bbuf[idx] = Math.round(rgb[2] * 0.28 + tint[2] * 0.72);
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

    ctx.font = `600 12px "SF Mono", "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = "top";

    const maxIdx = this.chars.length - 1;
    for (let y = 0; y < rows; y++) {
      const py = offsetY + y * this.cellH;
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const lum = lbuf[idx];
        if (lum < 0) continue;
        const ch = this.chars[Math.min(maxIdx, Math.floor(lum * maxIdx))];
        const alpha = 0.32 + lum * 0.68;
        ctx.fillStyle = `rgba(${rbuf[idx]}, ${gbuf[idx]}, ${bbuf[idx]}, ${alpha.toFixed(2)})`;
        ctx.fillText(ch, offsetX + x * this.cellW, py);
      }
    }
  }

  // Shared 3D rotation helper
  project3D(x, y, z, ax, ay, dist, scale, cols, rows) {
    const cx = Math.cos(ax), sx = Math.sin(ax);
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x2 = x * cy + z1 * sy;
    const z2 = -x * sy + z1 * cy;
    const ooz = 1 / (z2 + dist);
    return {
      px: cols * 0.5 + scale * ooz * x2 * 1.65,
      py: rows * 0.45 - scale * ooz * y1 * 0.92,
      ooz,
      z2
    };
  }

  // 0. BIBLICALLY ACCURATE SERAPHIM (6 beating feathered wings + 3 eye-studded gyroscopic golden rings + fiery core)
  renderSeraphim(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.45;
    const baseAy = Math.sin(t * 0.45) * 0.35;
    const baseAx = 0.14 + Math.cos(t * 0.35) * 0.08;

    // 1. Radiant Central Watching Eye & White-Hot Celestial Core
    const coreR = 0.56;
    for (let lat = -Math.PI / 2; lat <= Math.PI / 2; lat += 0.1) {
      for (let lon = 0; lon < Math.PI * 2; lon += 0.1) {
        const x = coreR * Math.cos(lat) * Math.sin(lon);
        const y = coreR * Math.sin(lat);
        const z = coreR * Math.cos(lat) * Math.cos(lon);
        const p = this.project3D(x, y, z, baseAx, baseAy, 5.4, scale, cols, rows);

        // Central all-seeing eye on front of core
        const frontDist = Math.hypot(x * 1.2, y * 1.6);
        let rgb = [255, 214, 96];
        let lum = 0.92;
        if (z > 0.2 && frontDist < 0.26) {
          rgb = frontDist < 0.11 ? [64, 240, 255] : [255, 255, 255];
          lum = 1.0;
        } else if (z < 0) {
          rgb = [255, 132, 46];
          lum = 0.65;
        }
        plot(p.px, p.py, p.ooz + 0.008, lum, rgb);
      }
    }

    // 2. Three Interlocking Gyroscopic Golden Ophanim Wheels Studded with Luminous Eyes
    const rings = [
      { r: 1.12, rx: t * 0.85, ry: t * 0.55, band: 0.12, eyeCount: 10 },
      { r: 1.56, rx: -t * 0.6, ry: t * 0.95, band: 0.13, eyeCount: 14 },
      { r: 1.98, rx: t * 0.42, ry: -t * 0.72, band: 0.11, eyeCount: 16 }
    ];

    for (const ring of rings) {
      const crx = Math.cos(ring.rx), srx = Math.sin(ring.rx);
      const cry = Math.cos(ring.ry), sry = Math.sin(ring.ry);

      for (let a = 0; a < Math.PI * 2; a += 0.045) {
        const eyePhase = ((a / (Math.PI * 2)) * ring.eyeCount) % 1;
        const isEye = Math.abs(eyePhase - 0.5) < 0.13;
        const isIris = Math.abs(eyePhase - 0.5) < 0.05;

        for (let b = -ring.band; b <= ring.band; b += 0.055) {
          const x0 = (ring.r + b) * Math.cos(a);
          const y0 = (ring.r + b) * Math.sin(a);
          const z0 = b * 0.35;

          // Rotate ring on its own gyroscopic axes
          const y1 = y0 * crx - z0 * srx;
          const z1 = y0 * srx + z0 * crx;
          const x2 = x0 * cry + z1 * sry;
          const z2 = -x0 * sry + z1 * cry;

          const p = this.project3D(x2, y1, z2, baseAx, baseAy, 5.4, scale, cols, rows);
          let rgb;
          let lum;
          if (isIris && Math.abs(b) < 0.05) {
            rgb = [72, 242, 255]; // Glowing cyan watching iris
            lum = 1.0;
          } else if (isEye && Math.abs(b) < 0.09) {
            rgb = [255, 252, 240]; // White eye sclera
            lum = 0.95;
          } else {
            const fire = 0.5 + 0.5 * Math.sin(a * 4 + t * 3);
            rgb = fire > 0.45 ? [255, 198, 68] : [245, 118, 42]; // Burnished gold & seraphic fire
            lum = 0.55 + 0.4 * fire;
          }
          plot(p.px, p.py, p.ooz, lum, rgb);
        }
      }
    }

    // 3. Six Sweeping Feathered Seraphim Wings (3 Pairs: Upper, Middle, Lower)
    const wingPairs = [
      { yOff: 0.55, tilt: 0.62, span: 2.35, phase: 0.0 },
      { yOff: 0.0, tilt: 0.04, span: 2.6, phase: 0.8 },
      { yOff: -0.58, tilt: -0.52, span: 2.2, phase: 1.6 }
    ];

    for (const pair of wingPairs) {
      const flap = Math.sin(t * 2.6 + pair.phase) * 0.32;
      for (const side of [-1, 1]) {
        for (let u = 0.22; u <= 1.0; u += 0.05) {
          const featherWidth = Math.sin(u * Math.PI) * 0.52;
          for (let v = -featherWidth; v <= featherWidth; v += 0.065) {
            const localX = u * pair.span;
            const localY = pair.yOff + localX * Math.sin(pair.tilt) + v;
            const localZ = -0.35 - Math.sin(u * Math.PI * 0.85) * 0.55 + localX * Math.sin(flap) * 0.45;
            const x3 = side * localX * Math.cos(flap * 0.65);

            const p = this.project3D(x3, localY, localZ, baseAx, baseAy, 5.4, scale, cols, rows);
            const isTip = u > 0.82;
            const isQuill = Math.abs(v) < 0.06;
            const rgb = isTip
              ? [255, 110, 56]     // Fiery seraphic wingtips
              : (isQuill ? [255, 248, 220] : [246, 224, 178]); // Radiant ivory-gold feathers
            const lum = isTip ? 0.92 : (isQuill ? 0.96 : 0.62 + 0.25 * (1 - u));
            plot(p.px, p.py, p.ooz, lum, rgb);
          }
        }
      }
    }
  }

  // 1. MORPHO BUTTERFLY (Flapping 3D wings, iridescent blue + gold tips + bronze body)
  renderButterfly(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.55;
    const flap = Math.sin(t * 4.2) * 0.72 + 0.15;
    const ay = Math.sin(t * 0.7) * 0.45;
    const ax = 0.25 + Math.cos(t * 0.5) * 0.12;

    // Flapping parametric wings
    for (let side of [-1, 1]) {
      for (let u = 0.12; u <= 1.0; u += 0.055) {
        for (let a = -1.25; a <= 1.35; a += 0.065) {
          const lobe = a >= 0
            ? (1.75 * Math.sin(a * 1.3 + 0.4) + 0.55)
            : (1.25 * Math.cos(a * 1.4) + 0.35);
          const wx = u * Math.max(0.15, lobe);
          const wy = u * Math.sin(a) * 1.45 + 0.15;
          const x3 = side * wx * Math.cos(flap);
          const z3 = wx * Math.sin(flap);

          const p = this.project3D(x3, wy, z3, ax, ay, 5.2, scale, cols, rows);
          const edge = u > 0.86;
          const vein = Math.abs(Math.sin(a * 6)) < 0.12;
          let rgb;
          if (edge) rgb = [255, 198, 72];          // Golden amber wingtips
          else if (vein) rgb = [40, 52, 92];       // Dark indigo veins
          else if (u < 0.45) rgb = [56, 224, 255]; // Bright morpho cyan core
          else rgb = [66, 135, 255];               // Deep royal morpho blue

          const lum = edge ? 0.95 : (vein ? 0.35 : 0.6 + 0.35 * Math.cos(flap));
          plot(p.px, p.py, p.ooz, lum, rgb);
        }
      }
    }

    // Body + antennae
    for (let by = -1.0; by <= 0.95; by += 0.07) {
      const p = this.project3D(0, by, 0.08, ax, ay, 5.2, scale, cols, rows);
      plot(p.px, p.py, p.ooz + 0.01, 0.9, [235, 175, 95]);
    }
    for (let side of [-1, 1]) {
      for (let s = 0; s <= 1; s += 0.1) {
        const p = this.project3D(side * s * 0.45, 0.95 + s * 0.55, s * 0.2, ax, ay, 5.2, scale, cols, rows);
        plot(p.px, p.py, p.ooz + 0.01, 0.85, [255, 215, 110]);
      }
    }
  }

  // 2. NEON CITY SKYLINE / BUILDINGS (Dense 3D skyscrapers + lit windows + spires + ground grid)
  renderBuildings(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.45;
    const ay = Math.sin(t * 0.45) * 0.55;
    const ax = 0.24;

    const towers = [
      { x: -1.85, z: -0.35, w: 0.34, h: 1.45, hue: [96, 138, 210] },
      { x: -1.05, z: 0.25, w: 0.42, h: 2.15, hue: [114, 158, 226] },
      { x: -0.15, z: -0.15, w: 0.48, h: 2.75, hue: [92, 142, 220] },
      { x: 0.85, z: 0.22, w: 0.42, h: 2.0, hue: [110, 150, 218] },
      { x: 1.72, z: -0.32, w: 0.34, h: 1.5, hue: [88, 126, 196] }
    ];

    const yBase = -1.35;

    // Luminous cyber city ground grid
    for (let gx = -2.4; gx <= 2.4; gx += 0.16) {
      for (let gz = -1.1; gz <= 1.1; gz += 0.22) {
        const p = this.project3D(gx, yBase, gz, ax, ay, 5.4, scale, cols, rows);
        plot(p.px, p.py, p.ooz, 0.38, [56, 188, 245]);
      }
    }

    for (const b of towers) {
      const yTop = yBase + b.h;
      const step = 0.068;

      // Dense skyscraper walls (front, back, left, right)
      for (let y = yBase; y <= yTop; y += step) {
        const winRow = Math.floor((y - yBase) * 5.2) % 2 === 0;
        const isRoofEdge = yTop - y < step * 1.2;

        for (let s = -b.w; s <= b.w; s += step) {
          const winCol = Math.floor((s + b.w) * 6.0) % 2 === 0;
          const isCorner = Math.abs(Math.abs(s) - b.w) < step * 1.1;
          const isLit = !isCorner && !isRoofEdge && winRow && winCol && Math.sin(b.x * 11 + y * 8 + s * 6) > -0.25;
          const winColor = Math.sin(b.x * 5 + y * 4) > 0 ? [255, 214, 96] : [64, 232, 255];
          const edgeColor = [176, 212, 255];

          const faces = [
            [b.x + s, y, b.z + b.w],
            [b.x + s, y, b.z - b.w],
            [b.x + b.w, y, b.z + s],
            [b.x - b.w, y, b.z + s]
          ];
          for (const [fx, fy, fz] of faces) {
            const p = this.project3D(fx, fy, fz, ax, ay, 5.4, scale, cols, rows);
            const col = isRoofEdge || isCorner ? edgeColor : (isLit ? winColor : b.hue);
            const lum = isLit ? 0.98 : (isRoofEdge || isCorner ? 0.85 : 0.45);
            plot(p.px, p.py, p.ooz, lum, col);
          }
        }
      }

      // Spire antenna + pulsing red beacon on taller towers
      if (b.h > 1.8) {
        for (let sy = yTop; sy <= yTop + 0.45; sy += 0.06) {
          const p = this.project3D(b.x, sy, b.z, ax, ay, 5.4, scale, cols, rows);
          plot(p.px, p.py, p.ooz + 0.004, 0.82, [200, 224, 255]);
        }
        const beacon = this.project3D(b.x, yTop + 0.48, b.z, ax, ay, 5.4, scale, cols, rows);
        const blink = 0.6 + 0.4 * Math.sin(t * 5.5 + b.x * 3);
        plot(beacon.px, beacon.py, beacon.ooz + 0.01, blink, [255, 64, 92]);
      }
    }
  }

  // 5. STARSHIP ROCKET (Silver hull + crimson nosecone/fins + blue porthole + flickering flame)
  renderRocket(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.6;
    const ay = t * 1.1;
    const ax = 0.18;
    const hover = Math.sin(t * 3.5) * 0.12;

    // Fuselage + Nosecone
    for (let y = -0.9; y <= 1.6; y += 0.08) {
      const r = y > 0.75 ? Math.max(0.04, 0.55 * (1 - (y - 0.75) / 0.9)) : 0.55;
      for (let a = 0; a < Math.PI * 2; a += 0.16) {
        const x = r * Math.cos(a);
        const z = r * Math.sin(a);
        const p = this.project3D(x, y + hover, z, ax, ay, 5.2, scale, cols, rows);

        let rgb = [218, 226, 238]; // Metallic silver-white
        if (y > 0.85) rgb = [240, 76, 94]; // Crimson nosecone
        else if (Math.abs(y - 0.25) < 0.22 && Math.abs(Math.sin(a)) > 0.85 && z > 0) {
          rgb = [64, 214, 255]; // Glowing cobalt porthole
        }
        const lum = Math.max(0.25, (x * 0.5 + z * 0.65 + 0.9) / 1.7);
        plot(p.px, p.py, p.ooz, lum, rgb);
      }
    }

    // 3 Swept Crimson Fins
    for (let f = 0; f < 3; f++) {
      const fa = (f * Math.PI * 2) / 3;
      for (let r = 0.55; r <= 1.12; r += 0.09) {
        const yTop = -0.25 - (r - 0.55) * 0.8;
        for (let y = -1.05; y <= yTop; y += 0.09) {
          const p = this.project3D(r * Math.cos(fa), y + hover, r * Math.sin(fa), ax, ay, 5.2, scale, cols, rows);
          plot(p.px, p.py, p.ooz, 0.82, [235, 68, 86]);
        }
      }
    }

    // Flickering Fiery Exhaust Plume
    for (let y = -1.0; y >= -2.15; y -= 0.08) {
      const distDown = -1.0 - y;
      const spread = Math.max(0.05, 0.42 * (1 - distDown / 1.25));
      for (let a = 0; a < Math.PI * 2; a += 0.45) {
        const jitter = Math.sin(t * 18 + y * 11 + a) * 0.08;
        const p = this.project3D((spread + jitter) * Math.cos(a), y + hover, (spread + jitter) * Math.sin(a), ax, ay, 5.2, scale, cols, rows);
        const rgb = distDown < 0.35 ? [255, 250, 180] : (distDown < 0.75 ? [255, 172, 48] : [255, 76, 42]);
        plot(p.px, p.py, p.ooz, 0.95 - distDown * 0.55, rgb);
      }
    }
  }

  // 6. EXCALIBUR SWORD (Cold-steel silver blade + gilded gold crossguard + crimson hilt)
  renderSword(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.55;
    const ay = t * 1.05;
    const ax = 0.16;

    // Beveled Steel Blade
    for (let y = -0.55; y <= 2.05; y += 0.065) {
      const halfW = y > 1.55 ? 0.24 * (1 - (y - 1.55) / 0.55) : 0.24;
      for (let x = -halfW; x <= halfW; x += 0.05) {
        const z = (halfW - Math.abs(x)) * 0.55;
        for (const zs of [-z, z]) {
          const p = this.project3D(x, y, zs, ax, ay, 5.4, scale, cols, rows);
          const isRidge = Math.abs(x) < 0.055;
          const rgb = isRidge ? [245, 250, 255] : [172, 194, 218];
          plot(p.px, p.py, p.ooz, isRidge ? 1.0 : 0.72, rgb);
        }
      }
    }

    // Gilded Gold Crossguard
    for (let x = -0.95; x <= 0.95; x += 0.07) {
      for (let y = -0.72; y <= -0.52; y += 0.07) {
        const p = this.project3D(x, y, 0.06, ax, ay, 5.4, scale, cols, rows);
        plot(p.px, p.py, p.ooz + 0.005, 0.95, [252, 204, 72]);
      }
    }

    // Crimson Leather Hilt + Gold Pommel
    for (let y = -1.65; y <= -0.72; y += 0.07) {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const r = y < -1.45 ? 0.2 : 0.11;
        const p = this.project3D(r * Math.cos(a), y, r * Math.sin(a), ax, ay, 5.4, scale, cols, rows);
        const rgb = y < -1.45 ? [252, 204, 72] : [205, 58, 78];
        plot(p.px, p.py, p.ooz, 0.85, rgb);
      }
    }
  }

  // 7. TESSERACT / NESTED SQUARES (4D-inspired prismatic rotating squares)
  renderSquares(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const layers = [
      { size: 1.35, speed: 0.7, rgb: [56, 217, 245] },
      { size: 0.95, speed: -1.0, rgb: [185, 118, 255] },
      { size: 0.58, speed: 1.35, rgb: [255, 198, 72] }
    ];

    const drawEdge = (p1, p2, rgb) => {
      for (let s = 0; s <= 1; s += 0.05) {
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
    }
    // Connect outer & middle squares like a tesseract
    for (let i = 0; i < 8; i++) {
      drawEdge(corners[0][i], corners[1][i], [61, 220, 151]);
    }
  }

  // 8. SACRED POLYHEDRA / SHAPES (Octahedron + Orbiting Crystalline Rings)
  renderShapes(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const ay = t * 0.95;
    const ax = t * 0.45;
    const R = 1.45;

    const faceColors = [
      [56, 217, 245], [61, 220, 151], [255, 198, 72], [255, 94, 126]
    ];

    for (let sx of [-1, 1]) {
      for (let sy of [-1, 1]) {
        for (let sz of [-1, 1]) {
          const color = faceColors[(sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)];
          for (let u = 0; u <= 1; u += 0.08) {
            for (let v = 0; v <= 1 - u; v += 0.08) {
              const w = 1 - u - v;
              const p = this.project3D(sx * u * R, sy * v * R, sz * w * R, ax, ay, 5.2, scale, cols, rows);
              const isEdge = u < 0.09 || v < 0.09 || w < 0.09;
              plot(p.px, p.py, p.ooz, isEdge ? 1.0 : 0.68, isEdge ? [255, 255, 255] : color);
            }
          }
        }
      }
    }

    // Orbiting diamond ring
    for (let a = 0; a < Math.PI * 2; a += 0.06) {
      const p = this.project3D(2.05 * Math.cos(a), 0.35 * Math.sin(a * 2 + t), 2.05 * Math.sin(a), 0.4, -t * 0.6, 5.2, scale, cols, rows);
      plot(p.px, p.py, p.ooz, 0.9, [255, 212, 92]);
    }
  }

  // 9. CHROMATIC TORUS (Iridescent metallic copper-gold-cyan-violet)
  renderTorus(plot, cols, rows, t) {
    const A = t * 0.9, B = t * 0.55;
    const cosA = Math.cos(A), sinA = Math.sin(A);
    const cosB = Math.cos(B), sinB = Math.sin(B);
    const R1 = 1.0, R2 = 2.15, K2 = 5.8;
    const scale = this.fitScale(cols, rows) * 1.35;

    for (let theta = 0; theta < Math.PI * 2; theta += 0.08) {
      const cosT = Math.cos(theta), sinT = Math.sin(theta);
      for (let phi = 0; phi < Math.PI * 2; phi += 0.04) {
        const cosP = Math.cos(phi), sinP = Math.sin(phi);
        const cx = R2 + R1 * cosT, cy = R1 * sinT;
        const x = cx * (cosB * cosP + sinA * sinB * sinP) - cy * cosA * sinB;
        const y = cx * (sinB * cosP - sinA * cosB * sinP) + cy * cosA * cosB;
        const z = K2 + cosA * cx * sinP + cy * sinA;
        const ooz = 1 / z;
        const xp = cols * 0.5 + scale * ooz * x * 1.65;
        const yp = rows * 0.45 - scale * ooz * y * 0.9;
        const lum = (cosP * cosT * sinB - cosA * cosT * sinP - sinA * sinT + cosB * (cosA * sinT - cosT * sinA * sinP) + 1.4) / 2.8;
        const rgb = hslToRgb((phi * 57 + theta * 28 + t * 40) % 360, 0.78, 0.58);
        plot(xp, yp, ooz, lum, rgb);
      }
    }
  }

  // 10. PRISMATIC CUBE (Distinct color-coded faces)
  renderCube(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const ax = t * 0.75, ay = t * 1.05;
    const half = 1.15;
    for (let u = -half; u <= half; u += 0.14) {
      for (let v = -half; v <= half; v += 0.14) {
        const isEdge = Math.abs(Math.abs(u) - half) < 0.16 || Math.abs(Math.abs(v) - half) < 0.16;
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
          plot(p.px, p.py, p.ooz, isEdge ? 0.98 : 0.62, isEdge ? [255, 255, 255] : col);
        }
      }
    }
  }

  // 11. ALPINE TERRAIN (Elevation color ramp: Ocean -> Forest -> Rock -> Snow Peaks)
  renderTerrain(plot, cols, rows, t) {
    const pitch = 0.72;
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
    const scale = this.fitScale(cols, rows) * 1.45;

    for (let gz = -2.4; gz <= 2.4; gz += 0.14) {
      for (let gx = -3.2; gx <= 3.2; gx += 0.11) {
        const wave =
          Math.sin(gx * 1.35 + t * 1.6) * 0.45 +
          Math.cos(gz * 1.5 - t * 1.3) * 0.4 +
          Math.sin((gx + gz) * 0.9 + t) * 0.25;
        const yRot = wave * cosP - gz * sinP;
        const zRot = wave * sinP + gz * cosP + 5.2;
        const ooz = 1 / zRot;
        const px = cols * 0.5 + scale * ooz * gx * 1.6;
        const py = rows * 0.46 - scale * ooz * yRot * 0.95;
        const norm = (wave + 1.1) / 2.2;
        let rgb;
        if (norm < 0.3) rgb = [46, 128, 235];       // Deep ocean blue
        else if (norm < 0.58) rgb = [54, 204, 132]; // Lush alpine green
        else if (norm < 0.8) rgb = [212, 152, 92];  // Mountain rock
        else rgb = [245, 250, 255];                 // Snow-capped peak
        plot(px, py, ooz, Math.max(0.25, norm), rgb);
      }
    }
  }

  // 12. SATURN PLANET (Golden atmospheric bands + icy cyan-silver rings)
  renderPlanet(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const tilt = 0.42;
    const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
    const R = 1.1;

    for (let lat = -Math.PI / 2; lat <= Math.PI / 2; lat += 0.08) {
      const cosLat = Math.cos(lat), sinLat = Math.sin(lat);
      const band = Math.sin(lat * 7);
      const bandRgb = band > 0.2 ? [242, 198, 118] : (band > -0.3 ? [216, 154, 92] : [188, 122, 82]);
      for (let lon = 0; lon < Math.PI * 2; lon += 0.07) {
        const x = R * cosLat * Math.cos(lon + t * 0.6);
        const y = R * sinLat;
        const z = R * cosLat * Math.sin(lon + t * 0.6);
        const ooz = 1 / (z + 4.8);
        const px = cols * 0.5 + scale * ooz * x * 1.65;
        const py = rows * 0.45 - scale * ooz * y * 0.92;
        const lum = Math.max(0.15, (x * 0.55 + y * 0.45 - z * 0.7 + 1.1) / 2.1);
        plot(px, py, ooz, lum, bandRgb);
      }
    }

    for (let r = 1.5; r <= 2.35; r += 0.11) {
      const ringRgb = r < 1.9 ? [168, 224, 248] : [214, 238, 255];
      for (let a = 0; a < Math.PI * 2; a += 0.05) {
        const rx = r * Math.cos(a + t * 0.9);
        const rz0 = r * Math.sin(a + t * 0.9);
        const ry = -rz0 * sinT;
        const rz = rz0 * cosT;
        const ooz = 1 / (rz + 4.8);
        const px = cols * 0.5 + scale * ooz * rx * 1.65;
        const py = rows * 0.45 - scale * ooz * ry * 0.92;
        plot(px, py, ooz, 0.55 + 0.35 * Math.sin(a * 3 + t * 2), ringRgb);
      }
    }
  }

  // 13. BIO DNA HELIX (Cyan & Magenta backbones + Emerald & Amber base pairs)
  renderHelix(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.65;
    const radius = 1.05;

    for (let y = -2.2; y <= 2.2; y += 0.07) {
      const angle = y * 2.1 + t * 1.5;
      for (let strand = 0; strand < 2; strand++) {
        const a = angle + strand * Math.PI;
        const x = radius * Math.cos(a);
        const z = radius * Math.sin(a);
        const ooz = 1 / (z + 4.8);
        const px = cols * 0.5 + scale * ooz * x * 1.7;
        const py = rows * 0.45 - scale * ooz * y * 0.92;
        const lum = 0.45 + 0.55 * ((1 - z / radius) * 0.5);
        const rgb = strand === 0 ? [56, 217, 245] : [255, 94, 158];
        plot(px, py, ooz, lum, rgb);
        plot(px + 1, py, ooz - 0.001, lum * 0.85, rgb);
      }

      if (Math.abs((y * 10) % 3.5) < 0.45) {
        for (let s = -1; s <= 1; s += 0.14) {
          const x = s * radius * Math.cos(angle);
          const z = s * radius * Math.sin(angle);
          const ooz = 1 / (z + 4.8);
          const px = cols * 0.5 + scale * ooz * x * 1.7;
          const py = rows * 0.45 - scale * ooz * y * 0.92;
          plot(px, py, ooz, 0.65, s < 0 ? [61, 220, 151] : [246, 185, 59]);
        }
      }
    }
  }

  // 14. MÖBIUS RIBBON (Classic twisted 3D strip with rainbow spectral shading)
  renderMobius(plot, cols, rows, t) {
    const scale = this.fitScale(cols, rows) * 1.45;
    const ax = t * 0.55, ay = t * 0.85;
    const R = 1.65;

    for (let u = 0; u < Math.PI * 2; u += 0.06) {
      for (let v = -0.6; v <= 0.6; v += 0.12) {
        const x = (R + v * Math.cos(u / 2)) * Math.cos(u);
        const y = (R + v * Math.cos(u / 2)) * Math.sin(u);
        const z = v * Math.sin(u / 2);
        const p = this.project3D(x, y, z, ax, ay, 5.4, scale, cols, rows);
        const rgb = hslToRgb((u * 57 + t * 50) % 360, 0.82, 0.62);
        plot(p.px, p.py, p.ooz, 0.55 + 0.45 * Math.abs(v / 0.6), rgb);
      }
    }
  }
}

window.ASCII_TEMPLATES = ASCII_TEMPLATES;
window.Ascii3DEngine = Ascii3DEngine;
