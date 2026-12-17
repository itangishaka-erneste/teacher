"use strict";
/**
 * DBA Tontine System - Express API (Neon PostgreSQL)
 *
 * Install:  npm i express cors helmet dotenv pg bcryptjs jsonwebtoken express-rate-limit
 * Run:      node server.js
 *
 * .env:
 *   DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
 *   JWT_SECRET=a-long-random-string
 *   ADMIN_USERNAME=admin
 *   ADMIN_PASSWORD="choose-a-strong-password"   (quote it if it contains #)
 *   RESET_ADMIN=false                           (set true once to force-reset after initial sync)
 *   GOOGLE_CLIENT_ID=your-google-oauth-client-id
 *   GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
 *   GOOGLE_REDIRECT_URI=https://your-api.example.com/api/auth/google/callback
 *   GOOGLE_ADMIN_EMAIL=admin@example.com
 *   CLIENT_ORIGIN=https://your-frontend.vercel.app,http://localhost:5173   (use * to allow all)
 *   PORT=5000
 */
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { Pool, types } = require("pg");

// ---------- pg type parsing ----------
types.setTypeParser(20, (v) => Number(v)); // BIGINT
types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC
types.setTypeParser(1082, (v) => v); // DATE as 'YYYY-MM-DD'

// ---------- config ----------
const {
  DATABASE_URL,
  JWT_SECRET,
  JWT_EXPIRES_IN = "8h",
  CLIENT_ORIGIN = "http://localhost:5173,https://dbayacu.vercel.app",
  ADMIN_USERNAME = "admin",
  ADMIN_PASSWORD,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
  GOOGLE_ADMIN_EMAIL,
  GOOGLE_ADMIN_USERNAME = ADMIN_USERNAME,
} = process.env;
const PORT = Number(process.env.PORT) || 5000;

if (!DATABASE_URL || !JWT_SECRET) {
  console.error("Missing DATABASE_URL or JWT_SECRET in .env");
  process.exit(1);
}

const UMUGABANE_VALUE = 10000;
const UBWIZIGAME_VALUE = 10000;
const INGOBOKA_MIN = 2000;
const LOAN_RATE = 0.02;
const PENALTY_RATE = 0.2;
const PENALTY_AFTER_DAY = 10;

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  connectionTimeoutMillis: 20000,
  idleTimeoutMillis: 30000,
});
pool.on("error", (e) => console.error("Unexpected pool error:", e.message));

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    try {
      await c.query("ROLLBACK");
    } catch (_) {
      /* ignore */
    }
    throw e;
  } finally {
    c.release();
  }
}

const text = (v, max = 200) => String(v ?? "").trim().slice(0, max);
const int = (v, name, { min = 0, max = 2147483647 } = {}) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${name} is invalid.`);
  return n;
};
const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s || ""));
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !isNaN(Date.parse(s));
const todayStr = () => new Date().toISOString().slice(0, 10);
const randomPassword = () => String(crypto.randomInt(100000, 1000000));
const sign = (payload) => jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

const auth =
  (...roles) =>
  (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return next(new HttpError(401, "Please sign in."));
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (_) {
      return next(new HttpError(401, "Session expired. Please sign in again."));
    }
    if (roles.length && !roles.includes(req.user.role))
      return next(new HttpError(403, "You are not allowed to do this."));
    if (req.user.role === "Member") {
      pool.query("SELECT is_active FROM members WHERE id=$1", [req.user.sub])
        .then(({ rows }) => {
          if (!rows[0] || !rows[0].is_active)
            return next(new HttpError(401, "This member account is suspended. Contact an administrator."));
          next();
        })
        .catch(next);
      return;
    }
    next();
  };

// ---------- row mappers ----------
const MEMBER_COLS = `id, registration_number, full_name, phone, email, national_id,
  umugabane, ubwizigame, adherence_month, registered, address, next_of_kin, is_active`;

const mapMember = (r, photo = "") => ({
  id: r.id,
  registrationNumber: r.registration_number,
  fullName: r.full_name,
  phone: r.phone,
  email: r.email || "",
  nationalId: r.national_id || "",
  umugabane: r.umugabane,
  ubwizigame: r.ubwizigame,
  adherenceMonth: r.adherence_month || "",
  registered: r.registered || "",
  passportPhoto: photo,
  address: r.address || {},
  nextOfKin: r.next_of_kin || {},
  isActive: r.is_active !== false,
});
const mapSaving = (r) => ({
  id: r.id,
  memberId: r.member_id,
  month: r.month,
  paymentDate: r.payment_date,
  paymentTime: r.payment_time ? String(r.payment_time).slice(0, 5) : "",
  umugabane: r.umugabane,
  ubwizigame: r.ubwizigame,
  normalSaving: r.normal_saving,
  penalty: r.penalty,
  totalReceived: r.total_received,
});
const mapSupportThread = (thread, messages) => ({
  id: thread.id,
  memberId: thread.member_id,
  subject: thread.subject,
  status: thread.status,
  createdAt: thread.created_at,
  updatedAt: thread.updated_at,
  messages: messages.filter((message) => message.thread_id === thread.id).map((message) => ({
    id: message.id,
    senderRole: message.sender_role,
    message: message.message,
    createdAt: message.created_at,
  })),
});

async function loadSupportThreads(memberId) {
  const params = memberId === undefined ? [] : [memberId];
  const filter = memberId === undefined ? "" : "WHERE member_id = $1";
  const [threads, messages] = await Promise.all([
    pool.query(`SELECT * FROM support_threads ${filter} ORDER BY updated_at DESC, id DESC`, params),
    pool.query(
      `SELECT m.* FROM support_messages m
       JOIN support_threads t ON t.id = m.thread_id
       ${memberId === undefined ? "" : "WHERE t.member_id = $1"}
       ORDER BY m.created_at, m.id`,
      params
    ),
  ]);
  return threads.rows.map((thread) => mapSupportThread(thread, messages.rows));
}
const mapIngoboka = (r) => ({
  id: r.id,
  memberId: r.member_id,
  month: r.month,
  paymentDate: r.payment_date,
  amount: r.amount,
});
const mapLoan = (r) => ({
  id: r.id,
  memberId: r.member_id,
  principal: r.principal,
  months: r.months,
  rate: r.rate,
  purpose: r.purpose || "",
  bankName: r.bank_name || "",
  bankAccount: r.bank_account || "",
  applicationDate: r.application_date || "",
  approvedDate: r.approved_date || "",
  status: r.status,
});
const mapRepayment = (r) => ({
  id: r.id,
  loanId: r.loan_id,
  principalPaid: r.principal_paid,
  interestPaid: r.interest_paid,
  date: r.payment_date,
});
const mapExpense = (r) => ({
  id: r.id,
  category: r.category,
  amount: r.amount,
  date: r.expense_date,
  description: r.description || "",
  recordedBy: r.recorded_by || "",
});
const mapPenaltyCharge = (r) => ({
  id: r.id,
  memberId: r.member_id,
  type: r.type,
  amount: r.amount,
  date: r.charge_date,
  note: r.note || "",
  recordedBy: r.recorded_by || "",
});
const mapFinancialYearSummary = (r) => ({
  memberId: r.member_id,
  fullName: r.full_name,
  registrationNumber: r.registration_number,
  yearUmugabane: Number(r.year_umugabane) || 0,
  cumulativeUmugabane: Number(r.cumulative_umugabane) || 0,
  yearUbwizigame: Number(r.year_ubwizigame) || 0,
  cumulativeUbwizigame: Number(r.cumulative_ubwizigame) || 0,
  yearSavings: Number(r.year_savings) || 0,
  cumulativeSavings: Number(r.cumulative_savings) || 0,
  yearPenalties: Number(r.year_penalties) || 0,
  cumulativePenalties: Number(r.cumulative_penalties) || 0,
  yearInterest: Number(r.year_interest) || 0,
  cumulativeInterest: Number(r.cumulative_interest) || 0,
});
const financialYearValue = async () => {
  const { rows } = await pool.query(
    "SELECT value FROM dba_admin_settings WHERE key = 'financial_year'"
  );
  return rows[0] ? int(rows[0].value, "Financial year", { min: 2025, max: 9999 }) : 2025;
};

// ---------- loan capacity ----------
async function loanCapacity(c, memberId) {
  const { rows } = await c.query(
    "SELECT umugabane, ubwizigame FROM members WHERE id = $1 FOR UPDATE",
    [memberId]
  );
  if (!rows[0]) throw new HttpError(404, "Member not found.");
  const limit = (rows[0].umugabane * UMUGABANE_VALUE + rows[0].ubwizigame * UBWIZIGAME_VALUE) * 12;
  const bal = await c.query(
    `SELECT COALESCE(SUM(l.principal - COALESCE(p.paid, 0)), 0) AS balance
       FROM loans l
       LEFT JOIN (SELECT loan_id, SUM(principal_paid) AS paid FROM repayments GROUP BY loan_id) p
              ON p.loan_id = l.id
      WHERE l.member_id = $1 AND l.status = 'APPROVED'`,
    [memberId]
  );
  const balance = Number(bal.rows[0].balance) || 0;
  return { limit, balance, available: Math.max(0, limit - balance) };
}

async function createLoan(c, { memberId, principal, months, purpose, bankName, bankAccount }) {
  const cap = await loanCapacity(c, memberId);
  if (principal > cap.available)
    throw new HttpError(
      400,
      `Requested amount exceeds the available limit (${cap.available.toLocaleString()} RWF).`
    );
  const { rows } = await c.query(
    `INSERT INTO loans (member_id, principal, months, rate, purpose, bank_name, bank_account, application_date, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING') RETURNING *`,
    [memberId, principal, months, LOAN_RATE, purpose, bankName, bankAccount, todayStr()]
  );
  return mapLoan(rows[0]);
}

