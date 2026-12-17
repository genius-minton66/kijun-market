-- 이미지 버킷 만들기 (공개 읽기)
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true);

-- 내 폴더(내 사용자 ID 이름의 폴더)에만 업로드·삭제 가능
create policy "내 폴더에 업로드" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "내 이미지 삭제" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images'
         and (storage.foldername(name))[1] = (select auth.uid())::text);