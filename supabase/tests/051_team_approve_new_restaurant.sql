-- Test for 051. Run after 051 is applied. Everything is rolled back at the end.
-- Raises an error at the first check that fails; otherwise prints "051 checks passed".

begin;

do $t$
declare
  v_team uuid := gen_random_uuid();
  v_owner uuid := gen_random_uuid();
  v_biz uuid := gen_random_uuid();
  v_new uuid := gen_random_uuid();
  v_dup uuid := gen_random_uuid();
  v_claim uuid := gen_random_uuid();
  v_any_restaurant text;
  v_result jsonb;
  v_rid text;
  v_row public.restaurants%rowtype;
  v_failed boolean;
  v_name text := '테스트 새 식당 ' || left(gen_random_uuid()::text, 8);
begin
  select id into v_any_restaurant from public.restaurants order by id limit 1;

  -- unique emails, so the test never clashes with a real account
  insert into auth.users (id, email) values
    (v_team, 'team-' || v_team || '@example.test'), (v_owner, 'owner-' || v_owner || '@example.test');
  insert into public.team_members (user_id) values (v_team);

  insert into public.owner_business_applications (id, user_id, applicant_type, applicant_full_name, applicant_phone,
    applicant_email, business_type, business_registration_number, registered_business_name, legal_representative_name,
    business_contact_phone, registered_address, status)
  values (v_biz, v_owner, 'business_owner', 'Test Owner', '01000000000', 'owner-' || v_owner || '@example.test',
    'individual', '1234567890', 'Test Biz', 'Test Owner', '0310000000', '경기도 안산시 상록구 한양대학로 55', 'submitted');
  insert into public.owner_restaurant_applications (id, business_application_id, user_id, application_type,
    restaurant_name_ko, restaurant_name_en, category, address, phone, description, status)
  values (v_new, v_biz, v_owner, 'new', v_name, 'Test New Place', '한식', '경기도 안산시 상록구 한양대학로 55',
    '0310000000', 'new shop', 'submitted');

  -- 1. only the team
  perform set_config('request.jwt.claim.sub', v_owner::text, true);
  begin
    perform public.team_approve_new_restaurant(v_new, 37.2967, 126.836, 'korean');
    v_failed := false;
  exception when others then v_failed := sqlerrm like '%team_only%';
  end;
  if not v_failed then raise exception 'FAIL 1: an owner could create a restaurant'; end if;

  perform set_config('request.jwt.claim.sub', v_team::text, true);

  -- 2. latitude and longitude the wrong way round
  begin
    perform public.team_approve_new_restaurant(v_new, 126.836, 37.2967, 'korean');
    v_failed := false;
  exception when others then v_failed := sqlerrm like '%location_invalid%';
  end;
  if not v_failed then raise exception 'FAIL 2: swapped coordinates were accepted'; end if;

  -- 3. unknown food type
  begin
    perform public.team_approve_new_restaurant(v_new, 37.2967, 126.836, 'pizza');
    v_failed := false;
  exception when others then v_failed := sqlerrm like '%food_type_invalid%';
  end;
  if not v_failed then raise exception 'FAIL 3: an unknown food type was accepted'; end if;

  -- 4. approve: restaurant created, owner linked, both applications approved
  v_result := public.team_approve_new_restaurant(v_new, 37.2967, 126.836, 'korean', 'Welcome');
  v_rid := v_result ->> 'restaurantId';
  if v_rid is null or v_rid not like 'owner-%' or (v_result ->> 'created') <> 'true' then
    raise exception 'FAIL 4a: unexpected result %', v_result;
  end if;
  select * into v_row from public.restaurants where id = v_rid;
  if v_row.name_ko <> v_name or v_row.name_en <> 'Test New Place' or v_row.status <> 'approved'
     or v_row.location_source <> 'own' or v_row.lat <> 37.2967 or v_row.bulk_import then
    raise exception 'FAIL 4b: restaurant row is wrong';
  end if;
  if not exists (select 1 from public.owners where user_id = v_owner and restaurant_id = v_rid and not via_team) then
    raise exception 'FAIL 4c: owner not linked';
  end if;
  if not exists (select 1 from public.owner_restaurant_applications
                 where id = v_new and status = 'approved' and approved_restaurant_id = v_rid and review_message = 'Welcome') then
    raise exception 'FAIL 4d: application not approved';
  end if;
  if not exists (select 1 from public.owner_business_applications where id = v_biz and status = 'approved') then
    raise exception 'FAIL 4e: business not approved';
  end if;

  -- 5. cannot be approved twice
  begin
    perform public.team_approve_new_restaurant(v_new, 37.2967, 126.836, 'korean');
    v_failed := false;
  exception when others then v_failed := sqlerrm like '%application_not_pending%';
  end;
  if not v_failed then raise exception 'FAIL 5: approved twice'; end if;

  -- 6. the same name at the same street (another floor) is refused: link it instead
  insert into public.owner_restaurant_applications (id, business_application_id, user_id, application_type,
    restaurant_name_ko, address, status)
  values (v_dup, v_biz, v_owner, 'new', v_name, '경기도 안산시 상록구 한양대학로 55, 2층', 'submitted');
  begin
    perform public.team_approve_new_restaurant(v_dup, 37.2967, 126.836, 'korean');
    v_failed := false;
  exception when others then v_failed := sqlerrm like '%restaurant_exists%';
  end;
  if not v_failed then raise exception 'FAIL 6: duplicate restaurant created'; end if;

  -- 7. a claim is not a "new" application
  insert into public.owner_restaurant_applications (id, business_application_id, user_id, application_type,
    existing_restaurant_id, status)
  values (v_claim, v_biz, v_owner, 'claim', v_any_restaurant, 'submitted');
  begin
    perform public.team_approve_new_restaurant(v_claim, 37.2967, 126.836, 'korean');
    v_failed := false;
  exception when others then v_failed := sqlerrm like '%not_new_application%';
  end;
  if not v_failed then raise exception 'FAIL 7: a claim created a restaurant'; end if;

  -- 8. logged-out users cannot call it
  if has_function_privilege('anon', 'public.team_approve_new_restaurant(uuid,double precision,double precision,text,text)', 'execute') then
    raise exception 'FAIL 8: anon can execute';
  end if;

  raise notice '051 checks passed';
end;
$t$;

rollback;
