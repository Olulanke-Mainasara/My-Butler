-- Photos people attach in Butler chats.
--
-- Unlike the other buckets this one is private: these are often photos of
-- the person themselves. They're read back through /api/butler/images,
-- which checks who is asking, never by public URL.
--
-- Files are stored as "<user id>/<chat id>/<file id>.jpg". The browser
-- resizes and re-encodes each photo to JPEG before upload, so 5 MB is
-- generous. A bucket that already exists is left as it is.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-images', 'chat-images', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- Same owner policies as 20261210130000, with chat-images added to the
-- "<user id>/<file>" buckets. Recreated rather than added to, so each
-- action keeps a single permissive policy. For this private bucket SELECT
-- is also what lets an owner download their own photos.

drop policy if exists "Owners can read their own uploads" on storage.objects;
drop policy if exists "Owners can upload their own files" on storage.objects;
drop policy if exists "Owners can replace their own files" on storage.objects;
drop policy if exists "Owners can delete their own files" on storage.objects;

create policy "Owners can read their own uploads"
  on storage.objects for select to authenticated
  using (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news', 'chat-images')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "Owners can upload their own files"
  on storage.objects for insert to authenticated
  with check (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news', 'chat-images')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "Owners can replace their own files"
  on storage.objects for update to authenticated
  using (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news', 'chat-images')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  )
  with check (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news', 'chat-images')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "Owners can delete their own files"
  on storage.objects for delete to authenticated
  using (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news', 'chat-images')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );
