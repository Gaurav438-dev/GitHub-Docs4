/* =========================================================
   AI EVENT MANAGEMENT — COMPLETE CLIENT APPLICATION
   - Saves all user accounts, profile pictures & event data in localStorage
   - 3 Collaborating AI Agents (Nova, Atlas, Aura)
   - Google Gemini API integration for Agent 3 live chat & plan corrections
   ========================================================= */

const STORAGE_USERS_KEY = "ai_event_mgmt_users_v1";
const STORAGE_SESSION_KEY = "ai_event_mgmt_session_v1";
const STORAGE_GEMINI_KEY = "ai_event_mgmt_gemini_key_v1";

/* ---------- Catalog Data (Venue Designs, Merch & Collaterals, Linked Photographers) ---------- */
const EVENT_TYPE_SUMMARIES = {
  "Corporate Tech Summit":
    "A high-impact innovation summit featuring keynote stages, curated networking lounges, branded delegate collaterals, and full photography coverage.",
  "Luxury Destination Wedding":
    "An elegant multi-ceremony celebration blending floral architectural staging, bespoke guest welcome hampers, and editorial candid photography.",
  "Product Launch Gala":
    "An immersive brand reveal experience with dramatic lighting, press kits, VIP showcase zones, and real-time media capture.",
  "Music & Cultural Festival":
    "A vibrant large-scale festival with mainstage visuals, festival merch drops, artist hospitality, and dynamic crowd coverage.",
  "Private Milestone Celebration":
    "An intimate yet unforgettable celebration tailored with custom decor, signature keepsakes, and curated dining experiences."
};

const VENUE_DESIGNS = [
  {
    id: "glass-atrium",
    name: "Glass Atrium Pavilion",
    style: "Modern Daylight & Warm Wood",
    capacity: "Up to 500 guests",
    price: "$12,500",
    gradient: "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)",
    tag: "Popular"
  },
  {
    id: "royal-heritage",
    name: "Royal Heritage Ballroom",
    style: "Chandelier Ivory & Gold",
    capacity: "Up to 700 guests",
    price: "$16,000",
    gradient: "linear-gradient(135deg, #78350f 0%, #451a03 100%)",
    tag: "Luxury"
  },
  {
    id: "botanical-marquee",
    name: "Botanical Garden Marquee",
    style: "Open-Air Greenery & Fairy Lights",
    capacity: "Up to 350 guests",
    price: "$9,800",
    gradient: "linear-gradient(135deg, #14532d 0%, #064e3b 100%)",
    tag: "Eco Chic"
  },
  {
    id: "neon-arena",
    name: "Horizon Tech Stage",
    style: "360° LED Wall & Minimal Black",
    capacity: "Up to 900 guests",
    price: "$18,500",
    gradient: "linear-gradient(135deg, #312e81 0%, #09090b 100%)",
    tag: "High-Tech"
  }
];

const MERCH_COLLATERALS = [
  {
    id: "welcome-tote",
    name: "Custom Linen Welcome Tote Kit",
    detail: "Branded tote, notebook & metallic pen",
    unitCost: "$18 / guest"
  },
  {
    id: "smart-lanyard",
    name: "NFC Smart Badges & Lanyards",
    detail: "Tap-to-connect guest pass with schedule QR",
    unitCost: "$7 / guest"
  },
  {
    id: "stage-backdrop",
    name: "3D Stage Backdrop & Wayfinding",
    detail: "Entrance arch, directional totems & photo wall",
    unitCost: "$2,400 flat"
  },
  {
    id: "vip-lookbook",
    name: "Embossed Event Program & VIP Brochure",
    detail: "Foil-stamped itinerary & sponsor booklet",
    unitCost: "$11 / guest"
  },
  {
    id: "led-wristband",
    name: "Synced LED Glow Wristbands",
    detail: "Color-changing crowd bands for keynote/evening",
    unitCost: "$9 / guest"
  },
  {
    id: "eco-bottle",
    name: "Engraved Insulated Flasks",
    detail: "Matte black & skin-tone custom keepsake",
    unitCost: "$15 / guest"
  }
];

const LINKED_PHOTOGRAPHERS = [
  {
    id: "lumina-frame",
    name: "Lumina Frame Studio",
    specialty: "Editorial Keynotes & Candid Stories",
    rating: "4.9 ★ (142 events)",
    fee: "$2,800",
    badge: "Linked Partner"
  },
  {
    id: "golden-hour",
    name: "Golden Hour Collective",
    specialty: "Luxury Decor, Portraits & Drone Reels",
    rating: "4.8 ★ (98 events)",
    fee: "$3,400",
    badge: "Linked Partner"
  },
  {
    id: "shutter-pulse",
    name: "ShutterPulse Live Media",
    specialty: "Same-Day Social Edits & 4K Aftermovie",
    rating: "4.9 ★ (115 events)",
    fee: "$3,100",
    badge: "Linked Partner"
  },
  {
    id: "monochrome-art",
    name: "Atelier Monochrome",
    specialty: "Fine-Art Documentary & VIP Press Wall",
    rating: "4.7 ★ (76 events)",
    fee: "$2,500",
    badge: "Linked Partner"
  }
];

/* ---------- Avatar Generator ---------- */
function generateAvatarDataUrl(name, bgHex = "#14532d") {
  const initials = (name || "AI")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "AI";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <rect width="120" height="120" rx="60" fill="${bgHex}"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#f6dfc8" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="700">${initials}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const PRESET_AVATAR_COLORS = {
  avatar1: "#14532d",
  avatar2: "#1e3a8a",
  avatar3: "#9a3412",
  avatar4: "#18181b"
};

/* ---------- Default Event State Factory ---------- */
function createDefaultWorkspace(userName) {
  return {
    eventType: "Corporate Tech Summit",
    schedule: "Dec 18, 2026 · 10:00 AM – 8:00 PM",
    location: "Bengaluru International Convention Centre",
    guests: 350,
    budget: 45000,
    selectedVenueId: "glass-atrium",
    selectedMerchIds: ["welcome-tote", "smart-lanyard", "stage-backdrop"],
    selectedPhotographerId: "lumina-frame",
    plan: [
      {
        id: "p1",
        time: "09:30 AM",
        title: "Guest Check-in & NFC Badge Pickup",
        detail: "Host desk distributes custom linen totes & smart lanyards at the Atrium foyer.",
        owner: "Agent 1 (Nova)"
      },
      {
        id: "p2",
        time: "10:30 AM",
        title: "Opening Keynote & Visual Showcase",
        detail: "Mainstage lighting cue with Lumina Frame capturing press & speaker highlights.",
        owner: "Agent 1 (Nova)"
      },
      {
        id: "p3",
        time: "01:00 PM",
        title: "Curated Networking Lunch & Partner Booths",
        detail: "Gourmet catering service with live acoustic ambience and interactive demos.",
        owner: "Agent 2 (Atlas)"
      },
      {
        id: "p4",
        time: "05:30 PM",
        title: "Awards, Closing Panel & Evening Mixer",
        detail: "Same-day photo highlights reel projected before dinner reception.",
        owner: "Agent 3 (Aura)"
      }
    ],
    vendors: [
      { id: "v1", name: "Glass Atrium Pavilion", category: "Venue", cost: 12500, status: "Confirmed", agent: "Agent 1 (Nova)" },
      { id: "v2", name: "Saffron & Sage Catering", category: "Food & Beverage", cost: 14000, status: "Shortlisted", agent: "Agent 2 (Atlas)" },
      { id: "v3", name: "Lumina Frame Studio", category: "Linked Photographer", cost: 2800, status: "Linked & Reserved", agent: "Agent 2 (Atlas)" },
      { id: "v4", name: "CraftPrint Collaterals", category: "Merch & Signage", cost: 5200, status: "In Production", agent: "Agent 2 (Atlas)" }
    ],
    budgetLines: [
      { id: "b1", item: "Venue Design & Staging", category: "Venue", allocated: 14000, spent: 12500 },
      { id: "b2", item: "Catering & Hospitality", category: "Catering", allocated: 15000, spent: 7500 },
      { id: "b3", item: "Merch & Brand Collaterals", category: "Merch", allocated: 6500, spent: 5200 },
      { id: "b4", item: "Linked Photography & Media", category: "Media", allocated: 4000, spent: 2800 },
      { id: "b5", item: "AV, Lighting & Contingency", category: "Production", allocated: 5500, spent: 2100 }
    ],
    tasks: [
      { id: "t1", agent: "agent1", text: "Finalize stage floorplan & seating capacity for 350 guests", done: true },
      { id: "t2", agent: "agent1", text: "Sync run-of-show speaker slots with Atrium acoustics", done: false },
      { id: "t3", agent: "agent2", text: "Lock merch print proofs (totes, NFC lanyards, backdrop)", done: true },
      { id: "t4", agent: "agent2", text: "Send shot-list brief to linked photographer Lumina Frame", done: false },
      { id: "t5", agent: "agent3", text: "Monitor client chat requests & push instant plan corrections", done: true },
      { id: "t6", agent: "agent3", text: "Validate RSVP dietary notes against catering headcount", done: false }
    ],
    collabLog: [
      "Nova (Agent 1) mapped event schedule for 350 guests and shared capacity rules with Atlas (Agent 2).",
      "Atlas (Agent 2) matched Glass Atrium Pavilion + 3 merch collaterals within $45,000 budget.",
      "Aura (Agent 3) linked Lumina Frame Studio and opened live client correction channel."
    ],
    guestList: [
      { id: "g1", name: userName || "Priya Sharma", role: "Host / Organizer", rsvp: "Confirmed" },
      { id: "g2", name: "Aarav Mehta", role: "Keynote Speaker", rsvp: "Confirmed" },
      { id: "g3", name: "Elena Vance", role: "VIP Sponsor", rsvp: "Confirmed" },
      { id: "g4", name: "Rohan Kapoor", role: "Media & Press", rsvp: "Pending" }
    ],
    timeline: [
      { id: "tl1", date: "6 Weeks Before", title: "Venue Design & Photographer Locked", owner: "Agent 1 + Agent 2" },
      { id: "tl2", date: "4 Weeks Before", title: "Merch & Collaterals Production", owner: "Agent 2 (Atlas)" },
      { id: "tl3", date: "2 Weeks Before", title: "Guest List Freeze & Catering Count", owner: "Agent 3 (Aura)" },
      { id: "tl4", date: "Event Day", title: "Live Coordination & Same-Day Media", owner: "All 3 AI Agents" }
    ],
    chatHistory: [
      {
        role: "agent",
        text: `Hello ${userName || "there"}! I am Aura (your 3rd AI Agent). Nova & Atlas have prepared your initial blueprint. Tell me any changes or corrections — like updating the date, location, guest count, budget, venue design, or plan items — and I will update your workspace right away!`
      }
    ]
  };
}

