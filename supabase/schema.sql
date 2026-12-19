-- Run in Supabase SQL Editor.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique not null check (char_length(username) between 3 and 24),
 created_at timestamptz not null default now()
);
create table if not exists public.posts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 media_url text not null,
 media_type text not null check (media_type in ('image','video')),
 caption text,
 city text,
 published boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
create policy "Profiles are public" on public.profiles for select using (true);
create policy "Users create own profile" on public.profiles for insert with check (auth.uid()=id);
create policy "Users update own profile" on public.profiles for update using (auth.uid()=id);
create policy "Published posts are public" on public.posts for select using (published=true);
create policy "Authenticated users publish" on public.posts for insert with check (auth.uid()=user_id);
create policy "Owners update posts" on public.posts for update using (auth.uid()=user_id);
create policy "Owners delete posts" on public.posts for delete using (auth.uid()=user_id);
-- Keep profile rows synchronized with signup metadata.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,username) values(new.id, coalesce(new.raw_user_meta_data->>'username','membre'));
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('archives','archives',true,524288000,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm'])
on conflict(id) do nothing;
create policy "Public can view archive files" on storage.objects for select using(bucket_id='archives');
create policy "Authenticated users upload archive files" on storage.objects for insert to authenticated with check(bucket_id='archives' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Owners delete archive files" on storage.objects for delete to authenticated using(bucket_id='archives' and (storage.foldername(name))[1]=auth.uid()::text);
sb_publishable_YCTFyH4fwloA9rhQwOmAOA_X4_dc_CV
sb_secret_-pE0xvbCPZEr3xtemOCu7g_7SViBzVD
https://gyvxpievbpcflezeuwzj.supabase.co/rest/v1/
