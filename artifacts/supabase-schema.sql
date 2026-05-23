-- Nexus Trade OS: Supabase / PostgreSQL Database Schema Definition
-- Bu sorguyu Supabase SQL Editor paneline doğrudan yapıştırıp çalıştırabilirsiniz.

-- 1. Enums Tanımlamaları
CREATE TYPE user_role AS ENUM ('admin', 'trader', 'viewer');
CREATE TYPE exchange_mode AS ENUM ('live', 'testnet', 'paper');
CREATE TYPE order_side AS ENUM ('buy', 'sell');
CREATE TYPE order_type AS ENUM ('market', 'limit', 'stop_market', 'stop_limit');
CREATE TYPE order_status AS ENUM ('pending', 'open', 'filled', 'cancelled', 'rejected', 'partial');

-- 2. Users Tablosu
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'trader',
  totp_secret TEXT,
  totp_enabled BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMP WITH TIME ZONE
);

-- 3. Exchanges (Borsalar) Tablosu
CREATE TABLE IF NOT EXISTS exchanges (
  id TEXT PRIMARY KEY,
  exchange TEXT NOT NULL,
  label TEXT NOT NULL,
  mode exchange_mode NOT NULL DEFAULT 'paper',
  is_active BOOLEAN NOT NULL DEFAULT true,
  api_key_enc TEXT,
  api_secret_enc TEXT,
  passphrase_enc TEXT,
  has_api_key BOOLEAN NOT NULL DEFAULT false,
  ws_connected BOOLEAN NOT NULL DEFAULT false,
  latency_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 4. Agents (Yapay Zeka Ajanları) Tablosu
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  role TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  exchange_ids TEXT NOT NULL DEFAULT '[]',
  agent_type TEXT NOT NULL DEFAULT 'llm',
  market_types TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- 5. Orders (Emirler) Tablosu
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  exchange_id TEXT NOT NULL,
  exchange_oid TEXT,
  exchange TEXT NOT NULL,
  sym TEXT NOT NULL,
  side order_side NOT NULL,
  type order_type NOT NULL,
  qty REAL NOT NULL,
  px REAL,
  avg_fill_px REAL,
  filled_qty REAL DEFAULT 0,
  fee REAL DEFAULT 0,
  status order_status NOT NULL DEFAULT 'pending',
  is_paper TEXT DEFAULT 'false',
  placed_by TEXT,
  strategy_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  filled_at TIMESTAMP WITH TIME ZONE
);

-- 6. Positions (Açık Futures Pozisyonları) Tablosu
CREATE TABLE IF NOT EXISTS positions (
  id TEXT PRIMARY KEY,
  exchange_id TEXT NOT NULL,
  exchange TEXT NOT NULL,
  sym TEXT NOT NULL,
  side TEXT NOT NULL, -- 'long' | 'short'
  qty REAL NOT NULL,
  entry_px REAL NOT NULL,
  mark_px REAL NOT NULL,
  liq_px REAL,
  leverage REAL DEFAULT 1,
  unrealized_pnl REAL DEFAULT 0,
  realized_pnl REAL DEFAULT 0,
  is_paper BOOLEAN NOT NULL DEFAULT false,
  opened_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMP WITH TIME ZONE,
  is_open BOOLEAN NOT NULL DEFAULT true
);

-- İlk Yönetici Hesabı (Şifre: admin) veya test hesabı tohumlaması
INSERT INTO users (id, email, password_hash, role, is_active)
VALUES ('admin-1', 'admin@nexus.local', '$2a$12$t4jQ69n0L5G1OAgS7p6rW.OPhC/P6qjX2JjZ/9mO.B1iL38mZl5M.', 'admin', true)
ON CONFLICT (email) DO NOTHING;
