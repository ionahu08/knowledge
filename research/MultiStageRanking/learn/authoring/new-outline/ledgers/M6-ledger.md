OLD 8.4.2: Step 2, canary: 1% of traffic for 1 hour. 1% of 10M DAU is 100k users per day, and one hour sees only a fraction of them.
NEW A8.4.3: Step 2, canary on release day: deploy to staging, run smoke tests, then send 1% of traffic for 1 hour and monitor it. 1% of 10M DAU is 100k users per day, and one hour sees only a fraction of them.

OLD 8.4.3: Release day: deploy to staging, run smoke tests, create a 1% canary for 1 hour, monitor it.
NEW A8.4.3: Step 2, canary on release day: deploy to staging, run smoke tests, then send 1% of traffic for 1 hour and monitor it. 1% of 10M DAU is 100k users per day, and one hour sees only a fraction of them.

OLD 8.4.2: Step 4, gradual rollout: 1% -> 10% -> 50% -> 100% over 3 days.
NEW A8.4.3: Step 4, gradual rollout: 1% -> 10% -> 50% -> 100% over 3 days: day 0 1% canary (1 hour monitoring), day 1 10% (24h), day 2 50% (24h), day 3+ 100% if healthy.

OLD 7.10.4: Gradual rollout: day 0 1% canary (1 hour monitoring), day 1 10% (24h), day 2 50% (24h), day 3+ 100% if healthy.
NEW A8.4.3: Step 4, gradual rollout: 1% -> 10% -> 50% -> 100% over 3 days: day 0 1% canary (1 hour monitoring), day 1 10% (24h), day 2 50% (24h), day 3+ 100% if healthy.

OLD 5.6.4: Production: alert above 120ms, monitor CTR, watch time and engagement, retrain the ranker weekly (section 8), keep a rollback plan.
NEW A8.4.4: Ongoing in production: alert above 120ms, monitor CTR, watch time and engagement, keep a rollback plan, and run weekly ranking retraining (section 8), quarterly blend tuning and data-drift monitoring (see 8, core 6.6; 5, core 4.3; 9, core 7.2).

OLD 7.10.4: Ongoing: weekly ranking retraining, quarterly blend tuning and data-drift monitoring (see 8, core 6.6; 5, core 4.3; 9, core 7.2).
NEW A8.4.4: Ongoing in production: alert above 120ms, monitor CTR, watch time and engagement, keep a rollback plan, and run weekly ranking retraining (section 8), quarterly blend tuning and data-drift monitoring (see 8, core 6.6; 5, core 4.3; 9, core 7.2).

OLD 8.5.1: Retrieval retrains every 6-12 hours, because fresh clicks give a quick signal and capture trends. The risk is overfitting to noise.
NEW A8.5.1: Retrieval retrains online every 6-12 hours, because fresh clicks give a quick signal and capture trends; the risk is overfitting to noise. It also retrains offline weekly for complete labels.

OLD 4.5.7: Retrieval retrains online every 6-12 hours for fresh clicks, and offline weekly for complete labels.
NEW A8.5.1: Retrieval retrains online every 6-12 hours, because fresh clicks give a quick signal and capture trends; the risk is overfitting to noise. It also retrains offline weekly for complete labels.

OLD 8.5.1: Re-ranking parameters (diversity weights) change quarterly, and this is config only, with no retraining.
NEW A8.5.1: Re-ranking parameters (diversity weights) change quarterly, and this is config only, with no retraining. See 5 and 6.

OLD 4.5.7: Ranking retrains weekly and re-ranking changes config only: See 5 and 6.
NEW A8.5.1: content already in "Ranking retrains weekly, because it needs complete labels ..." and "Re-ranking parameters (diversity weights) change quarterly, and this is config only, with no retraining. See 5 and 6." (the See reference moved to the re-ranking bullet)

OLD 8.5.2: Online retrain: every 6-12 hours, latest batch of logs, clicks only. It buys freshness (viral videos, new trends) and costs drift toward clickbait.
NEW A8.5.2: Online retrain: every 6-12 hours, latest batch of logs, clicks only (about 5 minutes of label wait). It buys freshness (viral videos, new trends, creator momentum) and costs drift toward clickbait.

OLD 3.2.5: Online runs use clicks only (about 5 minutes of label wait), because they buy freshness: viral videos and creator momentum.
NEW A8.5.2: Online retrain: every 6-12 hours, latest batch of logs, clicks only (about 5 minutes of label wait). It buys freshness (viral videos, new trends, creator momentum) and costs drift toward clickbait.