// ---------- schema (safe to run every start; skips tables that exist) ----------
const SCHEMA_SQL = `
CREATE SEQUENCE IF NOT EXISTS member_reg_seq START 1;

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Administrator'
);

CREATE TABLE IF NOT EXISTS dba_admin_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  registration_number TEXT NOT NULL UNIQUE
    DEFAULT ('DBA' || lpad(nextval('member_reg_seq')::text, 3, '0')),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  national_id TEXT DEFAULT '',
  umugabane INTEGER NOT NULL DEFAULT 1,
  ubwizigame INTEGER NOT NULL DEFAULT 0,
  password_hash TEXT NOT NULL,
  adherence_month TEXT,
  registered DATE,
  passport_photo TEXT,
  address JSONB DEFAULT '{}'::jsonb,
  next_of_kin JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT members_phone_key UNIQUE (phone)
);
ALTER TABLE members ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS savings (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  payment_date DATE NOT NULL,
  payment_time TIME,
  umugabane INTEGER NOT NULL DEFAULT 1,
  ubwizigame INTEGER NOT NULL DEFAULT 0,
  normal_saving BIGINT NOT NULL DEFAULT 0,
  penalty BIGINT NOT NULL DEFAULT 0,
  total_received BIGINT NOT NULL DEFAULT 0
);

ALTER TABLE savings ADD COLUMN IF NOT EXISTS payment_time TIME;
ALTER TABLE savings DROP CONSTRAINT IF EXISTS savings_member_month_key;

CREATE TABLE IF NOT EXISTS ingoboka (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  payment_date DATE NOT NULL,
  amount BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS loans (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  principal BIGINT NOT NULL,
  months INTEGER NOT NULL DEFAULT 6,
  rate NUMERIC(6,4) NOT NULL DEFAULT 0.02,
  purpose TEXT DEFAULT '',
  bank_name TEXT DEFAULT '',
  bank_account TEXT DEFAULT '',
  application_date DATE,
  approved_date DATE,
  status TEXT NOT NULL DEFAULT 'PENDING'
);

CREATE TABLE IF NOT EXISTS repayments (
  id SERIAL PRIMARY KEY,
  loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  principal_paid BIGINT NOT NULL DEFAULT 0,
  interest_paid BIGINT NOT NULL DEFAULT 0,
  payment_date DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  amount BIGINT NOT NULL,
  expense_date DATE NOT NULL,
  description TEXT DEFAULT '',
  recorded_by TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS penalty_charges (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  amount BIGINT NOT NULL,
  charge_date DATE NOT NULL,
  note TEXT DEFAULT '',
  recorded_by TEXT DEFAULT '',
  legacy_id TEXT
);
ALTER TABLE penalty_charges ADD COLUMN IF NOT EXISTS legacy_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS penalty_charges_legacy_id_key
  ON penalty_charges (legacy_id) WHERE legacy_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS support_threads (
  id SERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id SERIAL PRIMARY KEY,
  thread_id INTEGER NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('Member', 'Administrator')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

// keep the DBA001 numbering sequence in step with the members table
async function syncRegSeq(c) {
  const exists = await c.query("SELECT to_regclass('member_reg_seq') AS s");
  if (!exists.rows[0].s) return;
  await c.query(
    `SELECT setval('member_reg_seq',
       COALESCE((SELECT MAX(NULLIF(regexp_replace(registration_number, '\\D', '', 'g'), '')::int) FROM members), 0) + 1,
       false)`
  );
}

// ---------- app ----------
const app = express();
app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

const origins = CLIENT_ORIGIN.split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
const isLocalOrigin = (o) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const clean = origin.replace(/\/+$/, "");
      if (origins.includes("*") || origins.includes(clean) || isLocalOrigin(clean)) return cb(null, true);
      console.warn(`CORS blocked origin: ${origin} (add it to CLIENT_ORIGIN)`);
      return cb(null, false);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "25mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." },
});

app.get("/", (req, res) => res.status(200).send("DBA Tontine API is running."));

// All routes live on one router mounted at /api AND at / so both URL styles work.
const r = express.Router();

r.get("/", (req, res) => {
  res.json({ ok: true, message: "DBA Tontine API is running." });
});

r.get("/health", h(async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true, time: new Date().toISOString() });
}));

// =====================================================
// AUTH
// =====================================================
r.post("/auth/login", authLimiter, h(async (req, res) => {
  const role = req.body.role === "Member" ? "Member" : "Administrator";
  const id = text(req.body.id, 80);
  const password = String(req.body.password || "");
  if (!id || !password) throw new HttpError(400, "Enter your ID and password.");

  if (role === "Administrator") {
    const { rows } = await pool.query(
      "SELECT * FROM admin_users WHERE LOWER(username) = LOWER($1)",
      [id]
    );
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash)))
      throw new HttpError(401, "Invalid administrator username or password.");
    return res.json({
      token: sign({ role: "Administrator", sub: admin.id, username: admin.username }),
      role: "Administrator",
      name: admin.username,
    });
  }

  const { rows } = await pool.query(
    "SELECT id, full_name, password_hash, is_active FROM members WHERE LOWER(registration_number) = LOWER($1::text) OR phone = $1::text",
    [id]
  );
  const m = rows[0];
  if (!m || !(await bcrypt.compare(password, m.password_hash)))
    throw new HttpError(401, "Invalid Member ID / phone or password.");
  if (!m.is_active) throw new HttpError(403, "This member account is suspended. Contact an administrator.");
  res.json({ token: sign({ role: "Member", sub: m.id }), role: "Member", name: m.full_name });
}));

r.get("/auth/google", (req, res) => {
  const role = req.query.role === "Administrator" ? "Administrator" : "Member";
  const frontendOrigin = origins.find((origin) => origin !== "*") || "http://localhost:5173";
  const redirectToFrontend = (error) =>
    res.redirect(`${frontendOrigin}/#google_error=${encodeURIComponent(error)}`);
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    return redirectToFrontend("Google sign-in is not configured. Add the Google OAuth environment variables.");
  }
  if (role === "Administrator" && !GOOGLE_ADMIN_EMAIL) {
    return redirectToFrontend("Google sign-in is not enabled for administrators.");
  }

  const state = sign({ purpose: "google_oauth", role }, { expiresIn: "10m" });
  const authorization = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorization.search = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  res.redirect(authorization.toString());
});