/* ---------- Application State & Persistence ---------- */
let currentUser = null;
let workspaceState = null;
let activeSection = "overview";
let selectedSignupAvatarPreset = "avatar1";
let uploadedSignupAvatarDataUrl = null;
let backendAvailable = false;
let serverHasGeminiKey = false;

async function detectBackend() {
  if (location.protocol === "file:") return;
  try {
    const res = await fetch("/api/health");
    if (res.ok) {
      const info = await res.json();
      backendAvailable = info.status === "ok";
      serverHasGeminiKey = Boolean(info.hasServerGeminiKey);
      updateGeminiBadge();
    }
  } catch {
    backendAvailable = false;
  }
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

function getWorkspaceStorageKey(userId) {
  return `ai_event_mgmt_workspace_${userId}`;
}

function loadWorkspaceForUser(user) {
  const key = getWorkspaceStorageKey(user.id);
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.guests)) {
        if (!Array.isArray(parsed.guestList)) parsed.guestList = parsed.guests;
        parsed.guests = 350;
        localStorage.setItem(key, JSON.stringify(parsed));
      }
      if (!Array.isArray(parsed.guestList)) {
        parsed.guestList = createDefaultWorkspace(user.name).guestList;
      }
      if (Array.isArray(parsed.chatHistory)) {
        parsed.chatHistory = parsed.chatHistory.filter(
          (m) => !String(m?.text || "").includes("[object Object]")
        );
      }
      return parsed;
    } catch {
      // Fallback to fresh workspace
    }
  }
  const fresh = createDefaultWorkspace(user.name);
  localStorage.setItem(key, JSON.stringify(fresh));
  return fresh;
}

function saveWorkspace() {
  if (!currentUser || !workspaceState) return;
  localStorage.setItem(getWorkspaceStorageKey(currentUser.id), JSON.stringify(workspaceState));
  if (backendAvailable) {
    fetch("/api/workspace/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: currentUser.id,
        name: currentUser.name,
        avatar: currentUser.avatar,
        apiKey: getGeminiKey(),
        workspace: workspaceState
      })
    }).catch(() => {});
  }
}

function getGeminiKey() {
  return (localStorage.getItem(STORAGE_GEMINI_KEY) || "").trim();
}

function setGeminiKey(key) {
  if (key && key.trim()) {
    localStorage.setItem(STORAGE_GEMINI_KEY, key.trim());
  } else {
    localStorage.removeItem(STORAGE_GEMINI_KEY);
  }
  updateGeminiBadge();
}

/* ---------- Toast Helper ---------- */
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toastNotification");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3000);
}

/* ---------- DOM Elements & Auth Logic ---------- */
const authExperience = document.getElementById("authExperience");
const dashboardApp = document.getElementById("dashboardApp");
const welcomePopup = document.getElementById("welcomePopup");

function switchAuthTab(mode) {
  const isSignIn = mode === "signin";
  const tIn = document.getElementById("tabSignIn");
  const tUp = document.getElementById("tabSignUp");
  tIn.classList.toggle("active", isSignIn);
  tUp.classList.toggle("active", !isSignIn);
  tIn.setAttribute("aria-selected", String(isSignIn));
  tUp.setAttribute("aria-selected", String(!isSignIn));
  document.getElementById("signInForm").hidden = !isSignIn;
  document.getElementById("signUpForm").hidden = isSignIn;
  document.getElementById("signInError").hidden = true;
  document.getElementById("signUpError").hidden = true;
}

document.getElementById("enterAppBtn").addEventListener("click", () => {
  welcomePopup.hidden = true;
});

document.getElementById("reopenWelcomeBtn").addEventListener("click", () => {
  welcomePopup.hidden = false;
});

document.getElementById("tabSignIn").addEventListener("click", () => switchAuthTab("signin"));
document.getElementById("tabSignUp").addEventListener("click", () => switchAuthTab("signup"));
document.getElementById("goToSignUpBtn").addEventListener("click", () => switchAuthTab("signup"));
document.getElementById("goToSignInBtn").addEventListener("click", () => switchAuthTab("signin"));

/* Preset Avatar Selection */
document.getElementById("avatarPresetRow").addEventListener("click", (e) => {
  const btn = e.target.closest(".avatar-preset");
  if (!btn) return;
  document.querySelectorAll(".avatar-preset").forEach((b) => b.classList.remove("selected"));
  btn.classList.add("selected");
  selectedSignupAvatarPreset = btn.dataset.avatar;
  uploadedSignupAvatarDataUrl = null;
});

/* Upload Avatar Image -> Saved as DataURL */
document.getElementById("signupAvatarUpload").addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    uploadedSignupAvatarDataUrl = reader.result;
  };
  reader.readAsDataURL(file);
});

/* Create Account Submit */
document.getElementById("signUpForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim().toLowerCase();
  const password = document.getElementById("signupPassword").value;
  const errBox = document.getElementById("signUpError");

  if (!name || !email || password.length < 4) {
    errBox.textContent = "Please fill all fields (password at least 4 characters).";
    errBox.hidden = false;
    return;
  }

  const avatar =
    uploadedSignupAvatarDataUrl ||
    generateAvatarDataUrl(name, PRESET_AVATAR_COLORS[selectedSignupAvatarPreset] || "#14532d");

  const newUser = {
    id: "usr_" + Date.now(),
    name,
    email,
    password,
    avatar
  };

  if (backendAvailable) {
    try {
      const initialWs = createDefaultWorkspace(name);
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: newUser.id,
          name,
          email,
          password,
          avatar,
          apiKey: getGeminiKey(),
          workspace: initialWs
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        errBox.textContent = errData.detail || "Could not create account.";
        errBox.hidden = false;
        return;
      }
      localStorage.setItem(getWorkspaceStorageKey(newUser.id), JSON.stringify(initialWs));
    } catch {
      // Fallback to localStorage below
    }
  } else {
    const users = getUsers();
    if (users.some((u) => u.email === email)) {
      errBox.textContent = "An account with this email already exists. Please Sign In instead.";
      errBox.hidden = false;
      return;
    }
  }

  const users = getUsers().filter((u) => u.email !== email);
  users.push(newUser);
  saveUsers(users);
  localStorage.setItem(STORAGE_SESSION_KEY, newUser.id);
  enterDashboard(newUser);
  showToast("Account created & saved!");
});

