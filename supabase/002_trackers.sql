-- Run once, after schema.sql. Keeps existing members and coins.
begin;
alter table public.members rename column group_id to tracker_id;
alter table public.members add column joined_at timestamptz not null default now();
create table public.trackers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  owner uuid not null
);
insert into public.trackers (id, owner)
  select distinct on (tracker_id) tracker_id, user_id from public.members order by tracker_id, display_name;
alter table public.members add foreign key (tracker_id) references public.trackers;
-- Coins belong to the person, not the membership.
alter table public.payments drop constraint payments_user_id_fkey,
  add foreign key (user_id) references auth.users on delete cascade;

create or replace function public.my_group() returns uuid
language sql stable security definer set search_path = '' as
$$ select tracker_id from public.members where user_id = auth.uid() $$;

alter table public.trackers enable row level security;
revoke all on public.trackers from anon, authenticated;
grant select on public.trackers to authenticated;
create policy "see my tracker" on public.trackers for select to authenticated
  using (id = public.my_group());

-- One function adds members: no code = new tracker, code = join.
create function public.enter_tracker(p_name text, p_code text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare t uuid; c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_code is null then
    insert into public.trackers (owner) values (auth.uid()) returning id into t;
  else
    select id into t from public.trackers where code = upper(trim(p_code)) for update;
    if t is null then raise exception 'Invite code not found'; end if;
    if (select count(*) from public.members where tracker_id = t) >= 10 then
      raise exception 'That tracker is full';
    end if;
  end if;
  select x into c from unnest(array['#1D6B57','#A8325A','#2456A6','#8A4B08','#6B3FA0',
    '#0B6E79','#9B1C1C','#4D5B0F','#7A2E6E','#374151']) x
    where x not in (select color from public.members where tracker_id = t) limit 1;
  insert into public.members (user_id, tracker_id, display_name, color)
    values (auth.uid(), t, trim(p_name), c);
end $$;

-- Hand over ownership, or remove an empty tracker.
create function public.after_leave() returns trigger
language plpgsql security definer set search_path = '' as $$
declare heir uuid;
begin
  perform 1 from public.trackers where id = old.tracker_id for update;
  select user_id into heir from public.members where tracker_id = old.tracker_id order by joined_at limit 1;
  if heir is null then delete from public.trackers where id = old.tracker_id;
  else update public.trackers set owner = heir where id = old.tracker_id and owner = old.user_id;
  end if;
  return null;
end $$;
create trigger after_leave after delete on public.members
  for each row execute function public.after_leave();

create function public.leave_tracker() returns void
language sql security definer set search_path = '' as
$$ delete from public.members where user_id = auth.uid() $$;
create function public.new_code() returns void
language sql security definer set search_path = '' as
$$ update public.trackers set code = upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))
   where owner = auth.uid() $$;
create function public.delete_account() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = auth.uid() $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.my_group(), public.enter_tracker(text,text),
  public.leave_tracker(), public.new_code(), public.delete_account() to authenticated;
commit;
