-- 글램핑 오락실 스키마
-- 원칙
--  * 테이블은 브라우저(publishable 키)에게 닫아 둬요 (RLS on, 정책 없음).
--  * 브라우저는 아래 함수(RPC)로만 읽고 써요. 함수 안에서 방 코드, 멤버 토큰, 봉인 여부를 확인해요.
--  * 봉인 여부는 언제나 서버 시간(now()) 기준이에요. 폰 시계를 바꿔도 미리 볼 수 없어요.
--  * 사진은 비공개 버킷 'memories'에 room_id/member_id/파일 경로로 올리고, 엔딩 뒤에만 읽을 수 있어요.

create extension if not exists pgcrypto with schema extensions;

create table public.rooms (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code ~ '^[A-Z0-9]{4,12}$'),
  name             text not null default '2027 새해 글램핑' check (char_length(name) between 1 and 30),
  ending_at        timestamptz not null default '2027-01-02 14:00:00+09',
  force_opened_at  timestamptz,
  admin_pin_hash   text,
  admin_member_id  uuid,
  pin_fail_count   int not null default 0,
  pin_locked_until timestamptz,
  created_at       timestamptz not null default now()
);

create table public.members (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid not null references public.rooms(id) on delete cascade,
  nickname     text not null check (char_length(nickname) between 1 and 10),
  char_id      text not null check (char_id in ('p1', 'p2', 'p3', 'p4')),
  look         jsonb not null default '{}'::jsonb,
  token_hash   text not null,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index members_room_idx on public.members (room_id);

create table public.memories (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references public.rooms(id) on delete cascade,
  member_id   uuid not null references public.members(id) on delete cascade,
  client_id   uuid not null,
  photo_path  text not null,
  caption     text not null default '' check (char_length(caption) <= 60),
  taken_at    timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (member_id, client_id)
);
create index memories_room_taken_idx on public.memories (room_id, taken_at);

alter table public.rooms    enable row level security;
alter table public.members  enable row level security;
alter table public.memories enable row level security;

-- ---------- 내부 함수 ----------

create function public.is_ending_open(r uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select now() >= ending_at or force_opened_at is not null from public.rooms where id = r), false);
$$;

create function public.hash_token(t text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(t, 'sha256'), 'hex');
$$;

-- 멤버 토큰 확인: 맞으면 그 멤버, 틀리면 오류
create function public.verify_member(p_member_id uuid, p_token text) returns public.members
language plpgsql stable security definer set search_path = '' as $$
declare m public.members;
begin
  select * into m from public.members where id = p_member_id and token_hash = public.hash_token(p_token);
  if not found then raise exception 'BAD_MEMBER' using errcode = '28000'; end if;
  return m;
end;
$$;

-- ---------- 브라우저가 부르는 함수 ----------

-- 방 상태: 서버 시각, 엔딩 시각, 열렸는지, 봉인된 추억 수, 멤버 목록 (방이 없으면 null)
create function public.room_status(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'room_id', r.id,
    'name', r.name,
    'ending_at', r.ending_at,
    'server_now', now(),
    'open', public.is_ending_open(r.id),
    'has_admin', r.admin_pin_hash is not null,
    'memory_count', (select count(*) from public.memories m where m.room_id = r.id),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'nickname', m.nickname, 'character', m.char_id, 'look', m.look) order by m.created_at)
      from public.members m where m.room_id = r.id
    ), '[]'::jsonb)
  )
  from public.rooms r where r.code = upper(p_code);
$$;

