-- Run once in the SQL editor. Create the admin Auth user first.
-- Replace the email below with the exact administrator email before running.
begin;
create table if not exists public.site_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from anon, authenticated;
grant select on public.site_admins to authenticated;
create policy "admin reads own membership" on public.site_admins for select to authenticated using (user_id = (select auth.uid()));
do $$
declare admin_id uuid;
begin
 select id into admin_id from auth.users where lower(email)=lower('REPLACE_WITH_ADMIN_EMAIL');
 if admin_id is null then raise exception 'Create the Auth user and replace the administrator email first'; end if;
 insert into public.site_admins values(admin_id) on conflict do nothing;
end $$;
create table if not exists public.site_content(id integer primary key check(id=1), content jsonb not null check(jsonb_typeof(content)='object'), updated_at timestamptz not null default now());
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;
create policy "public published content" on public.site_content for select to anon, authenticated using(true);
create policy "admin inserts" on public.site_content for insert to authenticated with check(exists(select 1 from public.site_admins where user_id=(select auth.uid())));
create policy "admin updates" on public.site_content for update to authenticated using(exists(select 1 from public.site_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins where user_id=(select auth.uid())));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('site-media','site-media',true,8388608,array['image/jpeg','image/png','image/webp']) on conflict(id) do update set public=true,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;
create policy "admin media upload" on storage.objects for insert to authenticated with check(bucket_id='site-media' and exists(select 1 from public.site_admins where user_id=(select auth.uid())));
commit;
