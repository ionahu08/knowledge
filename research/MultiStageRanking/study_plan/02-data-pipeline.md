# Module 2: Data Pipeline & Feature Engineering

**Duration:** 3-4 hours  
**Prerequisite:** Module 01 (understand the problem)  
**Next module:** 03-fundamentals-neural-networks.md  

---

## Learning Objectives

By the end of this module, you will:
- Explain what each of the 300 features represents and why it matters
- Understand feature engineering trade-offs (one-hot vs embedding, raw vs transformed)
- Know labeling strategies and why they differ per stage
- Understand temporal data split and why it prevents leakage

---

## Part 1: Raw Data Overview

### Short-Video Platform Dataset

**Source:** Sampled interactions from a real short-video platform (similar to YouTube Shorts, TikTok)

**What's in the data?**
- **Users:** 500M total users (100M+ in training set)
- **Creators:** 50M content creators
- **Videos:** 3B available videos (catalog continuously growing)
- **Interactions:** 100M+ user-video interactions (user views a video)

**What's an "interaction"?**
One row = one user watched one video. For example:
- User 42 watched video 999 for 15 seconds, then clicked Like
- User 99 watched video 101 for 30 seconds, didn't like or comment

**Raw features available:**
- User information: demographics, account history, past engagement
- Video information: category, creator profile, content embeddings, popularity
- Interaction information: click (yes/no), watch duration, engagement type

**Raw amount:** Typically 50-100 raw columns, but only some are useful

**After feature engineering:** ~300 useful features

---

## Part 2: Feature Taxonomy (The 300 Features)

### Category 1: User Features (~55 total)

#### Demographics (5 features)
- Age (or age bucket)
- Gender
- Country
- Device type (smartphone, tablet, PC)
- Device price tier (budget, mid-range, flagship)

**Why these matter:**
- Young users prefer trending creators; older users prefer specific categories
- Gender preferences correlate with content type
- Mobile users have different engagement patterns than desktop
- Device quality affects video playback quality (better device = longer watch)

#### Account Status (10 features)
- Total followers (how influential this user is)
- Total following (how many creators they subscribe to)
- Total views received (if this user is also a creator)
- Total clicks on any video
- Total comments posted
- Total likes given
- Account age (when did user join)
- Verification status (is user a verified creator)
- Total shares given
- Account level/badge

**Why these matter:**
- Users with many followers might recommend to their followers (influencers)
- Users with many followings might prefer watching their subscribed creators first
- Users who actively engage (like, comment, gift) might have higher quality taste
- Account age: older accounts might have more stable preferences

#### Long-Term Preferences (~15 features)
- Favorite categories (computed from past watching history)
  - % of time spent in category X
  - # of distinct creators watched in category X
- Favorite creator types (e.g., music creators, gaming creators)
- Average watch duration per video (does this user binge or skim?)
- Engagement rate (how often user likes/comments per watch)
- Preferred video duration (short clips vs long-form content)
- Follow/unfollow ratio (loyal to creators or keeps switching)

**Why these matter:**
- Capture stable user interests (I like music, gaming, etc.)
- Distinguish content bingers from skimmers
- Predict category affinity (show more of what user already likes)

#### Short-Term Preferences (~15 features)
- CTR in last 15 minutes (is user active right now?)
- CTR in last 1 hour
- CTR in last 1 day
- CTR in last 7 days
- Watch time in each window
- Like rate in each window
- Comment rate in each window
- Is user online right now? (current session active)
- Recency of last engagement (minutes ago)

**Why these matter:**
- Capture user mood/current activity (maybe taking a break, working, etc.)
- Recency matters: what user liked 10 mins ago is different from yesterday
- Active users right now are more likely to engage
- Distinguish bursty engagement from steady engagement

#### Other User Context (~5 features)
- Location (country, city if available)
- Time zone
- Current time features (hour of day, day of week)
- Network speed (WiFi or mobile data)

**Why these matter:**
- Different regions have different creator preferences
- Time of day affects engagement (lunch break recommendations differ from evening)
- WiFi users can watch longer videos; mobile might prefer short clips
- Timezone helps with content freshness (new creators uploading in your timezone)

---

### Category 2: Item Features (~250 total - the bulk)

#### Video Metadata (10 features)
- Content type (music, gaming, cooking, vlog, comedy, etc.)
- Category (music, gaming, cooking, talk show, etc.)
- Title (text, will be encoded separately)
- Upload time (when this video was published)
- Video duration (length of the video)
- Predicted engagement potential (freshness score for new videos)
- Video quality (HD, 4K, low-res based on bitrate)
- Maturity rating (G, PG, PG-13, R-rated content flags)
- Content moderation status (approved, flagged, etc.)