r.get("/auth/google/callback", h(async (req, res) => {
  const frontendOrigin = origins.find((origin) => origin !== "*") || "http://localhost:5173";
  const redirectToFrontend = (error) =>
    res.redirect(`${frontendOrigin}/#google_error=${encodeURIComponent(error)}`);
  if (req.query.error) return redirectToFrontend("Google sign-in was cancelled.");
  if (typeof req.query.code !== "string" || typeof req.query.state !== "string")
    return redirectToFrontend("Google sign-in could not be completed. Please try again.");

  let state;
  try {
    state = jwt.verify(req.query.state, JWT_SECRET);
  } catch {
    return redirectToFrontend("Google sign-in expired. Please try again.");
  }
  if (state.purpose !== "google_oauth" || !["Member", "Administrator"].includes(state.role))
    return redirectToFrontend("Google sign-in could not be verified. Please try again.");

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: req.query.code,
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      redirect_uri: GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) return redirectToFrontend("Google could not verify this sign-in. Please try again.");
  const tokenData = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!profileResponse.ok) return redirectToFrontend("Google could not verify this sign-in. Please try again.");
  const profile = await profileResponse.json();
  if (profile.email_verified !== true || typeof profile.email !== "string")
    return redirectToFrontend("Use a Google account with a verified email address.");

  let session;
  let name;
  if (state.role === "Administrator") {
    if (profile.email.toLowerCase() !== GOOGLE_ADMIN_EMAIL.toLowerCase())
      return redirectToFrontend("This Google account is not authorized for administrator access.");
    const admin = (await pool.query(
      "SELECT id, username FROM admin_users WHERE LOWER(username) = LOWER($1)",
      [GOOGLE_ADMIN_USERNAME || ADMIN_USERNAME]
    )).rows[0];
    if (!admin) return redirectToFrontend("The configured administrator account was not found.");
    session = { role: "Administrator", sub: admin.id, username: admin.username };
    name = admin.username;
  } else {
    const members = await pool.query(
      "SELECT id, full_name, is_active FROM members WHERE LOWER(email) = LOWER($1)",
      [profile.email]
    );
    if (members.rows.length !== 1)
      return redirectToFrontend(
        members.rows.length ? "This email belongs to more than one member account." : "No member account uses this Google email."
      );
    if (!members.rows[0].is_active)
      return redirectToFrontend("This member account is suspended. Contact an administrator.");
    session = { role: "Member", sub: members.rows[0].id };
    name = members.rows[0].full_name;
  }

  const accessToken = sign(session);
  const fragment = new URLSearchParams({ google_token: accessToken, google_name: name });
  res.redirect(`${frontendOrigin}/#${fragment}`);
}));

r.post("/auth/register", authLimiter, h(async (req, res) => {
  const fullName = text(req.body.fullName, 120);
  const phone = text(req.body.phone, 30);
  const password = String(req.body.password || "");
  if (!fullName || !phone) throw new HttpError(400, "Full name and phone number are required.");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");
  const ubwizigame = Math.min(10, Math.max(0, parseInt(req.body.ubwizigame, 10) || 0));

  const { rows } = await pool.query(
    `INSERT INTO members (full_name, phone, email, national_id, ubwizigame, password_hash, adherence_month, registered)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, registration_number, full_name`,
    [
      fullName,
      phone,
      text(req.body.email, 120),
      text(req.body.nationalId, 30),
      ubwizigame,
      await bcrypt.hash(password, 10),
      todayStr().slice(0, 7),
      todayStr(),
    ]
  );
  res.status(201).json({
    token: sign({ role: "Member", sub: rows[0].id }),
    role: "Member",
    name: rows[0].full_name,
    registrationNumber: rows[0].registration_number,
  });
}));

// =====================================================
// BOOTSTRAP
// =====================================================
r.get("/bootstrap", auth(), h(async (req, res) => {
  const financialYear = await financialYearValue();
  if (req.user.role === "Administrator") {
    const [admins, members, savings, ing, loans, reps, exps, penalties, supportThreads] = await Promise.all([
      pool.query("SELECT id, username, role FROM admin_users ORDER BY id"),
      pool.query(`SELECT ${MEMBER_COLS} FROM members ORDER BY id`),
      pool.query("SELECT * FROM savings ORDER BY payment_date DESC, id DESC"),
      pool.query("SELECT * FROM ingoboka ORDER BY payment_date DESC, id DESC"),
      pool.query("SELECT * FROM loans ORDER BY id DESC"),
      pool.query("SELECT * FROM repayments ORDER BY payment_date DESC, id DESC"),
      pool.query("SELECT * FROM expenses ORDER BY expense_date DESC, id DESC"),
      pool.query("SELECT * FROM penalty_charges ORDER BY charge_date DESC, id DESC"),
      loadSupportThreads(),
    ]);
    const me = admins.rows.find((a) => a.id === req.user.sub);
    if (!me) throw new HttpError(401, "Account no longer exists.");
    return res.json({
      user: { role: "Administrator", username: me.username },
      financialYear,
      data: {
        adminUsers: admins.rows.map((a) => ({ id: a.id, username: a.username, role: a.role })),
        members: members.rows.map((x) => mapMember(x)),
        savings: savings.rows.map(mapSaving),
        ingoboka: ing.rows.map(mapIngoboka),
        loans: loans.rows.map(mapLoan),
        repayments: reps.rows.map(mapRepayment),
        expenses: exps.rows.map(mapExpense),
        penaltyCharges: penalties.rows.map(mapPenaltyCharge),
        supportThreads,
      },
    });
  }

  const mid = req.user.sub;
  const me = await pool.query(`SELECT ${MEMBER_COLS}, passport_photo FROM members WHERE id = $1 AND is_active = TRUE`, [mid]);
  if (!me.rows[0]) throw new HttpError(401, "Account no longer exists.");
  const [savings, ing, loans, reps, penalties, supportThreads] = await Promise.all([
    pool.query("SELECT * FROM savings WHERE member_id = $1 ORDER BY payment_date DESC, id DESC", [mid]),
    pool.query("SELECT * FROM ingoboka WHERE member_id = $1 ORDER BY payment_date DESC, id DESC", [mid]),
    pool.query("SELECT * FROM loans WHERE member_id = $1 ORDER BY id DESC", [mid]),
    pool.query(
      `SELECT rp.* FROM repayments rp JOIN loans l ON l.id = rp.loan_id
        WHERE l.member_id = $1 ORDER BY rp.payment_date DESC, rp.id DESC`,
      [mid]
    ),
    pool.query("SELECT * FROM penalty_charges WHERE member_id = $1 ORDER BY charge_date DESC, id DESC", [mid]),
    loadSupportThreads(mid),
  ]);
  const member = mapMember(me.rows[0], me.rows[0].passport_photo || "");
  res.json({
    user: { role: "Member", memberId: member.id, fullName: member.fullName },
    financialYear,
    data: {
      adminUsers: [],
      members: [member],
      savings: savings.rows.map(mapSaving),
      ingoboka: ing.rows.map(mapIngoboka),
      loans: loans.rows.map(mapLoan),
      repayments: reps.rows.map(mapRepayment),
      expenses: [],
      penaltyCharges: penalties.rows.map(mapPenaltyCharge),
      supportThreads,
    },
  });
}));

