module.exports = [
  {
    id: "pl-041",
    num: 41,
    moduleId: "mod-05",
    title: "Hyperscale Edge HTTP Analytics Pipeline (Cloudflare: Kafka -> ClickHouse)",
    tagline: "Ingesting and slicing 6M+ unsampled HTTP requests/second with 10x+ columnar compression and sub-second customer dashboards.",
    difficulty: "Advanced",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Unsampled HTTP Access Logs", "WAF / Firewall Events", "High-Cardinality Edge Telemetry"],
    companies: [
      { name: "Cloudflare", role: "Transitioned off strained Postgres/CitusDB to Kafka + ClickHouse serving 6M+ req/sec customer firewall & HTTP analytics.", spotlight: true }
    ],
    articles: [
      { title: "HTTP Analytics for 6M Requests per Second Using ClickHouse", outlet: "Cloudflare Blog", url: "https://blog.cloudflare.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Global Edge PoPs", tech: "300+ Global Edge Data Centers", detail: "Captures full HTTP, TLS, ASN, WAF, and bot metadata without aggressive sampling." },
        { layer: "Transport", name: "Edge Cap'n Proto Forwarders", tech: "Edge Workers -> Central Kafka", detail: "Streams compact binary payloads reliably across continents into regional Kafka hubs." },
        { layer: "Ingest", name: "ClickHouse Native Bulk Pull", tech: "Kafka Table Engine / Materialized View", detail: "Consumes huge micro-batches (100K+ rows) sequentially avoiding tiny-insert overhead." },
        { layer: "Rollup & Store", name: "Sorted Columnar MergeTree", tech: "ClickHouse `MergeTree` + `SummingMergeTree`", detail: "Primary sorting key (`zone_id, toStartOfHour(ts), ...`) enables blistering range scans & compression." },
        { layer: "Pre-Agg", name: "Tiered Rollup MVs", tech: "1-Min / 1-Hour Chained MVs", detail: "Pre-aggregates hot dashboards while preserving unsampled detailed drill-down rows." },
        { layer: "Serve", name: "Customer GraphQL Analytics API", tech: "Multi-Tenant Customer Portal", detail: "Delivers sub-second time-series slicing across millions of websites concurrently." }
      ],
      altPath: "Noisy Bot Flood Spike -> Regional Buffering + Adaptive Sampling Fallback Under Extreme Surge"
    },
    softwareLevels: [
      { level: "OLAP Engine", pick: "ClickHouse vs. Sharded PostgreSQL/Citus", whyUpperHand: "Cuts hardware storage by 5x-10x via ZSTD columnar compression and handles massive `GROUP BY` scans 100x faster than row-oriented Postgres." },
      { level: "Batch Size", pick: "Bulk 100K-Row Flushes", whyUpperHand: "Avoids ClickHouse 'Too many parts' errors by flushing big sequential sorted blocks rather than single-row inserts." }
    ],
    superiority: {
      beats: "Sharded Postgres/Citus & Expensive Elasticsearch Full-Text Indexing on Structured Telemetry",
      whySuperior: "Stores unsampled high-cardinality numeric/string event logs at a fraction of the RAM/disk cost with native fast SQL joins.",
      beatenBy: "Apache Pinot (`pl-042`) when millisecond point-lookups/updates under tens of thousands of simultaneous QPS dominate over deep scans.",
      ruleOfThumb: "Use ClickHouse as your default high-throughput structured event & telemetry OLAP engine when bulk scans & SQL flexibility rule."
    },
    metrics: { throughput: "6M+ events/sec unsampled", costProfile: "$$$ Huge NVMe + ZSTD Compression", opsBurden: "Medium", consistency: "Append-Only Eventual Background Merges" },
    pros: ["Extreme compression (up to 10x smaller than Postgres/Elastic)", "Handles unsampled billion-row ad-hoc SQL filters in milliseconds", "Rich native SQL including arrays, JSON, and materialized views"],
    cons: ["Small single-row `INSERT`s kill cluster stability ('Too many parts')—must batch!", "Heavy `ALTER UPDATE` / point deletes are slow compared to OLTP", "Cross-shard distributed joins require explicit sharding key planning"],
    tips: [
      "Design ClickHouse `ORDER BY (tenant_id, toStartOfHour(ts), ...)` from low-to-high cardinality so binary-search sparse primary indexes eliminate 99% of granules!",
      "Always batch writes (e.g., 10K-100K rows or every 5 seconds via Vector/Kafka) or use ClickHouse `async_insert=1` cleanly.",
      "Prefer `LowCardinality(String)` for columns with <100K unique values (`country`, `status`, `method`) for automatic dictionary speedups."
    ]
  },
  {
    id: "pl-042",
    num: 42,
    moduleId: "mod-05",
    title: "Real-Time Upsert User-Facing OLAP (Uber / LinkedIn Apache Pinot)",
    tagline: "Delivering 10,000+ QPS sub-second merchant/user dashboards with live mutable record upserts via Star-Tree indexing.",
    difficulty: "Advanced",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Live Merchant/Driver Dashboards", "Order Tracking Metrics", "User Profile Views"],
    companies: [
      { name: "Uber", role: "Contributed native Pinot real-time upserts so live Uber Eats & order dashboards never show stale duplicated rows.", spotlight: true },
      { name: "LinkedIn", role: "Originally created Apache Pinot powering external member analytics like 'Who Viewed Your Profile'.", spotlight: false }
    ],
    articles: [
      { title: "Real-Time OLAP & Native Upserts in Apache Pinot at Uber", outlet: "Uber Engineering / Apache Pinot", url: "https://www.uber.com/blog/engineering/" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Mutable Order & Event Streams", tech: "Kafka Partitioned by Entity PK", detail: "Live order state transitions (`created -> picked_up -> delivered`) keyed strictly by `order_id`." },
        { layer: "Ingest", name: "Helix-Managed Real-Time Consuming Segments", tech: "Pinot Real-Time Servers", detail: "Directly consumes Kafka partitions keeping primary-key map pinned per partition!" },
        { layer: "Upsert Engine", name: "In-Memory PK Map + ValidDocId Bitmap", tech: "Pinot Native Upserts", detail: "Atomically flips old row bitmaps to invalid when a newer timestamp arrives—zero duplicate sum!" },
        { layer: "Pre-Index", name: "Bounded Star-Tree + Inverted Indexes", tech: "Pinot Star-Tree Index", detail: "Pre-materializes selected dimension aggregates so `SUM`/`COUNT` queries touch <1ms." },
        { layer: "Tier Offload", name: "Deep Store Segment Push", tech: "S3 Deep Store + Offline Servers", detail: "Moves immutable completed time segments onto high-capacity offline storage." },
        { layer: "Serve", name: "10,000+ QPS Public Product APIs", tech: "Pinot Broker -> Merchant Apps", detail: "Directly faces end customers with rock-solid <50ms p99 query latency." }
      ],
      altPath: "Out-of-Order Older Timestamp Mutation -> Upsert Comparison Timestamp Rejects Stale Overwrite"
    },
    softwareLevels: [
      { level: "OLAP Choice", pick: "Apache Pinot vs. ClickHouse for External High-QPS", whyUpperHand: "Built from the ground up for thousands of concurrent customer-facing queries (`p99 < 50ms`) with native Kafka PK upsert bitmaps & Star-Tree pre-aggregation." }
    ],
    superiority: {
      beats: "Querying Warehouse Materialized Views Directly From Live Customer UIs",
      whySuperior: "Sustains tens of thousands of simultaneous user QPS with sub-100ms p99 latency AND zero stale duplicate counts on mutated orders.",
      beatenBy: "ClickHouse (`pl-041`) when flexible heavy ad-hoc joins and compact single-binary DevOps simplicity matter more than 10k-QPS external dashboards.",
      ruleOfThumb: "Pick Apache Pinot when thousands of external end-users click dashboards concurrently AND rows update continuously."
    },
    metrics: { throughput: "500K+ events/s; 20,000+ user QPS", costProfile: "$$$ Pinot Server + ZooKeeper/Helix Fleet", opsBurden: "High", consistency: "Per-Partition Atomic Upsert Visibility" },
    pros: ["Extreme concurrency (<50ms p99 even at 10,000+ QPS)", "Clean real-time upserts without slow `FINAL` query penalties", "Star-Tree indexes crush repeated aggregation slices cleanly"],
    cons: ["Complex distributed architecture (Controller, Broker, Server, Minion, Helix/ZooKeeper)", "Limited ad-hoc cross-table SQL joins (expects pre-denormalized flat streams)", "Partitioning key MUST match between Kafka topic and Pinot Upsert table!"],
    tips: [
      "Strictly partition the source Kafka topic by the exact Pinot upsert primary key—otherwise updated versions land on different Pinot servers and fail to deduplicate!",
      "Keep Pinot upserts off unbounded multi-year historical tables by setting a strict `metadataTTL` or rolling snapshot compaction via Minion tasks."
    ]
  },
  {
    id: "pl-043",
    num: 43,
    moduleId: "mod-05",
    title: "Ingestion-Time Rollup Telemetry Pipeline (Walmart: Kafka -> Apache Druid)",
    tagline: "Collapsing billions of raw operational/supply-chain ticks cleanly into sub-second time-binned Druid rollups at ingestion time.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Supply Chain & Store Telemetry", "Clickstream Time-Series", "Ad Metrics Rollups"],
    companies: [
      { name: "Walmart Global Tech", role: "Uses Apache Kafka + Apache Druid for real-time enterprise operational analytics and supply-chain event streams.", spotlight: true },
      { name: "Netflix (Observability Tier)", role: "Relies on Druid ingestion-time rollup for high-cardinality real-time metrics exploration.", spotlight: false }
    ],
    articles: [
      { title: "Real-Time Event Stream Analytics with Kafka & Apache Druid at Walmart", outlet: "Walmart Global Tech / Factor House", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "POS, Logistics & Service Events", tech: "Store Checkouts, Scanners, Apps", detail: "Massive continuous high-cardinality streams flowing from thousands of stores." },
        { layer: "Buffer", name: "Enterprise Event Backbone", tech: "Multi-Tenant Apache Kafka", detail: "Buffers uneven holiday/flash-sale checkout bursts cleanly." },
        { layer: "Ingest Rollup", name: "Exact Minute-Grain Aggregation", tech: "Druid Kafka Indexing Service", detail: "Merges rows sharing identical `(timestamp_bin, store_id, sku)` on ingest!" },
        { layer: "Deep Storage", name: "Immutable Druid Segments", tech: "S3 Deep Storage + Historical Nodes", detail: "Compacted immutable columnar files cached aggressively in Historical NVMe/RAM." },
        { layer: "Coordinator", name: "Micro-Service Control Plane", tech: "Druid Coordinator & Overlord", detail: "Autobalances time-chunked segments across hot SSD and warm cloud tiers automatically." },
        { layer: "Serve", name: "Sub-Second Slice & Dice BI", tech: "Druid Broker -> Superset / Turnilo", detail: "Instant operational time-series drill-downs during live retail peaks." }
      ],
      altPath: "Late Event Arriving After Segment Close -> Automatic Background Compaction Re-Rollup"
    },
    softwareLevels: [
      { level: "Storage Magic", pick: "Druid Ingestion-Time Rollup vs. Raw Event Append", whyUpperHand: "Reduces disk and RAM footprint by 10x-100x at ingress while still keeping sub-second HyperLogLog & Quantile sketches queryable." }
    ],
    superiority: {
      beats: "Storing Raw Unaggregated Event Noise Just to Render Time-Series Metrics Charts",
      whySuperior: "Predictable sub-second slice-and-dice latency + massive disk savings via ingestion rollup + seamless hot/cold tiered storage.",
      beatenBy: "ClickHouse (`pl-041`) when analysts require complex ad-hoc multi-table joins or single-binary operational simplicity.",
      ruleOfThumb: "Use Apache Druid when you have massive append-heavy time-series metrics where ingestion-time rollup saves huge storage & RAM."
    },
    metrics: { throughput: "1M+ raw events/s compressed to KB rollups", costProfile: "$$$ Micro-service Node Roles (Can Tier Hot/Warm)", opsBurden: "High", consistency: "At-Least-Once / Exact Kafka Indexing" },
    pros: ["Ingestion-time rollup cuts disk footprint dramatically", "Clean separation of real-time ingestion nodes vs. read-only historical segment nodes", "Built-in HyperLogLog/Theta sketches yield fast distinct counts accurately"],
    cons: ["Lots of distributed daemon processes (Coordinator, Overlord, Broker, MiddleManager, Historical, Router)", "Not built for row-level primary-key mutations or heavy relational SQL joins", "Small/badly configured segment sizes slow Broker fan-out queries"],
    tips: [
      "Target 300 MB - 700 MB per Druid segment (~5M rows) via automated compaction tasks—thousands of tiny segments crush Broker merge performance.",
      "Store **Apache DataSketches (Theta / HLL)** at ingestion time inside rollups so unique user counts merge cleanly across arbitrary time/store rollups!"
    ]
  },
  {
    id: "pl-044",
    num: 44,
    moduleId: "mod-05",
    title: "Chained Materialized View Feed Counter Pipeline (ClickHouse MergeTrees)",
    tagline: "Zero-Flink streaming counter rollups chaining raw social events continuously into pre-aggregated `AggregatingMergeTree` states.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Social Feed Views/Likes", "API Usage Metering", "Ad Conversion Counters"],
    companies: [
      { name: "High-Scale SaaS & Media Feeds", role: "Replacing heavyweight Flink window clusters with native ClickHouse Kafka Engine + Materialized View pipelines.", spotlight: true }
    ],
    articles: [
      { title: "Real-Time Feed Counting with ClickHouse Materialized Views & AggregatingMergeTree", outlet: "ClickHouse / Medium", url: "https://clickhouse.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "App Interactions & API Calls", tech: "Impressions, Likes, Usage Pings", detail: "High-throughput client engagement events." },
        { layer: "Ingest", name: "Kafka Buffer -> ClickHouse", tech: "Kafka / Vector Batch Sink", detail: "Streams raw interaction batches cleanly." },
        { layer: "Stage 1 Raw", name: "Short-TTL Raw Staging", tech: "Raw `MergeTree` (or `Null` Engine!)", detail: "Fires trigger MVs synchronously on insert—optionally drops raw rows instantly (`Null` engine)!" },
        { layer: "Trigger MV", name: "Incremental Aggregation Transform", tech: "ClickHouse `MATERIALIZED VIEW`", detail: "Computes partial states (`uniqState`, `sumState`, `quantilesState`) ONLY over each inserted block." },
        { layer: "Target Store", name: "Pre-Aggregated State Table", tech: "`AggregatingMergeTree` (TTL 2y)", detail: "Background compaction merges partial aggregate states automatically." },
        { layer: "Serve", name: "Constant-Time Counter Queries", tech: "`SELECT uniqMerge(...)` API", detail: "Reads pre-merged states in single-digit milliseconds instead of scanning billions of rows." }
      ],
      altPath: "Raw Event Forensic Need -> Swap `Null` Base Engine to Short-TTL (7d) Raw `MergeTree`"
    },
    softwareLevels: [
      { level: "Compute Location", pick: "DB-Native Incremental MV vs. External Flink", whyUpperHand: "Eliminates deploying and scaling an entirely separate Java Flink cluster just for counters, sums, and HLL uniques!" }
    ],
    superiority: {
      beats: "Running Full-Table `SELECT COUNT(DISTINCT user_id)` Scans Over Billions of Rows on Page Load",
      whySuperior: "Zero separate Flink ops, instant block-by-block incremental updates, and <10ms query time even across 1 year of social data.",
      beatenBy: "Apache Flink (`pl-025`) when multi-stream temporal joins, complex event patterns (CEP), or 30-day sessionization state exceed block-level transforms.",
      ruleOfThumb: "Use ClickHouse Materialized Views + `AggregatingMergeTree` before ever reaching for Flink if your pipeline mainly aggregates single streams!"
    },
    metrics: { throughput: "500K+ events/sec cleanly on 3 nodes", costProfile: "$ Massive Compute & RAM Savings", opsBurden: "Low", consistency: "Asynchronous Part Merging (Query uses `-Merge` combinators)" },
    pros: ["Eliminates external stream-processing clusters for counter pipelines", "Using `Engine = Null` on the ingestion target saves 95% disk if raw events aren't kept", "Sub-10ms dashboard reads regardless of multi-billion raw volume"],
    cons: ["Materialized views only trigger on **left-table** INSERTs—joins inside MVs miss late right-table updates!", "Updating MV query SQL requires careful migration of destination state tables", "Requires using ClickHouse `-State` / `-Merge` combinators correctly"],
    tips: [
      "Remember the #1 ClickHouse MV rule: a Materialized View is an **insert trigger**, NOT a cached view! Never put slow multi-table joins inside an MV unless the joined right side is an immutable in-memory Dictionary.",
      "Always test MV state tables using `SUM`/`uniqMerge` in queries—never forget that `AggregatingMergeTree` merges lazily in the background."
    ]
  },
  {
    id: "pl-045",
    num: 45,
    moduleId: "mod-05",
    title: "High-Concurrency Social Feed & Graph Impression Pipeline (LinkedIn)",
    tagline: "Hybrid online/offline segment serving delivering real-time feed impressions and profile analytics to hundreds of millions of users.",
    difficulty: "Advanced",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Feed Impressions", "Profile View Events", "Company Page Metrics"],
    companies: [
      { name: "LinkedIn", role: "Built Apache Pinot + Samza/Kafka pipelines powering member-facing real-time impression counters & company analytics.", spotlight: true }
    ],
    articles: [
      { title: "Real-Time Analytics at LinkedIn: Apache Pinot & Samza/Kafka Pipelines", outlet: "LinkedIn Engineering Blog", url: "https://www.linkedin.com/blog/engineering" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Web & Mobile Feed Views", tech: "Member Impression Beacons", detail: "Billions of daily post, job, and profile view beacons emitted reliably." },
        { layer: "Buffer", name: "LinkedIn Kafka Fabric", tech: "Apache Kafka (Created at LinkedIn)", detail: "Central partitioned backbone absorbing massive feed bursts." },
        { layer: "Normalize", name: "Stream Enrichment & Bot Scrub", tech: "Samza / Flink Workers", detail: "Joins viewer metadata, scrubs crawlers, enriches industry & seniority tags." },
        { layer: "OLAP Realtime", name: "Pinot Live Consumption", tech: "Pinot Real-Time Server Nodes", detail: "Serves impressions within seconds using inverted + dictionary + HLL indexes." },
        { layer: "OLAP Offline", name: "Hadoop/Spark Segmented Push", tech: "Pinot Offline Segment Push", detail: "Replaces provisional real-time history with nightly bot-scrubbed offline segments cleanly." },
        { layer: "Serve", name: "Member Analytics UI", tech: "Pinot Broker -> GraphQL Edge", detail: "Delivers personalized charts to hundreds of millions of members concurrently." }
      ],
      altPath: "Delayed Crawler Pattern Identified -> Offline Segment Overwrites Real-Time Window Cleanly"
    },
    softwareLevels: [
      { level: "Hybrid Segments", pick: "Pinot Real-Time + Offline Hybrid Table", whyUpperHand: "Unifies instant streaming freshness with rock-solid Spark offline enrichment/backfill seamlessly under ONE logical table query!" }
    ],
    superiority: {
      beats: "Querying HBase/Cassandra Raw Counters Without Flexible Multi-Attribute Filtering",
      whySuperior: "Supports arbitrary combinations ('views by company + job title + country over past 14d') at massive public QPS without pre-computing every permutation.",
      beatenBy: "Redis Key-Value Counters when you only ever need ONE scalar integer per post (`total_likes`) with zero dimensional slicing.",
      ruleOfThumb: "Use Key-Value stores (Redis) for flat scalar counters; step up to Pinot when end-users slice metrics by 4+ dimensions."
    },
    metrics: { throughput: "Billions of daily impressions; >10K QPS", costProfile: "$$$ Pinot + Kafka + Spark", opsBurden: "High", consistency: "Real-Time Stream + Nightly Offline Reconciliation" },
    pros: ["Seamless unified query plane across live streaming and cleaned batch segments", "Handles skewed high-cardinality slicing ('Creator analytics') cleanly", "High availability across regional clusters"],
    cons: ["Complex operational coordination between Kafka ingestion and offline segment builders", "HLL distinct approximations deviate ~1-2% unless configured for higher accuracy registers", "High RAM/SSD sizing needed for inverted & Star-Tree indexes"],
    tips: [
      "Tune inverted indexes strictly for high-filter dimensions (`author_id`, `viewer_country`) rather than indexing every column blindly to control memory.",
      "Leverage Pinot's Hybrid Table time-boundary coordination (`OfflineTable` < T < `RealtimeTable`) for seamless Lambda reconciliation."
    ]
  },
  {
    id: "pl-046",
    num: 46,
    moduleId: "mod-05",
    title: "Unified Hot/Cold Federation Pipeline (Pinot + Hudi/Iceberg via Presto)",
    tagline: "Providing analysts ONE SQL endpoint seamlessly spanning sub-second hot Pinot clusters and petabyte cold Lakehouse archives.",
    difficulty: "Advanced",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Live Real-Time Operations", "Deep Multi-Year Historical Audits", "Hybrid Queries"],
    companies: [
      { name: "Uber", role: "Unified Presto SQL plane federated across sub-second Pinot OLAP (hot 7 days) and petabyte Apache Hudi (cold years).", spotlight: true }
    ],
    articles: [
      { title: "Presto Federation Across Pinot Real-Time OLAP & Hudi Lakes at Uber", outlet: "Uber Engineering / Onehouse", url: "https://www.uber.com/blog/engineering/" }
    ],
    diagram: {
      stages: [
        { layer: "Ingest", name: "Unified Kafka Event Log", tech: "Apache Kafka", detail: "Single upstream stream splits seamlessly across Hot OLAP and Cold Lake paths." },
        { layer: "Hot Store", name: "Low-Latency Window (Last 7d)", tech: "Apache Pinot / ClickHouse", detail: "Maintains blazingly indexed NVMe data for today's live metrics and high QPS." },
        { layer: "Cold Store", name: "Infinite Cheap Archive (Years)", tech: "Apache Hudi / Iceberg on S3", detail: "Stores multi-year history 20x cheaper per TB on object storage." },
        { layer: "Federate", name: "Unified Distributed Query Engine", tech: "Trino / Presto Connectors", detail: "Pushes recent filters/aggregations down to Pinot AND deep scans down to S3 Lake!" },
        { layer: "Routing View", name: "Smart Time-Boundary View", tech: "Presto Federated View", detail: "Automatically routes `WHERE ts >= NOW() - 7d` to Pinot cleanly." },
        { layer: "Serve", name: "Analysts, Notebooks & BI", tech: "Superset / Internal SQL Workbench", detail: "Analysts write standard ANSI SQL completely unaware of hot vs. cold storage splits." }
      ],
      altPath: "Heavy Multi-Year Ad-Hoc Scan -> Trino/Presto Bypasses Pinot Protecting Customer Dashboard SLAs"
    },
    softwareLevels: [
      { level: "SQL Federation", pick: "Presto / Trino Pushdown", whyUpperHand: "Eliminates paying giant OLAP SSD prices to hold 5 years of cold logs while keeping 1 unified SQL experience." }
    ],
    superiority: {
      beats: "Buying Petabytes of Hot Pinot/ClickHouse SSD Clusters for Rarely Queried 3-Year-Old Logs",
      whySuperior: "Cuts real-time OLAP hardware bills by 70-85% by capping hot clusters at 7-30 days and delegating deep history to cheap S3 object lakes.",
      beatenBy: "Pure S3 Tiered Storage inside ClickHouse Cloud / Redpanda / StarRocks S3 Cache when native object-store caching handles hot/cold automatically.",
      ruleOfThumb: "Never store 3 years of cold archives inside hot OLAP NVMe clusters—cap hot OLAP at 7-30 days and federate/tier cold history to Iceberg/Hudi."
    },
    metrics: { throughput: "Dual TB/day; multi-PB historical", costProfile: "$$ Smart Hot-SSD + Cold-S3 Balance", opsBurden: "High", consistency: "Time-Boundary Deduplicated View" },
    pros: ["Massive SSD & RAM savings on real-time OLAP clusters", "Zero manual query switching between hot and historical tools", "Protects hot customer dashboards from heavy ad-hoc historical scans"],
    cons: ["Time-boundary queries spanning both engines need careful duplicate protection at cutoff edges", "Cross-system federated joins incur network serialization overhead", "Operating Pinot + Lakehouse + Trino adds control-plane complexity"],
    tips: [
      "Enforce a clean deterministic cutoff timestamp (`ts >= boundary` -> Pinot, `ts < boundary` -> Iceberg) in a central SQL view so boundary rows never double-count.",
      "Apply Trino resource groups so analysts running multi-year historical queries are concurrency-capped safely off live clusters."
    ]
  },
  {
    id: "pl-047",
    num: 47,
    moduleId: "mod-05",
    title: "Real-Time Ad-Spend Pacing & Exactly-Once Attribution Pipeline",
    tagline: "Preventing campaign budget overspend by aggregating clicks, views, and conversions with exact dedup under second-level SLAs.",
    difficulty: "Advanced",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Ad Clicks & Impressions", "Conversion Postbacks", "Budget Ledger Counters"],
    companies: [
      { name: "Pinterest & Reddit Ad Tech", role: "Real-time Kafka -> Flink stateful deduplication feeding Apache Druid/Pinot for live ad pacing & billing.", spotlight: true }
    ],
    articles: [
      { title: "Real-Time Ads Event Processing, Attribution & Budget Pacing", outlet: "Pinterest / Reddit Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Ad Impression & Click Beacons", tech: "Edge Ad Servers + Client SDKs", detail: "High-burst user clicks and conversions tagged with unique `impression_id` UUIDs." },
        { layer: "Buffer", name: "Partitioned Ad Topics", tech: "Kafka (`impression_id` Partitioned)", detail: "Routes duplicate client retries onto the exact same partition." },
        { layer: "Dedup & Join", name: "Windowed Attribution & Bot Filter", tech: "Apache Flink (Interval Join + Bot Model)", detail: "Strips automated scraper clicks and deduplicates conversion retries cleanly." },
        { layer: "Pacing Store", name: "Live Budget Counter", tech: "Aerospike / Redis + Kafka", detail: "Throttles/pauses ad campaigns globally within milliseconds once daily budget hits 100%." },
        { layer: "OLAP Store", name: "Advertiser Analytics Store", tech: "Apache Druid / Pinot", detail: "Serves real-time ROAS, CPA, and impression breakdown charts." },
        { layer: "Billing Truth", name: "Reconciled Invoice Lake", tech: "Iceberg Hourly Auditing", detail: "Finalized fraud-free billing ledger synced into Stripe/ERP invoicing." }
      ],
      altPath: "Suspected Click Fraud Spike -> Quarantined to Bot Review Stream Before Charging Advertiser"
    },
    softwareLevels: [
      { level: "Stream Dedup", pick: "Flink Keyed Window + RocksDB Bloom/State", whyUpperHand: "Catches duplicate mobile pixel retries across minutes/hours before double-charging advertisers or draining budgets." },
      { level: "Budget State", pick: "Aerospike / Redis Pacing Loop", whyUpperHand: "Handles <2ms global atomic reads by edge ad-bidding servers deciding whether a campaign still has remaining cents." }
    ],
    superiority: {
      beats: "15-Minute Batch Ad Budget Scripts (Which Bleed Millions in Overspend During Viral Traffic)",
      whySuperior: "Halts campaign spend accurately at the exact budget limit in real time while filtering invalid bot clicks upfront.",
      beatenBy: "Simpler ClickHouse counters when real-time automated financial spend throttling isn't tied to incoming clicks.",
      ruleOfThumb: "Ad-tech pipelines always split into a <1s **Spend-Pacing Loop** and an audited **Bot-Scrubbed Billing Archive**."
    },
    metrics: { throughput: "1M+ ad events/sec peaks", costProfile: "$$$ Flink + Fast KV + OLAP", opsBurden: "Very High", consistency: "Idempotent Dedup + Nightly Fraud Reconciliation" },
    pros: ["Protects advertisers from runaway viral budget overspend", "Live campaign ROAS visibility within seconds of launch", "Isolates known bot traffic before hitting pacing counters"],
    cons: ["Out-of-order attribution windows (e.g., 7-day view-through conversions) still require cold batch or hybrid lakes", "Requires disciplined click-token cryptography against replay forgery", "High RocksDB SSD throughput needed for 24h+ impression state joins"],
    tips: [
      "Sign every ad-serve `impression_id` with HMAC + timestamp so Flink immediately rejects forged or ancient replayed click beacons in O(1) CPU!",
      "Keep pacing budget caches slightly conservative (`soft-pause` at 98%) to allow in-flight edge ad requests to drain cleanly."
    ]
  },
  {
    id: "pl-048",
    num: 48,
    moduleId: "mod-05",
    title: "Live Stream Viewer & Chat Burst HyperLogLog Pipeline (Twitch Pattern)",
    tagline: "Surviving 10x concurrent viewer spikes on live events using probabilistic sketches and regional stream fan-in.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Live Video Heartbeats", "Chat Burst Telemetry", "High-Cardinality Distincts"],
    companies: [
      { name: "Twitch / Live Broadcast Platforms", role: "Aggregating millions of concurrent video player heartbeats & chat bursts cleanly via streaming HLL pipelines.", spotlight: true }
    ],
    articles: [
      { title: "Real-Time Live Telemetry, Heartbeat Aggregation & Cardinality Sketches", outlet: "Medium / Streaming Systems", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Global Video Players & Chat", tech: "30s HLS/WebRTC Heartbeat Pings", detail: "Millions of concurrent viewers emit periodic session beacons per channel." },
        { layer: "Edge Coalesce", name: "Regional Edge Collectors", tech: "Go/Rust Ingest Collectors -> Kinesis/Kafka", detail: "Strips TCP overhead and batches incoming heartbeats per edge PoP." },
        { layer: "Sketch Agg", name: "Streaming HyperLogLog Combiner", tech: "Flink / Go Sketch Workers (HLL++)", detail: "Computes exact-within-1% distinct viewer sketches in 1.5KB memory per channel!" },
        { layer: "Hot Cache", name: "Live Directory & Channel Badge", tech: "Redis + CDN Edge Cache", detail: "Drives live 'Watching now: 142K' badges across front-page directories without DB stress." },
        { layer: "OLAP / Cold", name: "Creator Analytics Archive", tech: "ClickHouse / S3 Iceberg", detail: "Retains minute-by-minute historical stream concurrency graphs." },
        { layer: "Serve", name: "Streamer Dashboard & QoE Alerts", tech: "Live Creator Studio & NOC", detail: "Monitors buffering QoE alongside real-time audience spikes." }
      ],
      altPath: "Mega-Channel Raid Burst (100K Users Join 1 Room Simultaneously) -> Pre-Partitioned Salted Channel Keys"
    },
    softwareLevels: [
      { level: "Cardinality Math", pick: "HyperLogLog++ Sketch vs. Exact HashSet", whyUpperHand: "Measures 5 million concurrent unique viewers per stream in <2 KB of fixed RAM instead of blowing out worker memory with giant Sets!" },
      { level: "Skew Handling", pick: "2-Phase Salted Aggregation", whyUpperHand: "Salts hot mega-channel keys across 64 Flink tasks before final HLL merge, preventing single-core stragglers." }
    ],
    superiority: {
      beats: "Maintaining Giant Exact `COUNT(DISTINCT user_id)` HashMaps Inside Live Stream Processors",
      whySuperior: "Predictable tiny O(1) memory per channel even when one mega-streamer attracts 100x average viewers simultaneously.",
      beatenBy: "Exact Financial Dedup (`pl-012`) when monetary billing forbids a 1% probabilistic cardinality error margin.",
      ruleOfThumb: "Use **salted two-stage HyperLogLog sketches** whenever counting millions of distinct live viewers under extreme channel hot-key skew."
    },
    metrics: { throughput: "5M+ concurrent heartbeats", costProfile: "$ Tiny RAM footprint via HLL", opsBurden: "Medium", consistency: "~0.8% Probabilistic Sketch Accuracy" },
    pros: ["Immune to memory OOM explosions during viral mega-stream raids", "HLL sketches merge cleanly across regions, minutes, and hours", "Ultra-low CPU/memory footprint"],
    cons: ["Probabilistic (~0.8% standard error), unsuitable for exact invoice billing", "Naive unsalted `GROUP BY channel_id` still skews Kafka/Flink partitions—requires key salting!", "Session dropout accuracy depends on tuning heartbeat TTL windows cleanly"],
    tips: [
      "ALWAYS combine **Key Salting (`channel_id + rand(0..31)`)** in Stage 1 -> Local HLL Sketch -> Unsalted Stage 2 HLL Merge so mega-channels never overwhelm one single CPU partition!",
      "Include stream video bitrate & buffering stall duration in the exact same heartbeat beacon so SRE QoE metrics ride along for free."
    ]
  },
  {
    id: "pl-049",
    num: 49,
    moduleId: "mod-05",
    title: "Shared-Nothing Lakehouse MPP OLAP (StarRocks / Apache Doris over Iceberg)",
    tagline: "Combining the sub-second join speed of MPP OLAP databases with direct zero-ETL querying over open S3 Iceberg lakes.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Complex Multi-Table BI Joins", "High-Concurrency Ad-Hoc Slicing", "Open Iceberg Lakes"],
    companies: [
      { name: "Booking / Airbnb / Modern Ad-Tech Platforms", role: "Adopting StarRocks/Doris/Trino vectorized MPP engines to run multi-billion-row joins directly over Iceberg with NVMe caching.", spotlight: true }
    ],
    articles: [
      { title: "Fast Sub-Second Analytics Directly Over Apache Iceberg with Vectorized MPP", outlet: "Medium / StarRocks & Data Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Lake Storage", name: "Open Columnar Tables", tech: "Apache Iceberg on S3 / GCS", detail: "Primary enterprise truth written by Flink, Spark, or Airbyte—zero duplication needed." },
        { layer: "Catalog Sync", name: "REST / Hive Metadata Cache", tech: "Polaris / Glue / Iceberg Catalog", detail: "Feeds instant partition/file snapshot updates to OLAP coordinator." },
        { layer: "Local Cache", name: "Consistent-Hash NVMe Data Cache", tech: "StarRocks / Doris Local NVMe Cache", detail: "Automatically caches hot Parquet row-groups on local SSDs avoiding repeated S3 latency!" },
        { layer: "MPP Engine", name: "Vectorized C++ Join Execution", tech: "SIMD Broadcast & Shuffle Joins", detail: "Executes complex 6-table star-schema joins natively at blazing C++ speed." },
        { layer: "Rollup MVs", name: "Transparent Async MVs", tech: "Iceberg-Backed Materialized Views", detail: "Query optimizer automatically rewrites slow dashboard SQL onto hot pre-computed MVs!" },
        { layer: "Serve", name: "Unified High-Concurrency BI", tech: "Superset / Tableau / Preset", detail: "Replaces pricey Snowflake compute warehouses AND fragmented Druid silos." }
      ],
      altPath: "Hot Cache Miss on Cold Archive -> Fetches Streamingly From S3 Object Store Transparently"
    },
    softwareLevels: [
      { level: "Query Engine", pick: "StarRocks / Doris vs. Vanilla Presto/Trino", whyUpperHand: "Combines local NVMe page caching, CBO cost-based shuffle joins, AND async query-rewriting Materialized Views over Iceberg." }
    ],
    superiority: {
      beats: "Paying Double to Ingest Data Out of Iceberg S3 Into Separate ClickHouse/Pinot Storage for Complex Joins",
      whySuperior: "Zero ETL copy needed—reads open Iceberg files natively while still sustaining complex multi-table joins and dashboard concurrency.",
      beatenBy: "ClickHouse (`pl-041`) for petabyte raw log ingestion with simple queries, or BigQuery/Snowflake for zero-ops serverless teams.",
      ruleOfThumb: "Consider StarRocks/Doris when your BI layer wants sub-second complex `JOIN` performance straight over your open Iceberg lake."
    },
    metrics: { throughput: "Multi-TB/hr queries; >2K QPS on MVs", costProfile: "$$ Stateless Compute Nodes + Hot NVMe", opsBurden: "Medium", consistency: "Instant Iceberg Snapshot Freshness" },
    pros: ["Eliminates copying data from S3 lakes into closed OLAP silos", "Handles heavy multi-table SQL joins far better than Pinot/Druid", "Transparent Materialized View rewrites speed up legacy BI dashboards silently"],
    cons: ["First query touching uncached cold S3 partitions hits S3 fetch latency", "Smaller managed cloud ecosystem than Snowflake/ClickHouse Cloud", "CBO optimizer relies heavily on accurate Iceberg column statistics"],
    tips: [
      "Always enable local NVMe block caching and keep `ANALYZE TABLE` column stats updated so multi-billion row join plans choose broadcast vs. shuffle optimally.",
      "Build async Materialized Views strictly over Iceberg partitions that change predictably rather than wildly churning raw streams."
    ]
  },
  {
    id: "pl-050",
    num: 50,
    moduleId: "mod-05",
    title: "Multi-Tenant Customer-Facing Embedded Analytics API (Tinybird / ClickHouse)",
    tagline: "Turning real-time SQL over Kafka + ClickHouse streams cleanly into authenticated, rate-limited JSON REST endpoints for SaaS UIs.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["SaaS Usage Dashboards", "API Developer Consoles", "Embedded Tenant Billing"],
    companies: [
      { name: "Modern Developer & SaaS Platforms", role: "Shipping sub-100ms customer analytics tabs directly inside web apps via parameterized ClickHouse/Tinybird SQL pipes.", spotlight: true }
    ],
    articles: [
      { title: "Building Multi-Tenant Real-Time Analytics APIs on ClickHouse & Kafka", outlet: "Tinybird / ClickHouse Blog", url: "https://clickhouse.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Multi-Tenant Product Events", tech: "Webhooks, API Gateways, SaaS App", detail: "Tagged strictly with immutable `org_id` / `tenant_id` attributes." },
        { layer: "Ingest", name: "High-Throughput HTTP/Kafka", tech: "Events HTTP API -> Kafka", detail: "Streams JSON/NDJSON usage events directly from product microservices." },
        { layer: "Sort & Store", name: "Tenant-Clustered OLAP", tech: "ClickHouse (`ORDER BY (org_id, ts)`)", detail: "Physically co-locates each customer's bytes contiguously on disk." },
        { layer: "Materialize", name: "Incremental MV Pipes", tech: "Tinybird / ClickHouse Pipes", detail: "Maintains hourly/daily rollups automatically for fast customer billing & usage graphs." },
        { layer: "API Gateway", name: "Token-Scoped REST Layer", tech: "Parameterized SQL Endpoints + JWT", detail: "Enforces mandatory `org_id = jwt.org_id` row isolation at query execution." },
        { layer: "Serve", name: "Customer SaaS Web UI", tech: "React / Next.js Charts", detail: "Renders interactive usage, latency, and billing analytics in <50ms!" }
      ],
      altPath: "Noisy Whale Tenant Query Spike -> Per-Token Concurrency Limit Isolates Neighbor Tenants"
    },
    softwareLevels: [
      { level: "Clustering Key", pick: "`ORDER BY (org_id, ts)` vs. `(ts, org_id)`", whyUpperHand: "Putting `org_id` FIRST means querying 1 customer reads ~10 KB instead of scanning 1 TB across all customers!" },
      { level: "Delivery Layer", pick: "SQL-to-REST Gateway vs. Exposing Raw BI Embeds", whyUpperHand: "Full UI freedom matching your product design without sluggish iframe BI embeds or per-viewer SaaS licensing fees." }
    ],
    superiority: {
      beats: "Embedding Sluggish Snowflake-Backed BI iFrames Inside Customer-Facing Web Applications",
      whySuperior: "100x faster UX (<50ms API responses), zero per-customer BI viewer licensing costs, and strict per-tenant isolation.",
      beatenBy: "Postgres Read Replicas for early SaaS startups with <50M total telemetry rows where Postgres already sits ready.",
      ruleOfThumb: "Put `tenant_id` FIRST in ClickHouse's `ORDER BY` key when serving customer-facing dashboards—not timestamp!"
    },
    metrics: { throughput: "50K+ events/s; 1K+ tenant API req/s", costProfile: "$ Serverless / Predictable Tier", opsBurden: "Low", consistency: "Sub-Second Append + Tenant Partitioning" },
    pros: ["Turns SQL analytics directly into production customer REST APIs cleanly", "No noisy-neighbor slowdowns when `org_id` leads primary sort keys", "Matches native app UI seamlessly without ugly BI iframe wrappers"],
    cons: ["Requires disciplined SQL parameterization and JWT validation to prevent tenant data leakage", "Cross-tenant global admin queries become slower when `org_id` leads primary sort order", "Heavy backfill schema migrations need twin backfill tables"],
    tips: [
      "ALWAYS maintain TWO projections/materialized views if both single-tenant SaaS UIs (`ORDER BY (org_id, ts)`) AND internal global ops queries (`ORDER BY (ts, region)`) hit the same dataset!",
      "Enforce `tenant_id` directly inside cryptographically verified JWT claims on the API tier—never accept `org_id` from client query params blindly."
    ]
  }
];
