-- Store each user's role (2 = customer, 4 = brand) in app_metadata, which
-- only the server can write. Until now the role lived only in user_metadata,
-- which any signed-in user can change from the browser
-- (supabase.auth.updateUser({ data: { role_id: 4 } })). RLS still protected
-- the data, but the proxy and UI followed the edited role.
--
-- How the role is set and kept:
-- 1. At signup, a BEFORE INSERT trigger copies the role the person chose on
--    the signup form (customer or brand) into app_metadata. Anything other
--    than 4 is a customer, including Google signups, which send no role.
-- 2. A BEFORE UPDATE trigger puts role_id back if a later write to
--    app_metadata leaves it out. The auth server rewrites the whole
--    app_metadata column right after creating a user (to record the sign-in
--    provider) from a copy that doesn't include values set by triggers.
-- 3. Existing users are backfilled from whether they have a brands row.
--
-- Also fixes brand contact numbers: auth ignores `phone` when signUp has an
-- email, so handle_new_user() saved every brand's contact as null. The signup
-- form has sent it as user_metadata.brand_contact since 2026-12-08.

------------------------------------------------------------------------------
-- 1 + 2. Role triggers on auth.users
------------------------------------------------------------------------------
create schema if not exists private;

create or replace function private.set_app_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object(
      'role_id',
      case when new.raw_user_meta_data ->> 'role_id' = '4' then 4 else 2 end
    );
  return new;
end;
$$;

create or replace function private.keep_app_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(old.raw_app_meta_data, '{}'::jsonb) ? 'role_id'
     and not (coalesce(new.raw_app_meta_data, '{}'::jsonb) ? 'role_id') then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('role_id', old.raw_app_meta_data -> 'role_id');
  end if;
  return new;
end;
$$;

revoke all on function private.set_app_role() from public, anon, authenticated;
revoke all on function private.keep_app_role() from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.set_app_role() to supabase_auth_admin;
grant execute on function private.keep_app_role() to supabase_auth_admin;

drop trigger if exists set_app_role on auth.users;
create trigger set_app_role
  before insert on auth.users
  for each row execute function private.set_app_role();

drop trigger if exists keep_app_role on auth.users;
create trigger keep_app_role
  before update of raw_app_meta_data on auth.users
  for each row execute function private.keep_app_role();

------------------------------------------------------------------------------
-- handle_new_user(): read the role from app_metadata (set by the BEFORE
-- trigger above) and save the brand contact number from the signup form.
-- Otherwise unchanged.
------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
    full_name text;
    split_name text[];
    user_role_id int;
    brand_name text;
    brand_description text;
    brand_url text;
begin
    user_role_id := (new.raw_app_meta_data ->> 'role_id')::int;

    if user_role_id = 4 then
        brand_name := new.raw_user_meta_data ->> 'brand_name';
        brand_description := new.raw_user_meta_data ->> 'brand_description';
        brand_url := new.raw_user_meta_data ->> 'brand_url';

        if brand_name is null or brand_name = '' then
            raise exception 'Brand name is required for user ID: %', new.id;
        end if;

        if brand_description is null or brand_description = '' then
            raise exception 'Brand description is required for user ID: %', new.id;
        end if;

        if brand_url is null or brand_url = '' then
            raise exception 'Brand URL is required for user ID: %', new.id;
        end if;

        insert into public.brands (
            id, name, description, url, email, contact, location, supabase_user_id
        ) values (
            new.id,
            brand_name,
            brand_description,
            brand_url,
            new.email,
            coalesce(nullif(new.phone, ''), nullif(new.raw_user_meta_data ->> 'brand_contact', '')),
            new.raw_user_meta_data ->> 'brand_location',
            new.id
        );
    else
        full_name := new.raw_user_meta_data ->> 'full_name';

        if full_name is null or full_name = '' then
            raise exception 'Full name is missing or empty for user ID: %', new.id;
        end if;

        split_name := string_to_array(full_name, ' ');

        if array_length(split_name, 1) is null or array_length(split_name, 1) = 0 then
            raise exception 'Full name could not be split for user ID: %', new.id;
        end if;

        insert into public.customers (
            id, email, display_name, first_name, last_name, profile_picture, phone_no, supabase_user_id
        ) values (
            new.id,
            new.email,
            full_name,
            split_name[1],
            coalesce(array_to_string(split_name[2:], ' '), ''),
            new.raw_user_meta_data ->> 'picture',
            new.phone,
            new.id
        );
    end if;

    return new;
exception when others then
    raise exception 'Error in handle_new_user trigger for user ID %: %', new.id, sqlerrm;
end;
$function$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

------------------------------------------------------------------------------
-- 3. Backfill existing users and brand contact numbers
------------------------------------------------------------------------------
update auth.users u
set raw_app_meta_data = coalesce(u.raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object(
    'role_id',
    case when exists (select 1 from public.brands b where b.id = u.id) then 4 else 2 end
  )
where not (coalesce(u.raw_app_meta_data, '{}'::jsonb) ? 'role_id');

update public.brands b
set contact = u.raw_user_meta_data ->> 'brand_contact'
from auth.users u
where u.id = b.id
  and b.contact is null
  and nullif(u.raw_user_meta_data ->> 'brand_contact', '') is not null;
