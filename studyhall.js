// Teams / Slack Collaborative Study Hall Engine
// Supports study channels, classmate invites/codes, shared whiteboard (pen, highlighter, shapes, stickies),
// live note presentation stage, and real-time group chat synced via REST + BroadcastChannel.

class StudyHallController {
  constructor(opts) {
    this.api = opts.api;
    this.getNotes = opts.getNotes;
    this.getActiveNoteId = opts.getActiveNoteId;
    this.getUser = opts.getUser;
    this.onImportNote = opts.onImportNote;
    this.showToast = opts.showToast;
    this.escapeHtml = opts.escapeHtml;

    this.rooms = [];
    this.activeRoomId = null;
    this.detail = null;
    this.stageMode = "whiteboard"; // "whiteboard" | "presenter"
    this.pollTimer = null;
    this.isOpen = false;
    this.isDrawing = false;
    this.wbTool = "pen";
    this.wbColor = "#38bdf8";
    this.wbSize = 3;
    this.wbData = { strokes: [], shapes: [], stickies: [] };
    this.currentStroke = null;
    this.currentShape = null;
    this.lastRoomSignature = "";
    this.wbSyncTimer = null;

    this.bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("av_study_hall_sync") : null;
    if (this.bc) {
      this.bc.onmessage = (e) => {
        if (this.isOpen && e.data && e.data.roomId === this.activeRoomId) {
          this.refreshActiveRoom(true);
        }
      };
    }

    this.el = {
      root: document.getElementById("study-hall-view"),
      roomList: document.getElementById("sh-room-list"),
      createRoomBtn: document.getElementById("sh-create-room-btn"),
      joinCodeInput: document.getElementById("sh-join-code-input"),
      joinRoomBtn: document.getElementById("sh-join-room-btn"),
      memberList: document.getElementById("sh-member-list"),
      memberCount: document.getElementById("sh-member-count"),
      inviteCodePill: document.getElementById("sh-invite-code-pill"),
      copyInviteBtn: document.getElementById("sh-copy-invite-btn"),
      inviteInput: document.getElementById("sh-invite-input"),
      inviteSubmitBtn: document.getElementById("sh-invite-submit-btn"),
      roomHeaderTitle: document.getElementById("sh-room-title"),
      roomHeaderMeta: document.getElementById("sh-room-meta"),
      stageTabs: document.querySelectorAll(".sh-stage-tab"),
      whiteboardPane: document.getElementById("sh-whiteboard-pane"),
      presenterPane: document.getElementById("sh-presenter-pane"),
      wbCanvas: document.getElementById("sh-wb-canvas"),
      wbStickies: document.getElementById("sh-wb-stickies"),
      wbToolBtns: document.querySelectorAll("[data-wb-tool]"),
      wbColorBtns: document.querySelectorAll("[data-wb-color]"),
      wbSizeBtns: document.querySelectorAll("[data-wb-size]"),
      wbAddStickyBtn: document.getElementById("sh-wb-add-sticky"),
      wbUndoBtn: document.getElementById("sh-wb-undo"),
      wbClearBtn: document.getElementById("sh-wb-clear"),
      wbExportBtn: document.getElementById("sh-wb-export"),
      noteSelect: document.getElementById("sh-note-select"),
      presentNoteBtn: document.getElementById("sh-present-note-btn"),
      stopPresentBtn: document.getElementById("sh-stop-present-btn"),
      presenterBanner: document.getElementById("sh-presenter-banner"),
      presenterTitle: document.getElementById("sh-presenter-title"),
      presenterBody: document.getElementById("sh-presenter-body"),
      cloneNoteBtn: document.getElementById("sh-clone-note-btn"),
      chatMessages: document.getElementById("sh-chat-messages"),
      chatForm: document.getElementById("sh-chat-form"),
      chatInput: document.getElementById("sh-chat-input"),
      chatShareNoteBtn: document.getElementById("sh-chat-share-note")
    };

    this.bindEvents();
  }

  broadcastRoomUpdate(roomId) {
    if (this.bc && roomId) {
      this.bc.postMessage({ roomId, ts: Date.now() });
    }
  }

