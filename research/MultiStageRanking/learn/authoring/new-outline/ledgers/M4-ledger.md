OLD 1.4.1: So 0.93 AUC offline does not guarantee a CTR gain online, and an A/B test is required. See 7.7.
NEW A7.1.3: So 0.93 AUC offline does not guarantee a CTR gain online, and an A/B test with real users over 1-2 weeks is required. See 7.7.

OLD 7.7.2: The answer is an A/B test with real users over 1-2 weeks.
NEW A7.1.3: So 0.93 AUC offline does not guarantee a CTR gain online, and an A/B test with real users over 1-2 weeks is required. See 7.7.

OLD 1.4.2: Missing labels (selection bias): the log only has labels for what the old model showed, so a new model's different picks count as misses.
NEW A7.2.2: Missing labels (selection bias): you only have labels for what the old model showed, because the logs record what the previous model served and nothing about what it never surfaced. (The "different picks count as misses" half is the A7.2.2 bullet "Picks that differ from the previous model have no label, so they are counted as misses, so a new model scores lowest where it differs most.")

OLD 7.2.2: You only have labels for what was shown, because the logs record what the previous model served and nothing about what it never surfaced.
NEW A7.2.2: Missing labels (selection bias): you only have labels for what the old model showed, because the logs record what the previous model served and nothing about what it never surfaced.

OLD 1.4.2: Model A copies the old ordering: nDCG 0.75 offline, -2% CTR online. Model B: 0.68 offline, +3% online.
NEW A7.2.2: kept verbatim, still a sub-bullet, but its parent is now "The offline number measures how closely the new model matches the old one, which is a different quantity from how good it is."

OLD 1.4.2: More rows do not help, because the error is a bias, not noise. See 7.7.1.
NEW A7.2.2: More data does not help, because every row comes from one side of the same decision, so the error is a bias, not noise. See 7.7.1. (moved from sub-bullet to top-level bullet)

OLD 7.2.2: More data does not help, because every row comes from one side of the same decision.
NEW A7.2.2: More data does not help, because every row comes from one side of the same decision, so the error is a bias, not noise. See 7.7.1.

OLD 1.4.2: The same pattern: web search (page 2), ads (auction losers), credit scoring (rejected applicants).
NEW A7.2.3: The same problem appears wherever an earlier policy selected what gets observed: page 2+ of web search, ads that lost the auction, rejected loan applicants in credit scoring, screened-out job candidates, blocked spam, treatments not tried. (moved from sub-bullet to top-level bullet)

OLD 7.2.3: The same problem appears wherever an earlier policy selected what gets observed: page 2+ of web search, ads that lost the auction, rejected loan applicants, screened-out job candidates, blocked spam, treatments not tried.
NEW A7.2.3: The same problem appears wherever an earlier policy selected what gets observed: page 2+ of web search, ads that lost the auction, rejected loan applicants in credit scoring, screened-out job candidates, blocked spam, treatments not tried.

OLD 7.3.2: Recall@K is the fraction of all relevant items returned in the top K.
NEW A7.3.2: Recall@K is the fraction of all relevant items returned in the top K; retrieval is measured by it, with K = 100 here.

OLD 4.10.1: Retrieval is measured by recall@K: the share of relevant items that appear in the top-K candidates (K = 100 here).
NEW A7.3.2: Recall@K is the fraction of all relevant items returned in the top K; retrieval is measured by it, with K = 100 here.

OLD 7.3.2: Typical figures are warm 75%, regular 65%, new 45%, overall 65%, which is population-weighted and not the mean of the rows (61.7%).
NEW A7.3.2: Typical blended recall by segment is about warm 75%, regular 65%, new 45%, overall 65%, which is population-weighted and not the mean of the rows (61.7%).

OLD 4.10.1: Blended recall by segment is about 75% warm, 65% regular, 45% new, and about 65% overall.
NEW A7.3.2: Typical blended recall by segment is about warm 75%, regular 65%, new 45%, overall 65%, which is population-weighted and not the mean of the rows (61.7%).

OLD 4.10.1: Overall recall is a traffic-weighted average, so a broken small segment can hide: 90% / 66% / 10% also gives 65% overall.
NEW A7.3.2: held by two kept bullets: "Always report recall by user segment, because an overall number is a traffic-weighted average (segment table: see 4, core 6.4)." and "An overall number hides a broken segment: at about 20% warm / 70% regular / 10% new traffic, both 75/65/45 and 90/66/10 report about 65% overall, and the second has a broken cold-start path."

OLD 4.10.1: A real gain in a small segment looks like noise: lifting new users from 45% to 65% moves overall recall by only 2 points.
NEW A7.3.2: held by the kept bullet "WEAK A gain in a small segment reads as noise: lifting new-user recall 45% -> 65% moves overall recall by 0.10 x 20 = 2 points, inside week-to-week variation."

OLD 7.3.2: Report "65% overall; 75 / 65 / 45 for warm / regular / new", because a bare 75% can be the warm figure quoted as if it were overall.
NEW A7.3.2: Report "65% overall; 75 / 65 / 45 for warm / regular / new", not "recall is 65%", because a bare 75% can be the warm figure quoted as if it were overall.

OLD 4.10.1: So report "65% overall; 75 / 65 / 45 for warm / regular / new", not "recall is 65%".
NEW A7.3.2: Report "65% overall; 75 / 65 / 45 for warm / regular / new", not "recall is 65%", because a bare 75% can be the warm figure quoted as if it were overall.

OLD 4.10.1: An average can never exceed the best segment.
NEW A7.3.2: held by the kept bullet "An overall figure can never exceed its best segment."

