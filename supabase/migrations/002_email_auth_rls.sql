-- MolTol: Require non-anonymous email/password authentication for inserts
-- Preserves all existing tables, historical anonymous users, approved reports,
-- and public SELECT access for Home, Choose Area, and Item Prices.
-- Apply manually in Supabase Dashboard -> SQL Editor after review.

drop policy if exists "Authenticated users can add shops" on public.shops;
create policy "Authenticated users can add shops"
  on public.shops
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and char_length(btrim(name)) between 2 and 120
  );

drop policy if exists "Authenticated users can insert own price reports" on public.price_reports;
create policy "Authenticated users can insert own price reports"
  on public.price_reports
  for insert
  to authenticated
  with check (
    submitted_by = auth.uid()
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and is_approved = true
    and quantity > 0
    and original_price > 0
    and normalized_price > 0
  );
