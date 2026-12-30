// Native iOS-Style Quick Sticky Notes Controller
// Lets users jot down temporary sticky messages, pin/recolor them, move to permanent Vault notes,
// or delete them anytime (individually with Undo or Clear All Temporary).

class QuickStickyController {
  constructor(opts) {
    this.api = opts.api;
    this.getUser = opts.getUser;
    this.onPromoteToVault = opts.onPromoteToVault;
    this.showToast = opts.showToast;
    this.escapeHtml = opts.escapeHtml;

    this.stickies = [];
    this.isOpen = false;
    this.composeColor = "yellow";
    this.filter = "all"; // "all" | "pinned" | "temp"
    this.saveTimers = new Map();
    this.lastDeleted = null;
    this.undoTimer = null;

    this.colors = [
      { id: "yellow", label: "Yellow", swatch: "#f7d454" },
      { id: "coral", label: "Coral", swatch: "#ff7e8b" },
      { id: "mint", label: "Mint", swatch: "#5ee6a8" },
      { id: "sky", label: "Sky", swatch: "#66c7ff" },
      { id: "lavender", label: "Lavender", swatch: "#b89bff" },
      { id: "slate", label: "Graphite", swatch: "#94a3b8" }
    ];

    this.el = {
      root: document.getElementById("quick-sticky-view"),
      composeForm: document.getElementById("qs-compose-form"),
      composeTitle: document.getElementById("qs-compose-title"),
      composeBody: document.getElementById("qs-compose-body"),
      composeColors: document.querySelectorAll("[data-qs-color]"),
      filterBtns: document.querySelectorAll("[data-qs-filter]"),
      clearTempBtn: document.getElementById("qs-clear-temp-btn"),
      countLabel: document.getElementById("qs-count-label"),
      pinnedSection: document.getElementById("qs-pinned-section"),
      pinnedGrid: document.getElementById("qs-pinned-grid"),
      tempSection: document.getElementById("qs-temp-section"),
      tempGrid: document.getElementById("qs-temp-grid"),
      emptyState: document.getElementById("qs-empty-state"),
      undoBar: document.getElementById("qs-undo-bar"),
      undoText: document.getElementById("qs-undo-text"),
      undoBtn: document.getElementById("qs-undo-btn")
    };

    this.bindEvents();
  }

