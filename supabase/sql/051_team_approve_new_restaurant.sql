-- 051: the team can approve a brand-new restaurant by creating it on the map.
-- Before, a "new restaurant" application (SQL 040/043) could only be approved by linking it
-- to a place already in our list, so a shop that opened recently (not in the licence data)
-- could never be approved, only rejected.
--
-- team_approve_new_restaurant: team only. Takes the map position and food type the team
-- checked (the application has no coordinates), creates the restaurant from the owner's
-- application (names, category, address, phone, description), then approves the application
-- with the existing team_review_owner_application (043), which links the owner.
-- Refuses if a place with the same Korean name already sits at the same street address,
-- so the team links that one instead of making a duplicate (see 050).
-- The owner can fine-tune the position later in Restaurant settings (039).

create or replace function public.team_approve_new_restaurant(
  p_application_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_food_type text,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_app public.owner_restaurant_applications%rowtype;
  v_name_ko text;
  v_street text;
  v_id text;
  v_result jsonb;
begin
  if not public.is_team_member() then
    raise exception 'team_only' using errcode = '42501';
  end if;

  select * into v_app
  from public.owner_restaurant_applications
  where id = p_application_id and status in ('submitted', 'under_review')
  for update;
  if not found then
    raise exception 'application_not_pending';
  end if;
  if v_app.application_type <> 'new' then
    raise exception 'not_new_application';
  end if;

  -- South Korea, roughly; a swapped latitude/longitude falls outside
  if p_lat is null or p_lng is null or p_lat not between 33 and 39 or p_lng not between 124 and 132 then
    raise exception 'location_invalid';
  end if;
  if p_food_type is null or p_food_type not in ('korean', 'chicken', 'noodles', 'cafe', 'halal', 'other') then
    raise exception 'food_type_invalid';
  end if;

  v_name_ko := nullif(trim(coalesce(v_app.restaurant_name_ko, '')), '');
  if v_name_ko is null then
    raise exception 'restaurant_required';
  end if;

  v_street := trim(split_part(coalesce(v_app.address, ''), ',', 1));
  if v_street <> '' and exists (
    select 1 from public.restaurants r
    where r.name_ko = v_name_ko and trim(split_part(r.address, ',', 1)) = v_street
  ) then
    raise exception 'restaurant_exists';
  end if;

  v_id := 'owner-' || replace(gen_random_uuid()::text, '-', '');
  insert into public.restaurants (
    id, name_ko, name_en, food_type, lat, lng, address, phone, category, description,
    status, location_source, sources, bulk_import
  ) values (
    v_id,
    v_name_ko,
    coalesce(nullif(trim(coalesce(v_app.restaurant_name_en, '')), ''), v_name_ko),
    p_food_type,
    p_lat,
    p_lng,
    coalesce(trim(v_app.address), ''),
    coalesce(trim(v_app.phone), ''),
    nullif(trim(coalesce(v_app.category, '')), ''),
    left(coalesce(trim(v_app.description), ''), 2000),
    'approved',
    'own',
    array['owner'],
    false
  );

  -- link the owner and mark the application (and business) approved, exactly as for a picked listing
  v_result := public.team_review_owner_application(p_application_id, true, p_message, v_id);
  -- 043 returns {status, restaurantId}; say it was created here
  return coalesce(v_result, '{}'::jsonb) || jsonb_build_object('created', true);
end;
$$;

revoke all on function public.team_approve_new_restaurant(uuid, double precision, double precision, text, text) from public, anon;
grant execute on function public.team_approve_new_restaurant(uuid, double precision, double precision, text, text) to authenticated;
