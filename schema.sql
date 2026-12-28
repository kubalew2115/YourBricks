create table public.yourbricks_items (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  list_name text not null check (list_name in ('kolekcja','zyczenia')),
  product_id text not null check (length(product_id) between 1 and 128),
  primary key (owner_id,list_name,product_id)
);
alter table public.yourbricks_items enable row level security;
revoke all on public.yourbricks_items from public, anon, authenticated;
grant select,insert,delete on public.yourbricks_items to authenticated;
create policy own_items on public.yourbricks_items for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);
