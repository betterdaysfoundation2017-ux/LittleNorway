"use strict";

const DB_KEY = "betterdays-school-db";
const SESSION_KEY = "betterdays-demo-user";
const ACCOUNT_KEY = "betterdays-account";
const CLASSES = ["Nursery", "Kindergarten", ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)];
const today = localDate();
const cloneData = value => JSON.parse(JSON.stringify(value));
const money = value => `LRD ${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const seed = {
  students: [
    { id: "stu-demo-1", firstName: "Miatta", lastName: "Johnson", admissionNo: "LN-26001", dob: "2015-04-12", gender: "Female", grade: "Grade 5", fees: 75000, enrollmentDate: "2026-08-20", guardian: "Esther Johnson", relationship: "Parent", phone: "+231 77 012 3401", guardianEmail: "", address: "Brewerville, Montserrado", status: "Active" },
    { id: "stu-demo-2", firstName: "Samuel", lastName: "Kollie", admissionNo: "LN-26002", dob: "2016-08-23", gender: "Male", grade: "Grade 4", fees: 65000, enrollmentDate: "2026-08-20", guardian: "Morris Kollie", relationship: "Parent", phone: "+231 88 012 3402", guardianEmail: "", address: "Brewerville, Montserrado", status: "Active" },
    { id: "stu-demo-3", firstName: "Grace", lastName: "Kamara", admissionNo: "LN-26003", dob: "2017-01-09", gender: "Female", grade: "Grade 3", fees: 55000, enrollmentDate: "2026-08-22", guardian: "Sarah Kamara", relationship: "Guardian", phone: "+231 77 012 3403", guardianEmail: "", address: "Brewerville, Montserrado", status: "Active" },
    { id: "stu-demo-4", firstName: "Peter", lastName: "Morris", admissionNo: "LN-26004", dob: "2014-11-17", gender: "Male", grade: "Grade 6", fees: 80000, enrollmentDate: "2026-08-22", guardian: "James Morris", relationship: "Parent", phone: "+231 88 012 3404", guardianEmail: "", address: "Brewerville, Montserrado", status: "Active" }
  ],
  payments: [
    { id: "LN-R-26001", studentId: "stu-demo-1", amount: 35000, date: "2026-12-12", method: "Mobile money", note: "Term 1 tuition" },
    { id: "LN-R-26002", studentId: "stu-demo-2", amount: 65000, date: "2026-12-10", method: "Cash", note: "Full tuition" },
    { id: "LN-R-26003", studentId: "stu-demo-3", amount: 25000, date: "2026-12-08", method: "Bank transfer", note: "First installment" },
    { id: "LN-R-26004", studentId: "stu-demo-4", amount: 50000, date: "2026-12-06", method: "Mobile money", note: "Term 1 tuition" }
  ],
  reports: [
    { id: "report-demo-1", studentId: "stu-demo-1", term: "Term 1", scores: { math: 84, language: 88, science: 79, social: 91 }, average: 85.5, position: 3, conduct: "Excellent", attendance: 96, remarks: "A thoughtful and diligent learner who contributes positively in class." },
    { id: "report-demo-2", studentId: "stu-demo-2", term: "Term 1", scores: { math: 76, language: 81, science: 73, social: 79 }, average: 77.3, position: 6, conduct: "Very good", attendance: 93, remarks: "A consistent effort this term. Keep practicing reading and mathematics." },
    { id: "report-demo-3", studentId: "stu-demo-4", term: "Term 1", scores: { math: 92, language: 86, science: 94, social: 89 }, average: 90.3, position: 1, conduct: "Excellent", attendance: 98, remarks: "Outstanding progress and a positive example to classmates." }
  ],
  expenses: [
    { id: "LN-EXP-26001", description: "Classroom learning materials", category: "Learning supplies", amount: 18500, date: "2026-12-11", note: "" },
    { id: "LN-EXP-26002", description: "Electricity and water", category: "Utilities", amount: 12200, date: "2026-12-05", note: "" },
    { id: "LN-EXP-26003", description: "Classroom roof repair", category: "Maintenance", amount: 9000, date: "2026-12-02", note: "" }
  ]
};

function localDate(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function notify(message, type = "info") {
  let toast = document.getElementById("appToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "appToast";
    toast.className = "app-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.dataset.type = type;
  toast.classList.add("visible");
  window.clearTimeout(notify.timeout);
  notify.timeout = window.setTimeout(() => toast.classList.remove("visible"), 3800);
}

function loadDatabase() {
  try {
    const stored = localStorage.getItem(DB_KEY);
    if (!stored) {
      localStorage.setItem(DB_KEY, JSON.stringify(seed));
      return cloneData(seed);
    }
    const parsed = JSON.parse(stored);
    if (!parsed || !["students", "payments", "reports", "expenses"].every(key => Array.isArray(parsed[key]))) {
      throw new Error("Stored school data is incomplete.");
    }
    parsed.students.forEach(student => {
      if (typeof student.admissionNo === "string") student.admissionNo = student.admissionNo.replace(/^BDF-/, "LN-");
    });
    parsed.payments.forEach(payment => {
      if (typeof payment.id === "string") payment.id = payment.id.replace(/^BD-R-/, "LN-R-");
    });
    parsed.expenses.forEach(expense => {
      if (typeof expense.id === "string") expense.id = expense.id.replace(/^BD-EXP-/, "LN-EXP-");
    });
    return parsed;
  } catch (error) {
    console.error("Could not load the saved school records.", error);
    notify("Saved records could not be loaded. A fresh demo register was opened.", "error");
    return cloneData(seed);
  }
}

let db = loadDatabase();
const defaultAccount = { name: "Administrator", email: "office@littlenorway.edu.lr", password: "", theme: "sky" };
function loadAccount() {
  try {
    const saved = { ...defaultAccount, ...(JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "{}") || {}) };
    if (saved.email === "office@betterdays.edu.lr") saved.email = "office@littlenorway.edu.lr";
    return saved;
  } catch {
    return { ...defaultAccount };
  }
}
let account = loadAccount();

function applyTheme(theme) {
  document.documentElement.dataset.theme = ["sky", "light", "deep"].includes(theme) ? theme : "sky";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === "deep" ? "#153b5c" : theme === "light" ? "#f4f7f9" : "#dff2ff";
}
applyTheme(account.theme);
const save = () => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;
  } catch (error) {
    console.error("Could not save school records.", error);
    notify("Changes are only in this browser session; browser storage is unavailable.", "error");
    return false;
  }
};

const studentById = id => db.students.find(student => student.id === id);
const paidFor = student => db.payments.filter(payment => payment.studentId === student.id).reduce((sum, payment) => sum + Number(payment.amount), 0);
const balanceFor = student => Math.max(0, Number(student.fees) - paidFor(student));
const sum = items => items.reduce((total, item) => total + Number(item.amount || 0), 0);
const newId = prefix => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`;
const dateLabel = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString("en-LR", { day: "numeric", month: "short", year: "numeric" }) : "—";

