-- ============================================================
-- Nadzif Finance Tracker - Supabase Database Schema (Vercel Sync)
-- Jalankan file ini di: Supabase Dashboard > SQL Editor > Run
-- ============================================================

-- ============================================================
-- TABEL TRANSACTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'default',
  type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'saving')),
  action TEXT DEFAULT 'deposit' CHECK (action IN ('deposit', 'withdraw')),
  date DATE NOT NULL,
  category TEXT NOT NULL,
  amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
  notes TEXT DEFAULT '',
  goal_id TEXT,
  goal_title TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABEL SAVINGS GOALS (Target Pembelian Impian)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'default',
  title TEXT NOT NULL,
  icon TEXT DEFAULT '🎯',
  category TEXT DEFAULT 'lainnya',
  target_amount NUMERIC(15, 2) NOT NULL CHECK (target_amount > 0),
  allocated_amount NUMERIC(15, 2) DEFAULT 0,
  target_date DATE,
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'ready', 'completed')),
  completed_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TABEL INITIAL BALANCES (Saldo Awal Tabungan & Dana Darurat)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.initial_balances (
  owner_id TEXT PRIMARY KEY DEFAULT 'default',
  tabungan NUMERIC(15, 2) DEFAULT 0,
  uang_darurat NUMERIC(15, 2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- Akses dilakukan melalui Vercel Serverless Function (/api/finance)
-- menggunakan SUPABASE_SERVICE_ROLE_KEY sehingga aman dari browser.
-- ============================================================
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initial_balances ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- INDEX untuk performa query
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_transactions_owner_date ON public.transactions (owner_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_savings_goals_owner ON public.savings_goals (owner_id);