-- 입장: 방이 없으면 만들고, 처음이면 멤버를 만들어 토큰을 돌려줘요.
-- 이미 받은 토큰이 있으면 닉네임과 꾸미기만 바꿔요 (토큰은 다시 주지 않아요).
create function public.join_room(
  p_code text, p_nickname text, p_character text, p_look jsonb,
  p_member_id uuid default null, p_token text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_member public.members;
  v_token text;
begin
  insert into public.rooms (code) values (upper(p_code)) on conflict (code) do nothing;
  select * into v_room from public.rooms where code = upper(p_code);

  if p_member_id is not null and p_token is not null then
    update public.members
       set nickname = left(trim(p_nickname), 10), char_id = p_character, look = coalesce(p_look, '{}'::jsonb), last_seen_at = now()
     where id = p_member_id and room_id = v_room.id and token_hash = public.hash_token(p_token)
     returning * into v_member;
    if found then
      return jsonb_build_object('room_id', v_room.id, 'member_id', v_member.id);
    end if;
  end if;

  if (select count(*) from public.members where room_id = v_room.id) >= 12 then
    raise exception 'ROOM_FULL';
  end if;
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.members (room_id, nickname, char_id, look, token_hash)
  values (v_room.id, left(trim(p_nickname), 10), p_character, coalesce(p_look, '{}'::jsonb), public.hash_token(v_token))
  returning * into v_member;
  return jsonb_build_object('room_id', v_room.id, 'member_id', v_member.id, 'token', v_token);
end;
$$;

-- 추억 남기기: 사진을 버킷에 올린 뒤 부르면 기록돼요. 같은 client_id로 다시 불러도 한 번만 남아요.
create function public.add_memory(
  p_member_id uuid, p_token text, p_client_id uuid, p_photo_path text, p_caption text, p_taken_at timestamptz
) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  m public.members := public.verify_member(p_member_id, p_token);
  v_id uuid;
begin
  if public.is_ending_open(m.room_id) then raise exception 'ENDING_ALREADY_OPEN'; end if;
  if p_photo_path not like m.room_id::text || '/' || m.id::text || '/%' then raise exception 'BAD_PATH'; end if;
  insert into public.memories (room_id, member_id, client_id, photo_path, caption, taken_at)
  values (m.room_id, m.id, p_client_id, p_photo_path, left(coalesce(p_caption, ''), 60), least(coalesce(p_taken_at, now()), now()))
  on conflict (member_id, client_id) do update set caption = excluded.caption
  returning id into v_id;
  return v_id;
end;
$$;

-- 엔딩 뒤에만: 방의 모든 추억 (찍은 순서). 엔딩 전에는 빈 목록이에요.
create function public.list_memories(p_code text)
returns table (id uuid, photo_path text, caption text, taken_at timestamptz, nickname text, char_id text, look jsonb)
language sql stable security definer set search_path = '' as $$
  select mem.id, mem.photo_path, mem.caption, mem.taken_at, m.nickname, m.char_id, m.look
    from public.rooms r
    join public.memories mem on mem.room_id = r.id
    join public.members m on m.id = mem.member_id
   where r.code = upper(p_code) and public.is_ending_open(r.id)
   order by mem.taken_at;
$$;

-- 관리자 PIN: 방에서 처음 정한 사람이 관리자가 돼요 (한 번만).
create function public.claim_admin(p_member_id uuid, p_token text, p_pin text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  if p_pin !~ '^[0-9]{4,8}$' then raise exception 'BAD_PIN_FORMAT'; end if;
  update public.rooms set admin_pin_hash = public.hash_token(p_pin), admin_member_id = m.id
   where id = m.room_id and admin_pin_hash is null;
  return found;
end;
$$;

-- 관리자 보험: PIN이 맞으면 지금 바로 엔딩을 열어요. 5번 틀리면 10분 잠겨요.
create function public.force_open(p_code text, p_pin text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare r public.rooms;
begin
  select * into r from public.rooms where code = upper(p_code) for update;
  if not found or r.admin_pin_hash is null then return false; end if;
  if r.pin_locked_until is not null and r.pin_locked_until > now() then raise exception 'PIN_LOCKED'; end if;
  if r.admin_pin_hash <> public.hash_token(p_pin) then
    update public.rooms
       set pin_fail_count = pin_fail_count + 1,
           pin_locked_until = case when pin_fail_count + 1 >= 5 then now() + interval '10 minutes' else null end
     where id = r.id;
    return false;
  end if;
  update public.rooms set force_opened_at = coalesce(force_opened_at, now()), pin_fail_count = 0, pin_locked_until = null where id = r.id;
  return true;
end;
$$;

revoke all on function public.is_ending_open(uuid), public.hash_token(text), public.verify_member(uuid, text) from public, anon, authenticated;
grant execute on function public.room_status(text), public.join_room(text, text, text, jsonb, uuid, text),
  public.add_memory(uuid, text, uuid, text, text, timestamptz), public.list_memories(text),
  public.claim_admin(uuid, text, text), public.force_open(text, text) to anon, authenticated;

-- ---------- 사진 버킷 ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memories', 'memories', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 올리기: room_id/member_id/… 경로이고, 그 멤버가 그 방에 있고, 아직 봉인 중일 때만
create function public.can_upload_memory(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m
     where m.room_id::text = split_part(p_name, '/', 1)
       and m.id::text = split_part(p_name, '/', 2)
       and not public.is_ending_open(m.room_id)
  );
$$;

-- 읽기: 엔딩이 열린 방의 사진만
create function public.can_read_memory(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.rooms r where r.id::text = split_part(p_name, '/', 1) and public.is_ending_open(r.id));
$$;
grant execute on function public.can_upload_memory(text), public.can_read_memory(text) to anon, authenticated;

create policy "memories upload while sealed" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'memories' and public.can_upload_memory(name));
create policy "memories read after ending" on storage.objects for select to anon, authenticated
  using (bucket_id = 'memories' and public.can_read_memory(name));
