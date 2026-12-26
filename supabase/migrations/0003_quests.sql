-- 퀘스트: 추억(사진 수), 웃음(게임 판 수), 마음(새해 덕담)
-- 덕담은 사진처럼 엔딩 전까지 봉인해요. 쓴 사람만 자기가 쓴 것을 다시 볼 수 있어요.
alter table public.members add column games int not null default 0;

create table public.blessings (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.rooms(id) on delete cascade,
  from_id    uuid not null references public.members(id) on delete cascade,
  to_id      uuid not null references public.members(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (from_id, to_id),
  check (from_id <> to_id)
);
create index blessings_room_idx on public.blessings (room_id);
create index blessings_to_idx on public.blessings (to_id);
alter table public.blessings enable row level security;

-- 친구마다 얼마나 했는지: 사진, 게임, 덕담(쓴 것, 받은 것)의 개수만 알려줘요
create function public.quest_board(p_code text)
returns table (id uuid, photos int, games int, blessings int, received int)
language sql stable security definer set search_path = '' as $$
  select m.id,
         (select count(*) from public.memories x where x.member_id = m.id)::int,
         m.games,
         (select count(*) from public.blessings b where b.from_id = m.id)::int,
         (select count(*) from public.blessings b where b.to_id = m.id)::int
    from public.rooms r join public.members m on m.room_id = r.id
   where r.code = upper(p_code)
   order by m.created_at;
$$;

-- 친구와 게임 한 판을 끝냈을 때
create function public.add_game(p_member_id uuid, p_token text) returns int
language plpgsql volatile security definer set search_path = '' as $$
declare
  m public.members := public.verify_member(p_member_id, p_token);
  n int;
begin
  update public.members set games = least(games + 1, 999) where id = m.id returning games into n;
  return n;
end;
$$;

-- 덕담 쓰기. 같은 친구에게 다시 쓰면 고쳐져요. 엔딩이 열리면 더 쓸 수 없어요.
create function public.write_blessing(p_member_id uuid, p_token text, p_to_id uuid, p_body text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  if public.is_ending_open(m.room_id) then raise exception 'ENDING_ALREADY_OPEN'; end if;
  if p_to_id = m.id or not exists (select 1 from public.members t where t.id = p_to_id and t.room_id = m.room_id) then
    raise exception 'BAD_FRIEND';
  end if;
  insert into public.blessings (room_id, from_id, to_id, body)
  values (m.room_id, m.id, p_to_id, left(trim(p_body), 60))
  on conflict (from_id, to_id) do update set body = excluded.body, created_at = now();
end;
$$;

-- 내가 쓴 덕담 (고칠 수 있게)
create function public.my_blessings(p_member_id uuid, p_token text)
returns table (to_id uuid, body text)
language plpgsql stable security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  return query select b.to_id, b.body from public.blessings b where b.from_id = m.id;
end;
$$;

-- 엔딩 뒤에만: 방의 모든 덕담
create function public.list_blessings(p_code text)
returns table (from_id uuid, to_id uuid, body text)
language sql stable security definer set search_path = '' as $$
  select b.from_id, b.to_id, b.body
    from public.rooms r join public.blessings b on b.room_id = r.id
   where r.code = upper(p_code) and public.is_ending_open(r.id)
   order by b.created_at;
$$;

revoke all on function public.quest_board(text), public.add_game(uuid, text), public.write_blessing(uuid, text, uuid, text),
  public.my_blessings(uuid, text), public.list_blessings(text) from public;
grant execute on function public.quest_board(text), public.add_game(uuid, text), public.write_blessing(uuid, text, uuid, text),
  public.my_blessings(uuid, text), public.list_blessings(text) to anon, authenticated;
