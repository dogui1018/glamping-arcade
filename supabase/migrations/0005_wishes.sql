-- 제야의 종 옆 소원걸이: 한 사람이 소원 하나. 다시 쓰면 바뀌어요. 덕담과 달리 봉인하지 않고 바로 걸려요.
create table public.wishes (
  member_id  uuid primary key references public.members(id) on delete cascade,
  room_id    uuid not null references public.rooms(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 40),
  created_at timestamptz not null default now()
);
create index wishes_room_idx on public.wishes (room_id);
alter table public.wishes enable row level security;

create function public.write_wish(p_member_id uuid, p_token text, p_body text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m public.members := public.verify_member(p_member_id, p_token);
begin
  insert into public.wishes (member_id, room_id, body) values (m.id, m.room_id, left(trim(p_body), 40))
  on conflict (member_id) do update set body = excluded.body, created_at = now();
end;
$$;

create function public.list_wishes(p_code text)
returns table (id uuid, nickname text, body text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.nickname, w.body
    from public.rooms r join public.wishes w on w.room_id = r.id join public.members m on m.id = w.member_id
   where r.code = upper(p_code)
   order by w.created_at;
$$;

revoke all on function public.write_wish(uuid, text, text), public.list_wishes(text) from public;
grant execute on function public.write_wish(uuid, text, text), public.list_wishes(text) to anon, authenticated;
