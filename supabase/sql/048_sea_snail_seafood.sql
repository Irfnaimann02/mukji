-- #105 follow-up: sea snail (골뱅이) is not on Korea's allergen list, so BHC's
-- 골뱅이무침 was imported without 'seafood' and showed as Safe for vegans.
update public.chain_menu_dishes
   set contains = array_append(contains, 'seafood')
 where chain_id = 'bhc' and name_ko = '골뱅이무침' and not ('seafood' = any(contains));

update public.dishes
   set contains = array_append(contains, 'seafood')
 where name_ko = '골뱅이무침' and not ('seafood' = any(contains));