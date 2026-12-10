-- Let people mark their own notifications as read.
--
-- notifications had no UPDATE policy, so opening a notification in the app
-- couldn't record that it had been read. Owners can now update their own
-- rows: customers by user_id, brands by brand_id (the same split the SELECT
-- policies use). One policy covers both so the table keeps a single
-- permissive UPDATE policy.
--
-- Only is_read can change. The table-wide UPDATE grant is replaced with a
-- column grant, so nobody can rewrite a notification's title or message.

revoke update on public.notifications from anon, authenticated;
grant update (is_read) on public.notifications to authenticated;

create policy "Owners can mark their notifications read"
  on public.notifications
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select auth.uid()) = brand_id
  )
  with check (
    (select auth.uid()) = user_id
    or (select auth.uid()) = brand_id
  );