function renderDashboard() {
  document.getElementById("studentCount").textContent = db.students.length.toLocaleString("en-US");
  const collected = sum(db.payments);
  const expenses = sum(db.expenses);
  const outstanding = db.students.reduce((total, student) => total + balanceFor(student), 0);
  document.getElementById("feesCollected").textContent = money(collected);
  document.getElementById("outstandingBalance").textContent = money(outstanding);
  document.getElementById("netPosition").textContent = money(collected - expenses);

  const recent = db.payments.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  document.getElementById("recentReceipts").innerHTML = recent.length
    ? recent.map(payment => {
      const student = studentById(payment.studentId);
      return `<div class="table-row"><strong>${escapeHtml(payment.id)}</strong><span>${escapeHtml(student ? `${student.firstName} ${student.lastName}` : "Unknown student")}</span><strong class="amount">${money(payment.amount)}</strong></div>`;
    }).join("")
    : '<p class="empty">No payments have been recorded yet.</p>';

  const enrolledClasses = CLASSES.filter(grade => db.students.some(student => student.grade === grade));
  const grades = enrolledClasses.length ? enrolledClasses : CLASSES.slice(0, 5);
  const counts = grades.map(grade => db.students.filter(student => student.grade === grade).length);
  const max = Math.max(...counts, 1);
  document.getElementById("gradeBreakdown").innerHTML = db.students.length
    ? grades.map((grade, index) => `<div class="grade-bar-row"><span>${escapeHtml(grade)}</span><div class="bar"><span style="width:${counts[index] / max * 100}%"></span></div><strong>${counts[index]}</strong></div>`).join("")
    : '<p class="empty">Class enrollment will appear here.</p>';
}

