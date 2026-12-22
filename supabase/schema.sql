-- Run once in the Supabase SQL Editor.
create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  group_id uuid not null,
  display_name text not null check (char_length(display_name) between 1 and 30),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$')
);
create table public.payments (
  user_id uuid not null references public.members on delete cascade,
  year int not null check (year between 2027 and 2100),
  day int not null check (day between 1 and 365),
  paid_at timestamptz not null default now(),
  primary key (user_id, year, day)
);

-- The signed-in user's group. Security definer avoids a self-referencing rule.
create function public.my_group() returns uuid
language sql stable security definer set search_path = '' as
$$ select group_id from public.members where user_id = auth.uid() $$;
revoke execute on function public.my_group() from public, anon;
grant execute on function public.my_group() to authenticated;

alter table public.members enable row level security;
alter table public.payments enable row level security;

-- Least privilege: no anonymous access, no updates, no editing of paid_at.
revoke all on public.members, public.payments from anon, authenticated;
grant select on public.members, public.payments to authenticated;
grant insert (user_id, year, day), delete on public.payments to authenticated;

create policy "see my group" on public.members for select to authenticated
  using (group_id = public.my_group());
create policy "see group payments" on public.payments for select to authenticated
  using (user_id in (select user_id from public.members));
create policy "add my own" on public.payments for insert to authenticated
  with check (user_id = auth.uid());
create policy "remove my own" on public.payments for delete to authenticated
  using (user_id = auth.uid());

-- After creating both users (Authentication > Users), paste their IDs and run:
-- insert into public.members values
--   ('afacffd7-0efd-4675-ab40-ab4b276e918e', '11111111-1111-1111-1111-111111111111', 'Aldrian', '#1D6B57'),
--   ('3504f8ee-b7c5-45c0-a8ea-62a690fc64ed',  '11111111-1111-1111-1111-111111111111', 'Crissy',  '#A8325A');
