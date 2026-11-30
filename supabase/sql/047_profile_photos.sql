-- 047_profile_photos.sql
-- Account profile pictures shared by signed-in member and owner modes.
-- The object path is always <auth user id>/<unique filename>.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "profile photos: owner reads own" on storage.objects;
create policy "profile photos: owner reads own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_real_login())
  );

drop policy if exists "profile photos: owner uploads own" on storage.objects;
create policy "profile photos: owner uploads own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_real_login())
  );

drop policy if exists "profile photos: owner updates own" on storage.objects;
create policy "profile photos: owner updates own"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_real_login())
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_real_login())
  );

drop policy if exists "profile photos: owner deletes own" on storage.objects;
create policy "profile photos: owner deletes own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_real_login())
  );

commit;
