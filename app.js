(() => {
  const state = {
    user: null,
    existingProfiles: [],
    activeTab: "home",
    settingsSplitPreview: true,
    splitCloseTimer: null,
    asciiCategory: "all",
    asciiSearch: "",
    asciiBloom: Number(localStorage.getItem("av_ascii_bloom") ?? "0.78"),
    folders: [],
    notes: [],
    attachments: [],
    expandedFolders: new Set(),
    vaultCloseTimer: null,
    activeFolderFilter: null,
    activeFileFilter: "all",
    activeNoteId: null,
    previousNoteId: null,
    editorMode: "edit",
    noteStyle: "onenote",
    wordPaperLight: false,
    canvasScale: 1.0,
    saveTimer: null,
    engine: null,
    fuiEngine: null,
    graph: null,
    quickStickies: null,
    studyHall: null,
    graphOpen: false,
    tutorialStep: 0,
    tutorialActive: false,
    activeTool: "type",
    activeColor: "#9b87f5",
    activeColorTag: "violet",
    activeStrokeSize: 4,
    lastContextCanvasPos: { x: 140, y: 120 },
    canvasData: { strokes: [], shapes: [], stickies: [], images: [], noteStyle: "onenote", richHtml: "", colorTag: "" },
    draftAppearance: {
      asciiTemplate: "butterfly",
      asciiTheme: "realistic",
      asciiSpeed: 1.0,
      asciiScale: 1.0
    }
  };

  // DOM References
  const el = {
    mainWorkspace: document.getElementById("main-workspace"),
    asciiStage: document.getElementById("ascii-stage"),
    livePreviewPill: document.getElementById("live-preview-pill"),
    toggleLivePreviewBtn: document.getElementById("toggle-live-preview-btn"),
    tabBtns: document.querySelectorAll(".tab-btn"),
    tabPanels: document.querySelectorAll(".tab-panel"),
    userPillBtn: document.getElementById("user-pill-btn"),
    userPillName: document.getElementById("user-pill-name"),
    asciiCanvas: document.getElementById("ascii-canvas"),
    hudTemplateLabel: document.getElementById("hud-template-label"),
    hudOpenSettings: document.getElementById("hud-open-settings"),
    welcomeRollBtn: document.getElementById("welcome-roll-btn"),
    welcomePulseText: document.getElementById("welcome-pulse-text"),
    homeSigninCta: document.getElementById("home-signin-cta"),

    // Notes & Open OneNote-style Canvas
    obsidianDropzone: document.getElementById("obsidian-dropzone"),
    vaultHoverEdge: document.getElementById("vault-hover-edge"),
    vaultDrawer: document.getElementById("vault-drawer"),
    inspectorDrawer: document.getElementById("inspector-drawer"),
    toggleVaultDrawer: document.getElementById("toggle-vault-drawer"),
    closeVaultDrawer: document.getElementById("close-vault-drawer"),
    toggleInspectorDrawer: document.getElementById("toggle-inspector-drawer"),
    closeInspectorDrawer: document.getElementById("close-inspector-drawer"),
    canvasViewport: document.getElementById("onenote-canvas-viewport"),
    canvasZoomOut: document.getElementById("canvas-zoom-out"),
    canvasZoomSlider: document.getElementById("canvas-zoom-slider"),
    canvasZoomIn: document.getElementById("canvas-zoom-in"),
    canvasZoomLabel: document.getElementById("canvas-zoom-label"),
    mobileToolsBtn: document.getElementById("mobile-tools-btn"),
    toggleGraphBtn: document.getElementById("toggle-graph-btn"),
    constellationView: document.getElementById("constellation-view"),
    constellationCanvas: document.getElementById("constellation-canvas"),
    constellationStats: document.getElementById("constellation-stats"),
    constellationAddStar: document.getElementById("constellation-add-star"),
    closeConstellationBtn: document.getElementById("close-constellation-btn"),

    sidebarNewNote: document.getElementById("sidebar-new-note"),
    sidebarNewFolder: document.getElementById("sidebar-new-folder"),
    sidebarUploadBtn: document.getElementById("sidebar-upload-btn"),
    noteSearchInput: document.getElementById("note-search-input"),
    ghRepoTree: document.getElementById("gh-repo-tree"),
    noteCountBadge: document.getElementById("note-count-badge"),
    fileCountBadge: document.getElementById("file-count-badge"),
    vaultFileList: document.getElementById("vault-file-list"),
    filterChips: document.querySelectorAll(".filter-chip"),

    centeredAddNoteBtn: document.getElementById("centered-add-note-btn"),
    noteEditorView: document.getElementById("note-editor-view"),
    noteColorBadge: document.getElementById("note-color-badge"),
    noteTitleInput: document.getElementById("note-title-input"),
    noteFolderSelect: document.getElementById("note-folder-select"),
    noteStyleBtns: document.querySelectorAll(".style-btn[data-note-style]"),
    wordRibbon: document.getElementById("word-ribbon"),
    wordFontFamily: document.getElementById("word-font-family"),
    wordFontSize: document.getElementById("word-font-size"),
    wordTextColor: document.getElementById("word-text-color"),
    wordInsertPhoto: document.getElementById("word-insert-photo"),
    wordPaperToggle: document.getElementById("word-paper-toggle"),
    modeBtns: document.querySelectorAll(".mode-btn"),
    editorAttachBtn: document.getElementById("editor-attach-btn"),
    exportNoteBtn: document.getElementById("export-note-btn"),
    deleteNoteBtn: document.getElementById("delete-note-btn"),
    saveStatusText: document.getElementById("save-status-text"),
    noteWordStats: document.getElementById("note-word-stats"),
    editorPanes: document.getElementById("editor-panes"),
    noteContentInput: document.getElementById("note-content-input"),
    notePreviewPane: document.getElementById("note-preview-pane"),
    inkCanvas: document.getElementById("notepad-ink-canvas"),
    stickyNotesLayer: document.getElementById("sticky-notes-layer"),
    contextMenu: document.getElementById("notepad-context-menu"),
    activeToolPill: document.getElementById("active-tool-pill"),
    accToolBtns: document.querySelectorAll(".acc-btn[data-tool]"),
    colorDots: document.querySelectorAll(".color-dot"),
    sizeDots: document.querySelectorAll(".size-dot"),
    applyNoteColorBtn: document.getElementById("apply-note-color-btn"),
    addStickyBtn: document.getElementById("add-sticky-btn"),
    inkUndoBtn: document.getElementById("ink-undo-btn"),
    inkClearBtn: document.getElementById("ink-clear-btn"),

    backlinksList: document.getElementById("backlinks-list"),
    outlineList: document.getElementById("outline-list"),
    noteAttachmentsList: document.getElementById("note-attachments-list"),

    // Settings
    fuiTemplateGrid: document.getElementById("fui-template-grid"),
    templateGrid: document.getElementById("template-grid"),
    asciiSearchInput: document.getElementById("ascii-search-input"),
    asciiCatPills: document.querySelectorAll(".ascii-cat-pill"),
    themeSwatches: document.querySelectorAll(".theme-swatch"),
    speedSlider: document.getElementById("speed-slider"),
    speedValue: document.getElementById("speed-value"),
    sizeSlider: document.getElementById("size-slider"),
    sizeValue: document.getElementById("size-value"),
    bloomSlider: document.getElementById("bloom-slider"),
    bloomValue: document.getElementById("bloom-value"),
    saveAppearanceBtn: document.getElementById("save-appearance-btn"),
    floatingSaveLabel: document.getElementById("floating-save-label"),
    profileSettingsForm: document.getElementById("profile-settings-form"),
    settingsNameInput: document.getElementById("settings-name-input"),
    settingsEmailInput: document.getElementById("settings-email-input"),
    settingsPinInput: document.getElementById("settings-pin-input"),
    enableFaceIdBtn: document.getElementById("enable-faceid-btn"),
    faceIdStatusBadge: document.getElementById("faceid-status-badge"),
    logoutBtn: document.getElementById("logout-btn"),

    // Modals & Upload
    universalFileInput: document.getElementById("universal-file-input"),
    authModal: document.getElementById("auth-modal"),
    authForm: document.getElementById("auth-form"),
    authTabSignin: document.getElementById("auth-tab-signin"),
    authTabRegister: document.getElementById("auth-tab-register"),
    authNameLabel: document.getElementById("auth-name-label"),
    authNameInput: document.getElementById("auth-name-input"),
    authEmailGroup: document.getElementById("auth-email-group"),
    authEmailInput: document.getElementById("auth-email-input"),
    authPinInput: document.getElementById("auth-pin-input"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    authFaceIdBtn: document.getElementById("auth-faceid-btn"),
    authError: document.getElementById("auth-error"),

    mediaModal: document.getElementById("media-modal"),
    mediaModalTitle: document.getElementById("media-modal-title"),
    mediaDownloadLink: document.getElementById("media-download-link"),
    mediaInsertBtn: document.getElementById("media-insert-btn"),
    mediaCloseBtn: document.getElementById("media-close-btn"),
    mediaModalBody: document.getElementById("media-modal-body"),

    resumeNotePrompt: document.getElementById("resume-note-prompt"),
    resumePromptMsg: document.getElementById("resume-prompt-msg"),
    resumeContinueBtn: document.getElementById("resume-continue-btn"),
    resumeDismissBtn: document.getElementById("resume-dismiss-btn"),

    tutorialOfferBar: document.getElementById("tutorial-offer-bar"),
    startTutorialBtn: document.getElementById("start-tutorial-btn"),
    skipTutorialOfferBtn: document.getElementById("skip-tutorial-offer-btn"),
    tutorialGuideCard: document.getElementById("tutorial-guide-card"),
    tutorialStepBadge: document.getElementById("tutorial-step-badge"),
    tutorialStepTitle: document.getElementById("tutorial-step-title"),
    tutorialStepBody: document.getElementById("tutorial-step-body"),
    tutorialStepDots: document.getElementById("tutorial-step-dots"),
    tutorialPrevBtn: document.getElementById("tutorial-prev-btn"),
    tutorialNextBtn: document.getElementById("tutorial-next-btn"),
    tutorialCloseBtn: document.getElementById("tutorial-close-btn"),
    replayTutorialBtn: document.getElementById("replay-tutorial-btn"),

    deleteNoteModal: document.getElementById("delete-note-modal"),
    deleteNoteSubtitle: document.getElementById("delete-note-subtitle"),
    deleteDontAskCheckbox: document.getElementById("delete-dont-ask-checkbox"),
    cancelDeleteNoteBtn: document.getElementById("cancel-delete-note-btn"),
    confirmDeleteNoteBtn: document.getElementById("confirm-delete-note-btn"),

    toast: document.getElementById("toast")
  };

  // Helpers
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.toast.classList.add("hidden"), 2800);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function categoryIcon(cat) {
    switch (cat) {
      case "photo": return "🖼";
      case "video": return "🎬";
      case "document": return "📄";
      default: return "📦";
    }
  }

  async function api(path, options = {}) {
    if (window.MobileVaultDB) {
      return window.MobileVaultDB.api(path, options);
    }
    const res = await fetch(path, {
      credentials: "same-origin",
      ...options
    });
    const contentType = res.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await res.json() : null;
    if (!res.ok) {
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  function attachmentFileUrl(attId, download = false) {
    const att = state.attachments.find((a) => a.id === attId);
    if (att && att.blobUrl) return att.blobUrl;
    return `/api/attachments/${attId}/file${download ? "?download=1" : ""}`;
  }

  // Interactive Tab-by-Tab Tutorial Guide
  const TUTORIAL_STEPS = [
    {
      tabLabel: "Home",
      title: "1. Home — 3D ASCII Stage & Bottom Dock",
      body: "Your Home tab showcases a live 60fps multi-color 3D ASCII animation with your static welcome greeting at the bottom that rolls into 'start taking notes now'. Hover over any symbol in the bottom bar (✦ Home, ❖ Notes, ⚙ Settings) to reveal its tab name.",
      enter: () => {
        closeVaultDrawerNow();
        closeContextMenu();
        switchTab("home");
      }
    },
    {
      tabLabel: "Constellation Graph",
      title: "2. Star Constellation Note Graph",
      body: "Every note you create becomes a glowing star in your constellation. Solid lines connect [[Wiki Links]], while dashed lines connect notes sharing #tags or folders. Drag stars to arrange them, scroll to zoom, click '＋ New Star' to spawn a note, or click any star to open it.",
      enter: () => {
        closeVaultDrawerNow();
        closeContextMenu();
        switchTab("notes");
        setGraphOpen(true);
      }
    },
    {
      tabLabel: "Vault Explorer",
      title: "3. Attached Left Vault Explorer",
      body: "Hover over '☰ Vault' or the left-edge pull handle to slide out your GitHub-style folder tree. Expand folders, create nested subfolders, drag-and-drop notes between folders, search instantly with Cmd/Ctrl+K, or browse your Transferred Files (photos, videos, PDFs, and docs).",
      enter: () => {
        closeContextMenu();
        switchTab("notes");
        setGraphOpen(false);
        openVaultDrawer();
      }
    },
    {
      tabLabel: "Open Notepad",
      title: "4. Borderless OneNote-Style Notepad & Transfer",
      body: "Write freely on an open borderless notepad that auto-saves every keystroke to SQLite. Use the zoom slider (or Cmd/Ctrl + scroll) to scale between an expansive canvas (55%) and a closer view (175%). Click '📎 Transfer' or drag any photo, video, PDF, or document straight onto the page, and export anytime with '↓ .md'.",
      enter: () => {
        closeVaultDrawerNow();
        closeContextMenu();
        switchTab("notes");
        setGraphOpen(false);
      }
    },
    {
      tabLabel: "Right-Click Accessories",
      title: "5. Right-Click Accessories & Sticky Notes",
      body: "Right-click anywhere on the open notepad to pull up your Accessories menu: freehand Pen, translucent Highlighter, Shape Creators (Rect, Circle, Arrow, Line), Eraser, 6 Color-Coding swatches, Tip sizes, and draggable Sticky Notes—all saved per note in SQLite.",
      enter: () => {
        closeVaultDrawerNow();
        switchTab("notes");
        setGraphOpen(false);
        setTimeout(() => {
          openContextMenu(Math.min(window.innerWidth * 0.36, 360), Math.min(window.innerHeight * 0.34, 240));
        }, 120);
      }
    },
    {
      tabLabel: "Settings",
      title: "6. Settings — Volumetric FUI & 3D ASCII Themes",
      body: "Switch between the non-ASCII Volumetric LiDAR FUI Telemetry suite (Memory Core, Abyssal Wave, Leviathan Whale, Citadel Tower, Neural Spire, Survey Terrain) and 13 3D ASCII themes, customize colors, tune Speed & Size, and click the floating 'Save Changes' button to save.",
      enter: () => {
        closeVaultDrawerNow();
        closeContextMenu();
        switchTab("settings");
      }
    }
  ];

  function tutorialSeenKey() {
    return state.user ? `av_tutorial_seen:${state.user.id}` : "av_tutorial_seen:guest";
  }

  function markTutorialSeen() {
    try {
      localStorage.setItem(tutorialSeenKey(), "1");
    } catch {
      // ignore
    }
  }

  function hasSeenTutorial() {
    try {
      return localStorage.getItem(tutorialSeenKey()) === "1";
    } catch {
      return false;
    }
  }

  function showTutorialOfferIfFirstTime() {
    if (!el.tutorialOfferBar || hasSeenTutorial() || state.tutorialActive) return;
    el.tutorialOfferBar.classList.remove("hidden");
  }

  function hideTutorialOffer() {
    if (el.tutorialOfferBar) el.tutorialOfferBar.classList.add("hidden");
  }

  function renderTutorialStep(index) {
    const clamped = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, index));
    state.tutorialStep = clamped;
    const step = TUTORIAL_STEPS[clamped];

    if (step.enter) step.enter();
    el.tutorialStepBadge.textContent = `Step ${clamped + 1} of ${TUTORIAL_STEPS.length} · ${step.tabLabel}`;
    el.tutorialStepTitle.textContent = step.title;
    el.tutorialStepBody.textContent = step.body;

    el.tutorialStepDots.innerHTML = "";
    TUTORIAL_STEPS.forEach((_, idx) => {
      const dot = document.createElement("span");
      dot.className = `tutorial-dot ${idx === clamped ? "active" : ""}`;
      el.tutorialStepDots.appendChild(dot);
    });

    el.tutorialPrevBtn.disabled = clamped === 0;
    el.tutorialNextBtn.textContent = clamped === TUTORIAL_STEPS.length - 1 ? "Finish Tour ✓" : "Next →";
  }

  function startFullTutorial() {
    hideTutorialOffer();
    hideResumePrompt();
    markTutorialSeen();
    state.tutorialActive = true;
    el.tutorialGuideCard.classList.remove("hidden");
    renderTutorialStep(0);
  }

  function endFullTutorial() {
    state.tutorialActive = false;
    closeContextMenu();
    closeVaultDrawerNow();
    if (el.tutorialGuideCard) el.tutorialGuideCard.classList.add("hidden");
    showToast("Tutorial complete — enjoy ASCII Vault!");
  }

  function lastNoteStorageKey() {
    return state.user ? `av_last_note_id:${state.user.id}` : null;
  }

  function getSavedPreviousNoteId() {
    const key = lastNoteStorageKey();
    if (!key) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function saveLastNoteId(noteId) {
    const key = lastNoteStorageKey();
    if (!key) return;
    try {
      if (noteId) localStorage.setItem(key, noteId);
      else localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }

  function hideResumePrompt() {
    if (el.resumeNotePrompt) el.resumeNotePrompt.classList.add("hidden");
  }

  function maybeShowResumePrompt() {
    const prevId = state.previousNoteId || getSavedPreviousNoteId();
    if (!prevId || !el.resumeNotePrompt) return;
    const prevNote = state.notes.find((n) => n.id === prevId);
    if (!prevNote) return;
    state.previousNoteId = prevNote.id;
    if (el.resumePromptMsg) {
      el.resumePromptMsg.textContent = `You have a previous tab open ("${prevNote.title}"). Would you like to continue notes from there?`;
    }
    el.resumeNotePrompt.classList.remove("hidden");
  }

  function resizeActiveHomeEngine() {
    if (isFuiTemplate(state.draftAppearance.asciiTemplate)) {
      if (state.fuiEngine) state.fuiEngine.resize();
    } else if (state.engine) {
      state.engine.resize();
    }
  }

  function syncSettingsSplitPreview() {
    if (!el.mainWorkspace) return;
    const isSplit = state.activeTab === "settings" && state.settingsSplitPreview;
    el.mainWorkspace.classList.toggle("split-home-settings", isSplit);
    if (el.livePreviewPill) {
      el.livePreviewPill.classList.toggle("hidden", !isSplit);
    }
    if (el.toggleLivePreviewBtn) {
      el.toggleLivePreviewBtn.classList.toggle("active", state.settingsSplitPreview);
      el.toggleLivePreviewBtn.textContent = state.settingsSplitPreview
        ? "◧ Hide Preview"
        : "◧ Side-by-Side Preview";
    }
    requestAnimationFrame(() => resizeActiveHomeEngine());
    setTimeout(() => resizeActiveHomeEngine(), 220);
    setTimeout(() => resizeActiveHomeEngine(), 460);
  }

  // Tab Switching (Discord App-Wide Nav + Smooth Side-by-Side Sequence for Home ↔ Settings)
  function switchTab(tabName) {
    const isDirectStudyHall = tabName === "studyhall";
    const resolvedPanelTab = isDirectStudyHall ? "notes" : tabName;
    const prevTab = state.activeTab;
    clearTimeout(state.splitCloseTimer);
    if (el.mainWorkspace) el.mainWorkspace.classList.remove("split-closing");

    state.activeTab = tabName;
    el.tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    if (resolvedPanelTab === "settings") {
      el.tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === "tab-settings");
      });
      syncSettingsSplitPreview();
    } else if (resolvedPanelTab === "home" && prevTab === "settings" && state.settingsSplitPreview && el.mainWorkspace) {
      el.mainWorkspace.classList.remove("split-home-settings");
      el.mainWorkspace.classList.add("split-closing");
      if (el.livePreviewPill) el.livePreviewPill.classList.add("hidden");
      el.tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === "tab-home" || panel.id === "tab-settings");
      });
      requestAnimationFrame(() => resizeActiveHomeEngine());
      state.splitCloseTimer = setTimeout(() => {
        if (state.activeTab !== "home") return;
        el.mainWorkspace.classList.remove("split-closing");
        el.tabPanels.forEach((panel) => {
          panel.classList.toggle("active", panel.id === "tab-home");
        });
        resizeActiveHomeEngine();
      }, 370);
    } else {
      if (el.mainWorkspace) el.mainWorkspace.classList.remove("split-home-settings");
      if (el.livePreviewPill) el.livePreviewPill.classList.add("hidden");
      el.tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${resolvedPanelTab}`);
      });
      if (resolvedPanelTab === "home") {
        requestAnimationFrame(() => resizeActiveHomeEngine());
      } else if (isDirectStudyHall) {
        setNoteStyle("studyhall", false);
      } else if (resolvedPanelTab === "notes" && state.noteStyle === "studyhall") {
        setNoteStyle("onenote", false);
      }
    }

    if (resolvedPanelTab !== "notes") {
      hideResumePrompt();
    }
    syncFloatingSaveVisibility();
  }

  function syncFloatingSaveVisibility() {
    if (!el.saveAppearanceBtn) return;
    const shouldShow = state.activeTab === "settings" && state.appearanceDirty;
    el.saveAppearanceBtn.classList.toggle("hidden", !shouldShow);
  }

  // Apply User Profile & Visual Settings (Open Access — No Login Required)
  function applyUser(user) {
    state.user = user;
    if (user) {
      if (el.userPillName) el.userPillName.textContent = user.name;
      el.welcomePulseText.textContent = `welcome ${user.name}`;
      if (el.homeSigninCta) el.homeSigninCta.classList.add("hidden");
      if (el.settingsNameInput) el.settingsNameInput.value = user.name;
      if (el.settingsEmailInput) el.settingsEmailInput.value = user.email || "";
      if (el.settingsPinInput) el.settingsPinInput.value = "";
      if (el.faceIdStatusBadge) {
        el.faceIdStatusBadge.classList.toggle("saved", Boolean(user.hasFaceId));
        el.faceIdStatusBadge.textContent = user.hasFaceId ? "✓ Face ID Active" : "Not set up";
      }

      state.draftAppearance = {
        asciiTemplate: user.asciiTemplate || "butterfly",
        asciiTheme: user.asciiTheme || "realistic",
        asciiSpeed: user.asciiSpeed || 1.0,
        asciiScale: user.asciiScale || 1.0
      };
      applyDraftAppearanceToUI(false);
    } else {
      if (el.userPillName) el.userPillName.textContent = "Guest";
      el.welcomePulseText.textContent = "welcome guest";
    }
  }

  function isFuiTemplate(tpl) {
    return typeof tpl === "string" && tpl.startsWith("fui_");
  }

  function applyDraftAppearanceToUI(isDirty) {
    const { asciiTemplate, asciiTheme, asciiSpeed, asciiScale } = state.draftAppearance;
    document.body.setAttribute("data-theme", asciiTheme);
    document.body.setAttribute("data-engine", isFuiTemplate(asciiTemplate) ? "fui" : "ascii");

    if (isFuiTemplate(asciiTemplate) && state.fuiEngine) {
      if (state.engine) state.engine.stop();
      state.fuiEngine.setTemplate(asciiTemplate);
      state.fuiEngine.setTheme(asciiTheme);
      state.fuiEngine.setSpeed(asciiSpeed);
      state.fuiEngine.setScale(asciiScale);
      state.fuiEngine.resize();
      state.fuiEngine.start();
    } else if (state.engine) {
      if (state.fuiEngine) state.fuiEngine.stop();
      state.engine.setTemplate(asciiTemplate);
      state.engine.setTheme(asciiTheme);
      state.engine.setSpeed(asciiSpeed);
      state.engine.setScale(asciiScale);
      if (state.engine.setBloom) state.engine.setBloom(state.asciiBloom);
      state.engine.resize();
      state.engine.start();
    }

    const tplMeta =
      (window.FUI_TEMPLATES || []).find((t) => t.id === asciiTemplate) ||
      window.ASCII_TEMPLATES.find((t) => t.id === asciiTemplate) ||
      window.ASCII_TEMPLATES[0];
    if (el.hudTemplateLabel) el.hudTemplateLabel.textContent = `Template: ${tplMeta.name}`;
    el.speedSlider.value = String(asciiSpeed);
    el.speedValue.textContent = `${Number(asciiSpeed).toFixed(1)}x`;
    el.sizeSlider.value = String(asciiScale);
    el.sizeValue.textContent = `${Number(asciiScale).toFixed(2)}x`;

    renderFuiTemplateGrid();
    renderTemplateGrid();
    el.themeSwatches.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeChoice === asciiTheme);
    });

    if (el.saveAppearanceBtn) {
      state.appearanceDirty = isDirty;
      el.saveAppearanceBtn.classList.remove("is-saved");
      if (el.floatingSaveLabel) el.floatingSaveLabel.textContent = "Save Changes";
      syncFloatingSaveVisibility();
    }
  }

  let authMode = "signin";

  function setAuthMode(mode) {
    authMode = mode;
    if (el.authTabSignin) el.authTabSignin.classList.toggle("active", mode === "signin");
    if (el.authTabRegister) el.authTabRegister.classList.toggle("active", mode === "register");
    if (el.authEmailGroup) el.authEmailGroup.classList.toggle("hidden", mode !== "register");
    if (el.authNameLabel) el.authNameLabel.textContent = mode === "register" ? "Your Name" : "Name or Email";
    if (el.authNameInput) el.authNameInput.placeholder = mode === "register" ? "e.g. Bob, Ayla, Saul, or Addie" : "Enter your name or email";
    if (el.authSubmitBtn) el.authSubmitBtn.textContent = mode === "register" ? "Create Private Account" : "Sign In to Vault";
    if (el.authError) el.authError.classList.add("hidden");
  }

  function bufferToBase64Url(buf) {
    const bytes = new Uint8Array(buf);
    let str = "";
    for (const b of bytes) str += String.fromCharCode(b);
    return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function base64UrlToBuffer(str) {
    const pad = "=".repeat((4 - (str.length % 4)) % 4);
    const b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }

  async function enrollFaceId() {
    if (!state.user) return;
    if (!window.PublicKeyCredential || !navigator.credentials) {
      showToast("Face ID / Touch ID requires HTTPS or localhost with WebAuthn support.");
      return;
    }
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userIdBytes = new TextEncoder().encode(state.user.id);
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "ASCII Vault", id: window.location.hostname || "localhost" },
          user: {
            id: userIdBytes,
            name: state.user.email || state.user.name,
            displayName: state.user.name
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 },
            { type: "public-key", alg: -257 }
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required"
          },
          timeout: 60000
        }
      });
      if (!cred) throw new Error("Biometric enrollment cancelled.");
      const credId = bufferToBase64Url(cred.rawId);
      const updated = await api("/api/auth/faceid/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credentialId: credId })
      });
      try {
        localStorage.setItem("av_faceid_cred_id", credId);
      } catch {
        // ignore
      }
      applyUser(updated);
      showToast("Face ID / Touch ID enabled for your account!");
    } catch (err) {
      showToast(err.message || "Could not enable Face ID / Touch ID on this device.");
    }
  }

  async function loginWithFaceId() {
    el.authError.classList.add("hidden");
    if (!window.PublicKeyCredential || !navigator.credentials) {
      el.authError.textContent = "Face ID / Touch ID is not available in this browser.";
      el.authError.classList.remove("hidden");
      return;
    }
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const savedCredId = localStorage.getItem("av_faceid_cred_id");
      const publicKey = {
        challenge,
        rpId: window.location.hostname || "localhost",
        userVerification: "required",
        timeout: 60000
      };
      if (savedCredId) {
        publicKey.allowCredentials = [{ type: "public-key", id: base64UrlToBuffer(savedCredId) }];
      }
      const assertion = await navigator.credentials.get({ publicKey });
      if (!assertion) throw new Error("Face ID authentication cancelled.");
      const credId = bufferToBase64Url(assertion.rawId);
      const res = await api("/api/auth/faceid/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credentialId: credId })
      });
      applyUser(res.user);
      closeAuthModal();
      await loadVaultData();
      showToast(`Signed in with Face ID — welcome, ${res.user.name}!`);
    } catch (err) {
      el.authError.textContent = err.message || "Face ID sign-in failed. Enable Face ID in Settings first.";
      el.authError.classList.remove("hidden");
    }
  }

  function openAuthModal() {
    // Login process removed — open access for all users
  }

  function closeAuthModal() {
    if (el.authModal) el.authModal.classList.add("hidden");
  }

  // Vault Data Loading
  async function loadVaultData() {
    if (!state.user) return;
    const [folders, notes, attachments] = await Promise.all([
      api("/api/folders"),
      api(`/api/notes${el.noteSearchInput.value ? `?q=${encodeURIComponent(el.noteSearchInput.value)}` : ""}`),
      api("/api/attachments")
    ]);
    state.folders = folders;
    state.notes = notes;
    state.attachments = attachments;
    renderFolders();
    renderNotesList();
    renderVaultFiles();
    renderFolderSelect();
    refreshConstellation();
    if (state.activeNoteId) {
      const stillExists = state.notes.find((n) => n.id === state.activeNoteId);
      if (stillExists) {
        renderInspector(stillExists);
      } else {
        clearOpenCanvas();
      }
    } else {
      const savedPrev = getSavedPreviousNoteId();
      if (savedPrev && state.notes.some((n) => n.id === savedPrev)) {
        state.previousNoteId = savedPrev;
      }
    }
  }

  function openVaultDrawer() {
    clearTimeout(state.vaultCloseTimer);
    if (el.vaultDrawer) el.vaultDrawer.classList.add("open");
  }

  function scheduleCloseVaultDrawer() {
    clearTimeout(state.vaultCloseTimer);
    state.vaultCloseTimer = setTimeout(() => {
      if (el.vaultDrawer) el.vaultDrawer.classList.remove("open");
    }, 240);
  }

  function closeVaultDrawerNow() {
    clearTimeout(state.vaultCloseTimer);
    if (el.vaultDrawer) el.vaultDrawer.classList.remove("open");
  }

  async function createFolderIn(parentId = null) {
    if (!state.user) return openAuthModal();
    const label = parentId ? "New subfolder name:" : "New folder name:";
    const name = prompt(label);
    if (!name || !name.trim()) return;
    const created = await api("/api/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), parentId })
    });
    if (parentId) state.expandedFolders.add(parentId);
    state.expandedFolders.add(created.id);
    await loadVaultData();
    showToast(`Folder "${created.name}" created`);
  }

  async function moveNoteToFolder(noteId, targetFolderId) {
    const note = state.notes.find((n) => n.id === noteId);
    if (!note) return;
    const updated = await api(`/api/notes/${noteId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: note.title,
        content: note.content,
        canvasJson: note.canvasJson,
        folderId: targetFolderId || null,
        clearFolder: !targetFolderId
      })
    });
    const idx = state.notes.findIndex((n) => n.id === noteId);
    if (idx >= 0) state.notes[idx] = updated;
    if (targetFolderId) state.expandedFolders.add(targetFolderId);
    if (state.activeNoteId === noteId) {
      el.noteFolderSelect.value = targetFolderId || "";
    }
    renderNotesList();
    showToast(targetFolderId ? "Moved note into folder" : "Moved note to root");
  }

  function renderFolders() {
    renderNotesList();
  }

  function renderFolderSelect() {
    const currentVal = el.noteFolderSelect.value;
    el.noteFolderSelect.innerHTML = `<option value="">Root (No Folder)</option>`;
    const buildPath = (folder) => {
      const parts = [folder.name];
      let cur = folder;
      let guard = 0;
      while (cur.parentId && guard < 10) {
        const parent = state.folders.find((f) => f.id === cur.parentId);
        if (!parent) break;
        parts.unshift(parent.name);
        cur = parent;
        guard++;
      }
      return parts.join(" / ");
    };
    state.folders.forEach((f) => {
      const opt = document.createElement("option");
      opt.value = f.id;
      opt.textContent = buildPath(f);
      el.noteFolderSelect.appendChild(opt);
    });
    const activeNote = state.notes.find((n) => n.id === state.activeNoteId);
    el.noteFolderSelect.value = activeNote ? (activeNote.folderId || "") : currentVal;
  }

  let pendingDeleteNoteId = null;

  function skipDeleteConfirmKey() {
    return state.user ? `av_skip_delete_confirm:${state.user.id}` : "av_skip_delete_confirm:guest";
  }

  function shouldSkipDeleteConfirm() {
    try {
      return localStorage.getItem(skipDeleteConfirmKey()) === "1";
    } catch {
      return false;
    }
  }

  function promptDeleteNote(noteId) {
    const note = state.notes.find((n) => n.id === noteId);
    if (!note) return;
    if (shouldSkipDeleteConfirm() || !el.deleteNoteModal) {
      executeDeleteNote(note.id);
      return;
    }
    pendingDeleteNoteId = note.id;
    if (el.deleteDontAskCheckbox) el.deleteDontAskCheckbox.checked = false;
    if (el.deleteNoteSubtitle) {
      el.deleteNoteSubtitle.textContent = `"${note.title}" will be permanently removed from your SQLite vault.`;
    }
    el.deleteNoteModal.classList.remove("hidden");
  }

  function closeDeleteNotePrompt() {
    pendingDeleteNoteId = null;
    if (el.deleteNoteModal) el.deleteNoteModal.classList.add("hidden");
  }

  async function executeDeleteNote(noteId) {
    if (!noteId) return;
    await api(`/api/notes/${noteId}`, { method: "DELETE" });
    if (state.activeNoteId === noteId) {
      clearOpenCanvas();
    }
    if (state.previousNoteId === noteId) {
      state.previousNoteId = null;
      saveLastNoteId(null);
      hideResumePrompt();
    }
    await loadVaultData();
    showToast("Note deleted");
  }

  function renderNotesList() {
    if (!el.ghRepoTree) return;
    el.noteCountBadge.textContent = String(state.notes.length);
    el.ghRepoTree.innerHTML = "";

    const renderNoteRow = (note) => {
      const row = document.createElement("div");
      row.className = `gh-row ${state.activeNoteId === note.id ? "active" : ""}`;
      row.setAttribute("role", "treeitem");
      row.draggable = true;
      const tagColor = getNoteColorHex(note);
      const dot = tagColor ? `<span class="note-color-dot" style="background:${tagColor}"></span>` : "";
      row.innerHTML = `
        <span class="gh-chevron"></span>
        <span class="gh-icon">📄</span>
        <span class="gh-name">${dot}${escapeHtml(note.title)}</span>
        <button type="button" class="gh-note-del" title="Delete ${escapeHtml(note.title)}" aria-label="Delete ${escapeHtml(note.title)}">✕</button>
      `;
      row.addEventListener("click", (e) => {
        if (e.target.closest(".gh-note-del")) {
          e.stopPropagation();
          promptDeleteNote(note.id);
          return;
        }
        openNote(note.id);
      });
      row.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/av-note-id", note.id);
        e.dataTransfer.effectAllowed = "move";
      });
      return row;
    };

    const renderBranch = (parentId) => {
      const frag = document.createDocumentFragment();
      const childFolders = state.folders.filter((f) => (f.parentId || null) === parentId);
      const childNotes = state.notes.filter((n) => (n.folderId || null) === parentId);

      childFolders.forEach((folder) => {
        const group = document.createElement("div");
        group.className = "gh-tree-group";
        const isExpanded = state.expandedFolders.has(folder.id) || Boolean(el.noteSearchInput.value.trim());

        const row = document.createElement("div");
        row.className = "gh-row";
        row.setAttribute("role", "treeitem");
        row.setAttribute("aria-expanded", String(isExpanded));
        row.innerHTML = `
          <span class="gh-chevron ${isExpanded ? "expanded" : ""}">▸</span>
          <span class="gh-icon">${isExpanded ? "📂" : "📁"}</span>
          <span class="gh-name">${escapeHtml(folder.name)}</span>
          <span class="gh-row-actions">
            <button class="gh-mini-btn" data-act="new-note" title="New note in ${escapeHtml(folder.name)}">＋</button>
            <button class="gh-mini-btn" data-act="new-sub" title="New subfolder">📁</button>
            <button class="gh-mini-btn danger" data-act="del" title="Delete folder">✕</button>
          </span>
        `;

        row.addEventListener("click", (e) => {
          const btn = e.target.closest(".gh-mini-btn");
          if (btn) {
            e.stopPropagation();
            const act = btn.dataset.act;
            if (act === "new-note") {
              state.expandedFolders.add(folder.id);
              createNewNote("Untitled Note", "", folder.id);
            } else if (act === "new-sub") {
              createFolderIn(folder.id);
            } else if (act === "del") {
              api(`/api/folders/${folder.id}`, { method: "DELETE" }).then(() => {
                state.expandedFolders.delete(folder.id);
                loadVaultData();
                showToast("Folder deleted");
              });
            }
            return;
          }
          if (state.expandedFolders.has(folder.id)) state.expandedFolders.delete(folder.id);
          else state.expandedFolders.add(folder.id);
          renderNotesList();
        });

        // Drag-and-drop note onto folder
        row.addEventListener("dragover", (e) => {
          if (e.dataTransfer.types.includes("text/av-note-id")) {
            e.preventDefault();
            row.classList.add("drop-target");
          }
        });
        row.addEventListener("dragleave", () => row.classList.remove("drop-target"));
        row.addEventListener("drop", (e) => {
          const noteId = e.dataTransfer.getData("text/av-note-id");
          row.classList.remove("drop-target");
          if (noteId) {
            e.preventDefault();
            e.stopPropagation();
            moveNoteToFolder(noteId, folder.id);
          }
        });

        const childrenWrap = document.createElement("div");
        childrenWrap.className = `gh-tree-children ${isExpanded ? "" : "collapsed"}`;
        childrenWrap.appendChild(renderBranch(folder.id));

        group.appendChild(row);
        group.appendChild(childrenWrap);
        frag.appendChild(group);
      });

      childNotes.forEach((note) => {
        frag.appendChild(renderNoteRow(note));
      });

      return frag;
    };

    el.ghRepoTree.appendChild(renderBranch(null));

    // Root drop target to move notes back to root
    if (state.folders.length > 0) {
      const rootDrop = document.createElement("div");
      rootDrop.className = "gh-root-drop";
      rootDrop.textContent = "Drop note here to move to root";
      rootDrop.addEventListener("dragover", (e) => {
        if (e.dataTransfer.types.includes("text/av-note-id")) {
          e.preventDefault();
          rootDrop.classList.add("drop-target");
        }
      });
      rootDrop.addEventListener("dragleave", () => rootDrop.classList.remove("drop-target"));
      rootDrop.addEventListener("drop", (e) => {
        const noteId = e.dataTransfer.getData("text/av-note-id");
        rootDrop.classList.remove("drop-target");
        if (noteId) {
          e.preventDefault();
          e.stopPropagation();
          moveNoteToFolder(noteId, null);
        }
      });
      el.ghRepoTree.appendChild(rootDrop);
    }
  }

  function renderVaultFiles() {
    const filtered = state.activeFileFilter === "all"
      ? state.attachments
      : state.attachments.filter((a) => a.category === state.activeFileFilter);
    el.fileCountBadge.textContent = String(state.attachments.length);
    el.vaultFileList.innerHTML = "";

    if (filtered.length === 0) {
      el.vaultFileList.innerHTML = `<li class="empty-hint" style="padding:6px 10px;">No files yet.</li>`;
      return;
    }

    filtered.forEach((att) => {
      const li = document.createElement("li");
      li.className = "tree-item";
      li.innerHTML = `
        <span class="tree-item-label">${categoryIcon(att.category)} ${escapeHtml(att.originalName)}</span>
        <button class="tree-item-del" title="Delete file">✕</button>
      `;
      li.querySelector(".tree-item-label").addEventListener("click", () => openMediaModal(att));
      li.querySelector(".tree-item-del").addEventListener("click", async (e) => {
        e.stopPropagation();
        await api(`/api/attachments/${att.id}`, { method: "DELETE" });
        await loadVaultData();
        showToast("File removed");
      });
      el.vaultFileList.appendChild(li);
    });
  }

  const COLOR_MAP = {
    violet: "#9b87f5",
    emerald: "#3ddc97",
    amber: "#f6b93b",
    cyan: "#38d9f5",
    rose: "#ff5e7e",
    white: "#eceef6"
  };

  function parseCanvasJson(raw) {
    try {
      const parsed = JSON.parse(raw || "{}");
      return {
        strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
        shapes: Array.isArray(parsed.shapes) ? parsed.shapes : [],
        stickies: Array.isArray(parsed.stickies) ? parsed.stickies : [],
        images: Array.isArray(parsed.images) ? parsed.images : [],
        noteStyle: parsed.noteStyle === "word" ? "word" : "onenote",
        richHtml: typeof parsed.richHtml === "string" ? parsed.richHtml : "",
        colorTag: typeof parsed.colorTag === "string" ? parsed.colorTag : ""
      };
    } catch {
      return { strokes: [], shapes: [], stickies: [], images: [], noteStyle: "onenote", richHtml: "", colorTag: "" };
    }
  }

  function getNoteColorHex(note) {
    const data = parseCanvasJson(note.canvasJson);
    return COLOR_MAP[data.colorTag] || "";
  }

  function applyNoteColorBadge() {
    const hex = COLOR_MAP[state.canvasData.colorTag];
    if (hex) {
      el.noteColorBadge.classList.remove("hidden");
      el.noteColorBadge.style.background = hex;
      el.noteColorBadge.style.color = hex;
    } else {
      el.noteColorBadge.classList.add("hidden");
    }
  }

  function syncInkCanvasSize() {
    if (!el.inkCanvas || !el.noteEditorView) return;
    const w = Math.max(el.noteEditorView.clientWidth, 640);
    const h = Math.max(el.noteEditorView.clientHeight, 560);
    if (el.inkCanvas.width !== w || el.inkCanvas.height !== h) {
      el.inkCanvas.width = w;
      el.inkCanvas.height = h;
    }
    redrawInkCanvas();
  }

  function drawShapeOnCtx(ctx, shape) {
    ctx.save();
    ctx.strokeStyle = shape.color || "#9b87f5";
    ctx.lineWidth = shape.size || 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const { x1, y1, x2, y2, type } = shape;
    ctx.beginPath();
    if (type === "rect") {
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    } else if (type === "circle") {
      const cx = (x1 + x2) / 2;
      const cy = (y1 + y2) / 2;
      const rx = Math.abs(x2 - x1) / 2;
      const ry = Math.abs(y2 - y1) / 2;
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (type === "line") {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    } else if (type === "arrow") {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = 14 + (shape.size || 3);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    }
    ctx.restore();
  }

  function redrawInkCanvas(previewShape = null) {
    if (!el.inkCanvas) return;
    const ctx = el.inkCanvas.getContext("2d");
    ctx.clearRect(0, 0, el.inkCanvas.width, el.inkCanvas.height);

    // Draw freehand pen & highlighter strokes
    for (const s of state.canvasData.strokes) {
      if (!s.points || s.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = s.color || "#9b87f5";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (s.type === "highlighter") {
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = (s.size || 4) * 5;
      } else {
        ctx.globalAlpha = 0.96;
        ctx.lineWidth = s.size || 3;
      }
      ctx.beginPath();
      ctx.moveTo(s.points[0][0], s.points[0][1]);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i][0], s.points[i][1]);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw persisted shapes
    for (const sh of state.canvasData.shapes) {
      drawShapeOnCtx(ctx, sh);
    }

    // Draw live shape preview while dragging
    if (previewShape) {
      drawShapeOnCtx(ctx, previewShape);
    }
  }

  // ---- Sanitized In-Flow Rich Editor (Photos Flow WITH Text, Never On Top) + Word Style ----
  const SAFE_HTML_TAGS = new Set([
    "P", "DIV", "BR", "H1", "H2", "H3", "STRONG", "B", "EM", "I", "U", "S", "STRIKE",
    "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE", "HR", "SPAN", "FONT", "FIGURE", "IMG"
  ]);

  function sanitizeRichHtml(rawHtml) {
    const tmp = document.createElement("div");
    tmp.innerHTML = rawHtml || "";

    const walk = (node) => {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        if (child.nodeType === Node.ELEMENT_NODE) {
          const tag = child.tagName.toUpperCase();
          if (!SAFE_HTML_TAGS.has(tag)) {
            if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(tag)) {
              child.remove();
            } else {
              const text = document.createTextNode(child.textContent || "");
              child.replaceWith(text);
            }
            continue;
          }
          // Strip unsafe attributes, event handlers, untrusted protocols & CSS url()/expression()
          for (const attr of Array.from(child.attributes)) {
            const name = attr.name.toLowerCase();
            const val = (attr.value || "").trim();
            const lowerVal = val.toLowerCase();
            if (name.startsWith("on") || lowerVal.includes("javascript:") || lowerVal.includes("vbscript:") || lowerVal.includes("data:text/html")) {
              child.removeAttribute(attr.name);
              continue;
            }
            if (name === "src" && !/^(\/api\/attachments\/[a-z0-9-]+\/file|blob:https?:\/\/)/i.test(val)) {
              child.removeAttribute(attr.name);
              continue;
            }
            if (name === "style" && /(url\s*\(|expression\s*\(|@import|behavior\s*:)/i.test(val)) {
              child.removeAttribute(attr.name);
              continue;
            }
            const allowed = ["class", "style", "src", "alt", "color", "size", "face", "contenteditable", "data-att-id", "data-name", "data-align", "data-width"];
            if (!allowed.includes(name)) child.removeAttribute(attr.name);
          }
          // Remove transient UI toolbars before storage
          if (child.classList.contains("flow-image-toolbar") || child.classList.contains("flow-image-resize")) {
            child.remove();
            continue;
          }
          walk(child);
        }
      }
    };
    walk(tmp);
    return tmp.innerHTML;
  }

  function getEditorPlainText() {
    if (!el.noteContentInput) return "";
    const clone = el.noteContentInput.cloneNode(true);
    clone.querySelectorAll(".flow-image-toolbar, .flow-image-resize").forEach((n) => n.remove());
    return (clone.innerText || clone.textContent || "").replace(/\u00A0/g, " ");
  }

  function getEditorCleanHtml() {
    if (!el.noteContentInput) return "";
    const clone = el.noteContentInput.cloneNode(true);
    clone.querySelectorAll(".flow-image-toolbar, .flow-image-resize").forEach((n) => n.remove());
    return sanitizeRichHtml(clone.innerHTML);
  }

  function buildFlowImageElement(attId, name, align = "center", width = 340) {
    const safeAlign = ["left", "center", "right"].includes(align) ? align : "center";
    const safeW = Math.max(120, Math.min(780, Number(width) || 340));
    const fig = document.createElement("figure");
    fig.className = `flow-image-block align-${safeAlign}`;
    fig.setAttribute("contenteditable", "false");
    fig.dataset.attId = attId;
    fig.dataset.name = name || "Image";
    fig.dataset.align = safeAlign;
    fig.dataset.width = String(safeW);
    fig.style.width = `${safeW}px`;

    const srcUrl = typeof attachmentFileUrl === "function"
      ? attachmentFileUrl(attId)
      : `/api/attachments/${attId}/file`;

    const img = document.createElement("img");
    img.src = srcUrl;
    img.alt = name || "Image";
    img.draggable = false;
    fig.appendChild(img);

    enhanceFlowImageWidget(fig);
    return fig;
  }

  function enhanceFlowImageWidget(fig) {
    if (!fig || fig.querySelector(".flow-image-toolbar")) return;
    fig.setAttribute("contenteditable", "false");
    const attId = fig.dataset.attId || "";
    const imgEl = fig.querySelector("img");
    if (imgEl && attId && typeof attachmentFileUrl === "function") {
      imgEl.src = attachmentFileUrl(attId);
    }

    const align = fig.dataset.align || (fig.classList.contains("align-left") ? "left" : fig.classList.contains("align-right") ? "right" : "center");
    const curW = Math.max(120, Math.min(780, parseInt(fig.style.width || fig.dataset.width || "340", 10) || 340));
    fig.style.width = `${curW}px`;
    fig.dataset.width = String(curW);
    fig.dataset.align = align;

    const toolbar = document.createElement("div");
    toolbar.className = "flow-image-toolbar";
    toolbar.innerHTML = `
      <div class="img-tool-group">
        <button type="button" class="img-tool-btn ${align === "left" ? "active" : ""}" data-align="left" title="Wrap Text Right (Align Left)">⇤ Left</button>
        <button type="button" class="img-tool-btn ${align === "center" ? "active" : ""}" data-align="center" title="Center Block With Text">◫ Center</button>
        <button type="button" class="img-tool-btn ${align === "right" ? "active" : ""}" data-align="right" title="Wrap Text Left (Align Right)">Right ⇥</button>
      </div>
      <div class="img-tool-group">
        <button type="button" class="img-tool-btn" data-resize="-60" title="Shrink">−</button>
        <span class="img-size-readout">${curW}px</span>
        <button type="button" class="img-tool-btn" data-resize="60" title="Enlarge">+</button>
        <button type="button" class="img-tool-btn danger" data-remove="1" title="Remove Image">✕</button>
      </div>
    `;

    const readout = toolbar.querySelector(".img-size-readout");

    toolbar.querySelectorAll("[data-align]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = btn.dataset.align;
        fig.classList.remove("align-left", "align-center", "align-right");
        fig.classList.add(`align-${next}`);
        fig.dataset.align = next;
        toolbar.querySelectorAll("[data-align]").forEach((b) => b.classList.toggle("active", b.dataset.align === next));
        scheduleSave();
      });
    });

    toolbar.querySelectorAll("[data-resize]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const w = Math.max(120, Math.min(780, (parseInt(fig.style.width, 10) || 340) + Number(btn.dataset.resize)));
        fig.style.width = `${w}px`;
        fig.dataset.width = String(w);
        if (readout) readout.textContent = `${w}px`;
        scheduleSave();
      });
    });

    toolbar.querySelector("[data-remove]").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fig.remove();
      scheduleSave();
      showToast("Image removed");
    });

    const handle = document.createElement("div");
    handle.className = "flow-image-resize";
    handle.title = "Drag to resize";
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fig.classList.add("resizing");
      const startX = e.clientX;
      const origW = parseInt(fig.style.width, 10) || fig.offsetWidth || 340;
      const onMove = (ev) => {
        const dx = (ev.clientX - startX) / state.canvasScale;
        const nextW = Math.max(120, Math.min(780, Math.round(origW + dx)));
        fig.style.width = `${nextW}px`;
        fig.dataset.width = String(nextW);
        if (readout) readout.textContent = `${nextW}px`;
      };
      const onUp = () => {
        fig.classList.remove("resizing");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        scheduleSave();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });

    fig.prepend(toolbar);
    fig.appendChild(handle);
  }

  function bindAllFlowImages() {
    if (!el.noteContentInput) return;
    el.noteContentInput.querySelectorAll("figure.flow-image-block").forEach((fig) => enhanceFlowImageWidget(fig));
  }

  function insertFlowImageAtCursor(att) {
    if (!el.noteContentInput) return;
    const fig = buildFlowImageElement(att.id, att.originalName, "center", 340);
    const spacer = document.createElement("p");
    spacer.innerHTML = "<br>";

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && el.noteContentInput.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      range.collapse(false);
      range.insertNode(spacer);
      range.insertNode(fig);
      range.setStartAfter(spacer);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      el.noteContentInput.appendChild(fig);
      el.noteContentInput.appendChild(spacer);
    }
    syncInkCanvasSize();
    scheduleSave();
  }

  function setNoteStyle(style, persist = true) {
    if (style === "studyhall" || style === "sticky") {
      if (!state.user) {
        openAuthModal();
        return;
      }
      if (state.graphOpen) setGraphOpen(false);
      state.noteStyle = style;
      if (el.obsidianDropzone) el.obsidianDropzone.classList.remove("word-mode");
      if (el.wordRibbon) el.wordRibbon.classList.add("hidden");
      if (el.canvasViewport) el.canvasViewport.classList.add("hidden");
      el.noteStyleBtns.forEach((b) => b.classList.toggle("active", b.dataset.noteStyle === style));
      if (style === "studyhall") {
        if (state.quickStickies) state.quickStickies.close();
        if (state.studyHall) state.studyHall.open();
        el.tabBtns.forEach((b) => {
          const active = b.dataset.tab === "studyhall";
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
      } else {
        if (state.studyHall) state.studyHall.close();
        if (state.quickStickies) state.quickStickies.open();
        el.tabBtns.forEach((b) => {
          const active = b.dataset.tab === "notes";
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
      }
      return;
    }

    const next = style === "word" ? "word" : "onenote";
    state.noteStyle = next;
    state.canvasData.noteStyle = next;
    if (state.studyHall) state.studyHall.close();
    if (state.quickStickies) state.quickStickies.close();
    if (state.activeTab === "studyhall") {
      state.activeTab = "notes";
      el.tabBtns.forEach((b) => {
        const active = b.dataset.tab === "notes";
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
    }
    if (el.canvasViewport && !state.graphOpen) el.canvasViewport.classList.remove("hidden");
    if (el.obsidianDropzone) {
      el.obsidianDropzone.classList.toggle("word-mode", next === "word");
    }
    if (el.wordRibbon) {
      el.wordRibbon.classList.toggle("hidden", next !== "word");
    }
    el.noteStyleBtns.forEach((b) => b.classList.toggle("active", b.dataset.noteStyle === next));
    if (persist && state.activeNoteId) scheduleSave();
    setTimeout(syncInkCanvasSize, 40);
  }

  function renderCanvasImages() {
    bindAllFlowImages();
  }

  function renderStickyNotes() {
    if (!el.stickyNotesLayer) return;
    el.stickyNotesLayer.innerHTML = "";
    state.canvasData.stickies.forEach((sticky) => {
      const card = document.createElement("div");
      card.className = "sticky-note";
      card.dataset.stickyColor = sticky.color || "amber";
      card.style.left = `${sticky.x}px`;
      card.style.top = `${sticky.y}px`;

      const header = document.createElement("div");
      header.className = "sticky-header";

      const colorsWrap = document.createElement("div");
      colorsWrap.className = "sticky-colors";
      Object.entries(COLOR_MAP).forEach(([tag, hex]) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "sticky-mini-dot";
        dot.style.background = hex;
        dot.title = tag;
        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          sticky.color = tag;
          card.dataset.stickyColor = tag;
          scheduleSave();
        });
        colorsWrap.appendChild(dot);
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "sticky-del-btn";
      delBtn.textContent = "✕";
      delBtn.title = "Delete sticky note";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.canvasData.stickies = state.canvasData.stickies.filter((s) => s.id !== sticky.id);
        renderStickyNotes();
        scheduleSave();
      });

      header.appendChild(colorsWrap);
      header.appendChild(delBtn);

      const body = document.createElement("textarea");
      body.className = "sticky-body";
      body.placeholder = "Sticky note...";
      body.value = sticky.text || "";
      body.addEventListener("input", () => {
        sticky.text = body.value;
        scheduleSave();
      });

      // Drag sticky note scaled-accurately
      header.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const origX = sticky.x;
        const origY = sticky.y;

        const onMove = (ev) => {
          const dx = (ev.clientX - startX) / state.canvasScale;
          const dy = (ev.clientY - startY) / state.canvasScale;
          sticky.x = Math.max(0, Math.round(origX + dx));
          sticky.y = Math.max(0, Math.round(origY + dy));
          card.style.left = `${sticky.x}px`;
          card.style.top = `${sticky.y}px`;
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          scheduleSave();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      card.appendChild(header);
      card.appendChild(body);
      el.stickyNotesLayer.appendChild(card);
    });
  }

  const TOOL_LABELS = {
    type: "✎ Type",
    pen: "🖊 Pen",
    highlighter: "🖍 Highlighter",
    rect: "▭ Rect",
    circle: "◯ Circle",
    arrow: "↗ Arrow",
    line: "╱ Line",
    eraser: "⌫ Eraser"
  };

  function openContextMenu(clientX, clientY) {
    if (!el.contextMenu) return;
    const rect = el.inkCanvas.getBoundingClientRect();
    state.lastContextCanvasPos = {
      x: Math.max(16, Math.round((clientX - rect.left) / state.canvasScale)),
      y: Math.max(60, Math.round((clientY - rect.top) / state.canvasScale))
    };

    el.contextMenu.classList.remove("hidden");
    const menuW = el.contextMenu.offsetWidth || 286;
    const menuH = el.contextMenu.offsetHeight || 340;
    const left = Math.min(window.innerWidth - menuW - 14, Math.max(14, clientX));
    const top = Math.min(window.innerHeight - menuH - 14, Math.max(14, clientY));
    el.contextMenu.style.left = `${left}px`;
    el.contextMenu.style.top = `${top}px`;
  }

  function closeContextMenu() {
    if (el.contextMenu) el.contextMenu.classList.add("hidden");
  }

  function setActiveTool(tool) {
    state.activeTool = tool;
    el.accToolBtns.forEach((b) => b.classList.toggle("active", b.dataset.tool === tool));
    const isDrawing = ["pen", "highlighter", "rect", "circle", "arrow", "line"].includes(tool);
    el.inkCanvas.classList.toggle("drawing-active", isDrawing);
    el.inkCanvas.classList.toggle("eraser-active", tool === "eraser");
    if (el.activeToolPill) {
      if (tool === "type") {
        el.activeToolPill.classList.add("hidden");
      } else {
        el.activeToolPill.textContent = `${TOOL_LABELS[tool] || tool} · Click to type`;
        el.activeToolPill.classList.remove("hidden");
      }
    }
  }

  function setupInkPointerEvents() {
    let activeStroke = null;
    let shapeOrigin = null;
    let isErasing = false;

    const getPoint = (e) => {
      const rect = el.inkCanvas.getBoundingClientRect();
      return [
        (e.clientX - rect.left) / state.canvasScale,
        (e.clientY - rect.top) / state.canvasScale
      ];
    };

    const eraseNear = (px, py) => {
      const r = 18;
      let changed = false;
      const beforeS = state.canvasData.strokes.length;
      state.canvasData.strokes = state.canvasData.strokes.filter((s) => {
        return !s.points.some(([x, y]) => Math.hypot(x - px, y - py) <= r);
      });
      if (state.canvasData.strokes.length !== beforeS) changed = true;

      const beforeSh = state.canvasData.shapes.length;
      state.canvasData.shapes = state.canvasData.shapes.filter((sh) => {
        const minX = Math.min(sh.x1, sh.x2) - r;
        const maxX = Math.max(sh.x1, sh.x2) + r;
        const minY = Math.min(sh.y1, sh.y2) - r;
        const maxY = Math.max(sh.y1, sh.y2) + r;
        return !(px >= minX && px <= maxX && py >= minY && py <= maxY);
      });
      if (state.canvasData.shapes.length !== beforeSh) changed = true;

      if (changed) {
        redrawInkCanvas();
        scheduleSave();
      }
    };

    el.inkCanvas.addEventListener("pointerdown", (e) => {
      if (state.activeTool === "type") return;
      e.preventDefault();
      el.inkCanvas.setPointerCapture(e.pointerId);
      const [x, y] = getPoint(e);

      if (state.activeTool === "eraser") {
        isErasing = true;
        eraseNear(x, y);
      } else if (state.activeTool === "pen" || state.activeTool === "highlighter") {
        activeStroke = {
          type: state.activeTool,
          color: state.activeColor,
          size: state.activeStrokeSize,
          points: [[x, y]]
        };
        state.canvasData.strokes.push(activeStroke);
      } else {
        shapeOrigin = {
          type: state.activeTool,
          color: state.activeColor,
          size: state.activeStrokeSize,
          x1: x,
          y1: y,
          x2: x,
          y2: y
        };
      }
    });

    el.inkCanvas.addEventListener("pointermove", (e) => {
      if (!activeStroke && !shapeOrigin && !isErasing) return;
      const [x, y] = getPoint(e);
      if (isErasing) {
        eraseNear(x, y);
      } else if (activeStroke) {
        activeStroke.points.push([x, y]);
        redrawInkCanvas();
      } else if (shapeOrigin) {
        shapeOrigin.x2 = x;
        shapeOrigin.y2 = y;
        redrawInkCanvas(shapeOrigin);
      }
    });

    const finishPointer = () => {
      if (activeStroke) {
        activeStroke = null;
        redrawInkCanvas();
        scheduleSave();
      }
      if (shapeOrigin) {
        if (Math.hypot(shapeOrigin.x2 - shapeOrigin.x1, shapeOrigin.y2 - shapeOrigin.y1) > 4) {
          state.canvasData.shapes.push(shapeOrigin);
          scheduleSave();
        }
        shapeOrigin = null;
        redrawInkCanvas();
      }
      isErasing = false;
    };

    el.inkCanvas.addEventListener("pointerup", finishPointer);
    el.inkCanvas.addEventListener("pointercancel", finishPointer);
  }

  // Open OneNote-style Canvas Scale & Note Editor
  function setCanvasScale(nextScale) {
    const clamped = Math.max(0.55, Math.min(1.75, Math.round(nextScale * 20) / 20));
    state.canvasScale = clamped;
    el.canvasViewport.style.setProperty("--canvas-scale", String(clamped));
    el.canvasZoomSlider.value = String(clamped);
    el.canvasZoomLabel.textContent = `${Math.round(clamped * 100)}%`;
  }

  function autoSizeTextarea() {
    syncInkCanvasSize();
  }

  function updateWordStats(text) {
    if (!el.noteWordStats) return;
    const trimmed = (text || "").trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const mins = Math.max(1, Math.ceil(words / 200));
    el.noteWordStats.textContent = words > 0 ? `${words} words · ${mins}m read` : "0 words";
  }

  function clearOpenCanvas() {
    state.activeNoteId = null;
    state.canvasData = { strokes: [], shapes: [], stickies: [], images: [], noteStyle: state.noteStyle, richHtml: "", colorTag: "" };
    el.noteTitleInput.value = "";
    el.noteContentInput.innerHTML = "";
    el.notePreviewPane.innerHTML = "";
    updateWordStats("");
    applyNoteColorBadge();
    redrawInkCanvas();
    renderStickyNotes();
    renderNotesList();
    el.backlinksList.innerHTML = `<li class="empty-hint">No linked mentions yet.</li>`;
    el.outlineList.innerHTML = `<li class="empty-hint">Add # headings to see an outline.</li>`;
    el.noteAttachmentsList.innerHTML = `<li class="empty-hint">No files attached to this note.</li>`;
  }

  function refreshConstellation() {
    if (!state.graph) return;
    state.graph.setData(state.notes, state.folders, state.activeNoteId);
    if (el.constellationStats) {
      const sCount = state.graph.nodes.length;
      const eCount = state.graph.edges.length;
      el.constellationStats.textContent = `${sCount} star${sCount === 1 ? "" : "s"} · ${eCount} link${eCount === 1 ? "" : "s"}`;
    }
  }

  function setGraphOpen(open) {
    state.graphOpen = open;
    if (!el.constellationView || !el.canvasViewport) return;
    el.constellationView.classList.toggle("hidden", !open);
    el.canvasViewport.classList.toggle("hidden", open);
    if (el.toggleGraphBtn) {
      el.toggleGraphBtn.classList.toggle("primary-btn", open);
      el.toggleGraphBtn.classList.toggle("secondary-btn", !open);
    }
    if (open) {
      refreshConstellation();
      if (state.graph) state.graph.start();
    } else if (state.graph) {
      state.graph.stop();
    }
  }

  function openNote(noteId) {
    const note = state.notes.find((n) => n.id === noteId);
    if (!note) return;
    if (state.graphOpen) setGraphOpen(false);
    state.activeNoteId = note.id;
    state.previousNoteId = note.id;
    saveLastNoteId(note.id);
    hideResumePrompt();
    state.canvasData = parseCanvasJson(note.canvasJson);
    el.noteTitleInput.value = note.title;
    if (state.canvasData.richHtml) {
      el.noteContentInput.innerHTML = sanitizeRichHtml(state.canvasData.richHtml);
    } else {
      el.noteContentInput.innerText = note.content || "";
      // Migrate any legacy overlay images cleanly into the text flow
      if (state.canvasData.images && state.canvasData.images.length > 0) {
        state.canvasData.images.forEach((im) => {
          const fig = buildFlowImageElement(im.attachmentId, im.name, im.align === "free" ? "center" : im.align, im.width || 340);
          el.noteContentInput.appendChild(fig);
        });
        state.canvasData.images = [];
      }
    }
    bindAllFlowImages();
    setNoteStyle(state.canvasData.noteStyle || "onenote", false);
    el.noteFolderSelect.value = note.folderId || "";
    el.saveStatusText.textContent = "Saved to SQLite";
    updateWordStats(getEditorPlainText());
    closeVaultDrawerNow();
    applyNoteColorBadge();
    renderNotesList();
    renderMarkdownPreview(getEditorPlainText());
    renderInspector(note);
    autoSizeTextarea();
    renderStickyNotes();
    setTimeout(syncInkCanvasSize, 40);
  }

  async function createNewNote(initialTitle = "Untitled Note", initialContent = "", targetFolderId = undefined) {
    if (!state.user) {
      openAuthModal();
      return;
    }
    if (state.graphOpen) setGraphOpen(false);
    // Always ensure Write mode + Type tool so the user can immediately type into the new note
    state.editorMode = "edit";
    el.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === "edit"));
    el.editorPanes.className = "onenote-panes mode-edit";
    setActiveTool("type");

    const created = await api("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: initialTitle,
        content: initialContent,
        folderId: targetFolderId !== undefined ? targetFolderId : state.activeFolderFilter
      })
    });
    state.notes.unshift(created);
    renderNotesList();
    openNote(created.id);
    el.noteTitleInput.focus();
    el.noteTitleInput.select();
    showToast("New note created");
  }

  function scheduleSave() {
    if (!state.user) return;
    el.saveStatusText.textContent = "Saving...";
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(async () => {
      try {
        const plainText = getEditorPlainText();
        state.canvasData.richHtml = getEditorCleanHtml();
        state.canvasData.noteStyle = state.noteStyle;

        // Auto-create note on first keystroke if user began writing on an empty open canvas
        if (!state.activeNoteId) {
          const created = await api("/api/notes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: el.noteTitleInput.value.trim() || "Untitled Note",
              content: plainText,
              folderId: el.noteFolderSelect.value || null
            })
          });
          state.activeNoteId = created.id;
          state.previousNoteId = created.id;
          saveLastNoteId(created.id);
          hideResumePrompt();
          state.notes.unshift(created);
        }

        const id = state.activeNoteId;
        if (!id) return;
        const updated = await api(`/api/notes/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: el.noteTitleInput.value || "Untitled Note",
            content: plainText,
            canvasJson: JSON.stringify(state.canvasData),
            folderId: el.noteFolderSelect.value || null,
            clearFolder: !el.noteFolderSelect.value
          })
        });
        const idx = state.notes.findIndex((n) => n.id === id);
        if (idx >= 0) state.notes[idx] = updated;
        el.saveStatusText.textContent = "Saved to SQLite";
        renderNotesList();
        renderInspector(updated);
        refreshConstellation();
      } catch (err) {
        el.saveStatusText.textContent = "Save failed";
        showToast(err.message);
      }
    }, 350);
  }

  // Obsidian-style Markdown & Rich-Flow Renderer (Wikilinks, Tags, Inline Media Embeds, In-Flow Photos)
  function renderMarkdownPreview(md) {
    const hasRichFlow = el.noteContentInput && (
      state.noteStyle === "word" ||
      el.noteContentInput.querySelector("figure.flow-image-block, h1, h2, h3, b, strong, i, em, u, strike, ul, ol, hr, font, [style]")
    );

    if (hasRichFlow) {
      let rich = getEditorCleanHtml();
      // Preserve [[Wiki Links]] as clickable links inside rich Read view
      rich = rich.replace(/\[\[([^\]]+)\]\]/g, (_, target) => {
        const safe = escapeHtml(target);
        return `<a href="#" class="wikilink" data-wikilink="${safe}">${safe}</a>`;
      });
      el.notePreviewPane.innerHTML = rich;
      el.notePreviewPane.querySelectorAll("figure.flow-image-block img").forEach((imgEl) => {
        const fig = imgEl.closest("figure");
        if (fig && fig.dataset.attId && typeof attachmentFileUrl === "function") {
          imgEl.src = attachmentFileUrl(fig.dataset.attId);
        }
      });
      el.notePreviewPane.querySelectorAll(".wikilink").forEach((link) => {
        link.addEventListener("click", async (e) => {
          e.preventDefault();
          const title = link.dataset.wikilink;
          const found = state.notes.find((n) => n.title.toLowerCase() === title.toLowerCase());
          if (found) {
            openNote(found.id);
          } else {
            await createNewNote(title, `# ${title}\n\n`);
          }
        });
      });
      return;
    }

    let html = escapeHtml(md || "");

    // Fenced code blocks
    html = html.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);

    // Inline embeds: ![[attachment:id|name]]
    html = html.replace(/!\[\[attachment:([a-z0-9-]+)\|([^\]]+)\]\]/gi, (_, attId, name) => {
      const att = state.attachments.find((a) => a.id === attId);
      const url = attachmentFileUrl(attId);
      const dlUrl = attachmentFileUrl(attId, true);
      const cat = att ? att.category : "file";
      if (cat === "photo") {
        return `<div class="embed-card"><img src="${url}" alt="${name}" loading="lazy" /></div>`;
      }
      if (cat === "video") {
        return `<div class="embed-card"><video src="${url}" controls preload="metadata"></video></div>`;
      }
      return `<div class="embed-card"><div class="embed-doc-row"><span>${categoryIcon(cat)} <strong>${name}</strong></span><a class="secondary-btn" href="${dlUrl}" download>Download</a></div></div>`;
    });

    // Wikilinks: [[Note Title]]
    html = html.replace(/\[\[([^\]]+)\]\]/g, (_, target) => {
      return `<a href="#" class="wikilink" data-wikilink="${target}">${target}</a>`;
    });

    // Headings
    html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");

    // Checklists & Bullets
    html = html.replace(/^- \[x\] (.+)$/gim, "<li>☑ $1</li>");
    html = html.replace(/^- \[ \] (.+)$/gim, "<li>☐ $1</li>");
    html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
    html = html.replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`);

    // Bold, Italic, Inline Code, Tags
    html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/(^|\s)(#[a-zA-Z0-9_-]+)/g, `$1<span class="tag-pill">$2</span>`);

    // Paragraphs
    html = html
      .split(/\n{2,}/)
      .map((block) => {
        if (/^<(h[1-3]|ul|pre|div)/.test(block.trim())) return block;
        return `<p>${block.replace(/\n/g, "<br/>")}</p>`;
      })
      .join("\n");

    el.notePreviewPane.innerHTML = html;
    el.notePreviewPane.querySelectorAll(".wikilink").forEach((link) => {
      link.addEventListener("click", async (e) => {
        e.preventDefault();
        const title = link.dataset.wikilink;
        const found = state.notes.find((n) => n.title.toLowerCase() === title.toLowerCase());
        if (found) {
          openNote(found.id);
        } else {
          await createNewNote(title, `# ${title}\n\n`);
        }
      });
    });
  }

  function renderInspector(note) {
    // Backlinks
    const needle = `[[${note.title.toLowerCase()}]]`;
    const backlinks = state.notes.filter(
      (n) => n.id !== note.id && n.content.toLowerCase().includes(needle)
    );
    el.backlinksList.innerHTML = backlinks.length
      ? ""
      : `<li class="empty-hint">No linked mentions yet.</li>`;
    backlinks.forEach((b) => {
      const li = document.createElement("li");
      li.className = "tree-item";
      li.innerHTML = `<span class="tree-item-label">↗ ${escapeHtml(b.title)}</span>`;
      li.addEventListener("click", () => openNote(b.id));
      el.backlinksList.appendChild(li);
    });

    // Outline
    const headings = (note.content || "").match(/^#{1,3}\s+.+$/gm) || [];
    el.outlineList.innerHTML = headings.length
      ? ""
      : `<li class="empty-hint">Add # headings to see an outline.</li>`;
    headings.forEach((h) => {
      const level = h.match(/^#+/)[0].length;
      const text = h.replace(/^#+\s+/, "");
      const li = document.createElement("li");
      li.className = "tree-item";
      li.style.paddingLeft = `${level * 10}px`;
      li.innerHTML = `<span class="tree-item-label">${escapeHtml(text)}</span>`;
      el.outlineList.appendChild(li);
    });

    // Note Attachments
    const attached = state.attachments.filter((a) => a.noteId === note.id);
    el.noteAttachmentsList.innerHTML = attached.length
      ? ""
      : `<li class="empty-hint">No files attached to this note.</li>`;
    attached.forEach((att) => {
      const li = document.createElement("li");
      li.className = "tree-item";
      li.innerHTML = `<span class="tree-item-label">${categoryIcon(att.category)} ${escapeHtml(att.originalName)}</span>`;
      li.addEventListener("click", () => openMediaModal(att));
      el.noteAttachmentsList.appendChild(li);
    });
  }

  // Universal File Upload (Photos, Videos, Documents, Any File)
  async function uploadFiles(fileList) {
    if (!state.user) {
      openAuthModal();
      return;
    }
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    // Auto-create a note if user uploads onto a blank canvas so they can keep writing immediately
    if (!state.activeNoteId) {
      await createNewNote(el.noteTitleInput.value.trim() || "Untitled Note", getEditorPlainText() || "");
    }

    let uploadedCount = 0;
    for (const file of files) {
      try {
        const noteParam = state.activeNoteId ? `?noteId=${encodeURIComponent(state.activeNoteId)}` : "";
        const att = await api(`/api/attachments${noteParam}`, {
          method: "POST",
          headers: {
            "Content-Type": file.type || "application/octet-stream",
            "X-File-Name": encodeURIComponent(file.name)
          },
          body: file
        });
        state.attachments.unshift(att);
        uploadedCount++;

        if (state.activeNoteId) {
          insertEmbedIntoNote(att);
        }
      } catch (err) {
        showToast(`Upload failed for ${file.name}: ${err.message}`);
      }
    }

    if (uploadedCount > 0) {
      renderVaultFiles();
      if (state.activeNoteId) {
        const note = state.notes.find((n) => n.id === state.activeNoteId);
        if (note) renderInspector(note);
      }
      setActiveTool("type");
      showToast(`Transferred ${uploadedCount} file${uploadedCount > 1 ? "s" : ""} — hover image to resize or align`);
    }
  }

  function insertEmbedIntoNote(att) {
    if (att.category === "photo") {
      insertFlowImageAtCursor(att);
      return;
    }
    const snippet = `\n![[attachment:${att.id}|${att.originalName}]]\n`;
    const p = document.createElement("p");
    p.textContent = snippet.trim();
    el.noteContentInput.appendChild(p);
    renderMarkdownPreview(getEditorPlainText());
    scheduleSave();
  }

  // Media Preview Modal
  function openMediaModal(att) {
    const url = attachmentFileUrl(att.id);
    const dlUrl = attachmentFileUrl(att.id, true);
    el.mediaModalTitle.textContent = `${att.originalName} (${formatBytes(att.sizeBytes)})`;
    el.mediaDownloadLink.href = dlUrl;
    el.mediaDownloadLink.setAttribute("download", att.originalName);

    if (state.activeNoteId) {
      el.mediaInsertBtn.classList.remove("hidden");
      el.mediaInsertBtn.onclick = () => {
        insertEmbedIntoNote(att);
        el.mediaModal.classList.add("hidden");
        showToast("Embedded in active note");
      };
    } else {
      el.mediaInsertBtn.classList.add("hidden");
    }

    if (att.category === "photo") {
      el.mediaModalBody.innerHTML = `<img src="${url}" alt="${escapeHtml(att.originalName)}" />`;
    } else if (att.category === "video") {
      el.mediaModalBody.innerHTML = `<video src="${url}" controls autoplay></video>`;
    } else if (att.mimeType === "application/pdf") {
      el.mediaModalBody.innerHTML = `<iframe src="${url}" style="width:100%;height:56vh;border:none;border-radius:12px;"></iframe>`;
    } else {
      el.mediaModalBody.innerHTML = `
        <div style="text-align:center;padding:24px;">
          <div style="font-size:40px;margin-bottom:10px;">${categoryIcon(att.category)}</div>
          <p style="margin-bottom:8px;"><strong>${escapeHtml(att.originalName)}</strong></p>
          <p style="color:var(--text-secondary);font-size:13px;">${escapeHtml(att.mimeType)} • ${formatBytes(att.sizeBytes)}</p>
        </div>
      `;
    }
    el.mediaModal.classList.remove("hidden");
  }

  // Settings — Separate Non-ASCII Volumetric FUI Telemetry Cards
  function renderFuiTemplateGrid() {
    if (!el.fuiTemplateGrid || !window.FUI_TEMPLATES) return;
    el.fuiTemplateGrid.innerHTML = "";
    const activeTpl = state.draftAppearance.asciiTemplate || "seraphim";
    window.FUI_TEMPLATES.forEach((tpl) => {
      const isSelected = tpl.id === activeTpl;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `template-card ${isSelected ? "active" : ""}`;
      btn.innerHTML = `
        <div class="fui-preview-badge">
          <span>${escapeHtml(tpl.codeLeft)}</span>
          <span>${escapeHtml(tpl.tag)}</span>
        </div>
        <div class="template-card-header">
          <div class="template-card-title">${escapeHtml(tpl.name)}</div>
          ${isSelected ? `<span class="template-active-tag">Active</span>` : ""}
        </div>
        <div class="template-card-desc">${escapeHtml(tpl.description)}</div>
      `;
      btn.addEventListener("click", () => {
        state.draftAppearance.asciiTemplate = tpl.id;
        // Automatically pair each newer Volumetric FUI / Walk theme with its matching secondary palette
        // when on a default palette, while preserving any custom color the user explicitly chose.
        if (tpl.id === "fui_walk") {
          if (!state.draftAppearance.asciiTheme || state.draftAppearance.asciiTheme === "realistic" || state.draftAppearance.asciiTheme === "fui_brutalist") {
            state.draftAppearance.asciiTheme = "ethereal_walk";
          }
        } else if (!state.draftAppearance.asciiTheme || state.draftAppearance.asciiTheme === "realistic" || state.draftAppearance.asciiTheme === "ethereal_walk") {
          state.draftAppearance.asciiTheme = "fui_brutalist";
        }
        applyDraftAppearanceToUI(true);
      });
      el.fuiTemplateGrid.appendChild(btn);
    });
  }

  // Settings — ascii.live-Style Categorized & Searchable ASCII Wallpaper Grid
  function renderTemplateGrid() {
    el.templateGrid.innerHTML = "";
    const activeTpl = state.draftAppearance.asciiTemplate || "galaxy";
    const query = (state.asciiSearch || "").trim().toLowerCase();
    const cat = state.asciiCategory || "all";

    const filtered = window.ASCII_TEMPLATES.filter((tpl) => {
      if (cat !== "all" && tpl.category !== cat) return false;
      if (query && !tpl.name.toLowerCase().includes(query) && !tpl.description.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      el.templateGrid.innerHTML = `<div class="empty-hint" style="padding:12px 4px;">No ASCII wallpapers match "${escapeHtml(query)}".</div>`;
      return;
    }

    filtered.forEach((tpl) => {
      const isSelected = tpl.id === activeTpl;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `template-card ${isSelected ? "active" : ""}`;
      if (tpl.accent) btn.style.setProperty("--tpl-accent", tpl.accent);
      btn.innerHTML = `
        <div class="template-preview-art">${escapeHtml(tpl.preview)}</div>
        <div class="template-card-header">
          <div class="template-card-title">${escapeHtml(tpl.name)}</div>
          ${isSelected
            ? `<span class="template-active-tag">Active</span>`
            : `<span class="ascii-cat-badge">${escapeHtml(tpl.category || "ascii")}</span>`}
        </div>
        <div class="template-card-desc">${escapeHtml(tpl.description)}</div>
      `;
      btn.addEventListener("click", () => {
        state.draftAppearance.asciiTemplate = tpl.id;
        applyDraftAppearanceToUI(true);
      });
      el.templateGrid.appendChild(btn);
    });
  }

  async function updateSettings(patch) {
    if (!state.user) {
      openAuthModal();
      return;
    }
    try {
      const updated = await api("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      applyUser(updated);
      showToast("Settings saved");
    } catch (err) {
      showToast(err.message);
    }
  }

  // Event Wiring
  function bindEvents() {
    el.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    if (el.hudOpenSettings) el.hudOpenSettings.addEventListener("click", () => switchTab("settings"));
    if (el.homeSigninCta) el.homeSigninCta.addEventListener("click", openAuthModal);
    if (el.welcomeRollBtn) {
      el.welcomeRollBtn.addEventListener("click", () => {
        if (!state.user) {
          openAuthModal();
          return;
        }
        const hadOpen = state.activeNoteId || getSavedPreviousNoteId();
        if (hadOpen) state.previousNoteId = hadOpen;
        clearOpenCanvas();
        switchTab("notes");
        setGraphOpen(true);
        showTutorialOfferIfFirstTime();
        maybeShowResumePrompt();
      });
    }

    if (el.startTutorialBtn) {
      el.startTutorialBtn.addEventListener("click", startFullTutorial);
    }
    if (el.skipTutorialOfferBtn) {
      el.skipTutorialOfferBtn.addEventListener("click", () => {
        markTutorialSeen();
        hideTutorialOffer();
        showToast("Got it — explore at your own pace! (Replay anytime in Settings)");
      });
    }
    if (el.tutorialPrevBtn) {
      el.tutorialPrevBtn.addEventListener("click", () => renderTutorialStep(state.tutorialStep - 1));
    }
    if (el.tutorialNextBtn) {
      el.tutorialNextBtn.addEventListener("click", () => {
        if (state.tutorialStep >= TUTORIAL_STEPS.length - 1) endFullTutorial();
        else renderTutorialStep(state.tutorialStep + 1);
      });
    }
    if (el.tutorialCloseBtn) {
      el.tutorialCloseBtn.addEventListener("click", endFullTutorial);
    }
    if (el.replayTutorialBtn) {
      el.replayTutorialBtn.addEventListener("click", startFullTutorial);
    }

    if (el.resumeContinueBtn) {
      el.resumeContinueBtn.addEventListener("click", () => {
        const targetId = state.previousNoteId || getSavedPreviousNoteId();
        hideResumePrompt();
        if (targetId) openNote(targetId);
      });
    }
    if (el.resumeDismissBtn) {
      el.resumeDismissBtn.addEventListener("click", () => {
        hideResumePrompt();
        openVaultDrawer();
      });
    }
    if (el.userPillBtn) {
      el.userPillBtn.addEventListener("click", () => {
        if (state.user) switchTab("settings");
        else openAuthModal();
      });
    }

    // Auth Mode Tabs & Form (Sign In / Create Account + Face ID + Password Eye Toggle)
    document.querySelectorAll(".pw-eye-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.togglePw);
        if (!target) return;
        const showing = target.type === "password";
        target.type = showing ? "text" : "password";
        btn.classList.toggle("showing", showing);
        btn.textContent = showing ? "🙈" : "👁";
        btn.setAttribute("aria-label", showing ? "Hide password" : "Show password");
        btn.title = showing ? "Hide password" : "Show password";
      });
    });

    if (el.authTabSignin) el.authTabSignin.addEventListener("click", () => setAuthMode("signin"));
    if (el.authTabRegister) el.authTabRegister.addEventListener("click", () => setAuthMode("register"));
    if (el.authFaceIdBtn) el.authFaceIdBtn.addEventListener("click", loginWithFaceId);
    if (el.enableFaceIdBtn) el.enableFaceIdBtn.addEventListener("click", enrollFaceId);

    if (el.authForm) {
      el.authForm.addEventListener("submit", async (e) => {
        e.preventDefault();
      });
    }

    // Notes Drawers, Canvas Scaling & Add Note
    el.centeredAddNoteBtn.addEventListener("click", () => createNewNote());
    el.sidebarNewNote.addEventListener("click", () => createNewNote());

    // Hover-Triggered Vault Explorer + Inspector Drawers
    el.toggleVaultDrawer.addEventListener("mouseenter", openVaultDrawer);
    el.toggleVaultDrawer.addEventListener("mouseleave", scheduleCloseVaultDrawer);
    el.toggleVaultDrawer.addEventListener("click", () => {
      if (el.vaultDrawer.classList.contains("open")) closeVaultDrawerNow();
      else openVaultDrawer();
    });
    if (el.vaultHoverEdge) {
      el.vaultHoverEdge.addEventListener("mouseenter", openVaultDrawer);
      el.vaultHoverEdge.addEventListener("mouseleave", scheduleCloseVaultDrawer);
    }
    el.vaultDrawer.addEventListener("mouseenter", openVaultDrawer);
    el.vaultDrawer.addEventListener("mouseleave", scheduleCloseVaultDrawer);
    el.closeVaultDrawer.addEventListener("click", closeVaultDrawerNow);

    el.toggleInspectorDrawer.addEventListener("click", () => {
      el.inspectorDrawer.classList.toggle("hidden");
    });
    el.closeInspectorDrawer.addEventListener("click", () => {
      el.inspectorDrawer.classList.add("hidden");
    });

    if (el.toggleGraphBtn) {
      el.toggleGraphBtn.addEventListener("click", () => setGraphOpen(!state.graphOpen));
    }
    if (el.closeConstellationBtn) {
      el.closeConstellationBtn.addEventListener("click", () => setGraphOpen(false));
    }
    if (el.constellationAddStar) {
      el.constellationAddStar.addEventListener("click", async () => {
        if (!state.user) return openAuthModal();
        const title = prompt("New star (note) title:", "New Constellation Note");
        if (title === null) return;
        const created = await api("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: title.trim() || "Untitled Note", content: "" })
        });
        state.notes.unshift(created);
        renderNotesList();
        refreshConstellation();
        showToast(`Added star "${created.title}" to constellation`);
      });
    }

    el.canvasZoomSlider.addEventListener("input", () => {
      setCanvasScale(Number(el.canvasZoomSlider.value));
    });
    el.canvasZoomOut.addEventListener("click", () => {
      setCanvasScale(state.canvasScale - 0.1);
    });
    el.canvasZoomIn.addEventListener("click", () => {
      setCanvasScale(state.canvasScale + 0.1);
    });
    el.canvasViewport.addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        setCanvasScale(state.canvasScale + (e.deltaY < 0 ? 0.05 : -0.05));
      }
    }, { passive: false });

    // Right-Click + Mobile Touch Tools Button + Long-Press Accessories Menu
    el.canvasViewport.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY);
    });

    if (el.mobileToolsBtn) {
      el.mobileToolsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (el.contextMenu && !el.contextMenu.classList.contains("hidden")) {
          closeContextMenu();
        } else {
          openContextMenu(window.innerWidth * 0.5, window.innerHeight * 0.45);
        }
      });
    }

    let longPressTimer = null;
    el.canvasViewport.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      longPressTimer = setTimeout(() => {
        openContextMenu(t.clientX, t.clientY);
      }, 520);
    }, { passive: true });
    ["touchend", "touchmove", "touchcancel"].forEach((evt) => {
      el.canvasViewport.addEventListener(evt, () => clearTimeout(longPressTimer), { passive: true });
    });

    document.addEventListener("click", (e) => {
      if (el.contextMenu && !el.contextMenu.classList.contains("hidden") && !el.contextMenu.contains(e.target)) {
        closeContextMenu();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeContextMenu();
        closeVaultDrawerNow();
      }
      // 5-Star Power Shortcuts: Cmd/Ctrl + K (Vault Search), Cmd/Ctrl + S (Save)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        switchTab("notes");
        openVaultDrawer();
        setTimeout(() => el.noteSearchInput.focus(), 60);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (state.activeTab === "settings" && state.appearanceDirty) {
          el.saveAppearanceBtn.click();
        } else if (state.activeTab === "notes") {
          scheduleSave();
          showToast("Saved to SQLite");
        }
      }
    });

    if (el.activeToolPill) {
      el.activeToolPill.addEventListener("click", () => setActiveTool("type"));
    }

    el.accToolBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveTool(btn.dataset.tool);
        closeContextMenu();
      });
    });

    el.colorDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        state.activeColor = dot.dataset.color;
        state.activeColorTag = dot.dataset.tag;
        el.colorDots.forEach((d) => d.classList.toggle("active", d === dot));
      });
    });

    el.sizeDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        state.activeStrokeSize = Number(dot.dataset.stroke) || 4;
        el.sizeDots.forEach((d) => d.classList.toggle("active", d === dot));
      });
    });

    el.applyNoteColorBtn.addEventListener("click", () => {
      if (!state.activeNoteId) return;
      state.canvasData.colorTag =
        state.canvasData.colorTag === state.activeColorTag ? "" : state.activeColorTag;
      applyNoteColorBadge();
      scheduleSave();
      closeContextMenu();
      showToast(state.canvasData.colorTag ? `Color-coded: ${state.canvasData.colorTag}` : "Note color code cleared");
    });

    el.addStickyBtn.addEventListener("click", () => {
      if (!state.activeNoteId) return;
      state.canvasData.stickies.push({
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        x: state.lastContextCanvasPos.x,
        y: state.lastContextCanvasPos.y,
        color: state.activeColorTag || "amber",
        text: ""
      });
      setActiveTool("type");
      renderStickyNotes();
      scheduleSave();
      closeContextMenu();
      showToast("Sticky note placed on notepad");
    });

    el.inkUndoBtn.addEventListener("click", () => {
      if (state.canvasData.shapes.length > 0 && state.activeTool !== "pen" && state.activeTool !== "highlighter") {
        state.canvasData.shapes.pop();
      } else if (state.canvasData.strokes.length > 0) {
        state.canvasData.strokes.pop();
      } else if (state.canvasData.shapes.length > 0) {
        state.canvasData.shapes.pop();
      } else {
        return;
      }
      redrawInkCanvas();
      scheduleSave();
      closeContextMenu();
    });

    el.inkClearBtn.addEventListener("click", () => {
      state.canvasData.strokes = [];
      state.canvasData.shapes = [];
      redrawInkCanvas();
      scheduleSave();
      closeContextMenu();
      showToast("Cleared ink & shapes");
    });

    setupInkPointerEvents();
    window.addEventListener("resize", syncInkCanvasSize);

    el.sidebarNewFolder.addEventListener("click", () => createFolderIn(null));

    el.noteSearchInput.addEventListener("input", () => {
      clearTimeout(el.noteSearchInput._t);
      el.noteSearchInput._t = setTimeout(() => loadVaultData(), 200);
    });

    // File Upload Triggers + Drag & Drop
    const triggerUpload = () => {
      el.universalFileInput.value = "";
      el.universalFileInput.click();
    };
    el.sidebarUploadBtn.addEventListener("click", triggerUpload);
    el.editorAttachBtn.addEventListener("click", triggerUpload);
    el.universalFileInput.addEventListener("change", (e) => uploadFiles(e.target.files));

    ["dragenter", "dragover"].forEach((evt) => {
      el.obsidianDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.obsidianDropzone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      el.obsidianDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.obsidianDropzone.classList.remove("drag-over");
      });
    });
    el.obsidianDropzone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files.length > 0) {
        uploadFiles(e.dataTransfer.files);
      }
    });

    // File Category Filters
    el.filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        state.activeFileFilter = chip.dataset.filter;
        el.filterChips.forEach((c) => c.classList.toggle("active", c === chip));
        renderVaultFiles();
      });
    });

    // Editor Input & Controls
    el.noteTitleInput.addEventListener("input", scheduleSave);
    el.noteFolderSelect.addEventListener("change", scheduleSave);
    el.noteContentInput.addEventListener("input", () => {
      autoSizeTextarea();
      const plain = getEditorPlainText();
      updateWordStats(plain);
      renderMarkdownPreview(plain);
      scheduleSave();
    });

    // Note Style Switcher (OneNote vs Microsoft Word) & Word Formatting Ribbon
    el.noteStyleBtns.forEach((btn) => {
      btn.addEventListener("click", () => setNoteStyle(btn.dataset.noteStyle, true));
    });

    if (el.wordRibbon) {
      el.wordRibbon.querySelectorAll("[data-cmd]").forEach((btn) => {
        btn.addEventListener("mousedown", (e) => e.preventDefault());
        btn.addEventListener("click", () => {
          el.noteContentInput.focus();
          document.execCommand(btn.dataset.cmd, false, null);
          scheduleSave();
        });
      });

      el.wordRibbon.querySelectorAll("[data-block]").forEach((btn) => {
        btn.addEventListener("mousedown", (e) => e.preventDefault());
        btn.addEventListener("click", () => {
          el.noteContentInput.focus();
          document.execCommand("formatBlock", false, btn.dataset.block);
          scheduleSave();
        });
      });
    }

    if (el.wordFontFamily) {
      el.wordFontFamily.addEventListener("change", () => {
        const fontMap = {
          sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif',
          serif: 'Georgia, "Iowan Old Style", serif',
          times: '"Times New Roman", Times, serif',
          mono: '"SF Mono", "JetBrains Mono", ui-monospace, monospace'
        };
        el.noteContentInput.style.fontFamily = fontMap[el.wordFontFamily.value] || fontMap.sans;
        el.noteContentInput.focus();
      });
    }

    if (el.wordFontSize) {
      el.wordFontSize.addEventListener("change", () => {
        el.noteContentInput.focus();
        document.execCommand("fontSize", false, el.wordFontSize.value);
        scheduleSave();
      });
    }

    if (el.wordTextColor) {
      el.wordTextColor.addEventListener("input", () => {
        el.noteContentInput.focus();
        document.execCommand("foreColor", false, el.wordTextColor.value);
        scheduleSave();
      });
    }

    if (el.wordInsertPhoto) {
      el.wordInsertPhoto.addEventListener("click", triggerUpload);
    }

    if (el.wordPaperToggle) {
      el.wordPaperToggle.addEventListener("click", () => {
        state.wordPaperLight = !state.wordPaperLight;
        el.obsidianDropzone.classList.toggle("word-paper-light", state.wordPaperLight);
        el.wordPaperToggle.classList.toggle("active", state.wordPaperLight);
      });
    }

    if (el.exportNoteBtn) {
      el.exportNoteBtn.addEventListener("click", () => {
        const title = (el.noteTitleInput.value || "Untitled Note").trim();
        const safeName = title.replace(/[^a-z0-9-_ ]/gi, "_").replace(/\s+/g, "-") || "note";
        const blob = new Blob([getEditorPlainText() || ""], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${safeName}.md`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(`Exported ${safeName}.md`);
      });
    }

    el.modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editorMode = btn.dataset.mode;
        el.modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        el.editorPanes.className = `onenote-panes mode-${state.editorMode}`;
      });
    });

    el.deleteNoteBtn.addEventListener("click", () => {
      if (!state.activeNoteId) return;
      promptDeleteNote(state.activeNoteId);
    });

    if (el.cancelDeleteNoteBtn) {
      el.cancelDeleteNoteBtn.addEventListener("click", closeDeleteNotePrompt);
    }
    if (el.confirmDeleteNoteBtn) {
      el.confirmDeleteNoteBtn.addEventListener("click", async () => {
        const targetId = pendingDeleteNoteId;
        if (el.deleteDontAskCheckbox && el.deleteDontAskCheckbox.checked) {
          try {
            localStorage.setItem(skipDeleteConfirmKey(), "1");
          } catch {
            // ignore
          }
        }
        closeDeleteNotePrompt();
        await executeDeleteNote(targetId);
      });
    }
    if (el.deleteNoteModal) {
      el.deleteNoteModal.addEventListener("click", (e) => {
        if (e.target === el.deleteNoteModal) closeDeleteNotePrompt();
      });
    }

    // Settings Controls (live preview + explicit Save Settings button)
    el.themeSwatches.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.draftAppearance.asciiTheme = btn.dataset.themeChoice;
        applyDraftAppearanceToUI(true);
      });
    });

    el.speedSlider.addEventListener("input", () => {
      state.draftAppearance.asciiSpeed = Number(el.speedSlider.value);
      applyDraftAppearanceToUI(true);
    });

    el.sizeSlider.addEventListener("input", () => {
      state.draftAppearance.asciiScale = Number(el.sizeSlider.value);
      applyDraftAppearanceToUI(true);
    });

    el.saveAppearanceBtn.addEventListener("click", async () => {
      el.saveAppearanceBtn.disabled = true;
      if (el.floatingSaveLabel) el.floatingSaveLabel.textContent = "Saving...";
      try {
        await updateSettings({ ...state.draftAppearance });
        state.appearanceDirty = false;
        el.saveAppearanceBtn.classList.add("is-saved");
        el.saveAppearanceBtn.classList.remove("hidden");
        if (el.floatingSaveLabel) el.floatingSaveLabel.textContent = "✓ Settings Saved";
        clearTimeout(el.saveAppearanceBtn._hideTimer);
        el.saveAppearanceBtn._hideTimer = setTimeout(() => {
          el.saveAppearanceBtn.classList.remove("is-saved");
          syncFloatingSaveVisibility();
        }, 2000);
      } finally {
        el.saveAppearanceBtn.disabled = false;
      }
    });

    if (el.asciiSearchInput) {
      el.asciiSearchInput.addEventListener("input", () => {
        state.asciiSearch = el.asciiSearchInput.value;
        renderTemplateGrid();
      });
    }

    if (el.asciiCatPills) {
      el.asciiCatPills.forEach((pill) => {
        pill.addEventListener("click", () => {
          state.asciiCategory = pill.dataset.asciiCat || "all";
          el.asciiCatPills.forEach((p) => p.classList.toggle("active", p === pill));
          renderTemplateGrid();
        });
      });
    }

    if (el.bloomSlider) {
      el.bloomSlider.value = String(state.asciiBloom);
      if (el.bloomValue) el.bloomValue.textContent = `${Math.round(state.asciiBloom * 100)}%`;
      el.bloomSlider.addEventListener("input", () => {
        state.asciiBloom = Number(el.bloomSlider.value);
        if (el.bloomValue) el.bloomValue.textContent = `${Math.round(state.asciiBloom * 100)}%`;
        try { localStorage.setItem("av_ascii_bloom", String(state.asciiBloom)); } catch {}
        if (state.engine && state.engine.setBloom) state.engine.setBloom(state.asciiBloom);
      });
    }

    if (el.toggleLivePreviewBtn) {
      el.toggleLivePreviewBtn.addEventListener("click", () => {
        state.settingsSplitPreview = !state.settingsSplitPreview;
        syncSettingsSplitPreview();
      });
    }

    if (el.settingsNameInput) {
      el.settingsNameInput.addEventListener("input", () => {
        const previewName = el.settingsNameInput.value.trim() || (state.user ? state.user.name : "guest");
        if (el.welcomePulseText) el.welcomePulseText.textContent = `welcome ${previewName}`;
      });
    }

    if (el.profileSettingsForm) {
      el.profileSettingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await updateSettings({
          name: el.settingsNameInput ? el.settingsNameInput.value : undefined
        });
      });
    }

    if (el.logoutBtn) {
      el.logoutBtn.addEventListener("click", async () => {
        await api("/api/auth/logout", { method: "POST" });
      });
    }

    el.mediaCloseBtn.addEventListener("click", () => el.mediaModal.classList.add("hidden"));
    el.mediaModal.addEventListener("click", (e) => {
      if (e.target === el.mediaModal) el.mediaModal.classList.add("hidden");
    });
  }

  // Bootstrap
  async function init() {
    state.engine = new window.Ascii3DEngine(el.asciiCanvas);
    if (window.MemoryCoreFUIEngine) {
      state.fuiEngine = new window.MemoryCoreFUIEngine(el.asciiCanvas);
    }
    state.engine.start();
    if (el.asciiStage && typeof ResizeObserver !== "undefined") {
      const stageObserver = new ResizeObserver(() => resizeActiveHomeEngine());
      stageObserver.observe(el.asciiStage);
    }
    if (el.constellationCanvas && window.ConstellationGraph) {
      state.graph = new window.ConstellationGraph(el.constellationCanvas, (noteId) => openNote(noteId));
    }
    if (window.QuickStickyController) {
      state.quickStickies = new window.QuickStickyController({
        api,
        getUser: () => state.user,
        showToast,
        escapeHtml,
        onPromoteToVault: async (title, content) => {
          await createNewNote(title, content || "");
          setNoteStyle("onenote", true);
          showToast(`Moved "${title}" into your permanent Vault!`);
        }
      });
    }
    if (window.StudyHallController) {
      state.studyHall = new window.StudyHallController({
        api,
        getNotes: () => state.notes,
        getActiveNoteId: () => state.activeNoteId,
        getUser: () => state.user,
        showToast,
        escapeHtml,
        attachmentUrl: attachmentFileUrl,
        onAttachmentUploaded: (att) => {
          state.attachments.unshift(att);
          renderVaultFiles();
        },
        onImportNote: async (title, content) => {
          await createNewNote(`${title} (Study Copy)`, content || "");
          setNoteStyle("onenote", true);
          showToast(`Saved "${title}" to your private vault!`);
        }
      });
    }
    renderFuiTemplateGrid();
    renderTemplateGrid();
    bindEvents();

    try {
      const status = await api("/api/auth/me");
      state.existingProfiles = status.existingProfiles || [];
      if (status.authenticated && status.user) {
        applyUser(status.user);
        await loadVaultData();
        const joinRoom = new URLSearchParams(window.location.search).get("joinRoom");
        if (joinRoom && state.studyHall) {
          switchTab("notes");
          setNoteStyle("studyhall", false);
          state.studyHall.open(joinRoom);
        }
      } else {
        applyUser(null);
        openAuthModal();
      }
    } catch (err) {
      showToast(`Startup error: ${err.message}`);
    }
  }

  init();
})();