OLD 8.5.2: "Online training" here means a frequent batch retrain. No request waits on it, and the model is not updated per event.
NEW A8.5.2: "Online training" here means a frequent batch retrain on the latest logs. No request waits on it, and the model is not updated per event.

OLD 3.2.5: Online training here means batch retraining every 6-12 hours on the latest logs; the model is not updated per event and no request waits on it.
NEW A8.5.2: "Online training" here means a frequent batch retrain on the latest logs. No request waits on it, and the model is not updated per event. (The 6-12 hours is in the "Online retrain: every 6-12 hours ..." bullet just above it.)

OLD 4.5.7: "Online training" here means a frequent batch job, not per-event updates, and no request waits on it.
NEW A8.5.2: "Online training" here means a frequent batch retrain on the latest logs. No request waits on it, and the model is not updated per event.

OLD 8.5.2: Offline retrain: weekly, a full window after waiting about 24h for labels, with click, watch>30s and engagement. It buys quality and costs missing everything between runs.
NEW A8.5.2: Offline retrain: weekly, a full window after waiting about 24h for complete labels, with click, watch time (watch>30s) and engagement. It buys quality and costs missing everything between runs.

OLD 3.2.5: Offline runs are weekly, wait about 24 hours for complete labels, and train on click, watch time and engagement.
NEW A8.5.2: Offline retrain: weekly, a full window after waiting about 24h for complete labels, with click, watch time (watch>30s) and engagement. It buys quality and costs missing everything between runs.

OLD 8.5.2: The online run fixes staleness and the offline run fixes incompleteness, and neither fixes the other's problem.
NEW A8.5.2: The online run fixes staleness and the offline run fixes incomplete labels; neither fixes the other's problem, so both run.

OLD 4.5.7: Online retraining fixes staleness and offline retraining fixes incomplete labels; neither fixes the other's problem, so both run.
NEW A8.5.2: The online run fixes staleness and the offline run fixes incomplete labels; neither fixes the other's problem, so both run.

OLD 8.5.2: Online alone drifts toward clickbait, and running it more often makes this worse, because the cause is click-only labels, not staleness.
NEW A8.5.2: split over two bullets: "Online alone drifts toward clickbait, because nothing in click labels penalizes people leaving; the weekly offline run corrects it." and "Running the online retrain more often does not fix clickbait drift and makes it worse, because the drift comes from click-only labels, not from staleness."

OLD 4.5.7: Running the online retrain more often does not fix clickbait drift, because the drift comes from click-only labels, not from staleness.
NEW A8.5.2: Running the online retrain more often does not fix clickbait drift and makes it worse, because the drift comes from click-only labels, not from staleness.

OLD 8.5.2: Offline alone cannot see a video that went viral on Tuesday.
NEW A8.5.2: Offline alone misses trends, because a video viral on Tuesday is invisible to a model last trained on Sunday. (3.2.5 bullet, kept verbatim)

OLD 8.5.3: Re-embedding the catalog and rebuilding the index (about 1 hour) ship with every retrain, so one cycle takes about 3 hours (collect, train, rebuild, deploy); the 6-12 hour cadence is a choice above that minimum.
NEW A8.5.3: FIXED(R02 #10) Re-embedding the catalog and rebuilding the index ship with every retrain, so one cycle (collect, train, rebuild, deploy) takes about 3 hours in this timeline; the 6-12 hour cadence is a choice above that minimum. The rebuild does not by itself force 6 hours, as R02 #10 first said. (The "about 1 hour" is in the bullet above: "Each rebuild takes about 1 hour (re-embed the catalog, rebuild the index); ...")

OLD 4.5.7: FIXED(R02 #10) The rebuild ships with every retrain, so one cycle (training, rebuild, deploy) takes about 3 hours in this timeline; the 6-12 hour cadence is a choice above that minimum. The rebuild does not by itself force 6 hours, as R02 #10 first said.
NEW A8.5.3: FIXED(R02 #10) Re-embedding the catalog and rebuilding the index ship with every retrain, so one cycle (collect, train, rebuild, deploy) takes about 3 hours in this timeline; the 6-12 hour cadence is a choice above that minimum. The rebuild does not by itself force 6 hours, as R02 #10 first said.