// =====================================================
// FINANCIAL YEAR
// =====================================================
r.put("/admin/financial-year", auth("Administrator"), h(async (req, res) => {
  const year = int(req.body.year, "Financial year", { min: 2025, max: 9999 });
  await pool.query(
    `INSERT INTO dba_admin_settings (key, value) VALUES ('financial_year', $1)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [String(year)]
  );
  res.json({ year });
}));

r.get("/financial-year-summary", auth("Administrator", "Member"), h(async (req, res) => {
  const year = int(req.query.year, "Financial year", { min: 2025, max: 9999 });
  const memberOnly = req.user.role === "Member";
  const { rows } = await pool.query(
    `WITH period_savings AS (
       SELECT member_id,
         COALESCE(SUM(umugabane * $1::bigint) FILTER (WHERE month >= $2 AND month < $3), 0) AS year_umugabane,
         COALESCE(SUM(umugabane * $1::bigint) FILTER (WHERE payment_date <= CURRENT_DATE), 0) AS cumulative_umugabane,
         COALESCE(SUM(ubwizigame * $1::bigint) FILTER (WHERE month >= $2 AND month < $3), 0) AS year_ubwizigame,
         COALESCE(SUM(ubwizigame * $1::bigint), 0) AS cumulative_ubwizigame,
         COALESCE(SUM(normal_saving) FILTER (WHERE month >= $2 AND month < $3), 0) AS year_savings,
         COALESCE(SUM(normal_saving), 0) AS cumulative_savings,
         COALESCE(SUM(penalty) FILTER (WHERE month >= $2 AND month < $3), 0) AS year_savings_penalties,
         COALESCE(SUM(penalty), 0) AS cumulative_savings_penalties
       FROM savings
       WHERE month >= '2025-01' AND month < $3
       GROUP BY member_id
     ),
     period_charges AS (
       SELECT member_id,
         COALESCE(SUM(amount) FILTER (WHERE charge_date >= make_date($4, 1, 1)
           AND charge_date < make_date($4 + 1, 1, 1)), 0) AS year_penalties,
         COALESCE(SUM(amount), 0) AS cumulative_penalties
       FROM penalty_charges
       WHERE charge_date >= DATE '2025-01-01' AND charge_date < make_date($4 + 1, 1, 1)
       GROUP BY member_id
     ),
     period_interest AS (
       SELECT l.member_id,
         COALESCE(SUM(r.interest_paid) FILTER (WHERE r.payment_date >= make_date($4, 1, 1)
           AND r.payment_date < make_date($4 + 1, 1, 1)), 0) AS year_interest,
         COALESCE(SUM(r.interest_paid), 0) AS cumulative_interest
       FROM repayments r
       JOIN loans l ON l.id = r.loan_id
       WHERE r.payment_date >= DATE '2025-01-01' AND r.payment_date < make_date($4 + 1, 1, 1)
       GROUP BY l.member_id
     )
     SELECT m.id AS member_id, m.full_name, m.registration_number,
       COALESCE(s.year_umugabane, 0) AS year_umugabane,
       COALESCE(s.cumulative_umugabane, 0) AS cumulative_umugabane,
       COALESCE(s.year_ubwizigame, 0) AS year_ubwizigame,
       COALESCE(s.cumulative_ubwizigame, 0) AS cumulative_ubwizigame,
       COALESCE(s.year_savings, 0) AS year_savings,
       COALESCE(s.cumulative_savings, 0) AS cumulative_savings,
       COALESCE(s.year_savings_penalties, 0) + COALESCE(c.year_penalties, 0) AS year_penalties,
       COALESCE(s.cumulative_savings_penalties, 0) + COALESCE(c.cumulative_penalties, 0) AS cumulative_penalties,
       COALESCE(i.year_interest, 0) AS year_interest,
       COALESCE(i.cumulative_interest, 0) AS cumulative_interest
     FROM members m
     LEFT JOIN period_savings s ON s.member_id = m.id
     LEFT JOIN period_charges c ON c.member_id = m.id
     LEFT JOIN period_interest i ON i.member_id = m.id
     WHERE ($5::boolean = false OR m.id = $6)
     ORDER BY m.full_name, m.id`,
    [
      UMUGABANE_VALUE,
      `${year}-01`,
      `${year + 1}-01`,
      year,
      memberOnly,
      memberOnly ? req.user.sub : null,
    ]
  );
  const members = rows.map(mapFinancialYearSummary);
  const totals = members.reduce((out, member) => {
    for (const key of [
      "yearUmugabane", "cumulativeUmugabane", "yearUbwizigame", "cumulativeUbwizigame",
      "yearSavings", "cumulativeSavings", "yearPenalties", "cumulativePenalties",
      "yearInterest", "cumulativeInterest",
    ]) out[key] += member[key];
    return out;
  }, {
    yearUmugabane: 0, cumulativeUmugabane: 0, yearUbwizigame: 0, cumulativeUbwizigame: 0,
    yearSavings: 0, cumulativeSavings: 0, yearPenalties: 0, cumulativePenalties: 0,
    yearInterest: 0, cumulativeInterest: 0,
  });
  res.json({ year, cumulativeFrom: 2025, members, totals });
}));

// =====================================================
// ADMIN: MEMBERS
// =====================================================
r.post("/members", auth("Administrator"), h(async (req, res) => {
  const fullName = text(req.body.fullName, 120);
  const phone = text(req.body.phone, 30);
  if (!fullName || !phone) throw new HttpError(400, "Full name and phone number are required.");
  const umugabane = int(req.body.umugabane ?? 1, "Umugabane", { min: 1, max: 10 });
  const ubwizigame = int(req.body.ubwizigame ?? 0, "Ubwizigame", { min: 0, max: 10 });
  const given = String(req.body.password || "");
  if (given && given.length < 4) throw new HttpError(400, "Password must be at least 4 characters.");
  const password = given || randomPassword();

  const { rows } = await pool.query(
    `INSERT INTO members (full_name, phone, email, national_id, umugabane, ubwizigame, password_hash, adherence_month, registered)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${MEMBER_COLS}`,
    [fullName, phone, text(req.body.email, 120), text(req.body.nationalId, 30), umugabane, ubwizigame,
     await bcrypt.hash(password, 10), todayStr().slice(0, 7), todayStr()]
  );
  res.status(201).json({ member: mapMember(rows[0]), generatedPassword: given ? null : password });
}));

r.put("/members/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Member", { min: 1 });
  const umugabane = int(req.body.umugabane ?? 1, "Umugabane", { min: 1, max: 10 });
  const ubwizigame = int(req.body.ubwizigame ?? 0, "Ubwizigame", { min: 0, max: 10 });
  const adherenceMonth = req.body.adherenceMonth ? req.body.adherenceMonth : null;
  if (adherenceMonth && !isMonth(adherenceMonth)) throw new HttpError(400, "Starting month is invalid.");
  if (req.body.registered && !isDate(req.body.registered)) throw new HttpError(400, "Registration date is invalid.");
  const address = req.body.address || {};
  const nextOfKin = req.body.nextOfKin || {};
  const cleanAddress = {
    district: text(address.district, 80), sector: text(address.sector, 80),
    cell: text(address.cell, 80), village: text(address.village, 80),
  };
  const cleanNextOfKin = {
    fullName: text(nextOfKin.fullName, 120), relationship: text(nextOfKin.relationship, 60),
    phone: text(nextOfKin.phone, 30), email: text(nextOfKin.email, 120),
    district: text(nextOfKin.district, 80), sector: text(nextOfKin.sector, 80),
    cell: text(nextOfKin.cell, 80), village: text(nextOfKin.village, 80),
  };
  const { rows } = await pool.query(
    `UPDATE members SET
        full_name = COALESCE(NULLIF($1,''), full_name),
        phone     = COALESCE(NULLIF($2,''), phone),
        email     = $3,
        national_id = COALESCE(NULLIF($4,''), national_id),
        umugabane = $5,
        ubwizigame = $6,
        adherence_month = COALESCE($7, adherence_month),
        registered = COALESCE($8, registered),
        registration_number = COALESCE(NULLIF($9,''), registration_number),
        address = $10::jsonb,
        next_of_kin = $11::jsonb
      WHERE id = $12 RETURNING ${MEMBER_COLS}`,
    [text(req.body.fullName, 120), text(req.body.phone, 30), text(req.body.email, 120),
     text(req.body.nationalId, 30), umugabane, ubwizigame, adherenceMonth,
     req.body.registered || null, text(req.body.registrationNumber, 30),
     JSON.stringify(cleanAddress), JSON.stringify(cleanNextOfKin), id]
  );
  if (!rows[0]) throw new HttpError(404, "Member not found.");
  res.json({ member: mapMember(rows[0]) });
}));

r.put("/members/:id/status", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Member", { min: 1 });
  if (typeof req.body.isActive !== "boolean") throw new HttpError(400, "Choose an active or suspended status.");
  const { rows } = await pool.query(
    `UPDATE members SET is_active=$1 WHERE id=$2 RETURNING ${MEMBER_COLS}`,
    [req.body.isActive, id]
  );
  if (!rows[0]) throw new HttpError(404, "Member not found.");
  res.json({ member: mapMember(rows[0]) });
}));

r.delete("/members/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Member", { min: 1 });
  const { rows } = await pool.query(
    `UPDATE members SET is_active=FALSE WHERE id=$1 RETURNING ${MEMBER_COLS}`,
    [id]
  );
  if (!rows[0]) throw new HttpError(404, "Member not found.");
  res.json({ member: mapMember(rows[0]), retained: true });
}));

r.post("/members/:id/reset-password", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Member", { min: 1 });
  const password = randomPassword();
  const up = await pool.query("UPDATE members SET password_hash = $1 WHERE id = $2", [
    await bcrypt.hash(password, 10),
    id,
  ]);
  if (!up.rowCount) throw new HttpError(404, "Member not found.");
  res.json({ password });
}));

// =====================================================
// ADMIN: SAVINGS & INGOBOKA
// =====================================================
r.post("/savings", auth("Administrator"), h(async (req, res) => {
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const { month, paymentDate } = req.body;
  if (!isMonth(month)) throw new HttpError(400, "Payment month is invalid.");
  if (!isDate(paymentDate)) throw new HttpError(400, "Payment date is invalid.");
  const paymentTime = req.body.paymentTime || new Date().toTimeString().slice(0, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(paymentTime))
    throw new HttpError(400, "Payment time is invalid.");

  const m = (await pool.query("SELECT id, umugabane, ubwizigame FROM members WHERE id = $1", [memberId])).rows[0];
  if (!m) throw new HttpError(404, "Member not found.");

  const normal = int(
    req.body.amount ?? m.umugabane * UMUGABANE_VALUE + m.ubwizigame * UBWIZIGAME_VALUE,
    "Savings amount",
    { min: 1 }
  );
  const day = Number(String(paymentDate).slice(8, 10));
  const penalty = day > PENALTY_AFTER_DAY ? Math.round(normal * PENALTY_RATE) : 0;

  const { rows } = await pool.query(
    `INSERT INTO savings (member_id, month, payment_date, payment_time, umugabane, ubwizigame, normal_saving, penalty, total_received)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [memberId, month, paymentDate, paymentTime, m.umugabane, m.ubwizigame, normal, penalty, normal + penalty]
  );
  res.status(201).json({ saving: mapSaving(rows[0]) });
}));

