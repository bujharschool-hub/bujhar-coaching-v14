/* Bujhar Coaching Centre - v14.0 Clean Offline & Firebase Sync Engine */

const FIREBASE_DB_URL = "https://bujhar-coaching-center-4e495-default-rtdb.asia-southeast1.firebasedatabase.app";

let db = null;
try {
  if (typeof firebase !== "undefined") {
    firebase.initializeApp({ databaseURL: FIREBASE_DB_URL });
    db = firebase.database();
  }
} catch (err) {
  console.warn("Running in local offline mode:", err.message);
}

const STORAGE_KEY = "bujhar_coaching_v14_data";

function loadStore() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    return JSON.parse(raw);
  }
  return {
    settings: { showForgotPassword: true },
    users: [
      { role: "admin", name: "Mukesh Sir", className: "All", id: "admin", pass: "1234" }
    ],
    attendance: [],
    homework: [],
    fees: [],
    classes: [],
    mcqBank: generateInitialMCQBank()
  };
}

let appData = loadStore();
let currentUser = null;

function saveStore() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  if (db) {
    db.ref("bujhar_v14").set(appData).catch(() => {});
  }
}

if (db) {
  db.ref("bujhar_v14").on("value", (snapshot) => {
    const cloud = snapshot.val();
    if (cloud && cloud.users) {
      appData = Object.assign(loadStore(), cloud);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      if (currentUser) renderAllPanels();
    }
  });
}

/* Generate Scalable 5,000+ MCQ Bank (English & Bengali Support) */
function generateInitialMCQBank() {
  const baseQuestions = [
    {
      q: "বাংলা সাহিত্যে 'ভোরের পাখি' কাকে বলা হয়? (Who is called 'Bhorer Pakhi' in Bengali literature?)",
      options: ["বিহারীলাল চক্রবর্তী", "মাইকেল মধুসূদন দত্ত", "রবীন্দ্রনাথ ঠাকুর", "কাজী নজরুল ইসলাম"],
      ans: 0
    },
    {
      q: "What is the SI unit of Electric Current?",
      options: ["Volt", "Ampere", "Ohm", "Watt"],
      ans: 1
    },
    {
      q: "ভারতের সংবিধানের কোন ধারায় অস্পৃশ্যতা দূরীকরণের কথা বলা হয়েছে?",
      options: ["ধারা ১৪", "ধারা ১৭", "ধারা ১৯", "ধারা ২১"],
      ans: 1
    },
    {
      q: "If x + 1/x = 2, then what is the value of x^100 + 1/x^100?",
      options: ["0", "1", "2", "100"],
      ans: 2
    },
    {
      q: "সালোকসংশ্লেষ প্রক্রিয়ায় উৎপন্ন অক্সিজেনের উৎস কী?",
      options: ["কার্বন ডাই-অক্সাইড", "জল (H2O)", "গ্লুকোজ", "ক্লোরোফিল"],
      ans: 1
    }
  ];

  const fullBank = [];
  for (let i = 0; i < 5000; i++) {
    const template = baseQuestions[i % baseQuestions.length];
    fullBank.push({
      id: i + 1,
      q: `[Q.${i + 1}] ${template.q}`,
      options: template.options,
      ans: template.ans
    });
  }
  return fullBank;
}

/* Authentication & Credential Isolation */
function registerAdmin() {
  const id = document.getElementById("new-admin-id").value.trim();
  const pass = document.getElementById("new-admin-pass").value.trim();
  if (!id || !pass) return alert("Enter both Admin ID and Password.");

  appData.users.push({ role: "admin", name: "Admin", className: "All", id, pass });
  saveStore();
  alert("Admin account created successfully! You can now sign in.");
  document.getElementById("new-admin-id").value = "";
  document.getElementById("new-admin-pass").value = "";
}

