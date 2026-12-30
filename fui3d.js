// Non-ASCII Volumetric LiDAR Point-Cloud & Diegetic FUI Telemetry Engine
// Inspired by Daniel Aagentah's nw_wrld/0031 — pure fine particles + vector HUD (zero ASCII glyphs)

const FUI_TEMPLATES = [
  {
    id: "fui_core",
    name: "Memory Core",
    tag: "NW_WRLD/0031",
    codeLeft: "BREAKTHROUGH",
    codeRight: "2/07   SCAN",
    midLabel: "VOID",
    footLabel: "RETENTION",
    description: "Tall isometric LiDAR memory monolith with dense silver top slab and cascading anomaly filaments."
  },
  {
    id: "fui_walk",
    name: "Pointcloud Walk 010",
    tag: "52.21°N 21.03°E",
    codeLeft: "CITY ↔ GARDENS",
    codeRight: "WALK   010",
    midLabel: "CANOPY",
    footLabel: "SCAN-LINE",
    description: "First-person ethereal LiDAR walk down a glowing scan-line garden path beneath a billowing tree canopy and distant city towers."
  },
  {
    id: "fui_wave",
    name: "Abyssal Wave",
    tag: "HYDRO/0042",
    codeLeft: "SURGE VECTOR",
    codeRight: "4/12   FLOW",
    midLabel: "CREST",
    footLabel: "AMPLITUDE",
    description: "Curling 3D volumetric ocean wave with swirling LiDAR spray and luminous current ridges."
  },
  {
    id: "fui_whale",
    name: "Leviathan Whale",
    tag: "BIO_SONAR/09",
    codeLeft: "DEEP ECHO",
    codeRight: "9/14   LOCK",
    midLabel: "SONAR",
    footLabel: "DEPTH CORE",
    description: "Swimming 3D volumetric whale with undulating body, sweeping flippers, fluke tail, and glowing bio-veins."
  },
  {
    id: "fui_building",
    name: "Citadel Tower",
    tag: "ARCH_GRID/77",
    codeLeft: "STRUCTURAL",
    codeRight: "7/09   ELEV",
    midLabel: "DATUM",
    footLabel: "LOAD INDEX",
    description: "Brutalist 3D stepped megastructure skyscraper with spire antenna, floor strata, and glowing core conduits."
  },
  {
    id: "fui_helix",
    name: "Neural Spire",
    tag: "SYNAPSE/011",
    codeLeft: "CORTEX MAP",
    codeRight: "3/08   SYNC",
    midLabel: "PHASE",
    footLabel: "COHERENCE",
    description: "Twin-vortex volumetric neural column with orbiting LiDAR dust and pulsing synaptic bridges."
  },
  {
    id: "fui_topography",
    name: "Survey Terrain",
    tag: "LIDAR_GEO/5",
    codeLeft: "ELEVATION",
    codeRight: "5/19   GRID",
    midLabel: "RIDGE",
    footLabel: "STRATA",
    description: "3D LiDAR canyon topography scan with contoured elevation strata and glowing seismic fault veins."
  }
];

const FUI_ACCENTS = {
  fui_brutalist: [255, 34, 44],
  ethereal_walk: [216, 228, 200],
  realistic: [255, 34, 44],
  crimson: [255, 77, 109],
  violet: [155, 135, 245],
  emerald: [46, 229, 157],
  amber: [246, 185, 59],
  cyan: [56, 217, 245],
  cyberpunk90s: [255, 42, 164],
  fruity90s: [255, 159, 67],
  win95: [0, 212, 212]
};

class MemoryCoreFUIEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.template = "fui_core";
    this.theme = "fui_brutalist";
    this.speed = 1.0;
    this.scaleFactor = 1.0;
    this.running = false;
    this.time = 0.6;
    this.lastTs = 0;
    this.viewW = 800;
    this.viewH = 560;
    this.cache = new Map();
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = w;
    this.viewH = h;
  }

  setTemplate(tpl) {
    if (FUI_TEMPLATES.some((t) => t.id === tpl)) {
      this.template = tpl;
    }
  }

  setTheme(theme) {
    this.theme = theme || "fui_brutalist";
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

  makeRng(seedInit) {
    let s = seedInit >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  getGeometry(templateId) {
    if (this.cache.has(templateId)) return this.cache.get(templateId);
    let geom;
    switch (templateId) {
      case "fui_wave": geom = this.buildWave(); break;
      case "fui_whale": geom = this.buildWhale(); break;
      case "fui_building": geom = this.buildBuilding(); break;
      case "fui_helix": geom = this.buildHelix(); break;
      case "fui_topography": geom = this.buildTopography(); break;
      case "fui_core":
      default:
        geom = this.buildCore();
        break;
    }
    this.cache.set(templateId, geom);
    return geom;
  }

  // Normalize any geometry's bounding radius so EVERY design fits cleanly to scale inside the HUD safe zone
  finalizeGeometry(points, boxes = [], rotConfig = {}) {
    let maxR = 0.001;
    for (const p of points) {
      const r = Math.hypot(p.x, p.y, p.z);
      if (r > maxR) maxR = r;
    }
    for (const b of boxes) {
      for (const [x, y, z] of b) {
        const r = Math.hypot(x, y, z);
        if (r > maxR) maxR = r;
      }
    }
    const norm = 1.85 / maxR;
    for (const p of points) {
      p.x *= norm;
      p.y *= norm;
      p.z *= norm;
    }
    const normBoxes = boxes.map((b) => b.map(([x, y, z]) => [x * norm, y * norm, z * norm]));
    return { points, boxes: normBoxes, rotConfig };
  }

  // 1. MEMORY CORE MONOLITH (Exact nw_wrld/0031 aesthetic)
  buildCore() {
    const rand = this.makeRng(31007);
    const points = [];
    const bw = 0.78, bh = 1.72;

    for (let i = 0; i < 1600; i++) {
      points.push({
        x: (rand() - 0.5) * bw * 2,
        y: bh - rand() * 0.24,
        z: (rand() - 0.5) * bw * 2,
        accent: false,
        bright: 0.55 + rand() * 0.45,
        sz: 0.8 + rand() * 0.9,
        phase: rand() * Math.PI * 2
      });
    }

    for (let i = 0; i < 3800; i++) {
      const y = -bh + rand() * (bh * 2 - 0.2);
      const face = Math.floor(rand() * 5);
      let x, z;
      if (face < 4) {
        const s = (rand() - 0.5) * bw * 2;
        const d = (rand() - 0.5) * 0.26;
        if (face === 0) { x = s; z = bw + d; }
        else if (face === 1) { x = s; z = -bw + d; }
        else if (face === 2) { x = bw + d; z = s; }
        else { x = -bw + d; z = s; }
      } else {
        x = (rand() - 0.5) * bw * 1.85;
        z = (rand() - 0.5) * bw * 1.85;
      }
      points.push({
        x: x + Math.sin(y * 1.6 + z * 1.4) * 0.08,
        y,
        z: z + Math.cos(y * 1.5 + x * 1.4) * 0.08,
        accent: false,
        bright: 0.34 + rand() * 0.66,
        sz: 0.75 + rand() * 0.85,
        phase: rand() * Math.PI * 2
      });
    }

    const strandCount = 16;
    for (let s = 0; s < strandCount; s++) {
      const perim = (s / strandCount) * 4;
      let bx, bz;
      if (perim < 1) { bx = -bw + perim * bw * 2; bz = bw; }
      else if (perim < 2) { bx = bw; bz = bw - (perim - 1) * bw * 2; }
      else if (perim < 3) { bx = bw - (perim - 2) * bw * 2; bz = -bw; }
      else { bx = -bw; bz = -bw + (perim - 3) * bw * 2; }

      const freq = 1.4 + rand() * 1.3;
      const phase = rand() * Math.PI * 2;
      const amp = 0.16 + rand() * 0.15;

      for (let k = 0; k < 210; k++) {
        const u = Math.pow(rand(), 0.85);
        const y = (bh - 0.14) - u * (bh * 1.92);
        const thickness = u < 0.35 ? 0.12 : 0.065;
        points.push({
          x: bx * 0.94 + Math.sin(y * freq + phase) * amp + (rand() - 0.5) * thickness,
          y: y + (rand() - 0.5) * 0.04,
          z: bz * 0.94 + Math.cos(y * freq * 0.85 + phase) * amp + (rand() - 0.5) * thickness,
          accent: true,
          bright: 0.72 + rand() * 0.28,
          sz: u < 0.35 ? (1.2 + rand() * 0.95) : (0.95 + rand() * 0.85),
          phase: phase + u * 4
        });
      }
    }

    const boxes = [
      [[-bw, bh, -bw], [bw, bh, -bw], [bw, bh, bw], [-bw, bh, bw]],
      [[-bw, -bh, -bw], [bw, -bh, -bw], [bw, -bh, bw], [-bw, -bh, bw]]
    ];
    return this.finalizeGeometry(points, boxes, { baseY: 0.62, ampY: 0.34, baseX: 0.42, mode: "core" });
  }

  // 2. ABYSSAL WAVE (Curling 3D volumetric wave crest + foaming spray + current ridges)
  buildWave() {
    const rand = this.makeRng(42009);
    const points = [];
    for (let i = 0; i < 6800; i++) {
      const u = (rand() - 0.5) * 3.4; // width along wave front
      const v = rand();               // 0 back slope .. 1 curling lip
      const curlAngle = v * Math.PI * 1.38;
      const radius = 0.75 + 0.28 * Math.sin(u * 1.2);
      const z = (v - 0.45) * 2.1 - Math.sin(curlAngle) * 0.52;
      const y = -0.65 + Math.sin(v * Math.PI * 0.92) * 1.35 + (v > 0.68 ? Math.cos(curlAngle) * 0.34 : 0);
      const x = u;

      const isCrest = v > 0.76 || (v > 0.35 && Math.abs(Math.sin(u * 3.6 + v * 6.5)) > 0.88);
      const spray = v > 0.84 ? (rand() - 0.5) * 0.28 : (rand() - 0.5) * 0.08;
      points.push({
        x: x + spray * 0.6,
        y: y + spray,
        z: z + (rand() - 0.5) * 0.14,
        accent: isCrest && rand() < 0.72,
        bright: v > 0.75 ? (0.78 + rand() * 0.22) : (0.35 + rand() * 0.55),
        sz: isCrest ? (1.1 + rand() * 0.9) : (0.75 + rand() * 0.8),
        phase: u * 1.8 + v * 5.0
      });
    }
    const bx = 1.75, bz = 1.15, by = -0.75;
    const boxes = [[[-bx, by, -bz], [bx, by, -bz], [bx, by, bz], [-bx, by, bz]]];
    return this.finalizeGeometry(points, boxes, { baseY: 0.45, ampY: 0.42, baseX: 0.34, mode: "wave" });
  }

  // 3. LEVIATHAN WHALE (Detailed 3D volumetric swimming whale + flippers + fluke tail + bio-veins)
  buildWhale() {
    const rand = this.makeRng(99014);
    const points = [];

    // Main sculpted whale body (head at +x, tail at -x)
    for (let i = 0; i < 4800; i++) {
      const s = rand(); // 0 tail .. 1 snout
      const x = -1.75 + s * 3.35;
      // Realistic humpback silhouette: blunt domed head, tapering peduncle toward tail
      const rY = s > 0.72
        ? 0.52 * Math.sqrt(Math.max(0.02, 1 - Math.pow((s - 0.72) / 0.28, 2)))
        : 0.12 + 0.46 * Math.pow(Math.sin(s * Math.PI * 0.78), 1.15);
      const rZ = rY * (s > 0.65 ? 0.86 : 0.76);
      const ang = rand() * Math.PI * 2;
      const shell = 0.82 + rand() * 0.22;
      const y = Math.sin(ang) * rY * shell + (s > 0.75 ? -0.06 : 0.04 * Math.sin(s * Math.PI));
      const z = Math.cos(ang) * rZ * shell;

      // Glowing arterial/sonar bio-veins along ventral throat pleats & lateral spine
      const isVentralPleat = s > 0.52 && y < -0.05 && Math.abs(Math.sin(ang * 9)) > 0.72;
      const isLateralVein = Math.abs(y - 0.05 * Math.sin(x * 2.5)) < 0.08 && Math.abs(z) > rZ * 0.72;
      const isAccent = (isVentralPleat || isLateralVein) && rand() < 0.84;

      points.push({
        x, y, z,
        accent: isAccent,
        bright: isAccent ? 0.92 : (0.42 + rand() * 0.56),
        sz: isAccent ? (1.15 + rand() * 0.9) : (0.8 + rand() * 0.8),
        phase: s * 5.0
      });
    }

    // Sweeping Pectoral Flippers (left & right)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 650; i++) {
        const u = rand(); // 0 root .. 1 tip
        const v = (rand() - 0.5) * (1 - u * 0.68) * 0.42;
        const x = 0.45 - u * 0.62 + v;
        const y = -0.18 - u * 0.28 + (rand() - 0.5) * 0.05;
        const z = side * (0.36 + u * 0.98);
        const isEdge = u > 0.78 || Math.abs(v) > 0.12;
        points.push({
          x, y, z,
          accent: isEdge && rand() < 0.75,
          bright: 0.65 + rand() * 0.35,
          sz: isEdge ? 1.1 : 0.85,
          phase: u * 3.0 + side
        });
      }
    }

    // Wide Sweeping Fluke Tail Fin (at x = -1.75)
    for (let i = 0; i < 950; i++) {
      const side = rand() < 0.5 ? -1 : 1;
      const u = rand(); // 0 center .. 1 wingtip
      const v = (rand() - 0.5) * (0.42 * (1 - u * 0.55));
      const x = -1.68 - u * 0.48 + v;
      const y = (rand() - 0.5) * 0.06 + Math.sin(u * 2) * 0.08;
      const z = side * (0.04 + u * 0.86);
      const isTrailingEdge = v < -0.08 || u > 0.8;
      points.push({
        x, y, z,
        accent: isTrailingEdge && rand() < 0.8,
        bright: 0.7 + rand() * 0.3,
        sz: isTrailingEdge ? 1.15 : 0.85,
        phase: -2.5 - u * 2
      });
    }

    const bx = 1.9, bz = 1.0, by = -0.78;
    const boxes = [[[-bx, by, -bz], [bx, by, -bz], [bx, by, bz], [-bx, by, bz]]];
    return this.finalizeGeometry(points, boxes, { baseY: -0.45, ampY: 0.48, baseX: 0.28, mode: "whale" });
  }

  // 4. CITADEL BUILDING (Brutalist 3D stepped megastructure skyscraper + spire + glowing core conduits)
  buildBuilding() {
    const rand = this.makeRng(77005);
    const points = [];
    const tiers = [
      { y0: -1.65, y1: -0.45, w: 0.92, count: 2200 },
      { y0: -0.45, y1: 0.65, w: 0.68, count: 2000 },
      { y0: 0.65, y1: 1.42, w: 0.44, count: 1400 },
      { y0: 1.42, y1: 1.95, w: 0.06, count: 420 } // Spire
    ];

    const boxes = [];
    for (const tier of tiers) {
      if (tier.w > 0.1) {
        boxes.push([
          [-tier.w, tier.y1, -tier.w], [tier.w, tier.y1, -tier.w],
          [tier.w, tier.y1, tier.w], [-tier.w, tier.y1, tier.w]
        ]);
      }
      for (let i = 0; i < tier.count; i++) {
        const y = tier.y0 + rand() * (tier.y1 - tier.y0);
        const face = Math.floor(rand() * 4);
        const s = (rand() - 0.5) * tier.w * 2;
        let x, z;
        if (face === 0) { x = s; z = tier.w; }
        else if (face === 1) { x = s; z = -tier.w; }
        else if (face === 2) { x = tier.w; z = s; }
        else { x = -tier.w; z = s; }

        const floorBand = Math.abs(((y - tier.y0) * 6.5) % 1 - 0.5) < 0.09;
        const cornerPillar = Math.abs(Math.abs(s) - tier.w) < 0.09;
        const coreConduit = Math.abs(s) < 0.11 || (tier.w < 0.1 && y > 1.72);
        const isAccent = (coreConduit || (floorBand && rand() < 0.35)) && rand() < 0.85;

        points.push({
          x: x + (rand() - 0.5) * 0.03,
          y,
          z: z + (rand() - 0.5) * 0.03,
          accent: isAccent,
          bright: cornerPillar || floorBand ? 0.92 : (0.35 + rand() * 0.55),
          sz: isAccent ? 1.15 : (cornerPillar ? 1.05 : 0.8),
          phase: y * 2.5
        });
      }
    }

    // Ground plaza footprint frame
    boxes.push([[-1.25, -1.65, -1.25], [1.25, -1.65, -1.25], [1.25, -1.65, 1.25], [-1.25, -1.65, 1.25]]);
    return this.finalizeGeometry(points, boxes, { baseY: 0.65, ampY: 0.55, baseX: 0.32, mode: "building" });
  }

  // 5. NEURAL SPIRE (Volumetric twin-vortex column with pulsing synaptic bridges)
  buildHelix() {
    const rand = this.makeRng(11088);
    const points = [];
    for (let i = 0; i < 6000; i++) {
      const y = -1.75 + rand() * 3.5;
      const strand = i % 2;
      const ang = y * 2.3 + strand * Math.PI;
      const r = 0.72 + (rand() - 0.5) * 0.24;
      const isBridge = i > 4600;
      let x, z;
      if (isBridge) {
        const s = (rand() - 0.5) * 2;
        x = s * 0.72 * Math.cos(ang);
        z = s * 0.72 * Math.sin(ang);
      } else {
        x = r * Math.cos(ang) + (rand() - 0.5) * 0.14;
        z = r * Math.sin(ang) + (rand() - 0.5) * 0.14;
      }
      const isAccent = (strand === 0 && !isBridge && rand() < 0.62) || (isBridge && rand() < 0.45);
      points.push({
        x, y, z,
        accent: isAccent,
        bright: 0.5 + rand() * 0.5,
        sz: isAccent ? 1.15 : 0.85,
        phase: y * 2.2
      });
    }
    const bw = 0.95, bh = 1.75;
    const boxes = [
      [[-bw, bh, -bw], [bw, bh, -bw], [bw, bh, bw], [-bw, bh, bw]],
      [[-bw, -bh, -bw], [bw, -bh, -bw], [bw, -bh, bw], [-bw, -bh, bw]]
    ];
    return this.finalizeGeometry(points, boxes, { baseY: 0.3, ampY: 0.7, baseX: 0.26, mode: "helix" });
  }

  // 6. SURVEY TERRAIN (3D LiDAR canyon topography + glowing seismic fault lines)
  buildTopography() {
    const rand = this.makeRng(55023);
    const points = [];
    for (let i = 0; i < 6600; i++) {
      const x = (rand() - 0.5) * 3.1;
      const z = (rand() - 0.5) * 2.6;
      const h =
        Math.sin(x * 1.45) * Math.cos(z * 1.35) * 0.65 +
        Math.sin((x + z) * 2.1) * 0.28 +
        Math.cos((x - z) * 3.2) * 0.12;
      const isFault = Math.abs(x * 0.65 - Math.sin(z * 1.6) * 0.45) < 0.13 || h > 0.62;
      points.push({
        x, y: h, z,
        accent: isFault && rand() < 0.82,
        bright: 0.35 + ((h + 1.0) / 2.0) * 0.65,
        sz: isFault ? 1.15 : 0.8,
        phase: x + z
      });
    }
    const bx = 1.58, bz = 1.32, by = -0.82;
    const boxes = [[[-bx, by, -bz], [bx, by, -bz], [bx, by, bz], [-bx, by, bz]]];
    return this.finalizeGeometry(points, boxes, { baseY: 0.55, ampY: 0.45, baseX: 0.56, mode: "terrain" });
  }

  drawHistogram(x, y, w, h, bars, color, t, seedOff) {
    const ctx = this.ctx;
    const bwBar = w / bars;
    ctx.fillStyle = color;
    for (let i = 0; i < bars; i++) {
      const n =
        0.35 +
        0.3 * Math.sin(i * 0.55 + t * 2.2 + seedOff) +
        0.25 * Math.cos(i * 1.3 - t * 3.1 + seedOff * 2) +
        0.1 * Math.sin(i * 2.7 + t * 5.0);
      const bhBar = Math.max(2, Math.min(h, n * h));
      ctx.fillRect(x + i * bwBar, y + (h - bhBar), Math.max(1, bwBar - 1), bhBar);
    }
  }

  buildWalkScene() {
    if (this.walkScene) return this.walkScene;
    const rand = this.makeRng(522178);
    const DEPTH = 36;

    // Towering flanking tree trunks, overhanging leafy canopy tunnel & wispy branches
    const canopy = [];
    for (let i = 0; i < 2450; i++) {
      const z = rand() * DEPTH;
      const side = rand() < 0.5 ? -1 : 1;
      const layer = rand();
      let x, y, lum, sz;

      if (layer < 0.22) {
        // Tree trunks & lower roadside foliage rising along both borders of the path
        const trunkCluster = Math.floor(rand() * 14) / 14;
        const zCluster = (trunkCluster * DEPTH + (rand() - 0.5) * 1.1 + DEPTH) % DEPTH;
        const dist = 2.6 + rand() * 3.4;
        x = side * dist + (rand() - 0.5) * 0.55;
        y = 0.2 + rand() * 7.8;
        lum = 0.28 + rand() * 0.44;
        sz = 0.75 + rand() * 0.7;
        canopy.push({ x, y, z: zCluster, lum, sz, warm: rand() < 0.35 });
        continue;
      } else if (layer < 0.78) {
        // Billowing cathedral canopy vault arching overhead around the glowing tunnel opening
        const ang = (rand() - 0.5) * Math.PI * 1.15; // arch over top + sides
        const tunnelR = 2.75 + Math.pow(rand(), 0.7) * 5.6;
        x = Math.sin(ang) * tunnelR * 1.08 + (rand() - 0.5) * 0.85;
        y = 3.15 + Math.cos(ang) * tunnelR * 0.92 + (rand() - 0.5) * 0.85;
        // Keep central glowing clearing portal open
        if (Math.abs(x) < 1.95 && y < 4.5 && y > 0.6) {
          x += (x >= 0 ? 1 : -1) * (1.8 + rand() * 1.4);
        }
        lum = 0.22 + rand() * 0.68;
        sz = 0.65 + rand() * 0.95;
      } else {
        // Soft sunlit inner-tunnel edge leaves catching the radiant clearing glow
        const ang = (rand() - 0.5) * Math.PI * 0.95;
        const r = 2.05 + rand() * 1.25;
        x = Math.sin(ang) * r;
        y = 2.65 + Math.cos(ang) * r * 0.95;
        lum = 0.62 + rand() * 0.38;
        sz = 0.9 + rand() * 0.85;
      }

      canopy.push({ x, y, z, lum, sz, warm: rand() < 0.48 });
    }

    // Distant city skyscraper silhouettes peeking through the upper-right canopy gap
    const skyline = [];
    const towerSpecs = [
      { cx: 1.55, w: 0.78, h: 5.2, base: 1.2 },
      { cx: 2.45, w: 0.92, h: 6.8, base: 1.0 },
      { cx: 3.45, w: 0.72, h: 5.6, base: 1.2 },
      { cx: 0.65, w: 0.55, h: 4.1, base: 1.3 },
      { cx: -2.4, w: 0.65, h: 4.4, base: 1.4 }
    ];
    for (const tw of towerSpecs) {
      for (let i = 0; i < 88; i++) {
        const u = (rand() - 0.5) * tw.w;
        const v = tw.base + rand() * tw.h;
        // Crisp architectural window grid dots + vertical edges
        const isEdge = Math.abs(u) > tw.w * 0.42 || rand() < 0.25;
        skyline.push({
          x: tw.cx + u,
          y: v,
          z: 33.5 + (rand() - 0.5) * 1.6,
          lum: isEdge ? 0.52 + rand() * 0.38 : 0.24 + rand() * 0.36,
          sz: isEdge ? 1.1 : 0.75
        });
      }
    }

    // Floating ethereal dust motes drifting lazily through the dark foreground
    const motes = [];
    for (let i = 0; i < 145; i++) {
      motes.push({
        x: (rand() - 0.5) * 13.5,
        y: 0.3 + rand() * 8.6,
        z: rand() * DEPTH,
        phase: rand() * Math.PI * 2,
        drift: 0.2 + rand() * 0.55,
        sz: 0.95 + rand() * 1.45,
        lum: 0.48 + rand() * 0.52
      });
    }

    this.walkScene = { DEPTH, canopy, skyline, motes };
    return this.walkScene;
  }

  renderPointcloudWalk() {
    const { ctx, viewW: W, viewH: H, time: t } = this;
    const scene = this.buildWalkScene();
    const { DEPTH, canopy, skyline, motes } = scene;

    // Color adaptation: authentic moonlit sage-ivory on Ethereal Walk / Realistic, softly tinted on custom themes
    const isNativeEthereal = this.theme === "ethereal_walk" || this.theme === "realistic";
    const [ar, ag, ab] = FUI_ACCENTS[this.theme] || FUI_ACCENTS.ethereal_walk;
    const baseR = isNativeEthereal ? 214 : Math.round(175 + ar * 0.32);
    const baseG = isNativeEthereal ? 222 : Math.round(178 + ag * 0.32);
    const baseB = isNativeEthereal ? 202 : Math.round(175 + ab * 0.32);
    const glowR = isNativeEthereal ? 242 : Math.round(160 + ar * 0.38);
    const glowG = isNativeEthereal ? 246 : Math.round(160 + ag * 0.38);
    const glowB = isNativeEthereal ? 232 : Math.round(158 + ab * 0.38);

    // Pure pitch-black atmospheric night void
    ctx.fillStyle = "#030404";
    ctx.fillRect(0, 0, W, H);

    // First-person continuous forward walk camera with gentle human stride & sway
    const walkZ = t * 4.6;
    const camX = Math.sin(t * 0.38) * 0.44 + Math.cos(t * 0.19) * 0.18;
    const camY = 1.62 + Math.sin(t * 2.15) * 0.065;
    const yaw = Math.sin(t * 0.32) * 0.075;
    const pitch = -0.02 + Math.cos(t * 0.25) * 0.028;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cx = Math.cos(pitch), sx = Math.sin(pitch);

    const focal = Math.min(W, H) * 0.78 * this.scaleFactor;
    const vanishX = W * 0.5 - yaw * focal * 0.55;
    const vanishY = H * 0.52 + pitch * focal * 0.45;

    const projectCam = (wx, wy, relZ) => {
      const dx = wx - camX;
      const dy = wy - camY;
      const dz = relZ;
      const rx = dx * cy + dz * sy;
      const rz1 = -dx * sy + dz * cy;
      const ry = dy * cx - rz1 * sx;
      const rz = dy * sx + rz1 * cx;
      if (rz <= 0.45) return null;
      const f = focal / rz;
      return { sx: W * 0.5 + rx * f, sy: H * 0.52 - ry * f, rz, f };
    };

    // Layer 1: Ethereal Moonlit Clearing Bloom at the end of the tree tunnel
    const portalR = Math.min(W, H) * (0.24 + 0.025 * Math.sin(t * 0.9)) * this.scaleFactor;
    const portalGrad = ctx.createRadialGradient(
      vanishX, vanishY - portalR * 0.12, portalR * 0.04,
      vanishX, vanishY - portalR * 0.12, portalR * 1.45
    );
    portalGrad.addColorStop(0, `rgba(${glowR}, ${glowG}, ${glowB}, 0.92)`);
    portalGrad.addColorStop(0.22, `rgba(${baseR}, ${baseG}, ${baseB}, 0.42)`);
    portalGrad.addColorStop(0.55, `rgba(${baseR}, ${baseG}, ${baseB}, 0.11)`);
    portalGrad.addColorStop(1, "rgba(3, 4, 4, 0)");
    ctx.fillStyle = portalGrad;
    ctx.fillRect(0, 0, W, H);

    // Layer 2: Distant City Skyline Pointcloud Towers peeking beyond upper canopy
    for (let i = 0; i < skyline.length; i++) {
      const s = skyline[i];
      const p = projectCam(s.x, s.y, s.z);
      if (!p || p.sx < -4 || p.sx > W + 4 || p.sy < -4 || p.sy > H + 4) continue;
      const alpha = s.lum * (0.48 + 0.12 * Math.sin(t * 1.2 + i));
      ctx.fillStyle = `rgba(${glowR}, ${glowG}, ${glowB}, ${alpha.toFixed(3)})`;
      ctx.fillRect(p.sx, p.sy, s.sz, s.sz);
    }

    // Layer 3: Haunting Undulating LiDAR Scan-Line Ground (longitudinal strips + rolling elevation contours)
    // Smoothly morphs between crisp perspective scan-lines and gently terraced garden path waves
    const waveMorph = 0.52 + 0.48 * Math.sin(t * 0.24);
    const groundY = (gx, worldZ) => {
      const pathCurve = Math.sin(worldZ * 0.14) * 0.72;
      const distFromPath = Math.abs(gx - pathCurve);
      // Flat central path rising gently into terraced garden embankments on left & right
      const bank = Math.max(0, distFromPath - 1.35);
      const bankRise = Math.pow(bank, 1.38) * 0.28;
      const ripple =
        waveMorph * (
          Math.sin(worldZ * 0.42 - t * 0.7) * 0.14 +
          Math.cos(gx * 0.65 + worldZ * 0.25) * 0.11 * Math.min(1, distFromPath * 0.4)
        );
      return bankRise + ripple;
    };

    const lanes = W < 540 ? 24 : 34;
    const zSteps = 44;
    const zStepSize = (DEPTH - 1.2) / zSteps;
    const zPhase = walkZ % zStepSize;

    // 3a. Longitudinal perspective scan-line ribbons (dotted fine rays receding to the clearing)
    for (let li = 0; li < lanes; li++) {
      const u = (li / (lanes - 1)) * 2 - 1; // -1 .. +1
      const gx = u * 8.2;
      const laneEdgeFade = 1 - Math.abs(u) * 0.55;

      for (let zi = 0; zi < zSteps; zi++) {
        const relZ = 1.15 + zi * zStepSize - zPhase;
        if (relZ < 0.75) continue;
        const worldZ = walkZ + relZ;
        const gy = groundY(gx, worldZ);
        const p = projectCam(gx, gy, relZ);
        if (!p || p.sx < -6 || p.sx > W + 6 || p.sy < H * 0.36 || p.sy > H + 6) continue;

        const nextRelZ = relZ + zStepSize * 0.62;
        const p2 = projectCam(gx, groundY(gx, walkZ + nextRelZ), nextRelZ);
        const depthFade = Math.max(0, 1 - relZ / DEPTH);
        const clearingLight = Math.exp(-Math.pow(gx * 0.42, 2)) * 0.45 + 0.55;
        const alpha = Math.min(0.75, depthFade * laneEdgeFade * clearingLight * 0.62);
        if (alpha < 0.03) continue;

        if (p2 && Math.abs(p2.sx - p.sx) < 60 && Math.abs(p2.sy - p.sy) < 60) {
          ctx.strokeStyle = `rgba(${baseR}, ${baseG}, ${baseB}, ${(alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.55, Math.min(1.35, p.f * 0.0055));
          ctx.beginPath();
          ctx.moveTo(p.sx, p.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }

        // Crisp scan-line node dot
        const dotR = Math.max(0.75, Math.min(1.85, p.f * 0.0065));
        ctx.fillStyle = `rgba(${glowR}, ${glowG}, ${glowB}, ${(alpha * 0.92).toFixed(3)})`;
        ctx.fillRect(p.sx, p.sy, dotR, dotR);
      }
    }

    // 3b. Horizontal terraced LiDAR contour wave bands (gives that haunting Frame 2 topographic flow)
    const crossSlices = 18;
    const crossStep = (DEPTH - 2.0) / crossSlices;
    const crossPhase = walkZ % crossStep;
    const crossPts = W < 540 ? 28 : 42;
    for (let ci = 0; ci < crossSlices; ci++) {
      const relZ = 1.6 + ci * crossStep - crossPhase;
      if (relZ < 0.9) continue;
      const worldZ = walkZ + relZ;
      const depthFade = Math.max(0, 1 - relZ / DEPTH);
      const alpha = depthFade * (0.2 + 0.24 * waveMorph);
      if (alpha < 0.04) continue;

      ctx.fillStyle = `rgba(${baseR}, ${baseG}, ${baseB}, ${alpha.toFixed(3)})`;
      for (let pi = 0; pi < crossPts; pi++) {
        const u = (pi / (crossPts - 1)) * 2 - 1;
        const gx = u * 8.6;
        const p = projectCam(gx, groundY(gx, worldZ), relZ);
        if (!p || p.sx < -4 || p.sx > W + 4 || p.sy < H * 0.38 || p.sy > H + 4) continue;
        const s = Math.max(0.7, Math.min(1.6, p.f * 0.0055));
        ctx.fillRect(p.sx, p.sy, s, s);
      }
    }

    // Layer 4: Billowing 3D Pointcloud Tree Canopy & Flanking Woods streaming past in first-person
    for (let i = 0; i < canopy.length; i++) {
      const c = canopy[i];
      let relZ = ((c.z - walkZ) % DEPTH + DEPTH) % DEPTH;
      if (relZ < 0.8) continue;

      // Subtle breeze rustle in the foliage pointcloud
      const swayX = Math.sin(t * 0.85 + c.z * 0.7 + i * 0.13) * 0.08;
      const swayY = Math.cos(t * 0.65 + c.x * 0.5 + i * 0.07) * 0.05;
      const p = projectCam(c.x + swayX, c.y + swayY, relZ);
      if (!p || p.sx < -6 || p.sx > W + 6 || p.sy < -6 || p.sy > H + 6) continue;

      // Atmospheric depth fade + soft halo boost for leaves bordering the luminous clearing
      const nearFade = Math.min(1, (relZ - 0.8) / 2.2);
      const farFade = Math.max(0.08, 1 - relZ / (DEPTH * 1.05));
      const distToPortal = Math.hypot((p.sx - vanishX) / Math.max(1, portalR), (p.sy - vanishY) / Math.max(1, portalR));
      const clearingKiss = Math.exp(-distToPortal * distToPortal * 0.75);
      const alpha = Math.min(0.95, c.lum * nearFade * (farFade * 0.78 + clearingKiss * 0.68));
      if (alpha < 0.04) continue;

      const dot = Math.max(0.7, Math.min(2.6, c.sz * (p.f / 115)));
      if (c.warm || clearingKiss > 0.35) {
        ctx.fillStyle = `rgba(${glowR}, ${glowG}, ${glowB}, ${alpha.toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(${baseR}, ${baseG}, ${baseB}, ${(alpha * 0.85).toFixed(3)})`;
      }
      ctx.fillRect(p.sx, p.sy, dot, dot);
    }

    // Layer 5: Floating Ethereal Dust Motes drifting across the night path
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const relZ = ((m.z - walkZ * 0.82) % DEPTH + DEPTH) % DEPTH;
      if (relZ < 0.9) continue;
      const mx = m.x + Math.sin(t * m.drift + m.phase) * 0.45;
      const my = m.y + Math.cos(t * m.drift * 0.8 + m.phase) * 0.32;
      const p = projectCam(mx, my, relZ);
      if (!p || p.sx < -4 || p.sx > W + 4 || p.sy < -4 || p.sy > H + 4) continue;

      const twinkle = 0.55 + 0.45 * Math.sin(t * 2.4 + m.phase);
      const alpha = m.lum * twinkle * Math.min(1, (relZ - 0.9) / 2.5) * Math.max(0.15, 1 - relZ / DEPTH);
      const sz = Math.max(1.0, Math.min(2.8, m.sz * (p.f / 135)));
      ctx.fillStyle = `rgba(${glowR}, ${glowG}, ${glowB}, ${alpha.toFixed(3)})`;
      ctx.fillRect(p.sx, p.sy, sz, sz);
    }

    // Subtle atmospheric vignette framing the bottom welcome bar cleanly
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, "rgba(3, 4, 4, 0)");
    vig.addColorStop(1, "rgba(3, 4, 4, 0.58)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  renderFrame() {
    const { ctx, viewW: W, viewH: H, time: t } = this;
    if (!W || !H) return;

    if (this.template === "fui_walk") {
      this.renderPointcloudWalk();
      return;
    }

    const meta = FUI_TEMPLATES.find((item) => item.id === this.template) || FUI_TEMPLATES[0];
    const geom = this.getGeometry(this.template);
    const [ar, ag, ab] = FUI_ACCENTS[this.theme] || FUI_ACCENTS.fui_brutalist;
    const accentHex = `rgb(${ar}, ${ag}, ${ab})`;

    // Layer 0: Matte Void Black + Subtle Micro-Dot Coordinate Matrix
    ctx.fillStyle = "#050608";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(232, 236, 239, 0.055)";
    const gridStep = W < 520 ? 22 : 28;
    for (let gx = 20; gx < W - 12; gx += gridStep) {
      for (let gy = 20; gy < H - 12; gy += gridStep) {
        ctx.fillRect(gx, gy, 1, 1);
      }
    }

    // Fit-to-Scale Safe Viewport Geometry (guarantees zero overlap with HUD rulers or bottom welcome text)
    const compact = W < 540;
    const padX = compact ? 16 : Math.max(28, Math.floor(W * 0.065));
    const safeW = Math.max(160, W - padX * 2 - (compact ? 70 : 168));
    const safeH = Math.max(160, H - 165);
    const centerY = H * 0.48;
    // Projected extent of normalized radius 1.85 at dist 6.2 is (1.85 / 4.35) ≈ 0.425 of focalScale
    const focalScale = Math.min(safeW, safeH) * 1.06 * this.scaleFactor;

    const rc = geom.rotConfig;
    const rotY = rc.mode === "helix"
      ? t * 0.55
      : rc.baseY + Math.sin(t * 0.34) * rc.ampY;
    const rotX = rc.baseX + Math.cos(t * 0.24) * 0.04;
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const cx = Math.cos(rotX), sx = Math.sin(rotX);

    const project = (x, y, z) => {
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      const f = focalScale / (6.2 + z2);
      return { sx: W * 0.5 + x1 * f, sy: centerY - y2 * f, z: z2 };
    };

    // Layer 1: Razor-Thin Isometric Wireframe Bounding Brackets
    ctx.strokeStyle = "rgba(232, 236, 239, 0.22)";
    ctx.lineWidth = 0.85;
    for (const box of geom.boxes) {
      const pts = box.map(([x, y, z]) => project(x, y, z));
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      ctx.stroke();
    }

    // Layer 2: Volumetric Point Cloud (Pure Pixel Particles — ZERO ASCII)
    const pts = geom.points;
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      let px = pt.x, py = pt.y, pz = pt.z;

      // Subtle living motion per pattern
      if (rc.mode === "whale") {
        // Organic swimming tail undulation
        const swim = Math.sin(t * 2.4 - px * 1.9) * Math.max(0, (0.4 - px) * 0.14);
        py += swim;
      } else if (rc.mode === "wave") {
        py += Math.sin(t * 2.2 + pt.phase) * 0.055;
      } else if (pt.accent) {
        px += Math.sin(t * 2.6 - py * 1.8 + pt.phase) * 0.022;
      }

      const p = project(px, py, pz);
      const depthAlpha = Math.max(0.16, Math.min(1, (2.3 - p.z) / 3.5));

      if (pt.accent) {
        const glow = 0.72 + 0.28 * Math.sin(t * 3.0 - py * 2.0 + pt.phase);
        const rr = Math.min(255, Math.round(ar * (0.85 + glow * 0.15)));
        const gg = Math.min(255, Math.round(ag + glow * 24));
        const bb = Math.min(255, Math.round(ab + glow * 18));
        ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${(depthAlpha * glow).toFixed(2)})`;
      } else {
        const v = Math.round(162 + pt.bright * 93);
        ctx.fillStyle = `rgba(${v}, ${v + 3}, ${Math.min(255, v + 6)}, ${(depthAlpha * pt.bright * 0.84).toFixed(2)})`;
      }
      ctx.fillRect(p.sx, p.sy, pt.sz, pt.sz);
    }

    // Layer 3: Diegetic Vector Telemetry HUD (Scaled cleanly to window size)
    ctx.font = `600 ${compact ? 8.5 : 9.5}px "SF Mono", "JetBrains Mono", ui-monospace, monospace`;

    // Top telemetry headers
    ctx.fillStyle = accentHex;
    ctx.textAlign = "left";
    ctx.fillText(meta.codeLeft, padX, 24);
    ctx.textAlign = "right";
    ctx.fillText(meta.codeRight, W - padX, 24);

    // Top hairline tick strip
    ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.45)`;
    for (let tx = padX + 98; tx < W - padX - 88; tx += 14) {
      ctx.fillRect(tx, 20, 1, tx % 42 === 0 ? 4 : 2);
    }

    // Top-left spectral histograms (hide if super tiny viewport)
    if (W >= 400) {
      const histW = compact ? 48 : 66;
      ctx.fillStyle = "rgba(232, 236, 239, 0.5)";
      ctx.textAlign = "left";
      ctx.fillText(meta.tag, padX, 54);
      this.drawHistogram(padX, 62, histW, 15, 22, `rgba(${ar}, ${ag}, ${ab}, 0.88)`, t, 0.4);
      this.drawHistogram(padX, 82, histW, 13, 22, "rgba(220, 226, 232, 0.72)", t, 2.1);

      ctx.fillStyle = "rgba(232, 236, 239, 0.56)";
      ctx.textAlign = "right";
      ctx.fillText(meta.midLabel, W - padX - 4, 114);
    }

    // Left & right calibrated vertical tick rulers
    const rulerTop = 118;
    const rulerBot = H - 98;
    const leftX = padX + (compact ? 14 : 24);
    const rightX = W - padX - (compact ? 14 : 24);

    if (rulerBot > rulerTop + 40) {
      ctx.strokeStyle = "rgba(232, 236, 239, 0.28)";
      ctx.lineWidth = 0.8;
      for (let ry = rulerTop; ry <= rulerBot; ry += 6) {
        const major = (ry - rulerTop) % 30 === 0;
        const len = major ? 9 : 4;
        ctx.beginPath();
        ctx.moveTo(leftX, ry); ctx.lineTo(leftX + len, ry);
        ctx.moveTo(rightX, ry); ctx.lineTo(rightX - len, ry);
        ctx.stroke();
      }

      const span = rulerBot - rulerTop;
      const leftY = rulerTop + span * (0.45 + Math.sin(t * 0.85) * 0.16);
      const rightY = rulerTop + span * (0.52 + Math.cos(t * 0.72) * 0.18);
      const leftVal = Math.round(18 + ((leftY - rulerTop) / span) * 40);
      const rightPct = Math.round(58 + ((rightY - rulerTop) / span) * 34);
      const arm = compact ? 18 : 42;
      const diag = compact ? 12 : 22;

      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.88)`;
      ctx.fillStyle = accentHex;
      ctx.lineWidth = 1;

      // Left sliding callout leader
      ctx.beginPath();
      ctx.moveTo(leftX + 10, leftY);
      ctx.lineTo(leftX + 10 + arm, leftY);
      ctx.lineTo(leftX + 10 + arm + diag, leftY + diag);
      ctx.stroke();
      ctx.fillRect(leftX + 8 + arm + diag, leftY + diag - 2, 4, 4);
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(232, 236, 239, 0.86)";
      ctx.fillText(String(leftVal), leftX - 4, leftY + 3);

      // Right sliding callout leader
      ctx.beginPath();
      ctx.moveTo(rightX - 10, rightY);
      ctx.lineTo(rightX - 10 - arm, rightY);
      ctx.lineTo(rightX - 10 - arm - diag, rightY - diag);
      ctx.stroke();
      ctx.fillStyle = "#e8ecef";
      ctx.fillRect(rightX - 12 - arm - diag, rightY - diag - 2, 4, 4);
      ctx.textAlign = "left";
      ctx.fillStyle = accentHex;
      ctx.fillText(`${rightPct}%`, rightX + 4, rightY + 3);
    }

    // Bottom corner readouts & RETENTION histograms (positioned cleanly away from bottom-center welcome text)
    if (W >= 420) {
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(232, 236, 239, 0.7)";
      ctx.fillText("268 / 268", padX + 4, H - 70);
      ctx.fillStyle = accentHex;
      ctx.fillText("234   2835", padX, H - 24);

      const histW = compact ? 50 : 68;
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(232, 236, 239, 0.72)";
      ctx.fillText(meta.footLabel, W - padX, H - 80);
      this.drawHistogram(W - padX - histW, H - 72, histW, 15, 22, `rgba(${ar}, ${ag}, ${ab}, 0.9)`, t, 4.3);
      this.drawHistogram(W - padX - histW, H - 51, histW, 14, 22, "rgba(220, 226, 232, 0.75)", t, 5.7);
      this.drawHistogram(W - padX - histW, H - 30, histW, 9, 22, `rgba(${ar}, ${ag}, ${ab}, 0.52)`, t, 7.1);
    }
  }
}

window.FUI_TEMPLATES = FUI_TEMPLATES;
window.MemoryCoreFUIEngine = MemoryCoreFUIEngine;
