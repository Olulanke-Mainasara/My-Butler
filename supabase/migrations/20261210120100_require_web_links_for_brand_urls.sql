-- Links brands type in must be plain web links.
--
-- events.tickets_url and brands.url are rendered as links visitors click. A
-- javascript: or data: URL would run code when clicked, and rows can be
-- written straight through the Data API, past the dashboard forms. The app
-- also checks the scheme before rendering (safeExternalUrl in lib/utils.ts);
-- this makes the database refuse them too.
--
-- The forms save an empty string when the field is left blank, so '' stays
-- allowed alongside http(s).

-- Existing rows first, so the constraints can be added. A bare domain
-- ("drapebrand.ng") gets https:// in front rather than being thrown away;
-- anything with another scheme (javascript:, data:, mailto:, ...) is cleared.
update public.events
  set tickets_url = 'https://' || tickets_url
  where tickets_url <> '' and tickets_url !~* '^[a-z][a-z0-9+.-]*:';
update public.events
  set tickets_url = null
  where tickets_url <> '' and tickets_url !~* '^https?://';

update public.brands
  set url = 'https://' || url
  where url <> '' and url !~* '^[a-z][a-z0-9+.-]*:';
update public.brands
  set url = null
  where url <> '' and url !~* '^https?://';

alter table public.events
  add constraint events_tickets_url_is_web_link
  check (tickets_url is null or tickets_url = '' or tickets_url ~* '^https?://');

alter table public.brands
  add constraint brands_url_is_web_link
  check (url is null or url = '' or url ~* '^https?://');
