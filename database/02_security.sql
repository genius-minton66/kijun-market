alter table public.profiles enable row level security;
alter table public.products enable row level security;

-- 프로필: 로그인한 학생은 모두 볼 수 있고, 자기 것만 수정 가능
create policy "프로필 조회" on public.profiles
  for select to authenticated using (true);
create policy "내 프로필 수정" on public.profiles
  for update to authenticated using ((select auth.uid()) = id);

-- 상품: 조회는 모두, 등록·수정·삭제는 본인 것만
create policy "상품 조회" on public.products
  for select to authenticated using (true);
create policy "상품 등록" on public.products
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "내 상품 수정" on public.products
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "내 상품 삭제" on public.products
  for delete to authenticated using ((select auth.uid()) = user_id);