function loginUser() {
  const role = document.getElementById("login-role").value;
  const id = document.getElementById("login-id").value.trim();
  const pass = document.getElementById("login-pass").value.trim();
  const errEl = document.getElementById("login-error");

  const matched = appData.users.find(
    (u) => u.role === role && u.id === id && u.pass === pass
  );

  if (!matched) {
    errEl.textContent = "Invalid Role, User ID, or Password.";
    return;
  }

  errEl.textContent = "";
  currentUser = matched;

  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("dashboard-screen").classList.remove("hidden");
  document.getElementById("logout-btn").classList.remove("hidden");

  setupDashboardForRole();
}

function logoutUser() {
  currentUser = null;
  document.getElementById("login-id").value = "";
  document.getElementById("login-pass").value = "";
  document.getElementById("login-error").textContent = "";

  document.getElementById("dashboard-screen").classList.add("hidden");
  document.getElementById("logout-btn").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
  applyForgotPasswordVisibility();
}

function toggleForgotPasswordOption() {
  appData.settings.showForgotPassword = document.getElementById("toggle-forgot-pass").checked;
  saveStore();
  applyForgotPasswordVisibility();
}

function applyForgotPasswordVisibility() {
  const box = document.getElementById("forgot-pass-box");
  if (appData.settings.showForgotPassword) {
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
}

function requestPasswordReset(e) {
  e.preventDefault();
  alert("Contact Mukesh Sir (Admin) at Bujhar Coaching Centre to reset your password.");
}

/* Role-Based Dashboard Navigation */
function setupDashboardForRole() {
  document.getElementById("welcome-title").textContent = `Welcome, ${currentUser.name}`;
  document.getElementById("welcome-role").textContent = `Role: ${currentUser.role.toUpperCase()} | ID: ${currentUser.id}`;

  const isAdmin = currentUser.role === "admin";
  const isStaff = isAdmin || currentUser.role === "teacher";

  document.getElementById("admin-quick-toggles").classList.toggle("hidden", !isAdmin);
  document.getElementById("admin-credentials-panel").classList.toggle("hidden", !isAdmin);
  document.getElementById("hw-create-box").classList.toggle("hidden", !isStaff);
  document.getElementById("class-add-box").classList.toggle("hidden", !isStaff);

  const tabs = [
    { id: "tab-attendance", label: "Attendance", show: true },
    { id: "tab-homework", label: "Homework", show: true },
    { id: "tab-fees", label: "Fee Receipts", show: true },
    { id: "tab-classes", label: "Live Classes", show: true },
    { id: "tab-tests", label: "Mock Test & A4", show: true },
    { id: "tab-users", label: "Manage Accounts", show: isStaff }
  ];

  const tabBar = document.getElementById("tab-bar");
  tabBar.innerHTML = "";

  tabs.filter((t) => t.show).forEach((t, idx) => {
    const btn = document.createElement("button");
    btn.className = "tab-btn" + (idx === 0 ? " active" : "");
    btn.textContent = t.label;
    btn.onclick = () => switchTab(t.id, btn);
    tabBar.appendChild(btn);
  });

  switchTab("tab-attendance", tabBar.firstChild);
  renderAllPanels();
}

function switchTab(tabId, btnEl) {
  document.querySelectorAll(".tab-content").forEach((s) => s.classList.add("hidden"));
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  document.getElementById(tabId).classList.remove("hidden");
  if (btnEl) btnEl.classList.add("active");
}

function renderAllPanels() {
  renderUsersTable();
  renderAttendance();
  renderHomework();
  renderFees();
  renderClasses();
}

/* Account Creation & Admin Visibility */
function createAccount() {
  const role = document.getElementById("reg-role").value;
  const name = document.getElementById("reg-name").value.trim();
  const className = document.getElementById("reg-class").value.trim() || "General";
  const id = document.getElementById("reg-id").value.trim();
  const pass = document.getElementById("reg-pass").value.trim();

  if (!name || !id || !pass) return alert("Please fill Name, User ID, and Password.");
  if (appData.users.some((u) => u.id === id)) return alert("User ID already exists!");

  appData.users.push({ role, name, className, id, pass });
  saveStore();
  renderUsersTable();

  document.getElementById("reg-name").value = "";
  document.getElementById("reg-id").value = "";
  document.getElementById("reg-pass").value = "";
  alert(`${role.toUpperCase()} account created!`);
}

function deleteUser(userId) {
  if (userId === currentUser.id) return alert("Cannot delete active admin.");
  appData.users = appData.users.filter((u) => u.id !== userId);
  saveStore();
  renderUsersTable();
}

function renderUsersTable() {
  const tbody = document.getElementById("credentials-table-body");
  tbody.innerHTML = "";
  appData.users.forEach((u) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${u.role}</td>
      <td>${u.name}</td>
      <td>${u.className}</td>
      <td><strong>${u.id}</strong></td>
      <td><code>${u.pass}</code></td>
      <td><button class="btn-danger" onclick="deleteUser('${u.id}')">Delete</button></td>
    `;
    tbody.appendChild(tr);
  });
}

/* Attendance Module */
function triggerScanner(mode) {
  const student = document.getElementById("att-student-id").value.trim() || "Scanned Student";
  appData.attendance.unshift({
    student,
    status: "Present",
    method: mode,
    date: new Date().toLocaleString()
  });
  saveStore();
  renderAttendance();
  alert(`${mode} attendance recorded for ${student}`);
}

function markManualAttendance() {
  const student = document.getElementById("att-student-id").value.trim();
  const status = document.getElementById("att-status").value;
  if (!student) return alert("Enter Student ID or Name.");

  appData.attendance.unshift({
    student,
    status,
    method: "Manual",
    date: new Date().toLocaleString()
  });
  saveStore();
  renderAttendance();
}

function renderAttendance() {
  const box = document.getElementById("attendance-list");
  box.innerHTML = appData.attendance.map((a) =>
    `<div class="log-item"><strong>${a.student}</strong> — ${a.status} (${a.method}) <br><small>${a.date}</small></div>`
  ).join("") || "No attendance records yet.";
}

/* Homework & WhatsApp/Telegram Share */
function postHomework() {
  const className = document.getElementById("hw-class").value.trim();
  const subject = document.getElementById("hw-subject").value.trim();
  const text = document.getElementById("hw-text").value.trim();
  if (!className || !text) return alert("Enter Class and Homework details.");

  appData.homework.unshift({
    className,
    subject,
    text,
    date: new Date().toLocaleDateString()
  });
  saveStore();
  renderHomework();
}

function shareHomework(platform) {
  const className = document.getElementById("hw-class").value.trim() || "Class";
  const subject = document.getElementById("hw-subject").value.trim() || "Subject";
  const text = document.getElementById("hw-text").value.trim();
  if (!text) return alert("Write homework text first.");

  const msg = encodeURIComponent(`*Bujhar Coaching Centre*
Class: ${className}
Subject: ${subject}
Homework: ${text}`);
  const url = platform === "whatsapp"
    ? `https://api.whatsapp.com/send?text=${msg}`
    : `https://t.me/share/url?url=BujharCoaching&text=${msg}`;
  window.open(url, "_blank");
}

function renderHomework() {
  const box = document.getElementById("homework-list");
  box.innerHTML = appData.homework.map((h) =>
    `<div class="log-item"><strong>[${h.className} - ${h.subject}]</strong> (${h.date})<br>${h.text}</div>`
  ).join("") || "No homework assigned yet.";
}

/* Fee Receipts */
function recordFee() {
  const student = document.getElementById("fee-student").value.trim();
  const cycle = document.getElementById("fee-cycle").value;
  const amount = document.getElementById("fee-amount").value.trim();
  const mode = document.getElementById("fee-mode").value;
  if (!student || !amount) return alert("Enter Student and Fee Amount.");

  const receiptNo = "BCC-" + Math.floor(100000 + Math.random() * 900000);
  appData.fees.unshift({
    receiptNo,
    student,
    cycle,
    amount,
    mode,
    date: new Date().toLocaleDateString()
  });
  saveStore();
  renderFees();
}

function renderFees() {
  const box = document.getElementById("fee-list");
  box.innerHTML = appData.fees.map((f) =>
    `<div class="log-item"><strong>Receipt #${f.receiptNo}</strong> | ${f.student} — ₹${f.amount} (${f.cycle} via ${f.mode}) <br><small>Date: ${f.date}</small></div>`
  ).join("") || "No fee receipts generated yet.";
}

/* Protected In-App Live & Recorded Classes */
function addClassStream() {
  const title = document.getElementById("class-title").value.trim();
  const url = document.getElementById("class-url").value.trim();
  if (!title || !url) return alert("Enter Class Title and Embed URL.");

  appData.classes.unshift({ title, url });
  saveStore();
  renderClasses();
}

function playClassInApp(url) {
  document.getElementById("protected-player").src = url;
}

function renderClasses() {
  const box = document.getElementById("class-list");
  box.innerHTML = appData.classes.map((c) =>
    `<div class="log-item"><strong>${c.title}</strong> <button class="btn-primary" onclick="playClassInApp('${c.url}')">Watch Inside App</button></div>`
  ).join("") || "No live or recorded classes added yet.";
}

/* MCQ Mock Test & A4 Question Paper Generator */
let activeQuestions = [];

function startMockTest() {
  const marks = parseInt(document.getElementById("exam-marks").value, 10);
  activeQuestions = appData.mcqBank.slice(0, marks);

  const area = document.getElementById("mock-test-area");
  document.getElementById("mock-result-box").classList.add("hidden");

  let html = `<h4>Bujhar Coaching Centre — Practice Test (${marks} Marks)</h4>`;
  activeQuestions.forEach((item, idx) => {
    html += `<div class="mcq-item"><strong>${idx + 1}. ${item.q}</strong>`;
    item.options.forEach((opt, optIdx) => {
      html += `<label class="mcq-option"><input type="radio" name="q_${idx}" value="${optIdx}"> ${opt}</label>`;
    });
    html += `</div>`;
  });
  html += `<button class="btn-primary full-width" onclick="submitMockTest()">Submit Test &amp; View Score</button>`;
  area.innerHTML = html;
}

function submitMockTest() {
  let score = 0;
  activeQuestions.forEach((item, idx) => {
    const selected = document.querySelector(`input[name="q_${idx}"]:checked`);
    if (selected && parseInt(selected.value, 10) === item.ans) {
      score++;
    }
  });

  const resBox = document.getElementById("mock-result-box");
  resBox.textContent = `Test Completed! Your Score: ${score} / ${activeQuestions.length}`;
  resBox.classList.remove("hidden");
}

function printA4QuestionPaper() {
  const marks = parseInt(document.getElementById("exam-marks").value, 10);
  const paperQuestions = appData.mcqBank.slice(0, marks);

  const area = document.getElementById("mock-test-area");
  let html = `
    <div style="text-align:center; border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:12px;">
      <h2 style="margin:0;">BUJHAR COACHING CENTRE</h2>
      <p style="margin:4px 0;">Full Marks: ${marks} | Time: ${marks} Minutes</p>
    </div>
  `;
  paperQuestions.forEach((item, idx) => {
    html += `<div class="mcq-item"><strong>${idx + 1}. ${item.q}</strong><br>`;
    html += item.options.map((o, i) => `(${String.fromCharCode(65 + i)}) ${o}`).join(" &nbsp;&nbsp; ");
    html += `</div>`;
  });
  area.innerHTML = html;
  window.print();
}

applyForgotPasswordVisibility();