function renderStudents() {
  const search = (document.getElementById("studentSearch").value || "").trim().toLowerCase();
  const grade = document.getElementById("gradeFilter").value;
  const rows = db.students.filter(student => `${student.firstName} ${student.lastName} ${student.admissionNo}`.toLowerCase().includes(search) && (!grade || student.grade === grade));
  document.getElementById("studentsTable").innerHTML = rows.length
    ? rows.map(student => {
      const balance = balanceFor(student);
      const latestPayment = db.payments.some(payment => payment.studentId === student.id);
      const actions = [
        latestPayment ? `<button class="row-action" data-receipt-student="${escapeHtml(student.id)}" type="button">Receipt</button>` : "",
        `<button class="row-action" data-edit-student="${escapeHtml(student.id)}" type="button">Edit</button>`
      ].filter(Boolean).join('<span class="row-action-divider">·</span>');
      return `<tr><td class="student-name"><strong>${escapeHtml(`${student.firstName} ${student.lastName}`)}</strong><small>${escapeHtml(student.guardian || "Guardian not listed")}</small></td><td>${escapeHtml(student.admissionNo)}</td><td>${escapeHtml(student.grade)}</td><td>${escapeHtml(student.guardian || "—")}<small class="cell-subtext">${escapeHtml(student.phone || "")}</small></td><td>${money(balance)}</td><td><span class="status ${balance ? "balance" : ""}">${balance ? "Balance due" : "Paid"}</span></td><td>${actions}</td></tr>`;
    }).join("")
    : '<tr><td class="empty-row" colspan="7">No students match this search.</td></tr>';
}

function renderFees() {
  const collected = sum(db.payments);
  const outstanding = db.students.reduce((total, student) => total + balanceFor(student), 0);
  document.getElementById("feesCollectedSmall").textContent = money(collected);
  document.getElementById("outstandingSmall").textContent = money(outstanding);
  document.getElementById("receiptCount").textContent = db.payments.length.toLocaleString("en-US");
  const payments = db.payments.slice().sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("feesTable").innerHTML = payments.length
    ? payments.map(payment => {
      const student = studentById(payment.studentId);
      return `<tr><td><strong>${escapeHtml(payment.id)}</strong></td><td>${escapeHtml(student ? `${student.firstName} ${student.lastName}` : "Unknown student")}</td><td>${dateLabel(payment.date)}</td><td>${escapeHtml(payment.method)}</td><td><strong>${money(payment.amount)}</strong></td><td><button class="row-action" data-receipt="${escapeHtml(payment.id)}" type="button">View receipt</button></td></tr>`;
    }).join("")
    : '<tr><td class="empty-row" colspan="6">No fee payments recorded yet.</td></tr>';
}

function renderReports() {
  const reports = db.reports.slice().reverse();
  document.getElementById("reportsTable").innerHTML = reports.length
    ? reports.map(report => {
      const student = studentById(report.studentId);
      return `<tr><td class="student-name"><strong>${escapeHtml(student ? `${student.firstName} ${student.lastName}` : "Unknown student")}</strong><small>${escapeHtml(student?.admissionNo || "")}</small></td><td>${escapeHtml(student?.grade || "—")}</td><td>${escapeHtml(report.term)}</td><td><strong>${Number(report.average).toFixed(1)}%</strong></td><td>${Number(report.position)}</td><td>${escapeHtml(report.conduct)}</td><td><button class="row-action" data-report="${escapeHtml(report.id)}" type="button">Print</button></td></tr>`;
    }).join("")
    : '<tr><td class="empty-row" colspan="7">No report cards created yet.</td></tr>';
}

function renderExpenses() {
  const expenses = db.expenses.slice().sort((a, b) => b.date.localeCompare(a.date));
  const month = today.slice(0, 7);
  document.getElementById("expensesTotal").textContent = money(sum(db.expenses));
  document.getElementById("expensesMonth").textContent = money(sum(db.expenses.filter(expense => expense.date.startsWith(month))));
  document.getElementById("expensesTable").innerHTML = expenses.length
    ? expenses.map(expense => `<tr><td><strong>${escapeHtml(expense.id)}</strong></td><td>${escapeHtml(expense.description)}</td><td>${escapeHtml(expense.category)}</td><td>${dateLabel(expense.date)}</td><td><strong>${money(expense.amount)}</strong></td><td><button class="row-action delete" data-delete-expense="${escapeHtml(expense.id)}" type="button">Delete</button></td></tr>`).join("")
    : '<tr><td class="empty-row" colspan="6">No school expenses recorded yet.</td></tr>';
}

