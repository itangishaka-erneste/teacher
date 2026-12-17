import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Users, Wallet, HeartHandshake, Banknote, Receipt, FileBarChart2, Database, ShieldCheck,
  LogOut, Search, Printer, Download, Mail, Trash2, FileSpreadsheet, Home as HomeIcon,
  UserPlus, HelpCircle, Lock, CheckCircle2, AlertCircle, Globe, ArrowRight, Menu, X,
  ChevronDown, ChevronUp, Calculator, ArrowLeftRight, Upload, Phone, ClipboardList,
  RotateCcw, Eye, Pencil, KeyRound, Plus, MessageSquareText, Send, Clock3,
  BookOpen,
} from "lucide-react";
import logo from "./assets/lo.webp";
import amategekoPdf from "./assets/amategeko.pdf";
const authSidebarImage = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTEtURuy2fQoB-YQzMCsVJtsxIV0Wrr66N3TXdR1uRgC7N5SOUBGGdE-Ljr&s=10";
const landingHeroImage = "https://tse4.mm.bing.net/th/id/OIP.29SFXXIq6em3kdwSjBoyvQHaEJ?r=0&rs=1&pid=ImgDetMain&o=7&rm=3";
const savingsOverviewImage = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSjltqvkQBpSXN42MJHwh9v2QHE6e8x-bnSyK6yRyXfFJYVLdOe83LV0mo&s=10";

/* =====================================================================
   CONFIG
   Set VITE_API_URL to the deployed API base in production; an /api suffix is optional.
===================================================================== */
const API_URL = (() => {
  const configured = (import.meta.env && import.meta.env.VITE_API_URL) || "";
  const raw = (configured || (import.meta.env.DEV ? "http://localhost:5000/api" : "")).trim();
  if (!raw || (import.meta.env.PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(raw)))
    return "";
  const clean = raw.replace(/\/+$/, "");
  return /\/api$/.test(clean) ? clean : `${clean}/api`;
})();
const TOKEN_KEY = "dba_token";

const UMUGABANE_VALUE = 10000;
const UBWIZIGAME_VALUE = 10000;
const INGOBOKA_VALUE = 2000;
const LOAN_RATE = 0.02;
const RWF_PER_USD = 1380;
const SUPPORT_EMAIL = "lendat2006@gmail.com";
const SUPPORT_PHONE = "+250788143000";
const EXPENSE_CATEGORIES = ["Guhemba", "Gutwerera", "Gutabara", "Bank charges"];
const MIN_FINANCIAL_YEAR = 2025;
const isFinancialYear = (year) => Number.isInteger(Number(year)) && Number(year) >= MIN_FINANCIAL_YEAR && Number(year) <= 9999;

const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
const setToken = (v) => { try { localStorage.setItem(TOKEN_KEY, v); } catch { /* ignore */ } };
const clearToken = () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } };

async function api(path, { method = "GET", body } = {}) {
  if (!API_URL)
    throw new Error("Backend URL is not configured. Set VITE_API_URL to your deployed API address.");
  const token = getToken();
  let res;
  window.dispatchEvent(new CustomEvent("dba:request", { detail: 1 }));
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
    window.dispatchEvent(new CustomEvent("dba:request", { detail: -1 }));
    throw new Error(`Cannot reach the server at ${API_URL}. Check that the API is running and the address is correct.`);
  }
  const data = await res.json().catch(() => ({}));
  window.dispatchEvent(new CustomEvent("dba:request", { detail: -1 }));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* =====================================================================
   HELPERS
===================================================================== */
const money = (v) => `${Math.round(Number(v) || 0).toLocaleString()} RWF`;
const today = () => new Date().toISOString().slice(0, 10);
const localTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};
const thisMonth = () => today().slice(0, 7);
const dbaDate = (s) => {
  const d = s ? new Date(s) : new Date();
  return isNaN(d.getTime()) ? new Date() : d;
};
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const sum = (arr, f) => arr.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const percentOf = (value, total) => (total > 0 ? Math.min(100, Math.max(0, Math.round((value / total) * 100))) : 0);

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
    `<html><head><title>${esc(title)}</title></head><body style="font-family:Arial,sans-serif;padding:28px;color:#000">${body}<script>window.print()</script></body></html>`
  );
  w.document.close();
  return true;
}

/* =====================================================================
   DOMAIN CALCULATIONS
===================================================================== */
function makeCalc({ members, savings, ingoboka, loans, repayments, expenses, penaltyCharges = [] }) {
  const memberById = (id) => members.find((m) => Number(m.id) === Number(id));
  const totalShares = (m) => (Number(m?.umugabane) || 1) + (Number(m?.ubwizigame) || 0);
  const monthlySaving = (m) =>
    (Number(m?.umugabane) || 1) * UMUGABANE_VALUE + (Number(m?.ubwizigame) || 0) * UBWIZIGAME_VALUE;
  const twelveMonthSaving = (m) => monthlySaving(m) * 12;

  const forMember = (arr, id) => arr.filter((x) => Number(x.memberId) === Number(id));
  const savingsTotal = (id) => sum(forMember(savings, id), (s) => s.normalSaving);
  const ingobokaTotal = (id) => sum(forMember(ingoboka, id), (i) => i.amount);
  const penaltiesTotal = (id) =>
    sum(forMember(savings, id), (s) => s.penalty) +
    sum(forMember(penaltyCharges, id), (charge) => charge.amount);
  const memberInterestPaid = (id) =>
    sum(loans.filter((loan) => Number(loan.memberId) === Number(id)), (loan) => interestPaid(loan.id));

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
  const totalPen = sum(savings, (s) => s.penalty) + sum(penaltyCharges, (charge) => charge.amount);
  const totalExp = sum(expenses, (e) => e.amount);
  const totalInt = sum(repayments, (r) => r.interestPaid);
  const activePrincipal = sum(loans.filter((l) => l.status === "APPROVED"), principalBalance);
  const cumulativeUmugabane = (id) => sum(
    savings.filter((saving) =>
      (id === undefined || Number(saving.memberId) === Number(id))
      && String(saving.month) >= `${MIN_FINANCIAL_YEAR}-01`
      && String(saving.paymentDate) <= today()
    ),
    (saving) => Number(saving.umugabane || 0) * UMUGABANE_VALUE
  );
  const stats = {
    totalMembers: members.length, totalSav, totalIng, totalPen, totalExp, totalInt, activePrincipal,
    cumulativeUmugabane: cumulativeUmugabane(),
    availableCash: totalSav + totalIng + totalPen + totalInt - activePrincipal - totalExp,
  };

  const timeline = (id) => {
    const months = new Set();
    forMember(savings, id).forEach((s) => months.add(s.month));
    forMember(ingoboka, id).forEach((i) => months.add(i.month));
    forMember(penaltyCharges, id).forEach((charge) => months.add(String(charge.date).slice(0, 7)));
    let cumulative = 0;
    return Array.from(months).sort().map((month) => {
      const sav = sum(forMember(savings, id).filter((s) => s.month === month), (s) => s.normalSaving);
      const ing = sum(forMember(ingoboka, id).filter((i) => i.month === month), (i) => i.amount);
      const pen =
        sum(forMember(savings, id).filter((s) => s.month === month), (s) => s.penalty) +
        sum(forMember(penaltyCharges, id).filter((charge) => String(charge.date).startsWith(month)), (charge) => charge.amount);
      cumulative += sav + ing;
      return { month, sav, ing, pen, cumulative };
    });
  };

  return {
    memberById, totalShares, monthlySaving, twelveMonthSaving, savingsTotal, ingobokaTotal, cumulativeUmugabane,
    penaltiesTotal, memberInterestPaid, principalPaid, interestPaid, principalBalance, interestAccrued, interestDue,
    monthlyInterest, memberPrincipalBalance, memberLoansTotal, availableLoan, stats, timeline,
  };
}

