-- 학교 메일(@kijun.hs.kr)이 아니면 가입을 거절하는 장치
create or replace function public.check_school_email()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if lower(new.email) not like '%@kijun.hs.kr' then
    raise exception '기전여고 학교 메일(@kijun.hs.kr)로만 가입할 수 있습니다.';
  end if;
  return new;
end;
$$;

-- 가입할 때, 그리고 나중에 이메일을 바꿀 때도 검사
create trigger only_school_email
  before insert or update of email on auth.users
  for each row execute procedure public.check_school_email();