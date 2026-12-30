// Discord-Style Collaborative Study Hall Engine
// Features:
// - Daniel Aagentah-inspired Volumetric LiDAR Particle Circle Icons (Discord Guild Orbs + Tab Orb)
// - Live Voice, Video & Screen Share (WebRTC getUserMedia / getDisplayMedia + Web Audio Speaking Ring)
// - Built-in Mic, Camera & Speaker Self-Test Bench (live VU meter, 3s mic playback, speaker chime, device selectors)
// - Universal Discord Chat sharing text, vault notes, photos, videos, PDFs, and any file
// - Shared Whiteboard & Live Notes Presenter Stage synced via REST + BroadcastChannel

class StudyHallController {
  constructor(opts) {
    this.api = opts.api;
    this.getNotes = opts.getNotes;
    this.getActiveNoteId = opts.getActiveNoteId;
    this.getUser = opts.getUser;
    this.onImportNote = opts.onImportNote;
    this.showToast = opts.showToast;
    this.escapeHtml = opts.escapeHtml;
    this.attachmentUrl = opts.attachmentUrl || ((id, dl) => `/api/attachments/${id}/file${dl ? "?download=1" : ""}`);
    this.onAttachmentUploaded = opts.onAttachmentUploaded || null;

    this.rooms = [];
    this.activeRoomId = null;
    this.detail = null;
    this.stageMode = "chat"; // "chat" | "voice" | "avtest" | "whiteboard" | "presenter"
    this.pollTimer = null;
    this.isOpen = false;
    this.isDrawing = false;
    this.wbTool = "pen";
    this.wbColor = "#38bdf8";
    this.wbSize = 4;
    this.wbData = { strokes: [], shapes: [], stickies: [] };
    this.currentStroke = null;
    this.currentShape = null;
    this.lastRoomSignature = "";
    this.wbSyncTimer = null;

    // WebRTC / Audio-Video Hardware State
    this.localStream = null;
    this.screenStream = null;
    this.micEnabled = false;
    this.camEnabled = false;
    this.voiceConnected = false;
    this.audioCtx = null;
    this.analyser = null;
    this.micDataArr = null;
    this.meterRaf = null;
    this.isRecordingTest = false;

    // Animated Daniel-style Particle Circle Orbs
    this.orbCanvases = new Map();
    this.orbAnimTime = 0;
    this.orbLastTs = performance.now();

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
      tabBtnOrb: document.getElementById("studyhall-btn-orb"),
      navBtnOrb: document.getElementById("nav-studyhall-orb"),
      headerOrb: document.getElementById("dc-header-orb"),
      stageOrb: document.getElementById("dc-stage-orb"),
      mobileChannelsBtn: document.getElementById("dc-mobile-channels-btn"),
      mobileMembersBtn: document.getElementById("dc-mobile-members-btn"),
      drawerBackdrop: document.getElementById("dc-drawer-backdrop"),
      stagePills: document.querySelectorAll(".dc-stage-pill"),
      roomList: document.getElementById("sh-room-list"),
      createRoomBtn: document.getElementById("sh-create-room-btn"),
      quickAvBtn: document.getElementById("dc-quick-av-btn"),
      toggleJoinBtn: document.getElementById("dc-toggle-join-btn"),
      joinPopover: document.getElementById("dc-join-popover"),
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
      activeChIcon: document.getElementById("dc-active-ch-icon"),
      activeChTitle: document.getElementById("dc-active-ch-title"),
      channelBtns: document.querySelectorAll(".dc-channel-btn"),
      headerCallBtn: document.getElementById("dc-header-call-btn"),
      headerTestBtn: document.getElementById("dc-header-test-btn"),

      // Stage Panes
      chatPane: document.getElementById("dc-chat-pane"),
      voicePane: document.getElementById("dc-voice-pane"),
      whiteboardPane: document.getElementById("sh-whiteboard-pane"),
      presenterPane: document.getElementById("sh-presenter-pane"),

      // Voice/Video & AV Test Elements
      voiceOccupants: document.getElementById("dc-voice-occupants"),
      occAvatar: document.getElementById("dc-occ-avatar"),
      occName: document.getElementById("dc-occ-name"),
      occBadges: document.getElementById("dc-occ-badges"),
      voiceStatusStrip: document.getElementById("dc-voice-status-strip"),
      voiceConnSub: document.getElementById("dc-voice-conn-sub"),
      selfAvatar: document.getElementById("dc-self-avatar"),
      selfName: document.getElementById("dc-self-name"),
      selfStatus: document.getElementById("dc-self-status"),
      dockMic: document.getElementById("dc-dock-mic"),
      dockCam: document.getElementById("dc-dock-cam"),
      dockScreen: document.getElementById("dc-dock-screen"),
      dockHangup: document.getElementById("dc-dock-hangup"),

      localTile: document.getElementById("dc-local-tile"),
      localVideo: document.getElementById("dc-local-video"),
      localFallback: document.getElementById("dc-local-fallback"),
      localFallbackLabel: document.getElementById("dc-local-fallback-label"),
      localTileName: document.getElementById("dc-local-tile-name"),
      localTileState: document.getElementById("dc-local-tile-state"),
      screenTile: document.getElementById("dc-screen-tile"),
      screenVideo: document.getElementById("dc-screen-video"),

      avTester: document.getElementById("dc-av-tester"),
      avStatusText: document.getElementById("dc-av-status-text"),
      startAvTestBtn: document.getElementById("dc-start-av-test"),
      recordMicTestBtn: document.getElementById("dc-record-mic-test"),
      speakerTestBtn: document.getElementById("dc-speaker-test"),
      camSelect: document.getElementById("dc-cam-select"),
      micSelect: document.getElementById("dc-mic-select"),
      micMeterFill: document.getElementById("dc-mic-meter-fill"),
      micDb: document.getElementById("dc-mic-db"),

      callMicBtn: document.getElementById("dc-call-mic"),
      callCamBtn: document.getElementById("dc-call-cam"),
      callScreenBtn: document.getElementById("dc-call-screen"),
      callWbBtn: document.getElementById("dc-call-whiteboard"),
      callNotesBtn: document.getElementById("dc-call-notes"),
      callLeaveBtn: document.getElementById("dc-call-leave"),

      // Chat & Universal File Sharing
      chatMessages: document.getElementById("sh-chat-messages"),
      chatForm: document.getElementById("sh-chat-form"),
      chatInput: document.getElementById("sh-chat-input"),
      attachMediaBtn: document.getElementById("dc-attach-media-btn"),
      mediaFileInput: document.getElementById("dc-media-file-input"),
      chatShareNoteBtn: document.getElementById("sh-chat-share-note"),

      // Whiteboard
      wbCanvas: document.getElementById("sh-wb-canvas"),
      wbStickies: document.getElementById("sh-wb-stickies"),
      wbToolBtns: document.querySelectorAll("[data-wb-tool]"),
      wbColorBtns: document.querySelectorAll("[data-wb-color]"),
      wbSizeBtns: document.querySelectorAll("[data-wb-size]"),
      wbAddStickyBtn: document.getElementById("sh-wb-add-sticky"),
      wbUndoBtn: document.getElementById("sh-wb-undo"),
      wbClearBtn: document.getElementById("sh-wb-clear"),
      wbExportBtn: document.getElementById("sh-wb-export"),

      // Presenter
      noteSelect: document.getElementById("sh-note-select"),
      presentNoteBtn: document.getElementById("sh-present-note-btn"),
      stopPresentBtn: document.getElementById("sh-stop-present-btn"),
      presenterBanner: document.getElementById("sh-presenter-banner"),
      presenterTitle: document.getElementById("sh-presenter-title"),
      presenterBody: document.getElementById("sh-presenter-body"),
      cloneNoteBtn: document.getElementById("sh-clone-note-btn")
    };