function selectedFinancialTransactions() {
  const period = document.getElementById("financialPeriod").value;
  const academicStart = "2026-08-01";
  const academicEnd = "2027-07-31";
  const inPeriod = date => {
    if (period === "month") return date.startsWith(today.slice(0, 7));
    if (period === "year") return date >= academicStart && date <= academicEnd;
    return true;
  };
  const payments = db.payments.filter(payment => inPeriod(payment.date)).map(payment => {
    const student = studentById(payment.studentId);
    return { date: payment.date, ref: payment.id, description: `${student ? `${student.firstName} ${student.lastName}` : "Student"} — ${payment.note || "Fee payment"}`, type: "Income", amount: Number(payment.amount) };
  });
  const expenses = db.expenses.filter(expense => inPeriod(expense.date)).map(expense => ({
    date: expense.date, ref: expense.id, description: `${expense.description} — ${expense.category}`, type: "Expense", amount: Number(expense.amount)
  }));
  return [...payments, ...expenses].sort((a, b) => b.date.localeCompare(a.date));
}

function renderFinancialReport() {
  const transactions = selectedFinancialTransactions();
  const income = sum(transactions.filter(transaction => transaction.type === "Income"));
  const expenses = sum(transactions.filter(transaction => transaction.type === "Expense"));
  const outstanding = db.students.reduce((total, student) => total + balanceFor(student), 0);
  document.getElementById("financialIncome").textContent = money(income);
  document.getElementById("financialExpenses").textContent = money(expenses);
  document.getElementById("financialNet").textContent = money(income - expenses);
  document.getElementById("financialOutstanding").textContent = money(outstanding);
  const period = document.getElementById("financialPeriod").value;
  const labels = { all: "All recorded transactions", month: new Date(`${today.slice(0, 7)}-15T12:00:00`).toLocaleDateString("en-LR", { month: "long", year: "numeric" }), year: "Academic year 2026–2027" };
  document.getElementById("financialPeriodLabel").textContent = labels[period];
  const scale = Math.max(income, expenses, 1);
  document.getElementById("cashFlow").innerHTML = `<div class="cashflow-item"><span>Fee income</span><strong>${money(income)}</strong><div class="cashflow-track"><span style="width:${income / scale * 100}%"></span></div></div><div class="cashflow-item expense"><span>Operating expenses</span><strong>${money(expenses)}</strong><div class="cashflow-track"><span style="width:${expenses / scale * 100}%"></span></div></div>`;

  const categoryTotals = new Map();
  db.expenses.filter(expense => {
    const selected = document.getElementById("financialPeriod").value;
    if (selected === "month") return expense.date.startsWith(today.slice(0, 7));
    if (selected === "year") return expense.date >= "2026-08-01" && expense.date <= "2027-07-31";
    return true;
  }).forEach(expense => categoryTotals.set(expense.category, (categoryTotals.get(expense.category) || 0) + Number(expense.amount)));
  const categories = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
  const maxCategory = Math.max(...categories.map(([, amount]) => amount), 1);
  document.getElementById("expenseBreakdown").innerHTML = categories.length
    ? categories.map(([category, amount]) => `<div class="grade-bar-row"><span>${escapeHtml(category)}</span><div class="bar"><span style="width:${amount / maxCategory * 100}%;background:#eda34d"></span></div><strong>${money(amount)}</strong></div>`).join("")
    : '<p class="empty">No expenses in this reporting period.</p>';
  document.getElementById("financialTable").innerHTML = transactions.length
    ? transactions.map(transaction => `<tr><td>${dateLabel(transaction.date)}</td><td><strong>${escapeHtml(transaction.ref)}</strong></td><td>${escapeHtml(transaction.description)}</td><td><span class="status ${transaction.type === "Expense" ? "balance" : ""}">${transaction.type}</span></td><td><strong>${transaction.type === "Expense" ? "−" : "+"}${money(transaction.amount)}</strong></td></tr>`).join("")
    : '<tr><td class="empty-row" colspan="5">No transactions in this reporting period.</td></tr>';
}

