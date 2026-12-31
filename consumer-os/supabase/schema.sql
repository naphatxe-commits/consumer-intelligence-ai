-- CONSUMER OS — Supabase-compatible PostgreSQL schema
-- Apply in a new Supabase project. All tenant-owned tables carry organization_id.
-- Never expose the service_role key in client-side code.
create extension if not exists pgcrypto;

create type public.org_role as enum ('owner','admin','analyst','viewer');
create type public.order_status as enum ('pending','paid','fulfilled','cancelled','refunded');

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);
create table public.memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  platform text not null default 'csv',
  external_store_id text,
  currency char(3) not null default 'USD',
  timezone text not null default 'UTC',
  connection_status text not null default 'manual',
  created_at timestamptz not null default now(),
  unique (organization_id,id)
);
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  store_id uuid,
  external_customer_id text,
  email text,
  first_name text,
  last_name text,
  created_at timestamptz not null default now(),
  unique (organization_id,id),
  foreign key (organization_id,store_id) references public.stores(organization_id,id) on delete cascade
);
create unique index customers_org_email_unique on public.customers(organization_id,lower(email)) where email is not null;
create table public.products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  store_id uuid,
  external_product_id text,
  sku text,
  name text not null,
  category text,
  currency char(3) not null default 'USD',
  price numeric(14,2) not null default 0 check (price >= 0),
  cost numeric(14,2) check (cost is null or cost >= 0),
  created_at timestamptz not null default now(),
  unique (organization_id,id),
  foreign key (organization_id,store_id) references public.stores(organization_id,id) on delete cascade
);
create unique index products_org_sku_unique on public.products(organization_id,sku) where sku is not null;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  store_id uuid not null,
  customer_id uuid,
  external_order_id text,
  order_number text,
  status public.order_status not null default 'pending',
  currency char(3) not null default 'USD',
  subtotal numeric(14,2) not null default 0,
  discount_total numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  shipping_total numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  ordered_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (organization_id,id),
  foreign key (organization_id,store_id) references public.stores(organization_id,id) on delete cascade,
  foreign key (organization_id,customer_id) references public.customers(organization_id,id) on delete restrict
);
create unique index orders_store_external_unique on public.orders(organization_id,store_id,external_order_id) where external_order_id is not null;
create index orders_org_ordered_at_idx on public.orders(organization_id,ordered_at desc);
create index orders_org_customer_idx on public.orders(organization_id,customer_id);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  sku text,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  discount_total numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  foreign key (organization_id,order_id) references public.orders(organization_id,id) on delete cascade,
  foreign key (organization_id,product_id) references public.products(organization_id,id) on delete restrict
);
create index order_items_org_order_idx on public.order_items(organization_id,order_id);

create or replace function public.is_org_member(org_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.memberships m where m.organization_id=org_id and m.user_id=auth.uid()); $$;
create or replace function public.has_org_role(org_id uuid, allowed public.org_role[])
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.memberships m where m.organization_id=org_id and m.user_id=auth.uid() and m.role=any(allowed)); $$;
revoke all on function public.is_org_member(uuid) from public;
revoke all on function public.has_org_role(uuid,public.org_role[]) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid,public.org_role[]) to authenticated;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.stores enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "members read their organizations" on public.organizations for select to authenticated using (public.is_org_member(id));
-- Organization creation is performed by create_organization() below so that
-- organization + owner membership are created atomically.
create policy "admins update organizations" on public.organizations for update to authenticated using (public.has_org_role(id,array['owner','admin']::public.org_role[])) with check (public.has_org_role(id,array['owner','admin']::public.org_role[]));
create policy "members read memberships" on public.memberships for select to authenticated using (public.is_org_member(organization_id));
create policy "owners admins manage memberships" on public.memberships for all to authenticated using (public.has_org_role(organization_id,array['owner','admin']::public.org_role[])) with check (public.has_org_role(organization_id,array['owner','admin']::public.org_role[]));

do $$ declare t text; begin
 foreach t in array array['stores','customers','products','orders','order_items'] loop
  execute format('create policy "members read %1$s" on public.%1$I for select to authenticated using (public.is_org_member(organization_id))',t);
  execute format('create policy "analysts manage %1$s" on public.%1$I for all to authenticated using (public.has_org_role(organization_id,array[''owner'',''admin'',''analyst'']::public.org_role[])) with check (public.has_org_role(organization_id,array[''owner'',''admin'',''analyst'']::public.org_role[]))',t);
 end loop;
end $$;

-- Bootstrap: create organization from an authenticated session in a trusted server action.
-- Never let a client self-assign owner role through an unrestricted membership insert.
-- Implement an audited SECURITY DEFINER RPC that creates organization + owner membership atomically.
-- Demo records are intentionally not seeded into production tables.

-- Secure tenant bootstrap: the caller becomes the first owner.
create or replace function public.create_organization(org_name text, org_slug text)
returns uuid language plpgsql security definer set search_path=public
as $$
declare new_org_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if length(trim(org_name)) < 2 or length(trim(org_slug)) < 2 then
    raise exception 'Organization name and slug must contain at least 2 characters';
  end if;
  insert into public.organizations(name,slug)
  values(trim(org_name),lower(regexp_replace(trim(org_slug),'[^a-zA-Z0-9-]+','-','g')))
  returning id into new_org_id;
  insert into public.memberships(organization_id,user_id,role)
  values(new_org_id,auth.uid(),'owner');
  return new_org_id;
end;
$$;
revoke all on function public.create_organization(text,text) from public;
grant execute on function public.create_organization(text,text) to authenticated;
