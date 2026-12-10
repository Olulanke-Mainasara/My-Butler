-- Storage buckets and who can write to them, versioned at last.
--
-- The buckets were only ever made by hand in the hosted dashboard, so a
-- fresh or reset local stack had none of them: saving a camera photo failed
-- with "Bucket not found", and so did avatar and catalog uploads.
--
-- Buckets are public (images are shown by public URL) and accept images
-- only. A bucket that already exists, as on the hosted project, is left as
-- it is.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 10485760, array['image/*']),
  ('camera-pictures', 'camera-pictures', true, 10485760, array['image/*']),
  ('products', 'products', true, 10485760, array['image/*']),
  ('collections', 'collections', true, 10485760, array['image/*']),
  ('events', 'events', true, 10485760, array['image/*']),
  ('news', 'news', true, 10485760, array['image/*'])
on conflict (id) do nothing;

-- Owners manage only their own files. Two naming schemes are in use:
--   avatars:        "<user id>.<timestamp>.<ext>" (ProfilePictureUpload)
--   everything else: "<user id>/<file>" (camera photos by customer id,
--                    catalog images by brand id, which is the brand's user id)
-- One policy per action covers both, so each action keeps a single
-- permissive policy. Reading public files by URL needs no policy; SELECT
-- here is what upserts and deletes check against.

drop policy if exists "Owners can read their own uploads" on storage.objects;
drop policy if exists "Owners can upload their own files" on storage.objects;
drop policy if exists "Owners can replace their own files" on storage.objects;
drop policy if exists "Owners can delete their own files" on storage.objects;

create policy "Owners can read their own uploads"
  on storage.objects for select to authenticated
  using (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "Owners can upload their own files"
  on storage.objects for insert to authenticated
  with check (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "Owners can replace their own files"
  on storage.objects for update to authenticated
  using (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  )
  with check (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

create policy "Owners can delete their own files"
  on storage.objects for delete to authenticated
  using (
    (bucket_id = 'avatars' and starts_with(name, (select auth.uid())::text || '.'))
    or (
      bucket_id in ('camera-pictures', 'products', 'collections', 'events', 'news')
      and (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );
