import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Users,
  Wallet,
  HeartHandshake,
  Banknote,
  Receipt,
  FileBarChart2,
  Database,
  ShieldCheck,
  LogOut,
  Search,
  Printer,
  Download,
  Mail,
  Trash2,
  FileSpreadsheet,
  Home as HomeIcon,
  UserPlus,
  HelpCircle,
  Lock,
  CheckCircle2,
  AlertCircle,
  Globe,
  ArrowRight,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  Calculator,
  ArrowLeftRight,
  Smartphone,
  CreditCard,
  Building2,
  Upload,
  Phone,
  ClipboardList,
  RotateCcw,
} from "lucide-react";

/* =====================================================================
   CONFIG  (set VITE_API_URL in your frontend .env, e.g. http://localhost:5000/api)
===================================================================== */
const API_URL =
  (import.meta.env && import.meta.env.VITE_API_URL) || "http://localhost:5000/api";
const TOKEN_KEY = "dba_token";

const UMUGABANE_VALUE = 10000;
const UBWIZIGAME_VALUE = 10000;
const INGOBOKA_VALUE = 2000;
const LOAN_RATE = 0.02;
const RWF_PER_USD = 1380; // indicative rate shown on the landing page only
const SUPPORT_EMAIL = "lendat2006@gmail.com";
const SUPPORT_PHONE = "+250788143000";
const EXPENSE_CATEGORIES = ["Guhemba", "Gutwerera", "Gutabara", "Bank charges"];

const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
const setToken = (v) => {
  try {
    localStorage.setItem(TOKEN_KEY, v);
  } catch {
    /* ignore */
  }
};
const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
};

async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Check your internet connection.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* =====================================================================
   SMALL HELPERS
===================================================================== */
const LOGO_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="14" fill="#0038a8"/>
    <circle cx="50" cy="40" r="20" fill="#15803d" opacity="0.35"/>
    <path d="M26 64 C26 50, 74 50, 74 64" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="36" cy="36" r="7" fill="#ffffff"/>
    <circle cx="64" cy="36" r="7" fill="#ffffff"/>
    <circle cx="50" cy="30" r="8" fill="#ff4500"/>
    <text x="50" y="86" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-weight="bold" font-size="16">DBA</text>
  </svg>`
)}`;

const money = (v) => `${Math.round(Number(v) || 0).toLocaleString()} RWF`;
const today = () => new Date().toISOString().slice(0, 10);
const thisMonth = () => today().slice(0, 7);
const dbaDate = (s) => {
  const d = s ? new Date(s) : new Date();
  return isNaN(d.getTime()) ? new Date() : d;
};
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const sum = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);

function downloadFile(content, type, filename) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function openPrint(title, body) {
  const w = window.open("", "_blank", "width=780,height=680");
  if (!w) return false;
  w.document.write(
    `<html><head><title>${esc(title)}</title></head><body style="font-family:Arial,sans-serif;padding:28px;color:#000">${body}<script>window.print()<\/script></body></html>`
  );
  w.document.close();
  return true;
}

function compressImage(file, max = 360) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* =====================================================================
   DOMAIN CALCULATIONS (pure, built from the data the server returns)
===================================================================== */
function makeCalc({ members, savings, ingoboka, loans, repayments, expenses }) {
  const memberById = (id) => members.find((m) => Number(m.id) === Number(id));
  const totalShares = (m) => (Number(m?.umugabane) || 1) + (Number(m?.ubwizigame) || 0);
  const monthlySaving = (m) =>
    (Number(m?.umugabane) || 1) * UMUGABANE_VALUE + (Number(m?.ubwizigame) || 0) * UBWIZIGAME_VALUE;
  const twelveMonthSaving = (m) => monthlySaving(m) * 12;

  const forMember = (arr, id) => arr.filter((x) => Number(x.memberId) === Number(id));
  const savingsTotal = (id) => sum(forMember(savings, id), (s) => s.normalSaving);
  const ingobokaTotal = (id) => sum(forMember(ingoboka, id), (i) => i.amount);
  const penaltiesTotal = (id) => sum(forMember(savings, id), (s) => s.penalty);

  const loanReps = (loanId) => repayments.filter((r) => Number(r.loanId) === Number(loanId));
  const principalPaid = (loanId) => sum(loanReps(loanId), (r) => r.principalPaid);
  const interestPaid = (loanId) => sum(loanReps(loanId), (r) => r.interestPaid);
  const principalBalance = (loan) => Math.max(0, Number(loan.principal || 0) - principalPaid(loan.id));

  const interestAccrued = (loan) => {
    if (loan.status !== "APPROVED" && loan.status !== "PAID") return 0;
    const start = dbaDate(loan.approvedDate || loan.applicationDate);
    const now = new Date();
    const elapsed = Math.max(
      1,
      (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()) + 1
    );
    const rate = Number(loan.rate || LOAN_RATE);
    const paid = interestPaid(loan.id);
    if (principalBalance(loan) <= 0) return paid;
    return Math.max(paid, Math.round(Number(loan.principal || 0) * rate * Math.min(elapsed, loan.months || 12)));
  };
  const interestDue = (loan) => Math.max(0, interestAccrued(loan) - interestPaid(loan.id));
  const monthlyInterest = (loan) => Math.round(principalBalance(loan) * Number(loan.rate || LOAN_RATE));

  const activeLoans = (id) => loans.filter((l) => Number(l.memberId) === Number(id) && l.status === "APPROVED");
  const memberPrincipalBalance = (id) => sum(activeLoans(id), principalBalance);
  const memberLoansTotal = (id) => memberPrincipalBalance(id) + sum(activeLoans(id), interestDue);
  const availableLoan = (m) => (m ? Math.max(0, twelveMonthSaving(m) - memberPrincipalBalance(m.id)) : 0);

  const totalSav = sum(savings, (s) => s.normalSaving);
  const totalIng = sum(ingoboka, (i) => i.amount);
  const totalPen = sum(savings, (s) => s.penalty);
  const totalExp = sum(expenses, (e) => e.amount);
  const totalInt = sum(repayments, (r) => r.interestPaid);
  const activePrincipal = sum(loans.filter((l) => l.status === "APPROVED"), principalBalance);
  const stats = {
    totalMembers: members.length,
    totalSav,
    totalIng,
    totalPen,
    totalExp,
    totalInt,
    activePrincipal,
    availableCash: totalSav + totalIng + totalPen + totalInt - activePrincipal - totalExp,
  };

  const timeline = (id) => {
    const months = new Set();
    forMember(savings, id).forEach((s) => months.add(s.month));
    forMember(ingoboka, id).forEach((i) => months.add(i.month));
    let cumulative = 0;
    return Array.from(months)
      .sort()
      .map((month) => {
        const sav = sum(forMember(savings, id).filter((s) => s.month === month), (s) => s.normalSaving);
        const ing = sum(forMember(ingoboka, id).filter((i) => i.month === month), (i) => i.amount);
        const pen = sum(forMember(savings, id).filter((s) => s.month === month), (s) => s.penalty);
        cumulative += sav + ing;
        return { month, sav, ing, pen, cumulative };
      });
  };

  return {
    memberById, totalShares, monthlySaving, twelveMonthSaving, savingsTotal, ingobokaTotal,
    penaltiesTotal, principalPaid, interestPaid, principalBalance, interestAccrued, interestDue,
    monthlyInterest, memberPrincipalBalance, memberLoansTotal, availableLoan, stats, timeline,
  };
}

/* ---------- printing & exports ---------- */
function printStatement(calc, id) {
  const m = calc.memberById(id);
  if (!m) return;
  openPrint(
    `DBA Statement - ${m.fullName}`,
    `<h2 style="color:#0038a8;margin-bottom:4px">DUFASHANYE BAREZI AGAHENEREZO (DBA)</h2>
     <p style="margin-top:0;color:#333">Official Member Financial Statement</p><hr/>
     <p><b>Reg No:</b> ${esc(m.registrationNumber)} | <b>Name:</b> ${esc(m.fullName)} | <b>Phone:</b> ${esc(m.phone)}</p>
     <p><b>Umugabane:</b> ${m.umugabane || 1} | <b>Ubwizigame:</b> ${m.ubwizigame || 0} | <b>Total Shares:</b> ${calc.totalShares(m)}</p>
     <table border="1" cellspacing="0" cellpadding="8" style="width:100%;border-collapse:collapse;margin-top:16px">
       <tr style="background:#f4f6f8"><th align="left">Category</th><th align="right">Amount</th></tr>
       <tr><td>Total Normal Savings</td><td align="right">${money(calc.savingsTotal(m.id))}</td></tr>
       <tr><td>Total Ingoboka</td><td align="right">${money(calc.ingobokaTotal(m.id))}</td></tr>
       <tr><td>Total Penalties</td><td align="right">${money(calc.penaltiesTotal(m.id))}</td></tr>
       <tr><td>Outstanding Loan Balance</td><td align="right">${money(calc.memberLoansTotal(m.id))}</td></tr>
     </table>
     <p style="margin-top:24px;font-size:12px;color:#333">Generated on ${new Date().toLocaleDateString()}</p>`
  );
}

function printReceipt(calc, s) {
  const m = calc.memberById(s.memberId);
  openPrint(
    "DBA Payment Receipt",
    `<h3 style="color:#0038a8">DUFASHANYE BAREZI AGAHENEREZO</h3><p><b>Contribution Receipt</b></p><hr/>
     <p><b>Member:</b> ${esc(m?.fullName)} (${esc(m?.registrationNumber)})</p>
     <p><b>Month:</b> ${esc(s.month)}</p><p><b>Payment Date:</b> ${esc(s.paymentDate)}</p>
     <p><b>Normal Saving:</b> ${money(s.normalSaving)}</p><p><b>Late Penalty:</b> ${money(s.penalty)}</p>
     <p><b>Total Received:</b> <b>${money(s.totalReceived)}</b></p>`
  );
}

function exportCsv(calc, members) {
  const rows = [
    ["Reg No", "Full Name", "Phone", "Umugabane", "Ubwizigame", "Total Savings", "Total Ingoboka", "Penalties", "Outstanding Loan"],
    ...members.map((m) => [
      m.registrationNumber, m.fullName, m.phone, m.umugabane || 1, m.ubwizigame || 0,
      calc.savingsTotal(m.id), calc.ingobokaTotal(m.id), calc.penaltiesTotal(m.id), calc.memberLoansTotal(m.id),
    ]),
  ];
  downloadFile(
    "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\n"),
    "text/csv;charset=utf-8;",
    `DBA_Financial_Report_${today()}.csv`
  );
}

/* =====================================================================
   TRANSLATIONS (public landing page)
===================================================================== */
const TR = {
  en: {
    org: "DUFASHANYE BAREZI AGAHENEREZO",
    nav: ["Personal", "Business", "About", "Support", "Report a concern"],
    login: "Login",
    open: "Open account",
    logout: "Logout",
    heroTitle: "Shared discipline for everyone, anywhere.",
    heroSub:
      "Manage Umugabane, Ubwizigame, Ingoboka, loans, repayments and expenses in one clear workspace built for your cooperative.",
    cta1: "Become a DBA member",
    cta2: "See how it works",
    standards: "Contribution standards",
    std: [
      ["Umugabane", "10,000 RWF", "Monthly share"],
      ["Ubwizigame", "10,000 RWF", "Per share, up to 10"],
      ["Ingoboka", "2,000 RWF", "Solidarity fund"],
      ["Loan interest", "2% / month", "Paid after the 10th: +20%"],
    ],
    howTitle: "Four simple steps to a disciplined savings life",
    howSub: "From your first registration to your first loan, every step is recorded and visible to you.",
    steps: [
      ["Register", "Open your member account with your name, phone number and the number of Ubwizigame shares you want."],
      ["Contribute monthly", "Pay Umugabane, your Ubwizigame shares and Ingoboka on or before the 10th of each month."],
      ["Build your limit", "Your loan limit grows to 12 months of your normal savings."],
      ["Borrow and repay", "Apply, get approved, then repay capital and 2% monthly interest on the balance."],
    ],
    rolesTitle: "Savings tailored for you",
    rolesSub: "Whatever you do, DBA gives you the same clear rules and the same transparent records.",
    roles: [
      ["Teachers and professionals", "Build steady monthly savings with clear share tracking."],
      ["Small businesses", "Grow through disciplined tontine credit and transparent records."],
      ["Diaspora members", "Stay connected from afar with structured monthly contributions and statements."],
      ["Farmers and cooperatives", "Cultivate your future through solidarity and timely repayments."],
    ],
    featTitle: "Everything your cooperative needs in one place",
    featSub: "Simple tools that replace notebooks, spreadsheets and guesswork.",
    feats: [
      ["Monthly tracking", "Record every contribution cleanly, with late penalties calculated for you."],
      ["Statements and receipts", "Print member statements and payment receipts in one click."],
      ["CSV and JSON exports", "Download spreadsheets and full backups whenever you need them."],
      ["Loan and repayment ledger", "Track capital and 2% monthly interest separately."],
      ["Expenses and Ingoboka", "Keep the solidarity fund and operating costs apart."],
    ],
    portal: "Open the member / admin portal",
    shareTitle: "Share rules you can fully control",
    shareDesc:
      "Track Umugabane, Ubwizigame shares (up to 10), Ingoboka, loan capacity and late penalties with full clarity.",
    shareList: ["12-month loan limit", "Instant statement and receipt printing", "Separate capital and interest logs", "20% penalty after the 10th"],
    saveTitle: "A savings structure that builds discipline",
    saveDesc:
      "Structured monthly savings of 10,000 RWF Umugabane plus 10,000 RWF per Ubwizigame share, with a separate 2,000 RWF Ingoboka.",
    saveCards: [
      ["Security", "Savings, Ingoboka, penalties and expenses are tracked separately."],
      ["Stability", "Records live in a secure online database with backup exports."],
    ],
    calcTitle: "Plan your loan with our calculator",
    calcSub: "Enter the amount, period and rate to see what each month would cost.",
    fxTitle: "Quick currency check",
    eligTitle: "Check your loan eligibility",
    eligDesc: "You can borrow up to 12 months of your normal Umugabane and Ubwizigame savings, at 2% monthly interest.",
    aboutTitle: "About DBA",
    aboutText:
      "Dufashanye Barezi Agahenerezo is a member-owned tontine. We save together every month, support each other through Ingoboka, and lend to members at a fair, published rate.",
    aboutPoints: ["Member-owned and transparent", "Fair, published loan rules", "Every payment recorded and receipted"],
    faqTitle: "Frequently asked questions",
    faqs: [
      ["What contributions and shares do you offer?", "Umugabane is 10,000 RWF per month, Ubwizigame is 10,000 RWF per share per month (up to 10 shares), and Ingoboka is 2,000 RWF per month."],
      ["How can I contact support?", `Sign in and use the Help page, or write to ${SUPPORT_EMAIL}.`],
      ["How are loan limits and late penalties calculated?", "Your loan limit equals 12 months of normal savings, at 2% monthly interest. Payments made after the 10th carry a 20% penalty."],
    ],
    appTitle: "Use DBA from any browser or phone",
    appSub: "The layout adapts to desktop, tablet and mobile screens.",
    contactTitle: "Support and confidential reporting",
    contactSub: "Questions, complaints or concerns about how the cooperative is run? Reach us directly.",
    hours: "Mon-Fri 9AM-5PM, Sat 9AM-1PM, Sun closed",
    motto: "Financially transforming lives",
  },
  rw: {
    org: "DUFASHANYE BAREZI AGAHENEREZO",
    nav: ["Abanyamuryango", "Ubucuruzi", "Abo Turi Bo", "Ubufasha", "Gutanga Amakuru"],
    login: "Injira",
    open: "Fungura konti",
    logout: "Sohoka",
    heroTitle: "Ikinyabupfura cy'ubwizigame kuri buri wese, aho ari hose.",
    heroSub:
      "Cunga Umugabane, Ubwizigame, Ingoboka, inguzanyo, kwishyura n'amafaranga yasohotse mu rubuga rumwe rusobanutse.",
    cta1: "Ba umunyamuryango wa DBA",
    cta2: "Reba uko bikora",
    standards: "Imisanzu isanzwe",
    std: [
      ["Umugabane", "10,000 RWF", "Ku kwezi"],
      ["Ubwizigame", "10,000 RWF", "Ku mugabane, kugeza ku 10"],
      ["Ingoboka", "2,000 RWF", "Ikigega cy'ubufatanye"],
      ["Inyungu y'inguzanyo", "2% / ukwezi", "Nyuma y'itariki 10: +20%"],
    ],
    howTitle: "Intambwe enye zoroshye zo kwizigama neza",
    howSub: "Kuva wiyandikisha kugeza ubonye inguzanyo, byose birandikwa kandi ukabibona.",
    steps: [
      ["Iyandikishe", "Fungura konti n'amazina yawe, telefoni n'umubare w'imigabane y'Ubwizigame ushaka."],
      ["Tanga umusanzu buri kwezi", "Ishyura Umugabane, Ubwizigame na Ingoboka bitarenze itariki 10 y'ukwezi."],
      ["Wubake ubushobozi", "Inguzanyo ushobora gufata ingana n'ubwizigame bw'amezi 12."],
      ["Fata inguzanyo wishyure", "Saba, wemererwe, hanyuma wishyure igishoro n'inyungu ya 2% ku kwezi."],
    ],
    rolesTitle: "Ubwizigame bujyanye n'icyo ukora",
    rolesSub: "Uko waba ukora kose, DBA iguha amategeko n'inyandiko bisobanutse.",
    roles: [
      ["Abarimu n'abakozi", "Kwiyubaka binyuze mu bwizigame buhoraho no gukurikirana imigabane."],
      ["Ubucuruzi buto", "Gukura binyuze mu nguzanyo z'ikimina n'inyandiko zisobanutse."],
      ["Abari muri diaspora", "Gukomeza gukurikirana ubwizigame bwawe aho uri hose."],
      ["Abahinzi n'amakoperative", "Gutegura ejo hazaza binyuze mu bufatanye no kwishyura ku gihe."],
    ],
    featTitle: "Ibyo ikimina cyawe gikeneye byose ahantu hamwe",
    featSub: "Ibikoresho byoroshye bisimbura amakayi n'imbonerahamwe zigoye.",
    feats: [
      ["Gukurikirana buri kwezi", "Andika imisanzu neza, ibihano by'ubukererwe bikibarirwa."],
      ["Inyemezabwishyu n'amafishi", "Capa amafishi n'inyemezabwishyu byihuse."],
      ["Gukuramo CSV na JSON", "Bika kopi z'amakuru yose igihe ushakiye."],
      ["Inguzanyo no kwishyura", "Kurikirana igishoro n'inyungu ya 2% ukwazo."],
      ["Ingoboka n'amafaranga yasohotse", "Tandukanya ibigega neza."],
    ],
    portal: "Fungura urubuga rw'abanyamuryango / Admin",
    shareTitle: "Amategeko y'imigabane wigenzurira",
    shareDesc: "Kurikirana Umugabane, imigabane y'Ubwizigame (kugeza ku 10), Ingoboka n'ibihano by'ubukererwe.",
    shareList: ["Imbibi z'inguzanyo y'amezi 12", "Capa amafishi n'inyemezabwishyu", "Igishoro n'inyungu bitandukanye", "Igihano cya 20% nyuma y'itariki 10"],
    saveTitle: "Uburyo bw'ubwizigame bwubaka ikinyabupfura",
    saveDesc: "Umugabane 10,000 RWF n'Ubwizigame 10,000 RWF ku mugabane, hamwe na Ingoboka ya 2,000 RWF.",
    saveCards: [
      ["Umutekano", "Ubwizigame, Ingoboka, ibihano n'amafaranga yasohotse bikurikiranwa ukwabyo."],
      ["Ubudahungabana", "Amakuru abikwa kuri murandasi mu buryo bwizewe, hakaba na kopi."],
    ],
    calcTitle: "Bara inguzanyo yawe ukoresheje imashini ibara",
    calcSub: "Andika umubare, igihe n'inyungu urebe ibyo uzishyura buri kwezi.",
    fxTitle: "Ivunjisha ryihuse",
    eligTitle: "Reba ubushobozi bwo kuguza",
    eligDesc: "Ushobora kuguza ingana n'ubwizigame bw'amezi 12, ku nyungu ya 2% ku kwezi.",
    aboutTitle: "Abo turi bo",
    aboutText:
      "Dufashanye Barezi Agahenerezo ni ikimina cy'abanyamuryango. Twizigama buri kwezi, dufashanya binyuze muri Ingoboka, kandi tuguriza abanyamuryango ku nyungu isobanutse.",
    aboutPoints: ["Ni icy'abanyamuryango kandi kirasobanutse", "Amategeko y'inguzanyo asobanutse", "Buri musanzu urandikwa ugatangirwa inyemezabwishyu"],
    faqTitle: "Ibibazo bikunze kubazwa",
    faqs: [
      ["Ni iyihe misanzu n'imigabane itangwa?", "Umugabane ni 10,000 RWF ku kwezi, Ubwizigame ni 10,000 RWF ku mugabane (kugeza ku 10), Ingoboka ni 2,000 RWF ku kwezi."],
      ["Nabona nte ubufasha?", `Injira ukoreshe urupapuro rw'Ubufasha, cyangwa wandike kuri ${SUPPORT_EMAIL}.`],
      ["Inguzanyo n'igihano cy'ubukererwe bibarwa bite?", "Inguzanyo ingana n'ubwizigame bw'amezi 12 ku nyungu ya 2% ku kwezi. Kwishyura nyuma y'itariki 10 hiyongeraho 20%."],
    ],
    appTitle: "Koresha DBA kuri mudasobwa cyangwa telefoni",
    appSub: "Urubuga ruhuza n'ubunini bw'ikinyamakuru cyose.",
    contactTitle: "Ubufasha no gutanga amakuru mu ibanga",
    contactSub: "Ufite ikibazo, ikirego cyangwa impungenge ku miyoborere? Twandikire.",
    hours: "Kuwa 1-5: 9AM-5PM, Kuwa 6: 9AM-1PM, Ku cyumweru: Hafunze",
    motto: "Guhindura imibereho binyuze mu bwizigame",
  },
};

/* =====================================================================
   UI PRIMITIVES
===================================================================== */
const TONE = {
  blue: { border: "border-l-[#0038a8]", text: "text-[#0038a8]", bg: "bg-[#0038a8]" },
  green: { border: "border-l-[#15803d]", text: "text-[#15803d]", bg: "bg-[#15803d]" },
  orange: { border: "border-l-[#ff4500]", text: "text-[#ff4500]", bg: "bg-[#ff4500]" },
};
const BTN = {
  primary: "bg-[#0038a8] hover:bg-[#002878] text-white",
  success: "bg-[#15803d] hover:bg-[#166534] text-white",
  danger: "bg-[#ff4500] hover:bg-[#d93b00] text-white",
  light: "bg-white hover:bg-slate-100 text-[#0038a8] border border-slate-200",
  outline: "bg-transparent hover:bg-white/10 text-white border border-white/50",
};

