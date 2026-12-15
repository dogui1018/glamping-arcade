-- 글램핑 오락실 초기 스키마
-- 원칙: 테이블은 anon/authenticated에게 닫아두고(RLS on, 정책 없음),
-- 모든 읽기·쓰기는 Next.js 서버(route handler)가 service role로 처리해요.
-- 봉인 여부는 항상 서버 시간(now()) 기준으로 is_ending_open()이 판단해요.

create extension if not exists pgcrypto;

create table rooms (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  name             text not null check (char_length(name) between 1 and 30),
  ending_at        timestamptz not null,
  force_opened_at  timestamptz,
  current_scene    int not null default 0,
  admin_pin_hash   text not null,
  pin_fail_count   int not null default 0,
  pin_locked_until timestamptz,
  created_at       timestamptz not null default now()
);

create table members (
  id                uuid primary key default gen_random_uuid(),
  room_id           uuid not null references rooms(id) on delete cascade,
  nickname          text not null check (char_length(nickname) between 1 and 10),
  color             text not null default 'fire',
  device_token_hash text not null unique,
  is_admin          boolean not null default false,
  created_at        timestamptz not null default now(),
  unique (room_id, nickname)
);

create table memories (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid not null references members(id) on delete cascade,
  photo_path  text not null,
  caption     text not null default '' check (char_length(caption) <= 60),
  created_at  timestamptz not null default now()
);
create index memories_room_created_idx on memories (room_id, created_at);

create table manito_pairs (
  room_id     uuid not null references rooms(id) on delete cascade,
  giver_id    uuid not null references members(id) on delete cascade,
  receiver_id uuid not null references members(id) on delete cascade,
  primary key (room_id, giver_id),
  check (giver_id <> receiver_id)
);

alter table rooms        enable row level security;
alter table members      enable row level security;
alter table memories     enable row level security;
alter table manito_pairs enable row level security;
-- 정책을 만들지 않으므로 anon 키로는 어떤 행도 읽거나 쓸 수 없어요.

create function is_ending_open(r uuid) returns boolean
language sql stable as $$
  select now() >= ending_at or force_opened_at is not null from rooms where id = r;
$$;

-- 엔딩이 열린 뒤에는 새 추억을 받지 않아요.
create function reject_memory_after_ending() returns trigger
language plpgsql as $$
begin
  if is_ending_open(new.room_id) then
    raise exception 'ENDING_ALREADY_OPEN';
  end if;
  return new;
end;
$$;

create trigger memories_before_insert
  before insert on memories
  for each row execute function reject_memory_after_ending();

-- 사진 버킷 (비공개). 서명 URL은 서버가 봉인 여부를 확인한 뒤에만 발급해요.
insert into storage.buckets (id, name, public)
values ('memories', 'memories', false)
on conflict (id) do nothing;
