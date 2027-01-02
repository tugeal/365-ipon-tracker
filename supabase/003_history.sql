-- Run once in the Supabase SQL Editor, after 002_trackers.sql.
begin;

create table public.history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  year int not null,
  day int not null check (day between 1 and 365),
  action text not null check (action in ('saved', 'removed')),
  at timestamptz not null default now()
);
create index on public.history (user_id, year, id desc);

-- Read only for the app. Only the trigger below writes.
alter table public.history enable row level security;
revoke all on public.history from anon, authenticated;
grant select on public.history to authenticated;
create policy "see tracker history" on public.history for select to authenticated
  using (user_id in (select user_id from public.members));

create function public.log_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.history (user_id, year, day, action)
      values (new.user_id, new.year, new.day, 'saved');
  -- Skip when the whole account is being deleted.
  elsif exists (select 1 from auth.users where id = old.user_id) then
    insert into public.history (user_id, year, day, action)
      values (old.user_id, old.year, old.day, 'removed');
  end if;
  return null;
end $$;
revoke execute on function public.log_payment() from public, anon, authenticated;

create trigger log_payment after insert or delete on public.payments
  for each row execute function public.log_payment();

-- Copy in coins ticked before this log existed, oldest first.
insert into public.history (user_id, year, day, action, at)
  select user_id, year, day, 'saved', paid_at from public.payments order by paid_at;

commit;
