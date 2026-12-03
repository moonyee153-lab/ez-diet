-- 이지 다이어트: Supabase SQL Editor에 통째로 붙여넣고 Run 하세요.
create table if not exists public.items (
  id text primary key,
  kind text not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.items enable row level security;

-- 우리 커플 공용 계정 하나만 데이터에 접근할 수 있어요.
-- ⚠️ 아래 'COUPLE_EMAIL@example.com'을 3단계에서 만들 커플 공용 이메일로 바꾼 뒤 실행하세요.
--    (가입 막기를 깜빡해도 다른 계정은 아무것도 못 읽어요. 바꾸지 않으면 아무도 접근 못 해요.)
create or replace function public.is_member() returns boolean language sql stable as $$
  select coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false
     and lower(auth.jwt()->>'email') = lower('COUPLE_EMAIL@example.com')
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
