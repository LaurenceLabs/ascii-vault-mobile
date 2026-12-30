// Interactive Obsidian-Style Constellation Knowledge Graph

class ConstellationGraph {
  constructor(canvas, onOpenNote) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onOpenNote = onOpenNote;
    this.nodes = [];
    this.edges = [];
    this.bgStars = [];
    this.running = false;
    this.activeNoteId = null;
    this.hoveredNode = null;
    this.dragNode = null;
    this.isPanning = false;
    this.pan = { x: 0, y: 0 };
    this.zoom = 1.0;
    this.dragMoved = false;
    this.pointerStart = { x: 0, y: 0 };
    this.time = 0;

    this.colorMap = {
      violet: "#9b87f5",
      emerald: "#3ddc97",
      amber: "#f6b93b",
      cyan: "#38d9f5",
      rose: "#ff5e7e",
      white: "#eceef6"
    };

    this.initBackgroundStars();
    this.bindEvents();
  }

  initBackgroundStars() {
    this.bgStars = Array.from({ length: 120 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.5 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.6
    }));
  }

  resize() {
    if (!this.canvas || !this.canvas.parentElement) return;
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = w;
    this.viewH = h;
  }

  setData(notes, folders, activeNoteId) {
    this.activeNoteId = activeNoteId;
    const prevById = new Map(this.nodes.map((n) => [n.id, n]));
    const folderNames = new Map((folders || []).map((f) => [f.id, f.name]));

    const extractTags = (text) => {
      const matches = (text || "").match(/(?:^|\s)#([a-zA-Z0-9_-]+)/g) || [];
      return new Set(matches.map((m) => m.trim().slice(1).toLowerCase()));
    };

    const extractWikiLinks = (text) => {
      const matches = [...(text || "").matchAll(/\[\[([^\]]+)\]\]/g)];
      return matches.map((m) => m[1].trim().toLowerCase());
    };

    const count = Math.max(1, notes.length);
    this.nodes = notes.map((note, idx) => {
      const existing = prevById.get(note.id);
      let colorTag = "";
      try {
        colorTag = JSON.parse(note.canvasJson || "{}").colorTag || "";
      } catch {
        colorTag = "";
      }
      const angle = (idx / count) * Math.PI * 2;
      const spread = 110 + (idx % 3) * 45;
      const themeAccent = getComputedStyle(document.body).getPropertyValue("--accent-text").trim() ||
        getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#6cd4ff";
      return {
        id: note.id,
        title: note.title || "Untitled Note",
        folderId: note.folderId || null,
        folderName: note.folderId ? folderNames.get(note.folderId) || "" : "",
        color: this.colorMap[colorTag] || themeAccent,
        tags: extractTags(note.content),
        links: extractWikiLinks(note.content),
        x: existing ? existing.x : Math.cos(angle) * spread,
        y: existing ? existing.y : Math.sin(angle) * spread,
        vx: existing ? existing.vx : 0,
        vy: existing ? existing.vy : 0,
        degree: 0
      };
    });

    // Build edges: solid for [[wikilinks]], soft filament for shared #tags or same folder
    const titleToNode = new Map(this.nodes.map((n) => [n.title.toLowerCase(), n]));
    const edgeSet = new Set();
    this.edges = [];

    const addEdge = (a, b, kind) => {
      if (!a || !b || a.id === b.id) return;
      const key = a.id < b.id ? `${a.id}::${b.id}::${kind}` : `${b.id}::${a.id}::${kind}`;
      if (edgeSet.has(key)) return;
      edgeSet.add(key);
      this.edges.push({ source: a, target: b, kind });
      a.degree++;
      b.degree++;
    };

    for (const node of this.nodes) {
      for (const linkTitle of node.links) {
        const target = titleToNode.get(linkTitle);
        if (target) addEdge(node, target, "wikilink");
      }
    }

    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const a = this.nodes[i];
        const b = this.nodes[j];
        let sharedTag = false;
        for (const t of a.tags) {
          if (b.tags.has(t)) {
            sharedTag = true;
            break;
          }
        }
        if (sharedTag) {
          addEdge(a, b, "tag");
        } else if (a.folderId && a.folderId === b.folderId) {
          addEdge(a, b, "folder");
        }
      }
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    const tick = () => {
      if (!this.running) return;
      this.time += 0.016;
      this.stepPhysics();
      this.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.viewW * 0.5 - this.pan.x) / this.zoom,
      y: (sy - this.viewH * 0.5 - this.pan.y) / this.zoom
    };
  }

  findNodeAt(wx, wy) {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      const r = this.nodeRadius(n) + 8 / this.zoom;
      if (Math.hypot(n.x - wx, n.y - wy) <= r) return n;
    }
    return null;
  }

  nodeRadius(node) {
    return 5.5 + Math.min(7, node.degree * 1.4);
  }

  stepPhysics() {
    const nodes = this.nodes;
    const repulsion = 2600;
    const damping = 0.86;
    const centerPull = 0.008;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (a === this.dragNode) continue;
      // Gentle center gravity
      a.vx += -a.x * centerPull;
      a.vy += -a.y * centerPull;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let distSq = dx * dx + dy * dy + 25;
        let dist = Math.sqrt(distSq);
        let force = repulsion / distSq;
        let fx = (dx / dist) * force;
        let fy = (dy / dist) * force;
        a.vx += fx;
        a.vy += fy;
        if (b !== this.dragNode) {
          b.vx -= fx;
          b.vy -= fy;
        }
      }
    }

    // Spring attraction along edges
    for (const e of this.edges) {
      const rest = e.kind === "wikilink" ? 115 : 155;
      const k = e.kind === "wikilink" ? 0.018 : 0.008;
      const dx = e.target.x - e.source.x;
      const dy = e.target.y - e.source.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const force = (dist - rest) * k;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      if (e.source !== this.dragNode) {
        e.source.vx += fx;
        e.source.vy += fy;
      }
      if (e.target !== this.dragNode) {
        e.target.vx -= fx;
        e.target.vy -= fy;
      }
    }

    for (const n of nodes) {
      if (n === this.dragNode) {
        n.vx = 0;
        n.vy = 0;
        continue;
      }
      n.vx *= damping;
      n.vy *= damping;
      n.x += n.vx;
      n.y += n.vy;
    }
  }

  draw() {
    const { ctx, viewW, viewH } = this;
    if (!viewW || !viewH) return;

    ctx.clearRect(0, 0, viewW, viewH);

    // Subtle deep-space background stars
    for (const s of this.bgStars) {
      const alpha = 0.16 + 0.22 * Math.sin(this.time * s.speed + s.phase);
      ctx.fillStyle = `rgba(215, 224, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const neighborIds = new Set();
    if (this.hoveredNode) {
      neighborIds.add(this.hoveredNode.id);
      for (const e of this.edges) {
        if (e.source.id === this.hoveredNode.id) neighborIds.add(e.target.id);
        if (e.target.id === this.hoveredNode.id) neighborIds.add(e.source.id);
      }
    }

    ctx.save();
    ctx.translate(viewW * 0.5 + this.pan.x, viewH * 0.5 + this.pan.y);
    ctx.scale(this.zoom, this.zoom);

    // Constellation Edges (inherit active theme secondary accent)
    const accentRgb = getComputedStyle(document.body).getPropertyValue("--accent-rgb").trim() || "56, 189, 248";
    for (const e of this.edges) {
      const highlighted =
        !this.hoveredNode ||
        e.source.id === this.hoveredNode.id ||
        e.target.id === this.hoveredNode.id;

      ctx.save();
      ctx.beginPath();
      if (e.kind !== "wikilink") {
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = highlighted ? `rgba(${accentRgb}, 0.38)` : `rgba(${accentRgb}, 0.1)`;
        ctx.lineWidth = 1;
      } else {
        ctx.strokeStyle = highlighted ? `rgba(${accentRgb}, 0.78)` : `rgba(${accentRgb}, 0.16)`;
        ctx.lineWidth = highlighted ? 1.7 : 1;
      }
      ctx.moveTo(e.source.x, e.source.y);
      ctx.lineTo(e.target.x, e.target.y);
      ctx.stroke();
      ctx.restore();
    }

    // Star Nodes
    for (const n of this.nodes) {
      const isHovered = this.hoveredNode && this.hoveredNode.id === n.id;
      const isActive = this.activeNoteId === n.id;
      const isDimmed = this.hoveredNode && !neighborIds.has(n.id);
      const r = this.nodeRadius(n) * (isHovered ? 1.28 : 1);

      ctx.save();
      ctx.globalAlpha = isDimmed ? 0.22 : 1;

      // Outer starlight halo
      const grad = ctx.createRadialGradient(n.x, n.y, r * 0.2, n.x, n.y, r * 3.1);
      grad.addColorStop(0, n.color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Active note orbital ring
      if (isActive) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Bright star core
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(n.x, n.y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Star title label
      ctx.font = `${isHovered || isActive ? "600 13px" : "500 11.5px"} -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = isHovered || isActive ? "#ffffff" : "rgba(230, 234, 248, 0.82)";
      ctx.fillText(n.title, n.x, n.y + r + 8);
      if (isHovered && n.folderName) {
        ctx.font = `10px "SF Mono", ui-monospace, monospace`;
        ctx.fillStyle = "rgba(154, 160, 184, 0.9)";
        ctx.fillText(`📁 ${n.folderName}`, n.x, n.y + r + 24);
      }

      ctx.restore();
    }

    ctx.restore();
  }

  bindEvents() {
    window.addEventListener("resize", () => {
      if (this.running) this.resize();
    });

    this.canvas.addEventListener("pointerdown", (e) => {
      const w = this.screenToWorld(e.clientX, e.clientY);
      const hit = this.findNodeAt(w.x, w.y);
      this.dragMoved = false;
      this.pointerStart = { x: e.clientX, y: e.clientY };
      if (hit) {
        this.dragNode = hit;
      } else {
        this.isPanning = true;
      }
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const dx = e.clientX - this.pointerStart.x;
      const dy = e.clientY - this.pointerStart.y;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;

      const w = this.screenToWorld(e.clientX, e.clientY);
      if (this.dragNode) {
        this.dragNode.x = w.x;
        this.dragNode.y = w.y;
        return;
      }
      if (this.isPanning) {
        this.pan.x += e.movementX;
        this.pan.y += e.movementY;
        return;
      }
      this.hoveredNode = this.findNodeAt(w.x, w.y);
      this.canvas.style.cursor = this.hoveredNode ? "pointer" : "grab";
    });

    const onUp = () => {
      if (this.dragNode && !this.dragMoved && this.onOpenNote) {
        this.onOpenNote(this.dragNode.id);
      }
      this.dragNode = null;
      this.isPanning = false;
    };

    this.canvas.addEventListener("pointerup", onUp);
    this.canvas.addEventListener("pointercancel", onUp);

    this.canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      this.zoom = Math.max(0.4, Math.min(2.6, this.zoom * factor));
    }, { passive: false });
  }
}

window.ConstellationGraph = ConstellationGraph;