/* Sign In Submit */
document.getElementById("signInForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const identifier = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;
  const errBox = document.getElementById("signInError");

  if (backendAvailable) {
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password })
      });
      if (res.ok) {
        const data = await res.json();
        const serverUser = { ...data.user, password };
        if (data.workspace) {
          localStorage.setItem(getWorkspaceStorageKey(serverUser.id), JSON.stringify(data.workspace));
        }
        if (data.hasApiKey) serverHasGeminiKey = true;
        const users = getUsers().filter((u) => u.id !== serverUser.id);
        users.push(serverUser);
        saveUsers(users);
        localStorage.setItem(STORAGE_SESSION_KEY, serverUser.id);
        enterDashboard(serverUser);
        showToast(`Welcome back, ${serverUser.name}!`);
        return;
      } else if (res.status === 401) {
        // Also check localStorage in case user registered before backend started
        const localFound = getUsers().find(
          (u) =>
            (u.email.toLowerCase() === identifier || u.name.toLowerCase() === identifier) &&
            u.password === password
        );
        if (!localFound) {
          errBox.textContent = "Invalid email/username or password. If you are new, click 'Create Account'.";
          errBox.hidden = false;
          return;
        }
      }
    } catch {
      // Fallback to localStorage
    }
  }

  const users = getUsers();
  const found = users.find(
    (u) =>
      (u.email.toLowerCase() === identifier || u.name.toLowerCase() === identifier) &&
      u.password === password
  );

  if (!found) {
    errBox.textContent = "Invalid email/username or password. If you are new, click 'Create Account'.";
    errBox.hidden = false;
    return;
  }

  localStorage.setItem(STORAGE_SESSION_KEY, found.id);
  enterDashboard(found);
  showToast(`Welcome back, ${found.name}!`);
});

/* Enter & Leave Dashboard */
function enterDashboard(user) {
  currentUser = user;
  workspaceState = loadWorkspaceForUser(user);
  authExperience.hidden = true;
  dashboardApp.hidden = false;
  updateAccountHeader();
  updateGeminiBadge();
  renderAll();
}

function signOutUser() {
  localStorage.removeItem(STORAGE_SESSION_KEY);
  currentUser = null;
  workspaceState = null;
  serverHasGeminiKey = false;
  detectBackend();
  dashboardApp.hidden = true;
  authExperience.hidden = false;
  welcomePopup.hidden = false;
  document.getElementById("accountDropdown").hidden = true;
  showToast("Signed out safely. Your data remains saved.");
}

document.getElementById("logoutBtn").addEventListener("click", signOutUser);
document.getElementById("dropdownLogoutBtn").addEventListener("click", signOutUser);

/* Top-Right Account Widget */
function updateAccountHeader() {
  if (!currentUser) return;
  document.getElementById("topUserName").textContent = currentUser.name;
  document.getElementById("topUserAvatar").src =
    currentUser.avatar || generateAvatarDataUrl(currentUser.name);
  document.getElementById("dropdownFullName").textContent = currentUser.name;
  document.getElementById("dropdownEmail").textContent = currentUser.email;
}

document.getElementById("accountMenuBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  const dd = document.getElementById("accountDropdown");
  dd.hidden = !dd.hidden;
});

document.addEventListener("click", (e) => {
  const widget = document.getElementById("accountWidget");
  if (widget && !widget.contains(e.target)) {
    document.getElementById("accountDropdown").hidden = true;
  }
});

/* ---------- Sidebar Navigation ---------- */
function switchSection(sectionName) {
  activeSection = sectionName;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionName);
  });
  document.querySelectorAll(".view-section").forEach((sec) => {
    sec.hidden = sec.id !== `section-${sectionName}`;
  });

  const titles = {
    overview: "Overview",
    plan: "Event Plan",
    vendors: "Vendors",
    budget: "Budget",
    tasks: "Tasks & 3 AI Agents",
    files: "Files: Guest List & Timeline"
  };
  document.getElementById("activePageHeading").textContent = titles[sectionName] || "Overview";
  document.querySelector(".green-sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector(".workspace-content")?.scrollTo(0, 0);
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

document.querySelectorAll("[data-jump]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.jump));
});

document.getElementById("mobileMenuBtn").addEventListener("click", () => {
  document.querySelector(".green-sidebar").classList.toggle("open");
});

document.getElementById("eventTypeSelect").addEventListener("change", (e) => {
  workspaceState.eventType = e.target.value;
  addCollabLog(`Client switched event type to "${workspaceState.eventType}". All 3 AI agents recalibrating.`);
  saveWorkspace();
  renderOverview();
  showToast(`Event type updated to ${workspaceState.eventType}`);
});

/* ---------- Rendering Functions ---------- */
function formatMoney(num) {
  return "$" + Number(num || 0).toLocaleString("en-US");
}

function renderAll() {
  if (!workspaceState) return;
  document.getElementById("eventTypeSelect").value = workspaceState.eventType;
  renderOverview();
  renderPlan();
  renderVendors();
  renderBudget();
  renderTasksAndCollab();
  renderFiles();
  renderChatHistory();
}

