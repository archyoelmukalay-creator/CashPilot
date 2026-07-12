-- 1. Create user_subscriptions table
create table user_subscriptions (
  user_id uuid references auth.users not null primary key,
  status text default 'trial' not null, -- 'trial', 'active', 'past_due', 'paused', 'cancelled'
  lemon_squeezy_customer_id text,
  lemon_squeezy_subscription_id text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Enable Row Level Security (RLS)
alter table user_subscriptions enable row level security;

-- 3. Create select policy so users can read their own status
create policy "Users can view their own subscription" on user_subscriptions
  for select using (auth.uid() = user_id);
