-- More diets for everyone: vegetarian, pescatarian, no beef (e.g. Hindu).
-- Same values as Diet in mobile/src/data/types.ts. Reviews keep their 3 tags (019).
alter table public.user_profiles drop constraint if exists user_profiles_diets_check;
alter table public.user_profiles add constraint user_profiles_diets_check
  check (diets <@ array['halal', 'vegan', 'no_pork', 'vegetarian', 'pescatarian', 'no_beef']::text[]);