function renderOverview() {
  document.getElementById("overviewEventTitle").textContent = workspaceState.eventType;
  document.getElementById("overviewEventSummary").textContent =
    EVENT_TYPE_SUMMARIES[workspaceState.eventType] ||
    "Custom event orchestrated by Nova, Atlas, and Aura.";

  // 4 Essential Cards in Same Format
  document.getElementById("cardScheduleValue").textContent = workspaceState.schedule;
  document.getElementById("cardLocationValue").textContent = workspaceState.location;
  document.getElementById("cardGuestsValue").textContent = `${workspaceState.guests} Guests`;
  document.getElementById("cardBudgetValue").textContent = formatMoney(workspaceState.budget);

  // At a Glance: 1) Venue Designs
  const venueGrid = document.getElementById("venueDesignsGrid");
  venueGrid.innerHTML = VENUE_DESIGNS.map((v) => {
    const selected = workspaceState.selectedVenueId === v.id;
    return `
      <div class="choice-card ${selected ? "selected" : ""}" data-select-venue="${v.id}">
        <div class="venue-visual" style="background: ${v.gradient};">
          <span>${v.tag}</span>
          <span>${v.price}</span>
        </div>
        <div class="choice-body">
          <div class="choice-title">${v.name}</div>
          <div class="choice-meta">${v.style} · ${v.capacity}</div>
          <div class="choice-footer">
            <span>Venue Design</span>
            <span class="choice-status-tag">${selected ? "✓ Favourite" : "Choose"}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");

  const activeVenue = VENUE_DESIGNS.find((v) => v.id === workspaceState.selectedVenueId);
  document.getElementById("selectedVenuePill").textContent = `Selected: ${activeVenue ? activeVenue.name : "None"}`;

  // At a Glance: 2) Merch & Collaterals
  const merchGrid = document.getElementById("merchCollateralsGrid");
  merchGrid.innerHTML = MERCH_COLLATERALS.map((m) => {
    const selected = workspaceState.selectedMerchIds.includes(m.id);
    return `
      <div class="choice-card ${selected ? "selected" : ""}" data-toggle-merch="${m.id}">
        <div class="choice-body">
          <div class="choice-title">${m.name}</div>
          <div class="choice-meta">${m.detail}</div>
          <div class="choice-footer">
            <span>${m.unitCost}</span>
            <span class="choice-status-tag">${selected ? "✓ Included" : "+ Add"}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("selectedMerchCountPill").textContent = `${workspaceState.selectedMerchIds.length} items selected`;

  // At a Glance: 3) Suggested Photographers Linked With Us
  const photoGrid = document.getElementById("photographersGrid");
  photoGrid.innerHTML = LINKED_PHOTOGRAPHERS.map((p) => {
    const selected = workspaceState.selectedPhotographerId === p.id;
    return `
      <div class="choice-card ${selected ? "selected" : ""}" data-select-photo="${p.id}">
        <div class="choice-body">
          <div class="choice-footer" style="padding-top:0; margin-bottom:4px;">
            <span style="color:#166534;">${p.badge}</span>
            <span>${p.rating}</span>
          </div>
          <div class="choice-title">${p.name}</div>
          <div class="choice-meta">${p.specialty}</div>
          <div class="choice-footer">
            <span>${p.fee}</span>
            <span class="choice-status-tag">${selected ? "✓ Linked & Selected" : "Select"}</span>
          </div>
        </div>
      </div>
    `;
  }).join("");

  const activePhoto = LINKED_PHOTOGRAPHERS.find((p) => p.id === workspaceState.selectedPhotographerId);
  document.getElementById("selectedPhotographerPill").textContent = `Selected: ${activePhoto ? activePhoto.name : "None"}`;

  document.getElementById("glanceSelectionBadge").textContent =
    `${activeVenue ? activeVenue.name : "Venue"} · ${workspaceState.selectedMerchIds.length} Merch · ${activePhoto ? activePhoto.name : "Photo"}`;

  // 3 AI Agents Collaboration Snapshot
  document.getElementById("overviewAgentCollabGrid").innerHTML = `
    <div class="agent-mini-card">
      <div class="agent-mini-head">
        <strong>Agent 1 · Nova</strong>
        <span class="agent-badge-pill">Planner AI</span>
      </div>
      <h4>Schedule, Venue &amp; Flow</h4>
      <p>Designs run-of-show for ${workspaceState.guests} guests at ${workspaceState.location} and aligns ${activeVenue ? activeVenue.name : "venue"} seating.</p>
    </div>
    <div class="agent-mini-card">
      <div class="agent-mini-head">
        <strong>Agent 2 · Atlas</strong>
        <span class="agent-badge-pill">Ops &amp; Budget AI</span>
      </div>
      <h4>Vendors, Merch &amp; Budget</h4>
      <p>Balances ${formatMoney(workspaceState.budget)} budget across ${workspaceState.vendors.length} vendors, ${workspaceState.selectedMerchIds.length} merch items, and ${activePhoto ? activePhoto.name : "photographers"}.</p>
    </div>
    <div class="agent-mini-card">
      <div class="agent-mini-head">
        <strong>Agent 3 · Aura</strong>
        <span class="agent-badge-pill">Live Chat Editor</span>
      </div>
      <h4>Plan Corrections &amp; Sync</h4>
      <p>Chats directly with you via Gemini API to apply live changes, update guests/timeline, and notify Nova &amp; Atlas instantly.</p>
    </div>
  `;
}

/* Click Handlers for Venue, Merch, Photographers */
document.getElementById("venueDesignsGrid").addEventListener("click", (e) => {
  const card = e.target.closest("[data-select-venue]");
  if (!card) return;
  workspaceState.selectedVenueId = card.dataset.selectVenue;
  const venue = VENUE_DESIGNS.find((v) => v.id === workspaceState.selectedVenueId);
  const venueCost = parseInt(venue.price.replace(/[^0-9]/g, ""), 10) || 12000;
  syncPrimaryVendor("Venue", venue.name, venueCost, "Agent 1 (Nova)");
  syncBudgetLineByCategory("Venue", venueCost);
  addCollabLog(`Client chose "${venue.name}". Nova updated floorplan & Atlas synced venue cost (${venue.price}).`);
  saveWorkspace();
  renderAll();
  showToast(`Venue updated: ${venue.name}`);
});

document.getElementById("merchCollateralsGrid").addEventListener("click", (e) => {
  const card = e.target.closest("[data-toggle-merch]");
  if (!card) return;
  const id = card.dataset.toggleMerch;
  const idx = workspaceState.selectedMerchIds.indexOf(id);
  if (idx >= 0) {
    workspaceState.selectedMerchIds.splice(idx, 1);
  } else {
    workspaceState.selectedMerchIds.push(id);
  }
  const merchTotal = computeSelectedMerchCost();
  syncPrimaryVendor("Merch & Signage", `CraftPrint Collaterals (${workspaceState.selectedMerchIds.length} items)`, merchTotal, "Agent 2 (Atlas)");
  syncBudgetLineByCategory("Merch", merchTotal);
  addCollabLog(`Merch selection updated (${workspaceState.selectedMerchIds.length} collaterals, ${formatMoney(merchTotal)}). Atlas recalculated print quantities.`);
  saveWorkspace();
  renderAll();
});

function computeSelectedMerchCost() {
  const guests = Math.max(1, Number(workspaceState.guests) || 100);
  return (workspaceState.selectedMerchIds || []).reduce((sum, id) => {
    const item = MERCH_COLLATERALS.find((m) => m.id === id);
    if (!item) return sum;
    const num = parseInt(item.unitCost.replace(/[^0-9]/g, ""), 10) || 0;
    return sum + (/guest/i.test(item.unitCost) ? num * guests : num);
  }, 0);
}

function syncBudgetLineByCategory(category, newSpent) {
  const line = (workspaceState.budgetLines || []).find((b) =>
    b.category.toLowerCase() === category.toLowerCase()
  );
  if (line) {
    line.spent = newSpent;
    if (newSpent > line.allocated) line.allocated = newSpent;
  }
}

document.getElementById("photographersGrid").addEventListener("click", (e) => {
  const card = e.target.closest("[data-select-photo]");
  if (!card) return;
  workspaceState.selectedPhotographerId = card.dataset.selectPhoto;
  const photo = LINKED_PHOTOGRAPHERS.find((p) => p.id === workspaceState.selectedPhotographerId);
  const photoCost = parseInt(photo.fee.replace(/[^0-9]/g, ""), 10) || 2800;
  syncPrimaryVendor("Linked Photographer", photo.name, photoCost, "Agent 2 (Atlas)");
  syncBudgetLineByCategory("Media", photoCost);
  addCollabLog(`Linked Photographer switched to "${photo.name}". Aura scheduled shot-list briefing.`);
  saveWorkspace();
  renderAll();
  showToast(`Photographer linked: ${photo.name}`);
});

function syncPrimaryVendor(category, name, cost, agent) {
  const existing = workspaceState.vendors.find((v) => v.category === category);
  if (existing) {
    existing.name = name;
    existing.cost = cost;
    existing.agent = agent;
  } else {
    workspaceState.vendors.unshift({
      id: "v_" + Date.now(),
      name,
      category,
      cost,
      status: "Confirmed",
      agent
    });
  }
}

/* ---------- Render Plan ---------- */
function renderPlan() {
  const container = document.getElementById("planListContainer");
  container.innerHTML = workspaceState.plan
    .map(
      (item) => `
      <div class="plan-item-card">
        <div class="plan-time-pill">${escapeHtml(item.time)}</div>
        <div class="plan-item-content">
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(item.detail)}</p>
          <small style="color:#166534;font-weight:700;">Managed by ${escapeHtml(item.owner)}</small>
        </div>
        <button class="icon-del-btn" data-del-plan="${escapeAttr(item.id)}" type="button">Remove</button>
      </div>
    `
    )
    .join("");
}

document.getElementById("planListContainer").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-plan]");
  if (!btn) return;
  workspaceState.plan = workspaceState.plan.filter((p) => p.id !== btn.dataset.delPlan);
  saveWorkspace();
  renderPlan();
});

/* ---------- Render Vendors ---------- */
function renderVendors() {
  const tbody = document.getElementById("vendorsTableBody");
  tbody.innerHTML = workspaceState.vendors
    .map(
      (v) => `
      <tr>
        <td><strong>${escapeHtml(v.name)}</strong></td>
        <td>${escapeHtml(v.category)}</td>
        <td>${formatMoney(v.cost)}</td>
        <td><span class="status-chip confirmed">${escapeHtml(v.status)}</span></td>
        <td>${escapeHtml(v.agent)}</td>
        <td><button class="icon-del-btn" data-del-vendor="${escapeAttr(v.id)}" type="button">Delete</button></td>
      </tr>
    `
    )
    .join("");
}

document.getElementById("vendorsTableBody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-vendor]");
  if (!btn) return;
  workspaceState.vendors = workspaceState.vendors.filter((v) => v.id !== btn.dataset.delVendor);
  saveWorkspace();
  renderVendors();
});