r.put("/savings/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Saving", { min: 1 });
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  if (!isMonth(req.body.month)) throw new HttpError(400, "Payment month is invalid.");
  if (!isDate(req.body.paymentDate)) throw new HttpError(400, "Payment date is invalid.");
  const paymentTime = req.body.paymentTime || "00:00";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(paymentTime)) throw new HttpError(400, "Payment time is invalid.");
  const normal = int(req.body.amount, "Savings amount", { min: 0 });
  const member = (await pool.query("SELECT umugabane, ubwizigame FROM members WHERE id = $1", [memberId])).rows[0];
  if (!member) throw new HttpError(404, "Member not found.");
  const penalty = int(
    req.body.penalty ?? (Number(req.body.paymentDate.slice(8, 10)) > PENALTY_AFTER_DAY
      ? Math.round(normal * PENALTY_RATE) : 0),
    "Penalty",
    { min: 0 }
  );
  const { rows } = await pool.query(
    `UPDATE savings SET member_id=$1, month=$2, payment_date=$3, payment_time=$4,
       umugabane=$5, ubwizigame=$6, normal_saving=$7, penalty=$8, total_received=$9
     WHERE id=$10 RETURNING *`,
    [memberId, req.body.month, req.body.paymentDate, paymentTime, member.umugabane,
      member.ubwizigame, normal, penalty, normal + penalty, id]
  );
  if (!rows[0]) throw new HttpError(404, "Savings record not found.");
  res.json({ saving: mapSaving(rows[0]) });
}));

r.delete("/savings/:id", auth("Administrator"), h(async (req, res) => {
  const result = await pool.query("DELETE FROM savings WHERE id=$1", [int(req.params.id, "Saving", { min: 1 })]);
  if (!result.rowCount) throw new HttpError(404, "Savings record not found.");
  res.json({ ok: true });
}));

r.post("/admin/penalties", auth("Administrator"), h(async (req, res) => {
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const amount = int(req.body.amount, "Amount", { min: 1 });
  const type = text(req.body.type, 80);
  if (!type) throw new HttpError(400, "Choose a penalty type.");
  if (!isDate(req.body.date)) throw new HttpError(400, "Penalty date is invalid.");
  const { rows } = await pool.query(
    `INSERT INTO penalty_charges (member_id, type, amount, charge_date, note, recorded_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [memberId, type, amount, req.body.date, text(req.body.note, 500), req.user.username || ""]
  );
  res.status(201).json({ penalty: mapPenaltyCharge(rows[0]) });
}));

r.post("/admin/penalties/import-legacy", auth("Administrator"), h(async (req, res) => {
  const records = req.body.records;
  if (!Array.isArray(records) || records.length > 500)
    throw new HttpError(400, "Legacy penalties must be an array of at most 500 records.");
  const imported = await tx(async (c) => {
    let count = 0;
    for (const record of records) {
      const legacyId = text(record?.id, 100);
      const memberId = int(record?.memberId, "Member", { min: 1 });
      const amount = int(record?.amount, "Amount", { min: 1 });
      const type = text(record?.type, 80);
      if (!legacyId || !type || !isDate(record?.date))
        throw new HttpError(400, "A legacy penalty has invalid ID, type, or date.");
      const result = await c.query(
        `INSERT INTO penalty_charges (member_id, type, amount, charge_date, note, recorded_by, legacy_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (legacy_id) WHERE legacy_id IS NOT NULL DO NOTHING
         RETURNING id`,
        [memberId, type, amount, record.date, text(record?.note, 500), req.user.username || "", legacyId]
      );
      count += result.rowCount;
    }
    return count;
  });
  res.json({ imported });
}));

r.put("/admin/penalties/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Penalty", { min: 1 });
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const amount = int(req.body.amount, "Amount", { min: 1 });
  const type = text(req.body.type, 80);
  if (!type) throw new HttpError(400, "Choose a penalty type.");
  if (!isDate(req.body.date)) throw new HttpError(400, "Penalty date is invalid.");
  const { rows } = await pool.query(
    `UPDATE penalty_charges SET member_id=$1, type=$2, amount=$3, charge_date=$4, note=$5
     WHERE id=$6 RETURNING *`,
    [memberId, type, amount, req.body.date, text(req.body.note, 500), id]
  );
  if (!rows[0]) throw new HttpError(404, "Penalty not found.");
  res.json({ penalty: mapPenaltyCharge(rows[0]) });
}));

r.delete("/admin/penalties/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Penalty", { min: 1 });
  const result = await pool.query("DELETE FROM penalty_charges WHERE id = $1", [id]);
  if (!result.rowCount) throw new HttpError(404, "Penalty not found.");
  res.json({ ok: true });
}));

r.post("/ingoboka", auth("Administrator"), h(async (req, res) => {
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const amount = int(req.body.amount, "Amount", { min: 0 });
  if (amount < INGOBOKA_MIN) throw new HttpError(400, "Ingoboka amount cannot be less than 2,000 RWF.");
  if (!isMonth(req.body.month)) throw new HttpError(400, "Month is invalid.");
  if (!isDate(req.body.paymentDate)) throw new HttpError(400, "Payment date is invalid.");
  const { rows } = await pool.query(
    `INSERT INTO ingoboka (member_id, month, payment_date, amount) VALUES ($1,$2,$3,$4) RETURNING *`,
    [memberId, req.body.month, req.body.paymentDate, amount]
  );
  res.status(201).json({ ingoboka: mapIngoboka(rows[0]) });
}));

r.put("/ingoboka/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Ingoboka", { min: 1 });
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const amount = int(req.body.amount, "Amount", { min: INGOBOKA_MIN });
  if (!isMonth(req.body.month)) throw new HttpError(400, "Month is invalid.");
  if (!isDate(req.body.paymentDate)) throw new HttpError(400, "Payment date is invalid.");
  const { rows } = await pool.query(
    `UPDATE ingoboka SET member_id=$1, month=$2, payment_date=$3, amount=$4 WHERE id=$5 RETURNING *`,
    [memberId, req.body.month, req.body.paymentDate, amount, id]
  );
  if (!rows[0]) throw new HttpError(404, "Ingoboka record not found.");
  res.json({ ingoboka: mapIngoboka(rows[0]) });
}));

r.delete("/ingoboka/:id", auth("Administrator"), h(async (req, res) => {
  const result = await pool.query("DELETE FROM ingoboka WHERE id=$1", [int(req.params.id, "Ingoboka", { min: 1 })]);
  if (!result.rowCount) throw new HttpError(404, "Ingoboka record not found.");
  res.json({ ok: true });
}));

// =====================================================
// LOANS & REPAYMENTS
// =====================================================
r.post("/loans", auth("Administrator"), h(async (req, res) => {
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const principal = int(req.body.principal, "Loan amount", { min: 1 });
  const months = int(req.body.months || 1, "Loan period", { min: 1, max: 120 });
  const loan = await tx((c) =>
    createLoan(c, { memberId, principal, months, purpose: text(req.body.purpose, 300), bankName: "", bankAccount: "" })
  );
  res.status(201).json({ loan });
}));

r.put("/loans/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Loan", { min: 1 });
  const memberId = int(req.body.memberId, "Member", { min: 1 });
  const principal = int(req.body.principal, "Loan amount", { min: 1 });
  const months = int(req.body.months, "Loan period", { min: 1, max: 120 });
  const rate = Number(req.body.rate);
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) throw new HttpError(400, "Interest rate is invalid.");
  const status = text(req.body.status, 20).toUpperCase();
  if (!["PENDING", "APPROVED", "REJECTED", "PAID"].includes(status))
    throw new HttpError(400, "Loan status is invalid.");
  const applicationDate = req.body.applicationDate;
  const approvedDate = req.body.approvedDate || null;
  if (applicationDate && !isDate(applicationDate)) throw new HttpError(400, "Application date is invalid.");
  if (approvedDate && !isDate(approvedDate)) throw new HttpError(400, "Approval date is invalid.");
  const updated = await tx(async (c) => {
    const loan = (await c.query("SELECT id FROM loans WHERE id=$1 FOR UPDATE", [id])).rows[0];
    if (!loan) throw new HttpError(404, "Loan not found.");
    const paid = Number((await c.query(
      "SELECT COALESCE(SUM(principal_paid),0) AS paid FROM repayments WHERE loan_id=$1",
      [id]
    )).rows[0].paid);
    if (paid > principal) throw new HttpError(400, "Loan principal cannot be less than capital already repaid.");
    if (status === "PAID" && paid < principal)
      throw new HttpError(400, "A loan can only be marked paid after its full principal has been repaid.");
    if (status === "APPROVED" && paid >= principal)
      throw new HttpError(400, "A fully repaid loan must use the paid status.");
    const { rows } = await c.query(
      `UPDATE loans SET member_id=$1, principal=$2, months=$3, rate=$4, purpose=$5,
         bank_name=$6, bank_account=$7, application_date=$8, approved_date=$9, status=$10
       WHERE id=$11 RETURNING *`,
      [memberId, principal, months, rate, text(req.body.purpose, 300),
        text(req.body.bankName, 80), text(req.body.bankAccount, 40),
        applicationDate || null, approvedDate, status, id]
    );
    return mapLoan(rows[0]);
  });
  res.json({ loan: updated });
}));

r.delete("/loans/:id", auth("Administrator"), h(async (req, res) => {
  const result = await pool.query("DELETE FROM loans WHERE id=$1", [int(req.params.id, "Loan", { min: 1 })]);
  if (!result.rowCount) throw new HttpError(404, "Loan not found.");
  res.json({ ok: true });
}));

r.post("/loans/:id/approve", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Loan", { min: 1 });
  const loan = await tx(async (c) => {
    const l = (await c.query("SELECT * FROM loans WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!l) throw new HttpError(404, "Loan not found.");
    if (l.status !== "PENDING") throw new HttpError(400, "Only pending loans can be approved.");
    const cap = await loanCapacity(c, l.member_id);
    if (l.principal > cap.available)
      throw new HttpError(400, `Loan exceeds the member's available limit (${cap.available.toLocaleString()} RWF).`);
    const up = await c.query(
      "UPDATE loans SET status = 'APPROVED', approved_date = $1 WHERE id = $2 RETURNING *",
      [todayStr(), id]
    );
    return mapLoan(up.rows[0]);
  });
  res.json({ loan });
}));

