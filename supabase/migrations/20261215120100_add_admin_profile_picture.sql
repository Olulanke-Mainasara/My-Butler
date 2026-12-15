-- Admins get a picture like customers and brands, shown in the admin
-- dashboard instead of a stand-in icon. Uploads go to the public avatars
-- bucket under the existing "<user id>." naming rule, so no storage policy
-- changes are needed, and the existing "Admins can update their own
-- profile" policy covers saving it.
alter table public.admins
  add column if not exists profile_picture text;
