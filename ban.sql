-- Jalankan di Supabase > SQL Editor.
-- GANTI dulu kata sandi kedua admin di bagian paling bawah.
create extension if not exists pgcrypto with schema extensions;

create table if not exists ia_admin (nama text primary key, sandi text not null);
create table if not exists ia_ban (nama text primary key, waktu timestamptz not null default now());
alter table ia_admin enable row level security;
alter table ia_ban enable row level security;

create or replace function ia_ban_daftar() returns json
language sql security definer set search_path = public as $$
  select coalesce(json_agg(nama), '[]'::json) from ia_ban;
$$;

create or replace function ia_ban_atur(p_admin text, p_sandi text, p_nama text, p_ban boolean) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare n text := lower(trim(p_nama));
begin
  if not exists (select 1 from ia_admin where nama = lower(trim(p_admin)) and sandi = crypt(p_sandi, sandi)) then
    perform pg_sleep(1); -- memperlambat tebak-tebakan sandi
    return 'Nama admin atau kata sandi salah.';
  end if;
  if n is null or n = '' or length(n) > 40 then
    return 'Isi nama pemain dulu.';
  end if;
  if p_ban then
    insert into ia_ban (nama) values (n) on conflict (nama) do nothing;
    return n || ' diban.';
  end if;
  delete from ia_ban where nama = n;
  return 'Ban ' || n || ' dibuka.';
end $$;

grant execute on function ia_ban_daftar(), ia_ban_atur(text, text, text, boolean) to anon;

-- DUA ADMIN: ganti kedua sandi sebelum dijalankan
delete from ia_admin where nama in ('admin1', 'admin2');
insert into ia_admin (nama, sandi) values
  ('admin', extensions.crypt('GANTI-SANDI-ADMIN', extensions.gen_salt('bf'))),
  ('ihsan', extensions.crypt('GANTI-SANDI-IHSAN', extensions.gen_salt('bf')))
on conflict (nama) do update set sandi = excluded.sandi;