r.post("/loans/:id/reject", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Loan", { min: 1 });
  const up = await pool.query(
    "UPDATE loans SET status = 'REJECTED' WHERE id = $1 AND status = 'PENDING' RETURNING *",
    [id]
  );
  if (!up.rows[0]) throw new HttpError(400, "Only pending loans can be rejected.");
  res.json({ loan: mapLoan(up.rows[0]) });
}));

r.post("/repayments", auth("Administrator"), h(async (req, res) => {
  const loanId = int(req.body.loanId, "Loan", { min: 1 });
  const principalPaid = int(req.body.principalPaid || 0, "Capital amount", { min: 0 });
  const interestPaid = int(req.body.interestPaid || 0, "Interest amount", { min: 0 });
  if (principalPaid <= 0 && interestPaid <= 0)
    throw new HttpError(400, "Enter a capital or interest amount.");
  if (!isDate(req.body.date)) throw new HttpError(400, "Payment date is invalid.");

  const out = await tx(async (c) => {
    const loan = (await c.query("SELECT * FROM loans WHERE id = $1 FOR UPDATE", [loanId])).rows[0];
    if (!loan) throw new HttpError(404, "Loan not found.");
    if (loan.status !== "APPROVED") throw new HttpError(400, "Repayments can only be made on approved loans.");
    const paid = (await c.query(
      "SELECT COALESCE(SUM(principal_paid),0) AS p FROM repayments WHERE loan_id = $1", [loanId]
    )).rows[0].p;
    const balance = loan.principal - Number(paid);
    if (principalPaid > balance)
      throw new HttpError(400, `Capital exceeds the outstanding balance (${balance.toLocaleString()} RWF).`);
    const rep = (await c.query(
      `INSERT INTO repayments (loan_id, principal_paid, interest_paid, payment_date)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [loanId, principalPaid, interestPaid, req.body.date]
    )).rows[0];
    if (balance - principalPaid <= 0)
      await c.query("UPDATE loans SET status = 'PAID' WHERE id = $1", [loanId]);
    return mapRepayment(rep);
  });
  res.status(201).json({ repayment: out });
}));

r.put("/repayments/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Repayment", { min: 1 });
  const loanId = int(req.body.loanId, "Loan", { min: 1 });
  const principalPaid = int(req.body.principalPaid, "Capital amount", { min: 0 });
  const interestPaid = int(req.body.interestPaid, "Interest amount", { min: 0 });
  if (principalPaid <= 0 && interestPaid <= 0) throw new HttpError(400, "Enter a capital or interest amount.");
  if (!isDate(req.body.date)) throw new HttpError(400, "Payment date is invalid.");
  await tx(async (c) => {
    const loan = (await c.query("SELECT id, principal, status FROM loans WHERE id=$1 FOR UPDATE", [loanId])).rows[0];
    if (!loan) throw new HttpError(404, "Loan not found.");
    if (!["APPROVED", "PAID"].includes(loan.status))
      throw new HttpError(400, "A repayment can only be linked to an approved or paid loan.");
    const previous = (await c.query("SELECT loan_id FROM repayments WHERE id=$1 FOR UPDATE", [id])).rows[0];
    if (!previous) throw new HttpError(404, "Repayment not found.");
    const otherPaid = (await c.query(
      "SELECT COALESCE(SUM(principal_paid),0) AS paid FROM repayments WHERE loan_id=$1 AND id<>$2",
      [loanId, id]
    )).rows[0].paid;
    if (principalPaid + Number(otherPaid) > Number(loan.principal))
      throw new HttpError(400, "Capital payments cannot exceed the loan principal.");
    const { rows } = await c.query(
      `UPDATE repayments SET loan_id=$1, principal_paid=$2, interest_paid=$3, payment_date=$4
       WHERE id=$5 RETURNING *`,
      [loanId, principalPaid, interestPaid, req.body.date, id]
    );
    if (Number(previous.loan_id) !== loanId) {
      await c.query(
        `UPDATE loans SET status = CASE
           WHEN status='PAID' AND (SELECT COALESCE(SUM(principal_paid),0) FROM repayments WHERE loan_id=loans.id) < principal THEN 'APPROVED'
           WHEN status='APPROVED' AND (SELECT COALESCE(SUM(principal_paid),0) FROM repayments WHERE loan_id=loans.id) >= principal THEN 'PAID'
           ELSE status END
         WHERE id=$1`,
        [previous.loan_id]
      );
    }
    await c.query(
      `UPDATE loans SET status = CASE
         WHEN status='PAID' AND (SELECT COALESCE(SUM(principal_paid),0) FROM repayments WHERE loan_id=loans.id) < principal THEN 'APPROVED'
         WHEN status='APPROVED' AND (SELECT COALESCE(SUM(principal_paid),0) FROM repayments WHERE loan_id=loans.id) >= principal THEN 'PAID'
         ELSE status END
       WHERE id=$1`,
      [loanId]
    );
    return mapRepayment(rows[0]);
  });
  const updated = (await pool.query("SELECT * FROM repayments WHERE id=$1", [id])).rows[0];
  res.json({ repayment: mapRepayment(updated) });
}));

r.delete("/repayments/:id", auth("Administrator"), h(async (req, res) => {
  await tx(async (c) => {
    const repayment = (await c.query("DELETE FROM repayments WHERE id=$1 RETURNING loan_id", [
      int(req.params.id, "Repayment", { min: 1 }),
    ])).rows[0];
    if (!repayment) throw new HttpError(404, "Repayment not found.");
    await c.query(
      `UPDATE loans SET status = CASE
         WHEN status='PAID' AND (SELECT COALESCE(SUM(principal_paid),0) FROM repayments WHERE loan_id=loans.id) < principal THEN 'APPROVED'
         WHEN status='APPROVED' AND (SELECT COALESCE(SUM(principal_paid),0) FROM repayments WHERE loan_id=loans.id) >= principal THEN 'PAID'
         ELSE status END
       WHERE id=$1`,
      [repayment.loan_id]
    );
  });
  res.json({ ok: true });
}));

// =====================================================
// EXPENSES
// =====================================================
r.post("/expenses", auth("Administrator"), h(async (req, res) => {
  const amount = int(req.body.amount, "Amount", { min: 1 });
  const category = text(req.body.category, 60);
  if (!category) throw new HttpError(400, "Choose an expense category.");
  if (!isDate(req.body.date)) throw new HttpError(400, "Date is invalid.");
  const { rows } = await pool.query(
    `INSERT INTO expenses (category, amount, expense_date, description, recorded_by)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [category, amount, req.body.date, text(req.body.description, 500), req.user.username || ""]
  );
  res.status(201).json({ expense: mapExpense(rows[0]) });
}));

r.put("/expenses/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Expense", { min: 1 });
  const amount = int(req.body.amount, "Amount", { min: 1 });
  const category = text(req.body.category, 60);
  if (!category) throw new HttpError(400, "Choose an expense category.");
  if (!isDate(req.body.date)) throw new HttpError(400, "Date is invalid.");
  const { rows } = await pool.query(
    `UPDATE expenses SET category=$1, amount=$2, expense_date=$3, description=$4
     WHERE id=$5 RETURNING *`,
    [category, amount, req.body.date, text(req.body.description, 500), id]
  );
  if (!rows[0]) throw new HttpError(404, "Expense not found.");
  res.json({ expense: mapExpense(rows[0]) });
}));