  parseBoard(jsonStr) {
    try {
      const parsed = JSON.parse(jsonStr || "{}");
      return {
        strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
        shapes: Array.isArray(parsed.shapes) ? parsed.shapes : [],
        stickies: Array.isArray(parsed.stickies) ? parsed.stickies : []
      };
    } catch {
      return { strokes: [], shapes: [], stickies: [] };
    }
  }

  initials(name) {
    const parts = (name || "?").trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || parts[0]?.[1] || "")).toUpperCase() || "?";
  }

  formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    } catch {
      return "";
    }
  }

  isOnline(iso) {
    try {
      return Date.now() - new Date(iso).getTime() < 90_000;
    } catch {
      return true;
    }
  }

  async open(joinCode = null) {
    this.isOpen = true;
    if (this.el.root) this.el.root.classList.remove("hidden");
    this.populateNotePicker();

    if (!this.getUser()) return;

    try {
      if (joinCode) {
        const joined = await this.api("/api/study/rooms/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: joinCode })
        });
        this.activeRoomId = joined.id;
        this.showToast(`Joined Study Hall #${joined.name}`);
      }

      this.rooms = await this.api("/api/study/rooms");
      if (!this.activeRoomId || !this.rooms.some((r) => r.id === this.activeRoomId)) {
        this.activeRoomId = this.rooms[0]?.id || null;
      }
      this.renderRooms();
      if (this.activeRoomId) {
        await this.refreshActiveRoom(false);
      }
    } catch (err) {
      this.showToast(err.message);
    }

    this.resizeWhiteboard();
    clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (this.isOpen && this.activeRoomId && !this.isDrawing) {
        this.refreshActiveRoom(true);
      }
    }, 2400);
  }

  close() {
    this.isOpen = false;
    if (this.el.root) this.el.root.classList.add("hidden");
    clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  populateNotePicker() {
    if (!this.el.noteSelect) return;
    const notes = this.getNotes() || [];
    const activeId = this.getActiveNoteId();
    const prev = this.el.noteSelect.value;
    this.el.noteSelect.innerHTML = notes.length
      ? notes.map((n) => `<option value="${n.id}">${this.escapeHtml(n.title || "Untitled Note")}</option>`).join("")
      : `<option value="">No notes in vault yet</option>`;
    if (activeId && notes.some((n) => n.id === activeId)) {
      this.el.noteSelect.value = activeId;
    } else if (prev && notes.some((n) => n.id === prev)) {
      this.el.noteSelect.value = prev;
    }
  }

  renderRooms() {
    if (!this.el.roomList) return;
    this.el.roomList.innerHTML = "";
    this.rooms.forEach((room) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `sh-room-item ${room.id === this.activeRoomId ? "active" : ""}`;
      btn.innerHTML = `
        <span class="sh-room-hash">#</span>
        <span class="sh-room-name">${this.escapeHtml(room.name)}</span>
        <span class="sh-room-code-mini">${this.escapeHtml(room.code)}</span>
      `;
      btn.addEventListener("click", () => {
        this.activeRoomId = room.id;
        this.lastRoomSignature = "";
        this.renderRooms();
        this.refreshActiveRoom(false);
      });
      this.el.roomList.appendChild(btn);
    });
  }

  async refreshActiveRoom(silent = false) {
    if (!this.activeRoomId) return;
    try {
      const detail = await this.api(`/api/study/rooms/${this.activeRoomId}`);
      this.detail = detail;
      const sig = `${detail.room.updatedAt}|${detail.members.length}|${detail.messages.length}|${detail.room.presentedNoteTitle || ""}`;
      if (!silent || sig !== this.lastRoomSignature) {
        this.lastRoomSignature = sig;
        this.wbData = this.parseBoard(detail.room.whiteboardJson);
        this.renderHeader();
        this.renderMembers();
        this.renderPresenter();
        this.renderChat();
        this.renderStickies();
        this.redrawWhiteboard();
      }
    } catch (err) {
      if (!silent) this.showToast(err.message);
    }
  }

  renderHeader() {
    if (!this.detail) return;
    const { room, members } = this.detail;
    if (this.el.roomHeaderTitle) this.el.roomHeaderTitle.textContent = `# ${room.name}`;
    if (this.el.roomHeaderMeta) {
      const pres = room.presentedNoteTitle ? ` · Presenting "${room.presentedNoteTitle}"` : " · Live Whiteboard Ready";
      this.el.roomHeaderMeta.textContent = `${members.length} member${members.length === 1 ? "" : "s"}${pres}`;
    }
    if (this.el.inviteCodePill) this.el.inviteCodePill.textContent = room.code;
  }

  renderMembers() {
    if (!this.el.memberList || !this.detail) return;
    const members = this.detail.members || [];
    if (this.el.memberCount) this.el.memberCount.textContent = String(members.length);
    this.el.memberList.innerHTML = "";
    members.forEach((m) => {
      const online = this.isOnline(m.lastSeenAt);
      const li = document.createElement("li");
      li.className = "sh-member-row";
      li.innerHTML = `
        <span class="sh-avatar">
          ${this.escapeHtml(this.initials(m.displayName))}
          <span class="sh-presence-dot ${online ? "online" : ""}"></span>
        </span>
        <span class="sh-member-name">${this.escapeHtml(m.displayName)}</span>
        ${m.role === "host" ? `<span class="sh-role-badge">Host</span>` : `<span class="sh-role-badge member">Peer</span>`}
      `;
      this.el.memberList.appendChild(li);
    });
  }

  renderSimpleMarkdown(md) {
    let html = this.escapeHtml(md || "");
    html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
    html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");
    html = html.replace(/^- \[x\] (.+)$/gim, "<li>☑ $1</li>");
    html = html.replace(/^- \[ \] (.+)$/gim, "<li>☐ $1</li>");
    html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
    html = html.replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    return html
      .split(/\n{2,}/)
      .map((b) => (/^<(h[1-3]|ul|pre)/.test(b.trim()) ? b : `<p>${b.replace(/\n/g, "<br/>")}</p>`))
      .join("\n");
  }

  renderPresenter() {
    if (!this.detail) return;
    const { presentedNoteTitle, presentedNoteContent, presentedBy } = this.detail.room;
    const hasNote = Boolean(presentedNoteTitle);

    if (this.el.stopPresentBtn) this.el.stopPresentBtn.classList.toggle("hidden", !hasNote);
    if (this.el.cloneNoteBtn) this.el.cloneNoteBtn.classList.toggle("hidden", !hasNote);

    if (!hasNote) {
      if (this.el.presenterBanner) {
        this.el.presenterBanner.textContent = "No note is currently on stage. Pick a note above and click 'Present on Stage' to share it live with classmates.";
      }
      if (this.el.presenterTitle) this.el.presenterTitle.textContent = "Waiting for Presenter…";
      if (this.el.presenterBody) {
        this.el.presenterBody.innerHTML = `<p class="empty-hint">Share any study guide, NeetCode sheet, or lecture note from your vault so everyone in <strong>#${this.escapeHtml(this.detail.room.name)}</strong> can read and save a copy.</p>`;
      }
      return;
    }

    if (this.el.presenterBanner) {
      this.el.presenterBanner.textContent = `● LIVE PRESENTATION · Shared by ${presentedBy || "Classmate"}`;
    }
    if (this.el.presenterTitle) this.el.presenterTitle.textContent = presentedNoteTitle;
    if (this.el.presenterBody) {
      this.el.presenterBody.innerHTML = this.renderSimpleMarkdown(presentedNoteContent || "");
    }
  }

  renderChat() {
    if (!this.el.chatMessages || !this.detail) return;
    const msgs = this.detail.messages || [];
    const wasAtBottom =
      this.el.chatMessages.scrollHeight - this.el.chatMessages.scrollTop - this.el.chatMessages.clientHeight < 60;

    this.el.chatMessages.innerHTML = "";
    msgs.forEach((msg) => {
      const div = document.createElement("div");
      div.className = "sh-chat-item";
      const noteCard = msg.sharedNoteTitle
        ? `
          <div class="sh-chat-note-card">
            <div class="sh-chat-note-meta">📄 Shared Note · ${this.escapeHtml(msg.sharedNoteTitle)}</div>
            <div class="sh-chat-note-actions">
              <button type="button" class="ghost-btn sh-open-shared-stage">View on Stage</button>
              <button type="button" class="secondary-btn sh-save-shared-vault">+ Save to My Vault</button>
            </div>
          </div>
        `
        : "";
      div.innerHTML = `
        <div class="sh-chat-head">
          <span class="sh-avatar sm">${this.escapeHtml(this.initials(msg.authorName))}</span>
          <strong class="sh-chat-author">${this.escapeHtml(msg.authorName)}</strong>
          <span class="sh-chat-time">${this.escapeHtml(this.formatTime(msg.createdAt))}</span>
        </div>
        ${msg.body ? `<div class="sh-chat-body">${this.escapeHtml(msg.body)}</div>` : ""}
        ${noteCard}
      `;
      if (msg.sharedNoteTitle) {
        const stageBtn = div.querySelector(".sh-open-shared-stage");
        const saveBtn = div.querySelector(".sh-save-shared-vault");
        if (stageBtn) {
          stageBtn.addEventListener("click", async () => {
            await this.presentNotePayload(msg.sharedNoteTitle, msg.sharedNoteContent || "");
            this.setStageMode("presenter");
          });
        }
        if (saveBtn) {
          saveBtn.addEventListener("click", () => {
            this.onImportNote(msg.sharedNoteTitle, msg.sharedNoteContent || "");
          });
        }
      }
      this.el.chatMessages.appendChild(div);
    });

    if (wasAtBottom) {
      this.el.chatMessages.scrollTop = this.el.chatMessages.scrollHeight;
    }
  }

  setStageMode(mode) {
    this.stageMode = mode === "presenter" ? "presenter" : "whiteboard";
    this.el.stageTabs.forEach((btn) => btn.classList.toggle("active", btn.dataset.shStage === this.stageMode));
    if (this.el.whiteboardPane) this.el.whiteboardPane.classList.toggle("hidden", this.stageMode !== "whiteboard");
    if (this.el.presenterPane) this.el.presenterPane.classList.toggle("hidden", this.stageMode !== "presenter");
    if (this.stageMode === "whiteboard") {
      requestAnimationFrame(() => this.resizeWhiteboard());
    }
  }

  resizeWhiteboard() {
    const canvas = this.el.wbCanvas;
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    canvas.style.width = `${Math.floor(rect.width)}px`;
    canvas.style.height = `${Math.floor(rect.height)}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.redrawWhiteboard();
  }

  drawShapeOnCtx(ctx, shape) {
    ctx.save();
    ctx.strokeStyle = shape.color || "#38bdf8";
    ctx.lineWidth = shape.size || 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const { x1, y1, x2, y2 } = shape;
    ctx.beginPath();
    if (shape.tool === "rect") {
      ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
    } else if (shape.tool === "circle") {
      const rx = Math.abs(x2 - x1) / 2;
      const ry = Math.abs(y2 - y1) / 2;
      ctx.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (shape.tool === "line" || shape.tool === "arrow") {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (shape.tool === "arrow") {
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const head = 12 + (shape.size || 3);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  redrawWhiteboard(previewShape = null) {
    const canvas = this.el.wbCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = parseFloat(canvas.style.width) || canvas.width;
    const h = parseFloat(canvas.style.height) || canvas.height;
    ctx.clearRect(0, 0, w, h);

    for (const s of this.wbData.strokes) {
      if (!s.points || s.points.length < 2) continue;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = s.color || "#38bdf8";
      ctx.lineWidth = s.tool === "highlighter" ? (s.size || 3) * 4.2 : (s.size || 3);
      ctx.globalAlpha = s.tool === "highlighter" ? 0.28 : 0.96;
      ctx.beginPath();
      ctx.moveTo(s.points[0][0], s.points[0][1]);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i][0], s.points[i][1]);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const sh of this.wbData.shapes) {
      this.drawShapeOnCtx(ctx, sh);
    }
    if (previewShape) {
      this.drawShapeOnCtx(ctx, previewShape);
    }
  }

  renderStickies() {
    const layer = this.el.wbStickies;
    if (!layer) return;
    layer.innerHTML = "";
    (this.wbData.stickies || []).forEach((st) => {
      const card = document.createElement("div");
      card.className = "sticky-note sh-wb-sticky";
      card.dataset.stickyColor = st.color || "amber";
      card.style.left = `${st.x}px`;
      card.style.top = `${st.y}px`;
      card.innerHTML = `
        <div class="sticky-header">
          <span class="sh-sticky-author">${this.escapeHtml(st.author || "Note")}</span>
          <button type="button" class="sticky-delete" title="Remove">✕</button>
        </div>
        <textarea class="sticky-body" placeholder="Shared sticky note..."></textarea>
      `;
      const ta = card.querySelector(".sticky-body");
      ta.value = st.text || "";
      ta.addEventListener("input", () => {
        st.text = ta.value;
        this.scheduleWhiteboardSync();
      });
      card.querySelector(".sticky-delete").addEventListener("click", () => {
        this.wbData.stickies = this.wbData.stickies.filter((x) => x.id !== st.id);
        this.renderStickies();
        this.scheduleWhiteboardSync();
      });
      const header = card.querySelector(".sticky-header");
      header.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = st.x;
        const origY = st.y;
        const onMove = (ev) => {
          st.x = Math.max(8, origX + (ev.clientX - startX));
          st.y = Math.max(8, origY + (ev.clientY - startY));
          card.style.left = `${st.x}px`;
          card.style.top = `${st.y}px`;
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          this.scheduleWhiteboardSync();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
      layer.appendChild(card);
    });
  }

  scheduleWhiteboardSync() {
    clearTimeout(this.wbSyncTimer);
    this.wbSyncTimer = setTimeout(() => this.syncWhiteboardNow(), 240);
  }

  async syncWhiteboardNow() {
    if (!this.activeRoomId) return;
    try {
      const updated = await this.api(`/api/study/rooms/${this.activeRoomId}/whiteboard`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whiteboardJson: JSON.stringify(this.wbData) })
      });
      if (this.detail) this.detail.room = updated;
      this.broadcastRoomUpdate(this.activeRoomId);
    } catch (err) {
      this.showToast(err.message);
    }
  }

  async presentNotePayload(title, content) {
    if (!this.activeRoomId) return;
    try {
      await this.api(`/api/study/rooms/${this.activeRoomId}/present`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content })
      });
      this.broadcastRoomUpdate(this.activeRoomId);
      await this.refreshActiveRoom(false);
    } catch (err) {
      this.showToast(err.message);
    }
  }

  bindEvents() {
    this.el.stageTabs.forEach((btn) => {
      btn.addEventListener("click", () => this.setStageMode(btn.dataset.shStage));
    });

    if (this.el.createRoomBtn) {
      this.el.createRoomBtn.addEventListener("click", async () => {
        const name = prompt("New Study Hall room name (e.g. Algorithms Prep, Bio 101):");
        if (!name || !name.trim()) return;
        try {
          const room = await this.api("/api/study/rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: name.trim() })
          });
          this.rooms.unshift(room);
          this.activeRoomId = room.id;
          this.renderRooms();
          await this.refreshActiveRoom(false);
          this.showToast(`Created #${room.name} (${room.code})`);
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }

    if (this.el.joinRoomBtn && this.el.joinCodeInput) {
      const doJoin = async () => {
        const code = this.el.joinCodeInput.value.trim();
        if (!code) return;
        try {
          const room = await this.api("/api/study/rooms/join", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code })
          });
          this.el.joinCodeInput.value = "";
          this.rooms = await this.api("/api/study/rooms");
          this.activeRoomId = room.id;
          this.renderRooms();
          await this.refreshActiveRoom(false);
          this.broadcastRoomUpdate(room.id);
          this.showToast(`Joined #${room.name}`);
        } catch (err) {
          this.showToast(err.message);
        }
      };
      this.el.joinRoomBtn.addEventListener("click", doJoin);
      this.el.joinCodeInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doJoin();
        }
      });
    }

    if (this.el.copyInviteBtn) {
      this.el.copyInviteBtn.addEventListener("click", async () => {
        if (!this.detail) return;
        const url = `${window.location.origin}${window.location.pathname}?joinRoom=${encodeURIComponent(this.detail.room.code)}`;
        try {
          await navigator.clipboard.writeText(url);
          this.showToast(`Copied invite link (${this.detail.room.code})`);
        } catch {
          this.showToast(`Share invite code: ${this.detail.room.code}`);
        }
      });
    }

    if (this.el.inviteSubmitBtn && this.el.inviteInput) {
      const doInvite = async () => {
        const classmate = this.el.inviteInput.value.trim();
        if (!classmate || !this.activeRoomId) return;
        try {
          this.detail = await this.api(`/api/study/rooms/${this.activeRoomId}/invite`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ classmate })
          });
          this.el.inviteInput.value = "";
          this.renderHeader();
          this.renderMembers();
          this.renderChat();
          this.broadcastRoomUpdate(this.activeRoomId);
          this.showToast(`Invited ${classmate}`);
        } catch (err) {
          this.showToast(err.message);
        }
      };
      this.el.inviteSubmitBtn.addEventListener("click", doInvite);
      this.el.inviteInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doInvite();
        }
      });
    }

    // Shared Whiteboard Tools
    this.el.wbToolBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this.wbTool = btn.dataset.wbTool;
        this.el.wbToolBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    this.el.wbColorBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this.wbColor = btn.dataset.wbColor;
        this.el.wbColorBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    this.el.wbSizeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this.wbSize = Number(btn.dataset.wbSize) || 3;
        this.el.wbSizeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    if (this.el.wbAddStickyBtn) {
      this.el.wbAddStickyBtn.addEventListener("click", () => {
        const user = this.getUser();
        this.wbData.stickies.push({
          id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          x: 40 + (this.wbData.stickies.length % 5) * 32,
          y: 36 + (this.wbData.stickies.length % 4) * 28,
          color: "amber",
          author: user ? user.name : "Study Note",
          text: ""
        });
        this.renderStickies();
        this.scheduleWhiteboardSync();
      });
    }

    if (this.el.wbUndoBtn) {
      this.el.wbUndoBtn.addEventListener("click", () => {
        if (this.wbData.strokes.length) this.wbData.strokes.pop();
        else if (this.wbData.shapes.length) this.wbData.shapes.pop();
        this.redrawWhiteboard();
        this.scheduleWhiteboardSync();
      });
    }

    if (this.el.wbClearBtn) {
      this.el.wbClearBtn.addEventListener("click", () => {
        this.wbData = { strokes: [], shapes: [], stickies: [] };
        this.renderStickies();
        this.redrawWhiteboard();
        this.syncWhiteboardNow();
        this.showToast("Whiteboard cleared");
      });
    }

    if (this.el.wbExportBtn) {
      this.el.wbExportBtn.addEventListener("click", () => {
        if (!this.el.wbCanvas) return;
        const a = document.createElement("a");
        a.href = this.el.wbCanvas.toDataURL("image/png");
        a.download = `study-hall-whiteboard.png`;
        a.click();
        this.showToast("Exported whiteboard PNG");
      });
    }

    if (this.el.wbCanvas) {
      const getPt = (e) => {
        const rect = this.el.wbCanvas.getBoundingClientRect();
        return [Math.round(e.clientX - rect.left), Math.round(e.clientY - rect.top)];
      };

      this.el.wbCanvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.el.wbCanvas.setPointerCapture(e.pointerId);
        const [x, y] = getPt(e);
        this.isDrawing = true;

        if (this.wbTool === "eraser") {
          const eraseAt = (px, py) => {
            this.wbData.strokes = this.wbData.strokes.filter(
              (s) => !s.points.some((pt) => Math.hypot(pt[0] - px, pt[1] - py) < 18)
            );
            this.wbData.shapes = this.wbData.shapes.filter(
              (sh) => Math.hypot((sh.x1 + sh.x2) / 2 - px, (sh.y1 + sh.y2) / 2 - py) > 28
            );
            this.redrawWhiteboard();
          };
          eraseAt(x, y);
          this.currentStroke = { eraser: true, eraseAt };
        } else if (this.wbTool === "pen" || this.wbTool === "highlighter") {
          this.currentStroke = { tool: this.wbTool, color: this.wbColor, size: this.wbSize, points: [[x, y]] };
          this.wbData.strokes.push(this.currentStroke);
        } else {
          this.currentShape = { tool: this.wbTool, color: this.wbColor, size: this.wbSize, x1: x, y1: y, x2: x, y2: y };
        }
      });

      this.el.wbCanvas.addEventListener("pointermove", (e) => {
        if (!this.isDrawing) return;
        const [x, y] = getPt(e);
        if (this.currentStroke && this.currentStroke.eraser) {
          this.currentStroke.eraseAt(x, y);
        } else if (this.currentStroke) {
          this.currentStroke.points.push([x, y]);
          this.redrawWhiteboard();
        } else if (this.currentShape) {
          this.currentShape.x2 = x;
          this.currentShape.y2 = y;
          this.redrawWhiteboard(this.currentShape);
        }
      });

      const finishDraw = () => {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        if (this.currentShape) {
          this.wbData.shapes.push(this.currentShape);
          this.currentShape = null;
          this.redrawWhiteboard();
        }
        this.currentStroke = null;
        this.scheduleWhiteboardSync();
      };
      this.el.wbCanvas.addEventListener("pointerup", finishDraw);
      this.el.wbCanvas.addEventListener("pointercancel", finishDraw);
      window.addEventListener("resize", () => {
        if (this.isOpen && this.stageMode === "whiteboard") this.resizeWhiteboard();
      });
    }

    // Shared Notes Presenter Controls
    if (this.el.presentNoteBtn) {
      this.el.presentNoteBtn.addEventListener("click", async () => {
        const notes = this.getNotes() || [];
        const picked = notes.find((n) => n.id === this.el.noteSelect?.value) || notes[0];
        if (!picked) {
          this.showToast("Create a note first to present it!");
          return;
        }
        await this.presentNotePayload(picked.title, picked.content || "");
        this.setStageMode("presenter");
        this.showToast(`Presenting "${picked.title}" to Study Hall`);
      });
    }

    if (this.el.stopPresentBtn) {
      this.el.stopPresentBtn.addEventListener("click", async () => {
        await this.presentNotePayload("", "");
        this.showToast("Stopped presenting note");
      });
    }

    if (this.el.cloneNoteBtn) {
      this.el.cloneNoteBtn.addEventListener("click", () => {
        if (!this.detail?.room?.presentedNoteTitle) return;
        this.onImportNote(this.detail.room.presentedNoteTitle, this.detail.room.presentedNoteContent || "");
      });
    }

    // Live Group Chat Composer
    if (this.el.chatForm) {
      this.el.chatForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const body = (this.el.chatInput?.value || "").trim();
        if (!body || !this.activeRoomId) return;
        try {
          await this.api(`/api/study/rooms/${this.activeRoomId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body })
          });
          this.el.chatInput.value = "";
          this.broadcastRoomUpdate(this.activeRoomId);
          await this.refreshActiveRoom(false);
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }

    if (this.el.chatShareNoteBtn) {
      this.el.chatShareNoteBtn.addEventListener("click", async () => {
        if (!this.activeRoomId) return;
        const notes = this.getNotes() || [];
        const picked = notes.find((n) => n.id === (this.el.noteSelect?.value || this.getActiveNoteId())) || notes[0];
        if (!picked) {
          this.showToast("No notes in your vault to share yet.");
          return;
        }
        try {
          await this.api(`/api/study/rooms/${this.activeRoomId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              body: `Shared study note: ${picked.title}`,
              sharedNoteTitle: picked.title,
              sharedNoteContent: picked.content || ""
            })
          });
          this.broadcastRoomUpdate(this.activeRoomId);
          await this.refreshActiveRoom(false);
          this.showToast(`Shared "${picked.title}" in Study Hall chat`);
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }
  }
}

window.StudyHallController = StudyHallController;
