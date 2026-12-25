-- Jalankan satu kali di Supabase > SQL Editor (proyek yang sama dengan VARCHESS)
create table if not exists ia_aktif (id text primary key, game text not null, waktu timestamptz not null default now());
create table if not exists ia_suara (id text, game text, v int not null check (v in (-1,1)), primary key (id, game));
alter table ia_aktif enable row level security;
alter table ia_suara enable row level security;

create or replace function ia_data() returns json
language sql security definer set search_path = public as $$
  with a as (select game, count(*) n from ia_aktif where waktu > now() - interval '75 seconds' group by game),
       s as (select game, count(*) filter (where v = 1) suka, count(*) filter (where v = -1) tidak from ia_suara group by game),
       g as (select game from a union select game from s)
  select json_build_object(
    'total', (select coalesce(sum(n), 0) from a),
    'game', (select coalesce(json_object_agg(g.game, json_build_object(
              'aktif', coalesce(a.n, 0), 'suka', coalesce(s.suka, 0), 'tidak', coalesce(s.tidak, 0))), '{}'::json)
             from g left join a using (game) left join s using (game)));
$$;

create or replace function ia_sync(p_id text, p_game text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if length(p_id) between 8 and 40 and length(p_game) <= 40 then
    insert into ia_aktif (id, game) values (p_id, p_game)
    on conflict (id) do update set game = excluded.game, waktu = now();
  end if;
  delete from ia_aktif where waktu < now() - interval '1 day';
  return ia_data();
end $$;

create or replace function ia_vote(p_id text, p_game text, p_v int) returns json
language plpgsql security definer set search_path = public as $$
begin
  if length(p_id) between 8 and 40 and p_game in ('dreamfantasyland','varchess','cooking-dadas','ular-tangga-ludo','apex-nusantara-gp') then
    if p_v = 0 then
      delete from ia_suara where id = p_id and game = p_game;
    elsif p_v in (-1, 1) then
      insert into ia_suara (id, game, v) values (p_id, p_game, p_v)
      on conflict (id, game) do update set v = excluded.v;
    end if;
  end if;
  return ia_data();
end $$;

grant execute on function ia_data(), ia_sync(text, text), ia_vote(text, text, int) to anon;
