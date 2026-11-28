-- The app talks to the database with the public anon key plus a server-only secret
-- (APP_SECRET env var). Privileged reads/writes go through these functions, which
-- check that secret, so no Supabase service-role key is needed.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_config (key text primary key, value text not null);

create or replace function private.check_secret(p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or p_secret is distinct from (select value from private.app_config where key = 'app_secret') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end $$;

-- Anyone may read game results and sync status.
drop policy if exists "games are public" on public.games;
create policy "games are public" on public.games for select using (true);
drop policy if exists "sync state is public" on public.sync_state;
create policy "sync state is public" on public.sync_state for select using (true);

create or replace function public.app_list_brackets(p_secret text)
returns setof public.brackets language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  return query select * from public.brackets order by created_at;
end $$;

create or replace function public.app_upsert_bracket(p_secret text, p_user uuid, p_email text, p_name text, p_picks jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  insert into public.brackets (user_id, email, name, picks, updated_at)
  values (p_user, lower(p_email), p_name, p_picks, now())
  on conflict (user_id) do update set name = excluded.name, picks = excluded.picks, updated_at = now();
end $$;

create or replace function public.app_update_games(p_secret text, p_rows jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform private.check_secret(p_secret);
  for r in select * from jsonb_array_elements(p_rows) loop
    update public.games set
      status = r->>'status',
      scores = coalesce(r->'scores', '{}'::jsonb),
      winner = r->>'winner',
      manual = coalesce((r->>'manual')::boolean, false),
      updated_at = now()
    where id = (r->>'id')::int;
  end loop;
end $$;

create or replace function public.app_update_sync(p_secret text, p_patch jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_secret(p_secret);
  update public.sync_state set
    last_attempt = case when p_patch ? 'last_attempt' then (p_patch->>'last_attempt')::timestamptz else last_attempt end,
    last_success = case when p_patch ? 'last_success' then (p_patch->>'last_success')::timestamptz else last_success end,
    last_error   = case when p_patch ? 'last_error' then p_patch->>'last_error' else last_error end
  where id = 1;
end $$;

revoke all on function private.check_secret(text) from public, anon, authenticated;