function populateStudentSelects() {
  const options = db.students.slice().sort((a, b) => a.lastName.localeCompare(b.lastName)).map(student => `<option value="${escapeHtml(student.id)}">${escapeHtml(`${student.firstName} ${student.lastName} — ${student.admissionNo}`)}</option>`).join("");
  for (const id of ["paymentStudent", "reportStudent"]) {
    const select = document.getElementById(id);
    select.innerHTML = `<option value="">Select a student</option>${options}`;
    select.disabled = db.students.length === 0;
  }
}

function renderAll() {
  renderDashboard();
  renderStudents();
  renderFees();
  renderReports();
  renderExpenses();
  renderFinancialReport();
  populateStudentSelects();
}

function showView(view) {
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  document.querySelectorAll(".view").forEach(section => section.classList.toggle("active", section.id === `${view}View`));
  const titles = { dashboard: "Overview", students: "Students", fees: "Fees & receipts", reports: "Report cards", expenses: "Expenses", financial: "Financial report" };
  document.getElementById("viewTitle").textContent = titles[view] || titles.dashboard;
  const actionLabels = { dashboard: "＋ Register student", students: "＋ Register student", fees: "＋ Record payment", reports: "＋ Create report card", expenses: "＋ Record expense", financial: "＋ Record payment" };
  document.getElementById("newRecord").textContent = actionLabels[view] || actionLabels.dashboard;
  renderAll();
}

