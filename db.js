// On-Device Mobile Storage Engine (IndexedDB + localStorage)
// Mirrors the ASCII Vault REST API surface so photos, videos, PDFs, notes,
// folders, ink/sticky canvases, and user profiles work 100% offline on mobile & Vercel.

(() => {
  const DB_NAME = "ascii_vault_mobile_v1";
  const DB_VERSION = 3;
  const SESSION_KEY = "av_mobile_session_user_id";

  let dbPromise = null;
  const objectUrlCache = new Map();

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("users")) db.createObjectStore("users", { keyPath: "id" });
        if (!db.objectStoreNames.contains("folders")) db.createObjectStore("folders", { keyPath: "id" });
        if (!db.objectStoreNames.contains("notes")) db.createObjectStore("notes", { keyPath: "id" });
        if (!db.objectStoreNames.contains("attachments")) db.createObjectStore("attachments", { keyPath: "id" });
        if (!db.objectStoreNames.contains("study_rooms")) db.createObjectStore("study_rooms", { keyPath: "id" });
        if (!db.objectStoreNames.contains("study_members")) db.createObjectStore("study_members", { keyPath: "key" });
        if (!db.objectStoreNames.contains("study_messages")) db.createObjectStore("study_messages", { keyPath: "id" });
        if (!db.objectStoreNames.contains("quick_stickies")) db.createObjectStore("quick_stickies", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function idbGetAll(storeName) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    }));
  }

  function idbGet(storeName, key) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    }));
  }

  function idbPut(storeName, value) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error);
    }));
  }

  function idbDelete(storeName, key) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const req = tx.objectStore(storeName).delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    }));
  }

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID().toLowerCase();
    return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
  }

  async function hashPin(pin) {
    const data = new TextEncoder().encode(`ascii-vault-mobile::${pin}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function classify(mimeType, filename) {
    const m = (mimeType || "").toLowerCase();
    const ext = (filename || "").split(".").pop().toLowerCase();
    if (m.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg", "heic", "avif"].includes(ext)) return "photo";
    if (m.startsWith("video/") || ["mp4", "mov", "webm", "m4v", "mkv"].includes(ext)) return "video";
    if (m === "application/pdf" || m.startsWith("text/") || ["pdf", "doc", "docx", "md", "txt", "csv", "json"].includes(ext)) return "document";
    return "file";
  }

  function publicUser(u) {
    return {
      id: u.id,
      name: u.name,
      email: u.email || null,
      hasPin: Boolean(u.pinHash),
      hasFaceId: Boolean(u.passkeyId),
      asciiTemplate: u.asciiTemplate || "seraphim",
      asciiTheme: u.asciiTheme || "realistic",
      asciiSpeed: u.asciiSpeed || 1.0,
      asciiScale: u.asciiScale || 1.0,
      createdAt: u.createdAt
    };
  }

  async function currentUser() {
    const uid = localStorage.getItem(SESSION_KEY);
    if (uid) {
      const found = await idbGet("users", uid);
      if (found) return found;
    }
    const all = await idbGetAll("users");
    if (all.length > 0) {
      localStorage.setItem(SESSION_KEY, all[0].id);
      return all[0];
    }
    // Open access: seed a clean passwordless local profile automatically
    const now = new Date().toISOString();
    const guest = {
      id: uuid(),
      name: "Guest",
      email: null,
      pinHash: null,
      passkeyId: null,
      asciiTemplate: "seraphim",
      asciiTheme: "realistic",
      asciiSpeed: 1.0,
      asciiScale: 1.0,
      createdAt: now
    };
    await idbPut("users", guest);
    await idbPut("notes", {
      id: uuid(),
      userId: guest.id,
      folderId: null,
      title: "Welcome to ASCII Vault",
      content: "# Welcome to ASCII Vault\n\nStart writing right away — no login required.\n\n- Switch between **OneNote**, **Word**, **Sticky**, and **Study Hall** above\n- Customize your **Display Name** and live themes in **Settings**\n\n#welcome",
      canvasJson: "{}",
      createdAt: now,
      updatedAt: now
    });
    localStorage.setItem(SESSION_KEY, guest.id);
    return guest;
  }

  async function getAttachmentBlobUrl(attId) {
    if (objectUrlCache.has(attId)) return objectUrlCache.get(attId);
    const rec = await idbGet("attachments", attId);
    if (!rec || !rec.blob) return "";
    const url = URL.createObjectURL(rec.blob);
    objectUrlCache.set(attId, url);
    return url;
  }

  async function localApi(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    const urlObj = new URL(path, "http://local.app");
    const pathname = urlObj.pathname;
    const parts = pathname.split("/").filter(Boolean);
    const bodyJson = typeof options.body === "string" ? JSON.parse(options.body) : null;

    // Open Access Profile Status (No login required)
    if (pathname === "/api/auth/me" && method === "GET") {
      const active = await currentUser();
      return {
        authenticated: true,
        user: publicUser(active),
        existingProfiles: []
      };
    }

    if (pathname === "/api/auth/register" && method === "POST") {
      const name = (bodyJson?.name || "").trim();
      const email = (bodyJson?.email || "").trim().toLowerCase() || null;
      const password = (bodyJson?.password || "").trim();
      if (!name) throw new Error("Please enter your name.");
      if (password.length < 4) throw new Error("Password must be at least 4 characters.");
      if (email && !email.includes("@")) throw new Error("Please enter a valid email address.");

      const users = await idbGetAll("users");
      if (users.some((u) => u.name.toLowerCase() === name.toLowerCase())) {
        throw new Error(`An account named '${name}' already exists.`);
      }
      if (email && users.some((u) => (u.email || "").toLowerCase() === email)) {
        throw new Error("An account with that email already exists.");
      }

      const now = new Date().toISOString();
      const user = {
        id: uuid(),
        name,
        email,
        pinHash: await hashPin(password),
        passkeyId: null,
        asciiTemplate: "seraphim",
        asciiTheme: "realistic",
        asciiSpeed: 1.0,
        asciiScale: 1.0,
        createdAt: now
      };
      await idbPut("users", user);
      await idbPut("notes", {
        id: uuid(),
        userId: user.id,
        folderId: null,
        title: "Welcome to ASCII Vault Mobile",
        content: `# Welcome, ${name}\n\nYour private, account-specific Markdown vault.\n\n- Only your account can view or edit these notes\n- Enable **Face ID / Touch ID** in Settings for instant biometric login\n- Tap **✧ Graph** to see your Star Constellation\n\n#welcome #private`,
        canvasJson: "{}",
        createdAt: now,
        updatedAt: now
      });
      localStorage.setItem(SESSION_KEY, user.id);
      return { authenticated: true, user: publicUser(user), existingProfiles: [] };
    }

    if (pathname === "/api/auth/login" && method === "POST") {
      const identifier = (bodyJson?.identifier || bodyJson?.name || "").trim();
      const password = (bodyJson?.password || bodyJson?.pin || "").trim();
      if (!identifier) throw new Error("Please enter your name or email.");

      const users = await idbGetAll("users");
      const user = users.find(
        (u) => u.name.toLowerCase() === identifier.toLowerCase() ||
               (u.email && u.email.toLowerCase() === identifier.toLowerCase())
      );
      if (!user) throw new Error("Invalid name/email or password.");
      if (user.pinHash) {
        if (!password || (await hashPin(password)) !== user.pinHash) {
          throw new Error("Invalid name/email or password.");
        }
      }
      localStorage.setItem(SESSION_KEY, user.id);
      return { authenticated: true, user: publicUser(user), existingProfiles: [] };
    }

    if (pathname === "/api/auth/faceid/login" && method === "POST") {
      const credId = (bodyJson?.credentialId || "").trim();
      const users = await idbGetAll("users");
      const user = users.find((u) => u.passkeyId && u.passkeyId === credId);
      if (!user) throw new Error("No account linked to this Face ID / Touch ID credential.");
      localStorage.setItem(SESSION_KEY, user.id);
      return { authenticated: true, user: publicUser(user), existingProfiles: [] };
    }

    if (pathname === "/api/auth/logout" && method === "POST") {
      localStorage.removeItem(SESSION_KEY);
      return { ok: true };
    }

    const user = await currentUser();
    if (!user) throw new Error("Authentication required");

    if (pathname === "/api/auth/faceid/register" && method === "POST") {
      const credId = (bodyJson?.credentialId || "").trim();
      if (!credId) throw new Error("Invalid Face ID credential.");
      user.passkeyId = credId;
      await idbPut("users", user);
      return publicUser(user);
    }

    // Settings
    if (pathname === "/api/settings" && method === "PUT") {
      if (bodyJson?.name && bodyJson.name.trim()) user.name = bodyJson.name.trim();
      if (bodyJson?.email !== undefined) {
        const em = (bodyJson.email || "").trim().toLowerCase();
        user.email = em || null;
      }
      if (bodyJson?.pin && bodyJson.pin.trim()) user.pinHash = await hashPin(bodyJson.pin.trim());
      if (bodyJson?.asciiTemplate) user.asciiTemplate = bodyJson.asciiTemplate;
      if (bodyJson?.asciiTheme) user.asciiTheme = bodyJson.asciiTheme;
      if (typeof bodyJson?.asciiSpeed === "number") user.asciiSpeed = bodyJson.asciiSpeed;
      if (typeof bodyJson?.asciiScale === "number") user.asciiScale = bodyJson.asciiScale;
      await idbPut("users", user);
      return publicUser(user);
    }

    // Folders
    if (pathname === "/api/folders" && method === "GET") {
      const all = await idbGetAll("folders");
      return all.filter((f) => f.userId === user.id).sort((a, b) => a.name.localeCompare(b.name));
    }
    if (pathname === "/api/folders" && method === "POST") {
      const folder = {
        id: uuid(),
        userId: user.id,
        name: (bodyJson?.name || "").trim(),
        parentId: bodyJson?.parentId || null,
        createdAt: new Date().toISOString()
      };
      if (!folder.name) throw new Error("Folder name cannot be empty.");
      await idbPut("folders", folder);
      return folder;
    }
    if (parts[0] === "api" && parts[1] === "folders" && parts[2] && method === "DELETE") {
      await idbDelete("folders", parts[2]);
      return { ok: true };
    }

    // Notes
    if (pathname === "/api/notes" && method === "GET") {
      const q = (urlObj.searchParams.get("q") || "").trim().toLowerCase();
      let notes = (await idbGetAll("notes")).filter((n) => n.userId === user.id);
      if (q) {
        notes = notes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
      }
      return notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    if (pathname === "/api/notes" && method === "POST") {
      const now = new Date().toISOString();
      const note = {
        id: uuid(),
        userId: user.id,
        folderId: bodyJson?.folderId || null,
        title: (bodyJson?.title || "").trim() || "Untitled Note",
        content: bodyJson?.content || "",
        canvasJson: "{}",
        createdAt: now,
        updatedAt: now
      };
      await idbPut("notes", note);
      return note;
    }
    if (parts[0] === "api" && parts[1] === "notes" && parts[2]) {
      const id = parts[2];
      if (method === "PUT") {
        const existing = await idbGet("notes", id);
        if (!existing || existing.userId !== user.id) throw new Error("Note not found");
        const updated = {
          ...existing,
          title: (bodyJson?.title || "").trim() || existing.title,
          content: bodyJson?.content !== undefined ? bodyJson.content : existing.content,
          canvasJson: bodyJson?.canvasJson !== undefined ? bodyJson.canvasJson : existing.canvasJson,
          folderId: bodyJson?.clearFolder ? null : (bodyJson?.folderId !== undefined ? bodyJson.folderId : existing.folderId),
          updatedAt: new Date().toISOString()
        };
        await idbPut("notes", updated);
        return updated;
      }
      if (method === "DELETE") {
        await idbDelete("notes", id);
        return { ok: true };
      }
    }

    // Attachments (real binary Blobs stored in IndexedDB)
    if (pathname === "/api/attachments" && method === "GET") {
      const all = (await idbGetAll("attachments")).filter((a) => a.userId === user.id);
      const mapped = await Promise.all(all.map(async (a) => {
        const blobUrl = await getAttachmentBlobUrl(a.id);
        return {
          id: a.id,
          userId: a.userId,
          noteId: a.noteId,
          originalName: a.originalName,
          storedName: a.originalName,
          mimeType: a.mimeType,
          category: a.category,
          sizeBytes: a.sizeBytes,
          createdAt: a.createdAt,
          blobUrl
        };
      }));
      return mapped.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    if (pathname === "/api/attachments" && method === "POST") {
      const file = options.body;
      const rawName = decodeURIComponent(options.headers?.["X-File-Name"] || file.name || "file.bin");
      const mimeType = options.headers?.["Content-Type"] || file.type || "application/octet-stream";
      const id = uuid();
      const rec = {
        id,
        userId: user.id,
        noteId: urlObj.searchParams.get("noteId") || null,
        originalName: rawName,
        mimeType,
        category: classify(mimeType, rawName),
        sizeBytes: file.size || 0,
        createdAt: new Date().toISOString(),
        blob: file
      };
      await idbPut("attachments", rec);
      const blobUrl = await getAttachmentBlobUrl(id);
      return { ...rec, blob: undefined, blobUrl };
    }
    if (parts[0] === "api" && parts[1] === "attachments" && parts[2] && method === "DELETE") {
      const id = parts[2];
      if (objectUrlCache.has(id)) {
        URL.revokeObjectURL(objectUrlCache.get(id));
        objectUrlCache.delete(id);
      }
      await idbDelete("attachments", id);
      return { ok: true };
    }

    // Study Hall (Teams / Slack Collaborative Rooms, Shared Whiteboard & Notes Presenter)
    const makeRoomCode = () => {
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let out = "STDY-";
      for (let i = 0; i < 4; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
      return out;
    };

    const upsertMember = async (roomId, targetUser, role = "member") => {
      const now = new Date().toISOString();
      const rec = {
        key: `${roomId}::${targetUser.id}`,
        roomId,
        userId: targetUser.id,
        displayName: targetUser.name,
        role,
        lastSeenAt: now
      };
      await idbPut("study_members", rec);
      return rec;
    };

    const addStudyMsg = async (roomId, author, body, sharedNoteTitle = null, sharedNoteContent = null) => {
      const now = new Date().toISOString();
      const msg = {
        id: uuid(),
        roomId,
        userId: author.id,
        authorName: author.name,
        body,
        sharedNoteTitle,
        sharedNoteContent,
        createdAt: now
      };
      await idbPut("study_messages", msg);
      const room = await idbGet("study_rooms", roomId);
      if (room) {
        room.updatedAt = now;
        await idbPut("study_rooms", room);
      }
      return msg;
    };

    const getRoomDetail = async (roomId) => {
      const room = await idbGet("study_rooms", roomId);
      if (!room) throw new Error("Study Hall room not found.");
      await upsertMember(roomId, user, room.hostUserId === user.id ? "host" : "member");
      const members = (await idbGetAll("study_members")).filter((m) => m.roomId === roomId);
      const messages = (await idbGetAll("study_messages"))
        .filter((m) => m.roomId === roomId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { room, members, messages };
    };

    if (pathname === "/api/study/rooms" && method === "GET") {
      const memberships = (await idbGetAll("study_members")).filter((m) => m.userId === user.id);
      const roomIds = new Set(memberships.map((m) => m.roomId));
      let rooms = (await idbGetAll("study_rooms")).filter((r) => roomIds.has(r.id));
      if (rooms.length === 0) {
        const now = new Date().toISOString();
        const starter = {
          id: uuid(),
          code: makeRoomCode(),
          name: "General Study Hall",
          hostUserId: user.id,
          whiteboardJson: JSON.stringify({ strokes: [], shapes: [], stickies: [] }),
          presentedNoteTitle: null,
          presentedNoteContent: null,
          presentedBy: null,
          updatedAt: now,
          createdAt: now
        };
        await idbPut("study_rooms", starter);
        await upsertMember(starter.id, user, "host");
        await addStudyMsg(starter.id, user, `Opened Study Hall #${starter.name}. Share invite code ${starter.code} with classmates to collaborate!`);
        rooms = [starter];
      }
      return rooms.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }

    if (pathname === "/api/study/rooms" && method === "POST") {
      const name = (bodyJson?.name || "").trim();
      if (!name) throw new Error("Study room name cannot be empty.");
      const now = new Date().toISOString();
      const room = {
        id: uuid(),
        code: makeRoomCode(),
        name,
        hostUserId: user.id,
        whiteboardJson: JSON.stringify({ strokes: [], shapes: [], stickies: [] }),
        presentedNoteTitle: null,
        presentedNoteContent: null,
        presentedBy: null,
        updatedAt: now,
        createdAt: now
      };
      await idbPut("study_rooms", room);
      await upsertMember(room.id, user, "host");
      await addStudyMsg(room.id, user, `Opened Study Hall #${name}. Share invite code ${room.code} with classmates to collaborate!`);
      return room;
    }

    if (pathname === "/api/study/rooms/join" && method === "POST") {
      const code = (bodyJson?.code || "").trim().toUpperCase();
      if (!code) throw new Error("Please enter an invite code.");
      const allRooms = await idbGetAll("study_rooms");
      let room = allRooms.find((r) => (r.code || "").toUpperCase() === code);
      if (!room) {
        const now = new Date().toISOString();
        room = {
          id: uuid(),
          code,
          name: `Study Room ${code}`,
          hostUserId: user.id,
          whiteboardJson: JSON.stringify({ strokes: [], shapes: [], stickies: [] }),
          presentedNoteTitle: null,
          presentedNoteContent: null,
          presentedBy: null,
          updatedAt: now,
          createdAt: now
        };
        await idbPut("study_rooms", room);
      }
      await upsertMember(room.id, user, room.hostUserId === user.id ? "host" : "member");
      await addStudyMsg(room.id, user, `${user.name} joined the Study Hall!`);
      return room;
    }

    if (parts.length === 4 && parts[0] === "api" && parts[1] === "study" && parts[2] === "rooms" && method === "GET") {
      return getRoomDetail(parts[3]);
    }

    if (parts.length === 5 && parts[0] === "api" && parts[1] === "study" && parts[2] === "rooms") {
      const roomId = parts[3];
      const action = parts[4];
      if (action === "invite" && method === "POST") {
        const classmate = (bodyJson?.classmate || "").trim();
        if (!classmate) throw new Error("Enter a classmate's name or email.");
        const allUsers = await idbGetAll("users");
        const found = allUsers.find(
          (u) => u.name.toLowerCase() === classmate.toLowerCase() ||
                 (u.email && u.email.toLowerCase() === classmate.toLowerCase())
        );
        if (found) {
          await upsertMember(roomId, found, "member");
          await addStudyMsg(roomId, user, `Invited ${found.name} directly to this Study Hall room.`);
        } else {
          const room = await idbGet("study_rooms", roomId);
          await upsertMember(roomId, { id: `guest-${uuid()}`, name: classmate }, "member");
          await addStudyMsg(roomId, user, `Invited ${classmate} — share invite code ${room?.code || ""} so they can join!`);
        }
        return getRoomDetail(roomId);
      }
      if (action === "whiteboard" && method === "PUT") {
        const room = await idbGet("study_rooms", roomId);
        if (!room) throw new Error("Study Hall room not found.");
        room.whiteboardJson = bodyJson?.whiteboardJson || "{}";
        room.updatedAt = new Date().toISOString();
        await idbPut("study_rooms", room);
        return room;
      }
      if (action === "present" && method === "PUT") {
        const room = await idbGet("study_rooms", roomId);
        if (!room) throw new Error("Study Hall room not found.");
        const cleanTitle = (bodyJson?.title || "").trim();
        room.presentedNoteTitle = cleanTitle || null;
        room.presentedNoteContent = cleanTitle ? (bodyJson?.content || "") : null;
        room.presentedBy = cleanTitle ? user.name : null;
        room.updatedAt = new Date().toISOString();
        await idbPut("study_rooms", room);
        if (cleanTitle) {
          await addStudyMsg(roomId, user, `Now presenting note on stage: ${cleanTitle}`, cleanTitle, bodyJson?.content || "");
        }
        return room;
      }
      if (action === "messages" && method === "POST") {
        const body = (bodyJson?.body || "").trim();
        if (!body && !bodyJson?.sharedNoteTitle) throw new Error("Message cannot be empty.");
        return addStudyMsg(roomId, user, body, bodyJson?.sharedNoteTitle || null, bodyJson?.sharedNoteContent || null);
      }
    }

    // Quick Sticky Notes (Native iOS-Style Temporary Scratchpad Cards)
    const validStickyColors = new Set(["yellow", "coral", "mint", "sky", "lavender", "slate"]);
    if (pathname === "/api/stickies") {
      if (method === "GET") {
        const all = (await idbGetAll("quick_stickies")).filter((s) => s.userId === user.id);
        return all.sort((a, b) => (Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))) || b.updatedAt.localeCompare(a.updatedAt));
      }
      if (method === "POST") {
        const now = new Date().toISOString();
        const sticky = {
          id: uuid(),
          userId: user.id,
          title: (bodyJson?.title || "").trim(),
          body: bodyJson?.body || "",
          color: validStickyColors.has(bodyJson?.color) ? bodyJson.color : "yellow",
          pinned: Boolean(bodyJson?.pinned),
          createdAt: now,
          updatedAt: now
        };
        await idbPut("quick_stickies", sticky);
        return sticky;
      }
      if (method === "DELETE") {
        const all = (await idbGetAll("quick_stickies")).filter((s) => s.userId === user.id && !s.pinned);
        await Promise.all(all.map((s) => idbDelete("quick_stickies", s.id)));
        return { ok: true };
      }
    }

    if (parts.length === 3 && parts[0] === "api" && parts[1] === "stickies") {
      const id = parts[2];
      const existing = await idbGet("quick_stickies", id);
      if (method === "PUT") {
        if (!existing || existing.userId !== user.id) throw new Error("Sticky note not found.");
        const updated = {
          ...existing,
          title: bodyJson?.title !== undefined ? bodyJson.title : existing.title,
          body: bodyJson?.body !== undefined ? bodyJson.body : existing.body,
          color: validStickyColors.has(bodyJson?.color) ? bodyJson.color : existing.color,
          pinned: bodyJson?.pinned !== undefined ? Boolean(bodyJson.pinned) : existing.pinned,
          updatedAt: new Date().toISOString()
        };
        await idbPut("quick_stickies", updated);
        return updated;
      }
      if (method === "DELETE") {
        if (existing && existing.userId === user.id) {
          await idbDelete("quick_stickies", id);
        }
        return { ok: true };
      }
    }

    throw new Error(`Unsupported route: ${method} ${pathname}`);
  }

  window.MobileVaultDB = {
    api: localApi,
    getAttachmentBlobUrl
  };
})();