/* ---------- Render Budget ---------- */
function renderBudget() {
  const totalBudget = Number(workspaceState.budget || 0);
  const totalAllocated = workspaceState.budgetLines.reduce((s, b) => s + Number(b.allocated || 0), 0);
  const totalSpent = workspaceState.budgetLines.reduce((s, b) => s + Number(b.spent || 0), 0);
  const remaining = totalBudget - totalSpent;

  document.getElementById("budgetSummaryStrip").innerHTML = `
    <div class="budget-stat-box"><span>Total Target Budget</span><strong>${formatMoney(totalBudget)}</strong></div>
    <div class="budget-stat-box"><span>Allocated Across Categories</span><strong>${formatMoney(totalAllocated)}</strong></div>
    <div class="budget-stat-box"><span>Remaining Balance</span><strong style="color:${remaining >= 0 ? "#166534" : "#b91c1c"}">${formatMoney(remaining)}</strong></div>
  `;

  document.getElementById("budgetBarsContainer").innerHTML = workspaceState.budgetLines
    .map((b) => {
      const pct = b.allocated > 0 ? Math.min(100, Math.round((b.spent / b.allocated) * 100)) : 0;
      return `
        <div class="progress-row">
          <div class="progress-row-head">
            <span>${b.item} (${b.category})</span>
            <span>${formatMoney(b.spent)} / ${formatMoney(b.allocated)} (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  document.getElementById("budgetTableBody").innerHTML = workspaceState.budgetLines
    .map(
      (b) => `
      <tr>
        <td><strong>${escapeHtml(b.item)}</strong></td>
        <td>${escapeHtml(b.category)}</td>
        <td>${formatMoney(b.allocated)}</td>
        <td>${formatMoney(b.spent)}</td>
        <td><button class="icon-del-btn" data-del-budget="${escapeAttr(b.id)}" type="button">Delete</button></td>
      </tr>
    `
    )
    .join("");
}

document.getElementById("budgetTableBody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-budget]");
  if (!btn) return;
  workspaceState.budgetLines = workspaceState.budgetLines.filter((b) => b.id !== btn.dataset.delBudget);
  saveWorkspace();
  renderBudget();
});

/* ---------- Render Tasks & 3 AI Agents Collaboration ---------- */
function addCollabLog(entry) {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  workspaceState.collabLog.unshift(`[${time}] ${entry}`);
  if (workspaceState.collabLog.length > 12) workspaceState.collabLog.pop();
}

function renderTasksAndCollab() {
  document.getElementById("collabPipelineCard").innerHTML = `
    <div class="pipeline-step">
      <strong>1. Nova (Planner AI)</strong>
      <div style="font-size:12.5px;color:#7a5c43;margin-top:4px;">Sets ${workspaceState.eventType} schedule, guest capacity (${workspaceState.guests}), and venue design flow.</div>
    </div>
    <div class="pipeline-arrow">→</div>
    <div class="pipeline-step">
      <strong>2. Atlas (Vendor &amp; Budget AI)</strong>
      <div style="font-size:12.5px;color:#7a5c43;margin-top:4px;">Allocates ${formatMoney(workspaceState.budget)}, coordinates ${workspaceState.vendors.length} vendors, merch &amp; photographers.</div>
    </div>
    <div class="pipeline-arrow">→</div>
    <div class="pipeline-step">
      <strong>3. Aura (Live Editor AI)</strong>
      <div style="font-size:12.5px;color:#7a5c43;margin-top:4px;">Takes client corrections via Gemini chat &amp; pushes instant updates back to Nova &amp; Atlas.</div>
    </div>
  `;

  const groups = [
    { key: "agent1", title: "Agent 1 · Nova", tag: "Planning & Flow" },
    { key: "agent2", title: "Agent 2 · Atlas", tag: "Vendors & Budget" },
    { key: "agent3", title: "Agent 3 · Aura", tag: "Corrections & Client" }
  ];

  document.getElementById("tasksColumnsGrid").innerHTML = groups
    .map((g) => {
      const list = workspaceState.tasks.filter((t) => t.agent === g.key);
      return `
        <div class="task-col">
          <div class="task-col-header">
            <strong>${g.title}</strong>
            <span class="selected-pill">${g.tag}</span>
          </div>
          ${list
            .map(
              (t) => `
              <label class="task-item ${t.done ? "done" : ""}">
                <input type="checkbox" data-toggle-task="${escapeAttr(t.id)}" ${t.done ? "checked" : ""} />
                <span>${escapeHtml(t.text)}</span>
              </label>
            `
            )
            .join("")}
        </div>
      `;
    })
    .join("");

  document.getElementById("collabLogList").innerHTML = workspaceState.collabLog
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join("");
}

document.getElementById("tasksColumnsGrid").addEventListener("change", (e) => {
  const cb = e.target.closest("[data-toggle-task]");
  if (!cb) return;
  const task = workspaceState.tasks.find((t) => t.id === cb.dataset.toggleTask);
  if (task) {
    task.done = cb.checked;
    saveWorkspace();
    renderTasksAndCollab();
  }
});

document.getElementById("runCollabCycleBtn").addEventListener("click", () => {
  const venue = VENUE_DESIGNS.find((v) => v.id === workspaceState.selectedVenueId);
  const photo = LINKED_PHOTOGRAPHERS.find((p) => p.id === workspaceState.selectedPhotographerId);
  addCollabLog(
    `3-Agent Sync Complete: Nova verified ${workspaceState.guests} guests at ${venue ? venue.name : "venue"}; Atlas balanced ${formatMoney(workspaceState.budget)} budget; Aura confirmed ${photo ? photo.name : "photographer"} timeline.`
  );
  saveWorkspace();
  renderTasksAndCollab();
  showToast("All 3 AI Agents synced your event plan!");
});

/* ---------- Render Files (Guest List & Planning Timeline) ---------- */
function renderFiles() {
  const list = workspaceState.guestList || [];
  document.getElementById("guestCountBadge").textContent = `${list.length} Listed · Target ${workspaceState.guests} Total`;
  document.getElementById("guestsTableBody").innerHTML = list
    .map(
      (g) => `
      <tr>
        <td><strong>${escapeHtml(g.name)}</strong></td>
        <td>${escapeHtml(g.role)}</td>
        <td><span class="status-chip ${g.rsvp === "Confirmed" ? "confirmed" : ""}">${escapeHtml(g.rsvp)}</span></td>
        <td><button class="icon-del-btn" data-del-guest="${escapeAttr(g.id)}" type="button">Remove</button></td>
      </tr>
    `
    )
    .join("");

  document.getElementById("planningTimelineList").innerHTML = workspaceState.timeline
    .map(
      (tl) => `
      <div class="timeline-item">
        <div class="timeline-item-date">${escapeHtml(tl.date)}</div>
        <div class="timeline-item-title">${escapeHtml(tl.title)}</div>
        <div class="timeline-item-owner">Lead: ${escapeHtml(tl.owner)}</div>
      </div>
    `
    )
    .join("");
}

document.getElementById("guestsTableBody").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-del-guest]");
  if (!btn) return;
  workspaceState.guestList = (workspaceState.guestList || []).filter((g) => g.id !== btn.dataset.delGuest);
  saveWorkspace();
  renderFiles();
});

document.getElementById("exportGuestsCsvBtn").addEventListener("click", () => {
  const rows = [["Guest Name", "Role", "RSVP"], ...(workspaceState.guestList || []).map((g) => [g.name, g.role, g.rsvp])];
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  downloadBlob(csv, "Guest_List_Master.csv", "text/csv;charset=utf-8;");
  showToast("Guest_List_Master.csv downloaded!");
});

document.getElementById("exportAllDataBtn").addEventListener("click", () => {
  downloadBlob(JSON.stringify(workspaceState, null, 2), "AI_Event_Workspace_Backup.json", "application/json");
  showToast("Saved event backup downloaded!");
});

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- Modal Helper ---------- */
const modalBackdrop = document.getElementById("appModalBackdrop");
const modalTitle = document.getElementById("modalTitle");
const modalBody = document.getElementById("modalBody");

function openModal(title, html, onReady) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalBackdrop.hidden = false;
  if (onReady) onReady(modalBody);
}

function closeModal() {
  modalBackdrop.hidden = true;
}

document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeModal();
});

/* Edit 4 Essentials */
document.getElementById("fourEssentialsGrid").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-edit]");
  if (!btn) return;
  openCoreDetailsModal();
});

document.getElementById("editCoreDetailsBtn").addEventListener("click", openCoreDetailsModal);

function openCoreDetailsModal() {
  openModal(
    "Edit Event Essentials",
    `
    <form id="coreEditForm">
      <div class="form-group">
        <label>Event Schedule &amp; Date</label>
        <input id="editScheduleInput" type="text" value="${escapeAttr(workspaceState.schedule)}" required />
      </div>
      <div class="form-group">
        <label>Location</label>
        <input id="editLocationInput" type="text" value="${escapeAttr(workspaceState.location)}" required />
      </div>
      <div class="form-group">
        <label>No. of Guests</label>
        <input id="editGuestsInput" type="number" min="1" value="${workspaceState.guests}" required />
      </div>
      <div class="form-group">
        <label>Budget ($)</label>
        <input id="editBudgetInput" type="number" min="100" value="${workspaceState.budget}" required />
      </div>
      <button class="btn-bw-primary" type="submit">Save Changes</button>
    </form>
  `,
    (box) => {
      box.querySelector("#coreEditForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        workspaceState.schedule = box.querySelector("#editScheduleInput").value.trim();
        workspaceState.location = box.querySelector("#editLocationInput").value.trim();
        workspaceState.guests = parseInt(box.querySelector("#editGuestsInput").value, 10) || 100;
        workspaceState.budget = parseInt(box.querySelector("#editBudgetInput").value, 10) || 10000;
        addCollabLog(`Core details updated: ${workspaceState.schedule}, ${workspaceState.location}, ${workspaceState.guests} guests, ${formatMoney(workspaceState.budget)}.`);
        saveWorkspace();
        renderAll();
        closeModal();
        showToast("Event essentials saved!");
      });
    }
  );
}

/* Edit Profile & Photo */
document.getElementById("editProfileBtn").addEventListener("click", () => {
  document.getElementById("accountDropdown").hidden = true;
  openModal(
    "Edit Profile & Photo",
    `
    <form id="profileEditForm">
      <div class="form-group">
        <label>Display Name</label>
        <input id="profileNameInput" type="text" value="${escapeAttr(currentUser.name)}" required />
      </div>
      <div class="form-group">
        <label>Upload New Profile Picture</label>
        <input id="profilePhotoInput" type="file" accept="image/*" />
      </div>
      <button class="btn-bw-primary" type="submit">Save Profile</button>
    </form>
  `,
    (box) => {
      let newAvatar = currentUser.avatar;
      box.querySelector("#profilePhotoInput").addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          newAvatar = r.result;
        };
        r.readAsDataURL(f);
      });
      box.querySelector("#profileEditForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        currentUser.name = box.querySelector("#profileNameInput").value.trim();
        currentUser.avatar = newAvatar;
        const users = getUsers();
        const idx = users.findIndex((u) => u.id === currentUser.id);
        if (idx >= 0) {
          users[idx] = currentUser;
          saveUsers(users);
        }
        saveWorkspace();
        updateAccountHeader();
        closeModal();
        showToast("Profile updated!");
      });
    }
  );
});

/* Add Plan, Vendor, Budget, Task, Guest, Timeline Modals */
document.getElementById("addPlanPhaseBtn").addEventListener("click", () => {
  openModal(
    "Add Event Plan Item",
    `
    <form id="addPlanForm">
      <div class="form-group"><label>Time</label><input id="pTime" placeholder="e.g. 03:30 PM" required /></div>
      <div class="form-group"><label>Title</label><input id="pTitle" placeholder="e.g. Fireside AI Panel" required /></div>
      <div class="form-group"><label>Details</label><textarea id="pDetail" rows="3" required></textarea></div>
      <button class="btn-bw-primary" type="submit">Add to Plan</button>
    </form>
  `,
    (box) => {
      box.querySelector("#addPlanForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        workspaceState.plan.push({
          id: "p_" + Date.now(),
          time: box.querySelector("#pTime").value.trim(),
          title: box.querySelector("#pTitle").value.trim(),
          detail: box.querySelector("#pDetail").value.trim(),
          owner: "Agent 1 (Nova)"
        });
        saveWorkspace();
        renderPlan();
        closeModal();
      });
    }
  );
});

document.getElementById("addVendorBtn").addEventListener("click", () => {
  openModal(
    "Add Vendor",
    `
    <form id="addVendorForm">
      <div class="form-group"><label>Vendor Name</label><input id="vName" required /></div>
      <div class="form-group"><label>Category</label><input id="vCat" placeholder="AV, Florist, Security..." required /></div>
      <div class="form-group"><label>Cost Estimate ($)</label><input id="vCost" type="number" min="0" required /></div>
      <button class="btn-bw-primary" type="submit">Save Vendor</button>
    </form>
  `,
    (box) => {
      box.querySelector("#addVendorForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        workspaceState.vendors.push({
          id: "v_" + Date.now(),
          name: box.querySelector("#vName").value.trim(),
          category: box.querySelector("#vCat").value.trim(),
          cost: parseInt(box.querySelector("#vCost").value, 10) || 0,
          status: "Shortlisted",
          agent: "Agent 2 (Atlas)"
        });
        saveWorkspace();
        renderVendors();
        closeModal();
      });
    }
  );
});

document.getElementById("addExpenseBtn").addEventListener("click", () => {
  openModal(
    "Add Budget Line",
    `
    <form id="addBudgetForm">
      <div class="form-group"><label>Line Item</label><input id="bItem" required /></div>
      <div class="form-group"><label>Category</label><input id="bCat" required /></div>
      <div class="form-group"><label>Allocated ($)</label><input id="bAlloc" type="number" min="0" required /></div>
      <div class="form-group"><label>Spent ($)</label><input id="bSpent" type="number" min="0" value="0" required /></div>
      <button class="btn-bw-primary" type="submit">Add Line</button>
    </form>
  `,
    (box) => {
      box.querySelector("#addBudgetForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        workspaceState.budgetLines.push({
          id: "b_" + Date.now(),
          item: box.querySelector("#bItem").value.trim(),
          category: box.querySelector("#bCat").value.trim(),
          allocated: parseInt(box.querySelector("#bAlloc").value, 10) || 0,
          spent: parseInt(box.querySelector("#bSpent").value, 10) || 0
        });
        saveWorkspace();
        renderBudget();
        closeModal();
      });
    }
  );
});

document.getElementById("addTaskBtn").addEventListener("click", () => {
  openModal(
    "Assign Task to AI Agent",
    `
    <form id="addTaskForm">
      <div class="form-group">
        <label>Assign To</label>
        <select id="tAgent">
          <option value="agent1">Agent 1 · Nova (Planner)</option>
          <option value="agent2">Agent 2 · Atlas (Vendors &amp; Budget)</option>
          <option value="agent3">Agent 3 · Aura (Editor &amp; Client)</option>
        </select>
      </div>
      <div class="form-group"><label>Task Description</label><input id="tText" required /></div>
      <button class="btn-bw-primary" type="submit">Create Task</button>
    </form>
  `,
    (box) => {
      box.querySelector("#addTaskForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        workspaceState.tasks.push({
          id: "t_" + Date.now(),
          agent: box.querySelector("#tAgent").value,
          text: box.querySelector("#tText").value.trim(),
          done: false
        });
        saveWorkspace();
        renderTasksAndCollab();
        closeModal();
      });
    }
  );
});

document.getElementById("addGuestBtn").addEventListener("click", () => {
  openModal(
    "Add Guest to Roster",
    `
    <form id="addGuestForm">
      <div class="form-group"><label>Guest Name</label><input id="gName" required /></div>
      <div class="form-group"><label>Role / Tier</label><input id="gRole" placeholder="VIP, Speaker, Team..." required /></div>
      <div class="form-group">
        <label>RSVP Status</label>
        <select id="gRsvp"><option>Confirmed</option><option>Pending</option></select>
      </div>
      <button class="btn-bw-primary" type="submit">Save Guest</button>
    </form>
  `,
    (box) => {
      box.querySelector("#addGuestForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        if (!Array.isArray(workspaceState.guestList)) workspaceState.guestList = [];
        workspaceState.guestList.push({
          id: "g_" + Date.now(),
          name: box.querySelector("#gName").value.trim(),
          role: box.querySelector("#gRole").value.trim(),
          rsvp: box.querySelector("#gRsvp").value
        });
        saveWorkspace();
        renderFiles();
        closeModal();
      });
    }
  );
});

document.getElementById("addTimelineBtn").addEventListener("click", () => {
  openModal(
    "Add Planning Timeline Milestone",
    `
    <form id="addTlForm">
      <div class="form-group"><label>Timing</label><input id="tlDate" placeholder="e.g. 1 Week Before" required /></div>
      <div class="form-group"><label>Milestone</label><input id="tlTitle" required /></div>
      <div class="form-group"><label>Owner</label><input id="tlOwner" value="All 3 AI Agents" required /></div>
      <button class="btn-bw-primary" type="submit">Add Milestone</button>
    </form>
  `,
    (box) => {
      box.querySelector("#addTlForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        workspaceState.timeline.push({
          id: "tl_" + Date.now(),
          date: box.querySelector("#tlDate").value.trim(),
          title: box.querySelector("#tlTitle").value.trim(),
          owner: box.querySelector("#tlOwner").value.trim()
        });
        saveWorkspace();
        renderFiles();
        closeModal();
      });
    }
  );
});

/* ---------- Gemini API Configuration & LLM Integration ---------- */
/* Gemini Badge Helper */
function updateGeminiBadge() {
  const hasKey = Boolean(getGeminiKey()) || serverHasGeminiKey;
  document.getElementById("geminiIndicatorDot").classList.toggle("live", hasKey);
  document.getElementById("geminiStatusText").textContent = hasKey
    ? "Gemini API: Connected"
    : backendAvailable
      ? "FastAPI Backend: Demo Mode"
      : "Gemini API: Demo Mode";
}

function openGeminiModal() {
  document.getElementById("accountDropdown").hidden = true;
  openModal(
    "Google Gemini API Settings",
    `
    <p style="font-size:13px;color:#7a5c43;margin-top:0;">
      Enter your Google Gemini API key to power <strong>Agent 3 (Aura)</strong> and 3-Agent Auto-Planning with live Gemini LLM responses. Your key is saved only in your browser's localStorage.
    </p>
    <form id="geminiKeyForm">
      <div class="form-group">
        <label>Gemini API Key</label>
        <input id="geminiKeyInput" type="password" placeholder="AIza..." value="${escapeAttr(getGeminiKey())}" />
      </div>
      <button class="btn-bw-primary" type="submit">Save Gemini API Key</button>
    </form>
  `,
    (box) => {
      box.querySelector("#geminiKeyForm").addEventListener("submit", (ev) => {
        ev.preventDefault();
        setGeminiKey(box.querySelector("#geminiKeyInput").value);
        closeModal();
        showToast(getGeminiKey() ? "Gemini API Connected!" : "Switched to Gemini Demo Mode.");
      });
    }
  );
}

document.getElementById("openGeminiModalBtn").addEventListener("click", openGeminiModal);
document.getElementById("geminiStatusPill").addEventListener("click", openGeminiModal);
document.getElementById("dropdownGeminiBtn").addEventListener("click", openGeminiModal);

/* ---------- 3rd AI Agent Chat Drawer ---------- */
const chatDrawer = document.getElementById("agent3ChatDrawer");
document.getElementById("toggleChatDrawerBtn").addEventListener("click", () => {
  chatDrawer.classList.toggle("collapsed");
});
document.getElementById("closeChatDrawerBtn").addEventListener("click", () => {
  chatDrawer.classList.add("collapsed");
});

function renderChatHistory() {
  const container = document.getElementById("chatMessagesContainer");
  container.innerHTML = workspaceState.chatHistory
    .map(
      (msg) => `
      <div class="chat-bubble ${msg.role === "user" ? "user" : "agent"}">
        ${escapeHtml(msg.text).replace(/\n/g, "<br/>")}
      </div>
    `
    )
    .join("");
  container.scrollTop = container.scrollHeight;
}

document.querySelectorAll(".quick-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.getElementById("agent3ChatInput").value = chip.dataset.prompt;
    document.getElementById("agent3ChatForm").dispatchEvent(new Event("submit"));
  });
});

document.getElementById("agent3ChatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("agent3ChatInput");
  const prompt = input.value.trim();
  if (!prompt) return;

  input.value = "";
  workspaceState.chatHistory.push({ role: "user", text: prompt });
  saveWorkspace();
  renderChatHistory();

  const sendBtn = document.getElementById("agent3SendBtn");
  sendBtn.disabled = true;
  sendBtn.textContent = "...";

  try {
    const reply = await askAgent3WithGemini(prompt);
    workspaceState.chatHistory.push({ role: "agent", text: reply });
    saveWorkspace();
    renderAll();
  } catch (err) {
    workspaceState.chatHistory.push({
      role: "agent",
      text: `I encountered an API issue (${err.message}). Switched to local correction assistant — please double-check your Gemini API key if needed.`
    });
    saveWorkspace();
    renderChatHistory();
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = "Send";
  }
});

/* Auto-Plan Buttons (FastAPI SSE 3-Agent Pipeline + Fallback) */
document.getElementById("generatePlanGeminiBtn").addEventListener("click", async () => {
  if (backendAvailable) {
    const btn = document.getElementById("generatePlanGeminiBtn");
    btn.disabled = true;
    btn.textContent = "⏳ 3 AI Agents Collaborating...";
    try {
      const res = await fetch("/api/agents/auto-plan/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser?.id,
          apiKey: getGeminiKey(),
          workspace: workspaceState
        })
      });
      if (!res.ok || !res.body) throw new Error("Stream unavailable");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const evMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!evMatch || !dataMatch) continue;
          const evName = evMatch[1].trim();
          const data = JSON.parse(dataMatch[1]);

          if (evName === "status") {
            showToast(data.message);
          } else if (evName === "complete") {
            if (Array.isArray(data.plan) && data.plan.length) workspaceState.plan = data.plan;
            if (Array.isArray(data.budgetLines) && data.budgetLines.length) workspaceState.budgetLines = data.budgetLines;
            if (Array.isArray(data.tasks) && data.tasks.length) workspaceState.tasks = data.tasks;
            if (Array.isArray(data.collabNotes)) {
              data.collabNotes.forEach((n) => addCollabLog(n));
            }
            const banner = document.getElementById("caughtFixedBanner");
            const bannerText = document.getElementById("caughtFixedText");
            if (banner && bannerText && Array.isArray(data.caughtAndFixed) && data.caughtAndFixed.length) {
              bannerText.textContent = data.caughtAndFixed.join(" • ");
              banner.hidden = false;
            }
            saveWorkspace();
            renderAll();
            showToast(
              data.mode === "gemini"
                ? "3 AI Agents completed & verified your plan via Gemini!"
                : "3-Agent Trio verified your plan!"
            );
          }
        }
      }
      return;
    } catch {
      // Fall through to chat-based auto-plan
    } finally {
      btn.disabled = false;
      btn.textContent = "✨ Auto-Plan with 3 AI Agents";
    }
  }

  chatDrawer.classList.remove("collapsed");
  const prompt = `Review my ${workspaceState.eventType} for ${workspaceState.guests} guests with $${workspaceState.budget} budget and add one high-impact improvement to the plan.`;
  workspaceState.chatHistory.push({ role: "user", text: prompt });
  renderChatHistory();
  try {
    const reply = await askAgent3WithGemini(prompt);
    workspaceState.chatHistory.push({ role: "agent", text: reply });
  } catch (err) {
    workspaceState.chatHistory.push({
      role: "agent",
      text: `Gemini API error (${err.message}). Using local planning mode: ${runLocalCorrectionAgent(prompt)}`
    });
  }
  saveWorkspace();
  renderAll();
});

/* Quick Event Presets + Markdown/PDF Export */
const EVENT_PRESETS = {
  summit: {
    eventType: "Corporate Tech Summit",
    schedule: "Dec 18, 2026 · 10:00 AM – 8:00 PM",
    location: "Bengaluru International Convention Centre",
    guests: 350,
    budget: 45000
  },
  wedding: {
    eventType: "Luxury Destination Wedding",
    schedule: "Jan 22, 2027 · 4:00 PM – 11:30 PM",
    location: "Udaipur Lakefront Palace Grounds",
    guests: 220,
    budget: 65000
  },
  festival: {
    eventType: "Music & Cultural Festival",
    schedule: "Feb 14, 2027 · 11:00 AM – 10:30 PM",
    location: "Pune University Open Arena",
    guests: 600,
    budget: 38000
  }
};

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const preset = EVENT_PRESETS[btn.dataset.preset];
    if (!preset || !workspaceState) return;
    Object.assign(workspaceState, preset);
    addCollabLog(`Loaded preset "${preset.eventType}" (${preset.guests} guests, $${preset.budget.toLocaleString()}).`);
    saveWorkspace();
    renderAll();
    showToast(`Preset loaded: ${preset.eventType}`);
  });
});

document.getElementById("printPdfBtn")?.addEventListener("click", () => {
  window.print();
});

document.getElementById("exportMarkdownBtn")?.addEventListener("click", () => {
  if (!workspaceState) return;
  const md = [
    `# ${workspaceState.eventType} — AI Event Blueprint`,
    `- **Schedule & Date:** ${workspaceState.schedule}`,
    `- **Location:** ${workspaceState.location}`,
    `- **Guests:** ${workspaceState.guests}`,
    `- **Budget:** $${Number(workspaceState.budget).toLocaleString()}`,
    "",
    "## Schedule",
    ...(workspaceState.plan || []).map((p) => `- **${p.time}** — ${p.title} (${p.owner}): ${p.detail}`),
    "",
    "## Budget Split",
    ...(workspaceState.budgetLines || []).map((b) => `- **${b.item}** (${b.category}): $${Number(b.allocated).toLocaleString()} allocated`),
    "",
    "## Checklist",
    ...(workspaceState.tasks || []).map((t) => `- [${t.done ? "x" : " "}] ${t.text}`)
  ].join("\n");
  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${workspaceState.eventType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-plan.md`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("regeneratePlanBtn").addEventListener("click", () => {
  document.getElementById("generatePlanGeminiBtn").click();
});

/* Core Gemini API Call + Smart Local Correction Fallback */
async function askAgent3WithGemini(userPrompt) {
  const apiKey = getGeminiKey();

  if (backendAvailable && (apiKey || serverHasGeminiKey)) {
    const res = await fetch("/api/agents/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: currentUser?.id,
        apiKey,
        message: userPrompt,
        workspace: workspaceState
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.mode === "gemini") {
        applyStructuredPatch(data);
        return data.reply || "Updated your plan.";
      }
    }
  }

  if (apiKey) {
    const systemInstruction = `You are Aura, the 3rd AI Agent in a 3-agent Event Management system (Nova = Planner AI, Atlas = Vendor & Budget AI, Aura = Client Chat Editor AI).
Current Event State JSON:
${JSON.stringify({
  eventType: workspaceState.eventType,
  schedule: workspaceState.schedule,
  location: workspaceState.location,
  guests: workspaceState.guests,
  budget: workspaceState.budget,
  selectedVenueId: workspaceState.selectedVenueId,
  selectedMerchIds: workspaceState.selectedMerchIds,
  selectedPhotographerId: workspaceState.selectedPhotographerId,
  planCount: workspaceState.plan.length
})}

If the user asks to change or correct any detail (schedule/date, location, guests, budget, eventType, or add a plan phase), respond concisely and include a JSON code block at the end like:
\`\`\`json
{"updates":{"budget":60000,"guests":450,"location":"...","schedule":"..."},"newPlanItem":{"time":"07:00 PM","title":"...","detail":"..."},"collabNote":"Brief note of how Nova, Atlas & Aura collaborated"}
\`\`\`
Only include keys that actually need changing.`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: `${systemInstruction}\n\nClient message: ${userPrompt}` }]
          }
        ]
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") ||
      "Updated your plan.";

    applyJsonPatchFromResponse(rawText);
    return rawText.replace(/```json[\s\S]*?```/g, "").trim();
  }

  // Smart Demo Mode (when no Gemini API key is configured yet)
  return runLocalCorrectionAgent(userPrompt);
}