function setAuthenticated(name) {
  document.getElementById("loginScreen").hidden = true;
  document.getElementById("appShell").hidden = false;
  const displayName = account.name || (name.includes("@") ? name.split("@")[0] : name) || "Administrator";
  document.querySelector(".sidebar-profile .avatar").textContent = displayName[0].toUpperCase();
  document.querySelector(".sidebar-profile-name").innerHTML = `${escapeHtml(displayName)}<small>School office</small>`;
  applyTheme(account.theme);
  document.getElementById("todayLabel").textContent = new Date(`${today}T12:00:00`).toLocaleDateString("en-LR", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  renderAll();
}

function openSettings() {
  document.getElementById("settingsName").value = account.name;
  document.getElementById("settingsEmail").value = account.email;
  document.getElementById("settingsTheme").value = account.theme;
  document.querySelector(".settings-avatar").textContent = account.name[0]?.toUpperCase() || "A";
  document.getElementById("settingsProfileName").textContent = account.name;
  document.getElementById("settingsProfileEmail").textContent = account.email;
  document.getElementById("settingsDialog").showModal();
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  const dialog = document.getElementById("settingsDialog");
  if (dialog.open) dialog.close();
  document.getElementById("appShell").hidden = true;
  document.getElementById("loginScreen").hidden = false;
}

function openDialog(id) {
  if (id === "studentDialog") {
    const form = document.getElementById("studentForm");
    form.reset();
    form.elements.studentId.value = "";
    document.getElementById("studentDialogTitle").textContent = "Register a student";
    document.getElementById("studentDialogSubtitle").textContent = "Add student and guardian information to the school register.";
    document.getElementById("studentSaveButton").textContent = "Save registration";
    form.elements.enrollmentDate.value = today;
    document.getElementById("studentDialog").showModal();
  } else if (id === "paymentDialog") {
    if (!db.students.length) return notify("Register a student before recording a payment.", "error");
    const form = document.getElementById("paymentForm");
    form.elements.date.value = today;
    form.elements.amount.value = "";
    document.getElementById("paymentDialog").showModal();
  } else if (id === "expenseDialog") {
    document.getElementById("expenseForm").elements.date.value = today;
    document.getElementById("expenseDialog").showModal();
  } else if (id === "reportDialog") {
    if (!db.students.length) return notify("Register a student before creating a report card.", "error");
    document.getElementById("reportDialog").showModal();
  }
}

function editStudent(id) {
  const student = studentById(id);
  if (!student) return notify("This student could not be found.", "error");
  const form = document.getElementById("studentForm");
  form.reset();
  form.elements.studentId.value = student.id;
  for (const field of ["firstName", "lastName", "admissionNo", "dob", "gender", "grade", "fees", "enrollmentDate", "guardian", "relationship", "phone", "guardianEmail", "address"]) {
    if (form.elements[field]) form.elements[field].value = student[field] ?? "";
  }
  document.getElementById("studentDialogTitle").textContent = "Edit student";
  document.getElementById("studentDialogSubtitle").textContent = "Update this student's registration and guardian information.";
  document.getElementById("studentSaveButton").textContent = "Save changes";
  document.getElementById("studentDialog").showModal();
}

function receiptMarkup(payment) {
  const student = studentById(payment.studentId);
  return `<div class="receipt-school"><h3>Little Norway Foundation School</h3><p>Brewerville City, Montserrado County, Liberia</p><p>Official fee payment receipt</p></div><div class="receipt-head"><div><p>Receipt number</p><p><strong>${escapeHtml(payment.id)}</strong></p></div><div><p>Date received</p><p><strong>${dateLabel(payment.date)}</strong></p></div></div><div class="receipt-lines"><div><span>Student name</span><strong>${escapeHtml(student ? `${student.firstName} ${student.lastName}` : "Unknown student")}</strong></div><div><span>Admission number</span><strong>${escapeHtml(student?.admissionNo || "—")}</strong></div><div><span>Class</span><strong>${escapeHtml(student?.grade || "—")}</strong></div><div><span>Payment method</span><strong>${escapeHtml(payment.method)}</strong></div><div><span>Payment note</span><strong>${escapeHtml(payment.note || "School fees")}</strong></div></div><div class="receipt-total">${money(payment.amount)}</div>`;
}

function showReceipt(id) {
  const payment = db.payments.find(item => item.id === id);
  if (!payment) return notify("This receipt could not be found.", "error");
  document.getElementById("receiptContent").innerHTML = receiptMarkup(payment);
  document.getElementById("receiptDialog").showModal();
}

function printReport(id) {
  const report = db.reports.find(item => item.id === id);
  if (!report) return notify("This report card could not be found.", "error");
  const student = studentById(report.studentId);
  const scores = report.scores || {};
  const subjects = [["Mathematics", scores.math], ["Language arts", scores.language], ["Science", scores.science], ["Social studies", scores.social]];
  const rows = subjects.map(([subject, score]) => `<tr><td>${subject}</td><td>${Number(score || 0).toFixed(1)}%</td></tr>`).join("");
  const content = `<!doctype html><html><head><meta charset="utf-8"><title>Student report card</title><style>body{margin:0;padding:40px;color:#18354c;font:14px Arial,sans-serif}.sheet{max-width:760px;margin:0 auto;border:1px solid #dce8ef;padding:38px}header{text-align:center;border-bottom:2px solid #3192d5;padding-bottom:18px}h1{margin:0;font-size:23px}header p{margin:7px 0;color:#6b8293;font-size:12px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:24px 0}.meta p{margin:4px 0}table{width:100%;border-collapse:collapse;margin:15px 0}th,td{padding:10px;border-bottom:1px solid #e4edf3;text-align:left}th{background:#edf7ff;color:#50718a;font-size:11px;text-transform:uppercase}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}.summary div{border-radius:8px;background:#eff8ff;padding:13px}.summary small,.summary strong{display:block}.summary small{color:#71889a;font-size:10px}.summary strong{margin-top:5px;font-size:18px}.remarks{margin-top:25px;padding-top:14px;border-top:1px solid #dce8ef}.signatures{display:flex;justify-content:space-between;margin-top:55px}.signatures span{width:42%;padding-top:8px;border-top:1px solid #889eae;font-size:11px}@media print{body{padding:0}.sheet{border:0}}</style></head><body><main class="sheet"><header><h1>Little Norway Foundation School</h1><p>Brewerville City, Montserrado County, Liberia</p><h2>Student Progress Report Card</h2></header><div class="meta"><div><p><strong>Student:</strong> ${escapeHtml(student ? `${student.firstName} ${student.lastName}` : "Unknown student")}</p><p><strong>Admission number:</strong> ${escapeHtml(student?.admissionNo || "—")}</p></div><div><p><strong>Class:</strong> ${escapeHtml(student?.grade || "—")}</p><p><strong>Academic year:</strong> 2026–2027 · <strong>Term:</strong> ${escapeHtml(report.term)}</p></div></div><table><thead><tr><th>Subject</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table><div class="summary"><div><small>Overall average</small><strong>${Number(report.average).toFixed(1)}%</strong></div><div><small>Class position</small><strong>${Number(report.position)}</strong></div><div><small>Attendance</small><strong>${Number(report.attendance ?? 100)}%</strong></div></div><p><strong>Conduct:</strong> ${escapeHtml(report.conduct)}</p><div class="remarks"><strong>Teacher remarks</strong><p>${escapeHtml(report.remarks)}</p></div><div class="signatures"><span>Class teacher</span><span>Parent / guardian</span></div></main><script>window.onload=()=>window.print();</script></body></html>`;
  const printWindow = window.open("", "_blank");
  if (!printWindow) return notify("Allow pop-ups to print this report card.", "error");
  printWindow.document.write(content);
  printWindow.document.close();
}

function exportJson() {
  downloadFile(`little-norway-school-data-${today}.json`, JSON.stringify({
    school: "Little Norway Foundation School",
    location: "Brewerville City, Montserrado County, Liberia",
    currency: "LRD",
    academicYear: "2026-2027",
    exportedAt: new Date().toISOString(),
    ...db
  }, null, 2), "application/json");
}

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportFinancialCsv() {
  const transactions = selectedFinancialTransactions();
  const rows = [["Date", "Reference", "Description", "Type", "Amount (LRD)"], ...transactions.map(transaction => [transaction.date, transaction.ref, transaction.description, transaction.type, transaction.amount])];
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  downloadFile(`little-norway-financial-report-${today}.csv`, `\uFEFF${csv}`, "text/csv;charset=utf-8");
}

document.querySelectorAll(".class-options").forEach(select => {
  select.innerHTML = CLASSES.map(grade => `<option>${escapeHtml(grade)}</option>`).join("");
});
document.getElementById("gradeFilter").innerHTML += CLASSES.map(grade => `<option>${escapeHtml(grade)}</option>`).join("");
document.getElementById("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const email = data.get("email").toString().trim();
  const password = data.get("password").toString();
  if (account.password && password !== account.password) return notify("The demo password is incorrect.", "error");
  if (account.password && email.toLowerCase() !== account.email.toLowerCase()) return notify("Use the email saved in account settings.", "error");
  sessionStorage.setItem(SESSION_KEY, email);
  setAuthenticated(email);
});
document.getElementById("demoLogin").addEventListener("click", () => {
  sessionStorage.setItem(SESSION_KEY, "Administrator");
  setAuthenticated("Administrator");
});
document.getElementById("profileButton")?.addEventListener("click", openSettings);
document.getElementById("logoutButton")?.addEventListener("click", logout);
document.getElementById("settingsForm")?.addEventListener("submit", event => {
  event.preventEvent?.();
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const password = data.password;
  if (password || data.confirmPassword) {
    if (password !== data.confirmPassword) return notify("Password confirmation does not match.", "error");
    if (password.length < 6) return notify("Password must be at least 6 characters.", "error");
  }
  account = {
    ...account,
    name: data.name.trim(),
    email: data.email.trim(),
    theme: data.theme,
    password: password || account.password
  };
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  applyTheme(account.theme);
  setAuthenticated(account.email);
  document.getElementById("settingsDialog").close();
  notify("Account settings saved.");
});
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showView(button.dataset.go)));
document.getElementById("studentSearch").addEventListener("input", renderStudents);
document.getElementById("gradeFilter").addEventListener("change", renderStudents);
document.getElementById("financialPeriod").addEventListener("change", renderFinancialReport);
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => document.getElementById(button.dataset.close).close()));
document.getElementById("newRecord").addEventListener("click", () => {
  const view = document.querySelector(".nav-item.active")?.dataset.view || "dashboard";
  openDialog(view === "fees" || view === "financial" ? "paymentDialog" : view === "reports" ? "reportDialog" : view === "expenses" ? "expenseDialog" : "studentDialog");
});
document.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => openDialog(button.dataset.open)));
document.getElementById("recordPayment").addEventListener("click", () => openDialog("paymentDialog"));
document.getElementById("recordExpense").addEventListener("click", () => openDialog("expenseDialog"));
document.getElementById("newReport").addEventListener("click", () => openDialog("reportDialog"));
document.getElementById("exportData").addEventListener("click", exportJson);
document.getElementById("exportFinancial").addEventListener("click", exportFinancialCsv);
document.getElementById("printReceiptButton").addEventListener("click", () => window.print());

document.getElementById("studentForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const admissionNo = (data.admissionNo || "").trim();
  if (!admissionNo) return notify("Enter an admission number.", "error");
  if (db.students.some(student => student.id !== data.studentId && student.admissionNo.toLowerCase() === admissionNo.toLowerCase())) {
    return notify("That admission number is already in use.", "error");
  }
  if (data.studentId) {
    const index = db.students.findIndex(student => student.id === data.studentId);
    if (index < 0) return notify("This student could not be found.", "error");
    db.students[index] = {
      ...db.students[index], ...data,
      firstName: data.firstName.trim(), lastName: data.lastName.trim(), admissionNo,
      fees: Number(data.fees)
    };
  } else {
    db.students.push({
      id: newId("stu"), ...data,
      firstName: data.firstName.trim(), lastName: data.lastName.trim(), admissionNo,
      fees: Number(data.fees), status: "Active"
    });
  }
  save();
  event.currentTarget.reset();
  document.getElementById("studentDialog").close();
  renderAll();
  showView("students");
  notify(data.studentId ? "Student information updated." : "Student registration saved.");
});

document.getElementById("paymentForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const student = studentById(data.studentId);
  if (!student) return notify("Select a registered student.", "error");
  const amount = Number(data.amount);
  const balance = balanceFor(student);
  if (amount <= 0 || !Number.isFinite(amount)) return notify("Enter a valid payment amount.", "error");
  if (amount > balance) return notify(`Payment exceeds the outstanding balance of ${money(balance)}.`, "error");
  const payment = { id: newId("LN-R"), studentId: student.id, amount, date: data.date, method: data.method, note: data.note.trim() };
  db.payments.push(payment);
  save();
  event.currentTarget.reset();
  document.getElementById("paymentDialog").close();
  renderAll();
  showReceipt(payment.id);
});

