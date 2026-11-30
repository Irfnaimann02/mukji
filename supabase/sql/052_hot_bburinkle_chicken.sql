-- 052: BHC 핫뿌링클 (Hot Bburinkle) is a whole fried chicken, but BHC's allergen page only
-- lists the seasoning and batter (우유, 대두, 밀), so the chain import (037) never tagged it
-- 'chicken'. It showed as Safe, and even as Featured, for vegetarians and vegans.
-- Same kind of fix as 048 (sea snail). A scan of every chain dish over ₩8,000 with no
-- meat or seafood tag found only this one. Running it again changes nothing.

update public.chain_menu_dishes
   set contains = array_append(contains, 'chicken')
 where chain_id = 'bhc' and name_ko = '핫뿌링클' and not ('chicken' = any(contains));

update public.dishes
   set contains = array_append(contains, 'chicken')
 where name_ko = '핫뿌링클' and not ('chicken' = any(contains));
