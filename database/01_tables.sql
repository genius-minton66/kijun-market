-- 사용자 프로필 (이메일 대신 닉네임을 보여주기 위함)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null,
  created_at timestamptz default now()
);

-- 회원가입하면 프로필이 자동으로 만들어지게 하는 장치
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(new.raw_user_meta_data->>'nickname', '학생'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 상품
create table public.products (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null,
  category text,
  type text,
  price int default 0 check (price >= 0),
  condition text,
  description text,
  status text default '판매중' check (status in ('판매중', '예약중', '거래완료')),
  place text,
  is_free boolean default false,
  image_url text,
  created_at timestamptz default now()
);