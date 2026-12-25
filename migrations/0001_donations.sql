-- Atlas donation records. Stripe remains the payment processor and source of truth.
-- Never store card numbers, CVCs, or other payment credentials in Atlas.
create table if not exists donations (
  checkout_session_id text primary key,
  stripe_customer_id text,
  stripe_subscription_id text,
  stripe_payment_intent_id text,
  amount_total integer not null check (amount_total > 0),
  currency text not null default 'usd',
  frequency text not null check (frequency in ('once', 'monthly')),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'active', 'failed', 'canceled')),
  donor_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_payment_at timestamptz
);

create index if not exists donations_subscription_idx
  on donations (stripe_subscription_id);
create index if not exists donations_created_at_idx
  on donations (created_at desc);