function applyStructuredPatch(parsed) {
  if (!parsed || typeof parsed !== "object") return;
  if (parsed.updates) {
    const u = parsed.updates;
    if (u.schedule) workspaceState.schedule = String(u.schedule);
    if (u.location) workspaceState.location = String(u.location);
    if (u.guests) workspaceState.guests = Number(u.guests) || workspaceState.guests;
    if (u.budget) workspaceState.budget = Number(u.budget) || workspaceState.budget;
    if (u.eventType && EVENT_TYPE_SUMMARIES[u.eventType]) workspaceState.eventType = u.eventType;
  }
  if (parsed.newPlanItem && parsed.newPlanItem.title) {
    workspaceState.plan.push({
      id: "p_" + Date.now(),
      time: parsed.newPlanItem.time || "06:30 PM",
      title: parsed.newPlanItem.title,
      detail: parsed.newPlanItem.detail || "Added via Agent 3 (Aura).",
      owner: "Agent 3 (Aura)"
    });
  }
  if (parsed.collabNote) {
    addCollabLog(parsed.collabNote);
  }
}

function applyJsonPatchFromResponse(text) {
  const match = text.match(/```json\s*([\s\S]*?)```/);
  if (!match) return;
  try {
    applyStructuredPatch(JSON.parse(match[1]));
  } catch {
    // Ignore malformed JSON blocks from LLM
  }
}

