-- 050: remove duplicate restaurants (same Korean name at the same street address).
-- The Ansan food-licence import has a few places twice, e.g. an old and a new licence for
-- the same shop, or one licence per floor (게스트하우스컨벤션 x2, 홍성마라미방 x2 on Home).
-- On 2026-11-30 there were 24 such groups with 26 extra rows, none with any user data.
--
-- Rule: a duplicate group is the same name_ko and the same street address (the part before
-- the first comma, so "1층" and "2층" count as the same place). In each group the row with
-- the most real (not typical) dishes stays, then the one with the most dishes, then the newer
-- licence number. The others are deleted.
--
-- Safe: a row is only deleted if nobody has touched it. Anything users or owners made
-- (reviews, bookings, favourites, check-ins, photos, menu submissions, owners, owner
-- applications or ingredient changes) keeps the row, because deleting a restaurant cascades.
-- Running it again changes nothing.

with base as (
  select
    r.id,
    r.name_ko,
    trim(split_part(r.address, ',', 1)) as street,
    (select count(*) from public.dishes d where d.restaurant_id = r.id and not coalesce(d.typical, false)) as real_dishes,
    (select count(*) from public.dishes d where d.restaurant_id = r.id) as all_dishes
  from public.restaurants r
  where coalesce(trim(r.address), '') <> ''
),
ranked as (
  select
    b.*,
    count(*) over (partition by b.name_ko, b.street) as group_size,
    row_number() over (
      partition by b.name_ko, b.street
      order by b.real_dishes desc, b.all_dishes desc, b.id desc
    ) as keep_rank
  from base b
),
extra as (
  select x.id
  from ranked x
  where x.group_size > 1
    and x.keep_rank > 1
    and not exists (select 1 from public.owners t where t.restaurant_id = x.id)
    and not exists (select 1 from public.reviews t where t.restaurant_id = x.id)
    and not exists (select 1 from public.reservations t where t.restaurant_id = x.id)
    and not exists (select 1 from public.user_favourites t where t.restaurant_id = x.id)
    and not exists (select 1 from public.check_ins t where t.restaurant_id = x.id)
    and not exists (select 1 from public.restaurant_photos t where t.restaurant_id = x.id)
    and not exists (select 1 from public.menu_submissions t where t.restaurant_id = x.id)
    and not exists (select 1 from public.owner_menu_ingredient_changes t where t.restaurant_id = x.id)
    and not exists (
      select 1 from public.owner_restaurant_applications t
      where t.existing_restaurant_id = x.id or t.approved_restaurant_id = x.id
    )
)
delete from public.restaurants r
using extra
where r.id = extra.id;
