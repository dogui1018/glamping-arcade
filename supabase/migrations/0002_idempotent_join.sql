-- 멤버 id와 토큰을 기기에서 만들어 보내요. 응답을 못 받아 다시 불러도 같은 멤버 한 명만 생겨요.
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
   where m.room_id = excluded.room_id and m.token_hash = excluded.token_hash
  returning * into v_member;
  if v_member.id is null then raise exception 'BAD_MEMBER' using errcode = '28000'; end if;
  return jsonb_build_object('room_id', v_room.id, 'member_id', v_member.id);
end;
$$;
