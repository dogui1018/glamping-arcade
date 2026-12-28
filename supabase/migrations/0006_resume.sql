-- 이어서 하기: 이름을 고르고 숫자 4자리를 넣으면 다른 브라우저나 휴대폰에서도 같은 사람으로 이어져요.
-- 숫자는 암호화해서 두고, 5번 틀리면 10분 잠겨요. 예전 기기도 그대로 쓸 수 있게 기기마다 토큰을 따로 둬요.
alter table public.members
  add column pin_hash text,
  add column pin_fail_count int not null default 0,
  add column pin_locked_until timestamptz;

create table public.member_devices (
  token_hash text primary key,
  member_id  uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index member_devices_member_idx on public.member_devices (member_id);
alter table public.member_devices enable row level security;

create function public.owns_member(p_member_id uuid, p_token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where id = p_member_id and token_hash = public.hash_token(p_token))
      or exists (select 1 from public.member_devices where member_id = p_member_id and token_hash = public.hash_token(p_token));
$$;
revoke all on function public.owns_member(uuid, text) from public, anon, authenticated;

create or replace function public.verify_member(p_member_id uuid, p_token text) returns public.members
language plpgsql stable security definer set search_path = '' as $$
declare m public.members;
begin
  select * into m from public.members where id = p_member_id and public.owns_member(p_member_id, p_token);
  if not found then raise exception 'BAD_MEMBER' using errcode = '28000'; end if;
  return m;
end;
$$;

create or replace function public.join_room(
  p_code text, p_nickname text, p_character text, p_look jsonb,
  p_member_id uuid default null, p_token text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_member public.members;
begin
  if p_member_id is null or char_length(coalesce(p_token, '')) < 32 then raise exception 'BAD_TOKEN'; end if;
  insert into public.rooms (code) values (upper(p_code)) on conflict (code) do nothing;
  select * into v_room from public.rooms where code = upper(p_code) for update;

  if not exists (select 1 from public.members where id = p_member_id)
     and (select count(*) from public.members where room_id = v_room.id) >= 12 then
    raise exception 'ROOM_FULL';
  end if;

  insert into public.members as m (id, room_id, nickname, char_id, look, token_hash)
  values (p_member_id, v_room.id, left(trim(p_nickname), 10), p_character, coalesce(p_look, '{}'::jsonb), public.hash_token(p_token))
  on conflict (id) do update
     set nickname = excluded.nickname, char_id = excluded.char_id, look = excluded.look, last_seen_at = now()
   where m.room_id = excluded.room_id and public.owns_member(m.id, p_token)
  returning * into v_member;
  if v_member.id is null then raise exception 'BAD_MEMBER' using errcode = '28000'; end if;
  return jsonb_build_object('room_id', v_room.id, 'member_id', v_member.id);
end;
$$;

-- 내 번호 정하기, 바꾸기
create function public.set_pin(p_member_id uuid, p_token text, p_pin text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  if p_pin !~ '^[0-9]{4}$' then raise exception 'BAD_PIN_FORMAT'; end if;
  update public.members set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), pin_fail_count = 0, pin_locked_until = null where id = m.id;
end;
$$;

-- 이 방에 온 친구들. 번호를 정했는지만 알려줘요
create function public.resume_list(p_code text)
returns table (id uuid, nickname text, char_id text, look jsonb, has_pin boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, m.nickname, m.char_id, m.look, m.pin_hash is not null
    from public.rooms r join public.members m on m.room_id = r.id
   where r.code = upper(p_code) order by m.created_at;
$$;

-- 번호가 맞으면 이 기기도 그 사람으로 등록해요. 틀린 횟수가 남아야 해서 오류 대신 결과를 돌려줘요
create function public.resume_member(p_code text, p_member_id uuid, p_pin text, p_token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members;
begin
  if char_length(coalesce(p_token, '')) < 32 then raise exception 'BAD_TOKEN'; end if;
  select x.* into m from public.members x join public.rooms r on r.id = x.room_id
   where x.id = p_member_id and r.code = upper(p_code) for update of x;
  if not found or m.pin_hash is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if m.pin_locked_until > now() then return jsonb_build_object('ok', false, 'reason', 'locked'); end if;
  if m.pin_hash <> extensions.crypt(coalesce(p_pin, ''), m.pin_hash) then
    if m.pin_fail_count + 1 >= 5 then
      update public.members set pin_fail_count = 0, pin_locked_until = now() + interval '10 minutes' where id = m.id;
      return jsonb_build_object('ok', false, 'reason', 'locked');
    end if;
    update public.members set pin_fail_count = pin_fail_count + 1 where id = m.id;
    return jsonb_build_object('ok', false, 'reason', 'wrong', 'left', 4 - m.pin_fail_count);
  end if;
  update public.members set pin_fail_count = 0, pin_locked_until = null where id = m.id;
  insert into public.member_devices (token_hash, member_id) values (public.hash_token(p_token), m.id) on conflict (token_hash) do nothing;
  delete from public.member_devices where member_id = m.id and token_hash not in
    (select d.token_hash from public.member_devices d where d.member_id = m.id order by d.created_at desc limit 10);
  return jsonb_build_object('ok', true, 'nickname', m.nickname, 'character', m.char_id, 'look', m.look);
end;
$$;

revoke all on function public.set_pin(uuid, text, text), public.resume_list(text), public.resume_member(text, uuid, text, text) from public;
grant execute on function public.set_pin(uuid, text, text), public.resume_list(text), public.resume_member(text, uuid, text, text) to anon, authenticated;