    this.initParticleOrbs();
    this.bindEvents();
  }

  // =========================================================
  // DANIEL-STYLE VOLUMETRIC LIDAR PARTICLE CIRCLE ORB ENGINE
  // =========================================================
  makeOrbPoints(seed, count) {
    let s = (seed * 2654435761) >>> 0;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const pts = [];
    for (let i = 0; i < count; i++) {
      // Spherical shell + dense glowing equatorial anomaly band (Daniel nw_wrld/0031 DNA in a circle)
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const r = 0.62 + Math.pow(rand(), 0.55) * 0.36;
      const sr = Math.sqrt(Math.max(0, 1 - u * u));
      const x = r * sr * Math.cos(theta);
      const y = r * u;
      const z = r * sr * Math.sin(theta);
      const isVein = Math.abs(y + Math.sin(theta * 2 + seed) * 0.28) < 0.19 || (rand() < 0.14);
      pts.push({ x, y, z, vein: isVein, lum: 0.42 + rand() * 0.58 });
    }
    return pts;
  }

  registerOrbCanvas(canvas, seed = 1, pointCount = 95) {
    if (!canvas) return;
    this.orbCanvases.set(canvas, {
      seed,
      pts: this.makeOrbPoints(seed, pointCount)
    });
  }

  getThemeAccentRgb() {
    const raw = getComputedStyle(document.body).getPropertyValue("--accent-rgb").trim();
    const parts = raw.split(",").map((n) => parseInt(n.trim(), 10));
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) return parts;
    return [255, 34, 44]; // Daniel signature crimson default
  }

  drawOrb(canvas, data, t, accentRgb) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rad = Math.min(w, h) * 0.44;
    const [ar, ag, ab] = accentRgb;

    // Matte obsidian circular backdrop
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#050608";
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crimson/accent volumetric core glow
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.05, cx, cy, rad * 1.12);
    grad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.28)`);
    grad.addColorStop(0.6, "rgba(232, 236, 239, 0.05)");
    grad.addColorStop(1, "rgba(5, 6, 8, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine orbital reticle circle
    ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.42)`;
    ctx.lineWidth = Math.max(0.75, w * 0.022);
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.96, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating 3D volumetric LiDAR pointcloud sphere
    const ay = t * 0.65 + data.seed * 1.1;
    const ax = 0.32 + Math.sin(t * 0.4 + data.seed) * 0.14;
    const cosY = Math.cos(ay), sinY = Math.sin(ay);
    const cosX = Math.cos(ax), sinX = Math.sin(ax);
    const dotBase = Math.max(1.0, w * 0.032);

    for (let i = 0; i < data.pts.length; i++) {
      const p = data.pts[i];
      const x1 = p.x * cosY + p.z * sinY;
      const z1 = -p.x * sinY + p.z * cosY;
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;
      const persp = 2.4 / (2.55 - z2);
      const sx = cx + x1 * rad * 0.82 * persp;
      const sy = cy - y2 * rad * 0.82 * persp;
      const depthAlpha = Math.max(0.16, Math.min(1, (z2 + 1.15) * 0.52 * p.lum));
      const sz = dotBase * (p.vein ? 1.18 : 0.88) * (0.75 + 0.35 * persp);

      ctx.fillStyle = p.vein
        ? `rgba(${ar}, ${ag}, ${ab}, ${depthAlpha.toFixed(2)})`
        : `rgba(234, 238, 242, ${(depthAlpha * 0.9).toFixed(2)})`;
      ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
    }
  }

  initParticleOrbs() {
    this.registerOrbCanvas(this.el.tabBtnOrb, 7, 56);
    this.registerOrbCanvas(this.el.navBtnOrb, 13, 56);
    this.registerOrbCanvas(this.el.headerOrb, 19, 72);
    this.registerOrbCanvas(this.el.stageOrb, 31, 210);

    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - this.orbLastTs) / 1000);
      this.orbLastTs = ts;
      this.orbAnimTime += dt;
      const accentRgb = this.getThemeAccentRgb();

      this.orbCanvases.forEach((data, canvas) => {
        if (!canvas.isConnected) {
          this.orbCanvases.delete(canvas);
          return;
        }
        // Always animate the top-bar & bottom-nav circle icons; animate internal orbs when Study Hall is open
        if (canvas === this.el.tabBtnOrb || canvas === this.el.navBtnOrb || this.isOpen) {
          this.drawOrb(canvas, data, this.orbAnimTime, accentRgb);
        }
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // =========================================================
  // WEBRTC VOICE, VIDEO, SCREEN SHARE & HARDWARE TEST BENCH
  // =========================================================
  async refreshMediaDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === "videoinput");
      const mics = devices.filter((d) => d.kind === "audioinput");
      if (this.el.camSelect) {
        const cur = this.el.camSelect.value;
        this.el.camSelect.innerHTML = cams.length
          ? cams.map((c, idx) => `<option value="${this.escapeHtml(c.deviceId)}">📹 ${this.escapeHtml(c.label || `Camera ${idx + 1}`)}</option>`).join("")
          : `<option value="">No camera detected</option>`;
        if (cur && cams.some((c) => c.deviceId === cur)) this.el.camSelect.value = cur;
      }
      if (this.el.micSelect) {
        const cur = this.el.micSelect.value;
        this.el.micSelect.innerHTML = mics.length
          ? mics.map((m, idx) => `<option value="${this.escapeHtml(m.deviceId)}">🎙 ${this.escapeHtml(m.label || `Microphone ${idx + 1}`)}</option>`).join("")
          : `<option value="">No microphone detected</option>`;
        if (cur && mics.some((m) => m.deviceId === cur)) this.el.micSelect.value = cur;
      }
    } catch {
      // ignore permission-gated labels
    }
  }

  async ensureLocalMedia({ wantAudio = true, wantVideo = true } = {}) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Camera & microphone require HTTPS or localhost.");
    }
    const camId = this.el.camSelect?.value;
    const micId = this.el.micSelect?.value;
    const constraints = {
      audio: wantAudio ? (micId ? { deviceId: { exact: micId } } : true) : false,
      video: wantVideo ? (camId ? { deviceId: { exact: camId }, width: { ideal: 1280 }, height: { ideal: 720 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }) : false
    };

    this.stopLocalMedia(false);
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.localStream = stream;
    this.voiceConnected = true;
    this.micEnabled = stream.getAudioTracks().some((t) => t.enabled);
    this.camEnabled = stream.getVideoTracks().some((t) => t.enabled);

    if (this.el.localVideo) {
      this.el.localVideo.srcObject = stream;
    }

    this.startMicAnalyser(stream);
    await this.refreshMediaDevices();
    this.syncVoiceUI();
    return stream;
  }

  startMicAnalyser(stream) {
    this.stopMicAnalyser();
    if (!stream || stream.getAudioTracks().length === 0) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      this.micDataArr = new Uint8Array(this.analyser.frequencyBinCount);

      const updateMeter = () => {
        if (!this.analyser || !this.localStream) return;
        this.analyser.getByteTimeDomainData(this.micDataArr);
        let sum = 0;
        for (let i = 0; i < this.micDataArr.length; i++) {
          const v = (this.micDataArr[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / this.micDataArr.length);
        const pct = this.micEnabled ? Math.min(100, Math.round(rms * 340)) : 0;
        const speaking = this.micEnabled && pct > 9;

        if (this.el.micMeterFill) this.el.micMeterFill.style.width = `${pct}%`;
        if (this.el.micDb) this.el.micDb.textContent = `${pct}%`;
        if (this.el.localTile) this.el.localTile.classList.toggle("speaking", speaking);
        if (this.el.occAvatar) this.el.occAvatar.classList.toggle("speaking-ring", speaking);

        this.meterRaf = requestAnimationFrame(updateMeter);
      };
      this.meterRaf = requestAnimationFrame(updateMeter);
    } catch {
      // ignore Web Audio init issues
    }
  }

  stopMicAnalyser() {
    if (this.meterRaf) cancelAnimationFrame(this.meterRaf);
    this.meterRaf = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    if (this.el.micMeterFill) this.el.micMeterFill.style.width = "0%";
    if (this.el.micDb) this.el.micDb.textContent = "0%";
    if (this.el.localTile) this.el.localTile.classList.remove("speaking");
  }

  stopLocalMedia(clearScreen = true) {
    this.stopMicAnalyser();
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.el.localVideo) this.el.localVideo.srcObject = null;
    if (clearScreen && this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
      if (this.el.screenVideo) this.el.screenVideo.srcObject = null;
    }
    this.micEnabled = false;
    this.camEnabled = false;
    this.voiceConnected = Boolean(this.screenStream);
    this.syncVoiceUI();
  }

  async toggleMic() {
    if (!this.localStream || this.localStream.getAudioTracks().length === 0) {
      try {
        await this.ensureLocalMedia({ wantAudio: true, wantVideo: this.camEnabled });
        this.showToast("Microphone live");
      } catch (err) {
        this.showToast(`Mic error: ${err.message}`);
      }
      return;
    }
    this.micEnabled = !this.micEnabled;
    this.localStream.getAudioTracks().forEach((t) => { t.enabled = this.micEnabled; });
    this.syncVoiceUI();
    this.showToast(this.micEnabled ? "Microphone unmuted" : "Microphone muted");
  }

  async toggleCam() {
    if (!this.localStream || this.localStream.getVideoTracks().length === 0) {
      try {
        await this.ensureLocalMedia({ wantAudio: true, wantVideo: true });
        if (this.stageMode === "chat") this.setStageMode("voice");
        this.showToast("Camera live");
      } catch (err) {
        this.showToast(`Camera error: ${err.message}`);
      }
      return;
    }
    this.camEnabled = !this.camEnabled;
    this.localStream.getVideoTracks().forEach((t) => { t.enabled = this.camEnabled; });
    this.syncVoiceUI();
    this.showToast(this.camEnabled ? "Camera turned on" : "Camera turned off");
  }

  async toggleScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
      if (this.el.screenVideo) this.el.screenVideo.srcObject = null;
      this.syncVoiceUI();
      this.showToast("Stopped screen share");
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      this.showToast("Screen sharing is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      this.screenStream = stream;
      this.voiceConnected = true;
      if (this.el.screenVideo) this.el.screenVideo.srcObject = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        this.screenStream = null;
        if (this.el.screenVideo) this.el.screenVideo.srcObject = null;
        this.syncVoiceUI();
      });
      this.setStageMode("voice");
      this.syncVoiceUI();
      this.showToast("Screen sharing live in Study Hall");
    } catch (err) {
      if (err.name !== "AbortError" && err.name !== "NotAllowedError") {
        this.showToast(`Screen share error: ${err.message}`);
      }
    }
  }

  async runAvHardwareTest() {
    this.setStageMode("avtest");
    try {
      const stream = await this.ensureLocalMedia({ wantAudio: true, wantVideo: true });
      const vTrack = stream.getVideoTracks()[0];
      const aTrack = stream.getAudioTracks()[0];
      const vSettings = vTrack?.getSettings?.() || {};
      const resLabel = vSettings.width ? `${vSettings.width}×${vSettings.height}` : "Active";
      if (this.el.avStatusText) {
        this.el.avStatusText.textContent = `✓ Camera Active (${resLabel}) · ✓ Mic Active (${aTrack?.label || "Ready"}) — speak to watch the meter react!`;
      }
      this.showToast("Audio & Video Test running — speak to check your mic level!");
    } catch (err) {
      if (this.el.avStatusText) {
        this.el.avStatusText.textContent = `⚠ Hardware access blocked: ${err.message}`;
      }
      this.showToast(`Could not access camera/mic: ${err.message}`);
    }
  }

  async recordThreeSecondMicTest() {
    if (this.isRecordingTest) return;
    try {
      if (!this.localStream || this.localStream.getAudioTracks().length === 0) {
        await this.ensureLocalMedia({ wantAudio: true, wantVideo: this.camEnabled });
      }
      if (!this.micEnabled) {
        this.micEnabled = true;
        this.localStream.getAudioTracks().forEach((t) => { t.enabled = true; });
        this.syncVoiceUI();
      }
      const audioOnly = new MediaStream(this.localStream.getAudioTracks());
      const recorder = new MediaRecorder(audioOnly);
      const chunks = [];
      this.isRecordingTest = true;
      if (this.el.recordMicTestBtn) this.el.recordMicTestBtn.textContent = "● Recording (3s)…";
      if (this.el.avStatusText) this.el.avStatusText.textContent = "🎙 Recording 3 seconds of your voice… say something!";

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = () => {
        this.isRecordingTest = false;
        if (this.el.recordMicTestBtn) this.el.recordMicTestBtn.textContent = "🎙 Record 3s Mic Playback";
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        if (this.el.avStatusText) this.el.avStatusText.textContent = "🔊 Playing back your microphone recording…";
        audio.onended = () => {
          URL.revokeObjectURL(url);
          if (this.el.avStatusText) this.el.avStatusText.textContent = "✓ Mic playback complete! If you heard yourself, your audio works.";
        };
        audio.play().catch(() => {});
      };
      recorder.start();
      setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, 3000);
    } catch (err) {
      this.isRecordingTest = false;
      if (this.el.recordMicTestBtn) this.el.recordMicTestBtn.textContent = "🎙 Record 3s Mic Playback";
      this.showToast(`Mic test failed: ${err.message}`);
    }
  }

  playSpeakerTestChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.14;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
      setTimeout(() => ctx.close().catch(() => {}), 1100);
      if (this.el.avStatusText) this.el.avStatusText.textContent = "🔊 Played speaker test chime (C5-E5-G5-C6).";
      this.showToast("Playing speaker test chime");
    } catch (err) {
      this.showToast(`Speaker test error: ${err.message}`);
    }
  }

  syncVoiceUI() {
    const user = this.getUser();
    const displayName = user ? user.name : "Guest";
    if (this.el.selfName) this.el.selfName.textContent = displayName;
    if (this.el.selfAvatar) this.el.selfAvatar.textContent = this.initials(displayName);
    if (this.el.localTileName) this.el.localTileName.textContent = displayName;
    if (this.el.occName) this.el.occName.textContent = displayName;
    if (this.el.occAvatar) this.el.occAvatar.textContent = this.initials(displayName);

    const hasVideo = this.camEnabled && Boolean(this.localStream?.getVideoTracks().length);
    if (this.el.localVideo) this.el.localVideo.classList.toggle("hidden", !hasVideo);
    if (this.el.localFallback) this.el.localFallback.classList.toggle("hidden", hasVideo);
    if (this.el.screenTile) this.el.screenTile.classList.toggle("hidden", !this.screenStream);
    if (this.el.voiceStatusStrip) this.el.voiceStatusStrip.classList.toggle("hidden", !this.voiceConnected);
    if (this.el.voiceOccupants) this.el.voiceOccupants.classList.toggle("hidden", !this.voiceConnected);

    if (this.el.selfStatus) {
      this.el.selfStatus.textContent = this.voiceConnected
        ? (this.micEnabled ? "Voice Live" : "Muted")
        : "Online";
    }
    if (this.el.localTileState) {
      this.el.localTileState.textContent = !this.voiceConnected
        ? "Standby"
        : `${this.micEnabled ? "🎙 Live" : "🔇 Muted"}${hasVideo ? " · 📹 HD" : ""}`;
      this.el.localTileState.classList.toggle("live", this.voiceConnected);
    }
    if (this.el.occBadges) {
      this.el.occBadges.textContent = `${this.micEnabled ? "🎙" : "🔇"}${hasVideo ? " 📹" : ""}${this.screenStream ? " 🖥" : ""}`;
    }

    [this.el.dockMic, this.el.callMicBtn].forEach((b) => {
      if (!b) return;
      b.classList.toggle("active", this.micEnabled);
      b.classList.toggle("muted", this.voiceConnected && !this.micEnabled);
    });
    [this.el.dockCam, this.el.callCamBtn].forEach((b) => {
      if (b) b.classList.toggle("active", hasVideo);
    });
    [this.el.dockScreen, this.el.callScreenBtn].forEach((b) => {
      if (b) b.classList.toggle("active", Boolean(this.screenStream));
    });
  }

  // =========================================================
  // ROOMS, DISCORD CHAT, UNIVERSAL MEDIA & SHARED WHITEBOARD
  // =========================================================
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
      return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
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
    this.syncVoiceUI();
    this.refreshMediaDevices();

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

    if (this.stageMode === "whiteboard") this.resizeWhiteboard();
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
    this.rooms.forEach((room, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `dc-guild-orb-btn ${room.id === this.activeRoomId ? "active" : ""}`;
      btn.title = `${room.name} (${room.code})`;
      btn.innerHTML = `
        <span class="dc-guild-pill"></span>
        <canvas class="dc-guild-orb" width="46" height="46"></canvas>
      `;
      const orbCanvas = btn.querySelector("canvas");
      this.registerOrbCanvas(orbCanvas, idx * 17 + 11, 88);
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
    if (this.el.roomHeaderTitle) this.el.roomHeaderTitle.textContent = room.name;
    if (this.el.inviteCodePill) this.el.inviteCodePill.textContent = room.code;
    if (this.el.roomHeaderMeta) {
      const pres = room.presentedNoteTitle ? ` · Presenting "${room.presentedNoteTitle}"` : " · Speak, share video & notes";
      this.el.roomHeaderMeta.textContent = `${members.length} online${pres}`;
    }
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

  safeMediaUrl(url) {
    const raw = String(url || "").trim();
    if (/^(\/api\/attachments\/[a-z0-9-]+\/file(\?download=1)?|blob:https?:\/\/[^\s"'<>]+)$/i.test(raw)) {
      return this.escapeHtml(raw);
    }
    return "";
  }

  renderMessageBodyHtml(rawBody) {
    let html = this.escapeHtml(rawBody || "");
    // Render shared photos, videos, and files inline just like Discord embeds (protocol-validated)
    html = html.replace(/!\[\[studyfile:([a-z0-9-]+)\|([^|\]]+)\|([a-z]+)\]\]/gi, (_, attId, name, cat) => {
      const url = this.safeMediaUrl(this.attachmentUrl(attId, false));
      const dlUrl = this.safeMediaUrl(this.attachmentUrl(attId, true));
      if (!url) return "";
      if (cat === "photo") {
        return `<div class="dc-media-embed"><img src="${url}" alt="${name}" loading="lazy" /></div>`;
      }
      if (cat === "video") {
        return `<div class="dc-media-embed"><video src="${url}" controls preload="metadata"></video></div>`;
      }
      return `<div class="dc-file-embed"><span>📎 <strong>${name}</strong></span><a class="secondary-btn compact-btn" href="${dlUrl}" download>Download</a></div>`;
    });
    return html.replace(/\n/g, "<br/>");
  }

  renderPresenter() {
    if (!this.detail) return;
    const { presentedNoteTitle, presentedNoteContent, presentedBy } = this.detail.room;
    const hasNote = Boolean(presentedNoteTitle);

    if (this.el.stopPresentBtn) this.el.stopPresentBtn.classList.toggle("hidden", !hasNote);
    if (this.el.cloneNoteBtn) this.el.cloneNoteBtn.classList.toggle("hidden", !hasNote);

    if (!hasNote) {
      if (this.el.presenterBanner) {
        this.el.presenterBanner.textContent = "Pick any note above and click 'Present on Stage' to share it live with classmates.";
      }
      if (this.el.presenterTitle) this.el.presenterTitle.textContent = "Waiting for Presenter…";
      if (this.el.presenterBody) {
        this.el.presenterBody.innerHTML = `<p class="empty-hint">Present any OneNote, Word, or study guide from your vault so everyone in <strong>${this.escapeHtml(this.detail.room.name)}</strong> can follow along and save a copy.</p>`;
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
      this.el.chatMessages.scrollHeight - this.el.chatMessages.scrollTop - this.el.chatMessages.clientHeight < 80;

    this.el.chatMessages.innerHTML = "";
    msgs.forEach((msg) => {
      const div = document.createElement("div");
      div.className = "dc-msg-row";
      const noteCard = msg.sharedNoteTitle
        ? `
          <div class="sh-chat-note-card">
            <div class="sh-chat-note-meta">📄 Shared Note · ${this.escapeHtml(msg.sharedNoteTitle)}</div>
            <div class="sh-chat-note-actions">
              <button type="button" class="ghost-btn compact-btn sh-open-shared-stage">View on Stage</button>
              <button type="button" class="secondary-btn compact-btn sh-save-shared-vault">+ Save to My Vault</button>
            </div>
          </div>
        `
        : "";
      div.innerHTML = `
        <span class="sh-avatar dc-msg-avatar">${this.escapeHtml(this.initials(msg.authorName))}</span>
        <div class="dc-msg-content">
          <div class="dc-msg-head">
            <strong class="sh-chat-author">${this.escapeHtml(msg.authorName)}</strong>
            <span class="sh-chat-time">${this.escapeHtml(this.formatTime(msg.createdAt))}</span>
          </div>
          ${msg.body ? `<div class="sh-chat-body">${this.renderMessageBodyHtml(msg.body)}</div>` : ""}
          ${noteCard}
        </div>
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

  closeMobileDrawers() {
    if (!this.el.root) return;
    this.el.root.classList.remove("mobile-channels-open", "mobile-members-open");
    if (this.el.drawerBackdrop) this.el.drawerBackdrop.classList.add("hidden");
  }

  toggleMobileDrawer(which) {
    if (!this.el.root) return;
    const cls = which === "members" ? "mobile-members-open" : "mobile-channels-open";
    const other = which === "members" ? "mobile-channels-open" : "mobile-members-open";
    this.el.root.classList.remove(other);
    const isOpen = this.el.root.classList.toggle(cls);
    if (this.el.drawerBackdrop) this.el.drawerBackdrop.classList.toggle("hidden", !isOpen);
  }

  setStageMode(mode) {
    const valid = ["chat", "voice", "avtest", "whiteboard", "presenter"];
    this.stageMode = valid.includes(mode) ? mode : "chat";
    this.closeMobileDrawers();

    const titles = {
      chat: ["#", "general-chat"],
      voice: ["🔊", "Study Voice & Video"],
      avtest: ["🧪", "Mic & Video Test"],
      whiteboard: ["🎨", "whiteboard"],
      presenter: ["📄", "shared-notes"]
    };
    const [icon, title] = titles[this.stageMode];
    if (this.el.activeChIcon) this.el.activeChIcon.textContent = icon;
    if (this.el.activeChTitle) this.el.activeChTitle.textContent = title;

    this.el.channelBtns.forEach((btn) => btn.classList.toggle("active", btn.dataset.shStage === this.stageMode));
    if (this.el.stagePills) {
      this.el.stagePills.forEach((btn) => btn.classList.toggle("active", btn.dataset.shStage === this.stageMode));
    }

    const showVoicePane = this.stageMode === "voice" || this.stageMode === "avtest";
    if (this.el.chatPane) this.el.chatPane.classList.toggle("hidden", this.stageMode !== "chat");
    if (this.el.voicePane) this.el.voicePane.classList.toggle("hidden", !showVoicePane);
    if (this.el.whiteboardPane) this.el.whiteboardPane.classList.toggle("hidden", this.stageMode !== "whiteboard");
    if (this.el.presenterPane) this.el.presenterPane.classList.toggle("hidden", this.stageMode !== "presenter");
    if (this.el.avTester) this.el.avTester.classList.toggle("highlight", this.stageMode === "avtest");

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
    for (const sh of this.wbData.shapes) this.drawShapeOnCtx(ctx, sh);
    if (previewShape) this.drawShapeOnCtx(ctx, previewShape);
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
        const startX = e.clientX, startY = e.clientY, origX = st.x, origY = st.y;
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

  async uploadMediaToChat(fileList) {
    if (!this.activeRoomId) return;
    const files = Array.from(fileList || []);
    if (!files.length) return;
    for (const file of files) {
      try {
        const att = await this.api("/api/attachments", {
          method: "POST",
          headers: {
            "Content-Type": file.type || "application/octet-stream",
            "X-File-Name": encodeURIComponent(file.name)
          },
          body: file
        });
        if (this.onAttachmentUploaded) this.onAttachmentUploaded(att);
        await this.api(`/api/study/rooms/${this.activeRoomId}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: `![[studyfile:${att.id}|${att.originalName}|${att.category}]]`
          })
        });
      } catch (err) {
        this.showToast(`Share failed for ${file.name}: ${err.message}`);
      }
    }
    this.broadcastRoomUpdate(this.activeRoomId);
    await this.refreshActiveRoom(false);
    this.setStageMode("chat");
    this.showToast(`Shared ${files.length} file${files.length > 1 ? "s" : ""} in Study Hall`);
  }

  bindEvents() {
    const handleStageClick = (btn) => {
      const mode = btn.dataset.shStage;
      this.setStageMode(mode);
      if (mode === "voice" && !this.voiceConnected) {
        this.ensureLocalMedia({ wantAudio: true, wantVideo: true }).catch((e) => this.showToast(e.message));
      } else if (mode === "avtest") {
        this.runAvHardwareTest();
      }
    };
    this.el.channelBtns.forEach((btn) => btn.addEventListener("click", () => handleStageClick(btn)));
    if (this.el.stagePills) {
      this.el.stagePills.forEach((btn) => btn.addEventListener("click", () => handleStageClick(btn)));
    }
    this.el.mobileChannelsBtn?.addEventListener("click", () => this.toggleMobileDrawer("channels"));
    this.el.mobileMembersBtn?.addEventListener("click", () => this.toggleMobileDrawer("members"));
    this.el.drawerBackdrop?.addEventListener("click", () => this.closeMobileDrawers());

    if (this.el.quickAvBtn) {
      this.el.quickAvBtn.addEventListener("click", () => this.runAvHardwareTest());
    }
    if (this.el.headerTestBtn) {
      this.el.headerTestBtn.addEventListener("click", () => this.runAvHardwareTest());
    }
    if (this.el.headerCallBtn) {
      this.el.headerCallBtn.addEventListener("click", () => {
        this.setStageMode("voice");
        if (!this.voiceConnected) {
          this.ensureLocalMedia({ wantAudio: true, wantVideo: true }).catch((e) => this.showToast(e.message));
        }
      });
    }
    if (this.el.toggleJoinBtn && this.el.joinPopover) {
      this.el.toggleJoinBtn.addEventListener("click", () => {
        this.el.joinPopover.classList.toggle("hidden");
        if (!this.el.joinPopover.classList.contains("hidden")) this.el.joinCodeInput?.focus();
      });
    }

    if (this.el.createRoomBtn) {
      this.el.createRoomBtn.addEventListener("click", async () => {
        const name = prompt("Name your new Study Hall (e.g. AV Test Room, Algorithms, Biology):", "AV Test Study Hall");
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
          this.setStageMode("avtest");
          this.showToast(`Created Study Hall "${room.name}" (${room.code}) — test your video & audio or invite classmates!`);
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }

    // Voice/Video Hardware Controls
    [this.el.dockMic, this.el.callMicBtn].forEach((b) => b?.addEventListener("click", () => this.toggleMic()));
    [this.el.dockCam, this.el.callCamBtn].forEach((b) => b?.addEventListener("click", () => this.toggleCam()));
    [this.el.dockScreen, this.el.callScreenBtn].forEach((b) => b?.addEventListener("click", () => this.toggleScreenShare()));
    [this.el.dockHangup, this.el.callLeaveBtn].forEach((b) => {
      b?.addEventListener("click", () => {
        this.stopLocalMedia(true);
        this.setStageMode("chat");
        this.showToast("Disconnected from Voice & Video");
      });
    });

    this.el.startAvTestBtn?.addEventListener("click", () => this.runAvHardwareTest());
    this.el.recordMicTestBtn?.addEventListener("click", () => this.recordThreeSecondMicTest());
    this.el.speakerTestBtn?.addEventListener("click", () => this.playSpeakerTestChime());
    this.el.camSelect?.addEventListener("change", () => {
      if (this.voiceConnected) this.ensureLocalMedia({ wantAudio: true, wantVideo: true }).catch(() => {});
    });
    this.el.micSelect?.addEventListener("change", () => {
      if (this.voiceConnected) this.ensureLocalMedia({ wantAudio: true, wantVideo: this.camEnabled }).catch(() => {});
    });
    this.el.callWbBtn?.addEventListener("click", () => this.setStageMode("whiteboard"));
    this.el.callNotesBtn?.addEventListener("click", () => this.setStageMode("presenter"));

    // Join & Invite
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
          this.el.joinPopover?.classList.add("hidden");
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
        if (e.key === "Enter") { e.preventDefault(); doJoin(); }
      });
    }

    this.el.copyInviteBtn?.addEventListener("click", async () => {
      if (!this.detail) return;
      const url = `${window.location.origin}${window.location.pathname}?joinRoom=${encodeURIComponent(this.detail.room.code)}`;
      try {
        await navigator.clipboard.writeText(url);
        this.showToast(`Copied invite link (${this.detail.room.code})`);
      } catch {
        this.showToast(`Share invite code: ${this.detail.room.code}`);
      }
    });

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
        if (e.key === "Enter") { e.preventDefault(); doInvite(); }
      });
    }

    // Chat Media Upload & Message Sending
    this.el.attachMediaBtn?.addEventListener("click", () => {
      if (!this.el.mediaFileInput) return;
      this.el.mediaFileInput.value = "";
      this.el.mediaFileInput.click();
    });
    this.el.mediaFileInput?.addEventListener("change", (e) => {
      if (e.target.files?.length) this.uploadMediaToChat(e.target.files);
    });

    this.el.chatForm?.addEventListener("submit", async (e) => {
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

    this.el.chatShareNoteBtn?.addEventListener("click", async () => {
      if (!this.activeRoomId) return;
      const notes = this.getNotes() || [];
      const picked = notes.find((n) => n.id === (this.el.noteSelect?.value || this.getActiveNoteId())) || notes[0];
      if (!picked) {
        this.showToast("Create a note first to share it!");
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
        this.showToast(`Shared "${picked.title}" in #general-chat`);
      } catch (err) {
        this.showToast(err.message);
      }
    });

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
        this.wbSize = Number(btn.dataset.wbSize) || 4;
        this.el.wbSizeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    this.el.wbAddStickyBtn?.addEventListener("click", () => {
      const user = this.getUser();
      this.wbData.stickies.push({
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        x: 40 + (this.wbData.stickies.length % 5) * 32,
        y: 36 + (this.wbData.stickies.length % 4) * 28,
        color: "amber",
        author: user ? user.name : "Note",
        text: ""
      });
      this.renderStickies();
      this.scheduleWhiteboardSync();
    });
    this.el.wbUndoBtn?.addEventListener("click", () => {
      if (this.wbData.strokes.length) this.wbData.strokes.pop();
      else if (this.wbData.shapes.length) this.wbData.shapes.pop();
      this.redrawWhiteboard();
      this.scheduleWhiteboardSync();
    });
    this.el.wbClearBtn?.addEventListener("click", () => {
      this.wbData = { strokes: [], shapes: [], stickies: [] };
      this.renderStickies();
      this.redrawWhiteboard();
      this.syncWhiteboardNow();
      this.showToast("Whiteboard cleared");
    });
    this.el.wbExportBtn?.addEventListener("click", () => {
      if (!this.el.wbCanvas) return;
      const a = document.createElement("a");
      a.href = this.el.wbCanvas.toDataURL("image/png");
      a.download = "study-hall-whiteboard.png";
      a.click();
      this.showToast("Exported whiteboard PNG");
    });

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
            this.wbData.strokes = this.wbData.strokes.filter((s) => !s.points.some((pt) => Math.hypot(pt[0] - px, pt[1] - py) < 18));
            this.wbData.shapes = this.wbData.shapes.filter((sh) => Math.hypot((sh.x1 + sh.x2) / 2 - px, (sh.y1 + sh.y2) / 2 - py) > 28);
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
        if (this.currentStroke?.eraser) this.currentStroke.eraseAt(x, y);
        else if (this.currentStroke) { this.currentStroke.points.push([x, y]); this.redrawWhiteboard(); }
        else if (this.currentShape) { this.currentShape.x2 = x; this.currentShape.y2 = y; this.redrawWhiteboard(this.currentShape); }
      });
      const finishDraw = () => {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        if (this.currentShape) { this.wbData.shapes.push(this.currentShape); this.currentShape = null; this.redrawWhiteboard(); }
        this.currentStroke = null;
        this.scheduleWhiteboardSync();
      };
      this.el.wbCanvas.addEventListener("pointerup", finishDraw);
      this.el.wbCanvas.addEventListener("pointercancel", finishDraw);
      window.addEventListener("resize", () => {
        if (this.isOpen && this.stageMode === "whiteboard") this.resizeWhiteboard();
      });
    }

    // Presenter Controls
    this.el.presentNoteBtn?.addEventListener("click", async () => {
      const notes = this.getNotes() || [];
      const picked = notes.find((n) => n.id === this.el.noteSelect?.value) || notes[0];
      if (!picked) { this.showToast("Create a note first to present it!"); return; }
      await this.presentNotePayload(picked.title, picked.content || "");
      this.setStageMode("presenter");
      this.showToast(`Presenting "${picked.title}"`);
    });
    this.el.stopPresentBtn?.addEventListener("click", async () => {
      await this.presentNotePayload("", "");
      this.showToast("Stopped presenting");
    });
    this.el.cloneNoteBtn?.addEventListener("click", () => {
      if (!this.detail?.room?.presentedNoteTitle) return;
      this.onImportNote(this.detail.room.presentedNoteTitle, this.detail.room.presentedNoteContent || "");
    });
  }
}

window.StudyHallController = StudyHallController;