function Btn({ variant = "primary", size = "md", className = "", ...props }) {
  const sz = size === "sm" ? "px-3 py-1.5 text-xs" : size === "lg" ? "px-6 py-3.5 text-base" : "px-5 py-2.5 text-sm";
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0038a8] ${sz} ${BTN[variant]} ${className}`}
    />
  );
}

function Field({ label, as: Tag = "input", className = "", children, ...props }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</span>
      <Tag
        {...props}
        className={`w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0038a8] focus:ring-2 focus:ring-[#0038a8]/25 read-only:bg-slate-100 ${className}`}
      >
        {children}
      </Tag>
    </label>
  );
}

function Card({ title, action, children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          {title && <h2 className="text-lg font-bold text-[#0038a8]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function Note({ tone = "blue", children }) {
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${TONE[tone].border} bg-slate-50 p-4 text-sm leading-relaxed text-slate-800`}>
      {children}
    </div>
  );
}

function Stat({ label, value, tone = "blue" }) {
  return (
    <div className={`rounded-xl border border-slate-200 border-l-4 ${TONE[tone].border} bg-white p-5`}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-xl font-bold ${TONE[tone].text}`}>{value}</p>
    </div>
  );
}

function Mini({ label, children, tone }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <span className="block text-xs text-slate-500">{label}</span>
      <strong className={`text-sm ${tone ? TONE[tone].text : "text-slate-900"}`}>{children}</strong>
    </div>
  );
}

function Badge({ tone = "blue", children }) {
  return <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold text-white ${TONE[tone].bg}`}>{children}</span>;
}

function Empty({ children }) {
  return <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</p>;
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#0038a8] focus:outline-none focus:ring-2 focus:ring-[#0038a8]/25"
      />
    </div>
  );
}

function Modal({ title, icon: Icon = Lock, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true">
      <div className="my-8 w-full max-w-md rounded-2xl border-2 border-[#0038a8] bg-white p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5 text-[#0038a8]">
            <Icon className="h-5 w-5" />
            <h2 className="text-lg font-bold">{title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function MemberSelect({ members, ...props }) {
  return (
    <Field as="select" {...props}>
      <option value="">Select member</option>
      {members.map((m) => (
        <option key={m.id} value={m.id}>
          {m.registrationNumber} - {m.fullName}
        </option>
      ))}
    </Field>
  );
}

const UbwizigameSelect = (props) => (
  <Field as="select" label="Number of Ubwizigame (0 - 10)" {...props}>
    {Array.from({ length: 11 }, (_, i) => (
      <option key={i} value={i}>
        {i}
      </option>
    ))}
  </Field>
);

/* =====================================================================
   LANDING PAGE (public)
===================================================================== */
function Section({ id, soft, children }) {
  return (
    <section id={id} className={`scroll-mt-20 py-20 sm:py-28 ${soft ? "border-y border-slate-200 bg-slate-50" : "bg-white"}`}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  );
}

function Heading({ title, sub, light }) {
  return (
    <div className="mb-14 max-w-2xl">
      <h2 className={`text-3xl font-bold leading-tight sm:text-4xl ${light ? "text-white" : "text-[#0038a8]"}`}>{title}</h2>
      {sub && <p className={`mt-4 text-base leading-relaxed sm:text-lg ${light ? "text-white/85" : "text-slate-600"}`}>{sub}</p>}
    </div>
  );
}

function Landing({ t, openAuth }) {
  const [principal, setPrincipal] = useState(300000);
  const [tenure, setTenure] = useState(6);
  const [ratePct, setRatePct] = useState(2);
  const [showSchedule, setShowSchedule] = useState(false);
  const [fxRwf, setFxRwf] = useState(138000);
  const [openFaq, setOpenFaq] = useState(0);

  const loan = useMemo(() => {
    const p = Math.max(0, Number(principal) || 0);
    const n = Math.min(60, Math.max(1, Math.floor(Number(tenure)) || 1));
    const r = Math.max(0, Number(ratePct) || 0) / 100;
    const part = p / n;
    const schedule = Array.from({ length: n }, (_, i) => {
      const interest = Math.round((p - part * i) * r);
      return { month: i + 1, principal: Math.round(part), interest, total: Math.round(part) + interest };
    });
    const totalInterest = sum(schedule, (s) => s.interest);
    const totalPayable = Math.round(p) + totalInterest;
    return { schedule, totalInterest, totalPayable, avg: Math.round(totalPayable / n) };
  }, [principal, tenure, ratePct]);

  const usd = (Math.max(0, Number(fxRwf) || 0) / RWF_PER_USD).toFixed(2);
  const roleBars = ["border-t-[#0038a8]", "border-t-[#15803d]", "border-t-[#ff4500]", "border-t-[#0038a8]"];

  return (
    <main className="flex-1">
      {/* HERO */}
      <section className="bg-[#0038a8] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">{t.heroTitle}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">{t.heroSub}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Btn variant="danger" size="lg" onClick={() => openAuth("register")}>
                {t.cta1} <ArrowRight className="h-4 w-4" />
              </Btn>
              <a
                href="#how"
                className="inline-flex items-center rounded-lg border border-white/50 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/10"
              >
                {t.cta2}
              </a>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-2xl border-2 border-[#15803d] bg-white p-6 text-slate-900 sm:p-8">
              <h2 className="mb-5 text-lg font-bold text-[#0038a8]">{t.standards}</h2>
              <dl className="divide-y divide-slate-200">
                {t.std.map(([name, value, note], i) => (
                  <div key={name} className="flex items-baseline justify-between gap-4 py-4">
                    <div>
                      <dt className="font-semibold">{name}</dt>
                      <dd className="text-sm text-slate-500">{note}</dd>
                    </div>
                    <span className={`text-lg font-bold ${i === 3 ? "text-[#ff4500]" : i === 0 ? "text-[#15803d]" : "text-[#0038a8]"}`}>
                      {value}
                    </span>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <Section id="how">
        <Heading title={t.howTitle} sub={t.howSub} />
        <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {t.steps.map(([title, desc], i) => (
            <li key={title} className="rounded-2xl border border-slate-200 p-7">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#15803d] text-base font-bold text-white">{i + 1}</span>
              <h3 className="mt-5 text-lg font-bold text-[#0038a8]">{title}</h3>
              <p className="mt-3 leading-relaxed text-slate-600">{desc}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* PERSONAL / ROLES */}
      <Section id="personal" soft>
        <Heading title={t.rolesTitle} sub={t.rolesSub} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.roles.map(([title, desc], i) => (
            <div key={title} className={`flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 ${roleBars[i]} bg-white p-7`}>
              <div>
                <h3 className="text-lg font-bold text-[#0038a8]">{title}</h3>
                <p className="mt-3 leading-relaxed text-slate-600">{desc}</p>
              </div>
              <button type="button" onClick={() => openAuth("login")} className="mt-8 cursor-pointer self-start text-sm font-bold text-[#ff4500] hover:underline">
                {t.login}
              </button>
            </div>
          ))}
        </div>
      </Section>

      {/* BUSINESS / FEATURES */}
      <Section id="business">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold leading-tight text-[#0038a8] sm:text-4xl">{t.featTitle}</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-600">{t.featSub}</p>
          </div>
          <Btn onClick={() => openAuth("login")}>{t.portal}</Btn>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {t.feats.map(([title, desc]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-7">
              <h3 className="text-lg font-bold text-[#0038a8]">{title}</h3>
              <p className="mt-3 leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* SHARES + SAVINGS */}
      <Section soft>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 border-l-4 border-l-[#0038a8] bg-white p-8 sm:p-10">
            <div className="flex items-center gap-3 text-[#0038a8]">
              <CreditCard className="h-6 w-6" />
              <h2 className="text-2xl font-bold">{t.shareTitle}</h2>
            </div>
            <p className="mt-4 leading-relaxed text-slate-600">{t.shareDesc}</p>
            <ul className="mt-6 space-y-3">
              {t.shareList.map((x) => (
                <li key={x} className="flex items-start gap-2.5 text-slate-800">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d]" />
                  {x}
                </li>
              ))}
            </ul>
            <Btn className="mt-8" onClick={() => openAuth("login")}>{t.login}</Btn>
          </div>
          <div className="rounded-2xl border border-slate-200 border-l-4 border-l-[#15803d] bg-white p-8 sm:p-10">
            <div className="flex items-center gap-3 text-[#15803d]">
              <Wallet className="h-6 w-6" />
              <h2 className="text-2xl font-bold">{t.saveTitle}</h2>
            </div>
            <p className="mt-4 leading-relaxed text-slate-600">{t.saveDesc}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {t.saveCards.map(([title, desc]) => (
                <div key={title} className="rounded-xl border border-slate-200 p-4">
                  <strong className="text-[#15803d]">{title}</strong>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
                </div>
              ))}
            </div>
            <Btn variant="success" className="mt-8" onClick={() => openAuth("register")}>{t.open}</Btn>
          </div>
        </div>
      </Section>

      {/* LOAN CALCULATOR */}
      <Section id="loan-calculator">
        <Heading title={t.calcTitle} sub={t.calcSub} />
        <Card>
          <div className="mb-3 flex items-center gap-2.5 text-[#0038a8]">
            <Calculator className="h-5 w-5" />
            <span className="font-bold">Loan calculator</span>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Loan amount (RWF)" type="number" min={0} value={principal} onChange={(e) => setPrincipal(e.target.value)} />
            <Field label="Loan tenure (months)" type="number" min={1} max={60} value={tenure} onChange={(e) => setTenure(e.target.value)} />
            <Field label="Rate (%) per month" type="number" min={0} step="0.5" value={ratePct} onChange={(e) => setRatePct(e.target.value)} />
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            <Stat tone="green" label="Average monthly payment" value={money(loan.avg)} />
            <Stat tone="blue" label="Total amount to pay" value={money(loan.totalPayable)} />
            <Stat tone="orange" label="Total interest" value={money(loan.totalInterest)} />
          </div>
          <p className="mt-4 text-sm text-slate-500">Interest is charged each month on the remaining balance, with equal capital instalments.</p>
          <Btn className="mt-6" onClick={() => setShowSchedule((s) => !s)}>
            {showSchedule ? "Hide loan schedule" : "Show loan schedule"}
          </Btn>
          {showSchedule && (
            <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200">
              {loan.schedule.map((r) => (
                <div key={r.month} className="flex flex-wrap justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-bold">Month {r.month}</span>
                  <span>Capital {money(r.principal)}</span>
                  <span className="text-[#ff4500]">Interest {money(r.interest)}</span>
                  <span className="font-bold text-[#15803d]">Total {money(r.total)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <Card>
            <div className="mb-5 flex items-center gap-2.5 text-[#0038a8]">
              <ArrowLeftRight className="h-5 w-5" />
              <h2 className="text-lg font-bold">{t.fxTitle}</h2>
            </div>
            <p className="mb-4 text-sm text-slate-500">Indicative rate: 1 USD is about {RWF_PER_USD.toLocaleString()} RWF</p>
            <Field label="Amount (RWF)" type="number" min={0} value={fxRwf} onChange={(e) => setFxRwf(e.target.value)} />
            <div className="mt-5 rounded-xl border border-slate-200 p-4">
              <span className="block text-sm text-slate-500">You get (USD)</span>
              <strong className="text-2xl text-[#15803d]">${usd}</strong>
            </div>
          </Card>
          <div className="flex flex-col justify-between rounded-2xl border-b-4 border-[#ff4500] bg-[#0038a8] p-8 text-white sm:p-10">
            <div>
              <h2 className="text-2xl font-bold">{t.eligTitle}</h2>
              <p className="mt-4 leading-relaxed text-white/90">{t.eligDesc}</p>
            </div>
            <Btn variant="light" className="mt-8 self-start" onClick={() => openAuth("login")}>{t.login}</Btn>
          </div>
        </div>
      </Section>

      {/* ABOUT */}
      <Section id="about" soft>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold leading-tight text-[#0038a8] sm:text-4xl">{t.aboutTitle}</h2>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">{t.aboutText}</p>
          </div>
          <ul className="space-y-4">
            {t.aboutPoints.map((p) => (
              <li key={p} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 font-semibold text-slate-800">
                <ShieldCheck className="h-6 w-6 shrink-0 text-[#15803d]" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq">
        <h2 className="mb-10 text-3xl font-bold text-[#0038a8] sm:text-4xl">{t.faqTitle}</h2>
        <div className="max-w-3xl space-y-3">
          {t.faqs.map(([q, a], i) => {
            const isOpen = openFaq === i;
            return (
              <div key={q} className="rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-bold text-[#0038a8]"
                >
                  <span>{q}</span>
                  {isOpen ? <ChevronUp className="h-5 w-5 shrink-0" /> : <ChevronDown className="h-5 w-5 shrink-0" />}
                </button>
                {isOpen && <p className="border-t border-slate-100 px-5 py-4 leading-relaxed text-slate-600">{a}</p>}
              </div>
            );
          })}
        </div>
      </Section>

      {/* APP BANNER + CONTACT */}
      <section id="contact" className="scroll-mt-20 bg-[#15803d] py-20 text-white sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-2">
            <div className="flex items-start gap-4">
              <Smartphone className="mt-1 h-8 w-8 shrink-0" />
              <div>
                <h2 className="text-2xl font-bold sm:text-3xl">{t.appTitle}</h2>
                <p className="mt-3 text-white/90">{t.appSub}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Btn variant="light" onClick={() => openAuth("login")}>{t.login}</Btn>
                  <Btn variant="danger" onClick={() => openAuth("register")}>{t.open}</Btn>
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-7">
              <h2 className="text-xl font-bold">{t.contactTitle}</h2>
              <p className="mt-2 text-white/90">{t.contactSub}</p>
              <ul className="mt-5 space-y-2 font-semibold">
                <li className="flex items-center gap-2.5"><Phone className="h-4 w-4" /> 4455 / {SUPPORT_PHONE}</li>
                <li className="flex items-center gap-2.5"><Mail className="h-4 w-4" /> {SUPPORT_EMAIL}</li>
              </ul>
              <p className="mt-3 text-sm text-white/80">{t.hours}</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

/* =====================================================================
   HEADER / FOOTER / AUTH
===================================================================== */
const NAV_ANCHORS = ["#personal", "#business", "#about", "#faq", "#contact"];

function Header({ t, lang, setLang, user, member, openAuth, onLogout, menuOpen, setMenuOpen }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <img src={LOGO_SVG} alt="DBA logo" className="h-10 w-10 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[#0038a8] sm:text-base">{t.org}</div>
            <div className="text-xs font-semibold text-[#15803d]">DBA</div>
          </div>
        </div>

        {!user && (
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {t.nav.map((label, i) => (
              <a key={label} href={NAV_ANCHORS[i]} className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0038a8]">
                {label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 text-xs">
            <Globe className="mx-1.5 h-3.5 w-3.5 text-slate-500" />
            {[["en", "ENG"], ["rw", "KIN"]].map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 font-bold ${lang === code ? "bg-[#0038a8] text-white" : "text-slate-600 hover:text-[#0038a8]"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {!user ? (
            <>
              <Btn variant="light" size="sm" className="hidden sm:inline-flex" onClick={() => openAuth("login")}>{t.login}</Btn>
              <Btn variant="danger" size="sm" className="hidden sm:inline-flex" onClick={() => openAuth("register")}>{t.open}</Btn>
            </>
          ) : (
            <>
              <span className="hidden rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-[#0038a8] md:inline-block">
                {user.role === "Administrator" ? `Admin: ${user.username}` : `${member?.registrationNumber || ""} ${member?.fullName || ""}`}
              </span>
              <Btn variant="danger" size="sm" onClick={onLogout}>
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t.logout}</span>
              </Btn>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="cursor-pointer rounded-lg border border-slate-200 p-2 text-[#0038a8] lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {!user && menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col">
            {t.nav.map((label, i) => (
              <a key={label} href={NAV_ANCHORS[i]} onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-semibold text-slate-700 hover:bg-slate-100">
                {label}
              </a>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:hidden">
            <Btn variant="light" onClick={() => { setMenuOpen(false); openAuth("login"); }}>{t.login}</Btn>
            <Btn variant="danger" onClick={() => { setMenuOpen(false); openAuth("register"); }}>{t.open}</Btn>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer({ t }) {
  const cols = [
    ["Savings", ["Umugabane (10,000 RWF/mo)", "Ubwizigame shares (up to 10)", "Ingoboka (2,000 RWF/mo)", "Statements and receipts"]],
    ["Loans", ["12-month loan eligibility", "2% monthly interest", "Capital and interest repayments", "CSV and JSON exports"]],
    ["Cooperative", ["20% penalty after the 10th", "Expense categories", "Member support desk"]],
  ];
  return (
    <footer className="mt-auto border-t-4 border-[#15803d] bg-[#0038a8] text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 text-sm sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-bold">
            <Building2 className="h-5 w-5 text-[#ff4500]" />
            {t.motto}
          </div>
          <p className="text-white/80">{t.org}</p>
        </div>
        {cols.map(([title, items]) => (
          <div key={title} className="space-y-2">
            <h3 className="font-bold">{title}</h3>
            {items.map((i) => (
              <p key={i} className="text-white/80">{i}</p>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-white/15 bg-black/25 px-5 py-4 text-xs text-white/80">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2">
          <span>Copyright {new Date().getFullYear()} {t.org}</span>
          <span>{SUPPORT_EMAIL}</span>
        </div>
      </div>
    </footer>
  );
}

function AuthModal({ mode, setMode, onClose, onDone, notify }) {
  const [role, setRole] = useState("Administrator");
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signup, setSignup] = useState({ fullName: "", phone: "", email: "", nationalId: "", ubwizigame: 1, password: "" });
  const [busy, setBusy] = useState(false);
  const setS = (k) => (e) => setSignup((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r =
        mode === "login"
          ? await api("/auth/login", { method: "POST", body: { role, id: loginId, password: loginPassword } })
          : await api("/auth/register", { method: "POST", body: signup });
      await onDone(r, mode === "register" ? r.registrationNumber : null);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={mode === "login" ? "Sign in to DBA" : "Create your DBA account"} onClose={onClose}>
      {mode === "login" ? (
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-2 gap-2">
            {["Administrator", "Member"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm font-semibold ${role === r ? "border-[#0038a8] bg-[#0038a8] text-white" : "border-slate-300 bg-white text-slate-800"}`}
              >
                {r}
              </button>
            ))}
          </div>
          <Field
            label={role === "Administrator" ? "Admin username" : "Member ID (e.g. DBA001) or phone"}
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            autoComplete="username"
            required
          />
          <Field label="Password" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} autoComplete="current-password" required />
          <Btn type="submit" variant="success" className="w-full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</Btn>
          <p className="text-center text-sm text-slate-600">
            New here?{" "}
            <button type="button" onClick={() => setMode("register")} className="cursor-pointer font-bold text-[#ff4500] hover:underline">
              Create an account
            </button>
          </p>
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <Field label="Full names" value={signup.fullName} onChange={setS("fullName")} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" value={signup.phone} onChange={setS("phone")} placeholder="078..." required />
            <Field label="Email (optional)" type="email" value={signup.email} onChange={setS("email")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="National ID (optional)" value={signup.nationalId} onChange={setS("nationalId")} />
            <UbwizigameSelect value={signup.ubwizigame} onChange={setS("ubwizigame")} />
          </div>
          <Field label="Password (min 6 characters)" type="password" value={signup.password} onChange={setS("password")} autoComplete="new-password" minLength={6} required />
          <Btn type="submit" variant="danger" className="w-full" disabled={busy}>{busy ? "Creating account..." : "Open member account"}</Btn>
          <p className="text-center text-sm text-slate-600">
            Already a member?{" "}
            <button type="button" onClick={() => setMode("login")} className="cursor-pointer font-bold text-[#0038a8] hover:underline">
              Sign in
            </button>
          </p>
        </form>
      )}
    </Modal>
  );
}

