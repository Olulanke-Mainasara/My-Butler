-- Local dev seed data only. Do NOT run this against your linked cloud
-- project, it inserts fake rows directly into auth.users. Runs
-- automatically on `supabase db reset` locally.
-- Password for every seeded account: "password123"
--
-- IMPORTANT: public.handle_new_user() auto-creates the matching
-- public.customers / public.brands row whenever a row lands in
-- auth.users, reading required fields out of raw_user_meta_data.
-- Do not INSERT INTO public.customers / public.brands directly here,
-- the trigger already does it - this script only supplies the right
-- metadata, then UPDATEs the columns the trigger doesn't set.

-- ============================================================
-- Admin account. handle_new_user() has no admin-specific branch,
-- so this still goes through the normal customer path first (needs
-- a full_name, like any non-brand signup) and picks up a throwaway
-- public.customers row as a side effect. That row - and the welcome
-- notification customers_insert_notify() fires for it - are deleted
-- right after, so the admin account ends up admin-only. This avoids
-- disabling the trigger on auth.users, which requires table
-- ownership seed.sql doesn't have (auth.users is owned by
-- supabase_auth_admin, not the role running this script).
-- ============================================================

-- ============================================================
-- Customer + brand auth users (handle_new_user creates their
-- public.customers / public.brands rows automatically from the
-- metadata below)
-- ============================================================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values
  ('00000000-0000-0000-0000-000000000000', '999553a0-c4f6-411d-9559-70be02639fae', 'authenticated', 'authenticated', 'admin@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Admin User"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '9733860e-d677-4d54-a9ff-eca68b281c86', 'authenticated', 'authenticated', 'ada.balogun0@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Ada Balogun"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'e4c25901-1b9c-460d-99b7-56fb9beddabc', 'authenticated', 'authenticated', 'femi.adeyemi1@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Femi Adeyemi"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '34e8f5e6-5e0b-4187-8361-a022d3eea84c', 'authenticated', 'authenticated', 'ngozi.yusuf2@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Ngozi Yusuf"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '7fefef7d-ad97-4818-b085-c565e5dee7a9', 'authenticated', 'authenticated', 'chidi.chukwu3@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Chidi Chukwu"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '36be77a9-f2b8-4003-8b3a-89bd890b877b', 'authenticated', 'authenticated', 'uche.danjuma4@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Uche Danjuma"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'd614c44d-e1a3-4c0e-9120-3c425427ba30', 'authenticated', 'authenticated', 'blessing.suleiman5@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Blessing Suleiman"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'authenticated', 'authenticated', 'emeka.umeh6@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Emeka Umeh"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'authenticated', 'authenticated', 'yetunde.eze7@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Yetunde Eze"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'authenticated', 'authenticated', 'tunde.okonkwo8@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Tunde Okonkwo"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '191489c5-2380-4059-9f6f-c87df22d3ee6', 'authenticated', 'authenticated', 'aisha.nwosu9@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Aisha Nwosu"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'c7b3e855-3908-425f-9226-551ef3c308cc', 'authenticated', 'authenticated', 'ibrahim.afolabi10@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Ibrahim Afolabi"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '2295389a-a90e-4f23-8e73-a9aed2435f5b', 'authenticated', 'authenticated', 'chioma.nwachukwu11@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Chioma Nwachukwu"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'authenticated', 'authenticated', 'segun.nnamdi12@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Segun Nnamdi"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'authenticated', 'authenticated', 'amaka.obi13@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Amaka Obi"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'a9b989a8-3588-4377-9bc0-11f7e9a9baf6', 'authenticated', 'authenticated', 'kunle.okafor14@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name": "Kunle Okafor"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'authenticated', 'authenticated', 'adirehouse@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Adire House", "brand_description": "Handcrafted adire and aso-oke, made in Abeokuta.", "brand_url": "https://adirehouse.ng", "brand_location": "Kaduna, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'authenticated', 'authenticated', 'asookeatelier@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Aso-Oke Atelier", "brand_description": "Woven aso-oke fabric and accessories, family workshop since 1998.", "brand_url": "https://asookeatelier.ng", "brand_location": "Lagos, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '661b88b3-51bd-41fc-b737-0e453672ef84', 'authenticated', 'authenticated', 'ankaraandco@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Ankara & Co", "brand_description": "Modern cuts in classic Ankara prints.", "brand_url": "https://ankaraandco.ng", "brand_location": "Ibadan, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', 'authenticated', 'authenticated', 'yorubaweave@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Yoruba Weave", "brand_description": "Traditional Yoruba textile techniques reimagined.", "brand_url": "https://yorubaweave.ng", "brand_location": "Lagos, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'authenticated', 'authenticated', 'lagosstreetwearco@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Lagos Streetwear Co", "brand_description": "Streetwear designed and sewn in Lagos.", "brand_url": "https://lagosstreetwearco.ng", "brand_location": "Warri, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'authenticated', 'authenticated', '916apparel@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "916 Apparel", "brand_description": "Independent streetwear label out of Surulere.", "brand_url": "https://916apparel.ng", "brand_location": "Owerri, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'authenticated', 'authenticated', 'naijadrip@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Naija Drip", "brand_description": "Bold graphic tees and outerwear.", "brand_url": "https://naijadrip.ng", "brand_location": "Abeokuta, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'authenticated', 'authenticated', 'boardroomnigeria@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Boardroom Nigeria", "brand_description": "Tailored corporate wear for the modern Nigerian office.", "brand_url": "https://boardroomnigeria.ng", "brand_location": "Onitsha, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '38826031-aedf-43a7-856a-d0414fbd7d23', 'authenticated', 'authenticated', 'executivecuts@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Executive Cuts", "brand_description": "Bespoke and ready-to-wear suiting.", "brand_url": "https://executivecuts.ng", "brand_location": "Onitsha, Nigeria"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '722c7935-6528-4448-84e6-71c0e136fb09', 'authenticated', 'authenticated', 'beadandgold@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id": 4, "brand_name": "Bead & Gold", "brand_description": "Handmade coral and brass jewellery and accessories.", "brand_url": "https://beadandgold.ng", "brand_location": "Warri, Nigeria"}'::jsonb, now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text,
       format('{"sub":"%s","email":"%s"}', id, email)::jsonb,
       'email', now(), now(), now()
from auth.users
where id in ('999553a0-c4f6-411d-9559-70be02639fae','9733860e-d677-4d54-a9ff-eca68b281c86','e4c25901-1b9c-460d-99b7-56fb9beddabc','34e8f5e6-5e0b-4187-8361-a022d3eea84c','7fefef7d-ad97-4818-b085-c565e5dee7a9','36be77a9-f2b8-4003-8b3a-89bd890b877b','d614c44d-e1a3-4c0e-9120-3c425427ba30','f0f5334e-9e23-4ef4-877b-7b66047d1d98','9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee','755c1c3e-e864-4b1d-8c8e-04d35d83fca6','191489c5-2380-4059-9f6f-c87df22d3ee6','c7b3e855-3908-425f-9226-551ef3c308cc','2295389a-a90e-4f23-8e73-a9aed2435f5b','e9aa9dfc-2d4a-4c8d-9135-32d97ba04421','b7c05461-8ee5-4299-9a25-b6a621aaabe0','a9b989a8-3588-4377-9bc0-11f7e9a9baf6','bfa329ee-bce2-4e3f-a4c7-810674e1ace9','1a26ae0d-027e-407d-86c1-2bf654a5ea10','661b88b3-51bd-41fc-b737-0e453672ef84','ae204962-c4c8-46ac-a2b6-67a6c9a5c00a','abcfe251-e889-4249-a67e-29e3b996aaf0','74da33e5-0d2d-40e1-abe1-cad84f18f029','16212d7b-629e-45dc-a5ac-c9eb86e74425','6a6d8dd3-292f-4e93-8f57-0d912280b660','38826031-aedf-43a7-856a-d0414fbd7d23','722c7935-6528-4448-84e6-71c0e136fb09');

-- ============================================================
-- More brand accounts (same pattern as above)
-- ============================================================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, recovery_sent_at, last_sign_in_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values
  ('00000000-0000-0000-0000-000000000000', '87bfe8de-2a19-4696-9910-91caa10b086e', 'authenticated', 'authenticated', 'kurmileather@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id":4,"brand_name":"Kurmi Leather","brand_description":"Shoes and bags cut from leather tanned in Kano, plus raffia pieces woven nearby.","brand_url":"https://kurmileather.example.com","brand_location":"Kano, Nigeria","brand_contact":"+2348220000410"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', 'authenticated', 'authenticated', 'owambeedit@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id":4,"brand_name":"Owambe Edit","brand_description":"Party and occasion wear for weddings, birthdays and every owambe in between.","brand_url":"https://owambeedit.example.com","brand_location":"Lagos, Nigeria","brand_contact":"+2348220000451"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', 'authenticated', 'authenticated', 'imolestudio@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id":4,"brand_name":"Imole Studio","brand_description":"Contemporary womenswear: tailoring, prints and outerwear made in small runs.","brand_url":"https://imolestudio.example.com","brand_location":"Lagos, Nigeria","brand_contact":"+2348220000492"}'::jsonb, now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '9ae92683-9f82-49cd-95bc-19fe527f0bfc', 'authenticated', 'authenticated', 'cowriecoast@example.com', crypt('password123', gen_salt('bf')), now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"role_id":4,"brand_name":"Cowrie Coast","brand_description":"Resort shirts and sunglasses from Badagry, made for heat and salt air.","brand_url":"https://cowriecoast.example.com","brand_location":"Badagry, Nigeria","brand_contact":"+2348220000533"}'::jsonb, now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text,
       format('{"sub":"%s","email":"%s"}', id, email)::jsonb,
       'email', now(), now(), now()
from auth.users
where id in ('87bfe8de-2a19-4696-9910-91caa10b086e','fa88bcd5-366b-4dcb-8618-1f9132c0aa45','a1e14936-b20f-4457-8ec1-f4001ce5631c','9ae92683-9f82-49cd-95bc-19fe527f0bfc');

-- Clean up the throwaway public.customers row + welcome notification
-- the trigger created for the admin account, then register it as an
-- actual admin.
delete from public.notifications where user_id = '999553a0-c4f6-411d-9559-70be02639fae';
delete from public.customers where id = '999553a0-c4f6-411d-9559-70be02639fae';

insert into public.admins (id, full_name, email) values
  ('999553a0-c4f6-411d-9559-70be02639fae', 'Admin User', 'admin@example.com');

-- Fill in fields the trigger doesn't populate
update public.customers set location = 'Uyo, Nigeria', phone_no = '+2348010000000' where id = '9733860e-d677-4d54-a9ff-eca68b281c86';
update public.customers set location = 'Abuja, Nigeria', phone_no = '+2348010000037' where id = 'e4c25901-1b9c-460d-99b7-56fb9beddabc';
update public.customers set location = 'Lagos, Nigeria', phone_no = '+2348010000074' where id = '34e8f5e6-5e0b-4187-8361-a022d3eea84c';
update public.customers set location = 'Warri, Nigeria', phone_no = '+2348010000111' where id = '7fefef7d-ad97-4818-b085-c565e5dee7a9';
update public.customers set location = 'Kano, Nigeria', phone_no = '+2348010000148' where id = '36be77a9-f2b8-4003-8b3a-89bd890b877b';
update public.customers set location = 'Ibadan, Nigeria', phone_no = '+2348010000185' where id = 'd614c44d-e1a3-4c0e-9120-3c425427ba30';
update public.customers set location = 'Ibadan, Nigeria', phone_no = '+2348010000222' where id = 'f0f5334e-9e23-4ef4-877b-7b66047d1d98';
update public.customers set location = 'Port Harcourt, Nigeria', phone_no = '+2348010000259' where id = '9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee';
update public.customers set location = 'Warri, Nigeria', phone_no = '+2348010000296' where id = '755c1c3e-e864-4b1d-8c8e-04d35d83fca6';
update public.customers set location = 'Abuja, Nigeria', phone_no = '+2348010000333' where id = '191489c5-2380-4059-9f6f-c87df22d3ee6';
update public.customers set location = 'Uyo, Nigeria', phone_no = '+2348010000370' where id = 'c7b3e855-3908-425f-9226-551ef3c308cc';
update public.customers set location = 'Warri, Nigeria', phone_no = '+2348010000407' where id = '2295389a-a90e-4f23-8e73-a9aed2435f5b';
update public.customers set location = 'Calabar, Nigeria', phone_no = '+2348010000444' where id = 'e9aa9dfc-2d4a-4c8d-9135-32d97ba04421';
update public.customers set location = 'Owerri, Nigeria', phone_no = '+2348010000481' where id = 'b7c05461-8ee5-4299-9a25-b6a621aaabe0';
update public.customers set location = 'Abuja, Nigeria', phone_no = '+2348010000518' where id = 'a9b989a8-3588-4377-9bc0-11f7e9a9baf6';

update public.brands set status = 'approved', description = 'Hand-dyed adire and print womenswear, made in Abeokuta.', location = 'Abeokuta, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/adire-house-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/adire-house-banner.jpg', contact = '+2348220000000', delivery_fee = 2500, payouts_ready = true where id = 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9';
update public.brands set status = 'approved', description = 'Handwoven aso-oke for weddings and big days. A family workshop since 1998.', location = 'Lagos, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/aso-oke-atelier-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/aso-oke-atelier-banner.jpg', contact = '+2348220000041', delivery_fee = 1500, payouts_ready = true where id = '1a26ae0d-027e-407d-86c1-2bf654a5ea10';
update public.brands set status = 'pending', description = 'Modern cuts in classic Ankara prints.', location = 'Ibadan, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/ankara-and-co-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/ankara-and-co-banner.jpg', contact = '+2348220000082', delivery_fee = 2500, payouts_ready = false where id = '661b88b3-51bd-41fc-b737-0e453672ef84';
update public.brands set status = 'approved', description = 'Kaftans, senator sets and shirts in handwoven cotton, cut for every day.', location = 'Lagos, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/yoruba-weave-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/yoruba-weave-banner.jpg', contact = '+2348220000123', delivery_fee = 1500, payouts_ready = true where id = 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a';
update public.brands set status = 'approved', description = 'Streetwear designed and sewn on the Lagos mainland.', location = 'Lagos, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/lagos-streetwear-co-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/lagos-streetwear-co-banner.jpg', contact = '+2348220000164', delivery_fee = 2500, payouts_ready = true where id = 'abcfe251-e889-4249-a67e-29e3b996aaf0';
update public.brands set status = 'approved', description = 'Heavyweight tees, overshirts and denim from Surulere.', location = 'Lagos, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/916-apparel-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/916-apparel-banner.jpg', contact = '+2348220000205', delivery_fee = 1500, payouts_ready = true where id = '74da33e5-0d2d-40e1-abe1-cad84f18f029';
update public.brands set status = 'approved', description = 'Bold caps, denim and outerwear.', location = 'Abeokuta, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/naija-drip-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/naija-drip-banner.jpg', contact = '+2348220000246', delivery_fee = 2500, payouts_ready = true where id = '16212d7b-629e-45dc-a5ac-c9eb86e74425';
update public.brands set status = 'approved', description = 'Shirts, trousers and suits for the Nigerian office.', location = 'Onitsha, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/boardroom-nigeria-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/boardroom-nigeria-banner.jpg', contact = '+2348220000287', delivery_fee = 1500, payouts_ready = true where id = '6a6d8dd3-292f-4e93-8f57-0d912280b660';
update public.brands set status = 'pending', description = 'Bespoke and ready-to-wear suiting for men and women.', location = 'Onitsha, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/executive-cuts-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/executive-cuts-banner.jpg', contact = '+2348220000328', delivery_fee = 2500, payouts_ready = false where id = '38826031-aedf-43a7-856a-d0414fbd7d23';
update public.brands set status = 'approved', description = 'Handmade beadwork and brass jewellery from Warri.', location = 'Warri, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/bead-and-gold-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/bead-and-gold-banner.jpg', contact = '+2348220000369', delivery_fee = 1500, payouts_ready = true where id = '722c7935-6528-4448-84e6-71c0e136fb09';
update public.brands set status = 'approved', description = 'Shoes and bags cut from leather tanned in Kano, plus raffia pieces woven nearby.', location = 'Kano, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/kurmi-leather-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/kurmi-leather-banner.jpg', contact = '+2348220000410', delivery_fee = 3000, payouts_ready = true where id = '87bfe8de-2a19-4696-9910-91caa10b086e';
update public.brands set status = 'approved', description = 'Party and occasion wear for weddings, birthdays and every owambe in between.', location = 'Lagos, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/owambe-edit-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/owambe-edit-banner.jpg', contact = '+2348220000451', delivery_fee = 2000, payouts_ready = true where id = 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45';
update public.brands set status = 'approved', description = 'Contemporary womenswear: tailoring, prints and outerwear made in small runs.', location = 'Lagos, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/imole-studio-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/imole-studio-banner.jpg', contact = '+2348220000492', delivery_fee = 2000, payouts_ready = true where id = 'a1e14936-b20f-4457-8ec1-f4001ce5631c';
update public.brands set status = 'approved', description = 'Resort shirts and sunglasses from Badagry, made for heat and salt air.', location = 'Badagry, Nigeria', profile_picture = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/cowrie-coast-avatar.jpg', banner_image = 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Brands/cowrie-coast-banner.jpg', contact = '+2348220000533', delivery_fee = 2000, payouts_ready = true where id = '9ae92683-9f82-49cd-95bc-19fe527f0bfc';

insert into public.brand_payouts (brand_id, bank_code, bank_name, account_number, account_name, subaccount_code, commission_rate) values
  ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', '058', 'Guaranty Trust Bank', '0398362082', 'Adire House Ltd', 'ACCT_adirehouse', 10.53),
  ('1a26ae0d-027e-407d-86c1-2bf654a5ea10', '058', 'Guaranty Trust Bank', '0266944844', 'Aso-Oke Atelier Ltd', 'ACCT_asookeatelier', 8.56),
  ('ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', '058', 'Guaranty Trust Bank', '0331191390', 'Yoruba Weave Ltd', 'ACCT_yorubaweave', 11.37),
  ('abcfe251-e889-4249-a67e-29e3b996aaf0', '058', 'Guaranty Trust Bank', '0919795579', 'Lagos Streetwear Co Ltd', 'ACCT_lagosstreetwearco', 11.9),
  ('74da33e5-0d2d-40e1-abe1-cad84f18f029', '058', 'Guaranty Trust Bank', '0461415646', '916 Apparel Ltd', 'ACCT_916apparel', 10.52),
  ('16212d7b-629e-45dc-a5ac-c9eb86e74425', '058', 'Guaranty Trust Bank', '0209747451', 'Naija Drip Ltd', 'ACCT_naijadrip', 11.54),
  ('6a6d8dd3-292f-4e93-8f57-0d912280b660', '058', 'Guaranty Trust Bank', '0199585092', 'Boardroom Nigeria Ltd', 'ACCT_boardroomnigeria', 13.22),
  ('722c7935-6528-4448-84e6-71c0e136fb09', '058', 'Guaranty Trust Bank', '0507943839', 'Bead & Gold Ltd', 'ACCT_beadandgold', 10.54),
  ('87bfe8de-2a19-4696-9910-91caa10b086e', '058', 'Guaranty Trust Bank', '0712345601', 'Kurmi Leather Ltd', 'ACCT_kurmileather', 10.5),
  ('fa88bcd5-366b-4dcb-8618-1f9132c0aa45', '058', 'Guaranty Trust Bank', '0712345602', 'Owambe Edit Ltd', 'ACCT_owambeedit', 11),
  ('a1e14936-b20f-4457-8ec1-f4001ce5631c', '058', 'Guaranty Trust Bank', '0712345603', 'Imole Studio Ltd', 'ACCT_imolestudio', 12),
  ('9ae92683-9f82-49cd-95bc-19fe527f0bfc', '058', 'Guaranty Trust Bank', '0712345604', 'Cowrie Coast Ltd', 'ACCT_cowriecoast', 10);

-- ============================================================
-- categories
-- ============================================================
insert into public.categories (name, slug, description, sort_order) values
  ('Dresses', 'dresses', 'Dresses, gowns and minis', 1),
  ('Tops', 'tops', 'Shirts, tees, blouses, kaftans and hoodies', 2),
  ('Bottoms', 'bottoms', 'Trousers, skirts, shorts and wrappers', 3),
  ('Outerwear', 'outerwear', 'Jackets, coats, blazers and overshirts', 4),
  ('Shoes', 'shoes', 'Shoes, sandals, slides and heels', 5),
  ('Bags', 'bags', 'Totes, handbags, clutches and baskets', 6),
  ('Jewellery', 'jewellery', 'Necklaces, earrings, bracelets and rings', 7),
  ('Accessories', 'accessories', 'Everything else that finishes a look', 8),
  ('Scarves', 'scarves', 'Scarves, gele and head wraps', 9),
  ('Hats', 'hats', 'Caps, bucket hats, fila and berets', 10),
  ('Belts', 'belts', 'Belts', 11),
  ('Sunglasses', 'sunglasses', 'Sunglasses', 12),
  ('Watches', 'watches', 'Watches', 13),
  ('Sets', 'sets', 'Matching sets, suits, agbada and senator', 14),
  ('Loungewear', 'loungewear', 'Loungewear, robes and sleepwear', 15),
  ('Swimwear', 'swimwear', 'Swimsuits and cover-ups', 16)
on conflict (slug) do nothing;

-- ============================================================
-- collections
-- ============================================================
insert into public.collections (id, brand_id, name, slug, description, category_id, display_image) values
  ('b0049bc3-5ab0-40fb-aca1-710cc1f41345', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Indigo Hours', 'indigo-hours-b0049b', 'Adire dyed by hand in Abeokuta, worn with satin, poplin and wax print. Every piece is a little different from the next.', (select id from public.categories where slug = 'tops'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/adire-headwrap-satin-jacket.jpg'),
  ('6e79683a-5f68-42f0-8f7c-b50b5f601493', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Cobalt and Ember', 'cobalt-and-ember-6e7968', 'Short-run sets and minis in bright Ankara. When a bolt runs out, so does the style.', (select id from public.categories where slug = 'dresses'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ankara-crop-skirt-sets.jpg'),
  ('c474867c-fa7d-4195-917f-b20a0571a739', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Everyday Ankara', 'everyday-ankara-c47486', 'Easy dresses in Ankara you can wear to work, to church and out after.', (select id from public.categories where slug = 'dresses'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/wax-print-bales.jpg'),
  ('a4f0d14d-7d73-4e53-8d1e-6b87b5765f8d', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Iyawo Edit', 'iyawo-edit-a4f0d1', 'Aso-oke for the bride, the groom and the families. Book a fitting and we weave to your colours.', (select id from public.categories where slug = 'sets'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/aso-oke-couple.jpg'),
  ('c1cd0dca-3f74-492f-8d7e-cdbcb8fed5d4', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Heritage Weaves', 'heritage-weaves-c1cd0d', 'Ceremonial pieces from our family looms: agbada, iro and buba, and gowns in handwoven check.', (select id from public.categories where slug = 'sets'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/check-tiered-gown.jpg'),
  ('905d8f2d-30ba-4460-ae02-61f5428669fc', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', 'Weekday Native', 'weekday-native-905d8f', 'Kaftans and shirts light enough for a Lagos weekday.', (select id from public.categories where slug = 'tops'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/embroidered-kaftan-grey.jpg'),
  ('beb87054-0d5d-4ac2-9941-fdcd67043ae4', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', 'Sunday Best', 'sunday-best-beb870', 'Senator sets in rich colours for church, weddings and family events.', (select id from public.categories where slug = 'sets'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/plum-senator.jpg'),
  ('d12eceda-6f60-49b3-93ba-969858a81da5', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Mainland Uniform', 'mainland-uniform-d12ece', 'Denim, hoodies, hats and slides: what we actually wear around Yaba.', (select id from public.categories where slug = 'tops'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/patched-denim-jacket.jpg'),
  ('0f8daa13-7049-477d-9242-85e59f9c0aec', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'Surulere Basics', 'surulere-basics-0f8daa', 'Heavyweight tees, an overshirt and a trucker jacket, made to be worn for years.', (select id from public.categories where slug = 'tops'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/boxy-tee-black.jpg'),
  ('4e123090-2d65-4a73-b9dd-d8052292654d', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Archive Pieces', 'archive-pieces-4e1230', 'Best-sellers we keep bringing back.', (select id from public.categories where slug = 'outerwear'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/flannel-overshirt.jpg'),
  ('73478f09-670e-4be2-8984-7280d535c05e', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Harmattan Drop', 'harmattan-drop-73478f', 'Raw denim, cargo pants and caps for dusty, cool mornings.', (select id from public.categories where slug = 'bottoms'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/raw-denim-jacket.jpg'),
  ('2c761cfc-86cd-451d-84f4-74d675304bfb', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'Monday Edit', 'monday-edit-2c761c', 'Shirts, trousers, a waistcoat and a suit: the office week, sorted.', (select id from public.categories where slug = 'tops'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lilac-poplin-shirt.jpg'),
  ('cf895cd1-860f-4c84-9e07-bb5a9f595283', '38826031-aedf-43a7-856a-d0414fbd7d23', 'Signature Tailoring', 'signature-tailoring-cf895c', 'Our house cuts, finished by hand in Onitsha.', (select id from public.categories where slug = 'sets'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/sand-three-piece.jpg'),
  ('ac329d24-3e4a-437b-b4a1-30330f2eedd7', '38826031-aedf-43a7-856a-d0414fbd7d23', 'Desk to Dinner', 'desk-to-dinner-ac329d', 'Tailored pieces that work from the morning meeting to dinner.', (select id from public.categories where slug = 'dresses'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/cobalt-shift-dress.jpg'),
  ('ce474bc0-d223-4077-9e84-196d987071cb', '722c7935-6528-4448-84e6-71c0e136fb09', 'Statement Beads', 'statement-beads-ce474b', 'Big, bright beadwork strung by hand: headbands, collars and statement necklaces.', (select id from public.categories where slug = 'jewellery'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/beaded-fringe-headband.jpg'),
  ('a3813905-6656-4917-9deb-c527d7bfd76b', '722c7935-6528-4448-84e6-71c0e136fb09', 'Everyday Brass', 'everyday-brass-a38139', 'Hammered brass and gold beads you can wear every day.', (select id from public.categories where slug = 'jewellery'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/brass-hoops.jpg'),
  ('b4b35deb-151e-4cee-91ac-9a4152793dd0', '87bfe8de-2a19-4696-9910-91caa10b086e', 'Kurmi Classics', 'kurmi-classics-b4b35d', 'Shoes cut from leather tanned in Kano.', (select id from public.categories where slug = 'shoes'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/monk-shoes-tan.jpg'),
  ('b78a446e-8ca2-46f0-9600-139d34afac35', '87bfe8de-2a19-4696-9910-91caa10b086e', 'Carry', 'carry-b78a44', 'Leather and raffia bags for work, the market and the weekend.', (select id from public.categories where slug = 'bags'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/top-handle-bags.jpg'),
  ('141d4941-f16e-4736-a974-98a0f09334dc', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', 'After Party', 'after-party-141d49', 'Lace, satin and body-skimming blue for the evening part of the party.', (select id from public.categories where slug = 'dresses'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lace-corset-gown.jpg'),
  ('f64f3e20-f026-4b03-8f28-575d98dad85e', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', 'Little Guests', 'little-guests-f64f3e', 'Party dresses for the youngest guests.', (select id from public.categories where slug = 'dresses'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/kids-tulle-dress.jpg'),
  ('77d6aa60-f34e-402b-ae06-0916640f0879', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', 'Light Studies', 'light-studies-77d6aa', 'Prints, tailoring and a winter coat. Our first full collection.', (select id from public.categories where slug = 'outerwear'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/print-maxi-set.jpg'),
  ('93d1fffc-4f5f-4764-b335-b1f81fc5e9ba', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', 'Runway 01', 'runway-01-93d1ff', 'Pieces from our first runway show, made to order after the show.', (select id from public.categories where slug = 'outerwear'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/violet-satin-jacket.jpg'),
  ('6a00defd-39c0-4158-b112-84edfcbe950e', '9ae92683-9f82-49cd-95bc-19fe527f0bfc', 'Lagoon', 'lagoon-6a00de', 'Camp shirts and sunglasses for the drive to Badagry and back.', (select id from public.categories where slug = 'sunglasses'), 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/blue-stripe-camp-shirt.jpg');

-- ============================================================
-- products
-- ============================================================
insert into public.products (id, brand_id, category_id, collection_id, name, slug, description, price, stock_quantity, product_images, features, specifications, free_shipping, return_days) values
  ('71d55adb-3fe8-4e1d-bf94-8b1eea00e81e', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', (select id from public.categories where slug = 'outerwear'), 'b0049bc3-5ab0-40fb-aca1-710cc1f41345', 'Adire Headwrap and Satin Jacket', 'adire-headwrap-and-satin-jacket-71d55a', 'A loose satin jacket in sky blue with a matching headwrap in hand-dyed indigo adire. The jacket has dropped shoulders and deep cuffs; the headwrap is long enough for a high, full tie.', 40000, 17, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/adire-headwrap-satin-jacket.jpg'], ARRAY['Headwrap dyed by hand in Abeokuta', 'Jacket in heavy satin with a soft drape', 'Headwrap and jacket sold together'], '{"material":"Satin (jacket), cotton adire (headwrap)","fit":"Relaxed","care":"Dry clean only"}'::jsonb, true, 14),
  ('6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', (select id from public.categories where slug = 'tops'), 'b0049bc3-5ab0-40fb-aca1-710cc1f41345', 'Red Bloom Print Blouse', 'red-bloom-print-blouse-6a3d1f', 'A short-sleeved blouse in a red and white floral print, cut straight with a soft round neck. Tuck it into a wrapper or wear it loose over jeans.', 18000, 16, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/red-bloom-blouse.jpg'], ARRAY['Lightweight cotton print', 'Straight, easy cut', 'Hand-finished hems'], '{"material":"Cotton","fit":"Straight","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('3c5962f2-0906-4dbb-bede-6099f5815afe', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', (select id from public.categories where slug = 'scarves'), 'b0049bc3-5ab0-40fb-aca1-710cc1f41345', 'Woven Turban, Ochre and Black', 'woven-turban-ochre-and-black-3c5962', 'A pre-shaped turban in an ochre and black weave. It sits high and full without pins, and slips on in seconds.', 17000, 38, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/woven-turban-ochre.jpg'], ARRAY['Pre-tied, no pins needed', 'Woven ochre and black pattern', 'Soft lining'], '{"material":"Cotton blend","fit":"One size, adjustable","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('3ac61227-170e-4331-addc-0550f89f4b3c', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', (select id from public.categories where slug = 'bottoms'), 'b0049bc3-5ab0-40fb-aca1-710cc1f41345', 'Wax-Print Wrapper Skirt', 'wax-print-wrapper-skirt-3ac612', 'A full wrapper skirt in a sky blue and marigold wax print with a butterfly motif. It ties at the waist, so it fits across a few sizes.', 28000, 15, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/wax-print-wrapper.jpg'], ARRAY['Six yards of wax print', 'Ties at the waist', 'Wear it long or folded to midi length'], '{"material":"Cotton wax print","fit":"Wrap, adjustable","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('485d8fdb-562c-4b34-83fd-e45ec91159c5', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', (select id from public.categories where slug = 'tops'), 'b0049bc3-5ab0-40fb-aca1-710cc1f41345', 'Ankara Tabard over Poplin Shirt', 'ankara-tabard-over-poplin-shirt-485d8f', 'A crisp white poplin shirt under a sleeveless tabard in a blue and orange Ankara. Made to your measurements and ready in ten working days.', 26000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ankara-tabard-poplin.jpg'], ARRAY['Made to measure', 'Tabard and shirt sold together', 'Shell buttons'], '{"material":"Cotton poplin, cotton Ankara","fit":"Made to measure","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 0),
  ('3dc72ac3-3a00-49b3-b569-400f52005195', '661b88b3-51bd-41fc-b737-0e453672ef84', (select id from public.categories where slug = 'dresses'), 'c474867c-fa7d-4195-917f-b20a0571a739', 'Puff-Sleeve Ankara Dress, Green', 'puff-sleeve-ankara-dress-green-3dc72a', 'A fitted dress in green and orange Ankara with gathered puff sleeves and a scoop neck. Easy enough for the office, bright enough for Friday.', 17000, 10, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/puff-sleeve-ankara-green.jpg'], ARRAY['Gathered puff sleeves', 'Concealed back zip', 'Fully lined bodice'], '{"material":"Cotton Ankara","fit":"Fitted","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('2113521c-a9f7-476e-b4cc-4dca03d33489', '661b88b3-51bd-41fc-b737-0e453672ef84', (select id from public.categories where slug = 'dresses'), 'c474867c-fa7d-4195-917f-b20a0571a739', 'Strapless Ankara Dress, Ember', 'strapless-ankara-dress-ember-211352', 'A strapless midi in a red and black sunburst Ankara, with a boned bodice that stays put and a softly flared skirt.', 21000, 48, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/strapless-ankara-ember.jpg'], ARRAY['Boned bodice', 'Flared midi skirt', 'Back zip with hook'], '{"material":"Cotton Ankara","fit":"Fitted bodice, flared skirt","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('8e8dae54-43d8-4496-873a-70778eec86ca', '661b88b3-51bd-41fc-b737-0e453672ef84', (select id from public.categories where slug = 'dresses'), '6e79683a-5f68-42f0-8f7c-b50b5f601493', 'Ankara Bodycon Mini, Cobalt', 'ankara-bodycon-mini-cobalt-8e8dae', 'A short, fitted dress in a cobalt and white Ankara with off-the-shoulder sleeves. Cut to your measurements.', 32000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ankara-bodycon-cobalt.jpg'], ARRAY['Made to measure', 'Off-the-shoulder neckline', 'Limited run of this print'], '{"material":"Cotton Ankara with stretch lining","fit":"Made to measure","care":"Machine wash cold, line dry in shade"}'::jsonb, true, 0),
  ('430b64e4-2bd6-4a6c-945d-f6565f7c8b15', '661b88b3-51bd-41fc-b737-0e453672ef84', (select id from public.categories where slug = 'sets'), '6e79683a-5f68-42f0-8f7c-b50b5f601493', 'Ankara Crop Top and Skirt Set', 'ankara-crop-top-and-skirt-set-430b64', 'A matching set: a structured crop top and a high-waisted pencil skirt in two coordinating Ankara prints. Wear them together or apart.', 31000, 10, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ankara-crop-skirt-sets.jpg'], ARRAY['Two pieces sold together', 'Structured crop top', 'High-waisted skirt with back slit'], '{"material":"Cotton Ankara","fit":"Fitted","care":"Machine wash cold, line dry in shade"}'::jsonb, true, 14),
  ('74875566-861b-4e9a-a6e3-229b8fe2e999', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', (select id from public.categories where slug = 'sets'), 'c1cd0dca-3f74-492f-8d7e-cdbcb8fed5d4', 'Cream Aso-Oke Agbada with Fila', 'cream-aso-oke-agbada-with-fila-748755', 'A three-piece agbada in cream and gold aso-oke, with matching fila. Woven on our looms in Lagos and made to your measurements.', 47000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/aso-oke-agbada.jpg'], ARRAY['Made to measure', 'Agbada, buba, sokoto and fila', 'Hand-embroidered neckline'], '{"material":"Handwoven aso-oke","fit":"Made to measure","care":"Dry clean only"}'::jsonb, true, 0),
  ('24b4e023-a791-40a8-866d-306e8f5d0e13', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', (select id from public.categories where slug = 'scarves'), 'a4f0d14d-7d73-4e53-8d1e-6b87b5765f8d', 'Velvet Gele Turban, Wine', 'velvet-gele-turban-wine-24b4e0', 'A pre-tied gele in crushed wine velvet with a sculpted twist at the front. Ready to wear, no tying skills needed.', 20000, 42, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/velvet-turban-wine.jpg'], ARRAY['Pre-tied and shaped', 'Crushed velvet', 'Adjustable inner band'], '{"material":"Velvet","fit":"One size, adjustable","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('af1677e3-43ff-40c6-b9c0-f0277878d6de', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', (select id from public.categories where slug = 'sets'), 'a4f0d14d-7d73-4e53-8d1e-6b87b5765f8d', 'White Buba and Sokoto with Cap', 'white-buba-and-sokoto-with-cap-af1677', 'A white buba and sokoto with a woven cap, for the groom''s family or any day that calls for white. Made to your measurements.', 24000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/white-buba-hausa-cap.jpg'], ARRAY['Made to measure', 'Buba, sokoto and cap', 'Light cotton for long days'], '{"material":"Cotton, woven cap","fit":"Made to measure","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 0),
  ('5d9dd892-e749-41c9-9e36-7db86bda08da', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', (select id from public.categories where slug = 'dresses'), 'c1cd0dca-3f74-492f-8d7e-cdbcb8fed5d4', 'Handwoven Check Tiered Gown', 'handwoven-check-tiered-gown-5d9dd8', 'A floor-length gown in a handwoven multicolour check, with a fitted bodice and tiered, ruffled skirt. Pair it with coral beads for a traditional wedding.', 30000, 22, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/check-tiered-gown.jpg'], ARRAY['Handwoven check', 'Fitted bodice, tiered skirt', 'Fully lined'], '{"material":"Handwoven cotton","fit":"Fitted bodice","care":"Dry clean only"}'::jsonb, true, 14),
  ('da06a8d1-5eb9-46df-9586-f807df7ac161', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', (select id from public.categories where slug = 'sets'), 'c1cd0dca-3f74-492f-8d7e-cdbcb8fed5d4', 'Cream Aso-Oke Iro and Buba with Gele', 'cream-aso-oke-iro-and-buba-with-gele-da06a8', 'Iro, buba and gele in cream and gold aso-oke, woven to match our agbada. Order both for a couple''s look.', 26000, 33, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/aso-oke-iro-buba.jpg'], ARRAY['Iro, buba and gele', 'Matches the Cream Aso-Oke Agbada', 'Hand-finished edges'], '{"material":"Handwoven aso-oke, lace buba","fit":"Wrap iro, relaxed buba","care":"Dry clean only"}'::jsonb, false, 14),
  ('fcb244f4-614e-4c38-bd53-8602b0223a77', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', (select id from public.categories where slug = 'sets'), 'beb87054-0d5d-4ac2-9941-fdcd67043ae4', 'Plum Senator Set', 'plum-senator-set-fcb244', 'A long senator top and trousers in deep plum, with a hidden placket and a clean, collarless neck. Cut in a fine wool-blend that holds its shape all day.', 59000, 31, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/plum-senator.jpg'], ARRAY['Top and trousers sold together', 'Hidden button placket', 'Side pockets'], '{"material":"Wool blend","fit":"Regular","care":"Dry clean only"}'::jsonb, true, 14),
  ('87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', (select id from public.categories where slug = 'tops'), '905d8f2d-30ba-4460-ae02-61f5428669fc', 'Embroidered Kaftan, Dove Grey', 'embroidered-kaftan-dove-grey-87f037', 'A knee-length kaftan in dove grey with white embroidery down the placket. Light enough for midday heat.', 28000, 43, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/embroidered-kaftan-grey.jpg'], ARRAY['Hand embroidery at the neck', 'Side slits', 'Light cotton'], '{"material":"Cotton","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('34013143-9dbf-468d-8b02-ca7c8d35a98b', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', (select id from public.categories where slug = 'tops'), '905d8f2d-30ba-4460-ae02-61f5428669fc', 'Handwoven Cotton Shirt, Ash', 'handwoven-cotton-shirt-ash-340131', 'A long-sleeved shirt in ash-grey cotton woven on a narrow loom, with a soft collar and a slightly curved hem.', 29000, 21, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ash-shirt-front.jpg', 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ash-shirt-arms-crossed.jpg'], ARRAY['Handwoven cotton', 'Soft, unlined collar', 'Wear it tucked or loose'], '{"material":"Handwoven cotton","fit":"Regular","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('2b8c2864-a56f-4254-82de-e1121f58cd57', 'abcfe251-e889-4249-a67e-29e3b996aaf0', (select id from public.categories where slug = 'hats'), 'd12eceda-6f60-49b3-93ba-969858a81da5', 'Camo Bucket Hat', 'camo-bucket-hat-2b8c28', 'A soft bucket hat in a sand camo cotton twill with a short, downturned brim.', 9000, 38, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/camo-bucket-hat.jpg'], ARRAY['Cotton twill', 'Stitched brim', 'Packs flat'], '{"material":"Cotton twill","fit":"Two sizes","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('a780aa5d-2585-4cd6-9e38-008b8cb18a07', 'abcfe251-e889-4249-a67e-29e3b996aaf0', (select id from public.categories where slug = 'shoes'), 'd12eceda-6f60-49b3-93ba-969858a81da5', 'Suede Slides, Black', 'suede-slides-black-a780aa', 'Black suede slides on a cushioned tan footbed. Wide straps, easy on and off.', 12000, 50, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/black-suede-slides.jpg'], ARRAY['Suede upper', 'Cushioned footbed', 'Rubber sole'], '{"material":"Suede, rubber","fit":"True to size","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('312f6462-a7b4-4474-b3a4-2996e6728309', 'abcfe251-e889-4249-a67e-29e3b996aaf0', (select id from public.categories where slug = 'outerwear'), 'd12eceda-6f60-49b3-93ba-969858a81da5', 'Patched Denim Jacket', 'patched-denim-jacket-312f64', 'A washed denim jacket covered in hand-stitched patches and fraying. One oversized size; every jacket is patched a little differently.', 28000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/patched-denim-jacket.jpg'], ARRAY['Hand-stitched patches', 'Oversized fit, one size', 'Each one is unique'], '{"material":"Cotton denim","fit":"Oversized","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('ee1ecdd8-dbad-4969-9034-94be37d6854a', 'abcfe251-e889-4249-a67e-29e3b996aaf0', (select id from public.categories where slug = 'tops'), 'd12eceda-6f60-49b3-93ba-969858a81da5', 'Graphic Hoodie, Chalk', 'graphic-hoodie-chalk-ee1ecd', 'A heavyweight hoodie in chalk white with a black print across the chest.', 21000, 22, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/chalk-graphic-hoodie.jpg'], ARRAY['Heavyweight fleece', 'Screen-printed graphic', 'Double-layer hood'], '{"material":"Cotton fleece","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('b9cd9c94-3050-45c8-b2e6-14b8f33562ec', '74da33e5-0d2d-40e1-abe1-cad84f18f029', (select id from public.categories where slug = 'hats'), '0f8daa13-7049-477d-9242-85e59f9c0aec', 'Six-Panel Cap, Green and Gold', 'six-panel-cap-green-and-gold-b9cd9c', 'A structured six-panel cap in green with a gold brim and an adjustable snap back.', 5000, 33, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/green-gold-cap.jpg'], ARRAY['Structured crown', 'Snapback closure', 'Embroidered eyelets'], '{"material":"Cotton twill","fit":"One size, adjustable","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('0352f3d3-8ab1-43e1-ae1f-22ac16ccb720', '74da33e5-0d2d-40e1-abe1-cad84f18f029', (select id from public.categories where slug = 'tops'), '0f8daa13-7049-477d-9242-85e59f9c0aec', 'Vintage Wash Graphic Tee', 'vintage-wash-graphic-tee-0352f3', 'A boxy tee in washed black with a large front print. Garment-dyed, so it looks lived-in from day one.', 11000, 11, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/vintage-graphic-tee.jpg'], ARRAY['Garment-dyed', 'Oversized print', 'Boxy fit'], '{"material":"Cotton jersey","fit":"Boxy","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('f7d780c4-59e2-41ee-8002-6afa7e2096a9', '74da33e5-0d2d-40e1-abe1-cad84f18f029', (select id from public.categories where slug = 'outerwear'), '0f8daa13-7049-477d-9242-85e59f9c0aec', 'Denim Trucker Jacket, Mid Wash', 'denim-trucker-jacket-mid-wash-f7d780', 'A classic trucker jacket in a mid-wash denim, with chest pockets and a boxy, cropped body. Wear it with the matching jeans or on its own.', 28000, 12, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/mid-wash-trucker.jpg'], ARRAY['Chest flap pockets', 'Metal shank buttons', 'Cropped, boxy body'], '{"material":"Cotton denim","fit":"Boxy","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('0e55c51e-5689-420a-986a-813586d09367', '74da33e5-0d2d-40e1-abe1-cad84f18f029', (select id from public.categories where slug = 'outerwear'), '0f8daa13-7049-477d-9242-85e59f9c0aec', 'Olive Overshirt with Back Print', 'olive-overshirt-with-back-print-0e55c5', 'A heavy cotton overshirt in olive with a printed panel across the back. Wear it open over a tee.', 23000, 34, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/olive-overshirt.jpg'], ARRAY['Printed back panel', 'Two chest pockets', 'Heavy cotton'], '{"material":"Cotton twill","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('5cc8d85b-dd99-45e0-ad1d-40f48a028008', '74da33e5-0d2d-40e1-abe1-cad84f18f029', (select id from public.categories where slug = 'tops'), '0f8daa13-7049-477d-9242-85e59f9c0aec', 'Heavyweight Boxy Tee, Black', 'heavyweight-boxy-tee-black-5cc8d8', 'Our everyday tee in a 260gsm black cotton, with a wide neck rib and dropped shoulders. It keeps its shape wash after wash.', 15000, 49, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/boxy-tee-black.jpg', 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/boxy-tee-black-side.jpg'], ARRAY['260gsm cotton', 'Dropped shoulders', 'Thick neck rib'], '{"material":"Cotton jersey","fit":"Boxy","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('818114bc-7923-4f85-9ccb-fc94216d5fc6', '16212d7b-629e-45dc-a5ac-c9eb86e74425', (select id from public.categories where slug = 'hats'), '73478f09-670e-4be2-8984-7280d535c05e', 'Embroidered Dad Cap', 'embroidered-dad-cap-818114', 'A soft, unstructured cap with embroidery on the front and a curved brim. Stack a few; we won''t tell.', 8000, 18, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/stacked-caps.jpg'], ARRAY['Unstructured crown', 'Embroidered front', 'Brass buckle strap'], '{"material":"Cotton twill","fit":"One size, adjustable","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('54d8eee0-ab05-45c7-b3ed-475375a6c739', '16212d7b-629e-45dc-a5ac-c9eb86e74425', (select id from public.categories where slug = 'bottoms'), '73478f09-670e-4be2-8984-7280d535c05e', 'Utility Cargo Pants, Khaki', 'utility-cargo-pants-khaki-54d8ee', 'Relaxed cargo pants in khaki ripstop with deep side pockets and a drawcord hem.', 18000, 33, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/khaki-cargo.jpg'], ARRAY['Six pockets', 'Drawcord hem', 'Ripstop cotton'], '{"material":"Cotton ripstop","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('6081ddc0-0d12-4851-9931-5709d455c0d3', '16212d7b-629e-45dc-a5ac-c9eb86e74425', (select id from public.categories where slug = 'outerwear'), '73478f09-670e-4be2-8984-7280d535c05e', 'Raw Denim Jacket, Indigo', 'raw-denim-jacket-indigo-6081dd', 'A dark, unwashed denim jacket that fades to your shape over time. Cut big, in one size.', 27000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/raw-denim-jacket.jpg'], ARRAY['Raw, unwashed denim', 'One size, oversized', 'Fades with wear'], '{"material":"Raw cotton denim","fit":"Oversized","care":"Wash rarely, cold, inside out"}'::jsonb, false, 14),
  ('6da4b5e4-24b7-4102-a33f-2d676fb58548', '16212d7b-629e-45dc-a5ac-c9eb86e74425', (select id from public.categories where slug = 'outerwear'), '4e123090-2d65-4a73-b9dd-d8052292654d', 'Heavy Flannel Overshirt', 'heavy-flannel-overshirt-6da4b5', 'A brushed flannel overshirt in red and black plaid, heavy enough to wear as a jacket on harmattan mornings.', 26000, 14, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/flannel-overshirt.jpg'], ARRAY['Brushed flannel', 'Snap front', 'Two chest pockets'], '{"material":"Cotton flannel","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', '6a6d8dd3-292f-4e93-8f57-0d912280b660', (select id from public.categories where slug = 'tops'), '2c761cfc-86cd-451d-84f4-74d675304bfb', 'Lilac Poplin Shirt', 'lilac-poplin-shirt-22c456', 'A crisp lilac poplin shirt with a spread collar. Smart under a suit, easy with just trousers.', 20000, 53, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lilac-poplin-shirt.jpg'], ARRAY['Non-iron cotton poplin', 'Spread collar', 'Two-button cuffs'], '{"material":"Cotton poplin","fit":"Slim","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('f1e159ca-5f1c-4494-aa89-ae5df4e715ee', '6a6d8dd3-292f-4e93-8f57-0d912280b660', (select id from public.categories where slug = 'bottoms'), '2c761cfc-86cd-451d-84f4-74d675304bfb', 'Slim Charcoal Trousers', 'slim-charcoal-trousers-f1e159', 'Flat-front trousers in charcoal, slim through the leg with a clean break at the shoe.', 20000, 33, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/charcoal-trousers.jpg'], ARRAY['Flat front', 'Unfinished hem for tailoring', 'Belt loops and side adjusters'], '{"material":"Wool-poly blend","fit":"Slim","care":"Dry clean only"}'::jsonb, false, 14),
  ('6c8b2eaa-3b5f-4598-9d6c-1f5b2d951258', '6a6d8dd3-292f-4e93-8f57-0d912280b660', (select id from public.categories where slug = 'tops'), '2c761cfc-86cd-451d-84f4-74d675304bfb', 'Slate Waistcoat', 'slate-waistcoat-6c8b2e', 'A five-button waistcoat in slate grey with a satin back and an adjustable strap.', 17000, 44, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/slate-waistcoat.jpg'], ARRAY['Satin back', 'Adjustable back strap', 'Two welt pockets'], '{"material":"Wool blend","fit":"Fitted","care":"Dry clean only"}'::jsonb, false, 14),
  ('5ebbed11-fe58-4b51-ac4b-b57b381337bb', '6a6d8dd3-292f-4e93-8f57-0d912280b660', (select id from public.categories where slug = 'sets'), '2c761cfc-86cd-451d-84f4-74d675304bfb', 'Navy Double-Breasted Suit', 'navy-double-breasted-suit-5ebbed', 'A double-breasted suit in navy with peak lapels and matching trousers. Free hemming and sleeve adjustment.', 85000, 12, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/navy-db-suit.jpg'], ARRAY['Peak lapels', 'Half-canvassed jacket', 'Free hemming'], '{"material":"Wool blend","fit":"Regular","care":"Dry clean only"}'::jsonb, true, 14),
  ('729fc78d-4a98-4dd2-85bf-b0d57666234e', '38826031-aedf-43a7-856a-d0414fbd7d23', (select id from public.categories where slug = 'tops'), 'cf895cd1-860f-4c84-9e07-bb5a9f595283', 'Band-Collar Shirt, White', 'band-collar-shirt-white-729fc7', 'A white shirt with a band collar and a concealed placket, made to wear under a blazer without a tie.', 19000, 36, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/band-collar-shirt.jpg'], ARRAY['Band collar', 'Concealed placket', 'Cotton poplin'], '{"material":"Cotton poplin","fit":"Regular","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('53126d4a-df40-4545-82a1-949d99e4fea6', '38826031-aedf-43a7-856a-d0414fbd7d23', (select id from public.categories where slug = 'dresses'), 'ac329d24-3e4a-437b-b4a1-30330f2eedd7', 'Cobalt Shift Dress', 'cobalt-shift-dress-53126d', 'A cobalt shift dress with a V-neck and tie cuffs. Falls just above the knee.', 26000, 34, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/cobalt-shift-dress.jpg'], ARRAY['V-neck', 'Tie cuffs', 'Side pockets'], '{"material":"Crepe","fit":"Straight","care":"Dry clean only"}'::jsonb, false, 14),
  ('478833db-4bcf-4b90-a6a0-235907bfa39e', '38826031-aedf-43a7-856a-d0414fbd7d23', (select id from public.categories where slug = 'bottoms'), 'ac329d24-3e4a-437b-b4a1-30330f2eedd7', 'Pleated Wide-Leg Trousers, Chocolate', 'pleated-wide-leg-trousers-chocolate-478833', 'Double-pleated trousers in chocolate brown with a high waist and a wide, straight leg.', 24000, 38, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/wide-leg-trousers.jpg'], ARRAY['Double pleats', 'High rise', 'Side adjusters'], '{"material":"Wool blend","fit":"Wide leg","care":"Dry clean only"}'::jsonb, false, 14),
  ('f5aa07ad-3090-476c-aaa1-5d3e7c2157c9', '38826031-aedf-43a7-856a-d0414fbd7d23', (select id from public.categories where slug = 'outerwear'), 'cf895cd1-860f-4c84-9e07-bb5a9f595283', 'Navy Tailored Blazer', 'navy-tailored-blazer-f5aa07', 'A single-breasted navy blazer with notch lapels and a soft shoulder. Wear it with the trousers or over denim.', 39000, 39, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/navy-blazer.jpg'], ARRAY['Soft shoulder', 'Half-lined', 'Functional cuff buttons'], '{"material":"Wool blend","fit":"Slim","care":"Dry clean only"}'::jsonb, true, 14),
  ('ffd71e6d-4d7e-46ad-93d4-a877ad96c7f7', '38826031-aedf-43a7-856a-d0414fbd7d23', (select id from public.categories where slug = 'sets'), 'cf895cd1-860f-4c84-9e07-bb5a9f595283', 'Sand Three-Piece Suit', 'sand-three-piece-suit-ffd71e', 'A sand-coloured three-piece suit: jacket, waistcoat and trousers. Cut and finished by hand in Onitsha.', 95000, 9, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/sand-three-piece.jpg'], ARRAY['Jacket, waistcoat and trousers', 'Hand-finished buttonholes', 'Free alterations'], '{"material":"Linen-wool blend","fit":"Regular","care":"Dry clean only"}'::jsonb, true, 14),
  ('253fdd79-3673-4e4d-80f9-bf6a482d7f83', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'jewellery'), 'ce474bc0-d223-4077-9e84-196d987071cb', 'Turquoise Statement Necklace', 'turquoise-statement-necklace-253fdd', 'A chunky necklace of turquoise beads strung on waxed cord, with a brass clasp.', 13000, 43, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/turquoise-necklace.jpg'], ARRAY['Hand-strung', 'Brass clasp', 'Adjustable length'], '{"material":"Glass beads, waxed cord, brass","fit":"45 to 50 cm","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('02db2b98-212b-4037-b6e4-5a7a80cecfac', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'jewellery'), 'ce474bc0-d223-4077-9e84-196d987071cb', 'Beaded Fringe Headband', 'beaded-fringe-headband-02db2b', 'A headband of seed beads in a zigzag pattern, finished with a fringe that falls across the forehead.', 8000, 11, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/beaded-fringe-headband.jpg'], ARRAY['Hand-beaded', 'Elastic back', 'Beaded fringe'], '{"material":"Glass seed beads","fit":"One size, elastic","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('e12daf07-64d8-4ed5-b36e-2f30e7366b45', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'bags'), 'a3813905-6656-4917-9deb-c527d7bfd76b', 'Pleated Leather Tote, Black', 'pleated-leather-tote-black-e12daf', 'A soft black tote with pleated sides and slim handles. Big enough for a laptop and lunch.', 29000, 25, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/pleated-tote.jpg'], ARRAY['Pleated sides', 'Fits a 14-inch laptop', 'Inside zip pocket'], '{"material":"Leather","fit":"38 x 30 x 12 cm","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('2c23a472-594e-4508-a8f0-be9fc6cbb2da', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'jewellery'), 'ce474bc0-d223-4077-9e84-196d987071cb', 'Brass Coin Collar Necklace', 'brass-coin-collar-necklace-2c23a4', 'A wide collar of brass discs and coral-red beads, layered so it moves when you do.', 32000, 6, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/brass-coin-collar.jpg'], ARRAY['Hand-cut brass discs', 'Coral-red glass beads', 'Hook clasp'], '{"material":"Brass, glass beads","fit":"Collar, 40 cm","care":"Polish with a soft cloth"}'::jsonb, true, 14),
  ('e382cb26-3589-42fe-9ef5-b06adace82aa', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'jewellery'), 'a3813905-6656-4917-9deb-c527d7bfd76b', 'Hammered Brass Hoops', 'hammered-brass-hoops-e382cb', 'Oval hoops in hammered brass. Light enough to wear all day.', 14000, 22, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/brass-hoops.jpg'], ARRAY['Hammered by hand', 'Lightweight', 'Hypoallergenic posts'], '{"material":"Brass, stainless steel posts","fit":"4 cm drop","care":"Polish with a soft cloth"}'::jsonb, false, 14),
  ('df762407-2776-45e2-806d-2004ac902730', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'jewellery'), 'ce474bc0-d223-4077-9e84-196d987071cb', 'Beaded Pendant Headband', 'beaded-pendant-headband-df7624', 'A beaded headband in red, green and gold, sold with a matching beaded pendant on a black cord.', 11000, 9, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/beaded-pendant-headband.jpg'], ARRAY['Headband and pendant set', 'Hand-beaded', 'Adjustable cord'], '{"material":"Glass seed beads, cord","fit":"One size","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('90c4c61d-ac84-4754-9c06-c92009e5fceb', '722c7935-6528-4448-84e6-71c0e136fb09', (select id from public.categories where slug = 'jewellery'), 'a3813905-6656-4917-9deb-c527d7bfd76b', 'Gold Bead Bracelet and Signet Ring', 'gold-bead-bracelet-and-signet-ring-90c4c6', 'A bracelet of large gold-tone beads with a matching signet ring. Worn together or apart.', 18000, 15, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/gold-bead-bracelet.jpg'], ARRAY['Bracelet and ring set', 'Gold-tone brass', 'Elastic bracelet'], '{"material":"Gold-plated brass","fit":"Ring sizes 9 to 11","care":"Keep dry"}'::jsonb, false, 14),
  ('71196283-b612-4d32-a80b-b99ce616a510', '87bfe8de-2a19-4696-9910-91caa10b086e', (select id from public.categories where slug = 'shoes'), 'b4b35deb-151e-4cee-91ac-9a4152793dd0', 'Double Monk Shoes, Tan', 'double-monk-shoes-tan-711962', 'Double monk-strap shoes in tan calf leather with a leather sole and brass buckles.', 38000, 21, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/monk-shoes-tan.jpg'], ARRAY['Kano-tanned calf leather', 'Leather sole with rubber heel', 'Brass buckles'], '{"material":"Calf leather","fit":"True to size","care":"Condition monthly"}'::jsonb, true, 14),
  ('0cda462b-02fd-4e1c-83a3-186400901c2e', '87bfe8de-2a19-4696-9910-91caa10b086e', (select id from public.categories where slug = 'bags'), 'b78a446e-8ca2-46f0-9600-139d34afac35', 'Structured Top-Handle Bag', 'structured-top-handle-bag-0cda46', 'A structured tote with a flat top handle, a padlock charm and a detachable strap.', 45000, 10, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/top-handle-bags.jpg'], ARRAY['Smooth leather', 'Detachable shoulder strap', 'Padlock charm'], '{"material":"Leather","fit":"32 x 25 x 14 cm","care":"Condition monthly"}'::jsonb, true, 14),
  ('d85b05f1-4f74-4cdf-93c7-24ee30962183', '87bfe8de-2a19-4696-9910-91caa10b086e', (select id from public.categories where slug = 'shoes'), 'b4b35deb-151e-4cee-91ac-9a4152793dd0', 'Pointed Heels, Ivory', 'pointed-heels-ivory-d85b05', 'Pointed-toe court heels in ivory leather on a slim 9 cm heel. Made for weddings and photos.', 27000, 15, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ivory-heels.jpg'], ARRAY['9 cm heel', 'Padded insole', 'Leather lining'], '{"material":"Leather","fit":"True to size","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('36ce355b-ced2-45c4-8dc9-2e30676cc147', '87bfe8de-2a19-4696-9910-91caa10b086e', (select id from public.categories where slug = 'bags'), 'b78a446e-8ca2-46f0-9600-139d34afac35', 'Quilted Puff Tote, Sky', 'quilted-puff-tote-sky-36ce35', 'A soft tote of padded leather strips woven into a quilted grid. Light and squashy, with two long handles.', 22000, 8, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/quilted-tote-sky.jpg'], ARRAY['Woven padded leather', 'Magnetic closure', 'Very light'], '{"material":"Nappa leather","fit":"40 x 30 cm","care":"Spot clean, store in a dry place"}'::jsonb, false, 14),
  ('b1bc813c-3221-435f-afbe-32d240c367af', '87bfe8de-2a19-4696-9910-91caa10b086e', (select id from public.categories where slug = 'bags'), 'b78a446e-8ca2-46f0-9600-139d34afac35', 'Raffia Market Basket', 'raffia-market-basket-b1bc81', 'A woven raffia basket bag with leather handles, in two sizes. For the market, the beach or a picnic.', 15000, 18, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/raffia-baskets.jpg'], ARRAY['Hand-woven raffia', 'Leather handles', 'Two sizes'], '{"material":"Raffia, leather","fit":"Small 25 cm, large 35 cm","care":"Keep dry"}'::jsonb, false, 14),
  ('dae96647-bbac-483c-b43c-f63a4f1ff248', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', (select id from public.categories where slug = 'dresses'), '141d4941-f16e-4736-a974-98a0f09334dc', 'Black Lace Corset Gown', 'black-lace-corset-gown-dae966', 'A floor-length gown in black corded lace with a sweetheart corset, sheer neckline and a high leg slit.', 65000, 9, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lace-corset-gown.jpg', 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lace-detail.jpg'], ARRAY['Boned corset', 'Corded lace', 'Leg slit'], '{"material":"Corded lace, satin lining","fit":"Fitted","care":"Dry clean only"}'::jsonb, true, 14),
  ('7689ba94-e575-4701-ba99-acf9305bbd2f', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', (select id from public.categories where slug = 'dresses'), '141d4941-f16e-4736-a974-98a0f09334dc', 'Sapphire Bodycon Dress', 'sapphire-bodycon-dress-7689ba', 'A one-shoulder bodycon dress in sapphire stretch crepe that ends just above the knee.', 38000, 14, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/sapphire-bodycon.jpg'], ARRAY['One-shoulder neckline', 'Stretch crepe', 'Invisible back zip'], '{"material":"Stretch crepe","fit":"Bodycon","care":"Dry clean only"}'::jsonb, true, 14),
  ('29bfc14c-1857-40f5-9adb-be50ef13459c', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', (select id from public.categories where slug = 'dresses'), '141d4941-f16e-4736-a974-98a0f09334dc', 'Ocean Blue Wrap Mini', 'ocean-blue-wrap-mini-29bfc1', 'A short wrap dress in ocean blue satin with a tie waist. Works for a beach party or a late dinner.', 34000, 16, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ocean-wrap-mini.jpg'], ARRAY['Tie waist', 'Satin', 'Adjustable wrap'], '{"material":"Satin","fit":"Wrap","care":"Dry clean only"}'::jsonb, true, 14),
  ('9b63304e-3937-4da3-ad87-35f9a927a1ca', 'fa88bcd5-366b-4dcb-8618-1f9132c0aa45', (select id from public.categories where slug = 'dresses'), 'f64f3e20-f026-4b03-8f28-575d98dad85e', 'Tulle Party Dress, Cobalt', 'tulle-party-dress-cobalt-9b6330', 'A girls'' party dress with a full skirt of tiered cobalt tulle and a soft cotton lining that won''t scratch.', 25000, 15, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/kids-tulle-dress.jpg'], ARRAY['Tiered tulle skirt', 'Cotton lining', 'Back buttons'], '{"material":"Tulle, cotton lining","fit":"True to age","care":"Hand wash cold"}'::jsonb, false, 14),
  ('eb632503-8e1f-4ca4-9b46-f87a4e4ff1af', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', (select id from public.categories where slug = 'sets'), '77d6aa60-f34e-402b-ae06-0916640f0879', 'Printed Maxi Two-Piece, Blue', 'printed-maxi-two-piece-blue-eb6325', 'A cropped top and a full maxi skirt in a blue and white print. Light, swishy, and easy to split up.', 34000, 18, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/print-maxi-set.jpg'], ARRAY['Two pieces sold together', 'Elastic-back waist', 'Fully lined skirt'], '{"material":"Cotton voile","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, true, 14),
  ('b2303267-3a0e-4fc5-b72f-4c7cac9dbf53', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', (select id from public.categories where slug = 'outerwear'), '77d6aa60-f34e-402b-ae06-0916640f0879', 'Tuxedo Blazer, Black', 'tuxedo-blazer-black-b23032', 'A black single-button blazer with satin lapels and a nipped waist. Wear it with the trousers, a skirt or a crop top.', 36000, 15, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/tuxedo-blazer.jpg'], ARRAY['Satin lapels', 'Single button', 'Nipped waist'], '{"material":"Wool blend","fit":"Tailored","care":"Dry clean only"}'::jsonb, true, 14),
  ('192d292c-45cf-45c0-a686-94a101dbe6d4', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', (select id from public.categories where slug = 'outerwear'), '77d6aa60-f34e-402b-ae06-0916640f0879', 'Rust Wool Coat', 'rust-wool-coat-192d29', 'A rust wool coat with a wide funnel collar, for flights, cold offices and the few cold weeks of harmattan.', 48000, 10, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/rust-wool-coat.jpg'], ARRAY['Funnel collar', 'Wool blend', 'Fully lined'], '{"material":"Wool blend","fit":"Relaxed","care":"Dry clean only"}'::jsonb, true, 14),
  ('49b68a85-9670-420e-8737-94b560cf046f', 'a1e14936-b20f-4457-8ec1-f4001ce5631c', (select id from public.categories where slug = 'outerwear'), '93d1fffc-4f5f-4764-b335-b1f81fc5e9ba', 'Violet Satin Jacket', 'violet-satin-jacket-49b68a', 'The opening look from Runway 01: a cropped violet satin jacket with a tie front. Made to order in four weeks.', 39000, 7, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/violet-satin-jacket.jpg'], ARRAY['Made to order', 'Tie front', 'Cropped length'], '{"material":"Duchess satin","fit":"Cropped","care":"Dry clean only"}'::jsonb, true, 14),
  ('f22fbf48-a46a-46f4-b2ee-7a1bc613865d', '9ae92683-9f82-49cd-95bc-19fe527f0bfc', (select id from public.categories where slug = 'tops'), '6a00defd-39c0-4158-b112-84edfcbe950e', 'Blue Stripe Camp Shirt', 'blue-stripe-camp-shirt-f22fbf', 'A short-sleeved camp-collar shirt in a bold blue and white stripe. Loose and breezy.', 22000, 22, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/blue-stripe-camp-shirt.jpg'], ARRAY['Camp collar', 'Coconut-shell buttons', 'Straight hem'], '{"material":"Cotton-linen","fit":"Relaxed","care":"Machine wash cold, line dry in shade"}'::jsonb, false, 14),
  ('c32c3099-3488-47d7-8fcd-adc43a164f8e', '9ae92683-9f82-49cd-95bc-19fe527f0bfc', (select id from public.categories where slug = 'sunglasses'), '6a00defd-39c0-4158-b112-84edfcbe950e', 'Acetate Sunglasses, Black', 'acetate-sunglasses-black-c32c30', 'Rectangular sunglasses in thick black acetate with dark UV400 lenses.', 15000, 12, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/acetate-sunglasses.jpg'], ARRAY['UV400 lenses', 'Acetate frame', 'Comes with a hard case'], '{"material":"Acetate","fit":"Medium fit","care":"Clean with the cloth provided"}'::jsonb, false, 14),
  ('b2ca0916-94d9-478e-bc6e-c611698dbc07', '9ae92683-9f82-49cd-95bc-19fe527f0bfc', (select id from public.categories where slug = 'sunglasses'), '6a00defd-39c0-4158-b112-84edfcbe950e', 'Square Sunglasses, Smoke', 'square-sunglasses-smoke-b2ca09', 'Square sunglasses in black with smoke lenses and a keyhole bridge.', 17000, 9, ARRAY['http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/smoke-sunglasses.jpg'], ARRAY['UV400 lenses', 'Keyhole bridge', 'Comes with a hard case'], '{"material":"Acetate","fit":"Wide fit","care":"Clean with the cloth provided"}'::jsonb, false, 14);

-- ============================================================
-- product_variants
-- ============================================================
insert into public.product_variants (id, product_id, size, color, stock_quantity) values
  ('16857649-12bd-4208-b640-32040ada9bee', '71d55adb-3fe8-4e1d-bf94-8b1eea00e81e', 'M', 'Sky and indigo', 13),
  ('7bd1a50c-1c90-414a-aae3-130f0bc742e6', '71d55adb-3fe8-4e1d-bf94-8b1eea00e81e', 'L', 'Sky and indigo', 4),
  ('0234f33f-4828-482f-9b80-09f7fed0174f', '6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'M', 'Red bloom', 12),
  ('3ba61856-ee8d-4708-9ebf-c38bfbfea392', '6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'L', 'Red bloom', 4),
  ('27f7faaa-ea97-4b6e-bce2-d6d3992aa39b', '3c5962f2-0906-4dbb-bede-6099f5815afe', 'One size', 'Ochre and black', 10),
  ('5a4cea47-9150-40fb-90cf-1359ff5eeb36', '3c5962f2-0906-4dbb-bede-6099f5815afe', 'One size', 'Indigo', 14),
  ('dbe49ba7-5831-4832-9d1c-a9f50e53404a', '3c5962f2-0906-4dbb-bede-6099f5815afe', 'One size', 'Rust', 14),
  ('2edd2748-86de-410f-9e2a-d2107bfad6ec', '3ac61227-170e-4331-addc-0550f89f4b3c', 'S', 'Sky and marigold', 7),
  ('47f326ed-81bc-4e28-ab9b-7618c63500f4', '3ac61227-170e-4331-addc-0550f89f4b3c', 'M', 'Sky and marigold', 5),
  ('c5cd51ba-36fa-4e8e-8ad6-a295746c77fe', '3ac61227-170e-4331-addc-0550f89f4b3c', 'L', 'Sky and marigold', 3),
  ('179fb36d-5a7e-417a-9b2b-d96fd88e52a2', '3dc72ac3-3a00-49b3-b569-400f52005195', 'M', 'Green and orange', 2),
  ('d6a48a32-a90d-4a69-83b6-31c46cd092e5', '3dc72ac3-3a00-49b3-b569-400f52005195', 'L', 'Green and orange', 8),
  ('20e713c8-3efb-4135-a0cd-85f673428e32', '2113521c-a9f7-476e-b4cc-4dca03d33489', 'S', 'Ember', 14),
  ('6044751e-72dd-40f0-b78b-db16bd78b811', '2113521c-a9f7-476e-b4cc-4dca03d33489', 'M', 'Ember', 20),
  ('e5bb43ee-20e3-494f-821f-40ec68bcb27c', '2113521c-a9f7-476e-b4cc-4dca03d33489', 'L', 'Ember', 14),
  ('d402262c-b2e3-4bb3-bcd4-137b26bcdab6', '430b64e4-2bd6-4a6c-945d-f6565f7c8b15', 'S', 'Purple and teal', 7),
  ('f0cd8c9b-3882-40e2-b784-a5f13999c376', '430b64e4-2bd6-4a6c-945d-f6565f7c8b15', 'M', 'Purple and teal', 3),
  ('1138626c-bca2-4a7c-a8f0-d0393a36cea3', '24b4e023-a791-40a8-866d-306e8f5d0e13', 'One size', 'Wine', 11),
  ('514211af-2ec8-4116-8254-45b04556fb3b', '24b4e023-a791-40a8-866d-306e8f5d0e13', 'One size', 'Emerald', 15),
  ('6cda81ad-9678-48a6-ad4b-2456c1a7aba6', '24b4e023-a791-40a8-866d-306e8f5d0e13', 'One size', 'Gold', 16),
  ('933ff10e-9fd3-4faa-9bf5-eaac2de3a276', '5d9dd892-e749-41c9-9e36-7db86bda08da', 'S', 'Multicolour check', 4),
  ('f444d32f-7287-4a26-8784-d678cc496977', '5d9dd892-e749-41c9-9e36-7db86bda08da', 'M', 'Multicolour check', 18),
  ('49649569-8064-4c1e-bcec-ecf89582ba11', 'da06a8d1-5eb9-46df-9586-f807df7ac161', 'M', 'Cream and gold', 11),
  ('7dc93beb-97ac-4fe6-a343-c55a87d45a22', 'da06a8d1-5eb9-46df-9586-f807df7ac161', 'L', 'Cream and gold', 14),
  ('a146397b-e7d1-4be8-834b-9a0ec0d908e2', 'da06a8d1-5eb9-46df-9586-f807df7ac161', 'XL', 'Cream and gold', 8),
  ('17249d8a-a96f-4fc7-b92d-6bfbf2f719b8', 'fcb244f4-614e-4c38-bd53-8602b0223a77', 'M', 'Plum', 13),
  ('6fee0dd1-ea21-47f5-8583-946bc17ad19c', 'fcb244f4-614e-4c38-bd53-8602b0223a77', 'L', 'Plum', 18),
  ('5cdc03e5-ba4a-46b3-95f2-0b3c28f0199c', '87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'XL', 'Dove grey', 16),
  ('6aefee25-2ad0-4891-8d62-8a6772f250d6', '87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'L', 'Dove grey', 9),
  ('e9171272-6044-4382-b11f-09b282a325cf', '87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'M', 'Dove grey', 18),
  ('0ea474e7-382c-44b4-965a-0921715b8cbf', '34013143-9dbf-468d-8b02-ca7c8d35a98b', 'L', 'Ash', 10),
  ('c61a40f4-188f-4d8f-bfca-8f09cac14a68', '34013143-9dbf-468d-8b02-ca7c8d35a98b', 'M', 'Ash', 11),
  ('289c3919-2530-4d0e-9552-38546e6e0aad', '2b8c2864-a56f-4254-82de-e1121f58cd57', 'S/M', 'Sand camo', 3),
  ('892df5c3-1e41-4fbd-8668-8c21d119c9df', '2b8c2864-a56f-4254-82de-e1121f58cd57', 'L/XL', 'Sand camo', 20),
  ('cc4889fb-99e1-4623-ab06-d87fcb44499b', '2b8c2864-a56f-4254-82de-e1121f58cd57', 'L/XL', 'Olive camo', 15),
  ('421e88db-2aa6-48dc-ab14-bf78f661fb86', 'a780aa5d-2585-4cd6-9e38-008b8cb18a07', '41', 'Black', 19),
  ('4496abbd-6600-486c-a408-d0d11e585f95', 'a780aa5d-2585-4cd6-9e38-008b8cb18a07', '42', 'Black', 17),
  ('8570028a-f89d-406e-b111-46aab0ea2303', 'a780aa5d-2585-4cd6-9e38-008b8cb18a07', '43', 'Black', 14),
  ('26ce25f1-58be-4797-9f63-e6b7ffe1c797', 'ee1ecdd8-dbad-4969-9034-94be37d6854a', 'XL', 'Chalk', 8),
  ('d49206a1-f048-40ce-9369-962810c3c961', 'ee1ecdd8-dbad-4969-9034-94be37d6854a', 'M', 'Chalk', 14),
  ('04a5847d-150e-4816-ad5f-75be148f2df9', 'b9cd9c94-3050-45c8-b2e6-14b8f33562ec', 'One size', 'Green and gold', 4),
  ('72e0d38f-12d3-4b1d-b6da-84fb2e55d8af', 'b9cd9c94-3050-45c8-b2e6-14b8f33562ec', 'One size', 'Black', 14),
  ('f718a8fd-889c-4427-a418-4f9e09182861', 'b9cd9c94-3050-45c8-b2e6-14b8f33562ec', 'One size', 'Cream', 15),
  ('1942ac85-8458-4112-978e-c3cef69965d2', '0352f3d3-8ab1-43e1-ae1f-22ac16ccb720', 'M', 'Washed black', 5),
  ('c87ffb47-6c8e-4e2a-b72d-c68bc0304b6b', '0352f3d3-8ab1-43e1-ae1f-22ac16ccb720', 'L', 'Washed black', 6),
  ('060a8f14-77c0-41b2-8060-5afa97ce698e', 'f7d780c4-59e2-41ee-8002-6afa7e2096a9', 'M', 'Mid wash', 3),
  ('50932993-e2e2-4b5e-a247-24a89ab717e6', 'f7d780c4-59e2-41ee-8002-6afa7e2096a9', 'L', 'Mid wash', 9),
  ('66159beb-662e-4f9c-9f5d-7e295bb28dc1', '0e55c51e-5689-420a-986a-813586d09367', 'M', 'Olive', 3),
  ('a3847790-f6ee-4cd1-ac55-d5c2737e4e09', '0e55c51e-5689-420a-986a-813586d09367', 'XL', 'Olive', 16),
  ('a58fe185-1009-435b-a61d-65a6f008b5a4', '0e55c51e-5689-420a-986a-813586d09367', 'L', 'Olive', 15),
  ('440755b5-9d4a-41bb-a9ce-904b0de9ebd4', '5cc8d85b-dd99-45e0-ad1d-40f48a028008', 'XL', 'Black', 19),
  ('6c995a12-3032-4458-bef1-32d774da08a9', '5cc8d85b-dd99-45e0-ad1d-40f48a028008', 'S', 'Black', 16),
  ('a762ff26-ed0b-4c6f-adfd-07f1888ab6f5', '5cc8d85b-dd99-45e0-ad1d-40f48a028008', 'L', 'Black', 14),
  ('302aa6e5-c488-4975-b739-590ca0960ac0', '818114bc-7923-4f85-9ccb-fc94216d5fc6', 'One size', 'Brown', 14),
  ('6b18a208-05d2-424f-a401-30bd89990994', '818114bc-7923-4f85-9ccb-fc94216d5fc6', 'One size', 'Sky', 4),
  ('0ea871d8-9533-4c60-b560-1464ffb377c8', '54d8eee0-ab05-45c7-b3ed-475375a6c739', '32', 'Khaki', 13),
  ('ed065be3-0b2f-4010-a0d5-09b01f0a8ba0', '54d8eee0-ab05-45c7-b3ed-475375a6c739', '30', 'Khaki', 20),
  ('33d1a20d-e57e-4350-b3d6-bb8df9c3c7fa', '6da4b5e4-24b7-4102-a33f-2d676fb58548', 'L', 'Red plaid', 7),
  ('ee37abd9-cfd7-4ffb-81db-820b71af4341', '6da4b5e4-24b7-4102-a33f-2d676fb58548', 'M', 'Red plaid', 7),
  ('7598ddfd-df34-4245-b69b-99eaef2f9e79', '22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', 'L', 'Lilac', 16),
  ('b2c59dfd-25d7-4a19-b263-1b01710a657b', '22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', 'M', 'Lilac', 19),
  ('bd5d5dd8-b746-4519-9280-af64c290a0d6', '22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', 'XL', 'Lilac', 18),
  ('6abd588e-bfde-433c-8191-e5be3a69eb23', 'f1e159ca-5f1c-4494-aa89-ae5df4e715ee', '30', 'Charcoal', 15),
  ('a16781ad-09ab-49b6-96eb-0f2693b1527a', 'f1e159ca-5f1c-4494-aa89-ae5df4e715ee', '32', 'Charcoal', 13),
  ('b3053a92-1bce-4137-9730-e7ae902b10be', 'f1e159ca-5f1c-4494-aa89-ae5df4e715ee', '34', 'Charcoal', 5),
  ('78b02660-8d9e-4000-843f-6b344eaeadff', '6c8b2eaa-3b5f-4598-9d6c-1f5b2d951258', 'S', 'Slate', 12),
  ('90330d09-1eca-4e59-8467-8c413396b195', '6c8b2eaa-3b5f-4598-9d6c-1f5b2d951258', 'M', 'Slate', 16),
  ('cdfdafe6-4a39-4f56-bd08-f63928243125', '6c8b2eaa-3b5f-4598-9d6c-1f5b2d951258', 'L', 'Slate', 16),
  (gen_random_uuid(), '5ebbed11-fe58-4b51-ac4b-b57b381337bb', '48', 'Navy', 4),
  (gen_random_uuid(), '5ebbed11-fe58-4b51-ac4b-b57b381337bb', '50', 'Navy', 5),
  (gen_random_uuid(), '5ebbed11-fe58-4b51-ac4b-b57b381337bb', '52', 'Navy', 3),
  ('205c02fc-0289-45c1-8de8-a69e2279921d', '729fc78d-4a98-4dd2-85bf-b0d57666234e', 'M', 'White', 9),
  ('433099e9-84c1-4812-aeb2-d92b8e59c647', '729fc78d-4a98-4dd2-85bf-b0d57666234e', 'L', 'White', 16),
  ('c5f5183c-5c8e-4996-9ee4-20a9c21362b7', '729fc78d-4a98-4dd2-85bf-b0d57666234e', 'XL', 'White', 11),
  ('48a9a3d0-7389-4c9d-85a4-9e1a3cb8c500', '53126d4a-df40-4545-82a1-949d99e4fea6', 'S', 'Cobalt', 17),
  ('c5d0406c-e657-4121-8b67-15b508f57154', '53126d4a-df40-4545-82a1-949d99e4fea6', 'M', 'Cobalt', 17),
  ('11efc4b8-1544-4b47-98ef-04a1bad610ca', '478833db-4bcf-4b90-a6a0-235907bfa39e', '30', 'Chocolate', 9),
  ('b0574518-294f-4062-91e5-a1c7c7292f05', '478833db-4bcf-4b90-a6a0-235907bfa39e', '32', 'Chocolate', 9),
  ('f8288613-aefb-4914-8ce9-e49dfc561196', '478833db-4bcf-4b90-a6a0-235907bfa39e', '34', 'Chocolate', 20),
  ('4440da07-51be-448a-99a4-c590fe4c38a4', 'f5aa07ad-3090-476c-aaa1-5d3e7c2157c9', 'L', 'Navy', 19),
  ('7d4f03b2-8775-4f91-9d56-506d00822416', 'f5aa07ad-3090-476c-aaa1-5d3e7c2157c9', 'M', 'Navy', 10),
  ('a5292565-69ea-4fdb-87ca-cd2f5cb2d1e3', 'f5aa07ad-3090-476c-aaa1-5d3e7c2157c9', 'XL', 'Navy', 10),
  (gen_random_uuid(), 'ffd71e6d-4d7e-46ad-93d4-a877ad96c7f7', '48', 'Sand', 3),
  (gen_random_uuid(), 'ffd71e6d-4d7e-46ad-93d4-a877ad96c7f7', '50', 'Sand', 4),
  (gen_random_uuid(), 'ffd71e6d-4d7e-46ad-93d4-a877ad96c7f7', '52', 'Sand', 2),
  ('79f172bf-e47e-4716-86b1-dd11983f783c', '253fdd79-3673-4e4d-80f9-bf6a482d7f83', 'One size', 'Turquoise', 19),
  ('b6f592eb-d66b-46a1-a2be-5066c176824e', '253fdd79-3673-4e4d-80f9-bf6a482d7f83', 'One size', 'Coral', 13),
  ('e931f5d0-b763-4c85-9c40-b15838fd705b', '253fdd79-3673-4e4d-80f9-bf6a482d7f83', 'One size', 'Amber', 11),
  ('892b5140-b551-44ab-b255-47406e349acb', '02db2b98-212b-4037-b6e4-5a7a80cecfac', 'One size', 'Rainbow', 5),
  ('a024cfe9-9d93-4fbd-b261-a301e0b40ae4', '02db2b98-212b-4037-b6e4-5a7a80cecfac', 'One size', 'Yellow', 6),
  ('711390ea-d790-4949-9718-2783214d153a', 'e12daf07-64d8-4ed5-b36e-2f30e7366b45', 'One size', 'Black', 8),
  ('fe6fa989-d255-4df2-bde2-fd02aff18c5f', 'e12daf07-64d8-4ed5-b36e-2f30e7366b45', 'One size', 'Tan', 17),
  (gen_random_uuid(), '2c23a472-594e-4508-a8f0-be9fc6cbb2da', 'One size', 'Brass and coral', 6),
  (gen_random_uuid(), 'e382cb26-3589-42fe-9ef5-b06adace82aa', 'One size', 'Brass', 22),
  (gen_random_uuid(), 'df762407-2776-45e2-806d-2004ac902730', 'One size', 'Red, green and gold', 9),
  (gen_random_uuid(), '90c4c61d-ac84-4754-9c06-c92009e5fceb', 'Ring 9', 'Gold', 5),
  (gen_random_uuid(), '90c4c61d-ac84-4754-9c06-c92009e5fceb', 'Ring 10', 'Gold', 6),
  (gen_random_uuid(), '90c4c61d-ac84-4754-9c06-c92009e5fceb', 'Ring 11', 'Gold', 4),
  (gen_random_uuid(), '71196283-b612-4d32-a80b-b99ce616a510', '41', 'Tan', 5),
  (gen_random_uuid(), '71196283-b612-4d32-a80b-b99ce616a510', '42', 'Tan', 7),
  (gen_random_uuid(), '71196283-b612-4d32-a80b-b99ce616a510', '43', 'Tan', 6),
  (gen_random_uuid(), '71196283-b612-4d32-a80b-b99ce616a510', '44', 'Tan', 3),
  (gen_random_uuid(), '0cda462b-02fd-4e1c-83a3-186400901c2e', 'One size', 'Black', 6),
  (gen_random_uuid(), '0cda462b-02fd-4e1c-83a3-186400901c2e', 'One size', 'Red', 4),
  (gen_random_uuid(), 'd85b05f1-4f74-4cdf-93c7-24ee30962183', '38', 'Ivory', 4),
  (gen_random_uuid(), 'd85b05f1-4f74-4cdf-93c7-24ee30962183', '39', 'Ivory', 6),
  (gen_random_uuid(), 'd85b05f1-4f74-4cdf-93c7-24ee30962183', '40', 'Ivory', 5),
  (gen_random_uuid(), '36ce355b-ced2-45c4-8dc9-2e30676cc147', 'One size', 'Sky', 8),
  (gen_random_uuid(), 'b1bc813c-3221-435f-afbe-32d240c367af', 'Small', 'Natural', 10),
  (gen_random_uuid(), 'b1bc813c-3221-435f-afbe-32d240c367af', 'Large', 'Natural', 8),
  (gen_random_uuid(), 'dae96647-bbac-483c-b43c-f63a4f1ff248', 'S', 'Black', 3),
  (gen_random_uuid(), 'dae96647-bbac-483c-b43c-f63a4f1ff248', 'M', 'Black', 4),
  (gen_random_uuid(), 'dae96647-bbac-483c-b43c-f63a4f1ff248', 'L', 'Black', 2),
  (gen_random_uuid(), '7689ba94-e575-4701-ba99-acf9305bbd2f', 'S', 'Sapphire', 5),
  (gen_random_uuid(), '7689ba94-e575-4701-ba99-acf9305bbd2f', 'M', 'Sapphire', 6),
  (gen_random_uuid(), '7689ba94-e575-4701-ba99-acf9305bbd2f', 'L', 'Sapphire', 3),
  (gen_random_uuid(), '29bfc14c-1857-40f5-9adb-be50ef13459c', 'S', 'Ocean blue', 6),
  (gen_random_uuid(), '29bfc14c-1857-40f5-9adb-be50ef13459c', 'M', 'Ocean blue', 6),
  (gen_random_uuid(), '29bfc14c-1857-40f5-9adb-be50ef13459c', 'L', 'Ocean blue', 4),
  (gen_random_uuid(), '9b63304e-3937-4da3-ad87-35f9a927a1ca', '4-5Y', 'Cobalt', 5),
  (gen_random_uuid(), '9b63304e-3937-4da3-ad87-35f9a927a1ca', '6-7Y', 'Cobalt', 6),
  (gen_random_uuid(), '9b63304e-3937-4da3-ad87-35f9a927a1ca', '8-9Y', 'Cobalt', 4),
  (gen_random_uuid(), 'eb632503-8e1f-4ca4-9b46-f87a4e4ff1af', 'S', 'Blue print', 6),
  (gen_random_uuid(), 'eb632503-8e1f-4ca4-9b46-f87a4e4ff1af', 'M', 'Blue print', 7),
  (gen_random_uuid(), 'eb632503-8e1f-4ca4-9b46-f87a4e4ff1af', 'L', 'Blue print', 5),
  (gen_random_uuid(), 'b2303267-3a0e-4fc5-b72f-4c7cac9dbf53', 'S', 'Black', 5),
  (gen_random_uuid(), 'b2303267-3a0e-4fc5-b72f-4c7cac9dbf53', 'M', 'Black', 6),
  (gen_random_uuid(), 'b2303267-3a0e-4fc5-b72f-4c7cac9dbf53', 'L', 'Black', 4),
  (gen_random_uuid(), '192d292c-45cf-45c0-a686-94a101dbe6d4', 'S', 'Rust', 3),
  (gen_random_uuid(), '192d292c-45cf-45c0-a686-94a101dbe6d4', 'M', 'Rust', 4),
  (gen_random_uuid(), '192d292c-45cf-45c0-a686-94a101dbe6d4', 'L', 'Rust', 3),
  (gen_random_uuid(), '49b68a85-9670-420e-8737-94b560cf046f', 'S', 'Violet', 2),
  (gen_random_uuid(), '49b68a85-9670-420e-8737-94b560cf046f', 'M', 'Violet', 3),
  (gen_random_uuid(), '49b68a85-9670-420e-8737-94b560cf046f', 'L', 'Violet', 2),
  (gen_random_uuid(), 'f22fbf48-a46a-46f4-b2ee-7a1bc613865d', 'M', 'Blue stripe', 8),
  (gen_random_uuid(), 'f22fbf48-a46a-46f4-b2ee-7a1bc613865d', 'L', 'Blue stripe', 9),
  (gen_random_uuid(), 'f22fbf48-a46a-46f4-b2ee-7a1bc613865d', 'XL', 'Blue stripe', 5),
  (gen_random_uuid(), 'c32c3099-3488-47d7-8fcd-adc43a164f8e', 'One size', 'Black', 12),
  (gen_random_uuid(), 'b2ca0916-94d9-478e-bc6e-c611698dbc07', 'One size', 'Black', 9);

-- ============================================================
-- cart
-- ============================================================
insert into public.cart (user_id, item_id, item_type, variant_id, quantity) values
  ('b7c05461-8ee5-4299-9a25-b6a621aaabe0', '71d55adb-3fe8-4e1d-bf94-8b1eea00e81e', 'product', '16857649-12bd-4208-b640-32040ada9bee', 2),
  ('9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', '5cc8d85b-dd99-45e0-ad1d-40f48a028008', 'product', 'a762ff26-ed0b-4c6f-adfd-07f1888ab6f5', 2),
  ('b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'f1e159ca-5f1c-4494-aa89-ae5df4e715ee', 'product', '6abd588e-bfde-433c-8191-e5be3a69eb23', 2),
  ('9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', '485d8fdb-562c-4b34-83fd-e45ec91159c5', 'product', null, 3),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', '6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'product', '3ba61856-ee8d-4708-9ebf-c38bfbfea392', 1),
  ('7fefef7d-ad97-4818-b085-c565e5dee7a9', '74875566-861b-4e9a-a6e3-229b8fe2e999', 'product', null, 3),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', '6da4b5e4-24b7-4102-a33f-2d676fb58548', 'product', '33d1a20d-e57e-4350-b3d6-bb8df9c3c7fa', 3),
  ('f0f5334e-9e23-4ef4-877b-7b66047d1d98', '818114bc-7923-4f85-9ccb-fc94216d5fc6', 'product', null, 2),
  ('b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'e12daf07-64d8-4ed5-b36e-2f30e7366b45', 'product', null, 2),
  ('191489c5-2380-4059-9f6f-c87df22d3ee6', '02db2b98-212b-4037-b6e4-5a7a80cecfac', 'product', 'a024cfe9-9d93-4fbd-b261-a301e0b40ae4', 1),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', '430b64e4-2bd6-4a6c-945d-f6565f7c8b15', 'product', 'd402262c-b2e3-4bb3-bcd4-137b26bcdab6', 1),
  ('7fefef7d-ad97-4818-b085-c565e5dee7a9', '3dc72ac3-3a00-49b3-b569-400f52005195', 'product', 'd6a48a32-a90d-4a69-83b6-31c46cd092e5', 1),
  ('f0f5334e-9e23-4ef4-877b-7b66047d1d98', '818114bc-7923-4f85-9ccb-fc94216d5fc6', 'product', '6b18a208-05d2-424f-a401-30bd89990994', 2),
  ('9733860e-d677-4d54-a9ff-eca68b281c86', 'fcb244f4-614e-4c38-bd53-8602b0223a77', 'product', '17249d8a-a96f-4fc7-b92d-6bfbf2f719b8', 3),
  ('b7c05461-8ee5-4299-9a25-b6a621aaabe0', '54d8eee0-ab05-45c7-b3ed-475375a6c739', 'product', 'ed065be3-0b2f-4010-a0d5-09b01f0a8ba0', 2),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'e12daf07-64d8-4ed5-b36e-2f30e7366b45', 'product', '711390ea-d790-4949-9718-2783214d153a', 2),
  ('e4c25901-1b9c-460d-99b7-56fb9beddabc', '53126d4a-df40-4545-82a1-949d99e4fea6', 'product', 'c5d0406c-e657-4121-8b67-15b508f57154', 2),
  ('b7c05461-8ee5-4299-9a25-b6a621aaabe0', '5d9dd892-e749-41c9-9e36-7db86bda08da', 'product', '933ff10e-9fd3-4faa-9bf5-eaac2de3a276', 2);

-- ============================================================
-- orders, order_items, payment_splits
-- ============================================================
insert into public.orders (id, customer_id, status, total_amount, paystack_reference, shipping_address) values
  ('8a508a1e-d47a-4197-b716-67c93466877c', '191489c5-2380-4059-9f6f-c87df22d3ee6', 'pending', 110000, 'PSK_ref_8a508a1e', '{"recipient_name":"Aisha Nwosu","phone":"+2348010000333","address":"129 Awolowo Road","city":"Abuja","state":"Abuja"}'::jsonb),
  ('b42fb746-0f74-484c-9caf-b898c23543a7', '9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'paid', 85000, 'PSK_ref_b42fb746', '{"recipient_name":"Yetunde Eze","phone":"+2348010000259","address":"133 Ikorodu Road","city":"Port Harcourt","state":"Port Harcourt"}'::jsonb),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', 'a9b989a8-3588-4377-9bc0-11f7e9a9baf6', 'paid', 120000, 'PSK_ref_48291193', '{"recipient_name":"Kunle Okafor","phone":"+2348010000518","address":"74 Ikorodu Road","city":"Abuja","state":"Abuja"}'::jsonb),
  ('49dd7d54-bcac-487a-851f-cc7609887ef2', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'pending', 18000, 'PSK_ref_49dd7d54', '{"recipient_name":"Amaka Obi","phone":"+2348010000481","address":"30 Ikorodu Road","city":"Owerri","state":"Owerri"}'::jsonb),
  ('ceb97158-d9d3-4189-beaa-25ea88076223', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'paid', 114000, 'PSK_ref_ceb97158', '{"recipient_name":"Amaka Obi","phone":"+2348010000481","address":"179 Ikorodu Road","city":"Owerri","state":"Owerri"}'::jsonb),
  ('dc0cd916-0e41-422d-80df-271351b66827', 'e4c25901-1b9c-460d-99b7-56fb9beddabc', 'abandoned', 88000, 'PSK_ref_dc0cd916', '{"recipient_name":"Femi Adeyemi","phone":"+2348010000037","address":"119 Allen Avenue","city":"Abuja","state":"Abuja"}'::jsonb),
  ('a5f26081-dd94-4001-963c-65ba60408678', 'c7b3e855-3908-425f-9226-551ef3c308cc', 'paid', 35000, 'PSK_ref_a5f26081', '{"recipient_name":"Ibrahim Afolabi","phone":"+2348010000370","address":"49 Awolowo Road","city":"Uyo","state":"Uyo"}'::jsonb),
  ('c752cd82-9d98-4e7d-84e8-118b8a20afdb', '755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'paid', 42000, 'PSK_ref_c752cd82', '{"recipient_name":"Tunde Okonkwo","phone":"+2348010000296","address":"73 Ahmadu Bello Way","city":"Warri","state":"Warri"}'::jsonb),
  ('c572c47c-b2bc-4edf-9bb7-c3b9b0e57ceb', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'pending', 108000, 'PSK_ref_c572c47c', '{"recipient_name":"Amaka Obi","phone":"+2348010000481","address":"62 Awolowo Road","city":"Owerri","state":"Owerri"}'::jsonb),
  ('98a60dbf-8eb1-45b0-af9e-deca9ebafa2e', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'paid', 24000, 'PSK_ref_98a60dbf', '{"recipient_name":"Emeka Umeh","phone":"+2348010000222","address":"99 Adeola Odeku","city":"Ibadan","state":"Ibadan"}'::jsonb),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', '9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'paid', 97000, 'PSK_ref_8198bdf3', '{"recipient_name":"Yetunde Eze","phone":"+2348010000259","address":"68 Ahmadu Bello Way","city":"Port Harcourt","state":"Port Harcourt"}'::jsonb),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', '191489c5-2380-4059-9f6f-c87df22d3ee6', 'paid', 108000, 'PSK_ref_bf2c60be', '{"recipient_name":"Aisha Nwosu","phone":"+2348010000333","address":"192 Allen Avenue","city":"Abuja","state":"Abuja"}'::jsonb),
  ('592d6908-5505-428c-94e0-6775bcf601a3', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'abandoned', 120000, 'PSK_ref_592d6908', '{"recipient_name":"Emeka Umeh","phone":"+2348010000222","address":"92 Ahmadu Bello Way","city":"Ibadan","state":"Ibadan"}'::jsonb),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'paid', 62000, 'PSK_ref_0d7b3eca', '{"recipient_name":"Emeka Umeh","phone":"+2348010000222","address":"66 Allen Avenue","city":"Ibadan","state":"Ibadan"}'::jsonb),
  ('fd8c0386-6c2a-4b88-9124-b61ad4fb96d8', 'a9b989a8-3588-4377-9bc0-11f7e9a9baf6', 'pending', 90000, 'PSK_ref_fd8c0386', '{"recipient_name":"Kunle Okafor","phone":"+2348010000518","address":"164 Ikorodu Road","city":"Abuja","state":"Abuja"}'::jsonb),
  ('80ddc754-5875-447c-b5f3-c4da195bfb03', '2295389a-a90e-4f23-8e73-a9aed2435f5b', 'pending', 98000, 'PSK_ref_80ddc754', '{"recipient_name":"Chioma Nwachukwu","phone":"+2348010000407","address":"6 Ikorodu Road","city":"Warri","state":"Warri"}'::jsonb),
  ('6fe6888f-c622-4d67-9832-6c6d5000971a', '36be77a9-f2b8-4003-8b3a-89bd890b877b', 'pending', 69000, 'PSK_ref_6fe6888f', '{"recipient_name":"Uche Danjuma","phone":"+2348010000148","address":"65 Adeola Odeku","city":"Kano","state":"Kano"}'::jsonb),
  ('9a07b944-ba68-454c-b51e-b840ce60faf0', 'c7b3e855-3908-425f-9226-551ef3c308cc', 'abandoned', 53000, 'PSK_ref_9a07b944', '{"recipient_name":"Ibrahim Afolabi","phone":"+2348010000370","address":"84 Ikorodu Road","city":"Uyo","state":"Uyo"}'::jsonb);

insert into public.order_items (order_id, product_id, brand_id, product_name, unit_price, quantity, variant_id, status, vendor_amount) values
  ('8a508a1e-d47a-4197-b716-67c93466877c', '818114bc-7923-4f85-9ccb-fc94216d5fc6', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Embroidered Dad Cap', 8000, 2, '6b18a208-05d2-424f-a401-30bd89990994', 'pending', 14153.6),
  ('8a508a1e-d47a-4197-b716-67c93466877c', '74875566-861b-4e9a-a6e3-229b8fe2e999', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Cream Aso-Oke Agbada with Fila', 47000, 2, null, 'pending', 85953.6),
  ('b42fb746-0f74-484c-9caf-b898c23543a7', '3c5962f2-0906-4dbb-bede-6099f5815afe', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Woven Turban, Ochre and Black', 17000, 2, '5a4cea47-9150-40fb-90cf-1359ff5eeb36', 'delivered', 30419.8),
  ('b42fb746-0f74-484c-9caf-b898c23543a7', '6081ddc0-0d12-4851-9931-5709d455c0d3', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Raw Denim Jacket, Indigo', 27000, 1, null, 'delivered', 23884.2),
  ('b42fb746-0f74-484c-9caf-b898c23543a7', 'a780aa5d-2585-4cd6-9e38-008b8cb18a07', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Suede Slides, Black', 12000, 2, '8570028a-f89d-406e-b111-46aab0ea2303', 'shipped', 21144.0),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', '6081ddc0-0d12-4851-9931-5709d455c0d3', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Raw Denim Jacket, Indigo', 27000, 2, null, 'shipped', 47768.4),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', '22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'Lilac Poplin Shirt', 20000, 2, '7598ddfd-df34-4245-b69b-99eaef2f9e79', 'pending', 34712.0),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', 'da06a8d1-5eb9-46df-9586-f807df7ac161', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Cream Aso-Oke Iro and Buba with Gele', 26000, 1, '7dc93beb-97ac-4fe6-a343-c55a87d45a22', 'shipped', 23774.4),
  ('49dd7d54-bcac-487a-851f-cc7609887ef2', '54d8eee0-ab05-45c7-b3ed-475375a6c739', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Utility Cargo Pants, Khaki', 18000, 1, '0ea871d8-9533-4c60-b560-1464ffb377c8', 'pending', 15922.8),
  ('ceb97158-d9d3-4189-beaa-25ea88076223', '53126d4a-df40-4545-82a1-949d99e4fea6', '38826031-aedf-43a7-856a-d0414fbd7d23', 'Cobalt Shift Dress', 26000, 1, '48a9a3d0-7389-4c9d-85a4-9e1a3cb8c500', 'delivered', 22664.2),
  ('ceb97158-d9d3-4189-beaa-25ea88076223', '54d8eee0-ab05-45c7-b3ed-475375a6c739', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Utility Cargo Pants, Khaki', 18000, 2, 'ed065be3-0b2f-4010-a0d5-09b01f0a8ba0', 'pending', 31845.6),
  ('ceb97158-d9d3-4189-beaa-25ea88076223', '6da4b5e4-24b7-4102-a33f-2d676fb58548', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Heavy Flannel Overshirt', 26000, 2, 'ee37abd9-cfd7-4ffb-81db-820b71af4341', 'shipped', 45999.2),
  ('dc0cd916-0e41-422d-80df-271351b66827', '87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', 'Embroidered Kaftan, Dove Grey', 28000, 1, '5cdc03e5-ba4a-46b3-95f2-0b3c28f0199c', 'cancelled', 24816.4),
  ('dc0cd916-0e41-422d-80df-271351b66827', '8e8dae54-43d8-4496-873a-70778eec86ca', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Ankara Bodycon Mini, Cobalt', 32000, 1, null, 'cancelled', 28470.4),
  ('dc0cd916-0e41-422d-80df-271351b66827', '312f6462-a7b4-4474-b3a4-2996e6728309', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Patched Denim Jacket', 28000, 1, null, 'cancelled', 24668.0),
  ('a5f26081-dd94-4001-963c-65ba60408678', '2b8c2864-a56f-4254-82de-e1121f58cd57', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Camo Bucket Hat', 9000, 2, 'cc4889fb-99e1-4623-ab06-d87fcb44499b', 'shipped', 15858.0),
  ('a5f26081-dd94-4001-963c-65ba60408678', '6c8b2eaa-3b5f-4598-9d6c-1f5b2d951258', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'Slate Waistcoat', 17000, 1, '90330d09-1eca-4e59-8467-8c413396b195', 'shipped', 14752.6),
  ('c752cd82-9d98-4e7d-84e8-118b8a20afdb', 'ee1ecdd8-dbad-4969-9034-94be37d6854a', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Graphic Hoodie, Chalk', 21000, 2, '26ce25f1-58be-4797-9f63-e6b7ffe1c797', 'pending', 37002.0),
  ('c572c47c-b2bc-4edf-9bb7-c3b9b0e57ceb', '22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'Lilac Poplin Shirt', 20000, 2, '7598ddfd-df34-4245-b69b-99eaef2f9e79', 'pending', 34712.0),
  ('c572c47c-b2bc-4edf-9bb7-c3b9b0e57ceb', '5d9dd892-e749-41c9-9e36-7db86bda08da', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Handwoven Check Tiered Gown', 30000, 2, 'f444d32f-7287-4a26-8784-d678cc496977', 'pending', 54864.0),
  ('c572c47c-b2bc-4edf-9bb7-c3b9b0e57ceb', '818114bc-7923-4f85-9ccb-fc94216d5fc6', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Embroidered Dad Cap', 8000, 1, null, 'pending', 7076.8),
  ('98a60dbf-8eb1-45b0-af9e-deca9ebafa2e', 'a780aa5d-2585-4cd6-9e38-008b8cb18a07', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Suede Slides, Black', 12000, 2, null, 'shipped', 21144.0),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', 'e12daf07-64d8-4ed5-b36e-2f30e7366b45', '722c7935-6528-4448-84e6-71c0e136fb09', 'Pleated Leather Tote, Black', 29000, 2, 'fe6fa989-d255-4df2-bde2-fd02aff18c5f', 'pending', 51886.8),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', '5cc8d85b-dd99-45e0-ad1d-40f48a028008', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'Heavyweight Boxy Tee, Black', 15000, 1, '440755b5-9d4a-41bb-a9ce-904b0de9ebd4', 'pending', 13422.0),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', 'af1677e3-43ff-40c6-b9c0-f0277878d6de', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'White Buba and Sokoto with Cap', 24000, 1, null, 'shipped', 21945.6),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', 'da06a8d1-5eb9-46df-9586-f807df7ac161', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Cream Aso-Oke Iro and Buba with Gele', 26000, 2, null, 'delivered', 47548.8),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', '5cc8d85b-dd99-45e0-ad1d-40f48a028008', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'Heavyweight Boxy Tee, Black', 15000, 2, null, 'pending', 26844.0),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', '53126d4a-df40-4545-82a1-949d99e4fea6', '38826031-aedf-43a7-856a-d0414fbd7d23', 'Cobalt Shift Dress', 26000, 1, '48a9a3d0-7389-4c9d-85a4-9e1a3cb8c500', 'pending', 22664.2),
  ('592d6908-5505-428c-94e0-6775bcf601a3', 'af1677e3-43ff-40c6-b9c0-f0277878d6de', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'White Buba and Sokoto with Cap', 24000, 2, null, 'cancelled', 43891.2),
  ('592d6908-5505-428c-94e0-6775bcf601a3', '818114bc-7923-4f85-9ccb-fc94216d5fc6', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Embroidered Dad Cap', 8000, 1, '302aa6e5-c488-4975-b739-590ca0960ac0', 'cancelled', 7076.8),
  ('592d6908-5505-428c-94e0-6775bcf601a3', '8e8dae54-43d8-4496-873a-70778eec86ca', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Ankara Bodycon Mini, Cobalt', 32000, 2, null, 'cancelled', 56940.8),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', '6da4b5e4-24b7-4102-a33f-2d676fb58548', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Heavy Flannel Overshirt', 26000, 1, 'ee37abd9-cfd7-4ffb-81db-820b71af4341', 'delivered', 22999.6),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', '729fc78d-4a98-4dd2-85bf-b0d57666234e', '38826031-aedf-43a7-856a-d0414fbd7d23', 'Band-Collar Shirt, White', 19000, 1, '205c02fc-0289-45c1-8de8-a69e2279921d', 'pending', 16562.3),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', '3dc72ac3-3a00-49b3-b569-400f52005195', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Puff-Sleeve Ankara Dress, Green', 17000, 1, '179fb36d-5a7e-417a-9b2b-d96fd88e52a2', 'shipped', 15124.9),
  ('fd8c0386-6c2a-4b88-9124-b61ad4fb96d8', '53126d4a-df40-4545-82a1-949d99e4fea6', '38826031-aedf-43a7-856a-d0414fbd7d23', 'Cobalt Shift Dress', 26000, 1, '48a9a3d0-7389-4c9d-85a4-9e1a3cb8c500', 'pending', 22664.2),
  ('fd8c0386-6c2a-4b88-9124-b61ad4fb96d8', '8e8dae54-43d8-4496-873a-70778eec86ca', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Ankara Bodycon Mini, Cobalt', 32000, 2, null, 'pending', 56940.8),
  ('80ddc754-5875-447c-b5f3-c4da195bfb03', '2113521c-a9f7-476e-b4cc-4dca03d33489', '661b88b3-51bd-41fc-b737-0e453672ef84', 'Strapless Ankara Dress, Ember', 21000, 2, '20e713c8-3efb-4135-a0cd-85f673428e32', 'pending', 37367.4),
  ('80ddc754-5875-447c-b5f3-c4da195bfb03', 'f7d780c4-59e2-41ee-8002-6afa7e2096a9', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'Denim Trucker Jacket, Mid Wash', 28000, 2, '50932993-e2e2-4b5e-a247-24a89ab717e6', 'pending', 50108.8),
  ('6fe6888f-c622-4d67-9832-6c6d5000971a', '6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Red Bloom Print Blouse', 18000, 2, null, 'pending', 32209.2),
  ('6fe6888f-c622-4d67-9832-6c6d5000971a', '253fdd79-3673-4e4d-80f9-bf6a482d7f83', '722c7935-6528-4448-84e6-71c0e136fb09', 'Turquoise Statement Necklace', 13000, 1, 'e931f5d0-b763-4c85-9c40-b15838fd705b', 'pending', 11629.8),
  ('6fe6888f-c622-4d67-9832-6c6d5000971a', '22c456ec-ebfb-4f5c-8ee6-613d70d21fb0', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'Lilac Poplin Shirt', 20000, 1, '7598ddfd-df34-4245-b69b-99eaef2f9e79', 'pending', 17356.0),
  ('9a07b944-ba68-454c-b51e-b840ce60faf0', '3c5962f2-0906-4dbb-bede-6099f5815afe', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Woven Turban, Ochre and Black', 17000, 1, 'dbe49ba7-5831-4832-9d1c-a9f50e53404a', 'cancelled', 15209.9),
  ('9a07b944-ba68-454c-b51e-b840ce60faf0', '312f6462-a7b4-4474-b3a4-2996e6728309', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'Patched Denim Jacket', 28000, 1, null, 'cancelled', 24668.0),
  ('9a07b944-ba68-454c-b51e-b840ce60faf0', '818114bc-7923-4f85-9ccb-fc94216d5fc6', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Embroidered Dad Cap', 8000, 1, null, 'cancelled', 7076.8);

insert into public.payment_splits (order_id, brand_id, subaccount_code, gross_amount, commission_amount, net_amount) values
  ('b42fb746-0f74-484c-9caf-b898c23543a7', 'bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'ACCT_adirehouse', 34000, 3580.2, 30419.8),
  ('b42fb746-0f74-484c-9caf-b898c23543a7', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'ACCT_naijadrip', 27000, 3115.8, 23884.2),
  ('b42fb746-0f74-484c-9caf-b898c23543a7', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'ACCT_lagosstreetwearco', 24000, 2856.0, 21144.0),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'ACCT_naijadrip', 54000, 6231.6, 47768.4),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'ACCT_boardroomnigeria', 40000, 5288.0, 34712.0),
  ('48291193-3765-4801-8faa-d5e6fd333e7f', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'ACCT_asookeatelier', 26000, 2225.6, 23774.4),
  ('ceb97158-d9d3-4189-beaa-25ea88076223', '38826031-aedf-43a7-856a-d0414fbd7d23', 'ACCT_executivecuts', 26000, 3335.8, 22664.2),
  ('ceb97158-d9d3-4189-beaa-25ea88076223', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'ACCT_naijadrip', 88000, 10155.2, 77844.8),
  ('a5f26081-dd94-4001-963c-65ba60408678', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'ACCT_lagosstreetwearco', 18000, 2142.0, 15858.0),
  ('a5f26081-dd94-4001-963c-65ba60408678', '6a6d8dd3-292f-4e93-8f57-0d912280b660', 'ACCT_boardroomnigeria', 17000, 2247.4, 14752.6),
  ('c752cd82-9d98-4e7d-84e8-118b8a20afdb', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'ACCT_lagosstreetwearco', 42000, 4998.0, 37002.0),
  ('98a60dbf-8eb1-45b0-af9e-deca9ebafa2e', 'abcfe251-e889-4249-a67e-29e3b996aaf0', 'ACCT_lagosstreetwearco', 24000, 2856.0, 21144.0),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', '722c7935-6528-4448-84e6-71c0e136fb09', 'ACCT_beadandgold', 58000, 6113.2, 51886.8),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'ACCT_916apparel', 15000, 1578.0, 13422.0),
  ('8198bdf3-fa9c-41fc-87ed-5ffbd7e5ae58', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'ACCT_asookeatelier', 24000, 2054.4, 21945.6),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', '1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'ACCT_asookeatelier', 52000, 4451.2, 47548.8),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', '74da33e5-0d2d-40e1-abe1-cad84f18f029', 'ACCT_916apparel', 30000, 3156.0, 26844.0),
  ('bf2c60be-4904-448d-af37-6cc6e0cecaed', '38826031-aedf-43a7-856a-d0414fbd7d23', 'ACCT_executivecuts', 26000, 3335.8, 22664.2),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', '16212d7b-629e-45dc-a5ac-c9eb86e74425', 'ACCT_naijadrip', 26000, 3000.4, 22999.6),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', '38826031-aedf-43a7-856a-d0414fbd7d23', 'ACCT_executivecuts', 19000, 2437.7, 16562.3),
  ('0d7b3eca-2625-48e9-9d38-8fdf6315c7e3', '661b88b3-51bd-41fc-b737-0e453672ef84', 'ACCT_ankaraandco', 17000, 1875.1, 15124.9);

-- ============================================================
-- reviews
-- ============================================================
insert into public.reviews (product_id, user_id, reviewer_name, rating, review_text) values
  ('3dc72ac3-3a00-49b3-b569-400f52005195', '7fefef7d-ad97-4818-b085-c565e5dee7a9', 'Chidi C.', 4, 'Solid piece, gets compliments every time.'),
  ('f5aa07ad-3090-476c-aaa1-5d3e7c2157c9', '755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'Tunde O.', 4, 'Fast delivery and beautiful craftsmanship.'),
  ('34013143-9dbf-468d-8b02-ca7c8d35a98b', 'a9b989a8-3588-4377-9bc0-11f7e9a9baf6', 'Kunle O.', 5, 'Loved the fabric, a bit pricey though.'),
  ('5cc8d85b-dd99-45e0-ad1d-40f48a028008', 'e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'Segun N.', 3, 'Perfect fit and finish.'),
  ('485d8fdb-562c-4b34-83fd-e45ec91159c5', '34e8f5e6-5e0b-4187-8361-a022d3eea84c', 'Ngozi Y.', 4, 'Delivery took a while but the product was worth it.'),
  ('478833db-4bcf-4b90-a6a0-235907bfa39e', 'd614c44d-e1a3-4c0e-9120-3c425427ba30', 'Blessing S.', 3, 'Delivery took a while but the product was worth it.'),
  ('71d55adb-3fe8-4e1d-bf94-8b1eea00e81e', '36be77a9-f2b8-4003-8b3a-89bd890b877b', 'Uche D.', 5, 'Fits true to size, will buy again.'),
  ('54d8eee0-ab05-45c7-b3ed-475375a6c739', 'd614c44d-e1a3-4c0e-9120-3c425427ba30', 'Blessing S.', 5, 'Loved the fabric, a bit pricey though.'),
  ('e12daf07-64d8-4ed5-b36e-2f30e7366b45', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'Emeka U.', 5, 'Solid piece, gets compliments every time.'),
  ('af1677e3-43ff-40c6-b9c0-f0277878d6de', 'c7b3e855-3908-425f-9226-551ef3c308cc', 'Ibrahim A.', 4, 'Perfect fit and finish.'),
  ('3ac61227-170e-4331-addc-0550f89f4b3c', '191489c5-2380-4059-9f6f-c87df22d3ee6', 'Aisha N.', 5, 'Solid piece, gets compliments every time.'),
  ('02db2b98-212b-4037-b6e4-5a7a80cecfac', '7fefef7d-ad97-4818-b085-c565e5dee7a9', 'Chidi C.', 5, 'Fits true to size, will buy again.'),
  ('54d8eee0-ab05-45c7-b3ed-475375a6c739', 'a9b989a8-3588-4377-9bc0-11f7e9a9baf6', 'Kunle O.', 5, 'Loved the fabric, a bit pricey though.'),
  ('6da4b5e4-24b7-4102-a33f-2d676fb58548', 'e4c25901-1b9c-460d-99b7-56fb9beddabc', 'Femi A.', 4, 'Exactly as pictured, great quality.'),
  ('3c5962f2-0906-4dbb-bede-6099f5815afe', '36be77a9-f2b8-4003-8b3a-89bd890b877b', 'Uche D.', 5, 'Fits true to size, will buy again.'),
  ('af1677e3-43ff-40c6-b9c0-f0277878d6de', '7fefef7d-ad97-4818-b085-c565e5dee7a9', 'Chidi C.', 5, 'Fast delivery and beautiful craftsmanship.'),
  ('f7d780c4-59e2-41ee-8002-6afa7e2096a9', '9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'Yetunde E.', 4, 'Delivery took a while but the product was worth it.'),
  ('e12daf07-64d8-4ed5-b36e-2f30e7366b45', '2295389a-a90e-4f23-8e73-a9aed2435f5b', 'Chioma N.', 5, 'Fast delivery and beautiful craftsmanship.'),
  ('6da4b5e4-24b7-4102-a33f-2d676fb58548', 'c7b3e855-3908-425f-9226-551ef3c308cc', 'Ibrahim A.', 3, 'Perfect fit and finish.'),
  ('02db2b98-212b-4037-b6e4-5a7a80cecfac', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'Emeka U.', 4, 'Exactly as pictured, great quality.'),
  ('b9cd9c94-3050-45c8-b2e6-14b8f33562ec', '7fefef7d-ad97-4818-b085-c565e5dee7a9', 'Chidi C.', 5, 'Perfect fit and finish.'),
  ('87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'Amaka O.', 4, 'Fits true to size, will buy again.'),
  ('b9cd9c94-3050-45c8-b2e6-14b8f33562ec', '755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'Tunde O.', 5, 'Solid piece, gets compliments every time.'),
  ('6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'Emeka U.', 4, 'Good value for the price.'),
  ('74875566-861b-4e9a-a6e3-229b8fe2e999', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'Amaka O.', 5, 'Fits true to size, will buy again.'),
  ('430b64e4-2bd6-4a6c-945d-f6565f7c8b15', 'c7b3e855-3908-425f-9226-551ef3c308cc', 'Ibrahim A.', 5, 'Exactly as pictured, great quality.'),
  ('6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'Segun N.', 4, 'Good value for the price.'),
  ('24b4e023-a791-40a8-866d-306e8f5d0e13', 'e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'Segun N.', 5, 'Good value for the price.'),
  ('485d8fdb-562c-4b34-83fd-e45ec91159c5', 'b7c05461-8ee5-4299-9a25-b6a621aaabe0', 'Amaka O.', 5, 'Good value for the price.'),
  ('e12daf07-64d8-4ed5-b36e-2f30e7366b45', '7fefef7d-ad97-4818-b085-c565e5dee7a9', 'Chidi C.', 4, 'Solid piece, gets compliments every time.');

-- ============================================================
-- bookmarks
-- ============================================================
insert into public.bookmarks (user_id, target_id, target_type) values
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', '5d9dd892-e749-41c9-9e36-7db86bda08da', 'product'),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', '253fdd79-3673-4e4d-80f9-bf6a482d7f83', 'product'),
  ('9733860e-d677-4d54-a9ff-eca68b281c86', 'ee1ecdd8-dbad-4969-9034-94be37d6854a', 'product'),
  ('b7c05461-8ee5-4299-9a25-b6a621aaabe0', '5d9dd892-e749-41c9-9e36-7db86bda08da', 'product'),
  ('34e8f5e6-5e0b-4187-8361-a022d3eea84c', '53126d4a-df40-4545-82a1-949d99e4fea6', 'product'),
  ('36be77a9-f2b8-4003-8b3a-89bd890b877b', '3dc72ac3-3a00-49b3-b569-400f52005195', 'product'),
  ('e4c25901-1b9c-460d-99b7-56fb9beddabc', '3ac61227-170e-4331-addc-0550f89f4b3c', 'product'),
  ('34e8f5e6-5e0b-4187-8361-a022d3eea84c', '71d55adb-3fe8-4e1d-bf94-8b1eea00e81e', 'product'),
  ('d614c44d-e1a3-4c0e-9120-3c425427ba30', '87f03713-1d88-4f43-b55f-a9bdbbc5fcb7', 'product'),
  ('191489c5-2380-4059-9f6f-c87df22d3ee6', 'a780aa5d-2585-4cd6-9e38-008b8cb18a07', 'product'),
  ('9733860e-d677-4d54-a9ff-eca68b281c86', '3dc72ac3-3a00-49b3-b569-400f52005195', 'product'),
  ('36be77a9-f2b8-4003-8b3a-89bd890b877b', '6a3d1fcc-c8f2-442a-93a1-7118aed63867', 'product'),
  ('34e8f5e6-5e0b-4187-8361-a022d3eea84c', '6da4b5e4-24b7-4102-a33f-2d676fb58548', 'product'),
  ('755c1c3e-e864-4b1d-8c8e-04d35d83fca6', '74875566-861b-4e9a-a6e3-229b8fe2e999', 'product'),
  ('2295389a-a90e-4f23-8e73-a9aed2435f5b', '485d8fdb-562c-4b34-83fd-e45ec91159c5', 'product'),
  ('9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', '818114bc-7923-4f85-9ccb-fc94216d5fc6', 'product'),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'b9cd9c94-3050-45c8-b2e6-14b8f33562ec', 'product'),
  ('755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'e12daf07-64d8-4ed5-b36e-2f30e7366b45', 'product'),
  ('e4c25901-1b9c-460d-99b7-56fb9beddabc', '818114bc-7923-4f85-9ccb-fc94216d5fc6', 'product'),
  ('755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'fcb244f4-614e-4c38-bd53-8602b0223a77', 'product');

-- ============================================================
-- notifications
-- Note: public.customers_insert_notify() already fires a 'welcome'
-- notification per customer above - these are additional, later ones.
-- ============================================================
insert into public.notifications (user_id, type, title, message, is_read) values
  ('191489c5-2380-4059-9f6f-c87df22d3ee6', 'order_status', 'Your order has shipped', 'Your order is on its way.', false),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'promo', 'New drop from a brand you follow', 'Check out the latest collection now live.', false),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', 'order_status', 'Your order has shipped', 'Your order is on its way.', true),
  ('9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'order_status', 'Order confirmed', 'We''ve received your order and payment.', false),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', 'order_status', 'Your order has shipped', 'Your order is on its way.', false),
  ('2295389a-a90e-4f23-8e73-a9aed2435f5b', 'order_status', 'Order confirmed', 'We''ve received your order and payment.', true),
  ('a9b989a8-3588-4377-9bc0-11f7e9a9baf6', 'order_status', 'Your order has shipped', 'Your order is on its way.', false),
  ('191489c5-2380-4059-9f6f-c87df22d3ee6', 'order_status', 'Your order was delivered', 'Your order has been delivered, we hope you love it.', true),
  ('34e8f5e6-5e0b-4187-8361-a022d3eea84c', 'promo', 'New drop from a brand you follow', 'Check out the latest collection now live.', false),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', 'promo', 'New drop from a brand you follow', 'Check out the latest collection now live.', false),
  ('191489c5-2380-4059-9f6f-c87df22d3ee6', 'promo', 'New drop from a brand you follow', 'Check out the latest collection now live.', false),
  ('755c1c3e-e864-4b1d-8c8e-04d35d83fca6', 'order_status', 'Order confirmed', 'We''ve received your order and payment.', true),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'order_status', 'Your order has shipped', 'Your order is on its way.', false),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', 'order_status', 'Your order was delivered', 'Your order has been delivered, we hope you love it.', false),
  ('9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'order_status', 'Your order was delivered', 'Your order has been delivered, we hope you love it.', false),
  ('d614c44d-e1a3-4c0e-9120-3c425427ba30', 'order_status', 'Order confirmed', 'We''ve received your order and payment.', false),
  ('f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'order_status', 'Your order has shipped', 'Your order is on its way.', false),
  ('f0f5334e-9e23-4ef4-877b-7b66047d1d98', 'promo', 'New drop from a brand you follow', 'Check out the latest collection now live.', false),
  ('36be77a9-f2b8-4003-8b3a-89bd890b877b', 'promo', 'New drop from a brand you follow', 'Check out the latest collection now live.', true),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', 'order_status', 'Order confirmed', 'We''ve received your order and payment.', true);

-- ============================================================
-- events
-- ============================================================
insert into public.events (brand_id, title, slug, description, start_date, end_date, location, is_virtual, capacity, admission_price, tickets_url, speakers, featured_speakers_description, duration_hours, exhibitor_count, parking_available, registration_basis, what_to_expect, display_image) values
  ('1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Loom Day: weave your own aso-oke strip', 'loom-day-weave-your-own-aso-oke-strip', 'Spend a morning at our looms. Our weavers show you how a strip of aso-oke is set up, then you weave a short strip of your own to take home.', date_trunc('day', now()) + interval '12 days' + interval '10 hours', date_trunc('day', now()) + interval '12 days' + interval '10 hours' + interval '4 hours', 'Aso-Oke Atelier workshop, Yaba, Lagos', false, 20, 15000, null, 'Mama Bisi Ogunleye and the Aso-Oke Atelier weavers', 'Mama Bisi has run the family workshop since 1998 and still checks every bridal order herself.', 4, null, true, 'Book ahead, spaces are limited', ARRAY['A tour of the loom room', 'One-to-one time on a narrow loom', 'Your own woven strip to keep', 'Small chops and zobo'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/hands-weaving.jpg'),
  ('1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Iyawo Edit bridal showcase', 'iyawo-edit-bridal-showcase', 'See the full Iyawo Edit in person, from engagement aso-oke to reception looks, and book a colour consultation for your own wedding.', date_trunc('day', now()) + interval '26 days' + interval '13 hours', date_trunc('day', now()) + interval '26 days' + interval '13 hours' + interval '5 hours', 'The Glasshouse, Ikoyi, Lagos', false, 120, 0, null, 'Aso-Oke Atelier, Owambe Edit, Bead & Gold', 'Three Drape brands show bridal looks together, with stylists on hand for fittings.', 5, 6, true, 'Free, RSVP required', ARRAY['Bridal looks on models every hour', 'Colour consultations for couples', 'Coral bead styling from Bead & Gold', 'Show-only booking discount'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/bride-and-groom.jpg'),
  ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Adire House studio sale', 'adire-house-studio-sale', 'Our once-a-season studio sale: samples, end-of-bolt adire by the yard and a few pieces with tiny dye marks, all at studio prices.', date_trunc('day', now()) + interval '19 days' + interval '11 hours', date_trunc('day', now()) + interval '19 days' + interval '11 hours' + interval '6 hours', 'Adire House studio, Itoku, Abeokuta', false, 150, 0, null, null, null, 6, null, false, 'Free entry, first come first served', ARRAY['Adire by the yard', 'Samples and seconds', 'Dye-pit demonstration at noon'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/fabric-stall.jpg'),
  ('abcfe251-e889-4249-a67e-29e3b996aaf0', 'Mainland Market streetwear pop-up', 'mainland-market-streetwear-pop-up', 'Lagos Streetwear Co hosts a day of mainland labels selling direct, with DJs from midday and a customisation table for patches and prints.', date_trunc('day', now()) + interval '9 days' + interval '12 hours', date_trunc('day', now()) + interval '9 days' + interval '12 hours' + interval '8 hours', 'Sabo car park, Yaba, Lagos', false, 400, 2000, 'https://tickets.example.com/mainland-market', 'Lagos Streetwear Co, 916 Apparel, Naija Drip and guests', null, 8, 18, true, 'Tickets at the door or online', ARRAY['18 independent labels', 'Live patching and printing', 'DJs from 2pm', 'Food trucks'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/boutique-rail.jpg'),
  ('a1e14936-b20f-4457-8ec1-f4001ce5631c', 'Imole Studio: Runway 01', 'imole-studio-runway-01', 'Our first runway show. Twenty-four looks, a live string trio, and the chance to order any look straight off the runway.', date_trunc('day', now()) + interval '33 days' + interval '18 hours', date_trunc('day', now()) + interval '33 days' + interval '18 hours' + interval '3 hours', 'Landmark Hall, Victoria Island, Lagos', false, 250, 10000, 'https://tickets.example.com/imole-runway-01', 'Designer Tolani Adeyemi', 'Tolani founded Imole Studio after eight years cutting patterns for other Lagos labels.', 3, null, true, 'Ticketed, guest list closes two days before', ARRAY['24 looks from the new collection', 'Live music', 'Made-to-order bookings after the show'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/runway-lagos-line-up.jpg'),
  ('fa88bcd5-366b-4dcb-8618-1f9132c0aa45', 'Owambe styling clinic', 'owambe-styling-clinic', 'Got a wedding, birthday or naming ceremony coming up? Bring your aso-ebi fabric and our stylists will help you pick a cut, a gele and the right shoes.', date_trunc('day', now()) + interval '5 days' + interval '15 hours', date_trunc('day', now()) + interval '5 days' + interval '15 hours' + interval '3 hours', 'Owambe Edit showroom, Lekki Phase 1, Lagos', false, 30, 5000, null, 'Owambe Edit stylists', null, 3, null, true, 'Book a 30-minute slot', ARRAY['One-to-one styling session', 'Gele tying demo', 'Fabric-to-style sketches', 'Discount on made-to-measure orders'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/wedding-party.jpg'),
  ('722c7935-6528-4448-84e6-71c0e136fb09', 'Coral and brass trunk show', 'coral-and-brass-trunk-show', 'Every piece from the Statement Beads and Everyday Brass collections in one room, plus one-off coral sets you won''t find online.', date_trunc('day', now()) + interval '15 days' + interval '12 hours', date_trunc('day', now()) + interval '15 days' + interval '12 hours' + interval '5 hours', 'Bead & Gold studio, Effurun, Warri', false, 60, 0, null, null, null, 5, null, true, 'Free, RSVP appreciated', ARRAY['One-off coral sets', 'Free ring sizing', 'Brass cleaning tips'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/turquoise-necklace.jpg'),
  ('87bfe8de-2a19-4696-9910-91caa10b086e', 'Kano craft fair: leather and raffia', 'kano-craft-fair-leather-and-raffia', 'Kurmi Leather sets up in the old market with tanners, weavers and shoemakers. Watch a pair of shoes being cut, then buy straight from the people who made them.', date_trunc('day', now()) + interval '22 days' + interval '9 hours', date_trunc('day', now()) + interval '22 days' + interval '9 hours' + interval '7 hours', 'Kurmi Market, Kano', false, 500, 0, null, 'Malam Sani Garba, master tanner', 'Malam Sani has supplied Kano''s shoemakers for over thirty years and shows how leather is tanned with acacia pods.', 7, 25, false, 'Free and open to all', ARRAY['Tanning demonstration', 'Made-to-order shoe fittings', 'Raffia weaving stalls', '25 makers selling direct'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/basket-market.jpg'),
  ('38826031-aedf-43a7-856a-d0414fbd7d23', 'Fitting week: made-to-measure suits', 'fitting-week-made-to-measure-suits', 'Book a full fitting with our head tailor. We take thirty measurements, help you choose cloth, and your suit is ready in three weeks.', date_trunc('day', now()) + interval '40 days' + interval '10 hours', date_trunc('day', now()) + interval '40 days' + interval '10 hours' + interval '8 hours', 'Executive Cuts, New Market Road, Onitsha', false, 40, 0, null, null, null, 8, null, true, 'By appointment', ARRAY['Full measurement session', 'Cloth and lining selection', 'Fitting-week pricing'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/sand-three-piece.jpg'),
  ('16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Harmattan Drop launch night', 'harmattan-drop-launch-night', 'The Harmattan Drop goes on sale at the store an hour before it goes online. Live set, free cap with every jacket on the night.', date_trunc('day', now()) + interval '3 days' + interval '19 hours', date_trunc('day', now()) + interval '3 days' + interval '19 hours' + interval '4 hours', 'Naija Drip store, Oke-Ilewo, Abeokuta', false, 150, 3000, null, null, null, 4, null, false, 'Ticket includes a drink', ARRAY['First access to the drop', 'Live DJ set', 'Free cap with every jacket'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/raw-denim-jacket.jpg'),
  ('a1e14936-b20f-4457-8ec1-f4001ce5631c', 'Lookbook casting call', 'lookbook-casting-call', 'We''re casting models for our next lookbook. No agency needed and no experience required. Bring two photos and wear something plain.', date_trunc('day', now()) + interval '8 days' + interval '10 hours', date_trunc('day', now()) + interval '8 days' + interval '10 hours' + interval '6 hours', 'Imole Studio, Ebute Metta, Lagos', false, 80, 0, null, null, null, 6, null, false, 'Walk in between 10am and 4pm', ARRAY['Quick polaroids', 'Short chat with the team', 'Paid shoot days for those selected'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/studio-shoot.jpg'),
  ('9ae92683-9f82-49cd-95bc-19fe527f0bfc', 'Sunset sessions at Badagry', 'sunset-sessions-at-badagry', 'A beach pop-up with the full Lagoon collection, grilled fish and a sunset set. Boat transfers from the jetty are included.', date_trunc('day', now()) + interval '30 days' + interval '16 hours', date_trunc('day', now()) + interval '30 days' + interval '16 hours' + interval '5 hours', 'Gberefu Beach, Badagry', false, 120, 7500, 'https://tickets.example.com/cowrie-sunset', null, null, 5, null, true, 'Ticket includes boat transfer', ARRAY['The Lagoon collection on rails', 'Grilled fish and suya', 'Sunset DJ set', 'Boat transfer from the jetty'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/blue-stripe-camp-shirt.jpg'),
  ('661b88b3-51bd-41fc-b737-0e453672ef84', 'Ankara & Co sample sale', 'ankara-and-co-sample-sale', 'Samples, last-season prints and end-of-roll Ankara at sample-sale prices.', date_trunc('day', now()) + interval '-20 days' + interval '10 hours', date_trunc('day', now()) + interval '-20 days' + interval '10 hours' + interval '6 hours', 'Ankara & Co, Bodija, Ibadan', false, 200, 0, null, null, null, 6, null, true, 'Free entry', ARRAY['Samples from 5,000 naira', 'Ankara by the yard', 'Alterations on the day'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/wax-print-bales.jpg'),
  ('74da33e5-0d2d-40e1-abe1-cad84f18f029', 'One tee, five ways (online)', 'one-tee-five-ways-online', 'A live session with the 916 team on how to style one heavyweight tee five ways, from tucked under a blazer to layered under an overshirt.', date_trunc('day', now()) + interval '6 days' + interval '19 hours', date_trunc('day', now()) + interval '6 days' + interval '19 hours' + interval '1 hours', null, true, 500, 0, null, 'Dayo and Kemi from 916 Apparel', null, 1, null, null, 'Free, link sent when you register', ARRAY['Five outfits from one tee', 'Live Q&A', 'Discount code for attendees'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/vintage-graphic-tee.jpg'),
  ('ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', 'Sunday Best fitting day', 'sunday-best-fitting-day', 'Try on the full Sunday Best range and get fitted for a senator set in time for the festive season.', date_trunc('day', now()) + interval '14 days' + interval '11 hours', date_trunc('day', now()) + interval '14 days' + interval '11 hours' + interval '6 hours', 'Yoruba Weave, Surulere, Lagos', false, 50, 0, null, null, null, 6, null, true, 'Walk-ins welcome', ARRAY['Try on every colour', 'Tailor on site', 'Festive-season delivery dates'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/plum-senator.jpg'),
  ('6a6d8dd3-292f-4e93-8f57-0d912280b660', 'Tailoring night for men', 'tailoring-night-for-men', 'An evening on suits, shirts and fit: how a jacket should sit, which collar suits your face, and how to dress for heat.', date_trunc('day', now()) + interval '-9 days' + interval '18 hours', date_trunc('day', now()) + interval '-9 days' + interval '18 hours' + interval '3 hours', 'Boardroom Nigeria, Onitsha', false, 60, 5000, null, 'Chukwudi Okeke, head cutter', null, 3, null, true, 'Ticket includes dinner', ARRAY['Fit masterclass', 'Collar and tie clinic', 'Dinner'], 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/runway-orange-look.jpg');

-- ============================================================
-- news
-- ============================================================
insert into public.news (brand_id, title, slug, content, description, author, author_bio, tags, reading_time_minutes, display_image, created_at) values
  ('1a26ae0d-027e-407d-86c1-2bf654a5ea10', 'Inside the family workshop that has woven aso-oke since 1998', 'inside-the-family-workshop-that-has-woven-aso-oke-since-1998', 'Our workshop in Yaba has six narrow looms, and in wedding season every one of them runs from seven in the morning.

## How a strip becomes an agbada

Aso-oke is woven in narrow strips, each about four inches wide. A full agbada takes around forty strips, sewn edge to edge by hand. A good weaver finishes two strips a day.

## Colours to order

Most of our bridal clients bring a colour from their aso-ebi and ask us to weave around it. We dye the cotton and silk threads in small batches, so the families'' outfits match the couple''s.

## Booking for December

If you''re getting married in December, order by the end of October. We''ll still take later orders, but the looms are full and we don''t rush the weaving.', 'Three generations, six looms and a waiting list for wedding season.', 'Bisi Ogunleye', 'Bisi runs Aso-Oke Atelier with her daughters and still checks every bridal order.', ARRAY['aso-oke', 'weaving', 'behind the scenes'], 4, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/aso-oke-couple.jpg', now() - interval '2 days' - interval '0 minutes'),
  ('bfa329ee-bce2-4e3f-a4c7-810674e1ace9', 'Why adire takes three days: a dye-pit diary', 'why-adire-takes-three-days-a-dye-pit-diary', 'Every piece of adire we sell spends three days in our studio before it''s ready.

**Day one: the resist.** We paint a cassava starch paste onto the cotton through metal stencils, or tie and stitch it by hand. Wherever the paste sits, the indigo can''t reach.

**Day two: the dip.** The cloth goes into the indigo pit eight to twelve times. It comes out green and turns blue in the air. More dips give a deeper blue.

**Day three: the rinse.** We scrape off the starch, rinse the cloth in cold water and dry it in the shade so the colour doesn''t fade.

Because the process is by hand, no two pieces match exactly. That''s the point.', 'From starch resist to the final rinse, here''s what happens to every metre we dye.', 'Funke Adebayo', 'Funke founded Adire House in Abeokuta and has been dyeing since she was twelve.', ARRAY['adire', 'indigo', 'process'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/adire-headwrap-satin-jacket.jpg', now() - interval '4 days' - interval '1 minutes'),
  ('661b88b3-51bd-41fc-b737-0e453672ef84', 'Ankara & Co opens a second cutting room in Ibadan', 'ankara-and-co-opens-a-second-cutting-room-in-ibadan', 'We''ve opened a second cutting room on the same street as our studio in Bodija, with four new tailors.

What this means for you:

- **Made-to-measure orders now take 7 working days**, down from 14.
- **Alterations are free** for the first month after delivery.
- We can now take group orders of up to 20 outfits for weddings and owambes.

Thank you to everyone who waited patiently this year.', 'More tables, more tailors, shorter waits on made-to-measure orders.', 'Ankara & Co team', 'Ankara & Co makes modern Ankara womenswear in Ibadan.', ARRAY['studio news', 'made to measure'], 2, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/ankara-crop-skirt-sets.jpg', now() - interval '6 days' - interval '2 minutes'),
  ('abcfe251-e889-4249-a67e-29e3b996aaf0', 'Why no two of our patched denim jackets are the same', 'why-no-two-of-our-patched-denim-jackets-are-the-same', 'Our patched denim jacket started as a repair. A friend tore a sleeve, we covered it with an offcut, and people kept asking where to buy one.

## How we make them

Each jacket starts as a plain washed denim blank. We cut patches from offcuts left over from other pieces, pin them by eye, then stitch them down by hand with a visible running stitch.

## Why one size

The jacket is cut big on purpose. It''s meant to be thrown over a tee, so we make one oversized fit and let the patches do the talking.', 'Every jacket is patched by hand, so every one comes out different.', 'Seun Bakare', 'Seun designs for Lagos Streetwear Co and runs the patching table at every pop-up.', ARRAY['denim', 'craft', 'streetwear'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/patched-denim-jacket.jpg', now() - interval '8 days' - interval '3 minutes'),
  ('74da33e5-0d2d-40e1-abe1-cad84f18f029', '916 Apparel is hiring a paid design intern', '916-apparel-is-hiring-a-paid-design-intern', 'We''re looking for a design intern to join us in Surulere for six months, starting in February.

**You''ll work on:** tech packs, print designs, sampling with our factory, and product photography.

**You should:** know your way around a sketchbook or Illustrator, care about how clothes are made, and be in Lagos.

**We offer:** a monthly stipend, transport, lunch, and a real product with your name on the tag by the end.

Send three pieces of work and a few lines about yourself to hello@916apparel.example.com.', 'Six months in our Surulere studio, working on real products.', 'Dayo Martins', 'Dayo founded 916 Apparel in 2019.', ARRAY['careers', 'internship'], 2, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/desk-reading.jpg', now() - interval '10 days' - interval '4 minutes'),
  ('16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Harmattan Drop: five pieces built for dry season', 'harmattan-drop-five-pieces-built-for-dry-season', 'Harmattan mornings are cold and dusty, and by two o''clock it''s hot again. The Harmattan Drop is built for that swing.

- **Raw Denim Jacket:** heavy enough for 7am, easy to tie round your waist by noon.
- **Utility Cargo Pants:** ripstop that shrugs off dust, with a drawcord hem to keep sand out.
- **Embroidered Dad Caps:** because your face needs shade too.

Everything goes on sale at our Abeokuta launch night first, then online an hour later.', 'Raw denim, cargos and caps for dusty mornings and warm afternoons.', 'Naija Drip team', 'Naija Drip makes bold caps, denim and outerwear in Abeokuta.', ARRAY['new drop', 'denim'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/raw-denim-jacket.jpg', now() - interval '1 days' - interval '5 minutes'),
  ('16212d7b-629e-45dc-a5ac-c9eb86e74425', 'Six years of Naija Drip', 'six-years-of-naija-drip', 'Six years ago we sold our first caps from a table at a weekend market. This year we opened a shop in Oke-Ilewo.

Thank you to everyone who bought a cap from that first table, wore our jackets to school and tagged us in photos.

To celebrate, every order this week comes with a free cap while stocks last.', 'From one market stall to a shop of our own.', 'Naija Drip team', 'Naija Drip makes bold caps, denim and outerwear in Abeokuta.', ARRAY['anniversary', 'community'], 2, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lagos-street-market.jpg', now() - interval '21 days' - interval '6 minutes'),
  ('6a6d8dd3-292f-4e93-8f57-0d912280b660', 'How to dress for a Lagos office in the heat', 'how-to-dress-for-a-lagos-office-in-the-heat', 'Most offices are cold inside and boiling outside. Here''s how to dress for both.

## Start with the shirt

Choose cotton poplin over polyester. It breathes on the walk from the car park and still looks crisp in the meeting room. A colour like lilac or pale blue hides creases better than pure white.

## Trousers

A wool-poly blend holds a crease and doesn''t trap heat the way heavy wool does. Slim, not skinny: you want air around your leg.

## The jacket question

Keep a blazer at the office. Put it on for meetings, hang it up for the walk. A waistcoat works on days when a full jacket is too much.', 'Shirts that breathe, trousers that don''t crease, and when to skip the jacket.', 'Chukwudi Okeke', 'Chukwudi is head cutter at Boardroom Nigeria.', ARRAY['style guide', 'workwear'], 4, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/lilac-poplin-shirt.jpg', now() - interval '12 days' - interval '7 minutes'),
  ('38826031-aedf-43a7-856a-d0414fbd7d23', 'How we fit a suit in three appointments', 'how-we-fit-a-suit-in-three-appointments', '**First appointment: measurements.** We take about thirty measurements and photos of how you stand. You choose the cloth, lining and buttons.

**Second appointment: the baste.** You try on a loosely stitched version of your suit. We pin, chalk and adjust until the shoulders sit right.

**Third appointment: the finish.** You try the finished suit. Small changes are made while you wait.

From first appointment to collection takes about three weeks.', 'What happens at each fitting, and why we don''t skip any.', 'Executive Cuts team', 'Executive Cuts makes bespoke and ready-to-wear suiting in Onitsha.', ARRAY['tailoring', 'made to measure'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/navy-blazer.jpg', now() - interval '15 days' - interval '8 minutes'),
  ('722c7935-6528-4448-84e6-71c0e136fb09', 'How to keep brass jewellery bright', 'how-to-keep-brass-jewellery-bright', 'Brass reacts with air and skin, so it darkens over time. Some people love the darker look. If you don''t:

1. **Lemon and salt.** Rub half a lemon dipped in salt over the piece, rinse and dry.
2. **Soft cloth.** For a quick shine, a jewellery cloth does most of the work.
3. **Keep it dry.** Take your brass off before showering or swimming.

Beaded pieces only need a wipe with a dry cloth. Don''t soak them, or the cord can weaken.', 'Brass darkens over time. Here''s how to bring the shine back.', 'Ese Okoro', 'Ese makes every piece at Bead & Gold by hand in Warri.', ARRAY['care guide', 'jewellery'], 2, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/brass-hoops.jpg', now() - interval '5 days' - interval '9 minutes'),
  ('87bfe8de-2a19-4696-9910-91caa10b086e', 'From Kurmi market to your feet: meet our tanners', 'from-kurmi-market-to-your-feet-meet-our-tanners', 'Kano has been tanning leather for centuries. We buy all our hides from tanners who work a short walk from Kurmi Market.

## The slow way

Our tanners use vegetable tanning with acacia pods. It takes weeks rather than days, but the leather ages beautifully and softens to your foot.

## From hide to shoe

Once the leather is ready, our shoemakers cut each pair by hand, stitch the uppers, and finish the soles in our workshop.

Come and see it for yourself at the Kano craft fair this month.', 'Every pair starts with leather tanned in Kano the slow way.', 'Aminu Bello', 'Aminu founded Kurmi Leather and grew up around the tanneries of Kano.', ARRAY['leather', 'craft', 'Kano'], 4, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/monk-shoes-tan.jpg', now() - interval '9 days' - interval '10 minutes'),
  ('fa88bcd5-366b-4dcb-8618-1f9132c0aa45', 'The owambe guest checklist', 'the-owambe-guest-checklist', '- **Buy the aso-ebi early.** Tailors get busy six weeks before December weddings.
- **Choose your cut with the venue in mind.** Outdoor garden party? Skip the train.
- **Sort the gele.** Book someone to tie it, or buy a pre-tied one.
- **Pick shoes you can dance in.** A block heel beats a stiletto on grass.
- **Pack a small bag:** plasters, a fan, a power bank and cash for spraying.

Book a slot at our styling clinic and we''ll help you plan the whole look.', 'Everything to sort before the next party, from aso-ebi to shoes you can dance in.', 'Owambe Edit team', 'Owambe Edit makes party and occasion wear in Lagos.', ARRAY['style guide', 'weddings', 'aso-ebi'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/wedding-party.jpg', now() - interval '3 days' - interval '11 minutes'),
  ('a1e14936-b20f-4457-8ec1-f4001ce5631c', 'Behind the lookbook: shooting Light Studies', 'behind-the-lookbook-shooting-light-studies', 'We shot the Light Studies lookbook over two days in a white studio in Ebute Metta.

## Why white

The collection is about light: pale prints, a black tuxedo blazer, one rust coat. A plain white set let the clothes carry the colour.

## What we learned

Satin shows every crease, so we steamed between every shot. And the rust coat looked best when the model kept moving, so we shot it in bursts.

The full lookbook is in the Light Studies collection.', 'One studio, two days, fourteen looks.', 'Tolani Adeyemi', 'Tolani is the founder and designer of Imole Studio.', ARRAY['lookbook', 'behind the scenes'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/reviewing-shots.jpg', now() - interval '7 days' - interval '12 minutes'),
  ('a1e14936-b20f-4457-8ec1-f4001ce5631c', 'Imole Studio will show Runway 01 next month', 'imole-studio-will-show-runway-01-next-month', 'We''re putting on our first runway show next month in Victoria Island: twenty-four looks, live music, and a room full of people we admire.

Every look will be available to order right after the show, made to your measurements in four weeks. The opening look, the Violet Satin Jacket, is already up for pre-order.

Tickets are on our events page.', 'Our first runway show, with made-to-order bookings straight after.', 'Tolani Adeyemi', 'Tolani is the founder and designer of Imole Studio.', ARRAY['runway', 'events'], 2, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/runway-red-dress.jpg', now() - interval '0 days' - interval '13 minutes'),
  ('ae204962-c4c8-46ac-a2b6-67a6c9a5c00a', 'Senator, kaftan or agbada? A quick guide', 'senator-kaftan-or-agbada-a-quick-guide', '**Kaftan.** A long, loose top, often knee-length, with embroidery at the neck. Easy for weekdays and Fridays.

**Senator.** A longer, more fitted top with matching trousers and a clean, collarless neck. Smart enough for church, weddings and work events.

**Agbada.** The big one: a wide, flowing robe worn over a buba and sokoto, usually with a fila. Save it for weddings, chieftaincy events and the biggest days.

Not sure? A senator set is the safest choice for almost any occasion.', 'Which one to wear, and when.', 'Yoruba Weave team', 'Yoruba Weave makes traditional menswear in handwoven cotton.', ARRAY['style guide', 'menswear'], 3, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/embroidered-kaftan-grey.jpg', now() - interval '11 days' - interval '14 minutes'),
  ('9ae92683-9f82-49cd-95bc-19fe527f0bfc', 'Cowrie Coast is now on Drape', 'cowrie-coast-is-now-on-drape', 'Cowrie Coast makes shirts and sunglasses for heat and salt air, from a small studio a few minutes from the beach in Badagry.

Our first collection on Drape is **Lagoon**: a striped camp shirt with coconut-shell buttons, and two pairs of acetate sunglasses.

Join us at our sunset session on the beach later this month.', 'Resort shirts and sunglasses from Badagry, now available to order.', 'Kunle Hunpatin', 'Kunle started Cowrie Coast in Badagry in 2022.', ARRAY['brand news'], 2, 'http://127.0.0.1:54321/storage/v1/object/public/Local%20development/Photos/blue-stripe-camp-shirt.jpg', now() - interval '13 days' - interval '15 minutes');

-- ============================================================
-- chats (AI feature). created_at is UNIQUE on this table, so each
-- row needs a distinct, explicit timestamp rather than a shared
-- default now(). messages is jsonb[] - one element per message, in
-- the AI SDK UIMessage shape the chat page renders: { id, role, parts }.
-- ============================================================
insert into public.chats (user_id, title, messages, created_at) values
  ('34e8f5e6-5e0b-4187-8361-a022d3eea84c', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '0 minutes'),
  ('e9aa9dfc-2d4a-4c8d-9135-32d97ba04421', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '1 minutes'),
  ('191489c5-2380-4059-9f6f-c87df22d3ee6', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '2 minutes'),
  ('9733860e-d677-4d54-a9ff-eca68b281c86', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '3 minutes'),
  ('c7b3e855-3908-425f-9226-551ef3c308cc', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '4 minutes'),
  ('e4c25901-1b9c-460d-99b7-56fb9beddabc', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '5 minutes'),
  ('36be77a9-f2b8-4003-8b3a-89bd890b877b', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '6 minutes'),
  ('9a21bf13-0d2d-43f5-a717-7bbd00d9f5ee', 'Styling help', ARRAY['{"id": "seed-user-1", "role": "user", "parts": [{"type": "text", "text": "What would go well with a navy blazer?"}]}'::jsonb, '{"id": "seed-assistant-1", "role": "assistant", "parts": [{"type": "text", "text": "A crisp white shirt and slim charcoal trousers would pair well with a navy blazer."}]}'::jsonb], now() - interval '7 minutes');