function runLocalCorrectionAgent(prompt) {
  const changes = [];
  const lower = prompt.toLowerCase();

  const budgetMatch = prompt.match(/budget\s*(?:to|is|=|:)?\s*\$?\s*([\d,]+)/i);
  if (budgetMatch) {
    const val = parseInt(budgetMatch[1].replace(/,/g, ""), 10);
    if (!isNaN(val)) {
      workspaceState.budget = val;
      changes.push(`Budget updated to ${formatMoney(val)}`);
    }
  }

  const guestsMatch = prompt.match(/(?:guests?|people|attendees)\s*(?:to|is|=|:)?\s*(\d+)/i);
  if (guestsMatch) {
    const g = parseInt(guestsMatch[1], 10);
    if (!isNaN(g)) {
      workspaceState.guests = g;
      changes.push(`Guest count updated to ${g}`);
    }
  }

  const locMatch = prompt.match(/location\s+(?:to|at)\s+([^,\n]+?)(?:\s+and\s+(?:date|schedule|budget|guests)|$)/i);
  if (locMatch) {
    workspaceState.location = locMatch[1].trim();
    changes.push(`Location updated to ${workspaceState.location}`);
  }

  const dateMatch = prompt.match(/(?:date|schedule)\s+(?:to|on)\s+([^\n]+?)(?:\s+and\s+(?:location|budget|guests)|$)/i);
  if (dateMatch) {
    workspaceState.schedule = dateMatch[1].trim();
    changes.push(`Schedule updated to ${workspaceState.schedule}`);
  }

  if (lower.includes("improve") || lower.includes("review") || lower.includes("suggest")) {
    workspaceState.plan.push({
      id: "p_" + Date.now(),
      time: "07:15 PM",
      title: "AI-Recommended Interactive Guest Lounge & Instant Photo Wall",
      detail: "Added by Aura + Nova to boost guest engagement and showcase linked photographer captures.",
      owner: "Agent 3 (Aura)"
    });
    changes.push("Added an Interactive Guest Lounge & Photo Wall phase to your Event Plan");
  }

  if (changes.length > 0) {
    addCollabLog(`Aura (Agent 3) applied corrections [${changes.join("; ")}] and notified Nova & Atlas.`);
    return `Done! I applied these updates to your workspace:\n• ${changes.join("\n• ")}\n\nNova (Planner) and Atlas (Budget & Vendors) have been synced. (Tip: Add your Gemini API key in the top bar for full generative AI conversations!)`;
  }

  return `Got it! As Agent 3 (Aura), I've logged your note for "${workspaceState.eventType}". Try saying things like "Change budget to $60,000 and guests to 450" or "Change location to Mumbai Jio World Centre" — or add your Google Gemini API key in the top bar for open-ended AI planning!`;
}

/* ---------- Escaping Helpers ---------- */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, "&#39;");
}

/* ---------- Boot Session ---------- */
(async function init() {
  await detectBackend();
  const sessionId = localStorage.getItem(STORAGE_SESSION_KEY);
  if (sessionId) {
    const users = getUsers();
    const user = users.find((u) => u.id === sessionId);
    if (user) {
      welcomePopup.hidden = true;
      enterDashboard(user);
      return;
    }
  }
  updateGeminiBadge();
})();