/* =====================================================================
   ADMIN PAGES
===================================================================== */
function AdminDashboard({ calc, data, setPage }) {
  const s = calc.stats;
  const pending = data.loans.filter((l) => l.status === "PENDING").length;
  const cards = [
    ["Total members", s.totalMembers, "blue"],
    ["Normal savings", money(s.totalSav), "green"],
    ["Ingoboka fund", money(s.totalIng), "blue"],
    ["Penalties", money(s.totalPen), "orange"],
    ["Active loans principal", money(s.activePrincipal), "blue"],
    ["Loan interest collected", money(s.totalInt), "green"],
    ["Total expenses", money(s.totalExp), "orange"],
    ["Available cash", money(s.availableCash), "green"],
  ];
  const bars = [
    ["Normal savings (Umugabane + Ubwizigame)", s.totalSav, "bg-[#15803d]"],
    ["Ingoboka solidarity fund", s.totalIng, "bg-[#0038a8]"],
    ["Active loans principal", s.activePrincipal, "bg-[#0038a8]"],
    ["Penalties and interest collected", s.totalPen + s.totalInt, "bg-[#ff4500]"],
    ["Operational expenses", s.totalExp, "bg-[#ff4500]"],
  ];
  const max = Math.max(...bars.map((b) => b[1]), 1);
  const actions = [
    ["members", "Register a new member"],
    ["savings", "Record monthly savings"],
    ["ingoboka", "Record Ingoboka"],
    ["loans", `Review loan applications (${pending} pending)`],
    ["repayments", "Record a loan repayment"],
  ];
  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([l, v, tone]) => <Stat key={l} label={l} value={v} tone={tone} />)}
      </div>
      <div className="grid gap-8 xl:grid-cols-12">
        <Card title="Cooperative fund overview" className="xl:col-span-8">
          <div className="space-y-5">
            {bars.map(([label, val, color]) => (
              <div key={label}>
                <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-semibold">{label}</span>
                  <span className="font-bold">{money(val)}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div style={{ width: `${Math.min(100, Math.round((val / max) * 100))}%` }} className={`h-full ${color}`} />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Quick actions" className="xl:col-span-4">
          <div className="space-y-3">
            {actions.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setPage(id)} className="w-full cursor-pointer rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-[#0038a8] hover:border-[#0038a8]">
                {label}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function AdminMembers({ calc, data, run, notify, showSecret }) {
  const blank = { fullName: "", phone: "", email: "", ubwizigame: 0, password: "" };
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState("");
  const [edit, setEdit] = useState({ fullName: "", phone: "", email: "", ubwizigame: 0 });
  const [q, setQ] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setE = (k) => (e) => setEdit((f) => ({ ...f, [k]: e.target.value }));

  const pickEdit = (id) => {
    setEditId(id);
    const m = calc.memberById(id);
    if (m) setEdit({ fullName: m.fullName, phone: m.phone, email: m.email || "", ubwizigame: m.ubwizigame || 0 });
  };

  const register = async (e) => {
    e.preventDefault();
    const r = await run(() => api("/members", { method: "POST", body: { ...form, ubwizigame: Number(form.ubwizigame) } }));
    if (!r) return;
    setForm(blank);
    notify(`Member registered (${r.member.registrationNumber}).`);
    if (r.generatedPassword)
      showSecret({
        title: "Member created",
        text: `Give these login details to ${r.member.fullName}:`,
        lines: [`Member ID: ${r.member.registrationNumber}`, `Password: ${r.generatedPassword}`],
      });
  };

  const update = async (e) => {
    e.preventDefault();
    if (!editId) return notify("Select a member to edit.", "error");
    const r = await run(() => api(`/members/${editId}`, { method: "PUT", body: { ...edit, ubwizigame: Number(edit.ubwizigame) } }));
    if (r) notify("Member details updated.");
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete ${m.fullName} and all their records?`)) return;
    const r = await run(() => api(`/members/${m.id}`, { method: "DELETE" }));
    if (r) notify("Member deleted.");
  };

  const list = data.members.filter((m) => {
    const s = q.toLowerCase();
    return m.registrationNumber.toLowerCase().includes(s) || m.fullName.toLowerCase().includes(s) || m.phone.toLowerCase().includes(s);
  });

  return (
    <div className="space-y-8">
      <Card title="Register a new member">
        <form onSubmit={register} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <Field label="Full names" value={form.fullName} onChange={set("fullName")} placeholder="e.g. Habimana Jean" required />
            <Field label="Phone number" value={form.phone} onChange={set("phone")} placeholder="e.g. 0788000000" required />
            <Field label="Email (optional)" type="email" value={form.email} onChange={set("email")} />
          </div>
          <div className="space-y-4">
            <UbwizigameSelect value={form.ubwizigame} onChange={set("ubwizigame")} />
            <Field label="Password (leave empty to generate one)" value={form.password} onChange={set("password")} />
            <Note tone="green">
              Monthly total including Ingoboka:{" "}
              <strong>{money(UMUGABANE_VALUE + Number(form.ubwizigame) * UBWIZIGAME_VALUE + INGOBOKA_VALUE)}</strong>
            </Note>
          </div>
          <div className="md:col-span-2"><Btn type="submit">Register member</Btn></div>
        </form>
      </Card>

      <Card title="Edit member details and Ubwizigame">
        <form onSubmit={update} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <MemberSelect label="Select member" members={data.members} value={editId} onChange={(e) => pickEdit(e.target.value)} />
            <Field label="Full names" value={edit.fullName} onChange={setE("fullName")} />
            <Field label="Phone number" value={edit.phone} onChange={setE("phone")} />
          </div>
          <div className="space-y-4">
            <Field label="Email address" type="email" value={edit.email} onChange={setE("email")} />
            <UbwizigameSelect value={edit.ubwizigame} onChange={setE("ubwizigame")} />
            <Note tone="green">
              Monthly total including Ingoboka:{" "}
              <strong>{money(UMUGABANE_VALUE + Number(edit.ubwizigame) * UBWIZIGAME_VALUE + INGOBOKA_VALUE)}</strong>
            </Note>
          </div>
          <div className="md:col-span-2"><Btn type="submit" variant="success">Update member</Btn></div>
        </form>
      </Card>

      <Card title={`Registered members (${data.members.length})`} action={<SearchBox value={q} onChange={setQ} placeholder="Search ID, name or phone..." />}>
        {list.length === 0 ? <Empty>No members found.</Empty> : (
          <div className="grid gap-5 md:grid-cols-2">
            {list.map((m) => (
              <div key={m.id} className="space-y-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0038a8] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Badge>{m.registrationNumber}</Badge>
                    <h3 className="mt-2 text-base font-bold">{m.fullName}</h3>
                    <span className="text-sm text-slate-500">{m.phone}</span>
                  </div>
                  <div className="text-right text-sm">
                    <span className="block text-slate-500">Total shares</span>
                    <strong className="text-[#0038a8]">{calc.totalShares(m)} (U:{m.umugabane || 1} + W:{m.ubwizigame || 0})</strong>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Mini label="Monthly saving">{money(calc.monthlySaving(m))}</Mini>
                  <Mini label="12-month loan limit">{money(calc.twelveMonthSaving(m))}</Mini>
                  <Mini label="Total saving" tone="green">{money(calc.savingsTotal(m.id))}</Mini>
                  <Mini label="Outstanding loan" tone="orange">{money(calc.memberLoansTotal(m.id))}</Mini>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Btn size="sm" onClick={() => pickEdit(m.id)}>Edit</Btn>
                  <Btn size="sm" variant="success" onClick={() => printStatement(calc, m.id)}>Statement</Btn>
                  <Btn size="sm" variant="danger" onClick={() => remove(m)}>Delete</Btn>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminSavings({ calc, data, run, notify }) {
  const [form, setForm] = useState({ memberId: "", month: thisMonth(), date: today() });
  const [q, setQ] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const m = calc.memberById(form.memberId);
  const normal = m ? calc.monthlySaving(m) : 0;
  const late = Number((form.date || "").split("-")[2] || 1) > 10;
  const penalty = late ? Math.round(normal * 0.2) : 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!m) return notify("Select a valid member.", "error");
    const r = await run(() => api("/savings", { method: "POST", body: { memberId: m.id, month: form.month, paymentDate: form.date } }));
    if (r) notify(`Savings recorded for ${m.fullName}: ${money(r.saving.totalReceived)}${r.saving.penalty > 0 ? ` (includes ${money(r.saving.penalty)} late penalty)` : ""}`);
  };

  const list = data.savings.filter((s) => {
    const mm = calc.memberById(s.memberId);
    if (!mm) return false;
    const x = q.toLowerCase();
    return mm.fullName.toLowerCase().includes(x) || s.month.includes(x) || mm.registrationNumber.toLowerCase().includes(x);
  });

  return (
    <div className="space-y-8">
      <Card title="Monthly savings contribution">
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={set("memberId")} />
            <Field label="Payment month" type="month" value={form.month} onChange={set("month")} required />
            <Field label="Payment date" type="date" value={form.date} onChange={set("date")} required />
          </div>
          <div className="space-y-4">
            <Note>Umugabane and Ubwizigame are recorded as normal savings. <strong>Ingoboka is recorded separately</strong> under the Ingoboka menu.</Note>
            <Note tone="orange">Payments after the 10th receive a <strong>20% penalty</strong>. It is recorded separately and does not increase loan eligibility.</Note>
            {m && (
              <div className="grid grid-cols-3 gap-3">
                <Mini label="Normal saving">{money(normal)}</Mini>
                <Mini label="Penalty" tone={late ? "orange" : undefined}>{money(penalty)}</Mini>
                <Mini label="Total" tone="green">{money(normal + penalty)}</Mini>
              </div>
            )}
          </div>
          <div className="md:col-span-2"><Btn type="submit" variant="success">Record savings</Btn></div>
        </form>
      </Card>

      <Card title="Contribution history" action={<SearchBox value={q} onChange={setQ} placeholder="Search member or month..." />}>
        {list.length === 0 ? <Empty>No savings recorded yet.</Empty> : (
          <div className="grid gap-5 md:grid-cols-2">
            {list.map((s) => {
              const mm = calc.memberById(s.memberId);
              const isLate = Number(s.penalty) > 0;
              return (
                <div key={s.id} className="space-y-4 rounded-xl border border-slate-200 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold">{mm?.fullName}</h3>
                      <span className="text-sm text-slate-500">Month {s.month} - paid {s.paymentDate}</span>
                    </div>
                    <Badge tone={isLate ? "orange" : "green"}>{isLate ? "Late" : "On time"}</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Mini label="Normal saving">{money(s.normalSaving)}</Mini>
                    <Mini label="Penalty" tone="orange">{money(s.penalty)}</Mini>
                    <Mini label="Total" tone="green">{money(s.totalReceived)}</Mini>
                  </div>
                  <Btn size="sm" onClick={() => printReceipt(calc, s)}><Printer className="h-3.5 w-3.5" /> Print receipt</Btn>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminIngoboka({ calc, data, run, notify }) {
  const [form, setForm] = useState({ memberId: "", month: thisMonth(), date: today(), amount: INGOBOKA_VALUE });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const m = calc.memberById(form.memberId);
    if (!m) return notify("Select a member first.", "error");
    if (Number(form.amount) < INGOBOKA_VALUE) return notify("Ingoboka amount cannot be less than 2,000 RWF.", "error");
    const r = await run(() => api("/ingoboka", { method: "POST", body: { memberId: m.id, month: form.month, paymentDate: form.date, amount: Number(form.amount) } }));
    if (r) notify(`Ingoboka of ${money(form.amount)} recorded for ${m.fullName}.`);
  };

  return (
    <div className="space-y-8">
      <Card title="Ingoboka contribution">
        <div className="mb-6"><Note><strong>Ingoboka is 2,000 RWF per member per month.</strong> It is a separate fund from Umugabane, Ubwizigame and penalties.</Note></div>
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={set("memberId")} />
            <Field label="Month" type="month" value={form.month} onChange={set("month")} required />
            <Field label="Payment date" type="date" value={form.date} onChange={set("date")} required />
          </div>
          <div className="space-y-4">
            <Field label="Ingoboka amount (RWF)" type="number" min={2000} value={form.amount} onChange={set("amount")} required />
            <Note tone="green">Standard contribution: <strong>2,000 RWF</strong>. Lower amounts are blocked.</Note>
          </div>
          <div className="md:col-span-2"><Btn type="submit" variant="success">Record Ingoboka</Btn></div>
        </form>
      </Card>

      <Card title="Ingoboka history">
        {data.ingoboka.length === 0 ? <Empty>No Ingoboka recorded yet.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.ingoboka.map((i) => {
              const m = calc.memberById(i.memberId);
              return (
                <div key={i.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <div className="font-bold">{m?.fullName || "Unknown"}</div>
                    <div className="text-sm text-slate-500">{i.month} - {i.paymentDate}</div>
                  </div>
                  <strong className="text-[#15803d]">{money(i.amount)}</strong>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

const loanTone = (s) => (s === "APPROVED" || s === "PAID" ? "green" : s === "PENDING" ? "blue" : "orange");

function AdminLoans({ calc, data, run, notify }) {
  const [form, setForm] = useState({ memberId: "", amount: "", months: 6, purpose: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const m = calc.memberById(form.memberId);
  const limit = m ? calc.twelveMonthSaving(m) : 0;
  const existing = m ? calc.memberPrincipalBalance(m.id) : 0;
  const available = m ? calc.availableLoan(m) : 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!m) return notify("Select a member.", "error");
    const amt = Number(form.amount);
    if (!(amt > 0)) return notify("Enter a valid loan amount.", "error");
    if (amt > available) return notify(`Requested amount exceeds the available limit (${money(available)}).`, "error");
    const r = await run(() => api("/loans", { method: "POST", body: { memberId: m.id, principal: amt, months: Number(form.months) || 1, purpose: form.purpose } }));
    if (r) {
      setForm((f) => ({ ...f, amount: "", purpose: "" }));
      notify("Loan application submitted for approval.");
    }
  };

  const decide = async (loan, action) => {
    const r = await run(() => api(`/loans/${loan.id}/${action}`, { method: "POST" }));
    if (r) notify(action === "approve" ? "Loan approved." : "Loan rejected.", action === "approve" ? "success" : "error");
  };

  return (
    <div className="space-y-8">
      <Card title="Loan application">
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={set("memberId")} />
            <Field label="Loan amount (RWF)" type="number" min={1} value={form.amount} onChange={set("amount")} required />
            <Field label="Loan period (months)" type="number" min={1} value={form.months} onChange={set("months")} required />
            <Field label="Loan purpose" as="textarea" rows={2} value={form.purpose} onChange={set("purpose")} />
          </div>
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-slate-200 border-l-4 border-l-[#0038a8] bg-slate-50 p-4 text-sm">
              <div>12-month saving limit: <strong>{money(limit)}</strong></div>
              <div>Existing outstanding loan: <strong>{money(existing)}</strong></div>
              <div>Available loan capacity: <strong className="text-[#15803d]">{money(available)}</strong></div>
              <div>First-month interest (2%): <strong>{money((Number(form.amount) || 0) * LOAN_RATE)}</strong></div>
            </div>
            <Note tone="orange">The loan limit is based on 12 months of Umugabane + Ubwizigame. <strong>Ingoboka and penalties are not added to the limit.</strong></Note>
          </div>
          <div className="md:col-span-2"><Btn type="submit" variant="danger">Submit loan application</Btn></div>
        </form>
      </Card>

      <Card title="Loan applications">
        {data.loans.length === 0 ? <Empty>No loans yet.</Empty> : (
          <div className="grid gap-5 md:grid-cols-2">
            {data.loans.map((loan) => {
              const mm = calc.memberById(loan.memberId);
              return (
                <div key={loan.id} className="space-y-4 rounded-xl border border-slate-200 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold">{mm?.fullName || "Unknown"}</h3>
                      <p className="text-sm text-slate-500">{loan.purpose || "Member loan"}</p>
                      {loan.bankName && <p className="text-sm text-slate-500">Bank: {loan.bankName} ({loan.bankAccount})</p>}
                    </div>
                    <Badge tone={loanTone(loan.status)}>{loan.status}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Mini label="Principal">{money(loan.principal)}</Mini>
                    <Mini label="Interest due" tone="orange">{money(calc.interestDue(loan))}</Mini>
                  </div>
                  {loan.status === "PENDING" && (
                    <div className="flex gap-2">
                      <Btn size="sm" variant="success" onClick={() => decide(loan, "approve")}>Approve</Btn>
                      <Btn size="sm" variant="danger" onClick={() => decide(loan, "reject")}>Reject</Btn>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminRepayments({ calc, data, run, notify }) {
  const [form, setForm] = useState({ loanId: "", principal: "", interest: "", date: today() });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const active = data.loans.filter((l) => l.status === "APPROVED" && (calc.principalBalance(l) > 0 || calc.interestDue(l) > 0));
  const loan = data.loans.find((l) => Number(l.id) === Number(form.loanId));

  const submit = async (e) => {
    e.preventDefault();
    if (!loan) return notify("Select an active loan.", "error");
    const p = Number(form.principal) || 0;
    const i = Number(form.interest) || 0;
    if (p <= 0 && i <= 0) return notify("Enter a capital or interest amount.", "error");
    const r = await run(() => api("/repayments", { method: "POST", body: { loanId: loan.id, principalPaid: p, interestPaid: i, date: form.date } }));
    if (r) {
      setForm((f) => ({ ...f, principal: "", interest: "" }));
      notify(`Repayment recorded: capital ${money(p)} + interest ${money(i)}`);
    }
  };

  return (
    <div className="space-y-8">
      <Card title="Loan repayment: capital and interest separately">
        <form onSubmit={submit} className="space-y-5">
          <Field as="select" label="Active loan" value={form.loanId} onChange={set("loanId")}>
            <option value="">Select loan</option>
            {active.map((l) => {
              const m = calc.memberById(l.memberId);
              return (
                <option key={l.id} value={l.id}>
                  {m?.registrationNumber} ({m?.fullName}) - capital {money(calc.principalBalance(l))}, interest due {money(calc.interestDue(l))}
                </option>
              );
            })}
          </Field>
          {loan && (
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 border-l-4 border-l-[#0038a8] bg-slate-50 p-4 text-sm sm:grid-cols-4">
              <div><span className="block text-slate-500">Outstanding capital</span><strong>{money(calc.principalBalance(loan))}</strong></div>
              <div><span className="block text-slate-500">Accrued interest due</span><strong className="text-[#ff4500]">{money(calc.interestDue(loan))}</strong></div>
              <div><span className="block text-slate-500">Monthly interest (2%)</span><strong>{money(calc.monthlyInterest(loan))}</strong></div>
              <div><span className="block text-slate-500">Total balance</span><strong className="text-[#0038a8]">{money(calc.principalBalance(loan) + calc.interestDue(loan))}</strong></div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Capital instalment (RWF)" type="number" min={0} value={form.principal} onChange={set("principal")} />
            <Field label="Interest instalment (RWF)" type="number" min={0} value={form.interest} onChange={set("interest")} />
            <Field label="Payment date" type="date" value={form.date} onChange={set("date")} required />
          </div>
          <Btn type="submit" variant="success">Record repayment</Btn>
        </form>
      </Card>

      <Card title="Repayment transactions">
        {data.repayments.length === 0 ? <Empty>No repayments yet.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {[...data.repayments].sort((a, b) => dbaDate(b.date) - dbaDate(a.date)).map((r) => {
              const l = data.loans.find((x) => Number(x.id) === Number(r.loanId));
              const m = l && calc.memberById(l.memberId);
              return (
                <div key={r.id} className="space-y-2 rounded-xl border border-slate-200 p-4">
                  <div className="flex justify-between gap-2">
                    <strong>{m?.fullName || "Unknown"}</strong>
                    <span className="text-sm text-slate-500">{dbaDate(r.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <span>Capital: {money(r.principalPaid)}</span>
                    <span className="text-[#ff4500]">Interest: {money(r.interestPaid)}</span>
                    <strong className="text-[#15803d]">Total: {money(r.principalPaid + r.interestPaid)}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminExpenses({ calc, data, run, notify }) {
  const [form, setForm] = useState({ category: EXPENSE_CATEGORIES[0], amount: "", date: today(), description: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!(amt > 0)) return notify("Enter a valid expense amount.", "error");
    const r = await run(() => api("/expenses", { method: "POST", body: { ...form, amount: amt } }));
    if (r) {
      setForm((f) => ({ ...f, amount: "", description: "" }));
      notify(`Expense (${form.category}) of ${money(amt)} recorded.`);
    }
  };
  const remove = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    const r = await run(() => api(`/expenses/${id}`, { method: "DELETE" }));
    if (r) notify("Expense deleted.");
  };

  return (
    <div className="space-y-8">
      <Card title="Expenses management">
        <div className="mb-6"><Note>Categories: <strong>Guhemba, Gutwerera, Gutabara, Bank charges.</strong> Expenses reduce available cash without reducing members' recorded savings.</Note></div>
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <Field as="select" label="Expense category" value={form.category} onChange={set("category")}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Field>
            <Field label="Amount (RWF)" type="number" min={1} value={form.amount} onChange={set("amount")} required />
            <Field label="Date" type="date" value={form.date} onChange={set("date")} required />
          </div>
          <Field label="Description / reason" as="textarea" rows={6} value={form.description} onChange={set("description")} placeholder="Explain the expense..." />
          <div className="md:col-span-2"><Btn type="submit" variant="danger">Record expense</Btn></div>
        </form>
      </Card>

      <div className="grid gap-8 xl:grid-cols-12">
        <Card title="Expense history" className="xl:col-span-8">
          {data.expenses.length === 0 ? <Empty>No expenses recorded.</Empty> : (
            <div className="space-y-3">
              {data.expenses.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <div className="font-bold">{e.category} - <span className="text-[#ff4500]">{money(e.amount)}</span></div>
                    <div className="text-sm text-slate-500">{e.date} - {e.description || "-"}</div>
                  </div>
                  <Btn size="sm" variant="danger" onClick={() => remove(e.id)}>Delete</Btn>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Expense summary" className="xl:col-span-4">
          {EXPENSE_CATEGORIES.map((cat) => (
            <div key={cat} className="flex justify-between border-b border-slate-100 py-2.5 text-sm">
              <span className="text-slate-600">{cat}</span>
              <strong>{money(sum(data.expenses.filter((e) => e.category === cat), (e) => e.amount))}</strong>
            </div>
          ))}
          <div className="flex justify-between pt-4 font-bold text-[#ff4500]">
            <span>Total expenses</span>
            <span>{money(calc.stats.totalExp)}</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function AdminReports({ calc, data }) {
  const [type, setType] = useState("monthly");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [gen, setGen] = useState(null);
  const inY = (v) => String(v || "").startsWith(gen?.year || "");

  const view = () => {
    if (!gen) return null;
    if (gen.type === "monthly")
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => {
            const key = `${gen.year}-${String(i + 1).padStart(2, "0")}`;
            return (
              <div key={key} className="space-y-1 rounded-xl border border-slate-200 p-4 text-sm">
                <div className="font-bold text-[#0038a8]">{key}</div>
                <div className="text-[#15803d]">Savings: {money(sum(data.savings.filter((s) => s.month === key), (s) => s.normalSaving))}</div>
                <div>Ingoboka: {money(sum(data.ingoboka.filter((x) => x.month === key), (x) => x.amount))}</div>
                <div className="text-[#ff4500]">Penalties: {money(sum(data.savings.filter((s) => s.month === key), (s) => s.penalty))}</div>
                <div className="text-[#ff4500]">Expenses: {money(sum(data.expenses.filter((e) => e.date.startsWith(key)), (e) => e.amount))}</div>
              </div>
            );
          })}
        </div>
      );
    if (gen.type === "annual") {
      const rows = [
        ["Total savings", sum(data.savings.filter((s) => inY(s.month)), (s) => s.normalSaving), "green"],
        ["Total Ingoboka", sum(data.ingoboka.filter((i) => inY(i.month)), (i) => i.amount), "blue"],
        ["Total penalties", sum(data.savings.filter((s) => inY(s.month)), (s) => s.penalty), "orange"],
        ["Loans approved", sum(data.loans.filter((l) => inY(l.approvedDate)), (l) => l.principal), "blue"],
        ["Interest collected", sum(data.repayments.filter((r) => inY(r.date)), (r) => r.interestPaid), "green"],
        ["Total expenses", sum(data.expenses.filter((e) => inY(e.date)), (e) => e.amount), "orange"],
      ];
      return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map(([l, v, tone]) => <Stat key={l} label={l} value={money(v)} tone={tone} />)}</div>;
    }
    if (gen.type === "loans")
      return data.loans.length === 0 ? <Empty>No loans.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.loans.map((l) => (
            <div key={l.id} className="space-y-1 rounded-xl border border-slate-200 p-4 text-sm">
              <div className="flex items-center justify-between gap-2"><strong className="text-[#0038a8]">{calc.memberById(l.memberId)?.fullName}</strong><Badge tone={loanTone(l.status)}>{l.status}</Badge></div>
              <div>Principal: {money(l.principal)}</div>
              <div>Balance: {money(calc.principalBalance(l))}</div>
              <div className="text-[#ff4500]">Interest due: {money(calc.interestDue(l))}</div>
            </div>
          ))}
        </div>
      );
    if (gen.type === "penalties") {
      const list = data.savings.filter((s) => s.penalty > 0 && inY(s.month));
      return list.length === 0 ? <Empty>No penalties in {gen.year}.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 p-4 text-sm">
              <strong className="text-[#0038a8]">{calc.memberById(s.memberId)?.fullName}</strong>
              <div>Month {s.month}, paid {s.paymentDate}</div>
              <div className="font-bold text-[#ff4500]">Penalty: {money(s.penalty)}</div>
            </div>
          ))}
        </div>
      );
    }
    if (gen.type === "expenses") {
      const list = data.expenses.filter((e) => inY(e.date));
      return list.length === 0 ? <Empty>No expenses in {gen.year}.</Empty> : (
        <div className="space-y-3">
          {list.map((e) => (
            <div key={e.id} className="flex justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm">
              <span><strong>{e.category}</strong> - {e.date} - {e.description || "-"}</span>
              <strong className="text-[#ff4500]">{money(e.amount)}</strong>
            </div>
          ))}
        </div>
      );
    }
    // members + ingoboka
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.members.map((m) => (
          <div key={m.id} className="space-y-1 rounded-xl border border-slate-200 p-4 text-sm">
            <div className="font-bold text-[#0038a8]">{m.fullName} ({m.registrationNumber})</div>
            <div className="text-[#15803d]">Savings: {money(calc.savingsTotal(m.id))}</div>
            <div>Ingoboka: {money(calc.ingobokaTotal(m.id))}</div>
            {gen.type === "members" && <div className="text-[#ff4500]">Penalties: {money(calc.penaltiesTotal(m.id))}</div>}
            {gen.type === "members" && <div className="font-bold text-[#ff4500]">Loan due: {money(calc.memberLoansTotal(m.id))}</div>}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <Card title="Financial reports">
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <Field as="select" label="Report type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="monthly">Monthly report</option>
            <option value="annual">Annual financial report</option>
            <option value="members">Member report</option>
            <option value="loans">Loan report</option>
            <option value="penalties">Penalty report</option>
            <option value="ingoboka">Ingoboka report</option>
            <option value="expenses">Expense report</option>
          </Field>
          <Field label="Year" type="number" value={year} onChange={(e) => setYear(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => setGen({ type, year: String(year) })}>Generate report</Btn>
            <Btn variant="success" onClick={() => exportCsv(calc, data.members)}>Export CSV</Btn>
          </div>
        </div>
      </Card>
      {gen && <Card>{view()}</Card>}
    </div>
  );
}

function AdminDatabase({ calc, data, run, notify }) {
  const backup = async () => {
    try {
      const r = await api("/admin/backup");
      downloadFile(JSON.stringify(r, null, 2), "application/json", `DBA_Backup_${today()}.json`);
      notify("Database backup downloaded.");
    } catch (e) {
      notify(e.message, "error");
    }
  };
  const restore = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!window.confirm("Restoring replaces ALL current members and records. Continue?")) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      let parsed;
      try {
        parsed = JSON.parse(ev.target.result);
      } catch {
        return notify("That file is not valid JSON.", "error");
      }
      const r = await run(() => api("/admin/restore", { method: "POST", body: parsed }));
      if (r) notify("Database restored successfully.");
    };
    reader.readAsText(file);
  };
  const reset = async () => {
    if (window.prompt("This deletes ALL members and records. Type RESET to confirm.") !== "RESET") return;
    const r = await run(() => api("/admin/reset", { method: "POST" }));
    if (r) notify("All member records were deleted.");
  };
  const email = () => {
    exportCsv(calc, data.members);
    const s = calc.stats;
    const body = `Hello,\n\nPlease find attached the latest DBA Tontine financial report.\n\nTotal Members: ${s.totalMembers}\nTotal Savings: ${money(s.totalSav)}\nTotal Ingoboka: ${money(s.totalIng)}\nAvailable Cash: ${money(s.availableCash)}\n\nRegards,\nDBA System`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("DBA Tontine Financial Report")}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="space-y-8">
      <Note>Records are stored in your Neon PostgreSQL database. Download a JSON backup regularly and keep it somewhere safe.</Note>
      <Card title="Data tools">
        <div className="flex flex-wrap gap-3">
          <Btn onClick={() => exportCsv(calc, data.members)}><FileSpreadsheet className="h-4 w-4" /> Export Excel / CSV</Btn>
          <Btn variant="success" onClick={backup}><Download className="h-4 w-4" /> Backup database (.json)</Btn>
          <Btn onClick={email}><Mail className="h-4 w-4" /> Prepare email report</Btn>
          <Btn variant="danger" onClick={reset}><Trash2 className="h-4 w-4" /> Delete all records</Btn>
        </div>
      </Card>
      <Card title="Restore a backup">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0038a8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#002878]">
          <Upload className="h-4 w-4" /> Choose backup file (.json)
          <input type="file" accept=".json,application/json" onChange={restore} className="hidden" />
        </label>
      </Card>
    </div>
  );
}

function AdminUsers({ data, run, notify, showSecret }) {
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const resetMember = async (m) => {
    if (!window.confirm(`Generate a new password for ${m.fullName}?`)) return;
    const r = await run(() => api(`/members/${m.id}/reset-password`, { method: "POST" }));
    if (r) showSecret({ title: "New password", text: `New login details for ${m.fullName}:`, lines: [`Member ID: ${m.registrationNumber}`, `Password: ${r.password}`] });
  };
  const changePw = async (e) => {
    e.preventDefault();
    const r = await run(() => api("/admin/password", { method: "POST", body: pw }));
    if (r) {
      setPw({ currentPassword: "", newPassword: "" });
      notify("Administrator password updated.");
    }
  };
  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <Card title="Administrator accounts">
          <div className="space-y-3">
            {data.adminUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <span><strong>{u.username}</strong> - {u.role}</span>
                <Badge tone="green">Active</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Change your password">
          <form onSubmit={changePw} className="space-y-4">
            <Field label="Current password" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
            <Field label="New password (min 8 characters)" type="password" minLength={8} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
            <Btn type="submit" variant="success">Update password</Btn>
          </form>
        </Card>
      </div>
      <Card title="Member login accounts">
        {data.members.length === 0 ? <Empty>No members yet.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.members.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <div className="font-bold">{m.registrationNumber} - {m.fullName}</div>
                  <div className="text-sm text-slate-500">{m.phone}</div>
                </div>
                <Btn size="sm" variant="danger" onClick={() => resetMember(m)}>Generate new password</Btn>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/* =====================================================================
   MEMBER PAGES
===================================================================== */
function MemberHome({ calc, member, run, notify, setPage }) {
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const timeline = calc.timeline(member.id);

  const changePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return notify("Password must be at least 6 characters.", "error");
    if (pw.newPassword !== pw.confirm) return notify("Passwords do not match.", "error");
    const r = await run(() => api("/member/password", { method: "POST", body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } }));
    if (r) {
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      notify("Password updated successfully.");
    }
  };

  const cards = [
    ["Umugabane", member.umugabane || 1, "blue"],
    ["Ubwizigame", member.ubwizigame || 0, "blue"],
    ["Total shares", calc.totalShares(member), "blue"],
    ["Total savings", money(calc.savingsTotal(member.id)), "green"],
    ["Ingoboka", money(calc.ingobokaTotal(member.id)), "green"],
    ["Penalties", money(calc.penaltiesTotal(member.id)), "orange"],
    ["Outstanding loan", money(calc.memberLoansTotal(member.id)), "orange"],
    ["12-month loan limit", money(calc.twelveMonthSaving(member)), "blue"],
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4 rounded-2xl border-b-4 border-[#15803d] bg-[#0038a8] p-6 text-white sm:p-8">
        <div>
          <h2 className="text-xl font-bold">DUFASHANYE BAREZI AGAHENEREZO</h2>
          <p className="mt-2 text-white/90">Murakaza neza muri DBA, <strong>{member.fullName}</strong>.</p>
        </div>
        {member.passportPhoto ? (
          <img src={member.passportPhoto} alt="Your passport photo" className="h-16 w-16 shrink-0 rounded-xl border-2 border-white object-cover" />
        ) : (
          <img src={LOGO_SVG} alt="DBA logo" className="h-14 w-14 shrink-0 rounded-xl bg-white p-1" />
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([l, v, tone]) => <Stat key={l} label={l} value={v} tone={tone} />)}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card title="Change password / Hindura ijambo ry'ibanga">
          <form onSubmit={changePw} className="space-y-4">
            <Field label="Current password" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password (min 6)" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
              <Field label="Confirm password" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
            </div>
            <Btn type="submit" variant="success">Save new password</Btn>
          </form>
        </Card>
        <Card title="Registration profile / Kwiyandikisha">
          <p className="leading-relaxed text-slate-600">Update your membership details, address, next of kin and passport photo.</p>
          <Btn className="mt-6" onClick={() => setPage("memberRegistration")}>Open registration form</Btn>
        </Card>
      </div>

      <Card title="My monthly records">
        {timeline.length === 0 ? <Empty>No monthly contribution records yet.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {timeline.map((row) => (
              <div key={row.month} className="space-y-1 rounded-xl border border-slate-200 p-4 text-sm">
                <div className="font-bold text-[#0038a8]">{row.month}</div>
                <div>Savings: {money(row.sav)}</div>
                <div>Ingoboka: {money(row.ing)}</div>
                <div className="text-[#ff4500]">Penalties: {money(row.pen)}</div>
                <div className="font-bold text-[#15803d]">Cumulative: {money(row.cumulative)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

const ADDRESS_FIELDS = [["district", "District / Akarere"], ["sector", "Sector / Umurenge"], ["cell", "Cell / Akagari"], ["village", "Village / Umudugudu"]];
const KIN_FIELDS = [["fullName", "Full name"], ["relationship", "Relationship"], ["phone", "Telephone"], ["email", "Email"], ["district", "District"], ["sector", "Sector"], ["cell", "Cell"], ["village", "Village"]];

function MemberProfile({ member, run, notify }) {
  const [f, setF] = useState(() => ({
    fullName: member.fullName || "",
    nationalId: member.nationalId || "",
    phone: member.phone || "",
    email: member.email || "",
    adherenceMonth: member.adherenceMonth || "",
    passportPhoto: member.passportPhoto || "",
    address: { district: "", sector: "", cell: "", village: "", ...(member.address || {}) },
    nextOfKin: { fullName: "", relationship: "", phone: "", email: "", district: "", sector: "", cell: "", village: "", ...(member.nextOfKin || {}) },
  }));
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setNested = (group, k) => (e) => setF((p) => ({ ...p, [group]: { ...p[group], [k]: e.target.value } }));

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await compressImage(file);
      setF((p) => ({ ...p, passportPhoto: data }));
    } catch {
      notify("Could not read that image.", "error");
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const r = await run(() => api("/member/profile", { method: "PUT", body: f }));
    if (r) notify("Membership details saved successfully.");
  };

  return (
    <form onSubmit={save} className="space-y-8">
      <Card title="Personal details / Amakuru yawe">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Amazina yose / Full names" value={f.fullName} onChange={set("fullName")} required />
          <Field label="Indangamuntu / National ID" value={f.nationalId} onChange={set("nationalId")} />
          <Field label="Telefoni / Telephone" value={f.phone} onChange={set("phone")} required />
          <Field label="Imeyili / Email" type="email" value={f.email} onChange={set("email")} />
          <Field label="Ukwezi watangiriyemo / Starting month" type="month" value={f.adherenceMonth} onChange={set("adherenceMonth")} />
          <Field label="Ubwizigame (set by administrator)" value={member.ubwizigame || 0} readOnly />
          {ADDRESS_FIELDS.map(([k, label]) => (
            <Field key={k} label={label} value={f.address[k]} onChange={setNested("address", k)} />
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          {f.passportPhoto && <img src={f.passportPhoto} alt="Passport" className="h-20 w-20 rounded-xl border border-slate-200 object-cover" />}
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-700">Ifoto ngufi / Passport size photo</span>
            <input type="file" accept="image/*" onChange={onPhoto} className="text-sm" />
          </label>
        </div>
      </Card>

      <Card title="Next of kin / Uwo mufitanye isano">
        <div className="grid gap-5 md:grid-cols-2">
          {KIN_FIELDS.map(([k, label]) => (
            <Field key={k} label={label} value={f.nextOfKin[k]} onChange={setNested("nextOfKin", k)} />
          ))}
        </div>
      </Card>

      <Btn type="submit" variant="success" size="lg">Save registration / Emeza kwiyandikisha</Btn>
    </form>
  );
}

function MemberLoans({ calc, data, member, run, notify }) {
  const [form, setForm] = useState({ bankName: "", bankAccount: "", amount: "", months: 6 });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const available = calc.availableLoan(member);

  const submit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!(amt > 0)) return notify("Enter a valid loan amount.", "error");
    if (amt > available) return notify(`Amount exceeds your available limit (${money(available)}).`, "error");
    const r = await run(() => api("/member/loans", { method: "POST", body: { ...form, amount: amt, months: Number(form.months) || 6 } }));
    if (r) {
      setForm((f) => ({ ...f, amount: "" }));
      notify("Loan application submitted to the DBA committee.");
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-3">
        <Stat label="12-month savings limit" value={money(calc.twelveMonthSaving(member))} tone="blue" />
        <Stat label="Current loans" value={money(calc.memberLoansTotal(member.id))} tone="orange" />
        <Stat label="Available loan limit" value={money(available)} tone="green" />
      </div>

      <Card title="Gusaba inguzanyo / Apply for a loan">
        <form onSubmit={submit} className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <Field label="Amazina yose / Full name" value={member.fullName} readOnly />
            <Field label="Izina rya Banki / Bank name" value={form.bankName} onChange={set("bankName")} required />
            <Field label="Konti ya Banki / Bank account no." value={form.bankAccount} onChange={set("bankAccount")} required />
          </div>
          <div className="space-y-4">
            <Field label="Amafaranga wifuza / Loan amount (RWF)" type="number" min={1} value={form.amount} onChange={set("amount")} required />
            <Field label="Loan period (months)" type="number" min={1} value={form.months} onChange={set("months")} required />
            <Note>Interest is 2% per month on the remaining balance.</Note>
          </div>
          <div className="md:col-span-2"><Btn type="submit" variant="danger">Ohereza ubusabe / Submit loan request</Btn></div>
        </form>
      </Card>

      <Card title="My loan requests">
        {data.loans.length === 0 ? <Empty>You have not requested a loan yet.</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.loans.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <strong>{money(l.principal)}</strong>
                  <div className="text-sm text-slate-500">{l.applicationDate}{l.bankName ? ` - ${l.bankName}` : ""}</div>
                </div>
                <Badge tone={loanTone(l.status)}>{l.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function MemberHelp({ member, notify }) {
  const [phone, setPhone] = useState(member.phone || "");
  const [question, setQuestion] = useState("");
  const send = (e) => {
    e.preventDefault();
    if (!question.trim()) return notify("Please write your question before sending.", "error");
    const subject = encodeURIComponent(`DBA Member Support - ${member.fullName} (${member.registrationNumber})`);
    const body = encodeURIComponent(`Member: ${member.fullName}\nReg No: ${member.registrationNumber}\nPhone: ${phone}\n\nQuestion:\n${question}`);
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setQuestion("");
    notify("Opening your email app to send the question.");
  };
  return (
    <Card title="Ubufasha / Help" className="max-w-2xl">
      <p className="mb-6 leading-relaxed text-slate-600">Send your question or complaint to the administrator at <strong>{SUPPORT_EMAIL}</strong>.</p>
      <form onSubmit={send} className="space-y-5">
        <Field label="Telephone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Field label="Ikibazo cyawe / Question or complaint" as="textarea" rows={5} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Andika ikibazo cyawe hano..." />
        <Btn type="submit"><Mail className="h-4 w-4" /> Ohereza / Send question</Btn>
      </form>
    </Card>
  );
}

/* =====================================================================
   WORKSPACE (logged-in layout)
===================================================================== */
const ADMIN_NAV = [
  { id: "dashboard", label: "Dashboard", icon: HomeIcon, View: AdminDashboard },
  { id: "members", label: "Members", icon: Users, View: AdminMembers },
  { id: "savings", label: "Savings", icon: Wallet, View: AdminSavings },
  { id: "ingoboka", label: "Ingoboka", icon: HeartHandshake, View: AdminIngoboka },
  { id: "loans", label: "Loans", icon: Banknote, View: AdminLoans },
  { id: "repayments", label: "Repayments", icon: RotateCcw, View: AdminRepayments },
  { id: "expenses", label: "Expenses", icon: Receipt, View: AdminExpenses },
  { id: "reports", label: "Reports", icon: FileBarChart2, View: AdminReports },
  { id: "database", label: "Database", icon: Database, View: AdminDatabase },
  { id: "users", label: "Users", icon: ShieldCheck, View: AdminUsers },
];
const MEMBER_NAV = [
  { id: "memberHome", label: "Ahabanza / Home", icon: HomeIcon, View: MemberHome },
  { id: "memberRegistration", label: "Kwiyandikisha / Profile", icon: UserPlus, View: MemberProfile },
  { id: "memberLoanApplication", label: "Gusaba Inguzanyo / Loans", icon: Banknote, View: MemberLoans },
  { id: "memberHelp", label: "Ubufasha / Help", icon: HelpCircle, View: MemberHelp },
];

function Workspace({ user, member, data, calc, page, setPage, menuOpen, setMenuOpen, run, notify, showSecret, lang }) {
  const isAdmin = user.role === "Administrator";
  const nav = isAdmin ? ADMIN_NAV : MEMBER_NAV;
  const active = nav.find((n) => n.id === page) || nav[0];
  const View = active.View;

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col items-start gap-8 lg:flex-row">
        <aside className={`${menuOpen ? "block" : "hidden"} w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-3 lg:sticky lg:top-24 lg:block lg:w-64`}>
          <div className="mb-2 border-b border-slate-200 px-3 pb-3 pt-2 text-sm font-bold text-[#0038a8]">
            {isAdmin ? "Admin menu" : "Member menu"}
          </div>
          <nav className="space-y-1">
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => { setPage(id); setMenuOpen(false); }}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition ${active.id === id ? "bg-[#0038a8] text-white" : "text-slate-800 hover:bg-[#15803d]/10 hover:text-[#15803d]"}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="w-full min-w-0 flex-1 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0038a8] pb-4">
            <div>
              <span className="text-sm font-semibold text-[#15803d]">{user.role} workspace</span>
              <h1 className="text-2xl font-bold text-[#0038a8]">{active.label}</h1>
            </div>
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0038a8]">{lang === "en" ? "English" : "Kinyarwanda"}</span>
          </div>
          {!isAdmin && !member ? (
            <Empty>Your member record could not be found. Please sign in again.</Empty>
          ) : (
            <View data={data} calc={calc} member={member} run={run} notify={notify} showSecret={showSecret} setPage={setPage} />
          )}
        </section>
      </div>
    </div>
  );
}

/* =====================================================================
   ROOT
===================================================================== */
const EMPTY = { adminUsers: [], members: [], savings: [], ingoboka: [], loans: [], repayments: [], expenses: [] };

export default function Home() {
  const [lang, setLang] = useState("en");
  const t = TR[lang];

  const [user, setUser] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [booting, setBooting] = useState(!!getToken());
  const [page, setPage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [authModal, setAuthModal] = useState(null);
  const [secret, setSecret] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const refresh = useCallback(async () => {
    const r = await api("/bootstrap");
    setUser(r.user);
    setData(r.data);
    return r;
  }, []);

  const logout = useCallback((silent) => {
    clearToken();
    setUser(null);
    setData(EMPTY);
    setMenuOpen(false);
    if (silent !== true) notify("Logged out successfully.");
  }, [notify]);

  // restore session on load
  useEffect(() => {
    if (!getToken()) {
      setBooting(false);
      return;
    }
    refresh()
      .then((r) => setPage(r.user.role === "Administrator" ? "dashboard" : "memberHome"))
      .catch(() => clearToken())
      .finally(() => setBooting(false));
  }, [refresh]);

  // run an API call, then reload the data; returns the result or null on failure
  const run = useCallback(async (fn) => {
    try {
      const r = await fn();
      await refresh();
      return r || {};
    } catch (e) {
      if (e.status === 401) {
        logout(true);
        notify("Your session expired. Please sign in again.", "error");
      } else {
        notify(e.message, "error");
      }
      return null;
    }
  }, [refresh, logout, notify]);

  const calc = useMemo(() => makeCalc(data), [data]);
  const member = user?.role === "Member" ? calc.memberById(user.memberId) : null;

  const handleAuthDone = async (r, regNo) => {
    setToken(r.token);
    const boot = await refresh();
    setPage(boot.user.role === "Administrator" ? "dashboard" : "memberHome");
    setAuthModal(null);
    setMenuOpen(false);
    notify(regNo ? `Account created! Your member ID is ${regNo}.` : `Welcome, ${r.name}`);
  };

  if (booting) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading DBA...</div>;
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-white text-[15px] leading-normal text-slate-900" style={{ fontFamily: "'Figtree', 'Segoe UI', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap'); html{scroll-behavior:smooth} @media (prefers-reduced-motion: reduce){html{scroll-behavior:auto}}`}</style>

      {toast && (
        <div role="status" className={`fixed right-4 top-4 z-[70] flex max-w-sm items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.type === "error" ? "bg-[#ff4500]" : "bg-[#15803d]"}`}>
          {toast.type === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      <Header
        t={t} lang={lang} setLang={setLang} user={user} member={member}
        openAuth={setAuthModal} onLogout={() => logout()} menuOpen={menuOpen} setMenuOpen={setMenuOpen}
      />

      {!user ? (
        <Landing t={t} openAuth={setAuthModal} />
      ) : (
        <Workspace
          user={user} member={member} data={data} calc={calc} page={page} setPage={setPage}
          menuOpen={menuOpen} setMenuOpen={setMenuOpen} run={run} notify={notify} showSecret={setSecret} lang={lang}
        />
      )}

      {!user && <Footer t={t} />}

      {authModal && !user && (
        <AuthModal mode={authModal} setMode={setAuthModal} onClose={() => setAuthModal(null)} onDone={handleAuthDone} notify={notify} />
      )}

      {secret && (
        <Modal title={secret.title} icon={ClipboardList} onClose={() => setSecret(null)}>
          <p className="mb-4 text-slate-700">{secret.text}</p>
          <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm font-bold">
            {secret.lines.map((l) => <div key={l}>{l}</div>)}
          </div>
          <p className="mt-4 text-sm text-slate-500">This password is shown only once. Copy it now and share it securely.</p>
          <Btn className="mt-6 w-full" onClick={() => setSecret(null)}>Done</Btn>
        </Modal>
      )}
    </div>
  );
}