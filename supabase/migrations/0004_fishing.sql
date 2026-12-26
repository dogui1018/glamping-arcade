-- 낚시: 잡은 기록(도감, 오늘의 월척)과 보물상자에서 나온 벌칙 면제권
create table public.catches (
  id         bigint generated always as identity primary key,
  room_id    uuid not null references public.rooms(id) on delete cascade,
  member_id  uuid not null references public.members(id) on delete cascade,
  kind       text not null check (kind in ('crucian', 'smelt', 'trout', 'carp', 'crayfish', 'boot', 'sock', 'chest', 'sheep')),
  cm         int not null default 0 check (cm between 0 and 150),
  created_at timestamptz not null default now()
);
create index catches_room_idx on public.catches (room_id, created_at);
create index catches_member_idx on public.catches (member_id, kind);
alter table public.catches enable row level security;
alter table public.members add column passes int not null default 0;

create function public.add_catch(p_member_id uuid, p_token text, p_kind text, p_cm int) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  insert into public.catches (room_id, member_id, kind, cm) values (m.room_id, m.id, p_kind, coalesce(p_cm, 0));
end;
$$;

-- 면제권 한 장 얻기 / 쓰기. 쓸 것이 없으면 false
create function public.add_pass(p_member_id uuid, p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  update public.members set passes = least(passes + 1, 99) where id = m.id;
end;
$$;
create function public.use_pass(p_member_id uuid, p_token text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  update public.members set passes = passes - 1 where id = m.id and passes > 0;
  return found;
end;
$$;

-- 오늘의 월척(새벽 5시에 새로 시작)과 친구마다 모은 도감
create function public.fish_board(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'top', (
      select jsonb_build_object('id', m.id, 'nickname', m.nickname, 'kind', c.kind, 'cm', c.cm)
        from public.catches c join public.members m on m.id = c.member_id
       where c.room_id = r.id and c.cm > 0
         and (c.created_at at time zone 'Asia/Seoul' - interval '5 hours')::date = (now() at time zone 'Asia/Seoul' - interval '5 hours')::date
       order by c.cm desc, c.created_at limit 1
    ),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'passes', m.passes, 'dex', coalesce((
        select jsonb_object_agg(k.kind, k.best) from (select kind, max(cm) as best from public.catches where member_id = m.id group by kind) k
      ), '{}'::jsonb)))
      from public.members m where m.room_id = r.id
    ), '[]'::jsonb)
  )
  from public.rooms r where r.code = upper(p_code);
$$;

revoke all on function public.add_catch(uuid, text, text, int), public.add_pass(uuid, text), public.use_pass(uuid, text), public.fish_board(text) from public;
grant execute on function public.add_catch(uuid, text, text, int), public.add_pass(uuid, text), public.use_pass(uuid, text), public.fish_board(text) to anon, authenticated;