r.delete("/expenses/:id", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Expense", { min: 1 });
  const result = await pool.query("DELETE FROM expenses WHERE id = $1", [id]);
  if (!result.rowCount) throw new HttpError(404, "Expense not found.");
  res.json({ ok: true });
}));

// =====================================================
// ADMIN: ACCOUNT, BACKUP, RESTORE, RESET
// =====================================================
r.post("/admin/password", auth("Administrator"), h(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (String(newPassword || "").length < 8)
    throw new HttpError(400, "New password must be at least 8 characters.");
  const a = (await pool.query("SELECT * FROM admin_users WHERE id = $1", [req.user.sub])).rows[0];
  if (!a || !(await bcrypt.compare(String(currentPassword || ""), a.password_hash)))
    throw new HttpError(400, "Current password is incorrect.");
  await pool.query("UPDATE admin_users SET password_hash = $1 WHERE id = $2", [
    await bcrypt.hash(String(newPassword), 10),
    a.id,
  ]);
  res.json({ ok: true });
}));

const BACKUP_TABLES = {
  members: ["id", "registration_number", "full_name", "phone", "email", "national_id", "umugabane",
    "ubwizigame", "password_hash", "adherence_month", "registered", "passport_photo", "address", "next_of_kin", "is_active"],
  savings: ["id", "member_id", "month", "payment_date", "payment_time", "umugabane", "ubwizigame",
    "normal_saving", "penalty", "total_received"],
  ingoboka: ["id", "member_id", "month", "payment_date", "amount"],
  loans: ["id", "member_id", "principal", "months", "rate", "purpose", "bank_name",
    "bank_account", "application_date", "approved_date", "status"],
  repayments: ["id", "loan_id", "principal_paid", "interest_paid", "payment_date"],
  expenses: ["id", "category", "amount", "expense_date", "description", "recorded_by"],
  penalty_charges: ["id", "member_id", "type", "amount", "charge_date", "note", "recorded_by", "legacy_id"],
  support_threads: ["id", "member_id", "subject", "status", "created_at", "updated_at"],
  support_messages: ["id", "thread_id", "sender_role", "message", "created_at"],
};
const JSON_COLS = new Set(["address", "next_of_kin"]);
const TABLE_ORDER = ["members", "savings", "ingoboka", "loans", "repayments", "expenses", "penalty_charges", "support_threads", "support_messages"];

r.get("/admin/backup", auth("Administrator"), h(async (req, res) => {
  const tables = {};
  for (const t of TABLE_ORDER) {
    const out = await pool.query(`SELECT ${BACKUP_TABLES[t].join(", ")} FROM ${t} ORDER BY id`);
    tables[t] = out.rows;
  }
  res.json({ app: "dba-tontine", version: 4, exportedAt: new Date().toISOString(), tables });
}));

r.post("/admin/restore", auth("Administrator"), h(async (req, res) => {
  const b = req.body;
  if (!b || b.app !== "dba-tontine" || !b.tables)
    throw new HttpError(400, "This is not a valid DBA backup file.");
  for (const t of TABLE_ORDER.filter((table) => !["penalty_charges", "support_threads", "support_messages"].includes(table)))
    if (!Array.isArray(b.tables[t])) throw new HttpError(400, `Backup is missing the "${t}" table.`);
  const backupTables = {
    ...b.tables,
    penalty_charges: b.tables.penalty_charges || [],
    support_threads: b.tables.support_threads || [],
    support_messages: b.tables.support_messages || [],
  };
  for (const t of ["penalty_charges", "support_threads", "support_messages"])
    if (!Array.isArray(backupTables[t])) throw new HttpError(400, `Backup "${t}" data must be an array.`);

  try {
    await tx(async (c) => {
      await c.query(`TRUNCATE ${TABLE_ORDER.join(", ")} RESTART IDENTITY CASCADE`);
      await syncRegSeq(c);
      for (const t of TABLE_ORDER) {
        // older backups have no registration_number: let the database generate it
        const cols = BACKUP_TABLES[t].filter(
          (col) => !(t === "members" && col === "registration_number" && !backupTables[t].every((row) => row.registration_number))
        );
        const sql = `INSERT INTO ${t} (${cols.join(", ")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")})`;
        for (const row of backupTables[t]) {
          await c.query(
            sql,
            cols.map((col) => {
              const v = row[col] ?? null;
              if (t === "members" && col === "is_active" && v === null) return true;
              return JSON_COLS.has(col) && v !== null && typeof v !== "string" ? JSON.stringify(v) : v;
            })
          );
        }
        await c.query(
          `SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 0) + 1, false)`
        );
      }
      await syncRegSeq(c);
    });
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(400, `Backup could not be restored: ${e.message}`);
  }
  res.json({ ok: true });
}));

r.post("/admin/reset", auth("Administrator"), h(async (req, res) => {
  await tx(async (c) => {
    await c.query(`TRUNCATE ${TABLE_ORDER.join(", ")} RESTART IDENTITY CASCADE`);
    await syncRegSeq(c);
  });
  res.json({ ok: true });
}));

// =====================================================
// MEMBER SELF-SERVICE
// =====================================================
r.put("/member/profile", auth("Member"), h(async (req, res) => {
  const b = req.body;
  const addr = b.address || {};
  const kin = b.nextOfKin || {};
  const cleanAddr = {
    district: text(addr.district, 80), sector: text(addr.sector, 80),
    cell: text(addr.cell, 80), village: text(addr.village, 80),
  };
  const cleanKin = {
    fullName: text(kin.fullName, 120), relationship: text(kin.relationship, 60),
    phone: text(kin.phone, 30), email: text(kin.email, 120),
    district: text(kin.district, 80), sector: text(kin.sector, 80),
    cell: text(kin.cell, 80), village: text(kin.village, 80),
  };
  const month = isMonth(b.adherenceMonth) ? b.adherenceMonth : null;
  let photo = null;
  if (typeof b.passportPhoto === "string" && b.passportPhoto) {
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(b.passportPhoto) || b.passportPhoto.length > 3_000_000)
      throw new HttpError(400, "Photo must be a JPG, PNG or WEBP image under 2 MB.");
    photo = b.passportPhoto;
  }

  const { rows } = await pool.query(
    `UPDATE members SET
        full_name = COALESCE(NULLIF($1,''), full_name),
        phone = COALESCE(NULLIF($2,''), phone),
        email = $3, national_id = $4,
        adherence_month = COALESCE($5, adherence_month),
        passport_photo = COALESCE($6, passport_photo),
        address = $7::jsonb, next_of_kin = $8::jsonb
      WHERE id = $9 RETURNING ${MEMBER_COLS}`,
    [text(b.fullName, 120), text(b.phone, 30), text(b.email, 120), text(b.nationalId, 30),
     month, photo, JSON.stringify(cleanAddr), JSON.stringify(cleanKin), req.user.sub]
  );
  if (!rows[0]) throw new HttpError(404, "Member not found.");
  res.json({ member: mapMember(rows[0]) });
}));

