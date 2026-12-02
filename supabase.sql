-- 이지 다이어트: Supabase SQL Editor에 통째로 붙여넣고 Run 하세요.
create table if not exists public.items (
  id text primary key,
  kind text not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.items enable row level security;

-- 로그인한 정식 계정만 (익명 로그인 제외)
create or replace function public.is_member() returns boolean language sql stable as $$
  select auth.uid() is not null and coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false
$$;

drop policy if exists "members" on public.items;
create policy "members" on public.items for all to authenticated using (public.is_member()) with check (public.is_member());

-- 사진 저장소: 비공개
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict (id) do nothing;
drop policy if exists "photos read" on storage.objects;
drop policy if exists "photos write" on storage.objects;
drop policy if exists "photos delete" on storage.objects;
create policy "photos read" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.is_member());
create policy "photos write" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_member());
create policy "photos delete" on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_member());