  formatStamp(iso) {
    try {
      const d = new Date(iso);
      const now = new Date();
      const sameDay = d.toDateString() === now.toDateString();
      const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      return sameDay ? `Today, ${time}` : `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
    } catch {
      return "Just now";
    }
  }

  async open() {
    this.isOpen = true;
    if (this.el.root) this.el.root.classList.remove("hidden");
    if (!this.getUser()) return;
    await this.load();
    setTimeout(() => {
      if (this.el.composeBody) this.el.composeBody.focus();
    }, 40);
  }

  close() {
    this.isOpen = false;
    if (this.el.root) this.el.root.classList.add("hidden");
    this.hideUndo();
  }

  async load() {
    try {
      this.stickies = await this.api("/api/stickies");
      this.render();
    } catch (err) {
      this.showToast(err.message);
    }
  }

  scheduleUpdate(sticky) {
    const prev = this.saveTimers.get(sticky.id);
    if (prev) clearTimeout(prev);
    const timer = setTimeout(async () => {
      this.saveTimers.delete(sticky.id);
      try {
        const updated = await this.api(`/api/stickies/${sticky.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: sticky.title,
            body: sticky.body,
            color: sticky.color,
            pinned: sticky.pinned
          })
        });
        const idx = this.stickies.findIndex((s) => s.id === sticky.id);
        if (idx >= 0) this.stickies[idx] = updated;
      } catch (err) {
        this.showToast(err.message);
      }
    }, 320);
    this.saveTimers.set(sticky.id, timer);
  }

  showUndo(deletedSticky) {
    this.lastDeleted = deletedSticky;
    clearTimeout(this.undoTimer);
    if (this.el.undoText) {
      const label = deletedSticky.title ? `"${deletedSticky.title}"` : "Temporary sticky";
      this.el.undoText.textContent = `${label} deleted`;
    }
    if (this.el.undoBar) this.el.undoBar.classList.remove("hidden");
    this.undoTimer = setTimeout(() => this.hideUndo(), 6500);
  }

  hideUndo() {
    clearTimeout(this.undoTimer);
    this.lastDeleted = null;
    if (this.el.undoBar) this.el.undoBar.classList.add("hidden");
  }

  buildCard(sticky) {
    const card = document.createElement("article");
    card.className = `ios-sticky-card ${sticky.pinned ? "is-pinned" : ""}`;
    card.dataset.stickyTint = sticky.color || "yellow";

    const colorDots = this.colors
      .map(
        (c) =>
          `<button type="button" class="ios-sticky-dot ${c.id === sticky.color ? "active" : ""}" data-card-color="${c.id}" style="--dot:${c.swatch}" title="${c.label}"></button>`
      )
      .join("");

    card.innerHTML = `
      <div class="ios-sticky-top">
        <span class="ios-sticky-stamp">${this.escapeHtml(this.formatStamp(sticky.updatedAt || sticky.createdAt))}</span>
        <span class="ios-sticky-pill">${sticky.pinned ? "📌 Pinned" : "Temporary"}</span>
      </div>
      <input type="text" class="ios-sticky-title" placeholder="Title (optional)…" />
      <textarea class="ios-sticky-body" placeholder="Write a temporary message…" rows="4"></textarea>
      <div class="ios-sticky-footer">
        <div class="ios-sticky-colors">${colorDots}</div>
        <div class="ios-sticky-actions">
          <button type="button" class="ios-sticky-act" data-act="pin" title="${sticky.pinned ? "Unpin" : "Pin to Top"}">📌</button>
          <button type="button" class="ios-sticky-act" data-act="vault" title="Save as Permanent Vault Note">↗</button>
          <button type="button" class="ios-sticky-act danger" data-act="delete" title="Delete Sticky">🗑</button>
        </div>
      </div>
    `;

    const titleEl = card.querySelector(".ios-sticky-title");
    const bodyEl = card.querySelector(".ios-sticky-body");
    titleEl.value = sticky.title || "";
    bodyEl.value = sticky.body || "";

    const autoGrow = () => {
      bodyEl.style.height = "auto";
      bodyEl.style.height = `${Math.max(84, Math.min(260, bodyEl.scrollHeight))}px`;
    };
    requestAnimationFrame(autoGrow);

    titleEl.addEventListener("input", () => {
      sticky.title = titleEl.value;
      this.scheduleUpdate(sticky);
    });
    bodyEl.addEventListener("input", () => {
      sticky.body = bodyEl.value;
      autoGrow();
      this.scheduleUpdate(sticky);
    });

    card.querySelectorAll("[data-card-color]").forEach((dot) => {
      dot.addEventListener("click", () => {
        sticky.color = dot.dataset.cardColor;
        card.dataset.stickyTint = sticky.color;
        card.querySelectorAll("[data-card-color]").forEach((d) => d.classList.toggle("active", d === dot));
        this.scheduleUpdate(sticky);
      });
    });

    card.querySelector('[data-act="pin"]').addEventListener("click", async () => {
      sticky.pinned = !sticky.pinned;
      try {
        const updated = await this.api(`/api/stickies/${sticky.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pinned: sticky.pinned })
        });
        const idx = this.stickies.findIndex((s) => s.id === sticky.id);
        if (idx >= 0) this.stickies[idx] = updated;
        this.render();
      } catch (err) {
        this.showToast(err.message);
      }
    });

    card.querySelector('[data-act="vault"]').addEventListener("click", async () => {
      const title = (sticky.title || "").trim() || "Quick Sticky Note";
      const content = sticky.body || "";
      await this.onPromoteToVault(title, content);
      await this.deleteSticky(sticky, true);
    });

    card.querySelector('[data-act="delete"]').addEventListener("click", () => {
      this.deleteSticky(sticky, false);
    });

    return card;
  }

  async deleteSticky(sticky, silentUndo = false) {
    try {
      await this.api(`/api/stickies/${sticky.id}`, { method: "DELETE" });
      this.stickies = this.stickies.filter((s) => s.id !== sticky.id);
      this.render();
      if (!silentUndo) this.showUndo(sticky);
    } catch (err) {
      this.showToast(err.message);
    }
  }

  render() {
    const all = this.stickies || [];
    const pinned = all.filter((s) => s.pinned);
    const temp = all.filter((s) => !s.pinned);

    if (this.el.countLabel) {
      this.el.countLabel.textContent = `${all.length} sticky note${all.length === 1 ? "" : "s"} · ${temp.length} temporary`;
    }
    if (this.el.clearTempBtn) {
      this.el.clearTempBtn.disabled = temp.length === 0;
    }

    const showPinned = (this.filter === "all" || this.filter === "pinned") && pinned.length > 0;
    const showTemp = (this.filter === "all" || this.filter === "temp") && temp.length > 0;

    if (this.el.pinnedSection) this.el.pinnedSection.classList.toggle("hidden", !showPinned);
    if (this.el.tempSection) this.el.tempSection.classList.toggle("hidden", !showTemp);
    if (this.el.emptyState) this.el.emptyState.classList.toggle("hidden", showPinned || showTemp);

    if (this.el.pinnedGrid) {
      this.el.pinnedGrid.innerHTML = "";
      if (showPinned) pinned.forEach((s) => this.el.pinnedGrid.appendChild(this.buildCard(s)));
    }
    if (this.el.tempGrid) {
      this.el.tempGrid.innerHTML = "";
      if (showTemp) temp.forEach((s) => this.el.tempGrid.appendChild(this.buildCard(s)));
    }
  }

  bindEvents() {
    this.el.composeColors.forEach((dot) => {
      dot.addEventListener("click", () => {
        this.composeColor = dot.dataset.qsColor;
        this.el.composeColors.forEach((d) => d.classList.toggle("active", d === dot));
      });
    });

    this.el.filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this.filter = btn.dataset.qsFilter || "all";
        this.el.filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        this.render();
      });
    });

    if (this.el.composeForm) {
      this.el.composeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = (this.el.composeTitle?.value || "").trim();
        const body = (this.el.composeBody?.value || "").trim();
        if (!title && !body) {
          if (this.el.composeBody) this.el.composeBody.focus();
          return;
        }
        try {
          const created = await this.api("/api/stickies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, body, color: this.composeColor, pinned: false })
          });
          this.stickies.unshift(created);
          if (this.el.composeTitle) this.el.composeTitle.value = "";
          if (this.el.composeBody) this.el.composeBody.value = "";
          this.render();
          this.showToast("Temporary sticky note added");
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }

    if (this.el.composeBody) {
      this.el.composeBody.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          this.el.composeForm?.requestSubmit();
        }
      });
    }

    if (this.el.clearTempBtn) {
      this.el.clearTempBtn.addEventListener("click", async () => {
        const tempCount = this.stickies.filter((s) => !s.pinned).length;
        if (!tempCount) return;
        if (!confirm(`Delete all ${tempCount} temporary (unpinned) sticky notes?`)) return;
        try {
          await this.api("/api/stickies", { method: "DELETE" });
          this.stickies = this.stickies.filter((s) => s.pinned);
          this.render();
          this.showToast(`Cleared ${tempCount} temporary sticky note${tempCount === 1 ? "" : "s"}`);
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }

    if (this.el.undoBtn) {
      this.el.undoBtn.addEventListener("click", async () => {
        if (!this.lastDeleted) return;
        const restore = this.lastDeleted;
        this.hideUndo();
        try {
          const recreated = await this.api("/api/stickies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: restore.title,
              body: restore.body,
              color: restore.color,
              pinned: restore.pinned
            })
          });
          this.stickies.unshift(recreated);
          this.render();
          this.showToast("Sticky note restored");
        } catch (err) {
          this.showToast(err.message);
        }
      });
    }
  }
}

window.QuickStickyController = QuickStickyController;