**Why these matter:**
- Category is the strongest signal (user watches category X → show category X)
- Content age matters (fresh videos might have better engagement; evergreen videos might have consistent views)
- Title helps with semantic matching (search for keywords)
- Video quality affects watch experience (bad quality = drop-off)

#### Creator Profile (~30 features)
- Creator follower count
- Creator following count
- Creator total views (cumulative)
- Creator total uploads (how many videos they've published)
- Creator average watch duration per video
- Creator verification status
- Creator is celebrity / official (verified badge)
- Creator trending score (recently popular)
- Creator category specialization (% of videos in each category)
- Creator upload frequency (how often they post)
- Creator average views per video
- Creator growth rate (followers gained last month)
- Creator engagement rate (comments/likes per view)
- Creator retention rate (% of viewers who return)

**Why these matter:**
- Followers = quality signal (popular creators have better content)
- Creator specialization: show music creators to music fans, gaming creators to gaming fans
- Creator trends: if creator was hot last week, they're probably hot this week
- Creator engagement: some creators have more loyal fans

#### Popularity Signals (Temporal) (~20 features)
- Total view count (all-time views)
- View count last 24 hours
- View count last 7 days
- Like count (total)
- Comment count (total)
- Share count
- View momentum (views in last 1 day vs 7 days vs 30 days)
- Like momentum
- Comment momentum
- Trend detection: viral (exponential growth) vs steady (linear growth) vs declining
- Engagement rate (likes per view)
- Comment rate (comments per view)
- Share rate (shares per view)
- Average watch completion rate (% of viewers watching to end)
- Click-through rate (of impressions shown, how many clicked)

**Why these matter:**
- Historical view count = popularity signal (popular content tends to stay popular)
- Momentum = trending (exponential growth means viral, declining means losing interest)
- Engagement rates distinguish high-quality content (lots of engagement per view) from low-quality (few engagements)
- Watch completion = viewer satisfaction (people watch to end if they like content)

#### Multimodal Features (180 features)
- **CLIP image embeddings (128 dims):**
  - The video thumbnail/cover image encoded by CLIP-vision
  - Captures visual content (bright/dark, people/objects, etc.)
  - Why: humans judge videos by thumbnail first
  
- **CLIP text embeddings (128 dims):**
  - The video title encoded by CLIP-text
  - Captures semantic meaning of title
  - Why: "Gaming Highlights" different from "Cooking Tutorial" even if both use words
  
- **Combined (180 = 128 + 52 features):**
  - Text features: # of words, word frequency, keyword presence (e.g., "giveaway", "exclusive", "live")
  - Image features: color histograms, brightness, contrast, face detection (if detectable)
  - Brand/entity detection: recognized celebrities, brands mentioned in title

**Why multimodal matters:**
- Thumbnails are strong visual signal (professional thumbnail = professional video)
- Title semantics matter (encoded in CLIP embeddings)
- Keywords signal urgency or newsworthiness ("EXCLUSIVE", "GIVEAWAY", "VIRAL")
- Presence of faces in thumbnail increases engagement

---

### Category 3: Interaction Features (aggregate)

Each interaction has these signals:
- **is_click:** 1 if user clicked to view, 0 otherwise (binary)
- **watch_duration:** seconds watched (continuous)
- **is_like:** 1 if user liked, 0 otherwise (binary)
- **is_comment:** 1 if user commented, 0 otherwise (binary)
- **is_gift:** 1 if user sent gift, 0 otherwise (binary)
- **engagement_type:** categorical (none, comment, like, gift - what was the strongest engagement)

These become labels for training (studied in Part 5).

---

### Category 4: Temporal & Contextual Features (~15)

- **Time features:**
  - Hour of day (0-23): engagement pattern varies by time
  - Day of week (0-6): weekends different from weekdays
  - Is weekend flag: binary
  - Time of year: week of year (1-52)

- **Device features:**
  - User device type
  - User device OS (iOS, Android, Windows)
  - Creator device type (upload device, e.g., iPhone, Android, camera)

- **Network features:**
  - User network type (WiFi, 4G, 5G, 2G)
  - Network latency estimate
  - Bandwidth available

**Why these matter:**
- Time of day: breakfast time = different mood than 3am
- Weekends: more time to engage with videos
- Device: mobile users watch differently than desktop
- Network: poor connection = higher dropout rate

---

## Part 3: Feature Engineering

### Challenge: Raw Features → Usable Features

Raw data has problems:
- **Sparse:** Some features have 1M+ unique values (video IDs, creator IDs, keywords)
- **Different scales:** Follower counts range 0-1M; engagement rates range 0-1
- **Missing values:** Some videos have no comments yet; some users have no watch history
- **High cardinality:** Video ID has 3B possible values (can't one-hot encode)

**Solution:** Feature engineering transforms raw features into neural network inputs.

---

### Type 1: Categorical Features (30+ features)

#### Problem with One-Hot Encoding
```
user_country: ['USA', 'China', 'India', ..., 50 countries]

One-hot encoding:
USA    = [1, 0, 0, 0, ...]  # 50 dimensions
China  = [0, 1, 0, 0, ...]
```

**Problem:** High-cardinality categories (video_id with 3B values) blow up dimensionality.

#### Solution: Learnable Embeddings

```
video_id: 2999999999

Embedding lookup:
embedding_table = nn.Embedding(3000000000, embedding_dim=64)  # 3B videos
video_embedding = embedding_table[video_id]  # Returns [0.1, 0.5, -0.2, ..., 0.4] (64 dims)
```

**Why this works:**
- Maps high-cardinality IDs to dense low-dimensional vectors
- Dimensions learned from data (during training)
- Similar videos end up with similar embeddings
- Much more efficient than one-hot (64 dims vs 3B dims)

**Embedding dimension formula (from your system):**
```
embedding_dim = min(64, max(4, cardinality // 2))
```

**Interpretation:**
- Low cardinality (10 values): embedding_dim = max(4, 5) = 5 dims
- Medium cardinality (100 values): embedding_dim = max(4, 50) = 50 dims
- High cardinality (1M values): embedding_dim = min(64, 500k) = 64 dims (capped)

**Why this formula?**
- `cardinality // 2`: Rule of thumb (more categories = bigger embeddings)
- `max(4, ...)`: At least 4 dims (need some expressiveness)
- `min(64, ...)`: Cap at 64 (diminishing returns, memory efficiency)

**Rule of thumb justification:**
- For 100 values: 50 dims is enough to distinguish them
- For 1M values: 500k dims would be overkill; 64 dims captures most information with regularization effect

**After embedding, concatenate all categorical embeddings:**
- User category embeddings (age, gender, country, device): concat → 100 dims
- Room category embeddings (category, live_type, region): concat → 150 dims
- Total categorical features in input: 250+ dims

---

### Type 2: Numeric Features (100+ features)

#### Problem: Unbounded Ranges
```
follower_count: ranges from 0 to 1,000,000
watch_duration: ranges from 1 to 3600 seconds
engagement_rate: ranges from 0 to 1

Neural networks prefer inputs in [-1, 1] or [0, 1] range
(prevents exploding activations, helps gradient flow)
```

#### Solution 1: Standardization (Z-score normalization)
```
x_normalized = (x - mean) / std_dev

Example:
follower_count mean=10,000, std=5,000
follower_count=15,000 → (15,000 - 10,000) / 5,000 = 1.0
follower_count=5,000 → (5,000 - 10,000) / 5,000 = -1.0
```

**When to use:** For normally distributed features

**Pros:** Preserves zero-mean, unit-variance properties

**Cons:** Outliers can cause issues (one 1M follower account makes std huge)

#### Solution 2: Log Transformation
```
x_log = log(x + 1)

Example:
watch_duration=1 → log(2) ≈ 0.69
watch_duration=100 → log(101) ≈ 4.6
watch_duration=10000 → log(10001) ≈ 9.2
```

**When to use:** For skewed features with outliers (followers, duration, counts)

**Why +1?** Avoid log(0) = undefined

**Pros:** Compresses large values, reduces outlier impact

**Cons:** Loses interpretability

#### Solution 3: Bucketization (Discretization)
```
age: [18-25, 26-35, 36-50, 50+]  # Buckets
    ↓ one-hot encode each bucket
    ↓ learn embeddings per bucket

watch_duration: [0-30s, 30-60s, 1-5min, 5-30min, 30min+]
```

**When to use:** When relationship is non-linear or multi-modal

**Pros:** Captures non-linear relationships (maybe watch>5min is threshold for satisfaction)

**Cons:** Loses fine-grained information

#### Your system's approach:
```
Numeric features:
├─ Standardization (if normally distributed)
├─ Log transform (for skewed features like follower counts)
├─ Bucketize + embed (for features with non-linear relationships)
└─ Raw + standardization (simple numeric features)
```

**After transformation, concatenate all numeric features:**
- Standardized: 50 dims
- Log-transformed: 30 dims
- Bucketed + embedded: 20 dims
- Total numeric in input: 100+ dims

---

### Type 3: Text Features (Studied in Multimodal)

#### Raw Title: "🎮 Competitive Gaming Tournament - Grand Finals 🏆"

**Step 1: Preprocess**
```
Lowercase, remove special chars, tokenize:
→ ['competitive', 'gaming', 'tournament', 'grand', 'finals']
```

**Step 2: Encode with CLIP-text encoder**
```
CLIP.text_encode(title) → 128-dim embedding
Captures semantic meaning: "gaming", "tournament", "competition" concepts
```

**Step 3: Additional features**
```
# of words: 5
keyword detection: {'gaming': 1, 'tournament': 1, 'giveaway': 0, 'exclusive': 0}
sentiment: positive (from title alone, without context)
```

**Why CLIP embedding?**
- Pre-trained on millions of (image, text) pairs
- Understands semantic meaning better than TF-IDF or word embeddings
- "Gaming tournament" and "esports competition" have similar embeddings (synonyms captured)

---

### Type 4: Image Features

#### Raw Image: Room cover/thumbnail (256x256 pixels)

**Step 1: Preprocessing**
```
Augmentation (training only):
├─ Random crop
├─ Random rotation (small angles)
├─ Color jittering (brightness, contrast)
└─ Gaussian blur
(Why: makes model robust to image variations)
```

**Step 2: Encode with CLIP-image encoder**
```
CLIP.image_encode(thumbnail) → 128-dim embedding
Captures: colors, composition, presence of people, activity
```

**Step 3: Additional features**
```
Brightness: 0.0 (black) to 1.0 (white)
Contrast: measures variation
Saturation: color intensity
Face detection: yes/no, # of faces
Dominant colors: [red, blue, ...] distribution
```

**Why CLIP?**
- Pre-trained on millions of (image, text) pairs
- "A person on camera" and "a creator" have related image embeddings
- Captures professional vs amateur quality

---

## Part 4: Feature Dimensionality Summary

After all engineering:

```
INPUT TO MODELS
├─ Categorical embeddings: 250-400 dims
│  ├─ User categories (age, gender, country, device): 50 dims
│  ├─ Video categories (category, type, language): 150 dims
│  └─ Interaction history (top creators watched, etc.): 100 dims
│
├─ Numeric features (standardized/log-transformed): 100 dims
│  ├─ Follower counts, watch times, engagement rates
│  └─ Temporal features
│
├─ Multimodal embeddings: 256 dims
│  ├─ CLIP image embeddings: 128 dims
│  └─ CLIP text embeddings: 128 dims
│
└─ TOTAL INPUT: 600-800 dims

RETRIEVAL STAGE:
├─ User input: 55 features → 400 dims after embedding
├─ Item input: 237 features → 800 dims after embedding
└─ Separate towers process each

RANKING STAGE:
├─ Same 292 features from retrieval (1200 dims)
├─ Plus 30 new real-time features: 100 dims
└─ Total input: 1300 dims
```

---

## Part 5: Labeling Strategy

### Why Different Labels for Different Stages?

**Retrieval stage:** Goal is to find relevant items, not grade them

**Label:** Click or not (is_click)
- Easy to collect (available immediately)
- Binary signal (user interested enough to click)
- Abundant (100M+ clicks in training dataset)
- Simple for training two-tower network

**Problem with click-only label:**
- Some clicks are accidents (user clicked wrong thumbnail)
- Some clicks lead to early exits (watch 2 seconds then leave)

**Retrieval doesn't care:** Just needs to find items user might click. Ranking stage will filter poor ones.

---

### Ranking Stage: Multiple Labels (Multi-Task)

**Goal:** Score items by multiple engagement signals, not just "click or not"

**Label 1: is_click (Binary)**
- Same as retrieval
- Immediate signal
- Abundant

**Label 2: watch_duration > 30 seconds (Binary)**
- Indicates content quality (good content keeps viewers)
- Takes 30+ seconds to observe (delayed feedback)
- Sparser than click (maybe 30% of clicks → 30+ sec watch)
- Signal: user liked content enough to keep watching

**Label 3: is_like / is_comment / is_gift (Binary each)**
- Rare but high-value signals (2-5% of views)
- Indicates strong user intent (took effort to interact)
- Delayed feedback (user must explicitly engage)
- Business value: likes = platform signal, gifts = revenue

**Label 4: watch_duration (Regression)**
- Fine-grained engagement (not just binary thresholds)
- How long user stayed (in seconds, or log-transformed)
- More information than binary labels
- Tradeoff: noisier signal (user might stay but be AFK)

**Why multiple labels?**
1. Different signals capture different aspects (interest vs satisfaction vs intent)
2. Rare signals (like, gift) provide strong signal but sparse
3. Common signals (click) provide weak signal but abundant
4. Together they paint full picture of engagement

---

## Part 6: Data Split (Temporal)

### Problem: Data Leakage

If we randomly split data into train/test:
```
Train: Random 80% of interactions
Test: Random 20% of interactions

Problem: Training data might contain interactions AFTER test data
Example:
- Interaction A: User 5 clicks video 100 on May 20 (Test set)
- Interaction B: User 5 clicks video 101 on May 21 (Training set)
- Model learned from future data (User 5's May 21 preference)
- Predicting past (May 20) from future is invalid
```

**This is called temporal leakage** (future predicts past, which is cheating)

### Solution: Chronological Split

```
Timeline: May 5 ──→ May 25 (3 weeks)

Split by date:
├─ Training: May 5-18 (earliest 80%, 8.7M rows)
├─ Validation: May 19-22 (middle 10%, 2.2M rows)  
└─ Test: May 23-25 (latest 10%, 1.6M rows)

NO OVERLAP: Training only sees data up to May 18
            Validation on May 19-22 is predicting "future" from training
            Test on May 23-25 is real future prediction
```

**Why this order?**
1. **Time consistency:** Simulates real deployment (model trained on past, deployed on future)
2. **Concept drift detection:** Different time periods have different user preferences
3. **User drift:** Users' preferences evolve over 3 weeks

### Alternative: Time-Series Cross-Validation

```
Fold 1: Train on May 5-10, validate on May 11-13, test on May 14-16
Fold 2: Train on May 5-14, validate on May 15-17, test on May 18-20
Fold 3: Train on May 5-18, validate on May 19-22, test on May 23-25
```

**Pros:** More robust estimation (not just one split)

**Cons:** 3x more training (expensive)

**Your project:** Single split (fold 3 above)

---

## Part 7: Data Quality & Missing Values

### Handling Missing Data

**User features:**
- Some users new (no history): use default values or aggregate statistics
- Some users private (no demographics): use model default or 0

**Video features:**
- New videos (just uploaded): use 0 for popularity signals
- Some videos have no CLIP embeddings yet: use average embedding or zero vector

**Strategy:**
- Numeric: impute with mean or median of column
- Categorical: use special "unknown" category or most common value
- Embeddings: zero vector (learned to handle)

### Implicit vs Explicit Negatives

**Explicit negative:** User was shown video but didn't click (recorded as 0)

**Implicit negative:** User was NOT shown video (not in recommendation list)
- Different from explicit: user might click if shown
- Don't use for training (can't know what user would do)

**Your project:** Uses explicit negatives only (videos shown but not clicked)

---

## Checkpoint Questions

1. **Feature engineering:**
   - Why can't you one-hot encode video_id with 3B values?
   - Explain embedding_dim = min(64, max(4, cardinality // 2)) with an example (e.g., cardinality=1000)
   - When would you use log transformation vs bucketization? Give an example.

2. **Multimodal features:**
   - Why is CLIP better than simpler text encoding (like TF-IDF)?
   - What information does image embeddings capture that title embeddings don't?
   - How would you handle missing thumbnails (new/broken images)?

3. **Labels and sampling:**
   - Why does retrieval use only click, while ranking uses multiple labels?
   - What's the difference between explicit and implicit negatives?
   - If 90% of interactions are no-click, how does this affect label distribution?

4. **Data split:**
   - Why is temporal split better than random split for this problem?
   - What would happen if you trained on May 23-25 (future) and tested on May 5-18 (past)?
   - How would you validate that temporal split prevents leakage?

5. **Feature dimensionality:**
   - Approximately how many dims go into the retrieval stage? (User tower vs item tower)
   - Why is ranking input dimensionality larger than retrieval? What extra features are added?
   - What's the trade-off between more features and model complexity?

---

## Key Takeaways

1. **300 features ≠ 300 raw columns:** Requires engineering
2. **Embeddings solve cardinality:** High-cardinality features → low-dim vectors
3. **Normalization matters:** Neural networks work best on normalized inputs
4. **Different labels for different stages:** Retrieval ≠ ranking
5. **Temporal split is crucial:** Prevents leakage, simulates real deployment
6. **Multimodal signals important:** Text + image complementary

---

## Next Steps

When confident on checkpoint questions, move to Module 03 (Neural Network Fundamentals).
