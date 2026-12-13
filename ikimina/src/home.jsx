import React, { useState, useEffect, useMemo } from "react";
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
  Home,
  UserPlus,
  HelpCircle,
  Lock,
  CheckCircle2,
  AlertCircle,
  Globe,
  ArrowRight,
  Clock,
  TrendingUp,
  Menu,
  X,
} from "lucide-react";

const STORAGE_KEY = "dba_tontine_system_v3";
const UMUGABANE_VALUE = 10000;
const UBWIZIGAME_VALUE = 10000;
const INGOBOKA_VALUE = 2000;
const LOAN_RATE = 0.02;

const LOGO_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="18" fill="#0038a8"/>
    <circle cx="50" cy="40" r="20" fill="#15803d" opacity="0.35"/>
    <path d="M26 64 C26 50, 74 50, 74 64" stroke="#ffffff" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="36" cy="36" r="7" fill="#ffffff"/>
    <circle cx="64" cy="36" r="7" fill="#ffffff"/>
    <circle cx="50" cy="30" r="8" fill="#ff4500"/>
    <text x="50" y="86" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-weight="bold" font-size="16">DBA</text>
  </svg>`
)}`;

const TRANSLATIONS = {
  en: {
    orgName: "DUFASHANYE BAREZI AGAHENEREZO (DBA)",
    orgSubtitle: "Tontine Savings, Ingoboka & Loan Management System",
    heroBadge: "Member Savings & Solidarity Cooperative",
    heroTitle: "Building Financial Security Through Shared Discipline",
    heroDesc:
      "A clear, spacious tontine management platform for Dufashanye Barezi Agahenerezo (DBA). Manage Umugabane, Ubwizigame, Ingoboka, loan eligibility, repayments, expenses, and financial records with confidence.",
    ctaLogin: "Go to Sign In",
    ctaRules: "Explore Rules & Structure",
    rule1Title: "Umugabane & Ubwizigame",
    rule1Desc:
      "Mandatory Umugabane is 10,000 RWF/month; each Ubwizigame share is 10,000 RWF/month (up to 10 shares).",
    rule2Title: "Ingoboka Solidarity Fund",
    rule2Desc:
      "Dedicated contribution of 2,000 RWF/month per member, tracked separately from normal savings and loans.",
    rule3Title: "Timeliness & Loans",
    rule3Desc:
      "Payments after the 10th carry a 20% penalty. Loan limits match 12-month normal savings at 2% monthly interest.",
    guideTitle: "How DBA Works for Members & Administrators",
    guideSub:
      "Every rule is kept transparent so members can track their savings and administrators can manage records cleanly.",
    step1Title: "1. Monthly Contributions",
    step1Desc:
      "Members contribute their monthly Umugabane and Ubwizigame shares plus 2,000 RWF for Ingoboka.",
    step2Title: "2. On-Time Discipline",
    step2Desc:
      "Contributions recorded on or before the 10th stay on time; payments after the 10th incur a 20% penalty.",
    step3Title: "3. Loan Eligibility & Repayment",
    step3Desc:
      "Loan capacity is based on 12 months of normal savings, with capital and 2% monthly interest tracked clearly.",
    signInTitle: "Portal Sign In",
    roleLabel: "Select Account Role",
    adminRole: "Administrator",
    memberRole: "Member",
    adminIdLabel: "Administrator Username",
    memberIdLabel: "Member Registration ID or Phone",
    adminIdPlaceholder: "Enter admin username",
    memberIdPlaceholder: "Enter ID (e.g. DBA001) or phone",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter password",
    loginBtn: "Sign In to Portal",
    demoNote: "Initial credentials — Admin: admin / 123 | Member: DBA001 / 123",
    logout: "Logout",
    footerTitle: "DUFASHANYE BAREZI AGAHENEREZO — Tontine Financial Management System",
    footerSub: "Umugabane • Ubwizigame • Ingoboka • Loans • Repayments • Expenses • Reports",
  },
  rw: {
    orgName: "DUFASHANYE BAREZI AGAHENEREZO (DBA)",
    orgSubtitle: "Sisitemu y'Ubwizigame, Ingoboka n'Icungamutungo ry'Inguzanyo",
    heroBadge: "Koperative y'Ubwizigame n'Ubufatanye bw'Abanyamuryango",
    heroTitle: "Twubake Ejo Hazaza Hizewe Binyuze mu Bwizigame n'Ikinyabupfura",
    heroDesc:
      "Urubuga rwagutse kandi rusobanutse rwa Dufashanye Barezi Agahenerezo (DBA) rwo gucunga Umugabane, Ubwizigame, Ingoboka, imipaka y'inguzanyo, kwishyura no kubika raporo z'imari neza.",
    ctaLogin: "Jya ku Kwinjira",
    ctaRules: "Reba Amategeko n'Imikorere",
    rule1Title: "Umugabane n'Ubwizigame",
    rule1Desc:
      "Umugabane ni 10,000 RWF ku kwezi; buri mugabane w'ubwizigame ni 10,000 RWF ku kwezi (kugeza ku 10).",
    rule2Title: "Ikigega cy'Ingoboka",
    rule2Desc:
      "Umusanzu w'ingoboka ni 2,000 RWF ku kwezi kuri buri munyamuryango, ukabarwa ukubiye ukwako bitavanze n'ubwizigame.",
    rule3Title: "Igihe cyo Kwishyura n'Inguzanyo",
    rule3Desc:
      "Kwishyura nyuma y'itariki 10 biteranya igihano cya 20%. Imbaraga z'inguzanyo zishingira ku bwizigame bw'amezi 12 ku nyungu ya 2% ku kwezi.",
    guideTitle: "Uko DBA Ikora ku Banyamuryango n'Abayobozi",
    guideSub:
      "Amategeko yose arashyirwa ahagaragara kugira ngo abanyamuryango bakurikirane ubwizigame bwabo n'abayobozi bacunge neza amakuru.",
    step1Title: "1. Imisanzu y'Ukwezi",
    step1Desc:
      "Abanyamuryango batanga Umugabane n'Ubwizigame buri kwezi hamwe n'Ingoboka ya 2,000 RWF.",
    step2Title: "2. Kubahiriza Igihe",
    step2Desc:
      "Umusanzu utanzwe ku itariki 10 cyangwa mbere yayo uba wubahirije igihe; nyuma y'itariki 10 hiyongeraho igihano cya 20%.",
    step3Title: "3. Inguzanyo no Kwishyura",
    step3Desc:
      "Inguzanyo ishingira ku bwizigame bw'amezi 12, n'inyungu ya 2% ku kwezi ku gishoro gisigaye ikabarwa neza.",
    signInTitle: "Kwinjira mu Rubuga",
    roleLabel: "Hitamo Uruhare",
    adminRole: "Umuyobozi (Admin)",
    memberRole: "Umunyamuryango",
    adminIdLabel: "Izina rikoreshwa n'Umuyobozi",
    memberIdLabel: "Nomero y'Umunyamuryango cyangwa Telefoni",
    adminIdPlaceholder: "Andika izina ry'umuyobozi",
    memberIdPlaceholder: "Andika nka DBA001 cyangwa telefoni",
    passwordLabel: "Ijambo ry'ibanga",
    passwordPlaceholder: "Andika ijambo ry'ibanga",
    loginBtn: "Injira mu Rubuga",
    demoNote: "Amakuru y'ibanze — Admin: admin / 123 | Umunyamuryango: DBA001 / 123",
    logout: "Sohoka",
    footerTitle: "DUFASHANYE BAREZI AGAHENEREZO — Sisitemu y'Icungamutungo ry'Ikimina",
    footerSub: "Umugabane • Ubwizigame • Ingoboka • Inguzanyo • Kwishyura • Amafaranga Yasohotse • Raporo",
  },
};

const INITIAL_DATA = {
  adminUsers: [{ id: 1, username: "admin", password: "123", role: "Administrator" }],
  members: [
    {
      id: 1,
      registrationNumber: "DBA001",
      fullName: "Uwimana Jean Bosco",
      phone: "0788123456",
      email: "jb.uwimana@example.com",
      nationalId: "1198580012345678",
      umugabane: 1,
      ubwizigame: 2,
      password: "123",
      adherenceMonth: "2026-01",
      registered: "2026-01-05",
      passportPhoto: "",
      address: {
        district: "Rulindo",
        sector: "Bushoki",
        cell: "Nyirangarama",
        village: "Kigarama",
      },
      nextOfKin: {
        fullName: "Mukamana Alice",
        relationship: "Spouse",
        phone: "0788654321",
        email: "",
        district: "Rulindo",
        sector: "Bushoki",
        cell: "Nyirangarama",
        village: "Kigarama",
      },
    },
    {
      id: 2,
      registrationNumber: "DBA002",
      fullName: "Mukeshimana Claudine",
      phone: "0788234567",
      email: "claudine.m@example.com",
      nationalId: "1199070098765432",
      umugabane: 1,
      ubwizigame: 4,
      password: "123",
      adherenceMonth: "2026-01",
      registered: "2026-01-06",
      passportPhoto: "",
      address: {
        district: "Rulindo",
        sector: "Base",
        cell: "Rwamahwa",
        village: "Kamonyi",
      },
      nextOfKin: {
        fullName: "Habimana Patrick",
        relationship: "Brother",
        phone: "0788765432",
        email: "",
        district: "Rulindo",
        sector: "Base",
        cell: "Rwamahwa",
        village: "Kamonyi",
      },
    },
  ],
  savings: [
    {
      id: 101,
      memberId: 1,
      month: "2026-01",
      paymentDate: "2026-01-08",
      umugabane: 1,
      ubwizigame: 2,
      normalSaving: 30000,
      penalty: 0,
      totalReceived: 30000,
    },
    {
      id: 102,
      memberId: 2,
      month: "2026-01",
      paymentDate: "2026-01-12",
      umugabane: 1,
      ubwizigame: 4,
      normalSaving: 50000,
      penalty: 10000,
      totalReceived: 60000,
    },
  ],
  ingoboka: [
    {
      id: 201,
      memberId: 1,
      month: "2026-01",
      paymentDate: "2026-01-08",
      amount: 2000,
    },
    {
      id: 202,
      memberId: 2,
      month: "2026-01",
      paymentDate: "2026-01-12",
      amount: 2000,
    },
  ],
  loans: [
    {
      id: 301,
      memberId: 1,
      principal: 150000,
      months: 6,
      rate: 0.02,
      purpose: "Small business inventory expansion",
      applicationDate: "2026-02-01",
      approvedDate: "2026-02-02",
      status: "APPROVED",
    },
  ],
  repayments: [
    {
      id: 401,
      loanId: 301,
      principalPaid: 25000,
      interestPaid: 3000,
      date: "2026-03-02",
    },
  ],
  expenses: [
    {
      id: 501,
      category: "Bank charges",
      amount: 2500,
      date: "2026-01-31",
      description: "Monthly cooperative account maintenance fee",
      recordedBy: "admin",
    },
  ],
  loanApplications: [],
};

function money(val) {
  return `${Math.round(Number(val) || 0).toLocaleString()} RWF`;
}

function dbaDate(str) {
  if (!str) return new Date();
  const d = new Date(str);
  return isNaN(d.getTime()) ? new Date() : d;
}