/* ---------- printing & exports ---------- */
function printStatement(calc, id) {
  const m = calc.memberById(id);
  if (!m) return;
  openPrint(
    `DBA Statement - ${m.fullName}`,
    `<h2 style="color:#166534;margin-bottom:4px">DUFASHANYE BAREZI AGAHENEREZO (DBA)</h2>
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
    `<h3 style="color:#166534">DUFASHANYE BAREZI AGAHENEREZO</h3><p><b>Contribution Receipt</b></p><hr/>
     <p><b>Member:</b> ${esc(m?.fullName)} (${esc(m?.registrationNumber)})</p>
     <p><b>Month:</b> ${esc(s.month)}</p><p><b>Payment Date:</b> ${esc(s.paymentDate)} ${esc(s.paymentTime || "")}</p>
     <p><b>Normal Saving:</b> ${money(s.normalSaving)}</p><p><b>Late Penalty:</b> ${money(s.penalty)}</p>
     <p><b>Total Received:</b> <b>${money(s.totalReceived)}</b></p>`
  );
}

function exportRowsCsv(head, rows, filename) {
  downloadFile(
    "\ufeff" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n"),
    "text/csv;charset=utf-8;",
    filename
  );
}

function exportMembersCsv(calc, members) {
  exportRowsCsv(
    ["Reg No", "Full Name", "Phone", "Email", "National ID", "Umugabane", "Ubwizigame", "Total Savings", "Total Ingoboka", "Penalties", "Outstanding Loan"],
    members.map((m) => [
      m.registrationNumber, m.fullName, m.phone, m.email, m.nationalId, m.umugabane || 1, m.ubwizigame || 0,
      calc.savingsTotal(m.id), calc.ingobokaTotal(m.id), calc.penaltiesTotal(m.id), calc.memberLoansTotal(m.id),
    ]),
    `DBA_Members_${today()}.csv`
  );
}

/* =====================================================================
   TRANSLATIONS (public landing page)
===================================================================== */
const TR = {
  en: {
    org: "DUFASHANYE BAREZI AGAHENEREZO",
    nav: ["Personal", "Business", "About", "FAQ", "Contact"],
    login: "Member login", open: "Join DBA", logout: "Logout",
    heroTitle: "Shared discipline for everyone, anywhere.",
    heroSub: "Manage Umugabane, Ubwizigame, Ingoboka, loans, repayments and expenses in one clear workspace built for your cooperative.",
    cta1: "Join DBA", cta2: "See how it works",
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
      ["Secure online records", "Data lives in a secure online database with backup exports."],
    ],
    portal: "Open the member / admin portal",
    calcTitle: "Plan your loan with our calculator",
    calcSub: "Enter the amount, period and rate to see what each month would cost.",
    fxTitle: "Quick currency check",
    eligTitle: "Check your loan eligibility",
    eligDesc: "You can borrow up to 12 months of your normal Umugabane and Ubwizigame savings, at 2% monthly interest.",
    aboutTitle: "About DBA",
    aboutText: "Dufashanye Barezi Agahenerezo is a member-owned tontine. We save together every month, support each other through Ingoboka, and lend to members at a fair, published rate.",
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
    nav: ["Abanyamuryango", "Ubucuruzi", "Abo Turi Bo", "Ibibazo", "Twandikire"],
    login: "Injira nka membre", open: "Injira muri DBA", logout: "Sohoka",
    heroTitle: "Ikinyabupfura cy'ubwizigame kuri buri wese, aho ari hose.",
    heroSub: "Cunga Umugabane, Ubwizigame, Ingoboka, inguzanyo, kwishyura n'amafaranga yasohotse mu rubuga rumwe rusobanutse.",
    cta1: "Injira muri DBA", cta2: "Reba uko bikora",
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
      ["Amakuru yizewe", "Amakuru abikwa kuri murandasi mu buryo bwizewe, hakaba na kopi."],
    ],
    portal: "Fungura urubuga rw'abanyamuryango / Admin",
    calcTitle: "Bara inguzanyo yawe ukoresheje imashini ibara",
    calcSub: "Andika umubare, igihe n'inyungu urebe ibyo uzishyura buri kwezi.",
    fxTitle: "Ivunjisha ryihuse",
    eligTitle: "Reba ubushobozi bwo kuguza",
    eligDesc: "Ushobora kuguza ingana n'ubwizigame bw'amezi 12, ku nyungu ya 2% ku kwezi.",
    aboutTitle: "Abo turi bo",
    aboutText: "Dufashanye Barezi Agahenerezo ni ikimina cy'abanyamuryango. Twizigama buri kwezi, dufashanya binyuze muri Ingoboka, kandi tuguriza abanyamuryango ku nyungu isobanutse.",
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
   UI PRIMITIVES  (all corners: rounded-md = 6px max)
===================================================================== */
const TONE = {
  blue: { border: "border-l-blue-600", text: "text-blue-700", bg: "bg-blue-600" },
  green: { border: "border-l-[#15803d]", text: "text-[#166534]", bg: "bg-[#15803d]" },
  orange: { border: "border-l-[#f97316]", text: "text-[#c2410c]", bg: "bg-[#f97316]" },
};
const BTN = {
  primary: "bg-[#15803d] hover:bg-[#166534] text-white",
  success: "bg-[#facc15] hover:bg-[#eab308] text-slate-950",
  danger: "bg-[#f97316] hover:bg-[#ea580c] text-white",
  light: "bg-white hover:bg-emerald-50 text-[#166534] border border-slate-300",
  ghost: "bg-transparent hover:bg-slate-100 text-slate-700 border border-slate-300",
};

function Btn({ variant = "primary", size = "md", className = "", loading = false, disabled = false, children, ...props }) {
  const sz = size === "sm" ? "px-2.5 py-1.5 text-xs" : size === "lg" ? "px-6 py-3 text-base" : "px-4 py-2 text-sm";
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15] focus-visible:ring-offset-1 ${sz} ${BTN[variant]} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

function Spinner({ className = "" }) {
  return <span aria-hidden="true" className={`inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none ${className}`} />;
}

function Field({ label, as: Tag = "input", className = "", children, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-semibold text-slate-700">{label}</span>
      <Tag
        {...props}
        className={`w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 read-only:bg-slate-100 ${className}`}
      >
        {children}
      </Tag>
    </label>
  );
}

function Card({ title, action, children, className = "" }) {
  return (
    <div className={`rounded-md border border-slate-200 bg-white ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          {title && <h2 className="text-base font-bold text-slate-900">{title}</h2>}
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}

function Note({ tone = "blue", children }) {
  return (
    <div className={`rounded-md border border-slate-200 border-l-4 ${TONE[tone].border} bg-slate-50 p-3 text-sm leading-relaxed text-slate-800`}>
      {children}
    </div>
  );
}

function Stat({ label, value, tone = "blue" }) {
  return (
    <div className={`rounded-md border border-slate-200 border-l-4 ${TONE[tone].border} bg-white p-4`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1.5 text-xl font-bold ${TONE[tone].text}`}>{value}</p>
    </div>
  );
}

function Badge({ tone = "blue", children }) {
  return <span className={`inline-block px-2.5 py-1 text-xs font-bold text-slate-900 ${TONE[tone].bg}`}>{children}</span>;
}

function ProgressRing({ label, percent, detail, accent = "green" }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const color = accent === "yellow" ? "#facc15" : "#15803d";
  const value = percentOf(percent, 100);
  return (
    <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3">
      <div className="relative h-[72px] w-[72px] shrink-0" role="img" aria-label={`${label}: ${value}%`}>
        <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="36" cy="36" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="7" />
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - value / 100)}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-slate-800">{value}%</span>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-800">{label}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">{detail}</p>
      </div>
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-slate-300 py-1.5 pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
      />
    </div>
  );
}

function Modal({ title, icon: Icon = Lock, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#594408]/15 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true">
      <div className={`my-4 w-full ${wide ? "max-w-4xl" : "max-w-md"} overflow-hidden rounded-md border border-white/60 bg-white`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2 text-[#166534]">
            <Icon className="h-5 w-5" />
            <h2 className="text-base font-bold">{title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-md p-1.5 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/** Generic data table. columns: [{label, key?, render?(row,i), right?}] */
function DataTable({ columns, rows, empty = "No records found.", footer }) {
  return (
    <div>
      <div className="space-y-3 lg:hidden">
        {rows.length === 0 ? (
          <p className="rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">{empty}</p>
        ) : rows.map((row, i) => (
          <article key={row.id ?? i} className="overflow-hidden rounded-md border border-slate-200 bg-white">
            {columns.map((column) => (
              <div key={column.label} className="grid grid-cols-[minmax(5.5rem,0.8fr)_minmax(0,1.2fr)] items-start gap-3 border-b border-slate-100 px-3 py-2.5 last:border-0">
                <span className="text-xs font-semibold text-slate-500">{column.label || "Actions"}</span>
                <span className={`min-w-0 break-words text-sm ${column.right ? "text-left tabular-nums" : ""}`}>
                  {column.render ? column.render(row, i) : row[column.key]}
                </span>
              </div>
            ))}
          </article>
        ))}
      </div>
      <div className="relative hidden overflow-visible rounded-md border border-slate-200 lg:block">
        <table className="w-full table-fixed text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
            <tr>
              {columns.map((c) => (
                <th key={c.label} className={`break-words px-2 py-2.5 font-bold xl:px-3 ${c.right ? "text-right" : ""}`}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-3 py-10 text-center text-slate-500">{empty}</td></tr>
            ) : rows.map((r, i) => (
              <tr key={r.id ?? i} className="odd:bg-white even:bg-slate-50/60 hover:bg-emerald-50/50">
                {columns.map((c) => (
                  <td key={c.label} className={`break-words px-2 py-2.5 xl:px-3 ${c.right ? "text-right tabular-nums" : ""}`}>
                    {c.render ? c.render(r, i) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {footer}
        </table>
      </div>
    </div>
  );
}

function MemberSelect({ members, ...props }) {
  return (
    <Field as="select" {...props}>
      <option value="">Select member</option>
      {members.map((m) => (
        <option key={m.id} value={m.id}>{m.registrationNumber} - {m.fullName}</option>
      ))}
    </Field>
  );
}

function FinancialRecordEditor({ kind, record, members, loans, onSave, onClose }) {
  const [values, setValues] = useState(() => {
    if (kind === "saving") return {
      memberId: record.memberId, month: record.month, paymentDate: record.paymentDate,
      paymentTime: record.paymentTime || "00:00", amount: record.normalSaving, penalty: record.penalty,
    };
    if (kind === "ingoboka") return {
      memberId: record.memberId, month: record.month, paymentDate: record.paymentDate, amount: record.amount,
    };
    if (kind === "penalty") return {
      memberId: record.memberId, type: record.type, amount: record.amount, date: record.date, note: record.note || "",
    };
    if (kind === "loan") return {
      memberId: record.memberId, principal: record.principal, months: record.months, rate: record.rate,
      purpose: record.purpose || "", bankName: record.bankName || "", bankAccount: record.bankAccount || "",
      applicationDate: record.applicationDate || "", approvedDate: record.approvedDate || "", status: record.status,
    };
    if (kind === "repayment") return {
      loanId: record.loanId, principalPaid: record.principalPaid, interestPaid: record.interestPaid, date: record.date,
    };
    return {
      category: record.category, amount: record.amount, date: record.date, description: record.description || "",
    };
  });
  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    const body = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        ["memberId", "loanId", "amount", "penalty", "principal", "months", "principalPaid", "interestPaid"].includes(key)
          ? Number(value)
          : value,
      ])
    );
    if (kind === "saving") body.paymentTime = values.paymentTime;
    onSave(body);
  };
  const title = {
    saving: "Edit savings record",
    ingoboka: "Edit Ingoboka record",
    penalty: "Edit penalty",
    loan: "Edit loan",
    repayment: "Edit repayment",
    expense: "Edit expense",
  }[kind];
  return (
    <Modal title={title} icon={Pencil} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        {["saving", "ingoboka", "penalty", "loan"].includes(kind) && (
          <MemberSelect label="Member" members={members} value={values.memberId} onChange={set("memberId")} required />
        )}
        {kind === "saving" && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contribution month" type="month" value={values.month} onChange={set("month")} required />
            <Field label="Payment date" type="date" value={values.paymentDate} onChange={set("paymentDate")} required />
            <Field label="Payment time" type="time" value={values.paymentTime} onChange={set("paymentTime")} required />
            <Field label="Savings amount (RWF)" type="number" min={0} value={values.amount} onChange={set("amount")} required />
            <Field label="Penalty (RWF)" type="number" min={0} value={values.penalty} onChange={set("penalty")} required />
          </div>
          <Note>Total received is recalculated from savings plus penalty.</Note>
        </>}
        {kind === "ingoboka" && <>
          <Field label="Contribution month" type="month" value={values.month} onChange={set("month")} required />
          <Field label="Payment date" type="date" value={values.paymentDate} onChange={set("paymentDate")} required />
          <Field label="Amount (RWF)" type="number" min={2000} value={values.amount} onChange={set("amount")} required />
        </>}
        {kind === "penalty" && <>
          <Field label="Penalty type" value={values.type} onChange={set("type")} required />
          <Field label="Amount (RWF)" type="number" min={1} value={values.amount} onChange={set("amount")} required />
          <Field label="Date" type="date" value={values.date} onChange={set("date")} required />
          <Field label="Reason / note" value={values.note} onChange={set("note")} />
        </>}
        {kind === "loan" && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Principal (RWF)" type="number" min={1} value={values.principal} onChange={set("principal")} required />
            <Field label="Term (months)" type="number" min={1} max={120} value={values.months} onChange={set("months")} required />
            <Field label="Monthly interest rate (e.g. 0.02)" type="number" min={0} max={1} step="0.001" value={values.rate} onChange={set("rate")} required />
            <Field as="select" label="Status" value={values.status} onChange={set("status")}>
              {["PENDING", "APPROVED", "REJECTED", "PAID"].map((status) => <option key={status}>{status}</option>)}
            </Field>
            <Field label="Application date" type="date" value={values.applicationDate} onChange={set("applicationDate")} />
            <Field label="Approval date" type="date" value={values.approvedDate} onChange={set("approvedDate")} />
            <Field label="Purpose" value={values.purpose} onChange={set("purpose")} />
            <Field label="Bank name" value={values.bankName} onChange={set("bankName")} />
            <Field label="Bank account" value={values.bankAccount} onChange={set("bankAccount")} />
          </div>
        </>}
        {kind === "repayment" && <>
          <Field as="select" label="Loan" value={values.loanId} onChange={set("loanId")} required>
            <option value="">Select loan</option>
            {loans.map((loan) => {
              const member = members.find((item) => Number(item.id) === Number(loan.memberId));
              return <option key={loan.id} value={loan.id}>{member?.fullName || "Member"} · #{loan.id}</option>;
            })}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Capital paid (RWF)" type="number" min={0} value={values.principalPaid} onChange={set("principalPaid")} required />
            <Field label="Interest paid (RWF)" type="number" min={0} value={values.interestPaid} onChange={set("interestPaid")} required />
          </div>
          <Field label="Payment date" type="date" value={values.date} onChange={set("date")} required />
        </>}
        {kind === "expense" && <>
          <Field as="select" label="Category" value={values.category} onChange={set("category")}>
            {[...new Set([...EXPENSE_CATEGORIES, values.category])].map((category) => <option key={category}>{category}</option>)}
          </Field>
          <Field label="Amount (RWF)" type="number" min={1} value={values.amount} onChange={set("amount")} required />
          <Field label="Date" type="date" value={values.date} onChange={set("date")} required />
          <Field label="Description" value={values.description} onChange={set("description")} />
        </>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="success">Save changes</Btn>
        </div>
      </form>
    </Modal>
  );
}

const UbwizigameSelect = (props) => (
  <Field as="select" label="Number of Ubwizigame (0 - 10)" {...props}>
    {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i}</option>)}
  </Field>
);

/* =====================================================================
   LANDING PAGE
===================================================================== */
function Section({ id, soft, children }) {
  return (
    <section id={id} className={`scroll-mt-20 py-16 sm:py-20 ${soft ? "border-y border-slate-200 bg-slate-50" : "bg-white"}`}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  );
}

function Heading({ title, sub }) {
  return (
    <div className="mb-10 max-w-2xl">
      <h2 className="text-lg font-bold leading-tight text-[#166534] sm:text-xl">{title}</h2>
      {sub && <p className="mt-3 text-sm leading-relaxed text-slate-600">{sub}</p>}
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

  return (
    <main className="flex-1">
      <style>{`
        @keyframes hero-rise-in {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hero-copy-enter { animation: hero-rise-in 700ms cubic-bezier(.2,.7,.25,1) both; }
        .savings-card-enter { animation: hero-rise-in 850ms 120ms cubic-bezier(.2,.7,.25,1) both; transform-style: preserve-3d; }
        .savings-card-enter > div { transition: box-shadow 300ms ease; box-shadow: 0 24px 45px rgba(2, 44, 34, .42); }
        .savings-card-enter:hover > div { box-shadow: 0 28px 50px rgba(2, 44, 34, .5); }
        @media (prefers-reduced-motion: reduce) {
          .hero-copy-enter, .savings-card-enter { animation: none; }
          .savings-card-enter > div { transform: none; }
        }
      `}</style>
      <section
        className="relative isolate overflow-hidden bg-[#14532d] bg-cover bg-center py-10 text-white sm:py-12"
        style={{ backgroundImage: `linear-gradient(105deg, rgba(20, 83, 45, .91), rgba(249, 115, 22, .28)), url("${landingHeroImage}")`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 sm:px-8 lg:grid-cols-2 lg:gap-10">
          <div className="hero-copy-enter max-w-2xl">
            <span className="inline-flex items-center gap-2 border-b-2 border-[#facc15] px-0 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#fef08a]">
              DBA savings community
            </span>
            <h1 className="mt-5 text-2xl font-bold leading-[1.12] tracking-tight text-white sm:text-3xl lg:text-4xl">{t.heroTitle}</h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/90">{t.heroSub}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Btn variant="success" onClick={() => openAuth("register")}>{t.cta1} <ArrowRight className="h-4 w-4" /></Btn>
              <button type="button" onClick={() => openAuth("login")} className="inline-flex items-center justify-center border border-white/70 bg-transparent px-5 py-2 text-sm font-semibold text-white transition hover:bg-white/10">{t.login}</button>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/90 sm:text-sm">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#facc15]" /> Member-owned and transparent</span>
              <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-[#facc15]" /> Clear dated records</span>
            </div>
          </div>

          <div className="savings-card-enter mx-auto w-full max-w-lg">
            <div className="relative min-h-[350px] overflow-hidden rounded-2xl border border-orange-200/50 p-4 text-white shadow-xl shadow-green-950/20 sm:min-h-[370px] sm:p-5">
              <img src={savingsOverviewImage} alt="Community savings and cooperation" className="absolute inset-0 h-full w-full object-cover object-center opacity-40" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/90 via-green-900/75 to-orange-700/70" aria-hidden="true" />
              <div className="relative z-10">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-orange-300 bg-white p-2 shadow-lg shadow-black/20 sm:h-24 sm:w-24">
                  <img src={logo} alt="DBA cooperative logo" className="h-full w-full rounded-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-extrabold tracking-tight text-white sm:text-lg">Member <span className="text-orange-300">savings</span> overview</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/90">Simple contributions. <span className="font-semibold text-orange-200">Shared progress.</span></p>
                  <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-orange-300/70 bg-orange-500/20 px-3 py-1 text-[11px] font-semibold text-orange-100">
                    Built together, saved together
                  </span>
                  <p className="mt-2 text-xs font-semibold text-white">Every <span className="text-orange-300">contribution</span> counts</p>
                </div>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {t.std.slice(0, 2).map(([name, value, note]) => (
                  <div key={name} className="rounded-xl border border-white/25 bg-gradient-to-br from-emerald-950/50 to-orange-950/40 px-3 py-3 shadow-md sm:px-4">
                    <p className="text-[11px] font-semibold text-orange-200">{name}</p>
                    <p className="mt-0.5 text-sm font-extrabold text-white sm:text-base">{value}</p>
                    <p className="mt-0.5 text-[10px] text-white/75">{note}</p>
                  </div>
                ))}
              </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Section id="how">
        <Heading title={t.howTitle} sub={t.howSub} />
        <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {t.steps.map(([title, desc], i) => (
            <li key={title} className="rounded-md border border-slate-200 p-6">
              <span className="flex h-9 w-9 items-center justify-center bg-[#f5d14c] font-bold text-slate-900">{i + 1}</span>
              <h3 className="mt-4 text-base font-bold text-[#166534]">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{desc}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="personal" soft>
        <Heading title={t.rolesTitle} sub={t.rolesSub} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.roles.map(([title, desc], i) => (
            <div key={title} className={`flex flex-col justify-between border border-slate-200 border-t-4 bg-white p-6 ${["border-t-[#facc15]", "border-t-[#15803d]", "border-t-[#f97316]", "border-t-[#facc15]"][i]}`}>
              <div>
                <h3 className="text-base font-bold text-[#166534]">{title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{desc}</p>
              </div>
              <button type="button" onClick={() => openAuth("login")} className="mt-6 cursor-pointer self-start text-sm font-bold text-[#166534] hover:underline">{t.login}</button>
            </div>
          ))}
        </div>
      </Section>

      <Section id="business">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <h2 className="text-lg font-bold leading-tight text-[#166534] sm:text-xl">{t.featTitle}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{t.featSub}</p>
          </div>
          <Btn onClick={() => openAuth("login")}>{t.portal}</Btn>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {t.feats.map(([title, desc]) => (
            <div key={title} className="rounded-md border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-bold text-[#166534]">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="loan-calculator" soft>
        <Heading title={t.calcTitle} sub={t.calcSub} />
        <Card title="Loan calculator">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Loan amount (RWF)" type="number" min={0} value={principal} onChange={(e) => setPrincipal(e.target.value)} placeholder="e.g. 300000" />
            <Field label="Loan tenure (months)" type="number" min={1} max={60} value={tenure} onChange={(e) => setTenure(e.target.value)} placeholder="e.g. 6" />
            <Field label="Rate (%) per month" type="number" min={0} step="0.5" value={ratePct} onChange={(e) => setRatePct(e.target.value)} placeholder="e.g. 2" />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Stat tone="green" label="Average monthly payment" value={money(loan.avg)} />
            <Stat tone="blue" label="Total amount to pay" value={money(loan.totalPayable)} />
            <Stat tone="orange" label="Total interest" value={money(loan.totalInterest)} />
          </div>
          <p className="mt-3 text-sm text-slate-500">Interest is charged each month on the remaining balance, with equal capital instalments.</p>
          <Btn className="mt-4" onClick={() => setShowSchedule((s) => !s)}>
            <Calculator className="h-4 w-4" /> {showSchedule ? "Hide loan schedule" : "Show loan schedule"}
          </Btn>
          {showSchedule && (
            <div className="mt-5">
              <DataTable
                columns={[
                  { label: "Month", key: "month" },
                  { label: "Capital", right: true, render: (r) => money(r.principal) },
                  { label: "Interest", right: true, render: (r) => money(r.interest) },
                  { label: "Total", right: true, render: (r) => <strong>{money(r.total)}</strong> },
                ]}
                rows={loan.schedule.map((s) => ({ ...s, id: s.month }))}
              />
            </div>
          )}
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card title={t.fxTitle}>
            <p className="mb-3 flex items-center gap-2 text-sm text-slate-500"><ArrowLeftRight className="h-4 w-4" /> Indicative rate: 1 USD is about {RWF_PER_USD.toLocaleString()} RWF</p>
            <Field label="Amount (RWF)" type="number" min={0} value={fxRwf} onChange={(e) => setFxRwf(e.target.value)} placeholder="e.g. 138000" />
            <div className="mt-4 rounded-md border border-slate-200 p-3">
              <span className="block text-sm text-slate-500">You get (USD)</span>
              <strong className="text-2xl text-[#166534]">${usd}</strong>
            </div>
          </Card>
          <div className="flex flex-col justify-between border-b-4 border-[#facc15] bg-[#f0fdf4] p-8 text-slate-900">
            <div>
              <h2 className="text-xl font-bold">{t.eligTitle}</h2>
              <p className="mt-3 leading-relaxed text-slate-700">{t.eligDesc}</p>
            </div>
            <Btn variant="light" className="mt-6 self-start" onClick={() => openAuth("login")}>{t.login}</Btn>
          </div>
        </div>
      </Section>

      <Section id="about">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-lg font-bold leading-tight text-[#166534] sm:text-xl">{t.aboutTitle}</h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">{t.aboutText}</p>
          </div>
          <ul className="space-y-3">
            {t.aboutPoints.map((p) => (
              <li key={p} className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-4 font-semibold text-slate-800">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#15803d]" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="faq" soft>
        <h2 className="mb-8 text-lg font-bold text-[#166534] sm:text-xl">{t.faqTitle}</h2>
        <div className="max-w-3xl space-y-2">
          {t.faqs.map(([q, a], i) => {
            const isOpen = openFaq === i;
            return (
              <div key={q} className="rounded-md border border-slate-200 bg-white">
                <button type="button" aria-expanded={isOpen} onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-3.5 text-left font-bold text-[#166534]">
                  <span>{q}</span>
                  {isOpen ? <ChevronUp className="h-5 w-5 shrink-0" /> : <ChevronDown className="h-5 w-5 shrink-0" />}
                </button>
                {isOpen && <p className="border-t border-slate-100 px-5 py-4 leading-relaxed text-slate-600">{a}</p>}
              </div>
            );
          })}
        </div>
      </Section>

      <section id="contact" className="scroll-mt-20 border-t border-[#ead78f] bg-[#fff9e8] py-12 text-slate-900">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold">{t.appTitle}</h2>
            <p className="mt-3 text-slate-700">{t.appSub}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Btn variant="light" onClick={() => openAuth("login")}>{t.login}</Btn>
              <Btn variant="danger" onClick={() => openAuth("register")}>{t.open}</Btn>
            </div>
          </div>
          <div className="border border-[#ead78f] bg-white p-6">
            <h2 className="text-lg font-bold">{t.contactTitle}</h2>
            <p className="mt-2 text-slate-700">{t.contactSub}</p>
            <ul className="mt-4 space-y-2 font-semibold">
              <li className="flex items-center gap-2.5"><Phone className="h-4 w-4" /> 4455 / {SUPPORT_PHONE}</li>
              <li className="flex items-center gap-2.5"><Mail className="h-4 w-4" /> {SUPPORT_EMAIL}</li>
            </ul>
            <p className="mt-3 text-sm text-slate-600">{t.hours}</p>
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
const LANDING_NAV_DETAILS = [
  { icon: Users, en: "Membership and savings options", rw: "Abanyamuryango n'ubwizigame" },
  { icon: Wallet, en: "Tools for your cooperative", rw: "Ibikoresho by'ikimina" },
  { icon: ShieldCheck, en: "Learn about DBA", rw: "Menya ibya DBA" },
  { icon: HelpCircle, en: "Answers to common questions", rw: "Ibisubizo ku bibazo bikunze kubazwa" },
  { icon: Mail, en: "Contact and support", rw: "Twandikire cyangwa usabe ubufasha" },
];

function Header({ t, lang, setLang, user, member, openAuth, onLogout, menuOpen, setMenuOpen }) {
  const [adminProfileOpen, setAdminProfileOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-3 py-2 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <img src={logo} alt="DBA logo" className={`shrink-0 rounded-full object-cover ${user ? "h-12 w-12" : "h-16 w-16"}`} />
          <div className="min-w-0">
            <div className="text-sm font-extrabold leading-tight text-[#166534] sm:text-lg">{t.org}</div>
          </div>
        </div>

        {!user && (
          <nav aria-label="Primary" className="hidden items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-1 lg:flex">
            {t.nav.map((label, i) => {
              const Icon = LANDING_NAV_DETAILS[i].icon;
              return (
                <a key={label} href={NAV_ANCHORS[i]} className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800 xl:gap-2 xl:px-3 xl:text-sm">
                  <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>{label}</span>
                </a>
              );
            })}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white p-1 sm:gap-2 sm:p-1.5">
          <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 text-[10px] sm:text-xs">
            <Globe className="mx-1 h-3.5 w-3.5 text-slate-500 sm:mx-1.5" />
            {[["en", "ENG"], ["rw", "KIN"]].map(([code, label]) => (
              <button key={code} type="button" onClick={() => setLang(code)}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 font-bold ${lang === code ? "bg-[#facc15] text-slate-900" : "text-slate-600 hover:text-[#735708]"}`}>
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
            user.role === "Administrator" ? (
              <div className="relative">
                <button type="button" onClick={() => setAdminProfileOpen((open) => !open)} aria-expanded={adminProfileOpen} aria-label="Administrator profile" className="flex items-center gap-2 rounded-md border border-slate-200 bg-white p-1.5 text-left hover:bg-slate-50">
                  <img src={logo} alt="Administrator profile" className="h-9 w-9 rounded-full object-cover" />
                  <span className="hidden text-xs font-bold text-[#735708] sm:inline">Admin: {user.username}</span>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>
                {adminProfileOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-48 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
                    <div className="px-3 py-2 text-xs font-bold text-slate-700">Admin: {user.username}</div>
                    <button type="button" onClick={() => { setAdminProfileOpen(false); onLogout(); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
                      <LogOut className="h-4 w-4" />{t.logout}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <span className="hidden rounded-md bg-[#fff9e8] px-3 py-2 text-xs font-bold text-[#735708] md:inline-block">{`${member?.registrationNumber || ""} ${member?.fullName || ""}`}</span>
                <Btn variant="danger" size="sm" onClick={onLogout}><LogOut className="h-4 w-4" /><span className="hidden sm:inline">{t.logout}</span></Btn>
              </>
            )
          )}

          {!user && (
            <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-label="Toggle menu"
              className="cursor-pointer border border-slate-200 bg-white p-2 text-[#735708] transition hover:bg-[#fff9e8] lg:hidden">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {!user && <>
        <div className="overflow-hidden border-t border-emerald-100 bg-emerald-50 py-2 text-lg font-extrabold tracking-wide text-emerald-900 sm:text-xl" aria-label="Ubumwe, iterambere, gukorera hamwe">
          <div className="dba-marquee flex w-max min-w-full justify-around gap-12 whitespace-nowrap px-6">
            <span aria-hidden="true">UBUMWE - ITERAMBERE - GUKORERA HAMWE</span>
            <span aria-hidden="true">UBUMWE - ITERAMBERE - GUKORERA HAMWE</span>
          </div>
        </div>
        <style>{`
          @keyframes dba-marquee-scroll {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }
          .dba-marquee { animation: dba-marquee-scroll 18s linear infinite; }
          @media (prefers-reduced-motion: reduce) {
            .dba-marquee { animation: none; }
          }
        `}</style>
      </>}

      {!user && menuOpen && (
        <div className="absolute inset-x-3 top-full z-50 mt-2 overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl shadow-slate-900/15 sm:left-auto sm:right-6 sm:w-[min(26rem,calc(100vw-3rem))] lg:hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">Explore DBA</p>
              <p className="mt-0.5 text-xs text-slate-500">Your cooperative at a glance</p>
            </div>
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close navigation" className="rounded-md p-2 text-slate-500 transition hover:bg-white hover:text-slate-900">
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav aria-label="Landing page sections" className="max-h-[55vh] overflow-y-auto p-2">
            {t.nav.map((label, i) => {
              const { icon: Icon, en, rw } = LANDING_NAV_DETAILS[i];
              return (
                <a key={label} href={NAV_ANCHORS[i]} onClick={() => setMenuOpen(false)} className="group flex items-center gap-3 rounded-md px-2.5 py-2.5 transition hover:bg-emerald-50 focus:bg-emerald-50 focus:outline-none">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 transition group-hover:bg-emerald-700 group-hover:text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">{label}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">{lang === "en" ? en : rw}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" />
                </a>
              );
            })}
          </nav>
          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-3">
            <Btn variant="light" className="w-full" onClick={() => { setMenuOpen(false); openAuth("login"); }}>{t.login}</Btn>
            <Btn variant="success" className="w-full" onClick={() => { setMenuOpen(false); openAuth("register"); }}>{t.open}</Btn>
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
    <footer className="mt-auto border-t-4 border-[#facc15] bg-white text-slate-800">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-sm sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
        <div className="space-y-3">
          <img src={logo} alt="DBA logo" className="h-12 w-12 rounded-full object-cover" />
          <div className="font-bold">{t.motto}</div>
          <p className="text-slate-600">{t.org}</p>
        </div>
        {cols.map(([title, items]) => (
          <div key={title} className="space-y-2">
            <h3 className="font-bold">{title}</h3>
            {items.map((i) => <p key={i} className="text-slate-600">{i}</p>)}
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 bg-[#fff9e8] px-5 py-3 text-xs text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2">
          <span>Copyright {new Date().getFullYear()} {t.org}</span>
          <span>{SUPPORT_EMAIL}</span>
        </div>
      </div>
    </footer>
  );
}

function GoogleSignInButton({ role }) {
  const [loading, setLoading] = useState(false);
  const start = () => {
    setLoading(true);
    window.location.assign(`${API_URL}/auth/google?role=${encodeURIComponent(role)}`);
  };
  return (
    <button type="button" onClick={start} disabled={loading} aria-busy={loading || undefined} className="flex w-full items-center justify-center gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:shadow disabled:cursor-wait disabled:opacity-70">
      {loading ? <Spinner className="text-slate-600" /> : <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.73 9.5 24 9.5Z" transform="translate(0 5)" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.05 11.05 0 0 1-4.8 7.24l7.73 5.99c4.52-4.18 7.11-10.34 7.11-17.7Z" />
        <path fill="#FBBC05" d="M10.53 28.59a14.39 14.39 0 0 1 0-9.18l-7.98-6.19a23.98 23.98 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 5)" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-5.99c-2.14 1.44-4.88 2.29-8.17 2.29-6.27 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -5)" />
      </svg>}
      {loading ? "Connecting to Google..." : "Continue with Google"}
    </button>
  );
}

function AuthModal({ mode, setMode, onClose, onDone, notify }) {
  const [role, setRole] = useState("Member");
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [signup, setSignup] = useState({ fullName: "", phone: "", email: "", nationalId: "", ubwizigame: 1, password: "" });
  const [busy, setBusy] = useState(false);
  const setS = (k) => (e) => setSignup((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res =
        mode === "login"
          ? await api("/auth/login", { method: "POST", body: { role, id: loginId, password: loginPassword } })
          : await api("/auth/register", { method: "POST", body: signup });
      await onDone(res, mode === "register" ? res.registrationNumber : null);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={mode === "login" ? "Sign in to DBA" : "Create your DBA account"} onClose={onClose} wide>
      <div className="grid md:grid-cols-[0.85fr_1.15fr]">
        <aside
          className="relative hidden min-h-full flex-col justify-between overflow-hidden bg-cover bg-center p-8 text-slate-900 md:flex"
          style={{ backgroundImage: `linear-gradient(145deg, rgba(240, 253, 244, .88), rgba(255, 255, 255, .76)), url("${authSidebarImage}")` }}
        >
          <div className="relative">
            <img src={logo} alt="DBA" className="h-80 w-80 rounded-full object-cover" />
            <h3 className="mt-6 text-xl font-bold leading-tight text-[#166534]">DUFASHANYE BAREZI AGAHENEREZO</h3>
            <p className="mt-3 text-sm leading-6 text-slate-700">Follow every contribution, keep your details current, and stay connected with the DBA team.</p>
          </div>
          <div className="relative border border-[#ead78f] bg-white/90 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#80620f]">A clear record</p>
          </div>
        </aside>
        <div className="p-5 sm:p-8">
          <div className="mb-5 flex items-center gap-3 md:hidden">
            <img src={logo} alt="DBA" className="h-48 w-48 rounded-full object-cover" />
            <p className="font-bold text-slate-800">Welcome to DBA</p>
          </div>
          {mode === "login" ? (
            <form onSubmit={submit} className="space-y-4">
              <p className="mb-2 text-sm text-slate-500">Choose your account type and sign in securely.</p>
              <div className="grid grid-cols-2 gap-2 rounded-md bg-slate-100 p-1">
                {["Administrator", "Member"].map((x) => (
                  <button key={x} type="button" onClick={() => setRole(x)}
                    className={`px-3 py-2.5 text-sm font-bold transition ${role === x ? "bg-[#f5d14c] text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
                    {x}
                  </button>
                ))}
              </div>
              <GoogleSignInButton role={role} />
              <div className="flex items-center gap-3 text-xs font-medium text-slate-400"><span className="h-px flex-1 bg-slate-200" />or use your password<span className="h-px flex-1 bg-slate-200" /></div>
              <Field label={role === "Administrator" ? "Admin username" : "Member ID (e.g. DBA001) or phone"} value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder={role === "Administrator" ? "Enter your username" : "e.g. DBA001 or 0788000000"} autoComplete="username" required />
              <Field label="Password" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" required />
              <Btn type="submit" variant="success" className="w-full rounded-md py-3" loading={busy}>{busy ? "Signing in..." : "Sign in"}</Btn>
              <p className="text-center text-sm text-slate-600">
                New here?{" "}
                <button type="button" onClick={() => setMode("register")} className="font-bold text-[#80620f] hover:underline">Create an account</button>
              </p>
            </form>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm text-slate-500">Start your member account with DBA.</p>
              <Field label="Full names" value={signup.fullName} onChange={setS("fullName")} placeholder="e.g. Habimana Jean" required />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone number" value={signup.phone} onChange={setS("phone")} placeholder="078..." required />
                <Field label="Email (optional)" type="email" value={signup.email} onChange={setS("email")} placeholder="e.g. jean@example.com" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="National ID (optional)" value={signup.nationalId} onChange={setS("nationalId")} placeholder="Enter national ID" />
                <UbwizigameSelect value={signup.ubwizigame} onChange={setS("ubwizigame")} />
              </div>
              <Field label="Password (min 6 characters)" type="password" value={signup.password} onChange={setS("password")} placeholder="Create a password" autoComplete="new-password" minLength={6} required />
              <Btn type="submit" variant="danger" className="w-full rounded-md py-3" loading={busy}>{busy ? "Creating account..." : "Open member account"}</Btn>
              <p className="text-center text-sm text-slate-600">
                Already a member?{" "}
                <button type="button" onClick={() => setMode("login")} className="font-bold text-[#80620f] hover:underline">Sign in</button>
              </p>
            </form>
          )}
        </div>
      </div>
    </Modal>
  );
}

/* =====================================================================
   ADMIN PAGES
===================================================================== */
const loanTone = (s) => (s === "APPROVED" || s === "PAID" ? "green" : s === "PENDING" ? "blue" : "orange");

function PageTools({ children }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{children}</div>;
}

function AdminDashboard({ calc, data, setPage }) {
  const s = calc.stats;
  const month = thisMonth();
  const pending = data.loans.filter((l) => l.status === "PENDING").length;
  const savingsMembers = new Set(data.savings.filter((saving) => saving.month === month && Number(saving.normalSaving) > 0).map((saving) => Number(saving.memberId)));
  const ingobokaMembers = new Set(data.ingoboka.filter((item) => item.month === month && Number(item.amount) > 0).map((item) => Number(item.memberId)));
  const reviewedLoans = data.loans.filter((loan) => loan.status !== "PENDING").length;
  const memberCount = data.members.length;
  const dashboardMetrics = [
    { label: "Members", value: s.totalMembers, icon: Users, tone: "green" },
    { label: "Total savings", value: money(s.totalSav), icon: Wallet, tone: "yellow" },
    { label: "Ingoboka fund", value: money(s.totalIng), icon: HeartHandshake, tone: "green" },
    { label: "Penalties", value: money(s.totalPen), icon: AlertCircle, tone: "orange" },
    { label: "Loans outstanding", value: money(s.activePrincipal), icon: Banknote, tone: "orange" },
    { label: "Interest collected", value: money(s.totalInt), icon: Receipt, tone: "yellow" },
    { label: "Expenses", value: money(s.totalExp), icon: FileBarChart2, tone: "green" },
    { label: "Umugabane cumulative since Jan 2025", value: money(s.cumulativeUmugabane), icon: Wallet, tone: "yellow" },
  ];
  const actions = [
    ["members", "Register a new member"],
    ["savings", "Record monthly savings"],
    ["ingoboka", "Record Ingoboka"],
    ["loans", `Review loan applications (${pending} pending)`],
    ["repayments", "Record a loan repayment"],
  ];
  const recent = data.savings.slice(0, 6);
  return (
    <div className="space-y-4">
      <section aria-label="Cooperative financial summary" className="overflow-hidden rounded-md border border-emerald-900/10 bg-white shadow-sm">
        <div className="relative overflow-hidden bg-gradient-to-r from-emerald-800 via-green-700 to-[#166534] px-5 py-5 text-white sm:px-7 sm:py-6">
          <div className="absolute -right-8 -top-14 h-44 w-44 rounded-full border-[24px] border-yellow-300/15" aria-hidden="true" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-yellow-200"><Wallet className="h-4 w-4" /> Available cash</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums tracking-tight sm:text-4xl">{money(s.availableCash)}</p>
              <p className="mt-1 text-xs text-white/75">Current cooperative balance</p>
            </div>
            <div className="flex min-w-[145px] items-center gap-3 rounded-md border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#f97316] text-white"><Clock3 className="h-5 w-5" /></span>
              <div><p className="text-[10px] font-bold uppercase tracking-wider text-white/75">Pending loans</p><p className="mt-0.5 text-xl font-extrabold tabular-nums">{pending}</p></div>
            </div>
          </div>
          <div className="relative mt-5 flex items-center gap-2 text-[11px] font-semibold text-yellow-100"><span className="h-1.5 w-1.5 rounded-full bg-yellow-300" /> Transparent records · {month}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 bg-slate-50/70 p-3 sm:grid-cols-3 lg:grid-cols-4 sm:p-4">
          {dashboardMetrics.map(({ label, value, icon: Icon, tone }) => {
            const styles = tone === "orange"
              ? "border-orange-200 bg-orange-50 text-orange-700"
              : tone === "yellow"
                ? "border-yellow-200 bg-yellow-50 text-amber-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700";
            return (
              <div key={label} className="min-w-0 rounded-md border border-slate-200 bg-white p-2.5 transition hover:-translate-y-0.5 hover:shadow-sm sm:p-3">
                <div className="flex items-center justify-between gap-2"><p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-[11px]">{label}</p><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${styles}`}><Icon className="h-3.5 w-3.5" /></span></div>
                <p className="mt-1 truncate text-sm font-extrabold tabular-nums text-slate-900 sm:text-base">{value}</p>
              </div>
            );
          })}
        </div>
      </section>
      <Card title={`Progress overview · ${month}`}>
        <div className="grid gap-3 md:grid-cols-3">
          <ProgressRing
            label="Monthly savings"
            percent={percentOf(savingsMembers.size, memberCount)}
            detail={`${savingsMembers.size} of ${memberCount} members recorded a saving`}
          />
          <ProgressRing
            label="Ingoboka"
            percent={percentOf(ingobokaMembers.size, memberCount)}
            detail={`${ingobokaMembers.size} of ${memberCount} members contributed`}
            accent="yellow"
          />
          <ProgressRing
            label="Loan decisions"
            percent={percentOf(reviewedLoans, data.loans.length)}
            detail={`${reviewedLoans} of ${data.loans.length} applications reviewed`}
          />
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Recent savings" className="xl:col-span-2">
          <DataTable
            columns={[
              { label: "Date / time", render: (r) => `${r.paymentDate}${r.paymentTime ? ` · ${r.paymentTime}` : ""}` },
              { label: "Member", render: (r) => calc.memberById(r.memberId)?.fullName || "-" },
              { label: "Month", key: "month" },
              { label: "Total", right: true, render: (r) => money(r.totalReceived) },
            ]}
            rows={recent}
            empty="No savings recorded yet."
          />
        </Card>
        <Card title="Quick actions">
          <div className="space-y-2">
            {actions.map(([id, label]) => (
              <button key={id} type="button" onClick={() => setPage(id)}
                className="w-full cursor-pointer border border-slate-200 px-4 py-2.5 text-left text-sm font-semibold text-[#735708] hover:border-[#c99c12] hover:bg-[#fff9e8]">
                {label}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function MemberForm({ initial, onSubmit, onClose, busy }) {
  const isEdit = !!initial;
  const [f, setF] = useState({
    fullName: initial?.fullName || "",
    phone: initial?.phone || "",
    email: initial?.email || "",
    nationalId: initial?.nationalId || "",
    registrationNumber: initial?.registrationNumber || "",
    umugabane: initial?.umugabane || 1,
    ubwizigame: initial?.ubwizigame || 0,
    adherenceMonth: initial?.adherenceMonth || thisMonth(),
    registered: initial?.registered || today(),
    address: initial?.address || {},
    nextOfKin: initial?.nextOfKin || {},
    password: "",
  });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setNested = (group, key) => (e) => setF((p) => ({
    ...p,
    [group]: { ...p[group], [key]: e.target.value },
  }));
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit({ ...f, umugabane: Number(f.umugabane), ubwizigame: Number(f.ubwizigame) }); }}
      className="space-y-4"
    >
      <Field label="Full names" value={f.fullName} onChange={set("fullName")} placeholder="e.g. Habimana Jean" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number" value={f.phone} onChange={set("phone")} placeholder="0788000000" required />
        <Field label="Email (optional)" type="email" value={f.email} onChange={set("email")} placeholder="e.g. jean@example.com" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="National ID (optional)" value={f.nationalId} onChange={set("nationalId")} placeholder="Enter national ID" />
        <Field label="Umugabane shares" type="number" min={1} max={10} value={f.umugabane} onChange={set("umugabane")} required />
        <UbwizigameSelect value={f.ubwizigame} onChange={set("ubwizigame")} />
      </div>
      {isEdit && <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Member ID / registration number" value={f.registrationNumber} onChange={set("registrationNumber")} required />
        <Field label="Starting month" type="month" value={f.adherenceMonth} onChange={set("adherenceMonth")} />
        <Field label="Registration date" type="date" value={f.registered} onChange={set("registered")} />
        {["district", "sector", "cell", "village"].map((key) => (
          <Field key={`address-${key}`} label={`Address · ${key}`} value={f.address[key] || ""} onChange={setNested("address", key)} />
        ))}
        {["fullName", "relationship", "phone", "email", "district", "sector", "cell", "village"].map((key) => (
          <Field key={`kin-${key}`} label={`Next of kin · ${key}`} value={f.nextOfKin[key] || ""} onChange={setNested("nextOfKin", key)} />
        ))}
      </div>}
      {!isEdit && <Field label="Password (leave empty to generate one)" value={f.password} onChange={set("password")} placeholder="Optional" />}
      <Note tone="green">
        Monthly total including Ingoboka: <strong>{money(Number(f.umugabane) * UMUGABANE_VALUE + Number(f.ubwizigame) * UBWIZIGAME_VALUE + INGOBOKA_VALUE)}</strong>
      </Note>
      <div className="flex justify-end gap-2 pt-2">
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn type="submit" variant="success" disabled={busy}>{isEdit ? "Save changes" : "Register member"}</Btn>
      </div>
    </form>
  );
}

function MemberDetails({ m, calc, data }) {
  const rows = [
    ["Registration no.", m.registrationNumber], ["Full name", m.fullName], ["Phone", m.phone],
    ["Email", m.email || "-"], ["National ID", m.nationalId || "-"], ["Registered", m.registered || "-"],
    ["Starting month", m.adherenceMonth || "-"], ["Umugabane / Ubwizigame", `${m.umugabane || 1} / ${m.ubwizigame || 0}`],
    ["Monthly saving", money(calc.monthlySaving(m))], ["12-month loan limit", money(calc.twelveMonthSaving(m))],
    ["Total savings", money(calc.savingsTotal(m.id))], ["Total Ingoboka", money(calc.ingobokaTotal(m.id))],
    ["Total penalties", money(calc.penaltiesTotal(m.id))], ["Outstanding loan", money(calc.memberLoansTotal(m.id))],
    ["District / Sector", `${m.address?.district || "-"} / ${m.address?.sector || "-"}`],
    ["Cell / Village", `${m.address?.cell || "-"} / ${m.address?.village || "-"}`],
    ["Next of kin", m.nextOfKin?.fullName || "-"], ["Kin relationship", m.nextOfKin?.relationship || "-"],
    ["Kin phone", m.nextOfKin?.phone || "-"], ["Kin email", m.nextOfKin?.email || "-"],
  ];
  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-md border border-slate-200">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-slate-100">
            {rows.map(([k, v]) => (
              <tr key={k}><th className="w-2/5 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-600">{k}</th><td className="px-3 py-2">{v}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <h3 className="mb-3 font-bold text-slate-900">Dated savings history</h3>
        <DataTable
          columns={[
            { label: "Date / time", render: (s) => `${s.paymentDate}${s.paymentTime ? ` · ${s.paymentTime}` : ""}` },
            { label: "Month", key: "month" },
            { label: "Saved", right: true, render: (s) => money(s.normalSaving) },
            { label: "Penalty", right: true, render: (s) => money(s.penalty) },
            { label: "Total", right: true, render: (s) => <strong>{money(s.totalReceived)}</strong> },
          ]}
          rows={data.savings.filter((s) => Number(s.memberId) === Number(m.id))}
          empty="No savings recorded for this member yet."
        />
      </div>
    </div>
  );
}

function AdminMembers({ calc, data, run, notify, showSecret }) {
  const [modal, setModal] = useState(null); // {type:'add'|'edit'|'view', m?}
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async (body) => {
    setBusy(true);
    const r = await run(() => api("/members", { method: "POST", body }));
    setBusy(false);
    if (!r) return;
    setModal(null);
    notify(`Member registered (${r.member.registrationNumber}).`);
    if (r.generatedPassword)
      showSecret({
        title: "Member created",
        text: `Give these login details to ${r.member.fullName}:`,
        lines: [`Member ID: ${r.member.registrationNumber}`, `Password: ${r.generatedPassword}`],
      });
  };
  const update = async (body) => {
    setBusy(true);
    const r = await run(() => api(`/members/${modal.m.id}`, { method: "PUT", body }));
    setBusy(false);
    if (r) { setModal(null); notify("Member details updated."); }
  };
  const toggleMemberStatus = async (m) => {
    const nextActive = !m.isActive;
    const message = nextActive
      ? `Reactivate ${m.fullName}? They will be able to sign in again.`
      : `Suspend ${m.fullName}? Their sign-in will be blocked, but all records will be kept.`;
    if (!window.confirm(message)) return;
    const result = await run(() => api(`/members/${m.id}/status`, {
      method: "PUT",
      body: { isActive: nextActive },
    }));
    if (result) notify(nextActive ? "Member reactivated." : "Member suspended. Their records were retained.");
  };

  const s = q.toLowerCase();
  const list = data.members.filter(
    (m) => m.registrationNumber.toLowerCase().includes(s) || m.fullName.toLowerCase().includes(s) ||
      m.phone.toLowerCase().includes(s) || (m.nationalId || "").toLowerCase().includes(s)
  );

  const columns = [
    {
      label: "Member",
      render: (m) => (
        <div className="min-w-0">
          <strong className="block truncate text-slate-900">{m.fullName}</strong>
          <span className="mt-0.5 block text-xs font-semibold text-emerald-800">{m.registrationNumber}</span>
        </div>
      ),
    },
    {
      label: "Contact",
      render: (m) => (
        <div className="min-w-0 text-xs leading-5 text-slate-600">
          <span className="block break-words">{m.phone}</span>
          {m.email && <span className="block break-all text-slate-500">{m.email}</span>}
        </div>
      ),
    },
    {
      label: "Total saved",
      render: (m) => (
        <div>
          <strong className="block whitespace-nowrap tabular-nums text-slate-900">{money(calc.savingsTotal(m.id))}</strong>
          <span className="mt-0.5 block whitespace-nowrap text-xs text-slate-500">{m.registered ? `Member since ${m.registered}` : "Savings to date"}</span>
        </div>
      ),
    },
    {
      label: "Status",
      render: (m) => <Badge tone={m.isActive ? "green" : "orange"}>{m.isActive ? "Active" : "Suspended"}</Badge>,
    },
    {
      label: "More",
      render: (m) => (
        <details className="group relative min-w-0">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-800 transition hover:border-emerald-700 hover:bg-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20">
            More details <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 min-w-0 space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3 lg:absolute lg:right-0 lg:top-full lg:z-20 lg:mt-1 lg:w-[min(34rem,calc(100vw-3rem))] lg:shadow-xl">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {[
                ["Umugabane", m.umugabane || 1],
                ["Ubwizigame", m.ubwizigame || 0],
                ["Monthly saving", money(calc.monthlySaving(m))],
                ["Ingoboka", money(calc.ingobokaTotal(m.id))],
                ["Penalties", money(calc.penaltiesTotal(m.id))],
                ["Loan balance", money(calc.memberLoansTotal(m.id))],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0 border-l-2 border-emerald-700 bg-white px-2 py-1.5">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                  <p className="mt-0.5 truncate text-xs font-bold tabular-nums text-slate-900">{value}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold text-slate-700">Recent savings</p>
              {data.savings.filter((saving) => Number(saving.memberId) === Number(m.id)).slice(0, 3).length ? (
                <div className="space-y-1">
                  {data.savings.filter((saving) => Number(saving.memberId) === Number(m.id)).slice(0, 3).map((saving) => (
                    <div key={saving.id} className="flex min-w-0 items-center justify-between gap-2 border-b border-slate-200 py-1 text-xs last:border-0">
                      <span className="min-w-0 truncate text-slate-600">{saving.paymentDate}{saving.paymentTime ? ` · ${saving.paymentTime}` : ""} · {saving.month}</span>
                      <strong className="shrink-0 tabular-nums text-slate-900">{money(saving.totalReceived)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No savings recorded yet.</p>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-slate-200 pt-2">
              <Btn size="sm" variant="light" onClick={() => setModal({ type: "view", m })}><Eye className="h-3.5 w-3.5" /> Full profile</Btn>
              <Btn size="sm" variant="light" onClick={() => setModal({ type: "edit", m })}><Pencil className="h-3.5 w-3.5" /> Edit</Btn>
              <Btn size="sm" variant="light" onClick={() => printStatement(calc, m.id)}><Printer className="h-3.5 w-3.5" /> Statement</Btn>
              <Btn size="sm" variant={m.isActive ? "danger" : "success"} onClick={() => toggleMemberStatus(m)}>
                {m.isActive ? "Suspend (keep records)" : "Reactivate"}
              </Btn>
            </div>
          </div>
        </details>
      ),
    },
  ];

  return (
    <Card title={`Members (${data.members.length}) · ${data.members.filter((member) => member.isActive).length} active · ${data.members.filter((member) => !member.isActive).length} suspended`}>
      <PageTools>
        <SearchBox value={q} onChange={setQ} placeholder="Search ID, name, phone, national ID..." />
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={() => exportMembersCsv(calc, data.members)}><FileSpreadsheet className="h-4 w-4" /> Export CSV</Btn>
          <Btn onClick={() => setModal({ type: "add" })}><Plus className="h-4 w-4" /> Add member</Btn>
        </div>
      </PageTools>
      <DataTable columns={columns} rows={list} empty="No members found." />

      {modal?.type === "add" && (
        <Modal title="Register a new member" icon={UserPlus} onClose={() => setModal(null)}>
          <MemberForm onSubmit={create} onClose={() => setModal(null)} busy={busy} />
        </Modal>
      )}
      {modal?.type === "edit" && (
        <Modal title={`Edit ${modal.m.registrationNumber}`} icon={Pencil} onClose={() => setModal(null)}>
          <MemberForm initial={modal.m} onSubmit={update} onClose={() => setModal(null)} busy={busy} />
        </Modal>
      )}
      {modal?.type === "view" && (
        <Modal title="Member details" icon={Eye} onClose={() => setModal(null)} wide>
          <MemberDetails m={modal.m} calc={calc} data={data} />
        </Modal>
      )}
    </Card>
  );
}

function AdminSavings({ calc, data, run, notify }) {
  const [form, setForm] = useState({ memberId: "", month: thisMonth(), date: today(), time: localTime(), amount: "" });
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const m = calc.memberById(form.memberId);
  const normal = Number(form.amount) || (m ? calc.monthlySaving(m) : 0);
  const late = Number((form.date || "").split("-")[2] || 1) > 10;
  const penalty = late ? Math.round(normal * 0.2) : 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!m) return notify("Select a valid member.", "error");
    const r = await run(() => api("/savings", { method: "POST", body: { memberId: m.id, month: form.month, paymentDate: form.date, paymentTime: form.time, amount: normal } }));
    if (r) notify(`Savings recorded for ${m.fullName}: ${money(r.saving.totalReceived)}${r.saving.penalty > 0 ? ` (includes ${money(r.saving.penalty)} late penalty)` : ""}`);
  };
  const saveEdit = async (body) => {
    const result = await run(() => api(`/savings/${editing.id}`, { method: "PUT", body }));
    if (result) {
      setEditing(null);
      notify("Savings record updated.");
    }
  };
  const remove = async (saving) => {
    if (!window.confirm(`Delete the ${saving.month} savings record for ${calc.memberById(saving.memberId)?.fullName || "this member"}?`)) return;
    const result = await run(() => api(`/savings/${saving.id}`, { method: "DELETE" }));
    if (result) notify("Savings record deleted.");
  };

  const x = q.toLowerCase();
  const list = data.savings.filter((s) => {
    const mm = calc.memberById(s.memberId);
    return mm && (mm.fullName.toLowerCase().includes(x) || s.month.includes(x) || mm.registrationNumber.toLowerCase().includes(x));
  });

  return (
    <div className="space-y-6">
      <Card title="Record monthly savings">
        <form onSubmit={submit} className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={(e) => setForm((f) => ({ ...f, memberId: e.target.value, amount: "" }))} />
          <Field label="Payment month" type="month" value={form.month} onChange={set("month")} required />
          <Field label="Payment date" type="date" value={form.date} onChange={set("date")} required />
          <Field label="Payment time" type="time" value={form.time} onChange={set("time")} required />
          <Field label="Amount saved (RWF)" type="number" min={1} value={form.amount || (m ? calc.monthlySaving(m) : "")} onChange={set("amount")} required />
          <Btn type="submit" variant="success">Record savings</Btn>
        </form>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Note>Umugabane and Ubwizigame are normal savings. <strong>Ingoboka is recorded separately.</strong></Note>
          <Note tone="orange">Payments after the 10th get a <strong>20% penalty</strong>, recorded separately and not counted toward loan eligibility.</Note>
        </div>
        {m && (
          <p className="mt-3 text-sm text-slate-700">
            Savings <strong>{money(normal)}</strong> + penalty <strong className={late ? "text-[#956d12]" : ""}>{money(penalty)}</strong> = total received <strong className="text-[#80620f]">{money(normal + penalty)}</strong>
          </p>
        )}
      </Card>

      <Card title="Contribution history">
        <PageTools><SearchBox value={q} onChange={setQ} placeholder="Search member or month..." /></PageTools>
        <DataTable
          columns={[
            { label: "Date / time", render: (s) => `${s.paymentDate}${s.paymentTime ? ` · ${s.paymentTime}` : ""}` },
            { label: "Reg No", render: (s) => calc.memberById(s.memberId)?.registrationNumber },
            { label: "Member", render: (s) => calc.memberById(s.memberId)?.fullName },
            { label: "Month", key: "month" },
            { label: "Normal saving", right: true, render: (s) => money(s.normalSaving) },
            { label: "Penalty", right: true, render: (s) => money(s.penalty) },
            { label: "Total", right: true, render: (s) => <strong>{money(s.totalReceived)}</strong> },
            { label: "Status", render: (s) => <Badge tone={s.penalty > 0 ? "orange" : "green"}>{s.penalty > 0 ? "Late" : "On time"}</Badge> },
            { label: "Receipt", render: (s) => <Btn size="sm" variant="light" onClick={() => printReceipt(calc, s)}><Printer className="h-3.5 w-3.5" /> Print</Btn> },
            { label: "Edit / delete", render: (s) => <div className="flex gap-1">
              <Btn size="sm" variant="light" onClick={() => setEditing(s)}><Pencil className="h-3.5 w-3.5" /></Btn>
              <Btn size="sm" variant="danger" onClick={() => remove(s)}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </div> },
          ]}
          rows={list}
          empty="No savings recorded yet."
        />
      </Card>
      {editing && <FinancialRecordEditor kind="saving" record={editing} members={data.members} loans={data.loans}
        onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AdminIngoboka({ calc, data, run, notify }) {
  const [form, setForm] = useState({ memberId: "", month: thisMonth(), date: today(), amount: INGOBOKA_VALUE });
  const [editing, setEditing] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const m = calc.memberById(form.memberId);
    if (!m) return notify("Select a member first.", "error");
    if (Number(form.amount) < INGOBOKA_VALUE) return notify("Ingoboka amount cannot be less than 2,000 RWF.", "error");
    const r = await run(() => api("/ingoboka", { method: "POST", body: { memberId: m.id, month: form.month, paymentDate: form.date, amount: Number(form.amount) } }));
    if (r) notify(`Ingoboka of ${money(form.amount)} recorded for ${m.fullName}.`);
  };
  const saveEdit = async (body) => {
    const result = await run(() => api(`/ingoboka/${editing.id}`, { method: "PUT", body }));
    if (result) {
      setEditing(null);
      notify("Ingoboka record updated.");
    }
  };
  const remove = async (item) => {
    if (!window.confirm(`Delete the Ingoboka record for ${calc.memberById(item.memberId)?.fullName || "this member"}?`)) return;
    const result = await run(() => api(`/ingoboka/${item.id}`, { method: "DELETE" }));
    if (result) notify("Ingoboka record deleted.");
  };

  return (
    <div className="space-y-6">
      <Card title="Record Ingoboka">
        <form onSubmit={submit} className="grid items-end gap-4 md:grid-cols-5">
          <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={set("memberId")} />
          <Field label="Month" type="month" value={form.month} onChange={set("month")} required />
          <Field label="Payment date" type="date" value={form.date} onChange={set("date")} required />
          <Field label="Amount (min 2,000)" type="number" min={2000} value={form.amount} onChange={set("amount")} required />
          <Btn type="submit" variant="success">Record</Btn>
        </form>
        <div className="mt-4"><Note><strong>Ingoboka is 2,000 RWF per member per month</strong> and is a separate fund from savings and penalties.</Note></div>
      </Card>
      <Card title="Ingoboka history">
        <DataTable
          columns={[
            { label: "Payment date", key: "paymentDate" },
            { label: "Reg No", render: (i) => calc.memberById(i.memberId)?.registrationNumber },
            { label: "Member", render: (i) => calc.memberById(i.memberId)?.fullName || "Unknown" },
            { label: "Month", key: "month" },
            { label: "Amount", right: true, render: (i) => <strong>{money(i.amount)}</strong> },
            { label: "Edit / delete", render: (i) => <div className="flex gap-1">
              <Btn size="sm" variant="light" onClick={() => setEditing(i)}><Pencil className="h-3.5 w-3.5" /></Btn>
              <Btn size="sm" variant="danger" onClick={() => remove(i)}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </div> },
          ]}
          rows={data.ingoboka}
          empty="No Ingoboka recorded yet."
          footer={data.ingoboka.length > 0 && (
            <tfoot className="bg-slate-100 font-bold">
              <tr><td colSpan={4} className="px-3 py-2.5 text-right">Total</td><td className="px-3 py-2.5 text-right">{money(calc.stats.totalIng)}</td></tr>
            </tfoot>
          )}
        />
      </Card>
      {editing && <FinancialRecordEditor kind="ingoboka" record={editing} members={data.members} loans={data.loans}
        onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AdminLoans({ calc, data, run, notify, setData }) {
  const [form, setForm] = useState({ memberId: "", amount: "", months: 6, purpose: "" });
  const [editing, setEditing] = useState(null);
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
    if (r?.loan) {
      setData((current) => ({
        ...current,
        loans: current.loans.map((item) => Number(item.id) === Number(r.loan.id) ? r.loan : item),
      }));
      notify(action === "approve" ? "Loan approved and status updated." : "Loan rejected.", action === "approve" ? "success" : "error");
    }
  };
  const saveEdit = async (body) => {
    const result = await run(() => api(`/loans/${editing.id}`, { method: "PUT", body }));
    if (result) {
      setEditing(null);
      notify("Loan record updated.");
    }
  };
  const remove = async (loan) => {
    if (!window.confirm(`Delete loan #${loan.id} and its repayment records?`)) return;
    const result = await run(() => api(`/loans/${loan.id}`, { method: "DELETE" }));
    if (result) notify("Loan and linked repayments deleted.");
  };

  return (
    <div className="space-y-6">
      <Card title="New loan application">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={set("memberId")} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Loan amount (RWF)" type="number" min={1} value={form.amount} onChange={set("amount")} placeholder="Enter amount" required />
              <Field label="Period (months)" type="number" min={1} max={60} value={form.months} onChange={set("months")} placeholder="e.g. 6" required />
            </div>
            <Field label="Loan purpose" as="textarea" rows={2} value={form.purpose} onChange={set("purpose")} placeholder="Briefly explain why you need the loan" />
          </div>
          <div className="space-y-3">
            <table className="w-full rounded-md border border-slate-200 text-sm">
              <tbody className="divide-y divide-slate-100">
                <tr><th className="bg-slate-50 px-3 py-2 text-left font-semibold">12-month saving limit</th><td className="px-3 py-2 text-right">{money(limit)}</td></tr>
                <tr><th className="bg-slate-50 px-3 py-2 text-left font-semibold">Outstanding loan</th><td className="px-3 py-2 text-right">{money(existing)}</td></tr>
                <tr><th className="bg-slate-50 px-3 py-2 text-left font-semibold">Available capacity</th><td className="px-3 py-2 text-right font-bold text-[#80620f]">{money(available)}</td></tr>
                <tr><th className="bg-slate-50 px-3 py-2 text-left font-semibold">First-month interest (2%)</th><td className="px-3 py-2 text-right">{money((Number(form.amount) || 0) * LOAN_RATE)}</td></tr>
              </tbody>
            </table>
            <Note tone="orange">The limit is based on 12 months of Umugabane + Ubwizigame. <strong>Ingoboka and penalties are not added.</strong></Note>
          </div>
          <div className="md:col-span-2"><Btn type="submit" variant="danger">Submit loan application</Btn></div>
        </form>
      </Card>

      <Card title="Loan applications">
        <DataTable
          columns={[
            { label: "Applied", render: (l) => l.applicationDate || "-" },
            { label: "Bank", render: (l) => l.bankName || "-" },
            { label: "Months", right: true, key: "months" },
            { label: "Principal", right: true, render: (l) => money(l.principal) },
            { label: "Balance", right: true, render: (l) => money(calc.principalBalance(l)) },
            { label: "Status", render: (l) => <Badge tone={loanTone(l.status)}>{l.status}</Badge> },
            {
              label: "Actions",
              render: (l) => (
                <div className="flex flex-wrap gap-1.5">
                  {l.status === "PENDING" && <>
                  <Btn size="sm" variant="success" onClick={() => decide(l, "approve")}>Approve</Btn>
                  <Btn size="sm" variant="danger" onClick={() => decide(l, "reject")}>Reject</Btn>
                  </>}
                <Btn size="sm" variant="light" onClick={() => setEditing(l)}><Pencil className="h-3.5 w-3.5" /></Btn>
                <Btn size="sm" variant="danger" onClick={() => remove(l)}><Trash2 className="h-3.5 w-3.5" /></Btn>
                </div>
              ),
            },
          ]}
          rows={data.loans}
          empty="No loans yet."
        />
      </Card>
      {editing && <FinancialRecordEditor kind="loan" record={editing} members={data.members} loans={data.loans}
        onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AdminRepayments({ calc, data, run, notify }) {
  const [form, setForm] = useState({ loanId: "", principal: "", interest: "", date: today() });
  const [editing, setEditing] = useState(null);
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

  const reps = [...data.repayments].sort((a, b) => dbaDate(b.date) - dbaDate(a.date));
  const saveEdit = async (body) => {
    const result = await run(() => api(`/repayments/${editing.id}`, { method: "PUT", body }));
    if (result) {
      setEditing(null);
      notify("Repayment record updated.");
    }
  };
  const remove = async (repayment) => {
    if (!window.confirm("Delete this repayment record? Loan balances and interest totals will be recalculated.")) return;
    const result = await run(() => api(`/repayments/${repayment.id}`, { method: "DELETE" }));
    if (result) notify("Repayment record deleted.");
  };

  return (
    <div className="space-y-6">
      <Card title="Record a repayment (capital and interest separately)">
        <form onSubmit={submit} className="space-y-4">
          <Field as="select" label="Active loan" value={form.loanId} onChange={set("loanId")}>
            <option value="">Select loan</option>
            {active.map((l) => {
              const m = calc.memberById(l.memberId);
              return <option key={l.id} value={l.id}>{m?.registrationNumber} ({m?.fullName}) - capital {money(calc.principalBalance(l))}, interest due {money(calc.interestDue(l))}</option>;
            })}
          </Field>
          {loan && (
            <DataTable
              columns={[
                { label: "Outstanding capital", right: true, render: (l) => money(calc.principalBalance(l)) },
                { label: "Accrued interest due", right: true, render: (l) => money(calc.interestDue(l)) },
                { label: "Monthly interest (2%)", right: true, render: (l) => money(calc.monthlyInterest(l)) },
                { label: "Total balance", right: true, render: (l) => <strong>{money(calc.principalBalance(l) + calc.interestDue(l))}</strong> },
              ]}
              rows={[loan]}
            />
          )}
          <div className="grid items-end gap-4 sm:grid-cols-4">
            <Field label="Capital instalment (RWF)" type="number" min={0} value={form.principal} onChange={set("principal")} />
            <Field label="Interest instalment (RWF)" type="number" min={0} value={form.interest} onChange={set("interest")} />
            <Field label="Payment date" type="date" value={form.date} onChange={set("date")} required />
            <Btn type="submit" variant="success">Record repayment</Btn>
          </div>
        </form>
      </Card>

      <Card title="Repayment transactions">
        <DataTable
          columns={[
            { label: "Date", render: (r) => dbaDate(r.date).toLocaleDateString() },
            { label: "Member", render: (r) => { const l = data.loans.find((x) => Number(x.id) === Number(r.loanId)); return l ? calc.memberById(l.memberId)?.fullName : "Unknown"; } },
            { label: "Loan #", key: "loanId" },
            { label: "Capital", right: true, render: (r) => money(r.principalPaid) },
            { label: "Interest", right: true, render: (r) => money(r.interestPaid) },
            { label: "Total", right: true, render: (r) => <strong>{money(r.principalPaid + r.interestPaid)}</strong> },
            { label: "Edit / delete", render: (r) => <div className="flex gap-1">
              <Btn size="sm" variant="light" onClick={() => setEditing(r)}><Pencil className="h-3.5 w-3.5" /></Btn>
              <Btn size="sm" variant="danger" onClick={() => remove(r)}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </div> },
          ]}
          rows={reps}
          empty="No repayments yet."
        />
      </Card>
      {editing && <FinancialRecordEditor kind="repayment" record={editing} members={data.members} loans={data.loans}
        onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AdminExpenses({ calc, data, run, notify }) {
  const [form, setForm] = useState({ category: EXPENSE_CATEGORIES[0], amount: "", date: today(), description: "" });
  const [editing, setEditing] = useState(null);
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
  const saveEdit = async (body) => {
    const result = await run(() => api(`/expenses/${editing.id}`, { method: "PUT", body }));
    if (result) {
      setEditing(null);
      notify("Expense updated.");
    }
  };

  return (
    <div className="space-y-6">
      <Card title="Record an expense">
        <form onSubmit={submit} className="grid items-end gap-4 md:grid-cols-5">
          <Field as="select" label="Category" value={form.category} onChange={set("category")}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Field>
          <Field label="Amount (RWF)" type="number" min={1} value={form.amount} onChange={set("amount")} required />
          <Field label="Date" type="date" value={form.date} onChange={set("date")} required />
          <Field label="Description" value={form.description} onChange={set("description")} placeholder="Reason..." />
          <Btn type="submit" variant="danger">Record expense</Btn>
        </form>
        <p className="mt-3 text-sm text-slate-500">Expenses reduce available cash without reducing members' recorded savings.</p>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Expense history" className="xl:col-span-2">
          <DataTable
            columns={[
              { label: "Date", key: "date" },
              { label: "Category", key: "category" },
              { label: "Description", render: (e) => e.description || "-" },
              { label: "Recorded by", render: (e) => e.recordedBy || "-" },
              { label: "Amount", right: true, render: (e) => <strong>{money(e.amount)}</strong> },
              { label: "Edit / delete", render: (e) => <div className="flex gap-1">
                <Btn size="sm" variant="light" onClick={() => setEditing(e)}><Pencil className="h-3.5 w-3.5" /></Btn>
                <Btn size="sm" variant="danger" onClick={() => remove(e.id)}><Trash2 className="h-3.5 w-3.5" /></Btn>
              </div> },
            ]}
            rows={data.expenses}
            empty="No expenses recorded."
          />
        </Card>
        <Card title="Summary by category">
          <DataTable
            columns={[
              { label: "Category", key: "cat" },
              { label: "Total", right: true, render: (r) => money(r.total) },
            ]}
            rows={EXPENSE_CATEGORIES.map((cat) => ({ id: cat, cat, total: sum(data.expenses.filter((e) => e.category === cat), (e) => e.amount) }))}
            footer={
              <tfoot className="bg-slate-100 font-bold">
                <tr><td className="px-3 py-2.5">Total expenses</td><td className="px-3 py-2.5 text-right">{money(calc.stats.totalExp)}</td></tr>
              </tfoot>
            }
          />
        </Card>
      </div>
      {editing && <FinancialRecordEditor kind="expense" record={editing} members={data.members} loans={data.loans}
        onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AdminPenalties({ data, run, notify, selectedYear }) {
  const [form, setForm] = useState({ memberId: "", type: "Late arrival", amount: "", date: today(), note: "" });
  const [editing, setEditing] = useState(null);
  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));
  useEffect(() => {
    let legacyRecords;
    try {
      legacyRecords = JSON.parse(localStorage.getItem("dba_penalty_records") || "[]");
    } catch {
      notify("Old browser penalty records could not be read; they remain in this browser.", "error");
      return;
    }
    if (!Array.isArray(legacyRecords) || legacyRecords.length === 0) return;
    run(() => api("/admin/penalties/import-legacy", { method: "POST", body: { records: legacyRecords } }))
      .then((result) => {
        if (!result) return;
        localStorage.removeItem("dba_penalty_records");
        notify(`${result.imported} older browser penalty record(s) transferred to the shared ledger.`);
      });
  }, [run, notify]);
  const charge = async (e) => {
    e.preventDefault();
    const member = data.members.find((item) => Number(item.id) === Number(form.memberId));
    const amount = Number(form.amount);
    if (!member || !(amount > 0)) return notify("Select a member and enter a valid penalty amount.", "error");
    const result = await run(() => api("/admin/penalties", {
      method: "POST",
      body: { memberId: member.id, type: form.type, amount, date: form.date, note: form.note },
    }));
    if (!result) return;
    setForm((current) => ({ ...current, memberId: "", amount: "", note: "" }));
    notify(`${money(amount)} penalty recorded for ${member.fullName}.`);
  };
  const remove = async (id) => {
    if (!window.confirm("Remove this manually recorded penalty?")) return;
    const result = await run(() => api(`/admin/penalties/${id}`, { method: "DELETE" }));
    if (result) notify("Penalty deleted.");
  };
  const saveEdit = async (body) => {
    const result = await run(() => api(`/admin/penalties/${editing.id}`, { method: "PUT", body }));
    if (result) {
      setEditing(null);
      notify("Penalty updated.");
    }
  };
  const inYear = (date) => String(date || "").startsWith(String(selectedYear));
  const savingsPenalties = data.savings
    .filter((saving) => saving.penalty > 0 && inYear(saving.month))
    .map((saving) => ({
      id: `saving-${saving.id}`, memberId: saving.memberId, date: saving.paymentDate,
      type: "Late savings penalty", note: `Contribution month ${saving.month}`,
      amount: saving.penalty, removable: false,
    }));
  const manualPenalties = (data.penaltyCharges || [])
    .filter((record) => inYear(record.date))
    .map((record) => ({ ...record, id: `charge-${record.id}`, chargeId: record.id, removable: true }));
  const interestRecords = data.repayments
    .filter((repayment) => repayment.interestPaid > 0 && inYear(repayment.date))
    .map((repayment) => {
      const loan = data.loans.find((item) => Number(item.id) === Number(repayment.loanId));
      return {
        id: `interest-${repayment.id}`, memberId: loan?.memberId, date: repayment.date,
        type: "Loan interest", note: "Interest paid with loan repayment",
        amount: repayment.interestPaid, removable: false,
      };
    });
  const records = [...savingsPenalties, ...manualPenalties, ...interestRecords]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const penaltyTotal = sum([...savingsPenalties, ...manualPenalties], (record) => record.amount);
  const interestTotal = sum(interestRecords, (record) => record.amount);
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label={`${selectedYear} penalties`} value={money(penaltyTotal)} tone="orange" />
        <Stat label={`${selectedYear} loan interest`} value={money(interestTotal)} tone="blue" />
        <Stat label="Backend records" value={records.length} tone="green" />
      </div>
      <Card title="Record a penalty">
        <form onSubmit={charge} className="grid items-end gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <MemberSelect label="Member" members={data.members} value={form.memberId} onChange={set("memberId")} required />
          <Field label="Penalty type" value={form.type} onChange={set("type")} required />
          <Field label="Amount (RWF)" type="number" min={1} step="1" value={form.amount} onChange={set("amount")} required />
          <Field label="Charge date" type="date" value={form.date} onChange={set("date")} required />
          <Btn type="submit" variant="danger"><AlertCircle className="h-4 w-4" /> Save penalty</Btn>
          <div className="sm:col-span-2 xl:col-span-5"><Field label="Reason / note (optional)" value={form.note} onChange={set("note")} placeholder="e.g. Arrived late to the meeting" /></div>
        </form>
      </Card>
      <Card title={`${selectedYear} penalties and interest`}>
        <DataTable columns={[
          { label: "Date", key: "date" },
          { label: "Member", render: (record) => data.members.find((item) => Number(item.id) === Number(record.memberId))?.fullName || "Unknown" },
          { label: "Type", key: "type" },
          { label: "Reason", render: (record) => record.note || "—" },
          { label: "Amount", right: true, render: (record) => <strong>{money(record.amount)}</strong> },
          { label: "Action", render: (record) => record.removable
            ? <div className="flex gap-1">
              <Btn size="sm" variant="light" onClick={() => setEditing(data.penaltyCharges.find((charge) => Number(charge.id) === Number(record.chargeId)))}><Pencil className="h-3.5 w-3.5" /></Btn>
              <Btn size="sm" variant="danger" onClick={() => remove(record.chargeId)}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </div>
            : <span className="text-xs text-slate-500">Saved transaction</span> },
        ]} rows={records} empty={`No penalties or interest recorded for ${selectedYear}.`} />
      </Card>
      {editing && <FinancialRecordEditor kind="penalty" record={editing} members={data.members} loans={data.loans}
        onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

function hasFinancialYearActivity(summary) {
  return [
    "yearUmugabane",
    "yearUbwizigame",
    "yearSavings",
    "yearPenalties",
    "yearInterest",
  ].some((key) => Number(summary?.[key]) > 0);
}

function AdminFinancialYear({ selectedYear }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const loading = summary?.year !== selectedYear && error?.year !== selectedYear;

  useEffect(() => {
    let active = true;
    api(`/financial-year-summary?year=${selectedYear}`)
      .then((result) => {
        if (active) {
          setSummary(result);
          setError(null);
        }
      })
      .catch((err) => { if (active) setError({ year: selectedYear, message: err.message }); });
    return () => { active = false; };
  }, [selectedYear]);

  const selectedSummary = summary?.year === selectedYear ? summary : null;
  const totals = selectedSummary?.totals;
  const yearMembers = selectedSummary?.members.filter(hasFinancialYearActivity) || [];
  const hasYearRecords = hasFinancialYearActivity(totals);
  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-600">
        Annual activity is shown for {selectedYear}; cumulative totals include records from 2025 through {selectedYear}.
      </p>
      {error?.year === selectedYear && <Note tone="orange">{error.message}</Note>}
      {loading && <p role="status" className="text-sm text-slate-500">Loading financial year records...</p>}
      {!loading && !error && selectedSummary && !hasYearRecords &&
        <p role="status" className="text-sm text-slate-500">No records yet for {selectedYear}.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={`${selectedYear} savings`} value={money(totals?.yearSavings)} tone="green" />
        <Stat label={`Cumulative savings since 2025`} value={money(totals?.cumulativeSavings)} tone="green" />
        <Stat label={`${selectedYear} penalties`} value={money(totals?.yearPenalties)} tone="orange" />
        <Stat label={`${selectedYear} interest collected`} value={money(totals?.yearInterest)} tone="blue" />
      </div>
      <Card title={`Member savings through ${selectedYear}`}>
        <DataTable columns={[
          { label: "Member", render: (row) => <><strong>{row.fullName}</strong><span className="block text-xs text-slate-500">{row.registrationNumber}</span></> },
          { label: "Umugabane saved (year)", right: true, render: (row) => money(row.yearUmugabane) },
          { label: "Umugabane cumulative", right: true, render: (row) => <strong>{money(row.cumulativeUmugabane)}</strong> },
          { label: "Total savings cumulative", right: true, render: (row) => money(row.cumulativeSavings) },
          { label: "Penalties cumulative", right: true, render: (row) => money(row.cumulativePenalties) },
          { label: "Interest cumulative", right: true, render: (row) => money(row.cumulativeInterest) },
        ]} rows={yearMembers} empty={loading ? "Loading records..." : `No records yet for ${selectedYear}.`} />
      </Card>
    </div>
  );
}

function buildReport(type, year, data, calc) {
  const inY = (v) => String(v || "").startsWith(year);
  if (type === "monthly") {
    const rows = Array.from({ length: 12 }, (_, i) => {
      const key = `${year}-${String(i + 1).padStart(2, "0")}`;
      const sav = sum(data.savings.filter((s) => s.month === key), (s) => s.normalSaving);
      const ing = sum(data.ingoboka.filter((x) => x.month === key), (x) => x.amount);
      const pen = sum(data.savings.filter((s) => s.month === key), (s) => s.penalty) +
        sum((data.penaltyCharges || []).filter((charge) => String(charge.date).startsWith(key)), (charge) => charge.amount);
      const exp = sum(data.expenses.filter((e) => String(e.date).startsWith(key)), (e) => e.amount);
      return [key, sav, ing, pen, exp, sav + ing + pen - exp];
    });
    const foot = ["Total", ...[1, 2, 3, 4, 5].map((c) => sum(rows, (r) => r[c]))];
    return { title: `Monthly report ${year}`, head: ["Month", "Savings", "Ingoboka", "Penalties", "Expenses", "Net"], rows, foot, moneyCols: [1, 2, 3, 4, 5] };
  }
  if (type === "annual") {
    const rows = [
      ["Total savings", sum(data.savings.filter((s) => inY(s.month)), (s) => s.normalSaving)],
      ["Total Ingoboka", sum(data.ingoboka.filter((i) => inY(i.month)), (i) => i.amount)],
      ["Total penalties", sum(data.savings.filter((s) => inY(s.month)), (s) => s.penalty) +
        sum((data.penaltyCharges || []).filter((charge) => inY(charge.date)), (charge) => charge.amount)],
      ["Loans approved", sum(data.loans.filter((l) => inY(l.approvedDate)), (l) => l.principal)],
      ["Capital repaid", sum(data.repayments.filter((r) => inY(r.date)), (r) => r.principalPaid)],
      ["Interest collected", sum(data.repayments.filter((r) => inY(r.date)), (r) => r.interestPaid)],
      ["Total expenses", sum(data.expenses.filter((e) => inY(e.date)), (e) => e.amount)],
    ];
    return { title: `Annual financial report ${year}`, head: ["Item", "Amount"], rows, moneyCols: [1] };
  }
  if (type === "members") {
    const rows = data.members.map((m) => [m.registrationNumber, m.fullName, m.phone, calc.savingsTotal(m.id), calc.ingobokaTotal(m.id), calc.penaltiesTotal(m.id), calc.memberLoansTotal(m.id)]);
    return { title: "Member report", head: ["Reg No", "Name", "Phone", "Savings", "Ingoboka", "Penalties", "Loan due"], rows, moneyCols: [3, 4, 5, 6] };
  }
  if (type === "loans") {
    const rows = data.loans.map((l) => [calc.memberById(l.memberId)?.fullName || "Unknown", l.status, l.applicationDate || "", l.principal, calc.principalPaid(l.id), calc.principalBalance(l), calc.interestDue(l)]);
    return { title: "Loan report", head: ["Member", "Status", "Applied", "Principal", "Capital repaid", "Balance", "Interest due"], rows, moneyCols: [3, 4, 5, 6] };
  }
  if (type === "penalties") {
    const rows = [
      ...data.savings.filter((s) => s.penalty > 0 && inY(s.month))
        .map((s) => [calc.memberById(s.memberId)?.fullName || "Unknown", s.month, s.paymentDate, s.penalty]),
      ...(data.penaltyCharges || []).filter((charge) => inY(charge.date))
        .map((charge) => [calc.memberById(charge.memberId)?.fullName || "Unknown", String(charge.date).slice(0, 7), charge.date, charge.amount]),
    ];
    return { title: `Penalty report ${year}`, head: ["Member", "Month", "Paid on", "Penalty"], rows, foot: ["Total", "", "", sum(rows, (r) => r[3])], moneyCols: [3] };
  }
  if (type === "ingoboka") {
    const rows = data.ingoboka.filter((i) => inY(i.month)).map((i) => [calc.memberById(i.memberId)?.fullName || "Unknown", i.month, i.paymentDate, i.amount]);
    return { title: `Ingoboka report ${year}`, head: ["Member", "Month", "Paid on", "Amount"], rows, foot: ["Total", "", "", sum(rows, (r) => r[3])], moneyCols: [3] };
  }
  const rows = data.expenses.filter((e) => inY(e.date)).map((e) => [e.date, e.category, e.description || "", e.amount]);
  return { title: `Expense report ${year}`, head: ["Date", "Category", "Description", "Amount"], rows, foot: ["Total", "", "", sum(rows, (r) => r[3])], moneyCols: [3] };
}

function AdminReports({ calc, data }) {
  const [type, setType] = useState("monthly");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [gen, setGen] = useState(null);
  const report = useMemo(() => (gen ? buildReport(gen.type, gen.year, data, calc) : null), [gen, data, calc]);
  const cell = (rep, v, j) => (rep.moneyCols.includes(j) ? money(v) : v);

  return (
    <div className="space-y-6">
      <Card title="Financial reports">
        <div className="grid items-end gap-4 sm:grid-cols-4">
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
          <Btn onClick={() => setGen({ type, year: String(year) })}>Generate report</Btn>
          <Btn variant="success" onClick={() => exportMembersCsv(calc, data.members)}><FileSpreadsheet className="h-4 w-4" /> Members CSV</Btn>
        </div>
      </Card>

      {report && (
        <Card
          title={report.title}
          action={<Btn size="sm" variant="light" onClick={() => exportRowsCsv(report.head, report.rows, `DBA_${gen.type}_${gen.year}.csv`)}><Download className="h-3.5 w-3.5" /> Export CSV</Btn>}
        >
          <div className="overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full min-w-max text-sm">
              <thead className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
                <tr>{report.head.map((hd, j) => <th key={hd} className={`px-3 py-2.5 font-bold ${report.moneyCols.includes(j) ? "text-right" : ""}`}>{hd}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.length === 0 ? (
                  <tr><td colSpan={report.head.length} className="px-3 py-10 text-center text-slate-500">No records for this report.</td></tr>
                ) : report.rows.map((r, i) => (
                  <tr key={i} className="odd:bg-white even:bg-slate-50/60">
                    {r.map((v, j) => <td key={j} className={`whitespace-nowrap px-3 py-2.5 ${report.moneyCols.includes(j) ? "text-right tabular-nums" : ""}`}>{cell(report, v, j)}</td>)}
                  </tr>
                ))}
              </tbody>
              {report.foot && report.rows.length > 0 && (
                <tfoot className="bg-slate-100 font-bold">
                  <tr>{report.foot.map((v, j) => <td key={j} className={`px-3 py-2.5 ${report.moneyCols.includes(j) ? "text-right tabular-nums" : ""}`}>{v === "" ? "" : cell(report, v, j)}</td>)}</tr>
                </tfoot>
              )}
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function AdminDatabase({ calc, data, run, notify }) {
  const backup = async () => {
    try {
      const res = await api("/admin/backup");
      downloadFile(JSON.stringify(res, null, 2), "application/json", `DBA_Backup_${today()}.json`);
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
      try { parsed = JSON.parse(ev.target.result); } catch { return notify("That file is not valid JSON.", "error"); }
      const res = await run(() => api("/admin/restore", { method: "POST", body: parsed }));
      if (res) notify("Database restored successfully.");
    };
    reader.readAsText(file);
  };
  const reset = async () => {
    if (window.prompt("This deletes ALL members and records. Type RESET to confirm.") !== "RESET") return;
    const res = await run(() => api("/admin/reset", { method: "POST" }));
    if (res) notify("All member records were deleted.");
  };
  const email = () => {
    exportMembersCsv(calc, data.members);
    const s = calc.stats;
    const body = `Hello,\n\nPlease find attached the latest DBA Tontine financial report.\n\nTotal Members: ${s.totalMembers}\nTotal Savings: ${money(s.totalSav)}\nTotal Ingoboka: ${money(s.totalIng)}\nAvailable Cash: ${money(s.availableCash)}\n\nRegards,\nDBA System`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("DBA Tontine Financial Report")}&body=${encodeURIComponent(body)}`;
  };
  const counts = [
    ["Members", data.members.length], ["Savings records", data.savings.length], ["Ingoboka records", data.ingoboka.length],
    ["Loans", data.loans.length], ["Repayments", data.repayments.length], ["Expenses", data.expenses.length],
  ];

  return (
    <div className="space-y-6">
      <Note>Records are stored in your Neon PostgreSQL database. Download a JSON backup regularly and keep it somewhere safe.</Note>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Data tools">
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => exportMembersCsv(calc, data.members)}><FileSpreadsheet className="h-4 w-4" /> Export CSV</Btn>
            <Btn variant="success" onClick={backup}><Download className="h-4 w-4" /> Backup (.json)</Btn>
            <Btn variant="light" onClick={email}><Mail className="h-4 w-4" /> Email report</Btn>
            <Btn variant="danger" onClick={reset}><Trash2 className="h-4 w-4" /> Delete all records</Btn>
          </div>
          <h3 className="mb-2 mt-6 text-sm font-bold text-slate-700">Restore a backup</h3>
          <label className="inline-flex cursor-pointer items-center gap-2 bg-[#f5d14c] px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-[#e7bd27]">
            <Upload className="h-4 w-4" /> Choose backup file (.json)
            <input type="file" accept=".json,application/json" onChange={restore} className="hidden" />
          </label>
        </Card>
        <Card title="Stored records">
          <DataTable
            columns={[{ label: "Table", key: "name" }, { label: "Rows", right: true, key: "n" }]}
            rows={counts.map(([name, n]) => ({ id: name, name, n }))}
          />
        </Card>
      </div>
    </div>
  );
}

function AdminUsers({ data, run, notify, showSecret }) {
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const resetMember = async (m) => {
    if (!window.confirm(`Generate a new password for ${m.fullName}?`)) return;
    const res = await run(() => api(`/members/${m.id}/reset-password`, { method: "POST" }));
    if (res) showSecret({ title: "New password", text: `New login details for ${m.fullName}:`, lines: [`Member ID: ${m.registrationNumber}`, `Password: ${res.password}`] });
  };
  const changePw = async (e) => {
    e.preventDefault();
    const res = await run(() => api("/admin/password", { method: "POST", body: pw }));
    if (res) {
      setPw({ currentPassword: "", newPassword: "" });
      notify("Administrator password updated.");
    }
  };
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Administrator accounts">
          <DataTable
            columns={[
              { label: "Username", render: (u) => <strong>{u.username}</strong> },
              { label: "Role", key: "role" },
              { label: "Status", render: () => <Badge tone="green">Active</Badge> },
            ]}
            rows={data.adminUsers}
          />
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
        <DataTable
          columns={[
            { label: "Member ID", render: (m) => <strong className="text-[#80620f]">{m.registrationNumber}</strong> },
            { label: "Name", key: "fullName" },
            { label: "Phone", key: "phone" },
            { label: "Action", render: (m) => <Btn size="sm" variant="light" onClick={() => resetMember(m)}><KeyRound className="h-3.5 w-3.5" /> New password</Btn> },
          ]}
          rows={data.members}
          empty="No members yet."
        />
      </Card>
    </div>
  );
}

/* =====================================================================
   MEMBER PAGES
===================================================================== */
function MemberHome({ calc, member, data, run, notify, setPage, selectedYear }) {
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [viewYear, setViewYear] = useState(String(selectedYear));
  const [yearSummary, setYearSummary] = useState(null);
  const [yearError, setYearError] = useState(null);
  const yearLoading = isFinancialYear(viewYear)
    && yearSummary?.year !== Number(viewYear)
    && yearError?.year !== Number(viewYear);
  const timeline = calc.timeline(member.id);
  const yearTimeline = timeline
    .filter((record) => record.month.startsWith(viewYear))
    .map((record) => ({
      ...record,
      cumulative: sum(
        timeline.filter((item) => item.month >= `${MIN_FINANCIAL_YEAR}-01` && item.month <= record.month),
        (item) => item.sav + item.ing
      ),
    }));
  const yearSavings = data.savings.filter(
    (saving) => Number(saving.memberId) === Number(member.id) && saving.month.startsWith(viewYear)
  );
  const yearIngoboka = data.ingoboka.filter(
    (item) => Number(item.memberId) === Number(member.id) && item.month.startsWith(viewYear)
  );
  const memberYearRepayments = data.repayments
    .filter((repayment) => String(repayment.date).startsWith(viewYear))
    .filter((repayment) => {
      const loan = data.loans.find((item) => Number(item.id) === Number(repayment.loanId));
      return Number(loan?.memberId) === Number(member.id);
    });
  const memberPenaltyRecords = [
    ...yearSavings.filter((saving) => saving.penalty > 0).map((saving) => ({
      id: `saving-penalty-${saving.id}`, date: saving.paymentDate, type: "Late savings penalty",
      amount: saving.penalty, note: `Contribution month ${saving.month}`,
    })),
    ...(data.penaltyCharges || [])
      .filter((charge) => Number(charge.memberId) === Number(member.id) && String(charge.date).startsWith(viewYear))
      .map((charge) => ({ ...charge, id: `manual-penalty-${charge.id}` })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const memberInterestRecords = data.repayments
    .filter((repayment) => repayment.interestPaid > 0 && String(repayment.date).startsWith(viewYear))
    .filter((repayment) => {
      const loan = data.loans.find((item) => Number(item.id) === Number(repayment.loanId));
      return Number(loan?.memberId) === Number(member.id);
    });
  const memberYearSummary = yearSummary?.year === Number(viewYear) ? yearSummary.members?.[0] : null;
  const memberHasYearRecords = hasFinancialYearActivity(memberYearSummary);
  const month = thisMonth();
  const thisMonthSavings = sum(
    data.savings.filter((saving) => Number(saving.memberId) === Number(member.id) && saving.month === month),
    (saving) => saving.normalSaving
  );
  const thisMonthIngoboka = sum(
    data.ingoboka.filter((item) => Number(item.memberId) === Number(member.id) && item.month === month),
    (item) => item.amount
  );
  const monthlyGoal = calc.monthlySaving(member);
  const twelveMonthGoal = calc.twelveMonthSaving(member);

  useEffect(() => {
    if (!isFinancialYear(viewYear)) return;
    let active = true;
    api(`/financial-year-summary?year=${Number(viewYear)}`)
      .then((result) => {
        if (active) {
          setYearSummary(result);
          setYearError(null);
        }
      })
      .catch((err) => { if (active) setYearError({ year: Number(viewYear), message: err.message }); });
    return () => { active = false; };
  }, [viewYear]);

  const changePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return notify("Password must be at least 6 characters.", "error");
    if (pw.newPassword !== pw.confirm) return notify("Passwords do not match.", "error");
    const res = await run(() => api("/member/password", { method: "POST", body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } }));
    if (res) {
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      notify("Password updated successfully.");
    }
  };

  const cards = [
    ["Umugabane", member.umugabane || 1, "blue"],
    ["Ubwizigame", member.ubwizigame || 0, "blue"],
    ["Total shares", calc.totalShares(member), "blue"],
    ["Umugabane cumulative since Jan 2025", money(calc.cumulativeUmugabane(member.id)), "green"],
    ["Current savings total", money(calc.savingsTotal(member.id)), "green"],
    ["Ingoboka", money(calc.ingobokaTotal(member.id)), "green"],
    ["Penalties", money(calc.penaltiesTotal(member.id)), "orange"],
    ["Interest paid", money(calc.memberInterestPaid(member.id)), "blue"],
    ["Outstanding loan", money(calc.memberLoansTotal(member.id)), "orange"],
    ["12-month loan limit", money(calc.twelveMonthSaving(member)), "blue"],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 border-b-4 border-[#b58a25] bg-[#fff9e8] p-5 text-slate-900">
        <div>
          <h2 className="text-lg font-bold">DUFASHANYE BAREZI AGAHENEREZO</h2>
          <p className="mt-1 text-slate-700">Murakaza neza muri DBA, <strong>{member.fullName}</strong> ({member.registrationNumber}).</p>
        </div>
        {member.passportPhoto
          ? <img src={member.passportPhoto} alt="Your passport" className="h-16 w-16 shrink-0 rounded-md border-2 border-white object-cover" />
          : <img src={logo} alt="DBA logo" className="h-16 w-auto shrink-0 object-contain" />}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([l, v, tone]) => <Stat key={l} label={l} value={v} tone={tone} />)}
      </div>

      <Card title="Financial year savings">
        <div className="mb-5 grid gap-4 sm:grid-cols-[minmax(9rem,12rem)_1fr] sm:items-end">
          <Field
            label="View year"
            type="number"
            min={MIN_FINANCIAL_YEAR}
            max="9999"
            value={viewYear}
            onChange={(event) => setViewYear(event.target.value)}
          />
          <p className="text-sm text-slate-600">
            Cumulative totals include your saved records from 2025 through the selected year.
          </p>
        </div>
        {yearError?.year === Number(viewYear) && <Note tone="orange">{yearError.message}</Note>}
        {yearLoading && <p role="status" className="mb-4 text-sm text-slate-500">Loading your financial year...</p>}
        {!yearLoading && !yearError && isFinancialYear(viewYear) && memberYearSummary && !memberHasYearRecords &&
          <p role="status" className="mb-4 text-sm text-slate-500">No records yet for {viewYear}.</p>}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label={`${viewYear} Umugabane`} value={money(memberYearSummary?.yearUmugabane)} tone="blue" />
          <Stat label={`Umugabane saved since 2025`} value={money(memberYearSummary?.cumulativeUmugabane)} tone="green" />
          <Stat label={`Total savings since 2025`} value={money(memberYearSummary?.cumulativeSavings)} tone="green" />
          <Stat label={`${viewYear} penalties`} value={money(memberYearSummary?.yearPenalties)} tone="orange" />
          <Stat label="Cumulative penalties" value={money(memberYearSummary?.cumulativePenalties)} tone="orange" />
          <Stat label={`${viewYear} loan interest`} value={money(memberYearSummary?.yearInterest)} tone="blue" />
          <Stat label="Cumulative loan interest" value={money(memberYearSummary?.cumulativeInterest)} tone="blue" />
        </div>
      </Card>

      <Card title={`My progress · ${month}`}>
        <div className="grid gap-3 md:grid-cols-3">
          <ProgressRing
            label="Monthly savings"
            percent={percentOf(thisMonthSavings, monthlyGoal)}
            detail={`${money(thisMonthSavings)} of ${money(monthlyGoal)} recorded`}
          />
          <ProgressRing
            label="Ingoboka"
            percent={percentOf(thisMonthIngoboka, INGOBOKA_VALUE)}
            detail={`${money(thisMonthIngoboka)} of ${money(INGOBOKA_VALUE)} recorded`}
            accent="yellow"
          />
          <ProgressRing
            label="Savings toward 12-month loan limit"
            percent={percentOf(calc.savingsTotal(member.id), twelveMonthGoal)}
            detail={`${money(calc.savingsTotal(member.id))} of ${money(twelveMonthGoal)} saved`}
          />
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <Btn className="w-full rounded-md py-3" onClick={() => setPage("memberLoanApplication")}><Banknote className="h-4 w-4" /> Request a loan</Btn>
        <Btn variant="light" className="w-full rounded-md py-3" onClick={() => setPage("memberHelp")}><MessageSquareText className="h-4 w-4" /> Report a problem</Btn>
        <Btn variant="light" className="w-full rounded-md py-3" onClick={() => setPage("memberRegistration")}><Pencil className="h-4 w-4" /> Edit my profile</Btn>
      </div>

      <Card title="My savings transactions">
        <p className="mb-4 text-sm text-slate-500">Payments recorded in {viewYear}, including date, savings amount, any late fee, and total received.</p>
        <DataTable
          columns={[
            { label: "Date / time", render: (s) => `${s.paymentDate}${s.paymentTime ? ` · ${s.paymentTime}` : ""}` },
            { label: "Contribution month", key: "month" },
            { label: "Savings", right: true, render: (s) => money(s.normalSaving) },
            { label: "Late fee", right: true, render: (s) => money(s.penalty) },
            { label: "Total received", right: true, render: (s) => <strong>{money(s.totalReceived)}</strong> },
          ]}
          rows={yearSavings}
          empty={`No savings payments have been recorded for ${viewYear}.`}
        />
      </Card>

      <Card title={`${viewYear} Ingoboka contributions`}>
        <DataTable
          columns={[
            { label: "Payment date", key: "paymentDate" },
            { label: "Contribution month", key: "month" },
            { label: "Amount", right: true, render: (item) => <strong>{money(item.amount)}</strong> },
          ]}
          rows={yearIngoboka}
          empty={`No Ingoboka contributions have been recorded for ${viewYear}.`}
        />
      </Card>

      <Card title={`My monthly records · ${viewYear}`}>
        <DataTable
          columns={[
            { label: "Month", key: "month" },
            { label: "Savings", right: true, render: (r) => money(r.sav) },
            { label: "Ingoboka", right: true, render: (r) => money(r.ing) },
            { label: "Penalties", right: true, render: (r) => money(r.pen) },
            { label: "Cumulative", right: true, render: (r) => <strong>{money(r.cumulative)}</strong> },
          ]}
          rows={yearTimeline.map((r) => ({ ...r, id: r.month }))}
          empty={`No monthly contribution records for ${viewYear}.`}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`${viewYear} penalties`}>
          <DataTable columns={[
            { label: "Date", key: "date" },
            { label: "Type", key: "type" },
            { label: "Reason", render: (record) => record.note || "—" },
            { label: "Amount", right: true, render: (record) => <strong>{money(record.amount)}</strong> },
          ]} rows={memberPenaltyRecords} empty={`No penalties recorded for ${viewYear}.`} />
          <p className="mt-3 text-right text-sm font-bold text-slate-800">
            All-time penalties: {money(calc.penaltiesTotal(member.id))}
          </p>
        </Card>
        <Card title={`${viewYear} loan interest paid`}>
          <DataTable columns={[
            { label: "Date", key: "date" },
            { label: "Loan", render: (record) => `#${record.loanId}` },
            { label: "Amount", right: true, render: (record) => <strong>{money(record.interestPaid)}</strong> },
          ]} rows={memberInterestRecords} empty={`No loan interest payments recorded for ${viewYear}.`} />
          <p className="mt-3 text-right text-sm font-bold text-slate-800">
            All-time interest paid: {money(calc.memberInterestPaid(member.id))}
          </p>
        </Card>
      </div>

      <Card title={`${viewYear} loan repayments`}>
        <DataTable
          columns={[
            { label: "Payment date", key: "date" },
            { label: "Loan", render: (repayment) => `#${repayment.loanId}` },
            { label: "Capital paid", right: true, render: (repayment) => money(repayment.principalPaid) },
            { label: "Interest paid", right: true, render: (repayment) => money(repayment.interestPaid) },
            { label: "Total paid", right: true, render: (repayment) => <strong>{money(Number(repayment.principalPaid) + Number(repayment.interestPaid))}</strong> },
          ]}
          rows={memberYearRepayments}
          empty={`No loan repayments have been recorded for ${viewYear}.`}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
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
          <Btn className="mt-5" onClick={() => setPage("memberRegistration")}>Open registration form</Btn>
        </Card>
      </div>
    </div>
  );
}

function MemberProfile({ member, run, notify }) {
  const [f, setF] = useState(() => ({
    fullName: member.fullName || "",
    nationalId: member.nationalId || "",
    phone: member.phone || "",
    email: member.email || "",
    adherenceMonth: member.adherenceMonth || "",
    passportPhoto: member.passportPhoto || "",
    address: member.address || {},
    nextOfKin: member.nextOfKin || {},
  }));
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setAddress = (key) => (e) => setF((p) => ({
    ...p,
    address: { ...p.address, [key]: e.target.value },
  }));

  const save = async (e) => {
    e.preventDefault();
    const res = await run(() => api("/member/profile", { method: "PUT", body: f }));
    if (res) notify("Membership details saved successfully.");
  };

  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      <Card title="Edit my profile">
        <p className="mb-5 text-sm text-slate-500">Keep your contact details up to date so the DBA team can reach you.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" value={f.fullName} onChange={set("fullName")} placeholder="e.g. Habimana Jean" required />
          <Field label="Phone number" value={f.phone} onChange={set("phone")} placeholder="0788000000" required />
          <Field label="Email address" type="email" value={f.email} onChange={set("email")} placeholder="e.g. jean@example.com" />
          <Field label="National ID (optional)" value={f.nationalId} onChange={set("nationalId")} placeholder="Enter national ID" />
        </div>
        <h3 className="mb-3 mt-6 font-semibold text-slate-800">Home address</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {["district", "sector", "cell", "village"].map((key) => (
            <Field
              key={key}
              label={key.charAt(0).toUpperCase() + key.slice(1)}
              value={f.address[key] || ""}
              onChange={setAddress(key)}
            />
          ))}
        </div>
      </Card>
      <Btn type="submit" variant="success" size="lg">Save profile</Btn>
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
    const res = await run(() => api("/member/loans", { method: "POST", body: { ...form, amount: amt, months: Number(form.months) || 6 } }));
    if (res) {
      setForm((f) => ({ ...f, amount: "" }));
      notify("Loan application submitted to the DBA committee.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="12-month savings limit" value={money(calc.twelveMonthSaving(member))} tone="blue" />
        <Stat label="Current loans" value={money(calc.memberLoansTotal(member.id))} tone="orange" />
        <Stat label="Available loan limit" value={money(available)} tone="green" />
      </div>

      <Card title="Gusaba inguzanyo / Apply for a loan">
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <Field label="Amazina yose / Full name" value={member.fullName} readOnly />
          <Field label="Amafaranga wifuza / Loan amount (RWF)" type="number" min={1} value={form.amount} onChange={set("amount")} required />
          <Field label="Izina rya Banki / Bank name" value={form.bankName} onChange={set("bankName")} required />
          <Field label="Loan period (months)" type="number" min={1} value={form.months} onChange={set("months")} required />
          <Field label="Konti ya Banki / Bank account no." value={form.bankAccount} onChange={set("bankAccount")} required />
          <div className="self-end"><Note>Interest is 2% per month on the remaining balance.</Note></div>
          <div className="md:col-span-2"><Btn type="submit" variant="danger">Ohereza ubusabe / Submit loan request</Btn></div>
        </form>
      </Card>

      <Card title="My loan requests">
        <DataTable
          columns={[
            { label: "Applied", render: (l) => l.applicationDate || "-" },
            { label: "Bank", render: (l) => l.bankName || "-" },
            { label: "Months", right: true, key: "months" },
            { label: "Principal", right: true, render: (l) => money(l.principal) },
            { label: "Balance", right: true, render: (l) => money(calc.principalBalance(l)) },
            { label: "Status", render: (l) => <Badge tone={loanTone(l.status)}>{l.status}</Badge> },
          ]}
          rows={data.loans}
          empty="You have not requested a loan yet."
        />
      </Card>
    </div>
  );
}

function MemberHelp({ data, member, run, notify }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replies, setReplies] = useState({});
  const send = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return notify("Add a subject and describe the problem.", "error");
    const res = await run(() => api("/member/support", { method: "POST", body: { subject, message } }));
    if (res) {
      setSubject("");
      setMessage("");
      notify("Your message was sent to the administrator.");
    }
  };
  const reply = async (e, thread) => {
    e.preventDefault();
    const text = replies[thread.id] || "";
    if (!text.trim()) return notify("Write a message before sending.", "error");
    const res = await run(() => api(`/member/support/${thread.id}/replies`, { method: "POST", body: { message: text } }));
    if (res) {
      setReplies((current) => ({ ...current, [thread.id]: "" }));
      notify("Your reply was sent.");
    }
  };

  return (
    <div className="space-y-5">
      <Card title="Report a problem">
        <p className="mb-4 text-sm leading-6 text-slate-600">Send a private message to the DBA administrator. Replies will appear here in your account.</p>
        <form onSubmit={send} className="space-y-4">
          <Field label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What do you need help with?" required />
          <Field label="Message" as="textarea" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={`Describe the problem, ${member.fullName}...`} required />
          <Btn type="submit" variant="success"><Send className="h-4 w-4" /> Send to administrator</Btn>
        </form>
      </Card>
      <Card title="My messages">
        {data.supportThreads.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">You have not sent a support message yet.</p>
        ) : (
          <div className="space-y-4">
            {data.supportThreads.map((thread) => (
              <article key={thread.id} className="overflow-hidden rounded-md border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3">
                  <div><h3 className="font-bold text-slate-900">{thread.subject}</h3><p className="mt-1 text-xs text-slate-500">Request #{thread.id}</p></div>
                  <Badge tone={thread.status === "open" ? "green" : "blue"}>{thread.status}</Badge>
                </div>
                <div className="space-y-3 p-4">
                  {thread.messages.map((item) => (
                    <div key={item.id} className={`max-w-[95%] rounded-md p-3 sm:max-w-[85%] ${item.senderRole === "Member" ? "ml-auto bg-emerald-50" : "bg-slate-100"}`}>
                      <p className="mb-1 text-xs font-bold text-slate-600">{item.senderRole === "Member" ? "You" : "DBA administrator"} · {new Date(item.createdAt).toLocaleString()}</p>
                      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{item.message}</p>
                    </div>
                  ))}
                  {thread.status === "open" && (
                    <form onSubmit={(e) => reply(e, thread)} className="flex flex-col gap-2 pt-2 sm:flex-row">
                      <input value={replies[thread.id] || ""} onChange={(e) => setReplies((current) => ({ ...current, [thread.id]: e.target.value }))} placeholder="Write a reply..." className="min-w-0 flex-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-sm focus:border-emerald-700 focus:outline-none" />
                      <Btn type="submit" size="sm" variant="light"><Send className="h-4 w-4" /> Reply</Btn>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminMessages({ data, calc, run, notify }) {
  const [selectedId, setSelectedId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const active = data.supportThreads.find((thread) => Number(thread.id) === Number(selectedId)) || data.supportThreads[0];
  const sendReply = async (e) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return notify("Select a request and write a reply.", "error");
    const res = await run(() => api(`/admin/support/${active.id}/replies`, { method: "POST", body: { message: replyText } }));
    if (res) {
      setReplyText("");
      notify("Reply sent to the member.");
    }
  };
  const setStatus = async (status) => {
    if (!active) return;
    const res = await run(() => api(`/admin/support/${active.id}/status`, { method: "PUT", body: { status } }));
    if (res) notify(`Request marked ${status}.`);
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
      <Card title={`Member messages (${data.supportThreads.length})`}>
        {data.supportThreads.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No member messages yet.</p>
        ) : (
          <div className="space-y-2">
            {data.supportThreads.map((thread) => {
              const m = calc.memberById(thread.memberId);
              const latest = thread.messages[thread.messages.length - 1];
              return (
                <button key={thread.id} type="button" onClick={() => setSelectedId(thread.id)}
                  className={`w-full rounded-md border p-3 text-left transition ${active?.id === thread.id ? "border-emerald-700 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate font-bold text-slate-900">{thread.subject}</p><p className="mt-1 truncate text-xs text-slate-500">{m?.fullName || "Deleted member"} · {m?.registrationNumber || "-"}</p></div>
                    <Badge tone={thread.status === "open" ? "green" : "blue"}>{thread.status}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{latest?.message}</p>
                </button>
              );
            })}
          </div>
        )}
      </Card>
      <Card title={active ? active.subject : "Message details"} action={active && <Btn size="sm" variant="light" onClick={() => setStatus(active.status === "open" ? "closed" : "open")}>{active.status === "open" ? "Close request" : "Reopen request"}</Btn>}>
        {!active ? (
          <p className="py-8 text-center text-sm text-slate-500">Select a member message to read and reply.</p>
        ) : (
          <div>
            <p className="mb-4 text-xs text-slate-500">{calc.memberById(active.memberId)?.fullName || "Deleted member"} · Request #{active.id} · {active.status}</p>
            <div className="max-h-[55vh] space-y-3 overflow-y-auto rounded-md bg-slate-50 p-3 sm:p-4">
              {active.messages.map((item) => (
                <div key={item.id} className={`max-w-[95%] rounded-md p-3 sm:max-w-[85%] ${item.senderRole === "Administrator" ? "ml-auto bg-emerald-100" : "bg-white shadow-sm"}`}>
                  <p className="mb-1 text-xs font-bold text-slate-600">{item.senderRole === "Administrator" ? "You" : "Member"} · {new Date(item.createdAt).toLocaleString()}</p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{item.message}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendReply} className="mt-4 space-y-3">
              <Field label="Reply to member" as="textarea" rows={3} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a helpful response..." required />
              <Btn type="submit" variant="success"><Send className="h-4 w-4" /> Send reply</Btn>
            </form>
          </div>
        )}
      </Card>
    </div>
  );
}

function RulesDocument() {
  return (
    <div className="space-y-5">
      <Card
        title="Amategeko Shingiro"
        action={
          <a
            href={amategekoPdf}
            download="amategeko.pdf"
            className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-bold text-white transition hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </a>
        }
      >
        <p className="mb-4 text-sm text-slate-600">
          View or download the cooperative&apos;s Amategeko Shingiro document.
        </p>
        <iframe
          src={amategekoPdf}
          title="Amategeko Shingiro PDF"
          className="h-[75vh] min-h-[480px] w-full rounded-md border border-slate-200"
        />
      </Card>
    </div>
  );
}

/* =====================================================================
   WORKSPACE
===================================================================== */
const ADMIN_NAV = [
  { id: "dashboard", label: "Dashboard", icon: HomeIcon, View: AdminDashboard },
  { id: "rules", label: "Amategeko Shingiro", icon: BookOpen, View: RulesDocument },
  { id: "financialYear", label: "Financial year", icon: Calculator, View: AdminFinancialYear },
  { id: "members", label: "Members", icon: Users, View: AdminMembers },
  { id: "savings", label: "Savings", icon: Wallet, View: AdminSavings },
  { id: "penalties", label: "Penalties & interest", icon: AlertCircle, View: AdminPenalties },
  { id: "messages", label: "Messages", icon: MessageSquareText, View: AdminMessages },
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
  { id: "rules", label: "Amategeko Shingiro", icon: BookOpen, View: RulesDocument },
  { id: "memberLoanApplication", label: "Gusaba Inguzanyo / Loans", icon: Banknote, View: MemberLoans },
  { id: "memberHelp", label: "Ubufasha / Help", icon: HelpCircle, View: MemberHelp },
  { id: "memberRegistration", label: "Kwiyandikisha / Profile", icon: UserPlus, View: MemberProfile },
];

function Workspace({ user, member, data, setData, calc, page, setPage, setMenuOpen, run, notify, showSecret, lang, financialYear, onFinancialYearChange }) {
  const isAdmin = user.role === "Administrator";
  const nav = isAdmin ? ADMIN_NAV : MEMBER_NAV;
  const active = nav.find((n) => n.id === page) || nav[0];
  const View = active.View;
  const ActiveIcon = active.icon;
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [yearDraft, setYearDraft] = useState(String(financialYear));
  const saveFinancialYear = () => {
    if (!isFinancialYear(yearDraft)) {
      setYearDraft(String(financialYear));
      notify("Financial year must be 2025 or later.", "error");
      return;
    }
    if (Number(yearDraft) !== financialYear) onFinancialYearChange(Number(yearDraft));
  };
  const descriptions = {
    dashboard: "Overview and recent activity",
    rules: "View or download the cooperative rules",
    financialYear: "Yearly and cumulative member savings",
    members: "Member accounts and records",
    savings: "Record and review contributions",
    penalties: "Review saved penalties and loan interest",
    messages: "Read member questions",
    ingoboka: "Solidarity fund activity",
    loans: "Applications and loan balances",
    repayments: "Record loan repayments",
    expenses: "Operating costs",
    reports: "Financial summaries",
    database: "Backups and data tools",
    users: "Account management",
    memberHome: "Savings and account summary",
    memberLoanApplication: "Request and view loans",
    memberHelp: "Contact your administrator",
    memberRegistration: "Update your contact details",
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6">
      <div className="relative mb-4 lg:hidden">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{isAdmin ? "Admin workspace" : "Member workspace"}</p>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={workspaceMenuOpen}
          onClick={() => setWorkspaceMenuOpen((open) => !open)}
          className="flex w-full items-center gap-3 rounded-md border border-slate-200 bg-white px-3.5 py-3 text-left shadow-sm transition hover:border-emerald-700/50 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/20"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-800">
            <ActiveIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-slate-900">{active.label}</span>
            <span className="mt-0.5 block truncate text-xs text-slate-500">{descriptions[active.id]}</span>
          </span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${workspaceMenuOpen ? "rotate-180" : ""}`} />
        </button>
        {workspaceMenuOpen && (
          <div role="menu" className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-[60vh] overflow-y-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="menuitem"
                aria-current={active.id === id ? "page" : undefined}
                onClick={() => {
                  setPage(id);
                  setWorkspaceMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left transition ${active.id === id ? "bg-[#f5d14c] text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-[#fff3c4] hover:text-[#735708]"}`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${active.id === id ? "bg-[#e7bd27] text-slate-900" : "bg-slate-100 text-slate-600"}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{label}</span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">{descriptions[id]}</span>
                </span>
                {active.id === id && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#80620f]" />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <aside className="hidden w-full shrink-0 rounded-md border border-slate-200 bg-white p-2 lg:sticky lg:top-20 lg:block lg:w-60">
          <div className="mb-1 border-b border-slate-200 px-3 pb-2.5 pt-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            {isAdmin ? "Admin menu" : "Member menu"}
          </div>
          <nav className="space-y-0.5">
            {nav.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => { setPage(id); setMenuOpen(false); }}
                className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left text-sm font-semibold transition ${active.id === id ? "bg-[#f5d14c] text-slate-900" : "text-slate-700 hover:bg-[#fff9e8] hover:text-[#735708]"}`}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="w-full min-w-0 flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#e7bd27] pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-[#80620f]">{user.role} workspace</span>
              <h1 className="text-2xl font-bold text-slate-900">{active.label}</h1>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {isAdmin && (
                <Field
                  label="Financial year"
                  type="number"
                  min={MIN_FINANCIAL_YEAR}
                  max="9999"
                  value={yearDraft}
                  onChange={(event) => setYearDraft(event.target.value)}
                  onBlur={saveFinancialYear}
                  onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveFinancialYear(); } }}
                  className="w-28"
                  aria-label="Financial year"
                />
              )}
              <span className="bg-[#fff9e8] px-3 py-1.5 text-xs font-bold text-[#735708]">{lang === "en" ? "English" : "Kinyarwanda"}</span>
            </div>
          </div>
          {!isAdmin && !member ? (
            <p className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Your member record could not be found. Please sign in again.</p>
          ) : (
            <View data={data} calc={calc} member={member} run={run} notify={notify} showSecret={showSecret} setPage={setPage}
              selectedYear={financialYear} financialYear={financialYear} setData={setData} />
          )}
        </section>
      </div>
    </div>
  );
}

/* =====================================================================
   ROOT
===================================================================== */
const EMPTY = { adminUsers: [], members: [], savings: [], ingoboka: [], loans: [], repayments: [], expenses: [], penaltyCharges: [], supportThreads: [] };

export default function Home() {
  const [lang, setLang] = useState("en");
  const t = TR[lang];

  const [user, setUser] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [financialYear, setFinancialYear] = useState(MIN_FINANCIAL_YEAR);
  const [booting, setBooting] = useState(!!getToken() || new URLSearchParams(window.location.hash.slice(1)).has("google_token"));
  const [page, setPage] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [pendingRequests, setPendingRequests] = useState(0);
  const [authModal, setAuthModal] = useState(null);
  const [secret, setSecret] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => {
    const trackRequest = (event) => {
      setPendingRequests((count) => Math.max(0, count + event.detail));
    };
    window.addEventListener("dba:request", trackRequest);
    return () => window.removeEventListener("dba:request", trackRequest);
  }, []);

  const refresh = useCallback(async () => {
    const res = await api("/bootstrap");
    setUser(res.user);
    setData(res.data);
    setFinancialYear(Number(res.financialYear) || MIN_FINANCIAL_YEAR);
    return res;
  }, []);

  const logout = useCallback((silent) => {
    clearToken();
    setUser(null);
    setData(EMPTY);
    setMenuOpen(false);
    if (silent !== true) notify("Logged out successfully.");
  }, [notify]);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const googleToken = fragment.get("google_token");
    const googleError = fragment.get("google_error");
    if (googleToken) {
      setToken(googleToken);
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      Promise.resolve()
        .then(refresh)
        .then((res) => setPage(res.user.role === "Administrator" ? "dashboard" : "memberHome"))
        .catch((e) => {
          clearToken();
          notify(e.message || "Google sign-in could not be completed.", "error");
        })
        .finally(() => setBooting(false));
      return;
    }
    if (googleError) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      Promise.resolve().then(() => notify(googleError, "error"));
    }
    if (!getToken()) return;
    Promise.resolve()
      .then(refresh)
      .then((res) => setPage(res.user.role === "Administrator" ? "dashboard" : "memberHome"))
      .catch((e) => { if (e.status === 401) clearToken(); })
      .finally(() => setBooting(false));
  }, [refresh, notify]);

  useEffect(() => {
    if (user?.role !== "Member") return undefined;
    let syncing = false;
    const syncWhenVisible = () => {
      if (document.visibilityState !== "visible" || syncing) return;
      syncing = true;
      refresh()
        .catch((error) => {
          if (error.status === 401) {
            logout(true);
            notify("Your session expired. Please sign in again.", "error");
          } else {
            notify(error.message, "error");
          }
        })
        .finally(() => { syncing = false; });
    };
    window.addEventListener("focus", syncWhenVisible);
    document.addEventListener("visibilitychange", syncWhenVisible);
    return () => {
      window.removeEventListener("focus", syncWhenVisible);
      document.removeEventListener("visibilitychange", syncWhenVisible);
    };
  }, [user, refresh, logout, notify]);

  const run = useCallback(async (fn) => {
    try {
      const res = await fn();
      await refresh();
      return res || {};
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

  const updateFinancialYear = useCallback(async (year) => {
    const result = await run(() => api("/admin/financial-year", { method: "PUT", body: { year } }));
    if (result) {
      setFinancialYear(result.year);
      notify(`Financial year changed to ${result.year}.`);
    }
  }, [run, notify]);

  const calc = useMemo(() => makeCalc(data), [data]);
  const member = user?.role === "Member" ? calc.memberById(user.memberId) : null;

  const handleAuthDone = async (res, regNo) => {
    setToken(res.token);
    const boot = await refresh();
    setPage(boot.user.role === "Administrator" ? "dashboard" : "memberHome");
    setAuthModal(null);
    setMenuOpen(false);
    notify(regNo ? `Account created! Your member ID is ${regNo}.` : `Welcome, ${res.name}`);
  };

  if (booting) {
    return (
      <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-4 text-slate-500">
        <img src={logo} alt="DBA" className="h-16 w-16 rounded-full object-cover" />
        <Spinner className="h-6 w-6 text-emerald-700" />
        <span>Loading DBA...</span>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-slate-50 text-sm leading-normal text-slate-900" style={{ fontFamily: "'Figtree', 'Segoe UI', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap'); html{scroll-behavior:smooth} @media (prefers-reduced-motion: reduce){html{scroll-behavior:auto}}`}</style>

      {pendingRequests > 0 && !authModal && (
        <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-[65] flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-lg">
          <Spinner className="text-emerald-700" />
          <span>Working...</span>
        </div>
      )}

      {toast && (
        <div role="status" className={`fixed right-4 top-4 z-[70] flex max-w-sm items-start gap-2.5 rounded-md px-4 py-3 text-sm font-semibold text-slate-900 shadow-lg ${toast.type === "error" ? "bg-[#e7bd27]" : "bg-[#f5d14c]"}`}>
          {toast.type === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      <Header t={t} lang={lang} setLang={setLang} user={user} member={member} openAuth={setAuthModal} onLogout={() => logout()} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />

      {!user ? (
        <Landing t={t} openAuth={setAuthModal} />
      ) : (
        <Workspace user={user} member={member} data={data} setData={setData} calc={calc} page={page} setPage={setPage}
          menuOpen={menuOpen} setMenuOpen={setMenuOpen} run={run} notify={notify} showSecret={setSecret} lang={lang}
          financialYear={financialYear} onFinancialYearChange={updateFinancialYear} />
      )}

      {!user && <Footer t={t} />}

      {authModal && !user && (
        <AuthModal mode={authModal} setMode={setAuthModal} onClose={() => setAuthModal(null)} onDone={handleAuthDone} notify={notify} />
      )}

      {secret && (
        <Modal title={secret.title} icon={ClipboardList} onClose={() => setSecret(null)}>
          <p className="mb-4 text-slate-700">{secret.text}</p>
          <div className="space-y-1 rounded-md border border-slate-200 bg-slate-50 p-4 font-mono text-sm font-bold">
            {secret.lines.map((l) => <div key={l}>{l}</div>)}
          </div>
          <p className="mt-4 text-sm text-slate-500">This password is shown only once. Copy it now and share it securely.</p>
          <Btn className="mt-5 w-full" onClick={() => setSecret(null)}>Done</Btn>
        </Modal>
      )}
      
    </div>
  );
}