document.getElementById("expenseForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  db.expenses.push({ id: newId("LN-EXP"), description: data.description.trim(), category: data.category, amount: Number(data.amount), date: data.date, note: data.note.trim() });
  save();
  event.currentTarget.reset();
  document.getElementById("expenseDialog").close();
  renderAll();
  notify("Expense record saved.");
});

document.getElementById("reportForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const scores = { math: Number(data.math), language: Number(data.language), science: Number(data.science), social: Number(data.social) };
  const average = Math.round(Object.values(scores).reduce((total, score) => total + score, 0) / Object.keys(scores).length * 10) / 10;
  db.reports.push({
    id: newId("report"), studentId: data.studentId, term: data.term, scores, average,
    position: Number(data.position), conduct: data.conduct, attendance: Number(data.attendance), remarks: data.remarks.trim()
  });
  save();
  event.currentTarget.reset();
  document.getElementById("reportDialog").close();
  renderAll();
  showView("reports");
  notify("Report card saved.");
});

document.addEventListener("click", event => {
  const receiptButton = event.target.closest("[data-receipt]");
  const studentReceiptButton = event.target.closest("[data-receipt-student]");
  const editStudentButton = event.target.closest("[data-edit-student]");
  const reportButton = event.target.closest("[data-report]");
  const deleteButton = event.target.closest("[data-delete-expense]");
  if (editStudentButton) editStudent(editStudentButton.dataset.editStudent);
  if (receiptButton) showReceipt(receiptButton.dataset.receipt);
  if (studentReceiptButton) {
    const payment = db.payments.filter(item => item.studentId === studentReceiptButton.dataset.receiptStudent).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (payment) showReceipt(payment.id);
    else notify("No receipts are available for this student.", "error");
  }
  if (reportButton) printReport(reportButton.dataset.report);
  if (deleteButton && window.confirm("Delete this expense record?")) {
    db.expenses = db.expenses.filter(expense => expense.id !== deleteButton.dataset.deleteExpense);
    save();
    renderAll();
    notify("Expense record deleted.");
  }
});

if (sessionStorage.getItem(SESSION_KEY)) setAuthenticated(sessionStorage.getItem(SESSION_KEY));

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.warn("Offline app setup failed.", error);
    });
  });
}