export default function App() {
  const [lang, setLang] = useState("en");
  const t = TRANSLATIONS[lang];

  const [db, setDb] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Fallback to initial data
    }
    return INITIAL_DATA;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  const {
    adminUsers,
    members,
    savings,
    ingoboka,
    loans,
    repayments,
    expenses,
    loanApplications,
  } = db;

  const [currentUser, setCurrentUser] = useState(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Login Form State
  const [loginRole, setLoginRole] = useState("Administrator");
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Admin: Members Form State
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberPhone, setNewMemberPhone] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberUbwizigame, setNewMemberUbwizigame] = useState(0);

  const [editMemberId, setEditMemberId] = useState("");
  const [editMemberName, setEditMemberName] = useState("");
  const [editMemberPhone, setEditMemberPhone] = useState("");
  const [editMemberEmail, setEditMemberEmail] = useState("");
  const [editMemberUbwizigame, setEditMemberUbwizigame] = useState(0);
  const [memberSearch, setMemberSearch] = useState("");

  // Admin: Savings Form State
  const [savingMemberId, setSavingMemberId] = useState("");
  const [savingMonth, setSavingMonth] = useState("2026-12");
  const [savingDate, setSavingDate] = useState("2026-12-12");
  const [savingSearch, setSavingSearch] = useState("");

  // Admin: Ingoboka Form State
  const [ingobokaMemberId, setIngobokaMemberId] = useState("");
  const [ingobokaMonth, setIngobokaMonth] = useState("2026-12");
  const [ingobokaDate, setIngobokaDate] = useState("2026-12-12");
  const [ingobokaAmount, setIngobokaAmount] = useState(2000);

  // Admin: Loans Form State
  const [loanMemberId, setLoanMemberId] = useState("");
  const [loanAmount, setLoanAmount] = useState("");
  const [loanMonths, setLoanMonths] = useState(6);
  const [loanPurpose, setLoanPurpose] = useState("");

  // Admin: Repayments Form State
  const [repaymentLoanId, setRepaymentLoanId] = useState("");
  const [repaymentPrincipal, setRepaymentPrincipal] = useState("");
  const [repaymentInterest, setRepaymentInterest] = useState("");
  const [repaymentDate, setRepaymentDate] = useState("2026-12-12");

  // Admin: Expenses Form State
  const [expenseCategory, setExpenseCategory] = useState("Guhemba");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("2026-12-12");
  const [expenseDescription, setExpenseDescription] = useState("");

  // Admin: Reports Form State
  const [reportType, setReportType] = useState("monthly");
  const [reportYear, setReportYear] = useState("2026");
  const [generatedReport, setGeneratedReport] = useState(null);

  // Member: Password & Profile State
  const [memberNewPassword, setMemberNewPassword] = useState("");
  const [memberConfirmPassword, setMemberConfirmPassword] = useState("");

  const [regForm, setRegForm] = useState({
    fullName: "",
    nationalId: "",
    phone: "",
    email: "",
    district: "",
    sector: "",
    cell: "",
    village: "",
    passportPhoto: "",
    adherenceMonth: "",
    ubwizigame: 0,
    kinName: "",
    kinRelationship: "",
    kinPhone: "",
    kinEmail: "",
    kinDistrict: "",
    kinSector: "",
    kinCell: "",
    kinVillage: "",
  });

  const [memberLoanForm, setMemberLoanForm] = useState({
    phone: "",
    email: "",
    bankName: "",
    bankAccount: "",
    amount: "",
    district: "",
    sector: "",
    village: "",
    idCopyName: "",
  });

  const [helpForm, setHelpForm] = useState({
    phone: "",
    question: "",
  });

  // =====================================================
  // CORE DOMAIN HELPERS & CALCULATIONS
  // =====================================================
  const numberedMembers = useMemo(() => {
    return members.map((m, idx) => ({
      ...m,
      registrationNumber:
        m.registrationNumber || `DBA${String(idx + 1).padStart(3, "0")}`,
    }));
  }, [members]);

  const memberById = (id) =>
    numberedMembers.find((m) => Number(m.id) === Number(id));

  const totalShares = (m) =>
    (Number(m?.umugabane) || 1) + (Number(m?.ubwizigame) || 0);

  const monthlySaving = (m) =>
    (Number(m?.umugabane) || 1) * UMUGABANE_VALUE +
    (Number(m?.ubwizigame) || 0) * UBWIZIGAME_VALUE;

  const twelveMonthSaving = (m) => monthlySaving(m) * 12;

  const memberSavingsTotal = (memberId) =>
    savings
      .filter((s) => Number(s.memberId) === Number(memberId))
      .reduce((acc, s) => acc + Number(s.normalSaving || 0), 0);

  const memberIngobokaTotal = (memberId) =>
    ingoboka
      .filter((i) => Number(i.memberId) === Number(memberId))
      .reduce((acc, i) => acc + Number(i.amount || 0), 0);

  const memberPenaltiesTotal = (memberId) =>
    savings
      .filter((s) => Number(s.memberId) === Number(memberId))
      .reduce((acc, s) => acc + Number(s.penalty || 0), 0);

  const loanPrincipalPaid = (loanId) =>
    repayments
      .filter((r) => Number(r.loanId) === Number(loanId))
      .reduce((acc, r) => acc + Number(r.principalPaid ?? r.amount ?? 0), 0);

  const repaymentInterestPaid = (loanId) =>
    repayments
      .filter((r) => Number(r.loanId) === Number(loanId))
      .reduce((acc, r) => acc + Number(r.interestPaid || 0), 0);

  const loanPrincipalBalance = (loan) =>
    Math.max(0, Number(loan.principal || 0) - loanPrincipalPaid(loan.id));

  const loanInterestAccrued = (loan) => {
    if (loan.status !== "APPROVED" && loan.status !== "PAID") return 0;
    const start = dbaDate(loan.approvedDate || loan.applicationDate);
    const now = new Date("2026-12-12");
    const monthsElapsed = Math.max(
      1,
      (now.getFullYear() - start.getFullYear()) * 12 +
        (now.getMonth() - start.getMonth()) +
        1
    );
    const rate = Number(loan.rate || LOAN_RATE);
    const bal = loanPrincipalBalance(loan);
    const paidInt = repaymentInterestPaid(loan.id);
    const estimatedAccrued = Math.max(
      paidInt,
      Math.round(
        Number(loan.principal || 0) *
          rate *
          Math.min(monthsElapsed, loan.months || 12)
      )
    );
    return bal <= 0 ? paidInt : estimatedAccrued;
  };

  const loanInterestDue = (loan) =>
    Math.max(0, loanInterestAccrued(loan) - repaymentInterestPaid(loan.id));

  const monthlyInterestOnBalance = (loan) =>
    Math.round(loanPrincipalBalance(loan) * Number(loan.rate || LOAN_RATE));

  const memberPrincipalBalance = (memberId) =>
    loans
      .filter(
        (l) => Number(l.memberId) === Number(memberId) && l.status === "APPROVED"
      )
      .reduce((acc, l) => acc + loanPrincipalBalance(l), 0);

  const memberAccruedInterestDue = (memberId) =>
    loans
      .filter(
        (l) => Number(l.memberId) === Number(memberId) && l.status === "APPROVED"
      )
      .reduce((acc, l) => acc + loanInterestDue(l), 0);

  const memberMonthlyInterestDue = (memberId) =>
    loans
      .filter(
        (l) => Number(l.memberId) === Number(memberId) && l.status === "APPROVED"
      )
      .reduce((acc, l) => acc + monthlyInterestOnBalance(l), 0);

  const memberLoansTotal = (memberId) =>
    memberPrincipalBalance(memberId) + memberAccruedInterestDue(memberId);

  const availableLoanForMember = (m) => {
    if (!m) return 0;
    return Math.max(0, twelveMonthSaving(m) - memberPrincipalBalance(m.id));
  };

  const currentMember = useMemo(() => {
    if (currentUser?.role !== "Member") return null;
    return memberById(currentUser.memberId);
  }, [currentUser, numberedMembers]);

  useEffect(() => {
    if (currentMember) {
      setRegForm({
        fullName: currentMember.fullName || "",
        nationalId: currentMember.nationalId || "",
        phone: currentMember.phone || "",
        email: currentMember.email || "",
        district: currentMember.address?.district || "",
        sector: currentMember.address?.sector || "",
        cell: currentMember.address?.cell || "",
        village: currentMember.address?.village || "",
        passportPhoto: currentMember.passportPhoto || "",
        adherenceMonth: currentMember.adherenceMonth || "",
        ubwizigame: currentMember.ubwizigame || 0,
        kinName: currentMember.nextOfKin?.fullName || "",
        kinRelationship: currentMember.nextOfKin?.relationship || "",
        kinPhone: currentMember.nextOfKin?.phone || "",
        kinEmail: currentMember.nextOfKin?.email || "",
        kinDistrict: currentMember.nextOfKin?.district || "",
        kinSector: currentMember.nextOfKin?.sector || "",
        kinCell: currentMember.nextOfKin?.cell || "",
        kinVillage: currentMember.nextOfKin?.village || "",
      });
      setMemberLoanForm((prev) => ({
        ...prev,
        phone: currentMember.phone || "",
        email: currentMember.email || "",
        district: currentMember.address?.district || "",
        sector: currentMember.address?.sector || "",
        village: currentMember.address?.village || "",
      }));
      setHelpForm((prev) => ({
        ...prev,
        phone: currentMember.phone || "",
      }));
    }
  }, [currentMember?.id]);

  // =====================================================
  // DASHBOARD & ANALYTICS AGGREGATIONS
  // =====================================================
  const dashboardStats = useMemo(() => {
    const totalSav = savings.reduce(
      (a, s) => a + Number(s.normalSaving || 0),
      0
    );
    const totalIng = ingoboka.reduce((a, i) => a + Number(i.amount || 0), 0);
    const totalPen = savings.reduce((a, s) => a + Number(s.penalty || 0), 0);
    const totalExp = expenses.reduce((a, e) => a + Number(e.amount || 0), 0);
    const totalIntCollected = repayments.reduce(
      (a, r) => a + Number(r.interestPaid || 0),
      0
    );
    const activeLoansPrincipal = loans
      .filter((l) => l.status === "APPROVED")
      .reduce((a, l) => a + loanPrincipalBalance(l), 0);

    const availableCash =
      totalSav +
      totalIng +
      totalPen +
      totalIntCollected -
      activeLoansPrincipal -
      totalExp;

    return {
      totalMembers: numberedMembers.length,
      totalSav,
      totalIng,
      totalPen,
      totalExp,
      totalIntCollected,
      activeLoansPrincipal,
      availableCash,
    };
  }, [numberedMembers, savings, ingoboka, expenses, repayments, loans]);

  const memberTimeline = useMemo(() => {
    if (!currentMember) return [];
    const monthSet = new Set();
    savings
      .filter((s) => Number(s.memberId) === Number(currentMember.id))
      .forEach((s) => monthSet.add(s.month));
    ingoboka
      .filter((i) => Number(i.memberId) === Number(currentMember.id))
      .forEach((i) => monthSet.add(i.month));

    const memberLoanIds = loans
      .filter((l) => Number(l.memberId) === Number(currentMember.id))
      .map((l) => Number(l.id));

    repayments
      .filter((r) => memberLoanIds.includes(Number(r.loanId)))
      .forEach((r) => {
        if (r.date) monthSet.add(r.date.slice(0, 7));
      });

    const sortedMonths = Array.from(monthSet).sort();
    let cumulative = 0;

    return sortedMonths.map((month) => {
      const sav = savings
        .filter(
          (s) =>
            Number(s.memberId) === Number(currentMember.id) && s.month === month
        )
        .reduce((a, s) => a + Number(s.normalSaving || 0), 0);

      const ing = ingoboka
        .filter(
          (i) =>
            Number(i.memberId) === Number(currentMember.id) && i.month === month
        )
        .reduce((a, i) => a + Number(i.amount || 0), 0);

      const pen = savings
        .filter(
          (s) =>
            Number(s.memberId) === Number(currentMember.id) && s.month === month
        )
        .reduce((a, s) => a + Number(s.penalty || 0), 0);

      const pPaid = repayments
        .filter(
          (r) =>
            memberLoanIds.includes(Number(r.loanId)) &&
            r.date &&
            r.date.startsWith(month)
        )
        .reduce((a, r) => a + Number(r.principalPaid || 0), 0);

      const iPaid = repayments
        .filter(
          (r) =>
            memberLoanIds.includes(Number(r.loanId)) &&
            r.date &&
            r.date.startsWith(month)
        )
        .reduce((a, r) => a + Number(r.interestPaid || 0), 0);

      cumulative += sav + ing;

      return { month, sav, ing, pen, pPaid, iPaid, cumulative };
    });
  }, [currentMember, savings, ingoboka, loans, repayments]);

  // =====================================================
  // AUTH HANDLERS
  // =====================================================
  const handleLogin = (e) => {
    e.preventDefault();
    const idTrim = loginId.trim();
    const passTrim = loginPassword.trim();

    if (loginRole === "Administrator") {
      const admin = adminUsers.find(
        (u) =>
          u.username.toLowerCase() === idTrim.toLowerCase() &&
          u.password === passTrim
      );
      if (!admin) {
        notify(
          lang === "rw"
            ? "Izina ry'umuyobozi cyangwa ijambo ry'ibanga si byo."
            : "Invalid administrator username or password.",
          "error"
        );
        return;
      }
      setCurrentUser({
        role: "Administrator",
        username: admin.username,
      });
      setActivePage("dashboard");
      setMobileMenuOpen(false);
      setLoginId("");
      setLoginPassword("");
      notify(
        lang === "rw"
          ? `Murakaza neza, ${admin.username}`
          : `Welcome back, ${admin.username}`
      );
    } else {
      const member = numberedMembers.find(
        (m) =>
          (m.registrationNumber.toLowerCase() === idTrim.toLowerCase() ||
            m.phone === idTrim) &&
          m.password === passTrim
      );
      if (!member) {
        notify(
          lang === "rw"
            ? "Nomero y'umunyamuryango / telefoni cyangwa ijambo ry'ibanga si byo."
            : "Invalid Member Registration ID / Phone or Password.",
          "error"
        );
        return;
      }
      setCurrentUser({
        role: "Member",
        memberId: member.id,
        fullName: member.fullName,
      });
      setActivePage("memberHome");
      setMobileMenuOpen(false);
      setLoginId("");
      setLoginPassword("");
      notify(`Murakaza neza, ${member.fullName}`);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setMobileMenuOpen(false);
    notify(lang === "rw" ? "Mwasohotse neza." : "Logged out successfully.");
  };

  // =====================================================
  // ADMIN ACTION HANDLERS
  // =====================================================
  const handleRegisterMember = (e) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberPhone.trim()) {
      notify("Full name and phone number are required.", "error");
      return;
    }
    const nextId =
      members.length > 0 ? Math.max(...members.map((m) => Number(m.id))) + 1 : 1;
    const regNo = `DBA${String(nextId).padStart(3, "0")}`;

    const created = {
      id: nextId,
      registrationNumber: regNo,
      fullName: newMemberName.trim(),
      phone: newMemberPhone.trim(),
      email: newMemberEmail.trim(),
      nationalId: "",
      umugabane: 1,
      ubwizigame: Number(newMemberUbwizigame) || 0,
      password: "123",
      adherenceMonth: "2026-12",
      registered: "2026-12-12",
      passportPhoto: "",
      address: { district: "", sector: "", cell: "", village: "" },
      nextOfKin: {
        fullName: "",
        relationship: "",
        phone: "",
        email: "",
        district: "",
        sector: "",
        cell: "",
        village: "",
      },
    };

    setDb((prev) => ({
      ...prev,
      members: [...prev.members, created],
    }));

    setNewMemberName("");
    setNewMemberPhone("");
    setNewMemberEmail("");
    setNewMemberUbwizigame(0);
    notify(`Member registered (${regNo}) with default password: 123`);
  };

  const handleSelectEditMember = (id) => {
    setEditMemberId(id);
    const m = memberById(id);
    if (m) {
      setEditMemberName(m.fullName);
      setEditMemberPhone(m.phone);
      setEditMemberEmail(m.email || "");
      setEditMemberUbwizigame(m.ubwizigame || 0);
    }
  };

  const handleUpdateMember = (e) => {
    e.preventDefault();
    if (!editMemberId) {
      notify("Please select a member to edit.", "error");
      return;
    }
    setDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        Number(m.id) === Number(editMemberId)
          ? {
              ...m,
              fullName: editMemberName.trim() || m.fullName,
              phone: editMemberPhone.trim() || m.phone,
              email: editMemberEmail.trim(),
              ubwizigame: Number(editMemberUbwizigame),
            }
          : m
      ),
    }));
    notify("Member details updated.");
  };

  const handleDeleteMember = (id) => {
    if (!window.confirm("Delete this member record?")) return;
    setDb((prev) => ({
      ...prev,
      members: prev.members.filter((m) => Number(m.id) !== Number(id)),
    }));
    notify("Member deleted.");
  };

  const handleRecordSaving = (e) => {
    e.preventDefault();
    const m = memberById(savingMemberId);
    if (!m) {
      notify("Select a valid member.", "error");
      return;
    }
    const day = Number((savingDate || "").split("-")[2] || 1);
    const normalSaving = monthlySaving(m);
    const penalty = day > 10 ? Math.round(normalSaving * 0.2) : 0;
    const totalReceived = normalSaving + penalty;

    const record = {
      id: Date.now(),
      memberId: m.id,
      month: savingMonth,
      paymentDate: savingDate,
      umugabane: m.umugabane || 1,
      ubwizigame: m.ubwizigame || 0,
      normalSaving,
      penalty,
      totalReceived,
    };

    setDb((prev) => ({
      ...prev,
      savings: [record, ...prev.savings],
    }));
    notify(
      `Savings recorded for ${m.fullName}: ${money(totalReceived)}${
        penalty > 0 ? ` (includes ${money(penalty)} late penalty)` : ""
      }`
    );
  };

  const handleRecordIngoboka = (e) => {
    e.preventDefault();
    const m = memberById(ingobokaMemberId);
    if (!m) {
      notify("Select a member first.", "error");
      return;
    }
    const amt = Number(ingobokaAmount);
    if (amt < INGOBOKA_VALUE) {
      notify("Ingoboka amount cannot be less than 2,000 RWF.", "error");
      return;
    }

    const record = {
      id: Date.now(),
      memberId: m.id,
      month: ingobokaMonth,
      paymentDate: ingobokaDate,
      amount: amt,
    };

    setDb((prev) => ({
      ...prev,
      ingoboka: [record, ...prev.ingoboka],
    }));
    notify(`Ingoboka of ${money(amt)} recorded for ${m.fullName}.`);
  };

  const selectedLoanMember = memberById(loanMemberId);
  const calcLimit = selectedLoanMember
    ? twelveMonthSaving(selectedLoanMember)
    : 0;
  const calcExisting = selectedLoanMember
    ? memberPrincipalBalance(selectedLoanMember.id)
    : 0;
  const calcAvailable = selectedLoanMember
    ? availableLoanForMember(selectedLoanMember)
    : 0;
  const calcFirstMonthInterest = Math.round(
    (Number(loanAmount) || 0) * LOAN_RATE
  );

  const handleApplyLoan = (e) => {
    e.preventDefault();
    if (!selectedLoanMember) {
      notify("Select a member.", "error");
      return;
    }
    const amt = Number(loanAmount);
    if (amt <= 0) {
      notify("Enter a valid loan amount.", "error");
      return;
    }
    if (amt > calcAvailable) {
      notify(
        `Requested amount exceeds available limit (${money(calcAvailable)}).`,
        "error"
      );
      return;
    }

    const newLoan = {
      id: Date.now(),
      memberId: selectedLoanMember.id,
      principal: amt,
      months: Number(loanMonths) || 1,
      rate: LOAN_RATE,
      purpose: loanPurpose.trim(),
      applicationDate: "2026-12-12",
      approvedDate: "",
      status: "PENDING",
    };

    setDb((prev) => ({
      ...prev,
      loans: [newLoan, ...prev.loans],
    }));
    setLoanAmount("");
    setLoanPurpose("");
    notify("Loan application submitted for approval.");
  };

  const handleApproveLoan = (loanId) => {
    setDb((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId
          ? { ...l, status: "APPROVED", approvedDate: "2026-12-12" }
          : l
      ),
    }));
    notify("Loan approved.");
  };

  const handleRejectLoan = (loanId) => {
    setDb((prev) => ({
      ...prev,
      loans: prev.loans.map((l) =>
        l.id === loanId ? { ...l, status: "REJECTED" } : l
      ),
    }));
    notify("Loan rejected.", "error");
  };

  const selectedRepaymentLoan = loans.find(
    (l) => Number(l.id) === Number(repaymentLoanId)
  );

  const handleMakeRepayment = (e) => {
    e.preventDefault();
    if (!selectedRepaymentLoan) {
      notify("Select an active loan.", "error");
      return;
    }
    const pPaid = Number(repaymentPrincipal) || 0;
    const iPaid = Number(repaymentInterest) || 0;
    if (pPaid <= 0 && iPaid <= 0) {
      notify("Enter capital or interest installment amount.", "error");
      return;
    }

    const newRep = {
      id: Date.now(),
      loanId: selectedRepaymentLoan.id,
      principalPaid: pPaid,
      interestPaid: iPaid,
      date: repaymentDate,
    };

    const newBalance = Math.max(
      0,
      loanPrincipalBalance(selectedRepaymentLoan) - pPaid
    );

    setDb((prev) => ({
      ...prev,
      repayments: [newRep, ...prev.repayments],
      loans: prev.loans.map((l) =>
        l.id === selectedRepaymentLoan.id && newBalance <= 0
          ? { ...l, status: "PAID" }
          : l
      ),
    }));

    setRepaymentPrincipal("");
    setRepaymentInterest("");
    notify(
      `Repayment recorded: Capital ${money(pPaid)} + Interest ${money(iPaid)}`
    );
  };

  const handleRecordExpense = (e) => {
    e.preventDefault();
    const amt = Number(expenseAmount);
    if (amt <= 0) {
      notify("Enter a valid expense amount.", "error");
      return;
    }
    const rec = {
      id: Date.now(),
      category: expenseCategory,
      amount: amt,
      date: expenseDate,
      description: expenseDescription.trim(),
      recordedBy: currentUser?.username || "admin",
    };
    setDb((prev) => ({
      ...prev,
      expenses: [rec, ...prev.expenses],
    }));
    setExpenseAmount("");
    setExpenseDescription("");
    notify(`Expense (${expenseCategory}) of ${money(amt)} recorded.`);
  };

  const handleDeleteExpense = (id) => {
    setDb((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    notify("Expense deleted.");
  };

  const handleResetMemberPassword = (id) => {
    const newPass = String(Math.floor(100000 + Math.random() * 900000));
    setDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        Number(m.id) === Number(id) ? { ...m, password: newPass } : m
      ),
    }));
    notify(`New password generated: ${newPass}`);
  };

  // =====================================================
  // PRINT, EXPORT & BACKUP HELPERS
  // =====================================================
  const printMemberStatement = (memberId) => {
    const m = memberById(memberId);
    if (!m) return;
    const w = window.open("", "_blank", "width=750,height=650");
    if (!w) return;
    w.document.write(`
      <html>
        <head><title>DBA Statement - ${m.fullName}</title></head>
        <body style="font-family: Arial, sans-serif; padding: 24px; color: #000000;">
          <h2 style="color: #0038a8; margin-bottom: 4px;">DUFASHANYE BAREZI AGAHENEREZO (DBA)</h2>
          <p style="margin-top: 0; color: #333333;">Official Member Financial Statement</p>
          <hr/>
          <p><strong>Reg No:</strong> ${m.registrationNumber} | <strong>Name:</strong> ${m.fullName} | <strong>Phone:</strong> ${m.phone}</p>
          <p><strong>Umugabane:</strong> ${m.umugabane || 1} | <strong>Ubwizigame:</strong> ${m.ubwizigame || 0} | <strong>Total Shares:</strong> ${totalShares(m)}</p>
          <table border="1" cellspacing="0" cellpadding="8" style="width:100%; border-collapse: collapse; margin-top: 16px;">
            <tr style="background:#f4f6f8;"><th>Category</th><th>Amount</th></tr>
            <tr><td>Total Normal Savings</td><td>${money(memberSavingsTotal(m.id))}</td></tr>
            <tr><td>Total Ingoboka</td><td>${money(memberIngobokaTotal(m.id))}</td></tr>
            <tr><td>Total Penalties</td><td>${money(memberPenaltiesTotal(m.id))}</td></tr>
            <tr><td>Outstanding Loan Balance</td><td>${money(memberLoansTotal(m.id))}</td></tr>
          </table>
          <p style="margin-top: 24px; font-size: 12px; color: #333333;">Generated on ${new Date().toLocaleDateString()}</p>
          <script>window.print();</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  const printReceipt = (savingRec) => {
    const m = memberById(savingRec.memberId);
    const w = window.open("", "_blank", "width=550,height=500");
    if (!w) return;
    w.document.write(`
      <html>
        <head><title>DBA Payment Receipt</title></head>
        <body style="font-family: Arial, sans-serif; padding: 20px; color: #000000;">
          <h3 style="color:#0038a8;">DUFASHANYE BAREZI AGAHENEREZO</h3>
          <p><strong>Contribution Receipt</strong></p>
          <hr/>
          <p><strong>Member:</strong> ${m?.fullName || ""} (${m?.registrationNumber || ""})</p>
          <p><strong>Month:</strong> ${savingRec.month}</p>
          <p><strong>Payment Date:</strong> ${savingRec.paymentDate}</p>
          <p><strong>Normal Saving:</strong> ${money(savingRec.normalSaving)}</p>
          <p><strong>Late Penalty:</strong> ${money(savingRec.penalty)}</p>
          <p><strong>Total Received:</strong> <strong>${money(savingRec.totalReceived)}</strong></p>
          <script>window.print();</script>
        </body>
      </html>
    `);
    w.document.close();
  };

  const exportCsvDatabase = () => {
    const rows = [
      [
        "Reg No",
        "Full Name",
        "Phone",
        "Umugabane",
        "Ubwizigame",
        "Total Savings",
        "Total Ingoboka",
        "Penalties",
        "Outstanding Loan",
      ],
      ...numberedMembers.map((m) => [
        m.registrationNumber,
        `"${m.fullName}"`,
        m.phone,
        m.umugabane || 1,
        m.ubwizigame || 0,
        memberSavingsTotal(m.id),
        memberIngobokaTotal(m.id),
        memberPenaltiesTotal(m.id),
        memberLoansTotal(m.id),
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DBA_Financial_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("CSV spreadsheet exported.");
  };

  const backupDatabase = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DBA_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Database JSON backup downloaded.");
  };

  const restoreDatabase = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (parsed.members && parsed.savings) {
          setDb(parsed);
          notify("Database restored successfully.");
        } else {
          notify("Invalid backup file format.", "error");
        }
      } catch {
        notify("Error reading JSON backup.", "error");
      }
    };
    reader.readAsText(file);
  };

  const emailReport = () => {
    exportCsvDatabase();
    const subject = encodeURIComponent("DBA Tontine Financial Report");
    const body = encodeURIComponent(
      `Hello,\n\nPlease find attached the latest DBA Tontine financial report.\n\nTotal Members: ${dashboardStats.totalMembers}\nTotal Savings: ${money(
        dashboardStats.totalSav
      )}\nTotal Ingoboka: ${money(
        dashboardStats.totalIng
      )}\nAvailable Cash: ${money(dashboardStats.availableCash)}\n\nRegards,\nDBA System`
    );
    window.location.href = `mailto:lendat2006@gmail.com?subject=${subject}&body=${body}`;
  };

  const clearDatabase = () => {
    if (
      !window.confirm(
        "Are you sure you want to reset all database records to default?"
      )
    )
      return;
    setDb(INITIAL_DATA);
    notify("Database reset to initial defaults.");
  };

  // =====================================================
  // MEMBER PORTAL HANDLERS
  // =====================================================
  const handleChangeMemberPassword = (e) => {
    e.preventDefault();
    if (memberNewPassword.length < 6) {
      notify("Password must be at least 6 characters.", "error");
      return;
    }
    if (memberNewPassword !== memberConfirmPassword) {
      notify("Passwords do not match.", "error");
      return;
    }
    setDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        Number(m.id) === Number(currentMember.id)
          ? { ...m, password: memberNewPassword }
          : m
      ),
    }));
    setMemberNewPassword("");
    setMemberConfirmPassword("");
    notify("Password updated successfully.");
  };

  const handlePassportUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setRegForm((prev) => ({ ...prev, passportPhoto: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMemberRegistration = (e) => {
    e.preventDefault();
    setDb((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        Number(m.id) === Number(currentMember.id)
          ? {
              ...m,
              fullName: regForm.fullName.trim() || m.fullName,
              nationalId: regForm.nationalId.trim(),
              phone: regForm.phone.trim() || m.phone,
              email: regForm.email.trim(),
              passportPhoto: regForm.passportPhoto,
              adherenceMonth: regForm.adherenceMonth,
              ubwizigame: Math.min(10, Math.max(0, Number(regForm.ubwizigame) || 0)),
              address: {
                district: regForm.district,
                sector: regForm.sector,
                cell: regForm.cell,
                village: regForm.village,
              },
              nextOfKin: {
                fullName: regForm.kinName,
                relationship: regForm.kinRelationship,
                phone: regForm.kinPhone,
                email: regForm.kinEmail,
                district: regForm.kinDistrict,
                sector: regForm.kinSector,
                cell: regForm.kinCell,
                village: regForm.kinVillage,
              },
            }
          : m
      ),
    }));
    notify("Membership details saved successfully.");
  };

  const handleSubmitMemberLoanApp = (e) => {
    e.preventDefault();
    const amt = Number(memberLoanForm.amount);
    const maxAvail = availableLoanForMember(currentMember);
    if (amt <= 0) {
      notify("Enter a valid loan amount.", "error");
      return;
    }
    if (amt > maxAvail) {
      notify(`Amount exceeds your available limit (${money(maxAvail)}).`, "error");
      return;
    }
    const appId = Date.now();
    const appRecord = {
      id: appId,
      memberId: currentMember.id,
      date: "2026-12-12",
      amount: amt,
      bank: `${memberLoanForm.bankName} (${memberLoanForm.bankAccount})`,
      status: "PENDING",
    };
    const loanRecord = {
      id: appId,
      memberId: currentMember.id,
      principal: amt,
      months: 6,
      rate: LOAN_RATE,
      purpose: `Member portal loan request - Bank: ${memberLoanForm.bankName} ${memberLoanForm.bankAccount}`,
      applicationDate: "2026-12-12",
      approvedDate: "",
      status: "PENDING",
    };

    setDb((prev) => ({
      ...prev,
      loanApplications: [appRecord, ...prev.loanApplications],
      loans: [loanRecord, ...prev.loans],
    }));

    setMemberLoanForm((prev) => ({ ...prev, amount: "" }));
    notify("Loan application submitted to DBA committee.");
  };

  const handleSendHelpQuestion = (e) => {
    e.preventDefault();
    if (!helpForm.question.trim()) {
      notify("Please write your question before sending.", "error");
      return;
    }
    const subject = encodeURIComponent(
      `DBA Member Support - ${currentMember.fullName} (${currentMember.registrationNumber})`
    );
    const body = encodeURIComponent(
      `Member: ${currentMember.fullName}\nReg No: ${currentMember.registrationNumber}\nPhone: ${helpForm.phone}\n\nQuestion:\n${helpForm.question}`
    );
    window.location.href = `mailto:lendat2006@gmail.com?subject=${subject}&body=${body}`;
    setHelpForm((prev) => ({ ...prev, question: "" }));
    notify("Opening email client to send your question.");
  };

  // =====================================================
  // NAVIGATION ITEMS
  // =====================================================
  const adminNav = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "members", label: "Members", icon: Users },
    { id: "savings", label: "Savings", icon: Wallet },
    { id: "ingoboka", label: "Ingoboka", icon: HeartHandshake },
    { id: "loans", label: "Loans", icon: Banknote },
    { id: "repayments", label: "Repayments", icon: Receipt },
    { id: "expenses", label: "Expenses", icon: FileBarChart2 },
    { id: "reports", label: "Reports", icon: FileBarChart2 },
    { id: "database", label: "Database", icon: Database },
    { id: "users", label: "Users", icon: ShieldCheck },
  ];

  const memberNav = [
    { id: "memberHome", label: "Ahabanza / Home", icon: Home },
    { id: "memberRegistration", label: "Kwiyandikisha / Profile", icon: UserPlus },
    { id: "memberLoanApplication", label: "Gusaba Inguzanyo / Loans", icon: Banknote },
    { id: "memberHelp", label: "Ubufasha / Help", icon: HelpCircle },
  ];

  const activeNavList =
    currentUser?.role === "Administrator" ? adminNav : memberNav;
  const activeNavItem = activeNavList.find((n) => n.id === activePage);

  return (
    <div className="min-h-screen bg-white text-black text-xs flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2 text-xs font-semibold text-white ${
            toast.type === "error" ? "bg-[#ff4500]" : "bg-[#15803d]"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* =====================================================
          TOP HEADER BAR (BLUE + GREEN + ORANGERED + WHITE/BLACK)
      ===================================================== */}
      <header className="bg-[#0038a8] text-white border-b-2 border-[#15803d]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {currentUser && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-2 rounded bg-[#002878] hover:bg-[#001d59] text-white cursor-pointer"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Menu className="w-4 h-4" />
                )}
              </button>
            )}
            <img
              src={LOGO_SVG}
              alt="DBA Logo"
              className="w-10 h-10 rounded-lg bg-white p-0.5 shrink-0"
            />
            <div>
              <h1 className="text-sm sm:text-base font-bold tracking-wide leading-tight text-white">
                {t.orgName}
              </h1>
              <p className="text-[11px] text-white/90">{t.orgSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* English / Kinyarwanda Switcher */}
            <div className="inline-flex items-center bg-[#002878] border border-white/25 rounded-lg p-1 text-[11px]">
              <Globe className="w-3.5 h-3.5 text-white ml-1.5 mr-1" />
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`px-2.5 py-1 rounded font-semibold transition cursor-pointer ${
                  lang === "en"
                    ? "bg-[#15803d] text-white"
                    : "text-white/85 hover:text-white"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang("rw")}
                className={`px-2.5 py-1 rounded font-semibold transition cursor-pointer ${
                  lang === "rw"
                    ? "bg-[#15803d] text-white"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Kinyarwanda
              </button>
            </div>

            {currentUser && (
              <>
                <span className="hidden sm:inline-block bg-[#15803d] text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold">
                  {currentUser.role === "Administrator"
                    ? `Admin: ${currentUser.username}`
                    : `${currentMember?.registrationNumber} • ${currentMember?.fullName}`}
                </span>
                <button
                  onClick={handleLogout}
                  className="bg-[#ff4500] hover:bg-[#d93b00] text-white px-3 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.logout}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* =====================================================
          1. SPACIOUS MULTI-SECTION LANDING & SIGN-IN PAGE
      ===================================================== */}
      {!currentUser ? (
        <div className="flex-1 bg-white">
          {/* Spacious Hero Section */}
          <section className="bg-[#0038a8] text-white py-10 sm:py-14 border-b-4 border-[#15803d]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 bg-[#15803d] text-white px-3.5 py-1.5 rounded-full text-[11px] font-semibold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.heroBadge}</span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-bold leading-tight text-white">
                  {t.heroTitle}
                </h2>

                <p className="text-xs sm:text-sm text-white/95 leading-relaxed max-w-2xl">
                  {t.heroDesc}
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href="#portal-signin"
                    className="bg-[#ff4500] hover:bg-[#d93b00] text-white font-semibold px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2"
                  >
                    <span>{t.ctaLogin}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#cooperative-rules"
                    className="bg-white hover:bg-black/5 text-[#0038a8] font-semibold px-5 py-2.5 rounded-lg text-xs inline-flex items-center gap-2"
                  >
                    <span>{t.ctaRules}</span>
                  </a>
                </div>
              </div>

              {/* Clean Highlight Box */}
              <div className="lg:col-span-5 bg-white text-black rounded-xl p-6 border-2 border-[#15803d] space-y-4">
                <div className="flex items-center justify-between border-b border-black/10 pb-3">
                  <h3 className="text-sm font-bold text-[#0038a8]">
                    DBA Key Figures
                  </h3>
                  <span className="bg-[#15803d] text-white px-2.5 py-0.5 rounded text-[10px] font-bold">
                    {lang === "en" ? "EN" : "RW"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg border border-black/15 bg-white">
                    <span className="text-[11px] text-black/70 block">
                      Umugabane
                    </span>
                    <strong className="text-sm font-bold text-[#15803d]">
                      {money(UMUGABANE_VALUE)}
                    </strong>
                    <span className="text-[10px] text-black/60 block mt-0.5">
                      / month
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg border border-black/15 bg-white">
                    <span className="text-[11px] text-black/70 block">
                      Ubwizigame
                    </span>
                    <strong className="text-sm font-bold text-[#0038a8]">
                      {money(UBWIZIGAME_VALUE)}
                    </strong>
                    <span className="text-[10px] text-black/60 block mt-0.5">
                      / share (max 10)
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg border border-black/15 bg-white">
                    <span className="text-[11px] text-black/70 block">
                      Ingoboka
                    </span>
                    <strong className="text-sm font-bold text-[#0038a8]">
                      {money(INGOBOKA_VALUE)}
                    </strong>
                    <span className="text-[10px] text-black/60 block mt-0.5">
                      / month
                    </span>
                  </div>

                  <div className="p-3.5 rounded-lg border border-black/15 bg-white">
                    <span className="text-[11px] text-black/70 block">
                      Monthly Loan Rate
                    </span>
                    <strong className="text-sm font-bold text-[#ff4500]">
                      {(LOAN_RATE * 100).toFixed(0)}%
                    </strong>
                    <span className="text-[10px] text-black/60 block mt-0.5">
                      after 10th: +20% penalty
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Core Cooperative Rules (Spacious 3-Column Grid) */}
          <section
            id="cooperative-rules"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12"
          >
            <div className="mb-6">
              <h3 className="text-lg sm:text-xl font-bold text-[#0038a8]">
                {t.guideTitle}
              </h3>
              <p className="text-xs text-black/75 mt-1">{t.guideSub}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-black/15 border-t-4 border-t-[#15803d] rounded-xl p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-[#15803d] font-bold text-sm">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  <span>{t.rule1Title}</span>
                </div>
                <p className="text-xs text-black/80 leading-relaxed">
                  {t.rule1Desc}
                </p>
              </div>

              <div className="bg-white border border-black/15 border-t-4 border-t-[#0038a8] rounded-xl p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-[#0038a8] font-bold text-sm">
                  <HeartHandshake className="w-4 h-4 shrink-0" />
                  <span>{t.rule2Title}</span>
                </div>
                <p className="text-xs text-black/80 leading-relaxed">
                  {t.rule2Desc}
                </p>
              </div>

              <div className="bg-white border border-black/15 border-t-4 border-t-[#ff4500] rounded-xl p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-[#ff4500] font-bold text-sm">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{t.rule3Title}</span>
                </div>
                <p className="text-xs text-black/80 leading-relaxed">
                  {t.rule3Desc}
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: Workflow Steps + Dedicated Sign-In Form */}
          <section
            id="portal-signin"
            className="max-w-7xl mx-auto px-4 sm:px-6 pb-12"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 7 Columns: 3 Clear Steps */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white border border-black/15 border-l-4 border-l-[#15803d] rounded-xl p-5 space-y-1.5">
                  <h4 className="text-sm font-bold text-[#15803d]">
                    {t.step1Title}
                  </h4>
                  <p className="text-xs text-black/80 leading-relaxed">
                    {t.step1Desc}
                  </p>
                </div>

                <div className="bg-white border border-black/15 border-l-4 border-l-[#ff4500] rounded-xl p-5 space-y-1.5">
                  <h4 className="text-sm font-bold text-[#ff4500]">
                    {t.step2Title}
                  </h4>
                  <p className="text-xs text-black/80 leading-relaxed">
                    {t.step2Desc}
                  </p>
                </div>

                <div className="bg-white border border-black/15 border-l-4 border-l-[#0038a8] rounded-xl p-5 space-y-1.5">
                  <h4 className="text-sm font-bold text-[#0038a8]">
                    {t.step3Title}
                  </h4>
                  <p className="text-xs text-black/80 leading-relaxed">
                    {t.step3Desc}
                  </p>
                </div>
              </div>

              {/* Right 5 Columns: Portal Sign-In Card */}
              <div className="lg:col-span-5 bg-white border-2 border-[#0038a8] rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-black/10">
                  <Lock className="w-4 h-4 text-[#0038a8]" />
                  <h3 className="text-base font-bold text-[#0038a8]">
                    {t.signInTitle}
                  </h3>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-black mb-1.5">
                      {t.roleLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { key: "Administrator", label: t.adminRole },
                        { key: "Member", label: t.memberRole },
                      ].map((role) => (
                        <button
                          type="button"
                          key={role.key}
                          onClick={() => setLoginRole(role.key)}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                            loginRole === role.key
                              ? "bg-[#0038a8] text-white border-[#0038a8]"
                              : "bg-white text-black border-black/25 hover:bg-black/5"
                          }`}
                        >
                          {role.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black mb-1.5">
                      {loginRole === "Administrator"
                        ? t.adminIdLabel
                        : t.memberIdLabel}
                    </label>
                    <input
                      type="text"
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      placeholder={
                        loginRole === "Administrator"
                          ? t.adminIdPlaceholder
                          : t.memberIdPlaceholder
                      }
                      className="w-full px-3 py-2 border border-black/30 rounded-lg text-xs text-black focus:outline-none focus:border-[#0038a8]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black mb-1.5">
                      {t.passwordLabel}
                    </label>
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className="w-full px-3 py-2 border border-black/30 rounded-lg text-xs text-black focus:outline-none focus:border-[#0038a8]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#15803d] hover:bg-[#166534] text-white font-semibold py-2.5 rounded-lg text-xs inline-flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <span>{t.loginBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <p className="text-[11px] text-black/70 mt-4 pt-3 border-t border-black/10">
                  {t.demoNote}
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* =====================================================
            AUTHENTICATED WORKSPACE: COMPACT LEFT SIDEBAR + WIDE RIGHT CONTENT PANEL
        ===================================================== */
        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Compact Left Navigation Div */}
            <aside
              className={`${
                mobileMenuOpen ? "block" : "hidden"
              } lg:block w-full lg:w-56 shrink-0 bg-white border border-black/20 rounded-xl p-2.5 lg:sticky lg:top-4`}
            >
              <div className="px-2.5 py-2 mb-1.5 border-b border-black/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#0038a8] block">
                  {currentUser.role === "Administrator"
                    ? "Admin Menu"
                    : "Member Menu"}
                </span>
              </div>

              <nav className="space-y-1">
                {activeNavList.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActivePage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                        isActive
                          ? "bg-[#0038a8] text-white"
                          : "text-black hover:bg-[#15803d]/10 hover:text-[#15803d]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Right Main Content Div (Changes Dynamically When Left Item Clicked) */}
            <section className="flex-1 w-full min-w-0 bg-white border border-black/15 rounded-xl p-4 sm:p-6 space-y-5">
              {/* Current Section Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#0038a8]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#15803d]">
                    {currentUser.role} Workspace
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-[#0038a8]">
                    {activeNavItem?.label}
                  </h2>
                </div>
                <span className="text-[11px] font-semibold px-3 py-1 rounded bg-[#0038a8] text-white">
                  {lang === "en" ? "English" : "Kinyarwanda"}
                </span>
              </div>

              {/* =====================================================
                  2. ADMIN DASHBOARD
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "dashboard" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                      {[
                        {
                          label: "Total Members",
                          value: dashboardStats.totalMembers,
                          border: "border-l-[#0038a8]",
                          text: "text-[#0038a8]",
                        },
                        {
                          label: "Total Normal Savings",
                          value: money(dashboardStats.totalSav),
                          border: "border-l-[#15803d]",
                          text: "text-[#15803d]",
                        },
                        {
                          label: "Total Ingoboka Fund",
                          value: money(dashboardStats.totalIng),
                          border: "border-l-[#0038a8]",
                          text: "text-[#0038a8]",
                        },
                        {
                          label: "Total Penalties",
                          value: money(dashboardStats.totalPen),
                          border: "border-l-[#ff4500]",
                          text: "text-[#ff4500]",
                        },
                        {
                          label: "Active Loans Principal",
                          value: money(dashboardStats.activeLoansPrincipal),
                          border: "border-l-[#0038a8]",
                          text: "text-[#0038a8]",
                        },
                        {
                          label: "Loan Interest Collected",
                          value: money(dashboardStats.totalIntCollected),
                          border: "border-l-[#15803d]",
                          text: "text-[#15803d]",
                        },
                        {
                          label: "Total Expenses",
                          value: money(dashboardStats.totalExp),
                          border: "border-l-[#ff4500]",
                          text: "text-[#ff4500]",
                        },
                        {
                          label: "Available Cash Balance",
                          value: money(dashboardStats.availableCash),
                          border: "border-l-[#15803d]",
                          text: "text-[#15803d]",
                        },
                      ].map((card, i) => (
                        <div
                          key={i}
                          className={`bg-white border border-black/15 border-l-4 ${card.border} rounded-xl p-4`}
                        >
                          <span className="text-[11px] text-black/70 font-semibold">
                            {card.label}
                          </span>
                          <p className={`text-sm font-bold mt-1.5 ${card.text}`}>
                            {card.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                      <div className="xl:col-span-8 bg-white border border-black/15 rounded-xl p-5 space-y-4">
                        <h3 className="text-sm font-bold text-[#0038a8]">
                          Cooperative Fund Overview
                        </h3>
                        <div className="space-y-3.5">
                          {[
                            {
                              label: "Normal Savings (Umugabane + Ubwizigame)",
                              val: dashboardStats.totalSav,
                              color: "bg-[#15803d]",
                            },
                            {
                              label: "Ingoboka Solidarity Fund",
                              val: dashboardStats.totalIng,
                              color: "bg-[#0038a8]",
                            },
                            {
                              label: "Active Loans Principal",
                              val: dashboardStats.activeLoansPrincipal,
                              color: "bg-[#0038a8]",
                            },
                            {
                              label: "Penalties & Interest Collected",
                              val:
                                dashboardStats.totalPen +
                                dashboardStats.totalIntCollected,
                              color: "bg-[#ff4500]",
                            },
                            {
                              label: "Operational Expenses",
                              val: dashboardStats.totalExp,
                              color: "bg-[#ff4500]",
                            },
                          ].map((item, idx) => {
                            const maxVal = Math.max(
                              dashboardStats.totalSav,
                              dashboardStats.activeLoansPrincipal,
                              100000
                            );
                            const pct = Math.min(
                              100,
                              Math.round((item.val / maxVal) * 100)
                            );
                            return (
                              <div key={idx}>
                                <div className="flex justify-between text-xs mb-1">
                                  <span className="font-semibold text-black">
                                    {item.label}
                                  </span>
                                  <span className="font-bold text-black">
                                    {money(item.val)}
                                  </span>
                                </div>
                                <div className="w-full bg-black/10 rounded-full h-2.5 overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className={`${item.color} h-full rounded-full`}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="xl:col-span-4 bg-white border border-black/15 rounded-xl p-5 space-y-2.5">
                        <h3 className="text-sm font-bold text-[#0038a8] mb-2">
                          Quick Actions
                        </h3>
                        <button
                          onClick={() => setActivePage("members")}
                          className="w-full text-left px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#0038a8] font-semibold text-[#0038a8] cursor-pointer"
                        >
                          + Register New Member
                        </button>
                        <button
                          onClick={() => setActivePage("savings")}
                          className="w-full text-left px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#15803d] font-semibold text-[#15803d] cursor-pointer"
                        >
                          + Record Monthly Savings
                        </button>
                        <button
                          onClick={() => setActivePage("ingoboka")}
                          className="w-full text-left px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#0038a8] font-semibold text-[#0038a8] cursor-pointer"
                        >
                          + Record Ingoboka (2,000 RWF)
                        </button>
                        <button
                          onClick={() => setActivePage("loans")}
                          className="w-full text-left px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#ff4500] font-semibold text-[#ff4500] cursor-pointer"
                        >
                          + Loan Applications (
                          {loans.filter((l) => l.status === "PENDING").length}{" "}
                          Pending)
                        </button>
                        <button
                          onClick={() => setActivePage("repayments")}
                          className="w-full text-left px-3.5 py-2.5 rounded-lg border border-black/15 hover:border-[#15803d] font-semibold text-[#15803d] cursor-pointer"
                        >
                          + Record Loan Repayment
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  3. ADMIN MEMBERS PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "members" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Register New Member
                      </h3>
                      <form
                        onSubmit={handleRegisterMember}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Full Names
                            </label>
                            <input
                              type="text"
                              value={newMemberName}
                              onChange={(e) => setNewMemberName(e.target.value)}
                              placeholder="e.g. Habimana Jean"
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Phone Number
                            </label>
                            <input
                              type="text"
                              value={newMemberPhone}
                              onChange={(e) => setNewMemberPhone(e.target.value)}
                              placeholder="e.g. 0788000000"
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Email (Optional)
                            </label>
                            <input
                              type="email"
                              value={newMemberEmail}
                              onChange={(e) => setNewMemberEmail(e.target.value)}
                              placeholder="member@example.com"
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Number of Ubwizigame (0 - 10)
                            </label>
                            <select
                              value={newMemberUbwizigame}
                              onChange={(e) =>
                                setNewMemberUbwizigame(Number(e.target.value))
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              {Array.from({ length: 11 }, (_, i) => (
                                <option key={i} value={i}>
                                  {i}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3 text-xs text-black space-y-1">
                            <div>
                              Mandatory Umugabane:{" "}
                              <strong>10,000 RWF/month</strong> | Each
                              Ubwizigame: <strong>10,000 RWF/month</strong>
                            </div>
                            <div>
                              Ingoboka: <strong>2,000 RWF/month</strong> |
                              Default Member Password: <strong>123</strong>
                            </div>
                            <div className="pt-1 text-[#15803d]">
                              Monthly total contribution:{" "}
                              <strong>
                                {money(
                                  UMUGABANE_VALUE +
                                    newMemberUbwizigame * UBWIZIGAME_VALUE +
                                    INGOBOKA_VALUE
                                )}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="bg-[#0038a8] hover:bg-[#002878] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Register Member
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Edit Member Details &amp; Ubwizigame
                      </h3>
                      <form
                        onSubmit={handleUpdateMember}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Select Member
                            </label>
                            <select
                              value={editMemberId}
                              onChange={(e) =>
                                handleSelectEditMember(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              <option value="">-- Choose Member --</option>
                              {numberedMembers.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.registrationNumber} - {m.fullName}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Full Names
                            </label>
                            <input
                              type="text"
                              value={editMemberName}
                              onChange={(e) => setEditMemberName(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Phone Number
                            </label>
                            <input
                              type="text"
                              value={editMemberPhone}
                              onChange={(e) =>
                                setEditMemberPhone(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Email Address
                            </label>
                            <input
                              type="email"
                              value={editMemberEmail}
                              onChange={(e) =>
                                setEditMemberEmail(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Number of Ubwizigame (0 - 10)
                            </label>
                            <select
                              value={editMemberUbwizigame}
                              onChange={(e) =>
                                setEditMemberUbwizigame(Number(e.target.value))
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              {Array.from({ length: 11 }, (_, i) => (
                                <option key={i} value={i}>
                                  {i}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="border border-black/15 border-l-4 border-l-[#15803d] rounded-lg p-3 text-xs text-black space-y-1">
                            <div>
                              Umugabane: <strong>10,000 RWF/month</strong> |
                              Each Ubwizigame: <strong>10,000 RWF/month</strong>
                            </div>
                            <div>
                              Ingoboka: <strong>2,000 RWF/month</strong> |
                              Maximum: <strong>11 shares</strong>
                            </div>
                            <div className="pt-1 text-[#15803d]">
                              Monthly total contribution:{" "}
                              <strong>
                                {money(
                                  UMUGABANE_VALUE +
                                    editMemberUbwizigame * UBWIZIGAME_VALUE +
                                    INGOBOKA_VALUE
                                )}
                              </strong>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Update Member
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h3 className="text-sm font-bold text-[#0038a8]">
                          Registered Members
                        </h3>
                        <div className="relative w-full sm:w-64">
                          <Search className="w-3.5 h-3.5 text-black/50 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={memberSearch}
                            onChange={(e) => setMemberSearch(e.target.value)}
                            placeholder="Search ID, name or phone..."
                            className="w-full pl-8 pr-3 py-1.5 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Reg No.</th>
                              <th className="py-2.5 px-3">Full Names</th>
                              <th className="py-2.5 px-3">Phone</th>
                              <th className="py-2.5 px-3">Umugabane</th>
                              <th className="py-2.5 px-3">Ubwizigame</th>
                              <th className="py-2.5 px-3">Total Shares</th>
                              <th className="py-2.5 px-3">Monthly Saving</th>
                              <th className="py-2.5 px-3">Ingoboka</th>
                              <th className="py-2.5 px-3">12-Mo Limit</th>
                              <th className="py-2.5 px-3">Total Saving</th>
                              <th className="py-2.5 px-3">Penalties</th>
                              <th className="py-2.5 px-3">Outstanding Loan</th>
                              <th className="py-2.5 px-3">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {numberedMembers
                              .filter((m) => {
                                const q = memberSearch.toLowerCase();
                                return (
                                  m.registrationNumber
                                    .toLowerCase()
                                    .includes(q) ||
                                  m.fullName.toLowerCase().includes(q) ||
                                  m.phone.toLowerCase().includes(q)
                                );
                              })
                              .map((m) => (
                                <tr key={m.id} className="hover:bg-black/5">
                                  <td className="py-2 px-3 font-medium">
                                    {m.registrationNumber}
                                  </td>
                                  <td className="py-2 px-3 font-semibold">
                                    {m.fullName}
                                  </td>
                                  <td className="py-2 px-3">{m.phone}</td>
                                  <td className="py-2 px-3">
                                    {m.umugabane || 1}
                                  </td>
                                  <td className="py-2 px-3">
                                    {m.ubwizigame || 0}
                                  </td>
                                  <td className="py-2 px-3 font-semibold">
                                    {totalShares(m)}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(monthlySaving(m))}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(INGOBOKA_VALUE)}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(twelveMonthSaving(m))}
                                  </td>
                                  <td className="py-2 px-3 text-[#15803d] font-semibold">
                                    {money(memberSavingsTotal(m.id))}
                                  </td>
                                  <td className="py-2 px-3 text-[#ff4500] font-semibold">
                                    {money(memberPenaltiesTotal(m.id))}
                                  </td>
                                  <td className="py-2 px-3 text-[#ff4500] font-semibold">
                                    {money(memberLoansTotal(m.id))}
                                  </td>
                                  <td className="py-2 px-3 space-x-1">
                                    <button
                                      onClick={() => handleSelectEditMember(m.id)}
                                      className="bg-[#0038a8] hover:bg-[#002878] text-white px-2 py-1 rounded text-[11px] font-medium cursor-pointer"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => handleDeleteMember(m.id)}
                                      className="bg-[#ff4500] hover:bg-[#d93b00] text-white px-2 py-1 rounded text-[11px] font-medium cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                    <button
                                      onClick={() => printMemberStatement(m.id)}
                                      className="bg-[#15803d] hover:bg-[#166534] text-white px-2 py-1 rounded text-[11px] font-medium cursor-pointer"
                                    >
                                      Statement
                                    </button>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  4. ADMIN SAVINGS PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "savings" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Monthly Savings Contribution
                      </h3>
                      <form
                        onSubmit={handleRecordSaving}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Member
                            </label>
                            <select
                              value={savingMemberId}
                              onChange={(e) =>
                                setSavingMemberId(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              <option value="">Select Member</option>
                              {numberedMembers.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.registrationNumber} - {m.fullName}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Payment Month
                            </label>
                            <input
                              type="month"
                              value={savingMonth}
                              onChange={(e) => setSavingMonth(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Payment Date
                            </label>
                            <input
                              type="date"
                              value={savingDate}
                              onChange={(e) => setSavingDate(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3.5 text-xs text-black leading-relaxed">
                            Umugabane and Ubwizigame are recorded as normal
                            savings.
                            <br />
                            <strong>Ingoboka is NOT included here.</strong> It
                            is recorded separately under the Ingoboka menu.
                          </div>
                          <div className="border border-black/15 border-l-4 border-l-[#ff4500] rounded-lg p-3.5 text-xs text-black leading-relaxed">
                            Payments after the 10th receive a{" "}
                            <strong className="text-[#ff4500]">
                              20% penalty
                            </strong>
                            . The penalty is recorded separately and does not
                            increase loan eligibility.
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Record Savings
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <h3 className="text-sm font-bold text-[#0038a8]">
                          Contribution History
                        </h3>
                        <div className="relative w-full sm:w-64">
                          <Search className="w-3.5 h-3.5 text-black/50 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            value={savingSearch}
                            onChange={(e) => setSavingSearch(e.target.value)}
                            placeholder="Search member or month..."
                            className="w-full pl-8 pr-3 py-1.5 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Member</th>
                              <th className="py-2.5 px-3">Month</th>
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3">Umugabane</th>
                              <th className="py-2.5 px-3">Ubwizigame</th>
                              <th className="py-2.5 px-3">Normal Saving</th>
                              <th className="py-2.5 px-3">Penalty</th>
                              <th className="py-2.5 px-3">Total Received</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3">Receipt</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {savings
                              .filter((s) => {
                                const m = memberById(s.memberId);
                                if (!m) return false;
                                const q = savingSearch.toLowerCase();
                                return (
                                  m.fullName.toLowerCase().includes(q) ||
                                  s.month.includes(q) ||
                                  m.registrationNumber
                                    .toLowerCase()
                                    .includes(q)
                                );
                              })
                              .map((s) => {
                                const m = memberById(s.memberId);
                                const late = Number(s.penalty) > 0;
                                return (
                                  <tr key={s.id} className="hover:bg-black/5">
                                    <td className="py-2 px-3 font-semibold">
                                      {m?.fullName}
                                    </td>
                                    <td className="py-2 px-3">{s.month}</td>
                                    <td className="py-2 px-3">
                                      {s.paymentDate}
                                    </td>
                                    <td className="py-2 px-3">{s.umugabane}</td>
                                    <td className="py-2 px-3">
                                      {s.ubwizigame}
                                    </td>
                                    <td className="py-2 px-3">
                                      {money(s.normalSaving)}
                                    </td>
                                    <td className="py-2 px-3 text-[#ff4500] font-semibold">
                                      {money(s.penalty)}
                                    </td>
                                    <td className="py-2 px-3 font-bold">
                                      {money(s.totalReceived)}
                                    </td>
                                    <td className="py-2 px-3">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white ${
                                          late ? "bg-[#ff4500]" : "bg-[#15803d]"
                                        }`}
                                      >
                                        {late ? "Late" : "On Time"}
                                      </span>
                                    </td>
                                    <td className="py-2 px-3">
                                      <button
                                        onClick={() => printReceipt(s)}
                                        className="bg-[#0038a8] hover:bg-[#002878] text-white px-2.5 py-1 rounded text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Printer className="w-3 h-3" />
                                        <span>Receipt</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  5. ADMIN INGOBOKA PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "ingoboka" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-2">
                        Ingoboka Contribution
                      </h3>
                      <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3 text-xs text-black mb-4">
                        <strong>Ingoboka = 2,000 RWF per member per month.</strong>{" "}
                        Ingoboka is a separate fund from Umugabane,
                        Ubwizigame, and penalties.
                      </div>

                      <form
                        onSubmit={handleRecordIngoboka}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Member
                            </label>
                            <select
                              value={ingobokaMemberId}
                              onChange={(e) =>
                                setIngobokaMemberId(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              <option value="">Select Member</option>
                              {numberedMembers.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.registrationNumber} - {m.fullName}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Month
                            </label>
                            <input
                              type="month"
                              value={ingobokaMonth}
                              onChange={(e) =>
                                setIngobokaMonth(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Payment Date
                            </label>
                            <input
                              type="date"
                              value={ingobokaDate}
                              onChange={(e) => setIngobokaDate(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Ingoboka Amount (RWF)
                            </label>
                            <input
                              type="number"
                              min={2000}
                              value={ingobokaAmount}
                              onChange={(e) =>
                                setIngobokaAmount(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div className="border border-black/15 border-l-4 border-l-[#15803d] rounded-lg p-3.5 text-xs text-black">
                            Standard Ingoboka contribution:{" "}
                            <strong>2,000 RWF</strong>. Amounts below 2,000 RWF
                            are blocked.
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Record Ingoboka
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Ingoboka History
                      </h3>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Member</th>
                              <th className="py-2.5 px-3">Month</th>
                              <th className="py-2.5 px-3">Payment Date</th>
                              <th className="py-2.5 px-3">Expected</th>
                              <th className="py-2.5 px-3">Amount Paid</th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {ingoboka.map((i) => {
                              const m = memberById(i.memberId);
                              const paid = Number(i.amount) >= INGOBOKA_VALUE;
                              return (
                                <tr key={i.id} className="hover:bg-black/5">
                                  <td className="py-2 px-3 font-semibold">
                                    {m?.fullName || "Unknown"}
                                  </td>
                                  <td className="py-2 px-3">{i.month}</td>
                                  <td className="py-2 px-3">{i.paymentDate}</td>
                                  <td className="py-2 px-3">
                                    {money(INGOBOKA_VALUE)}
                                  </td>
                                  <td className="py-2 px-3 font-semibold">
                                    {money(i.amount)}
                                  </td>
                                  <td className="py-2 px-3">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white ${
                                        paid ? "bg-[#15803d]" : "bg-[#ff4500]"
                                      }`}
                                    >
                                      {paid ? "Paid" : "Partial"}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  6. ADMIN LOANS PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "loans" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Loan Application
                      </h3>
                      <form
                        onSubmit={handleApplyLoan}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Member
                            </label>
                            <select
                              value={loanMemberId}
                              onChange={(e) => setLoanMemberId(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              <option value="">Select Member</option>
                              {numberedMembers.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.registrationNumber} - {m.fullName}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Loan Amount (RWF)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={loanAmount}
                              onChange={(e) => setLoanAmount(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Loan Period (Months)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={loanMonths}
                              onChange={(e) => setLoanMonths(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Loan Purpose
                            </label>
                            <textarea
                              rows={2}
                              value={loanPurpose}
                              onChange={(e) => setLoanPurpose(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3.5 space-y-1.5 text-xs text-black">
                            <div>
                              12-month saving limit:{" "}
                              <strong>{money(calcLimit)}</strong>
                            </div>
                            <div>
                              Existing outstanding loan:{" "}
                              <strong>{money(calcExisting)}</strong>
                            </div>
                            <div>
                              Available loan capacity:{" "}
                              <strong className="text-[#15803d]">
                                {money(calcAvailable)}
                              </strong>
                            </div>
                            <div>
                              First-month interest (2%):{" "}
                              <strong>{money(calcFirstMonthInterest)}</strong>
                            </div>
                            <div>
                              First-month estimate:{" "}
                              <strong>
                                {money(
                                  (Number(loanAmount) || 0) +
                                    calcFirstMonthInterest
                                )}
                              </strong>
                            </div>
                          </div>
                          <div className="border border-black/15 border-l-4 border-l-[#ff4500] rounded-lg p-3.5 text-xs text-black">
                            Loan limit is based on 12-month Umugabane +
                            Ubwizigame savings.{" "}
                            <strong>
                              Ingoboka and penalties are not added to the loan
                              limit.
                            </strong>
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="bg-[#ff4500] hover:bg-[#d93b00] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Submit Loan Application
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Loan Applications
                      </h3>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Member</th>
                              <th className="py-2.5 px-3">Principal</th>
                              <th className="py-2.5 px-3">Months</th>
                              <th className="py-2.5 px-3">Rate</th>
                              <th className="py-2.5 px-3">
                                Accrued Interest Due
                              </th>
                              <th className="py-2.5 px-3">
                                Total Current Balance
                              </th>
                              <th className="py-2.5 px-3">Purpose</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {loans.map((loan) => {
                              const m = memberById(loan.memberId);
                              return (
                                <tr key={loan.id} className="hover:bg-black/5">
                                  <td className="py-2 px-3 font-semibold">
                                    {m?.fullName || "Unknown"}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(loan.principal)}
                                  </td>
                                  <td className="py-2 px-3">
                                    {loan.months || "Flexible"}
                                  </td>
                                  <td className="py-2 px-3">
                                    {(
                                      Number(loan.rate || LOAN_RATE) * 100
                                    ).toFixed(1)}
                                    % / mo
                                  </td>
                                  <td className="py-2 px-3 text-[#ff4500] font-semibold">
                                    {money(loanInterestDue(loan))}
                                  </td>
                                  <td className="py-2 px-3 font-bold">
                                    {money(
                                      loanPrincipalBalance(loan) +
                                        loanInterestDue(loan)
                                    )}
                                  </td>
                                  <td className="py-2 px-3 max-w-xs truncate">
                                    {loan.purpose || "-"}
                                  </td>
                                  <td className="py-2 px-3">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white ${
                                        loan.status === "APPROVED" ||
                                        loan.status === "PAID"
                                          ? "bg-[#15803d]"
                                          : loan.status === "PENDING"
                                          ? "bg-[#0038a8]"
                                          : "bg-[#ff4500]"
                                      }`}
                                    >
                                      {loan.status}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 space-x-1">
                                    {loan.status === "PENDING" && (
                                      <>
                                        <button
                                          onClick={() =>
                                            handleApproveLoan(loan.id)
                                          }
                                          className="bg-[#15803d] hover:bg-[#166534] text-white px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          onClick={() =>
                                            handleRejectLoan(loan.id)
                                          }
                                          className="bg-[#ff4500] hover:bg-[#d93b00] text-white px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  7. ADMIN REPAYMENTS PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "repayments" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Loan Repayment – Capital and Interest Separately
                      </h3>

                      <form onSubmit={handleMakeRepayment} className="space-y-3">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Active Loan
                          </label>
                          <select
                            value={repaymentLoanId}
                            onChange={(e) => setRepaymentLoanId(e.target.value)}
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          >
                            <option value="">Select Loan</option>
                            {loans
                              .filter((l) => l.status === "APPROVED")
                              .map((l) => {
                                const m = memberById(l.memberId);
                                const p = loanPrincipalBalance(l);
                                const i = loanInterestDue(l);
                                if (p <= 0 && i <= 0) return null;
                                return (
                                  <option key={l.id} value={l.id}>
                                    {m?.registrationNumber} ({m?.fullName}) –
                                    Capital {money(p)}; Interest due {money(i)}
                                  </option>
                                );
                              })}
                          </select>
                        </div>

                        {selectedRepaymentLoan && (
                          <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-black">
                            <div>
                              <span className="text-black/60 block">
                                Outstanding Capital:
                              </span>
                              <strong>
                                {money(
                                  loanPrincipalBalance(selectedRepaymentLoan)
                                )}
                              </strong>
                            </div>
                            <div>
                              <span className="text-black/60 block">
                                Accrued Interest Due:
                              </span>
                              <strong className="text-[#ff4500]">
                                {money(loanInterestDue(selectedRepaymentLoan))}
                              </strong>
                            </div>
                            <div>
                              <span className="text-black/60 block">
                                Monthly Interest (2%):
                              </span>
                              <strong>
                                {money(
                                  monthlyInterestOnBalance(
                                    selectedRepaymentLoan
                                  )
                                )}
                              </strong>
                            </div>
                            <div>
                              <span className="text-black/60 block">
                                Total Current Balance:
                              </span>
                              <strong className="text-[#0038a8]">
                                {money(
                                  loanPrincipalBalance(selectedRepaymentLoan) +
                                    loanInterestDue(selectedRepaymentLoan)
                                )}
                              </strong>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Principal / Capital Installment (RWF)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={repaymentPrincipal}
                              onChange={(e) =>
                                setRepaymentPrincipal(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Interest Installment (RWF)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              value={repaymentInterest}
                              onChange={(e) =>
                                setRepaymentInterest(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Payment Date
                            </label>
                            <input
                              type="date"
                              value={repaymentDate}
                              onChange={(e) => setRepaymentDate(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <p className="text-[11px] text-black/70">
                          Record capital and interest paid separately on each
                          date. Interest is calculated monthly at 2% on
                          outstanding principal.
                        </p>

                        <button
                          type="submit"
                          className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                        >
                          Record Separate Repayment
                        </button>
                      </form>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Loan Balances and Repayment Summary
                      </h3>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Member</th>
                              <th className="py-2.5 px-3">Original Principal</th>
                              <th className="py-2.5 px-3">Principal Paid</th>
                              <th className="py-2.5 px-3">Principal Balance</th>
                              <th className="py-2.5 px-3">Interest Accrued</th>
                              <th className="py-2.5 px-3">Interest Paid</th>
                              <th className="py-2.5 px-3">Interest Due</th>
                              <th className="py-2.5 px-3">
                                Monthly Interest Now
                              </th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {loans
                              .filter(
                                (l) =>
                                  l.status === "APPROVED" || l.status === "PAID"
                              )
                              .map((l) => {
                                const m = memberById(l.memberId);
                                const pp = loanPrincipalPaid(l.id);
                                const pb = loanPrincipalBalance(l);
                                const ia = loanInterestAccrued(l);
                                const ip = repaymentInterestPaid(l.id);
                                const id = loanInterestDue(l);
                                const monthly = monthlyInterestOnBalance(l);
                                const isPaid = pb <= 0.001 && id <= 0.001;
                                return (
                                  <tr key={l.id} className="hover:bg-black/5">
                                    <td className="py-2 px-3 font-semibold">
                                      {m?.fullName || "Unknown"}
                                    </td>
                                    <td className="py-2 px-3">
                                      {money(l.principal)}
                                    </td>
                                    <td className="py-2 px-3 text-[#15803d]">
                                      {money(pp)}
                                    </td>
                                    <td className="py-2 px-3 font-semibold">
                                      {money(pb)}
                                    </td>
                                    <td className="py-2 px-3">{money(ia)}</td>
                                    <td className="py-2 px-3 text-[#15803d]">
                                      {money(ip)}
                                    </td>
                                    <td className="py-2 px-3 text-[#ff4500] font-semibold">
                                      {money(id)}
                                    </td>
                                    <td className="py-2 px-3">
                                      {money(monthly)}
                                    </td>
                                    <td className="py-2 px-3">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white ${
                                          isPaid
                                            ? "bg-[#15803d]"
                                            : "bg-[#ff4500]"
                                        }`}
                                      >
                                        {isPaid ? "PAID" : "ACTIVE"}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Individual Repayment Transactions
                      </h3>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3">Member</th>
                              <th className="py-2.5 px-3">Reg No.</th>
                              <th className="py-2.5 px-3">Capital Paid</th>
                              <th className="py-2.5 px-3">Interest Paid</th>
                              <th className="py-2.5 px-3">Total Paid</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {[...repayments]
                              .sort((a, b) => dbaDate(b.date) - dbaDate(a.date))
                              .map((r) => {
                                const l = loans.find(
                                  (x) => Number(x.id) === Number(r.loanId)
                                );
                                const m = l && memberById(l.memberId);
                                const cap = Number(
                                  r.principalPaid ?? r.amount ?? 0
                                );
                                const int = Number(r.interestPaid || 0);
                                return (
                                  <tr key={r.id} className="hover:bg-black/5">
                                    <td className="py-2 px-3">
                                      {dbaDate(r.date).toLocaleDateString()}
                                    </td>
                                    <td className="py-2 px-3 font-semibold">
                                      {m?.fullName || "Unknown"}
                                    </td>
                                    <td className="py-2 px-3">
                                      {m?.registrationNumber || "-"}
                                    </td>
                                    <td className="py-2 px-3">{money(cap)}</td>
                                    <td className="py-2 px-3">{money(int)}</td>
                                    <td className="py-2 px-3 font-bold">
                                      {money(cap + int)}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  8. ADMIN EXPENSES PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "expenses" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-2">
                        Expenses Management
                      </h3>
                      <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3 text-xs text-black mb-4">
                        All expenses are recorded separately from member
                        savings, Ingoboka and penalties. Categories:{" "}
                        <strong>
                          Guhemba, Gutwerera, Gutabara, Bank charges.
                        </strong>
                      </div>

                      <form
                        onSubmit={handleRecordExpense}
                        className="grid grid-cols-1 md:grid-cols-2 gap-4"
                      >
                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Expense Category
                            </label>
                            <select
                              value={expenseCategory}
                              onChange={(e) =>
                                setExpenseCategory(e.target.value)
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            >
                              <option value="Guhemba">Guhemba</option>
                              <option value="Gutwerera">Gutwerera</option>
                              <option value="Gutabara">Gutabara</option>
                              <option value="Bank charges">Bank charges</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Amount (RWF)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={expenseAmount}
                              onChange={(e) => setExpenseAmount(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Date
                            </label>
                            <input
                              type="date"
                              value={expenseDate}
                              onChange={(e) => setExpenseDate(e.target.value)}
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Description / Reason
                            </label>
                            <textarea
                              rows={3}
                              value={expenseDescription}
                              onChange={(e) =>
                                setExpenseDescription(e.target.value)
                              }
                              placeholder="Explain the expense..."
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div className="border border-black/15 border-l-4 border-l-[#ff4500] rounded-lg p-3 text-xs text-black">
                            <strong>Accounting rule:</strong> Expenses reduce the
                            available tontine fund but do not reduce a
                            member&apos;s recorded savings.
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <button
                            type="submit"
                            className="bg-[#ff4500] hover:bg-[#d93b00] text-white font-semibold px-4 py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Record Expense
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                      <div className="xl:col-span-8 bg-white border border-black/15 rounded-xl p-5">
                        <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                          Expense History
                        </h3>
                        <div className="overflow-x-auto border border-black/15 rounded-lg">
                          <table className="w-full text-left border-collapse whitespace-nowrap">
                            <thead>
                              <tr className="bg-[#0038a8] text-white text-[11px]">
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Category</th>
                                <th className="py-2.5 px-3">Description</th>
                                <th className="py-2.5 px-3">Amount</th>
                                <th className="py-2.5 px-3">Recorded By</th>
                                <th className="py-2.5 px-3">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-black/10">
                              {expenses.map((e) => (
                                <tr key={e.id} className="hover:bg-black/5">
                                  <td className="py-2 px-3">{e.date}</td>
                                  <td className="py-2 px-3 font-semibold">
                                    {e.category}
                                  </td>
                                  <td className="py-2 px-3">
                                    {e.description || "-"}
                                  </td>
                                  <td className="py-2 px-3 text-[#ff4500] font-semibold">
                                    {money(e.amount)}
                                  </td>
                                  <td className="py-2 px-3">{e.recordedBy}</td>
                                  <td className="py-2 px-3">
                                    <button
                                      onClick={() => handleDeleteExpense(e.id)}
                                      className="bg-[#ff4500] hover:bg-[#d93b00] text-white px-2.5 py-1 rounded text-[11px] cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="xl:col-span-4 bg-white border border-black/15 rounded-xl p-5">
                        <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                          Expense Summary
                        </h3>
                        <table className="w-full text-left border-collapse">
                          <tbody className="divide-y divide-black/10">
                            {[
                              "Guhemba",
                              "Gutwerera",
                              "Gutabara",
                              "Bank charges",
                            ].map((cat) => (
                              <tr key={cat}>
                                <td className="py-2 text-black/80">{cat}</td>
                                <td className="py-2 font-semibold text-right">
                                  {money(
                                    expenses
                                      .filter((e) => e.category === cat)
                                      .reduce(
                                        (a, e) => a + Number(e.amount || 0),
                                        0
                                      )
                                  )}
                                </td>
                              </tr>
                            ))}
                            <tr className="border-t-2 border-black/20">
                              <td className="py-2.5 font-bold text-[#ff4500]">
                                Total Expenses
                              </td>
                              <td className="py-2.5 font-bold text-right text-[#ff4500]">
                                {money(dashboardStats.totalExp)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  9. ADMIN REPORTS PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "reports" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Financial Reports
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Report Type
                          </label>
                          <select
                            value={reportType}
                            onChange={(e) => setReportType(e.target.value)}
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          >
                            <option value="monthly">Monthly Report</option>
                            <option value="annual">
                              Annual Financial Report
                            </option>
                            <option value="members">Member Report</option>
                            <option value="loans">Loan Report</option>
                            <option value="penalties">Penalty Report</option>
                            <option value="ingoboka">Ingoboka Report</option>
                            <option value="expenses">Expense Report</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Year
                          </label>
                          <input
                            type="number"
                            value={reportYear}
                            onChange={(e) => setReportYear(e.target.value)}
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              setGeneratedReport({
                                type: reportType,
                                year: String(reportYear),
                              })
                            }
                            className="bg-[#0038a8] hover:bg-[#002878] text-white font-semibold px-3.5 py-2 rounded-lg text-xs cursor-pointer"
                          >
                            Generate Report
                          </button>
                          <button
                            onClick={exportCsvDatabase}
                            className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-3.5 py-2 rounded-lg text-xs cursor-pointer"
                          >
                            Export CSV
                          </button>
                        </div>
                      </div>
                    </div>

                    {generatedReport && (
                      <div className="bg-white border border-black/15 rounded-xl p-5">
                        {generatedReport.type === "monthly" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-3">
                              Monthly Financial Report — {generatedReport.year}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              {Array.from({ length: 12 }, (_, i) => {
                                const key = `${generatedReport.year}-${String(
                                  i + 1
                                ).padStart(2, "0")}`;
                                const sav = savings
                                  .filter((s) => s.month === key)
                                  .reduce(
                                    (a, s) => a + Number(s.normalSaving || 0),
                                    0
                                  );
                                const ing = ingoboka
                                  .filter((x) => x.month === key)
                                  .reduce(
                                    (a, x) => a + Number(x.amount || 0),
                                    0
                                  );
                                const pen = savings
                                  .filter((s) => s.month === key)
                                  .reduce(
                                    (a, s) => a + Number(s.penalty || 0),
                                    0
                                  );
                                const exp = expenses
                                  .filter((e) => e.date.startsWith(key))
                                  .reduce(
                                    (a, e) => a + Number(e.amount || 0),
                                    0
                                  );
                                return (
                                  <div
                                    key={key}
                                    className="border border-black/15 rounded-lg p-3.5 space-y-1"
                                  >
                                    <div className="font-bold text-[#0038a8]">
                                      {key}
                                    </div>
                                    <div className="text-[#15803d]">
                                      Savings: {money(sav)}
                                    </div>
                                    <div>Ingoboka: {money(ing)}</div>
                                    <div className="text-[#ff4500]">
                                      Penalties: {money(pen)}
                                    </div>
                                    <div className="text-[#ff4500]">
                                      Expenses: {money(exp)}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}

                        {generatedReport.type === "annual" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-3">
                              Annual Financial Report — {generatedReport.year}
                            </h4>
                            <table className="w-full max-w-lg text-left border-collapse border border-black/15">
                              <tbody className="divide-y divide-black/10">
                                <tr>
                                  <td className="p-2.5">Total Savings</td>
                                  <td className="p-2.5 font-semibold text-[#15803d]">
                                    {money(
                                      savings
                                        .filter((s) =>
                                          s.month.startsWith(
                                            generatedReport.year
                                          )
                                        )
                                        .reduce(
                                          (a, s) =>
                                            a + Number(s.normalSaving || 0),
                                          0
                                        )
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="p-2.5">Total Ingoboka</td>
                                  <td className="p-2.5 font-semibold">
                                    {money(
                                      ingoboka
                                        .filter((i) =>
                                          i.month.startsWith(
                                            generatedReport.year
                                          )
                                        )
                                        .reduce(
                                          (a, i) => a + Number(i.amount || 0),
                                          0
                                        )
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="p-2.5">Total Penalties</td>
                                  <td className="p-2.5 font-semibold text-[#ff4500]">
                                    {money(
                                      savings
                                        .filter((s) =>
                                          s.month.startsWith(
                                            generatedReport.year
                                          )
                                        )
                                        .reduce(
                                          (a, s) => a + Number(s.penalty || 0),
                                          0
                                        )
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="p-2.5">Loans Issued</td>
                                  <td className="p-2.5 font-semibold">
                                    {money(
                                      loans
                                        .filter(
                                          (l) =>
                                            l.applicationDate &&
                                            l.applicationDate.startsWith(
                                              generatedReport.year
                                            )
                                        )
                                        .reduce(
                                          (a, l) =>
                                            a + Number(l.principal || 0),
                                          0
                                        )
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="p-2.5">Total Expenses</td>
                                  <td className="p-2.5 font-semibold text-[#ff4500]">
                                    {money(
                                      expenses
                                        .filter((e) =>
                                          e.date.startsWith(
                                            generatedReport.year
                                          )
                                        )
                                        .reduce(
                                          (a, e) => a + Number(e.amount || 0),
                                          0
                                        )
                                    )}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </>
                        )}

                        {generatedReport.type === "members" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-3">
                              Member Report
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {numberedMembers.map((m) => (
                                <div
                                  key={m.id}
                                  className="border border-black/15 rounded-lg p-3.5 space-y-1"
                                >
                                  <div className="font-bold text-[#0038a8]">
                                    {m.fullName}
                                  </div>
                                  <div className="text-black/70">
                                    {m.registrationNumber} • {m.phone}
                                  </div>
                                  <div>
                                    Umugabane: 1 | Ubwizigame: {m.ubwizigame}
                                  </div>
                                  <div className="text-[#15803d]">
                                    Savings: {money(memberSavingsTotal(m.id))}
                                  </div>
                                  <div>
                                    Ingoboka: {money(memberIngobokaTotal(m.id))}
                                  </div>
                                  <div className="text-[#ff4500]">
                                    Penalties:{" "}
                                    {money(memberPenaltiesTotal(m.id))}
                                  </div>
                                  <div className="font-semibold text-[#ff4500]">
                                    Outstanding Loan:{" "}
                                    {money(memberLoansTotal(m.id))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}

                        {generatedReport.type === "loans" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-3">
                              Loan Report
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {loans.map((l) => {
                                const m = memberById(l.memberId);
                                return (
                                  <div
                                    key={l.id}
                                    className="border border-black/15 rounded-lg p-3.5 space-y-1"
                                  >
                                    <div className="font-bold text-[#0038a8]">
                                      {m?.fullName}
                                    </div>
                                    <div>Principal: {money(l.principal)}</div>
                                    <div className="text-[#ff4500]">
                                      Accrued Interest Due:{" "}
                                      {money(loanInterestDue(l))}
                                    </div>
                                    <div>
                                      Balance:{" "}
                                      {money(
                                        loanPrincipalBalance(l) +
                                          loanInterestDue(l)
                                      )}
                                    </div>
                                    <div>Status: {l.status}</div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}

                        {generatedReport.type === "penalties" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-2">
                              Penalty Report — Total:{" "}
                              {money(dashboardStats.totalPen)}
                            </h4>
                            <table className="w-full text-left border-collapse border border-black/15">
                              <thead>
                                <tr className="bg-[#0038a8] text-white text-[11px]">
                                  <th className="p-2.5">Member</th>
                                  <th className="p-2.5">Month</th>
                                  <th className="p-2.5">Date</th>
                                  <th className="p-2.5">Saving</th>
                                  <th className="p-2.5">Penalty</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-black/10">
                                {savings
                                  .filter((s) => Number(s.penalty) > 0)
                                  .map((s) => (
                                    <tr key={s.id}>
                                      <td className="p-2.5">
                                        {memberById(s.memberId)?.fullName}
                                      </td>
                                      <td className="p-2.5">{s.month}</td>
                                      <td className="p-2.5">
                                        {s.paymentDate}
                                      </td>
                                      <td className="p-2.5">
                                        {money(s.normalSaving)}
                                      </td>
                                      <td className="p-2.5 font-bold text-[#ff4500]">
                                        {money(s.penalty)}
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </>
                        )}

                        {generatedReport.type === "ingoboka" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-2">
                              Ingoboka Report — Total:{" "}
                              {money(dashboardStats.totalIng)}
                            </h4>
                            <table className="w-full text-left border-collapse border border-black/15">
                              <thead>
                                <tr className="bg-[#0038a8] text-white text-[11px]">
                                  <th className="p-2.5">Member</th>
                                  <th className="p-2.5">Month</th>
                                  <th className="p-2.5">Date</th>
                                  <th className="p-2.5">Amount</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-black/10">
                                {ingoboka.map((i) => (
                                  <tr key={i.id}>
                                    <td className="p-2.5">
                                      {memberById(i.memberId)?.fullName}
                                    </td>
                                    <td className="p-2.5">{i.month}</td>
                                    <td className="p-2.5">{i.paymentDate}</td>
                                    <td className="p-2.5 font-semibold">
                                      {money(i.amount)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </>
                        )}

                        {generatedReport.type === "expenses" && (
                          <>
                            <h4 className="text-sm font-bold text-[#0038a8] mb-2">
                              Expense Report
                            </h4>
                            <table className="w-full max-w-md text-left border-collapse border border-black/15">
                              <thead>
                                <tr className="bg-[#0038a8] text-white text-[11px]">
                                  <th className="p-2.5">Category</th>
                                  <th className="p-2.5">Amount</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-black/10">
                                {[
                                  "Guhemba",
                                  "Gutwerera",
                                  "Gutabara",
                                  "Bank charges",
                                ].map((cat) => (
                                  <tr key={cat}>
                                    <td className="p-2.5">{cat}</td>
                                    <td className="p-2.5 font-semibold">
                                      {money(
                                        expenses
                                          .filter((e) => e.category === cat)
                                          .reduce(
                                            (a, e) => a + Number(e.amount || 0),
                                            0
                                          )
                                      )}
                                    </td>
                                  </tr>
                                ))}
                                <tr className="font-bold text-[#ff4500]">
                                  <td className="p-2.5">Total</td>
                                  <td className="p-2.5">
                                    {money(dashboardStats.totalExp)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}

              {/* =====================================================
                  10. ADMIN DATABASE PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "database" && (
                  <div className="space-y-5">
                    <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3.5 text-xs text-black">
                      Records are stored persistently in browser localStorage.
                      Always maintain regular JSON or CSV backups.
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={exportCsvDatabase}
                        className="bg-[#0038a8] hover:bg-[#002878] text-white font-semibold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Export Complete Excel / CSV</span>
                      </button>

                      <button
                        onClick={backupDatabase}
                        className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Backup Database (.JSON)</span>
                      </button>

                      <button
                        onClick={emailReport}
                        className="bg-[#0038a8] hover:bg-[#002878] text-white font-semibold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Prepare Email Report</span>
                      </button>

                      <button
                        onClick={clearDatabase}
                        className="bg-[#ff4500] hover:bg-[#d93b00] text-white font-semibold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Reset All Database</span>
                      </button>
                    </div>

                    <div className="border-t border-black/10 pt-4 max-w-md">
                      <label className="block text-[11px] font-bold text-black mb-1.5">
                        Restore Backup (.JSON file)
                      </label>
                      <input
                        type="file"
                        accept=".json"
                        onChange={restoreDatabase}
                        className="w-full text-xs text-black file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#0038a8] file:text-white hover:file:bg-[#002878]"
                      />
                    </div>

                    <div className="border border-black/15 border-l-4 border-l-[#ff4500] rounded-lg p-3.5 text-black text-[11px]">
                      <strong>Treasurer Email:</strong> lendat2006@gmail.com —
                      Preparing an email report exports the spreadsheet and opens
                      your default email client.
                    </div>
                  </div>
                )}

              {/* =====================================================
                  11. ADMIN USERS PAGE
              ===================================================== */}
              {currentUser?.role === "Administrator" &&
                activePage === "users" && (
                  <div className="space-y-6">
                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-3">
                        Administrator Accounts
                      </h3>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Username</th>
                              <th className="py-2.5 px-3">Role</th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {adminUsers.map((u) => (
                              <tr key={u.id}>
                                <td className="py-2 px-3 font-semibold">
                                  {u.username}
                                </td>
                                <td className="py-2 px-3">{u.role}</td>
                                <td className="py-2 px-3">
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#15803d] text-white">
                                    Active
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-5">
                      <h3 className="text-sm font-bold text-[#0038a8] mb-1">
                        Member Platform Login Accounts
                      </h3>
                      <p className="text-[11px] text-black/70 mb-3">
                        Use Generate New Password when a member forgets their
                        password.
                      </p>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Account ID</th>
                              <th className="py-2.5 px-3">Full Names</th>
                              <th className="py-2.5 px-3">Phone</th>
                              <th className="py-2.5 px-3">Current Password</th>
                              <th className="py-2.5 px-3">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {numberedMembers.map((m) => (
                              <tr key={m.id} className="hover:bg-black/5">
                                <td className="py-2 px-3 font-medium">
                                  {m.registrationNumber}
                                </td>
                                <td className="py-2 px-3 font-semibold">
                                  {m.fullName}
                                </td>
                                <td className="py-2 px-3">{m.phone}</td>
                                <td className="py-2 px-3 font-mono">
                                  {m.password}
                                </td>
                                <td className="py-2 px-3">
                                  <button
                                    onClick={() =>
                                      handleResetMemberPassword(m.id)
                                    }
                                    className="bg-[#ff4500] hover:bg-[#d93b00] text-white px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
                                  >
                                    Generate New Password
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  12. MEMBER PORTAL: AHABANZA (HOME)
              ===================================================== */}
              {currentUser?.role === "Member" &&
                activePage === "memberHome" &&
                currentMember && (
                  <div className="space-y-6">
                    <div className="bg-[#0038a8] text-white rounded-xl p-5 flex items-center justify-between gap-4 border-b-4 border-[#15803d]">
                      <div>
                        <h3 className="text-base font-bold">
                          DUFASHANYE BAREZI AGAHENEREZO
                        </h3>
                        <p className="text-xs text-white/90 mt-1">
                          Murakaza neza muri DBA,{" "}
                          <strong>{currentMember.fullName}</strong>. Ubufatanye,
                          ubwizigame n&apos;iterambere rirambye.
                        </p>
                      </div>
                      <img
                        src={LOGO_SVG}
                        alt="DBA Logo"
                        className="w-12 h-12 object-contain bg-white rounded-lg p-1 shrink-0"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white border border-black/15 rounded-xl p-4">
                        <h4 className="text-xs font-bold text-[#0038a8] mb-2">
                          Hindura ijambo ry&apos;ibanga / Change Password
                        </h4>
                        <form
                          onSubmit={handleChangeMemberPassword}
                          className="space-y-2.5"
                        >
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="password"
                              value={memberNewPassword}
                              onChange={(e) =>
                                setMemberNewPassword(e.target.value)
                              }
                              placeholder="New password (min 6 chars)"
                              className="w-full px-3 py-1.5 border border-black/25 rounded-lg text-xs"
                            />
                            <input
                              type="password"
                              value={memberConfirmPassword}
                              onChange={(e) =>
                                setMemberConfirmPassword(e.target.value)
                              }
                              placeholder="Confirm password"
                              className="w-full px-3 py-1.5 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <button
                            type="submit"
                            className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-3.5 py-1.5 rounded-lg text-xs cursor-pointer"
                          >
                            Save New Password
                          </button>
                        </form>
                      </div>

                      <div className="bg-white border border-black/15 rounded-xl p-4 flex flex-col justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-[#0038a8] mb-1">
                            Kwiyandikisha / Registration Profile
                          </h4>
                          <p className="text-black/75">
                            Complete or update your financial membership details,
                            address, next of kin and passport photo.
                          </p>
                        </div>
                        <div className="mt-3">
                          <button
                            onClick={() => setActivePage("memberRegistration")}
                            className="bg-[#0038a8] hover:bg-[#002878] text-white font-semibold px-3.5 py-1.5 rounded-lg text-xs cursor-pointer"
                          >
                            Open Registration Form
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white border border-black/15 border-l-4 border-l-[#15803d] rounded-xl p-4">
                        <h4 className="text-xs font-bold text-[#15803d] uppercase mb-1">
                          Vision / Icyerekezo
                        </h4>
                        <p className="text-black/80">
                          To promote a culture of saving, mutual support,
                          financial discipline and sustainable development among
                          members.
                        </p>
                      </div>
                      <div className="bg-white border border-black/15 border-l-4 border-l-[#0038a8] rounded-xl p-4">
                        <h4 className="text-xs font-bold text-[#0038a8] uppercase mb-1">
                          Mission / Intego
                        </h4>
                        <p className="text-black/80">
                          To bring members together through regular
                          contributions, responsible lending and transparent
                          management of shared financial resources.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                      {[
                        {
                          label: "Umugabane",
                          val: currentMember.umugabane || 1,
                        },
                        {
                          label: "Ubwizigame",
                          val: currentMember.ubwizigame || 0,
                        },
                        {
                          label: "Total Shares",
                          val: totalShares(currentMember),
                        },
                        {
                          label: "Total Savings",
                          val: money(memberSavingsTotal(currentMember.id)),
                        },
                        {
                          label: "Ingoboka",
                          val: money(memberIngobokaTotal(currentMember.id)),
                        },
                        {
                          label: "Penalties",
                          val: money(memberPenaltiesTotal(currentMember.id)),
                        },
                        {
                          label: "Outstanding Loan (Principal)",
                          val: money(memberPrincipalBalance(currentMember.id)),
                        },
                        {
                          label: "Monthly Interest Due (2%)",
                          val: money(memberMonthlyInterestDue(currentMember.id)),
                        },
                        {
                          label: "Accrued Interest Due",
                          val: money(memberAccruedInterestDue(currentMember.id)),
                        },
                        {
                          label: "Total Contributions in DBA",
                          val: money(
                            memberSavingsTotal(currentMember.id) +
                              memberIngobokaTotal(currentMember.id)
                          ),
                        },
                        {
                          label: "Net Position",
                          val: money(
                            memberSavingsTotal(currentMember.id) +
                              memberIngobokaTotal(currentMember.id) -
                              memberPrincipalBalance(currentMember.id)
                          ),
                        },
                        {
                          label: "Membership Since",
                          val:
                            currentMember.adherenceMonth ||
                            (currentMember.registered || "").slice(0, 7) ||
                            "-",
                        },
                      ].map((c, idx) => (
                        <div
                          key={idx}
                          className="bg-white border border-black/15 border-l-4 border-l-[#0038a8] rounded-xl p-3.5"
                        >
                          <span className="text-[11px] text-black/70 font-medium">
                            {c.label}
                          </span>
                          <p className="text-sm font-bold text-black mt-1">
                            {c.val}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-4">
                      <h4 className="text-sm font-bold text-[#0038a8] mb-1">
                        My Cumulative Financial Progress / Imibare y&apos;Imari
                        Yanjye
                      </h4>
                      <p className="text-[11px] text-black/70 mb-3">
                        Cumulative savings and Ingoboka progression across
                        recorded months.
                      </p>
                      {memberTimeline.length === 0 ? (
                        <div className="text-black/50 py-4 text-center">
                          No monthly contribution records found yet.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {memberTimeline.map((row) => {
                            const maxCum = Math.max(
                              ...memberTimeline.map((r) => r.cumulative),
                              10000
                            );
                            const pct = Math.min(
                              100,
                              Math.round((row.cumulative / maxCum) * 100)
                            );
                            return (
                              <div
                                key={row.month}
                                className="flex items-center gap-2 text-[11px]"
                              >
                                <span className="w-16 font-semibold text-black">
                                  {row.month}
                                </span>
                                <div className="flex-1 bg-black/10 rounded-full h-3 overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className="bg-[#15803d] h-full transition-all"
                                  />
                                </div>
                                <span className="w-28 text-right font-semibold text-black">
                                  {money(row.cumulative)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-4">
                      <h4 className="text-sm font-bold text-[#0038a8] mb-3">
                        My Financial Records / Inyandiko z&apos;Imari Yanjye
                      </h4>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Month</th>
                              <th className="py-2.5 px-3">
                                Umugabane + Ubwizigame
                              </th>
                              <th className="py-2.5 px-3">Ingoboka</th>
                              <th className="py-2.5 px-3">Penalties</th>
                              <th className="py-2.5 px-3">
                                Loan Principal Paid
                              </th>
                              <th className="py-2.5 px-3">Interest Paid</th>
                              <th className="py-2.5 px-3">
                                Cumulative Contributions
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {memberTimeline.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="py-4 px-3 text-center text-black/50"
                                >
                                  No financial transactions recorded yet.
                                </td>
                              </tr>
                            ) : (
                              memberTimeline.map((row) => (
                                <tr key={row.month} className="hover:bg-black/5">
                                  <td className="py-2 px-3 font-semibold">
                                    {row.month}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(row.sav)}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(row.ing)}
                                  </td>
                                  <td className="py-2 px-3 text-[#ff4500]">
                                    {money(row.pen)}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(row.pPaid)}
                                  </td>
                                  <td className="py-2 px-3">
                                    {money(row.iPaid)}
                                  </td>
                                  <td className="py-2 px-3 font-bold text-[#15803d]">
                                    {money(row.cumulative)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-white border border-black/15 rounded-xl p-4">
                      <h4 className="text-sm font-bold text-[#0038a8] mb-2">
                        Amakuru y&apos;Umunyamuryango / My Membership Details
                      </h4>
                      <div className="border border-black/15 rounded-lg p-3.5 flex flex-col sm:flex-row items-start gap-4">
                        {currentMember.passportPhoto && (
                          <img
                            src={currentMember.passportPhoto}
                            alt="Passport"
                            className="w-20 h-24 object-cover rounded border border-black/20 shrink-0"
                          />
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-black w-full">
                          <div>
                            <strong>Full Name:</strong> {currentMember.fullName}
                          </div>
                          <div>
                            <strong>Registration No:</strong>{" "}
                            {currentMember.registrationNumber}
                          </div>
                          <div>
                            <strong>Phone:</strong> {currentMember.phone}
                          </div>
                          <div>
                            <strong>Email:</strong> {currentMember.email || "-"}
                          </div>
                          <div>
                            <strong>National ID:</strong>{" "}
                            {currentMember.nationalId || "-"}
                          </div>
                          <div>
                            <strong>Adherence Month:</strong>{" "}
                            {currentMember.adherenceMonth || "-"}
                          </div>
                          <div className="sm:col-span-2">
                            <strong>Address:</strong>{" "}
                            {[
                              currentMember.address?.district,
                              currentMember.address?.sector,
                              currentMember.address?.cell,
                              currentMember.address?.village,
                            ]
                              .filter(Boolean)
                              .join(", ") || "-"}
                          </div>
                          <div className="sm:col-span-2">
                            <strong>Next of Kin:</strong>{" "}
                            {currentMember.nextOfKin?.fullName
                              ? `${currentMember.nextOfKin.fullName} (${
                                  currentMember.nextOfKin.relationship || "-"
                                }) — ${currentMember.nextOfKin.phone || "-"}`
                              : "-"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  13. MEMBER PORTAL: REGISTRATION PAGE
              ===================================================== */}
              {currentUser?.role === "Member" &&
                activePage === "memberRegistration" &&
                currentMember && (
                  <form
                    onSubmit={handleSaveMemberRegistration}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  >
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-black mb-1">
                          Amazina yose / Full Names
                        </label>
                        <input
                          type="text"
                          value={regForm.fullName}
                          onChange={(e) =>
                            setRegForm({ ...regForm, fullName: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-black mb-1">
                          Indangamuntu / National ID
                        </label>
                        <input
                          type="text"
                          value={regForm.nationalId}
                          onChange={(e) =>
                            setRegForm({
                              ...regForm,
                              nationalId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Telefoni / Telephone
                          </label>
                          <input
                            type="text"
                            value={regForm.phone}
                            onChange={(e) =>
                              setRegForm({ ...regForm, phone: e.target.value })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Imeyili / Email
                          </label>
                          <input
                            type="email"
                            value={regForm.email}
                            onChange={(e) =>
                              setRegForm({ ...regForm, email: e.target.value })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Akarere / District
                          </label>
                          <input
                            type="text"
                            value={regForm.district}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                district: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Umurenge / Sector
                          </label>
                          <input
                            type="text"
                            value={regForm.sector}
                            onChange={(e) =>
                              setRegForm({ ...regForm, sector: e.target.value })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Akagari / Cell
                          </label>
                          <input
                            type="text"
                            value={regForm.cell}
                            onChange={(e) =>
                              setRegForm({ ...regForm, cell: e.target.value })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Umudugudu / Village
                          </label>
                          <input
                            type="text"
                            value={regForm.village}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                village: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-black mb-1">
                          Ifoto ngufi / Passport Size Photo
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePassportUpload}
                          className="w-full text-xs text-black"
                        />
                        {regForm.passportPhoto && (
                          <img
                            src={regForm.passportPhoto}
                            alt="Passport preview"
                            className="w-20 h-24 object-cover rounded border border-black/25 mt-2"
                          />
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Ukwezi watangiriyemo / Adherence Month
                          </label>
                          <input
                            type="month"
                            value={regForm.adherenceMonth}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                adherenceMonth: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Ubwizigame (0 - 10)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={regForm.ubwizigame}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                ubwizigame: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <h4 className="text-xs font-bold text-[#0038a8] pt-2 border-t border-black/15">
                        Uwo mufitanye isano / Next of Kin Details
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Amazina / Full Name
                          </label>
                          <input
                            type="text"
                            value={regForm.kinName}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinName: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Isano / Relationship
                          </label>
                          <input
                            type="text"
                            value={regForm.kinRelationship}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinRelationship: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Telefoni / Phone
                          </label>
                          <input
                            type="text"
                            value={regForm.kinPhone}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinPhone: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Imeyili / Email
                          </label>
                          <input
                            type="email"
                            value={regForm.kinEmail}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinEmail: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            District
                          </label>
                          <input
                            type="text"
                            value={regForm.kinDistrict}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinDistrict: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Sector
                          </label>
                          <input
                            type="text"
                            value={regForm.kinSector}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinSector: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Cell
                          </label>
                          <input
                            type="text"
                            value={regForm.kinCell}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinCell: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Village
                          </label>
                          <input
                            type="text"
                            value={regForm.kinVillage}
                            onChange={(e) =>
                              setRegForm({
                                ...regForm,
                                kinVillage: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-2 pt-2">
                      <button
                        type="submit"
                        className="bg-[#15803d] hover:bg-[#166534] text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer"
                      >
                        Save Registration / Emeza Kwiyandikisha
                      </button>
                    </div>
                  </form>
                )}

              {/* =====================================================
                  14. MEMBER PORTAL: APPLY FOR LOAN
              ===================================================== */}
              {currentUser?.role === "Member" &&
                activePage === "memberLoanApplication" &&
                currentMember && (
                  <div className="space-y-6">
                    <div className="border border-black/15 border-l-4 border-l-[#0038a8] rounded-lg p-3.5 text-xs text-black flex flex-wrap gap-6">
                      <span>
                        12-Month Savings Limit:{" "}
                        <strong>{money(twelveMonthSaving(currentMember))}</strong>
                      </span>
                      <span>
                        Current Loans:{" "}
                        <strong>
                          {money(memberLoansTotal(currentMember.id))}
                        </strong>
                      </span>
                      <span className="text-[#15803d]">
                        Available Loan Limit:{" "}
                        <strong>
                          {money(availableLoanForMember(currentMember))}
                        </strong>
                      </span>
                    </div>

                    <form
                      onSubmit={handleSubmitMemberLoanApp}
                      className="grid grid-cols-1 md:grid-cols-2 gap-4"
                    >
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Amazina yose / Full Name
                          </label>
                          <input
                            type="text"
                            value={currentMember.fullName}
                            readOnly
                            className="w-full px-3 py-2 border border-black/15 bg-black/5 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Nomero y&apos;Umunyamuryango / Registration Number
                          </label>
                          <input
                            type="text"
                            value={currentMember.registrationNumber}
                            readOnly
                            className="w-full px-3 py-2 border border-black/15 bg-black/5 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Telefoni / Phone Number
                          </label>
                          <input
                            type="text"
                            value={memberLoanForm.phone}
                            onChange={(e) =>
                              setMemberLoanForm({
                                ...memberLoanForm,
                                phone: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Imeyili / Email
                          </label>
                          <input
                            type="email"
                            value={memberLoanForm.email}
                            onChange={(e) =>
                              setMemberLoanForm({
                                ...memberLoanForm,
                                email: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Izina rya Banki / Bank Name
                            </label>
                            <input
                              type="text"
                              value={memberLoanForm.bankName}
                              onChange={(e) =>
                                setMemberLoanForm({
                                  ...memberLoanForm,
                                  bankName: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Konti ya Banki / Bank Account No.
                            </label>
                            <input
                              type="text"
                              value={memberLoanForm.bankAccount}
                              onChange={(e) =>
                                setMemberLoanForm({
                                  ...memberLoanForm,
                                  bankAccount: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Amafaranga wifuza / Loan Amount Needed (RWF)
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={memberLoanForm.amount}
                            onChange={(e) =>
                              setMemberLoanForm({
                                ...memberLoanForm,
                                amount: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Akarere / District
                            </label>
                            <input
                              type="text"
                              value={memberLoanForm.district}
                              onChange={(e) =>
                                setMemberLoanForm({
                                  ...memberLoanForm,
                                  district: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Umurenge / Sector
                            </label>
                            <input
                              type="text"
                              value={memberLoanForm.sector}
                              onChange={(e) =>
                                setMemberLoanForm({
                                  ...memberLoanForm,
                                  sector: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-black mb-1">
                              Umudugudu / Village
                            </label>
                            <input
                              type="text"
                              value={memberLoanForm.village}
                              onChange={(e) =>
                                setMemberLoanForm({
                                  ...memberLoanForm,
                                  village: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Kopi y&apos;Indangamuntu / ID Copy Upload
                          </label>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) =>
                              setMemberLoanForm({
                                ...memberLoanForm,
                                idCopyName: e.target.files?.[0]?.name || "",
                              })
                            }
                            className="w-full text-xs text-black"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          className="bg-[#ff4500] hover:bg-[#d93b00] text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer"
                        >
                          Ohereza Ubusabe bw&apos;Inguzanyo / Submit Loan
                          Application
                        </button>
                      </div>
                    </form>

                    <div>
                      <h4 className="text-sm font-bold text-[#0038a8] mb-3">
                        Ubusabe bwanjye bw&apos;Inguzanyo / My Loan
                        Applications
                      </h4>
                      <div className="overflow-x-auto border border-black/15 rounded-lg">
                        <table className="w-full text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#0038a8] text-white text-[11px]">
                              <th className="py-2.5 px-3">Date</th>
                              <th className="py-2.5 px-3">Amount</th>
                              <th className="py-2.5 px-3">Bank</th>
                              <th className="py-2.5 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/10">
                            {loanApplications
                              .filter((a) => a.memberId === currentMember.id)
                              .map((a) => {
                                const linkedLoan = loans.find(
                                  (l) => l.id === a.id
                                );
                                const status = linkedLoan
                                  ? linkedLoan.status
                                  : a.status;
                                return (
                                  <tr key={a.id} className="hover:bg-black/5">
                                    <td className="py-2 px-3">{a.date}</td>
                                    <td className="py-2 px-3 font-semibold">
                                      {money(a.amount)}
                                    </td>
                                    <td className="py-2 px-3">{a.bank}</td>
                                    <td className="py-2 px-3">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white ${
                                          status === "APPROVED" ||
                                          status === "PAID"
                                            ? "bg-[#15803d]"
                                            : status === "PENDING"
                                            ? "bg-[#0038a8]"
                                            : "bg-[#ff4500]"
                                        }`}
                                      >
                                        {status}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

              {/* =====================================================
                  15. MEMBER PORTAL: HELP PAGE
              ===================================================== */}
              {currentUser?.role === "Member" &&
                activePage === "memberHelp" &&
                currentMember && (
                  <div className="max-w-2xl">
                    <p className="text-xs text-black/75 mb-4">
                      Submit your question or complaint directly to the
                      administrator email (<strong>lendat2006@gmail.com</strong>
                      ).
                    </p>
                    <form
                      onSubmit={handleSendHelpQuestion}
                      className="space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Member Name
                          </label>
                          <input
                            type="text"
                            value={currentMember.fullName}
                            readOnly
                            className="w-full px-3 py-2 border border-black/15 bg-black/5 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-black mb-1">
                            Registration Number
                          </label>
                          <input
                            type="text"
                            value={currentMember.registrationNumber}
                            readOnly
                            className="w-full px-3 py-2 border border-black/15 bg-black/5 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-black mb-1">
                          Telephone
                        </label>
                        <input
                          type="text"
                          value={helpForm.phone}
                          onChange={(e) =>
                            setHelpForm({ ...helpForm, phone: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-black mb-1">
                          Ikibazo cyawe / Question or Complaint
                        </label>
                        <textarea
                          rows={4}
                          value={helpForm.question}
                          onChange={(e) =>
                            setHelpForm({
                              ...helpForm,
                              question: e.target.value,
                            })
                          }
                          placeholder="Andika ikibazo cyawe hano..."
                          className="w-full px-3 py-2 border border-black/25 rounded-lg text-xs"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-[#0038a8] hover:bg-[#002878] text-white font-semibold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Mail className="w-4 h-4" />
                        <span>Ohereza / Send Question</span>
                      </button>
                    </form>
                  </div>
                )}
            </section>
          </div>
        </div>
      )}

      {/* =====================================================
          FOOTER
      ===================================================== */}
      <footer className="bg-[#0038a8] text-white text-center py-4 px-4 mt-auto border-t-2 border-[#15803d] text-[11px]">
        <p className="font-bold text-white">{t.footerTitle}</p>
        <p className="text-white/85 mt-1">{t.footerSub}</p>
      </footer>
    </div>
  );
}