r.post("/member/password", auth("Member"), h(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (String(newPassword || "").length < 6)
    throw new HttpError(400, "Password must be at least 6 characters.");
  const m = (await pool.query("SELECT password_hash FROM members WHERE id = $1", [req.user.sub])).rows[0];
  if (!m || !(await bcrypt.compare(String(currentPassword || ""), m.password_hash)))
    throw new HttpError(400, "Current password is incorrect.");
  await pool.query("UPDATE members SET password_hash = $1 WHERE id = $2", [
    await bcrypt.hash(String(newPassword), 10),
    req.user.sub,
  ]);
  res.json({ ok: true });
}));

r.post("/member/support", auth("Member"), h(async (req, res) => {
  const subject = text(req.body.subject, 120);
  const message = text(req.body.message, 5000);
  if (!subject || !message) throw new HttpError(400, "Add a subject and describe the problem.");
  const thread = await tx(async (c) => {
    const created = (await c.query(
      "INSERT INTO support_threads (member_id, subject) VALUES ($1,$2) RETURNING *",
      [req.user.sub, subject]
    )).rows[0];
    await c.query(
      "INSERT INTO support_messages (thread_id, sender_role, message) VALUES ($1,'Member',$2)",
      [created.id, message]
    );
    return created;
  });
  res.status(201).json({ thread: thread.id });
}));

r.post("/member/support/:id/replies", auth("Member"), h(async (req, res) => {
  const id = int(req.params.id, "Support request", { min: 1 });
  const message = text(req.body.message, 5000);
  if (!message) throw new HttpError(400, "Write a message before sending.");
  await tx(async (c) => {
    const thread = (await c.query(
      "SELECT id, status FROM support_threads WHERE id = $1 AND member_id = $2 FOR UPDATE",
      [id, req.user.sub]
    )).rows[0];
    if (!thread) throw new HttpError(404, "Support request not found.");
    if (thread.status === "closed") throw new HttpError(400, "This request is closed. Please create a new request.");
    await c.query(
      "INSERT INTO support_messages (thread_id, sender_role, message) VALUES ($1,'Member',$2)",
      [id, message]
    );
    await c.query("UPDATE support_threads SET updated_at = NOW() WHERE id = $1", [id]);
  });
  res.json({ ok: true });
}));

r.post("/admin/support/:id/replies", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Support request", { min: 1 });
  const message = text(req.body.message, 5000);
  if (!message) throw new HttpError(400, "Write a message before sending.");
  await tx(async (c) => {
    const thread = (await c.query("SELECT id FROM support_threads WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!thread) throw new HttpError(404, "Support request not found.");
    await c.query(
      "INSERT INTO support_messages (thread_id, sender_role, message) VALUES ($1,'Administrator',$2)",
      [id, message]
    );
    await c.query("UPDATE support_threads SET status = 'open', updated_at = NOW() WHERE id = $1", [id]);
  });
  res.json({ ok: true });
}));

r.put("/admin/support/:id/status", auth("Administrator"), h(async (req, res) => {
  const id = int(req.params.id, "Support request", { min: 1 });
  if (!["open", "closed"].includes(req.body.status))
    throw new HttpError(400, "Choose an open or closed status.");
  const result = await pool.query(
    "UPDATE support_threads SET status = $1, updated_at = NOW() WHERE id = $2",
    [req.body.status, id]
  );
  if (!result.rowCount) throw new HttpError(404, "Support request not found.");
  res.json({ ok: true });
}));

r.post("/member/loans", auth("Member"), h(async (req, res) => {
  const principal = int(req.body.amount, "Loan amount", { min: 1 });
  const months = int(req.body.months || 6, "Loan period", { min: 1, max: 120 });
  const bankName = text(req.body.bankName, 80);
  const bankAccount = text(req.body.bankAccount, 40);
  if (!bankName || !bankAccount) throw new HttpError(400, "Enter your bank name and account number.");
  const loan = await tx((c) =>
    createLoan(c, {
      memberId: req.user.sub, principal, months,
      purpose: "Member portal loan request", bankName, bankAccount,
    })
  );
  res.status(201).json({ loan });
}));

app.use("/api", r);
app.use("/", r);

// =====================================================
// 404 + ERROR HANDLING
// =====================================================
app.use((req, res) =>
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
);

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "Upload is too large." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body." });

  if (err.code === "23505") {
    const msg =
      err.constraint === "members_phone_key"
        ? "This phone number is already registered."
        : "This record already exists.";
    return res.status(409).json({ error: msg });
  }
  if (err.code === "23503") return res.status(400).json({ error: "A related record was not found." });

  console.error(err);
  res.status(500).json({ error: "Server error. Please try again." });
});

// =====================================================
// START
// =====================================================
async function prepareDatabase(attempt = 1) {
  try {
    await pool.query(SCHEMA_SQL);

    const adminUser = String(ADMIN_USERNAME || "admin").trim();
    const adminPass = String(ADMIN_PASSWORD || "").trim();
    const forceReset = String(process.env.RESET_ADMIN || "").trim().toLowerCase() === "true";
    let credentialsWereInitialized = false;
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock($1)", [840216]);
      const { rows: setup } = await c.query(
        "SELECT value FROM dba_admin_settings WHERE key = 'admin_credentials_initialized'"
      );
      credentialsWereInitialized = setup.length > 0;
      const shouldSync = forceReset || setup.length === 0;

      if (adminPass && shouldSync) {
        const hash = await bcrypt.hash(adminPass, 10);
        const upd = await c.query(
          "UPDATE admin_users SET password_hash = $1 WHERE LOWER(username) = LOWER($2)",
          [hash, adminUser]
        );
        if (upd.rowCount === 0) {
          const { rows: admins } = await c.query(
            "SELECT id FROM admin_users ORDER BY id FOR UPDATE"
          );
          if (forceReset && admins.length === 1) {
            await c.query(
              "UPDATE admin_users SET username = $1, password_hash = $2 WHERE id = $3",
              [adminUser, hash, admins[0].id]
            );
            console.log(`Administrator credentials synced from environment as "${adminUser}".`);
          } else {
            await c.query(
              "INSERT INTO admin_users (username, password_hash, role) VALUES ($1,$2,'Administrator')",
              [adminUser, hash]
            );
            console.log(`Administrator "${adminUser}" created from environment.`);
          }
        } else {
          console.log(`Administrator "${adminUser}" credentials synced from environment.`);
        }
        await c.query(
          `INSERT INTO dba_admin_settings (key, value)
           VALUES ('admin_credentials_initialized', 'true')
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`
        );
      }
      await c.query("COMMIT");
    } catch (e) {
      try {
        await c.query("ROLLBACK");
      } catch (_) {
        /* Preserve the original initialization error. */
      }
      throw e;
    } finally {
      c.release();
    }

    const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM admin_users");
    if (!adminPass && rows[0].n === 0) {
      console.warn("No admin exists and ADMIN_PASSWORD is not set - set it and restart.");
    } else if (adminPass && credentialsWereInitialized && !forceReset) {
      console.warn(
        "ADMIN_PASSWORD is set, but the existing admin password was not changed. " +
          "Set RESET_ADMIN=true and restart once to sync it."
      );
    }

    const list = await pool.query("SELECT username FROM admin_users ORDER BY id");
    console.log("Admin usernames in database:", list.rows.map((x) => x.username).join(", ") || "(none)");
    console.log("Database ready.");
  } catch (e) {
    console.error(`Database check failed (attempt ${attempt}): ${e.message}`);
    if (attempt < 5) setTimeout(() => prepareDatabase(attempt + 1), 5000 * attempt);
  }
}

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`DBA API running on http://localhost:${PORT}  (routes work at /api/... and /...)`);
  prepareDatabase();
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Stop the other process or set PORT=5001 in .env ` +
        `(then set VITE_API_URL=http://localhost:5001/api in the frontend).`
    );
  } else {
    console.error("Server error:", e);
  }
  process.exit(1);
});

const shutdown = () => server.close(() => pool.end().finally(() => process.exit(0)));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);