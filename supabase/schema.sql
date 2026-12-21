-- Publicly shareable reports (NO PII columns)
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  workload_json jsonb not null,
  report_json jsonb not null,
  current_monthly_spend numeric(12, 2) not null,
  monthly_self_serve_savings numeric(12, 2) not null,
  annual_self_serve_savings numeric(12, 2) not null,
  created_at timestamptz not null default now()
);

-- Private lead capture table (never queried by public report routes)
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references reports(id) on delete set null,
  email text not null,
  company_name text,
  role text,
  spend_band text,
  lead_type text not null default 'report_save', -- 'report_save' | 'price_alert' | 'meterline_call'
  created_at timestamptz not null default now()
);

-- Per-IP rate limiting bucket (1-hour windows)
create table if not exists rate_limits (
  ip_hash text not null,
  endpoint text not null,
  window_start timestamptz not null,
  request_count int not null default 1,
  primary key (ip_hash, endpoint, window_start)
);

-- Daily LLM spend ledger (hard cap at $2.00/day, well under $5/day limit)
create table if not exists llm_daily_spend (
  spend_date date primary key default current_date,
  reserved_usd numeric(10, 6) not null default 0
);

-- Atomic RPC: reserve worst-case cost before calling the LLM
create or replace function reserve_llm_budget(p_amount numeric, p_daily_cap numeric default 2.00)
returns boolean
language plpgsql
as $$
declare
  v_current numeric;
begin
  insert into llm_daily_spend (spend_date, reserved_usd)
  values (current_date, 0)
  on conflict (spend_date) do nothing;

  select reserved_usd into v_current
  from llm_daily_spend
  where spend_date = current_date
  for update;

  if v_current + p_amount > p_daily_cap then
    return false;
  end if;

  update llm_daily_spend
  set reserved_usd = reserved_usd + p_amount
  where spend_date = current_date;

  return true;
end;
$$;

-- Atomic RPC: increment per-IP hourly rate limit bucket without check-then-upsert races
create or replace function consume_rate_limit(
  p_ip_hash text,
  p_endpoint text,
  p_window_start timestamptz,
  p_max_requests int
)
returns boolean
language plpgsql
as $$
declare
  v_count int;
begin
  insert into rate_limits (ip_hash, endpoint, window_start, request_count)
  values (p_ip_hash, p_endpoint, p_window_start, 1)
  on conflict (ip_hash, endpoint, window_start) do update
    set request_count = rate_limits.request_count + 1
    where rate_limits.request_count < p_max_requests
  returning request_count into v_count;

  return v_count is not null;
end;
$$;

NOTIFY pgrst, 'reload schema';
