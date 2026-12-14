# Part C: claims that core does not hold yet

The Part C pages (C1 to C4) are interview designs. Most of what they teach comes from core, and each
topic's Source line names the core module. Some claims are general practice that core does not hold
yet. Each one is marked "general practice, not yet in core" in its topic's Source line, and it is listed
here. A number in these claims is an assumption of the page's scene or an illustration, and the page
says so. No claim names what a company runs internally.

When core gains one of these claims, cite core in that topic's Source line and delete the row here.
Listed 2026-12-11.

## C1 Interview design: ads recommendation (20)

C1 was renumbered on 2026-12-12, when its Baseline branch was removed, and its Problem navigation was
reorganized the same day. On 2026-12-13 its data branch was split into Training data and labels
(C1.3) and Features (C1.4). `tree-moves.md` maps the old numbers to the new ones.

| Topic | Claim |
|---|---|
| C1.1 | the 45-minute time plan for the session: 0-5 clarify; 5-20 one pass, end to end, through the topics marked "In every answer"; 20-38 deep dives; 38-45 evaluation, rollout and rollback |
| C1.2.1, C1.6.1 | revenue per user per day as the primary metric (core A7.8 names revenue as a business metric, not per user per day) |
| C1.2.1 | advertisers who pay more per conversion than their bid per conversion (target CPA), or cannot spend their budget, spend less later |
| C1.2.1 | the names CPC, target CPA and CPM, given once in a names note; the page itself says bid per click, bid per conversion and bid per 1,000 impressions (core says "per click", "target CPA" and "per impression") |
| C1.2.1 | who loses money on a wrong prediction under each billed event (core A1.2 has the platform bid per impression for target CPA) |
| C1.2.4, C1.2.6 | ad formats (image and short-video ads with a headline) and a spacing rule for several ad slots |
| C1.2.5 | the ad path runs in parallel with the organic feed, with its own budget of about 160ms (50 / 100 / 10ms, assumed) |
| C1.2.6, C1.4.2 | a frequency cap on every ad, applied as an eligibility rule that reads a per-user count of the ad's impressions today (core A1.2 has a cap only for reach campaigns priced per impression) |
| C1.2.6 | ads for housing, jobs and credit may not be targeted by protected attributes such as age or gender, with the rules set by each market |
| C1.3.1 | logging the auction fields (bid, bid type, eCPM, price) for auction replay |
| C1.3.7 | serving passes the reserved ad slot's real position as the position feature |
| C1.4.1 | campaign and advertiser feature groups |
| C1.4.1, C1.4.2 | frequency features: times the user saw this ad in 7 days, time since the user last saw it |
| C1.4.2, C1.4.6 | smoothing a new ad's rate toward the advertiser's rate (core A3.1 already allows a per-category prior) |
| C1.5.4 | InterFormer as an upgrade of the ranker (core A3.4 has InterFormer only as a fusion design, marked "check against the paper") |
| C1.6.2 | split each campaign's budget between the A/B arms by traffic share |
| C1.6.2, C1.7.2 | each arm paces its own share of the budget |
| C1.6.3 | spend-rate monitoring |
| C1.6.3 | a bid multiplier entered as 10 instead of 1.0 (illustrative) |
| C1.2.2, C1.7.3 | a user-value term in the auction score: eCPM plus an exchange rate times a predicted user value |

## C2 Interview design: short-video recommendation (4)

C2 was renumbered on 2026-12-12, when its Baseline branch was removed, and again on 2026-12-13, when it
took C1's frame; `tree-moves.md` maps the old numbers to the new ones.

| Topic | Claim |
|---|---|
| C2.1 | the 45-minute time plan for the session: 0-5 clarify; 5-20 one pass, end to end, through the topics marked "In every answer"; 20-38 deep dives; 38-45 evaluation, rollout and rollback |
| C2.2.2 | a full-screen autoplay feed has no click, so the first label becomes a skip or a short-watch threshold chosen by the product team |
| C2.4.5 | a pretrained audio encoder gives one vector per clip for music and sound (core A3.5 covers text, images and video frames) |
| C2.6.2 | the A/B engagement rate (3.2%, core A7.8) and the label rate (0.34% of impressions, core A1.2 and A5.4) are different metrics, so 3.2% is compared across arms only |

## C3 Interview design: nearby places (29)

C3 was renumbered on 2026-12-12, when its Baseline branch was removed, and again on 2026-12-13, when it
took C1's frame; `tree-moves.md` maps the old numbers to the new ones.

Core A6.8 (location-based recommendation) holds the base of this page: geohash and S2 cells, the radius,
distance in the score, place features, visit labels with consent, and coarse location. Core A7.9 holds
randomizing by geography and switchback tests. The claims below are the ones core lacks.

| Topic | Claim |
|---|---|
| C3.1 | the 45-minute time plan for the session: the clarifying questions to minute 5, one pass through the topics marked "In every answer" to minute 20, then deep dives, then evaluation and the launch; in the pass, one sentence each on closed places and location privacy |
| C3.2.1, C3.3.4 | "Going now, or planning a later visit?" as a clarifying question; planning mode uses a chosen area and time in place of the live location and "open now" |
| C3.3.1 | a cell size near the radius keeps both costs small: few cell reads, and few places read and then dropped; S2 offers cells of several sizes |
| C3.3.2 | the radius starts from a value set by the travel mode, doubles until enough eligible places pass the filters, and stops at a cap (1 km and 8 km starts, a target of 50, caps of 4 km and 32 km, assumed) |
| C3.3.2 | a place's rank within its own area, and distance divided by the start radius, as features that work in dense and sparse areas |
| C3.3.3 | travel time from a routing service is closer to what the user experiences than straight-line distance; it costs more, so it is computed only for the top few dozen places |
| C3.3.3 | the decay curve 1 / (1 + distance / 1 km) (an assumed example) |
| C3.3.4 | "open at arrival": in "now" mode a place must be open at now plus the travel time |
| C3.3.4 | hour and day features use the place's local time zone; a server-time hour shifts every hour feature |
| C3.3.4 | opening hours are a weekly schedule plus dated exceptions; unknown hours are not treated as open |
| C3.4.3 | visit detection: the phone stays within some distance of the place for a minimum time; both thresholds are tuned on visits that users confirm |
| C3.4.3 | a visit is credited to an impression of that place within a window before it (24 hours, assumed) |
| C3.4.3 | noise in visit labels: location error among tall buildings, places that share a building, people who wait next to a place |
| C3.4.3 | users who allow background location may differ from the others, so the visit head's calibration is checked per segment |
| C3.4.4 | place-table leaks: ratings, review counts or "closed" flags read from today's table |
| C3.4.4, C3.7.1 | before a launch in new markets, test on whole cities left out of training |
| C3.4.7 | three consent levels (none; precise while the app is open; background) and what each allows |
| C3.4.7 | home and work areas are sensitive: stored as coarse cells, and only for users who consent |
| C3.4.7 | one model with a "precise location off" flag, or a separate model on coarse inputs, and when each fits |
| C3.5.1 | weather as a context feature where available, with a missing flag elsewhere |
| C3.5.4 | photo vectors and review vectors are averaged per place, separately |
| C3.5.5 | signals that a place changed: owner updates, user reports, activity that falls to zero against its usual level; confirm before removing a place |
| C3.5.5 | a place that moves keeps its ID vector and history; its cell, coordinates and area features change |
| C3.5.7 | place examples of training-serving skew: km in training and miles at serving, server hour against local hour, travel time recomputed on a new road map |
| C3.6.1 | negatives from the same area: batches built from one region, or random places from the user's area |
| C3.6.2 | rows without background consent have no visit label, so they add no visit loss |
| C3.7.2 | crowding at places as a source of interference between the arms of an A/B test |
| C3.7.3 | the canary and the ramp go region by region, starting with regions that differ in density, time zone and language |
| C3.7.3 | catalog data such as opening hours needs its own rollback; a model rollback does not undo it |

## C4 Interview design: ranking for value (16)

C4 was renumbered on 2026-12-12, when its Baseline branch was removed, and again on 2026-12-13, when it
took C1's frame; `tree-moves.md` maps the old numbers to the new ones.

| Topic | Claim |
|---|---|
| C4.1 | the 45-minute time plan for the session: 0-5 clarify; 5-20 one pass, end to end, through the topics marked "In every answer"; 20-38 deep dives chosen with the interviewer; 38-45 evaluation and launch |
| C4.2.1 | keeping the advertiser's goal (purchases, clicks, reach) apart from the billed event |
| C4.2.1 | the names CPC, target CPA and CPM, given once in a names note; the page itself says bid per click, bid per purchase and bid per 1,000 impressions (core A1.2 names target CPA only) |
| C4.2.6 | purchases reported by the advertiser when they happen off the app |
| C4.3.1 (also C4.2.1, C4.3.2, C4.3.4, C4.3.5, C4.4.2, C4.5.1, C4.6.1, C4.7.1, C4.7.4) | the 7-day attribution window and the 60% one-day share, both assumptions of the page |
| C4.3.2 | attribution rules such as the last click, and the window length as a business choice |
| C4.4.1 | an advertiser feature group (advertiser ID, account age, past CVR) |
| C4.2.2, C4.5.1 | a hide-probability term in the ad score, its exchange rate, and its effect on the price |
| C4.5.2 | the proportional throttling update and the 8% hourly traffic share (illustrative) |
| C4.5.3 | target ROAS, the order-value head and its log bias, and the bid products beyond target CPA (target CPA itself is in core A1.2) |
| C4.6.4 | a value-based second retrieval source, merged by quota |
| C4.2.1, C4.7.2 | advertiser cost per purchase as a goal metric and as a launch metric |
| C4.7.2 | advertisers lowering bids or stopping campaigns after paying more per purchase |
| C4.7.3 | budget-split A/B tests, and the $800 spend under the old ranker (an assumption); the direction of the bias is cited to core A7.9 |
| C4.7.4 | prices computed in shadow mode |
| C4.7.4 | the 1-day early pCVR alarm: an expected ratio of 1.67 from the assumed 60% one-day share |
