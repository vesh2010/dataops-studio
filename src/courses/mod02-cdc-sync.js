module.exports = [
  {
    id: "pl-011",
    num: 11,
    moduleId: "mod-02",
    title: "Log-Based CDC Pipeline (MySQL/Postgres -> Debezium -> Kafka)",
    tagline: "Zero-query database replication streaming row-level INSERT/UPDATE/DELETE mutations directly from WAL/binlogs.",
    difficulty: "Intermediate",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Transactional OLTP Mutations", "Inventory & Order States", "Live Buyer Signals"],
    companies: [
      { name: "Shopify", role: "Real-time buyer signal data pipeline for Shopify Inbox using Debezium binlog CDC + schema versioning.", spotlight: true },
      { name: "Pinterest", role: "Replaced heavy batch database dumps with CDC streaming for live catalog freshness.", spotlight: false }
    ],
    articles: [
      { title: "Building a Real-time Buyer Signal Data Pipeline for Shopify Inbox", outlet: "Shopify Engineering", url: "https://shopify.engineering" },
      { title: "Change Data Capture with Debezium and Kafka Architecture", outlet: "Medium / Data Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Primary RDBMS", tech: "MySQL Binlog / Postgres WAL", detail: "Transactional DB committing ACID changes sequentially to write-ahead logs." },
        { layer: "Capture", name: "Log Reader Connector", tech: "Debezium (Kafka Connect)", detail: "Reads low-level binary logs passively without running `SELECT` polling queries." },
        { layer: "Contract", name: "Schema Registry", tech: "Avro / Protobuf Registry", detail: "Tracks backward/forward schema versions across evolving table DDLs." },
        { layer: "Buffer", name: "Durable Commit Log", tech: "Apache Kafka Topics", detail: "Stores before/after row envelopes per table ordered by primary key." },
        { layer: "Transform", name: "Stream Enrichment", tech: "Flink / Kafka Streams", detail: "Unwraps envelopes, filters PII, and joins lookup streams." },
        { layer: "Serve", name: "Downstream Read Models", tech: "Snowflake / Search / Microservices", detail: "Updates caches, analytics tables, and reactive UIs within 1-2 seconds." }
      ],
      altPath: "Corrupt Envelope / Schema Break -> Kafka Connect DLQ Topic + Debezium Snapshot Reseed"
    },
    softwareLevels: [
      { level: "CDC Engine", pick: "Debezium", whyUpperHand: "Captures hard `DELETE`s and rapid intermediate `UPDATE`s accurately at sub-second latency without adding query load to OLTP CPUs." },
      { level: "Broker", pick: "Apache Kafka", whyUpperHand: "Replays mutations to multiple independent downstream consumers without hitting the database multiple times." },
      { level: "Serialization", pick: "Avro + Schema Registry", whyUpperHand: "Shrinks message size by 5x vs. verbose JSON and stops silent schema breaks." }
    ],
    superiority: {
      beats: "Query-Based Polling (`WHERE updated_at > ?`) Every 5 Minutes",
      whySuperior: "Zero read queries on primary OLTP tables, captures every hard delete, and drops freshness from minutes to milliseconds.",
      beatenBy: "Direct App Domain Events when analytics require rich business intent ('OrderRefundedDueToDamage') rather than raw table row diffs.",
      ruleOfThumb: "Use log-based CDC when liberating transactional database tables cleanly without touching legacy application code."
    },
    metrics: { throughput: "50K - 1M+ row changes/sec", costProfile: "$$ Kafka + Connect Cluster", opsBurden: "Medium", consistency: "Per-Partition Causal Order" },
    pros: ["Captures hard deletes and rapid intermediate state transitions", "Minimal overhead on transactional OLTP CPU/IO", "Decouples databases cleanly across many consumers"],
    cons: ["Requires managing Kafka Connect, Debezium heartbeats, and DB log retention", "Table schema `ALTER`s without discipline can stall downstream sinks", "Raw binlog schemas tie closely to internal DB design"],
    tips: [
      "Enable Debezium `heartbeat.interval.ms` on Postgres slots! Otherwise quiet tables freeze the replication slot LSN and fill primary DB disk with un-truncated WAL.",
      "Route CDC topics keyed by Primary Key (`message.key`) so ordered updates for the same row never race across Kafka partitions.",
      "Use Debezium `incremental.snapshot.chunk.size` (DBLog signal table) instead of stopping pipelines when bootstrapping large existing tables."
    ]
  },
  {
    id: "pl-012",
    num: 12,
    moduleId: "mod-02",
    title: "High-Integrity Financial Ledger CDC + Stateful Dedup Pipeline",
    tagline: "Exactly-once stateful stream deduplication and temporal reconciliation for multi-hundred-billion-dollar financial pipelines.",
    difficulty: "Advanced",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Financial Payment Ledgers", "Double-Entry Settlements", "Regulated Reporting"],
    companies: [
      { name: "Stripe", role: "Leveraged Apache Flink for stateful CDC over $640B+ payment flows ensuring strict correctness & coverage.", spotlight: true },
      { name: "PayPal / Square", role: "Immutable ledger replication with end-to-end deterministic reconciliation checks.", spotlight: false }
    ],
    articles: [
      { title: "Squirreling Away $640 Billion: How Stripe Leverages Flink for Change Data Capture", outlet: "Stripe Engineering / Flink Forward", url: "https://stripe.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Sharded Ledger DBs", tech: "MySQL/Mongo/Ledger Stores", detail: "High-volume payment state machines emitting immutable ledger mutations." },
        { layer: "Capture", name: "Financial CDC Capture", tech: "CDC Readers -> Kafka", detail: "Streams transaction log entries tagged with deterministic idempotency keys." },
        { layer: "Buffer", name: "Partitioned Event Log", tech: "Kafka (`read_committed`)", detail: "Durable buffer preserving transaction boundaries per merchant/account." },
        { layer: "Transform", name: "Stateful Flink Dedup & Join", tech: "Apache Flink (RocksDB State)", detail: "Deduplicates at-least-once deliveries, reconciles parent/child leg rows, computes balances." },
        { layer: "Storage", name: "Transactional Lake / DW", tech: "Iceberg / Ledger Warehouse", detail: "Atomic commits verified against double-entry checksum invariants." },
        { layer: "Governance", name: "Completeness Auditor", tech: "Automated Reconciliation Job", detail: "Compares OLTP row counts & dollar sums continuously against sink totals." }
      ],
      altPath: "Balance Invariant Mismatch / Late Leg -> Quarantined Checkpoint State + Automated Audit Replay"
    },
    softwareLevels: [
      { level: "Stream State", pick: "Apache Flink + RocksDB", whyUpperHand: "Maintains multi-terabyte exactly-once checkpointed dedup state across long reconciliation windows compared to stateless workers." },
      { level: "Sink Semantics", pick: "Two-Phase Commit / Iceberg Atomic Append", whyUpperHand: "Guarantees zero partial financial writes even if worker pods crash mid-checkpoint." }
    ],
    superiority: {
      beats: "At-Least-Once Warehouse Merges Without Stateful Auditing",
      whySuperior: "Guarantees dollar-for-dollar exactness, eliminates duplicate accounting rows, and continuously proves source-to-sink ledger parity.",
      beatenBy: "Simple Batch ELT when data tolerates eventual overnight corrections and volume doesn't justify Flink Ops.",
      ruleOfThumb: "Financial ledgers demand BOTH idempotent stateful deduplication AND automated out-of-band completeness reconciliation."
    },
    metrics: { throughput: "100K+ ledger tx/sec", costProfile: "$$$ HA Flink + Large RocksDB SSDs", opsBurden: "High", consistency: "End-to-End Exactly-Once + Reconciled" },
    pros: ["Dollar-accurate financial metrics at near-real-time speed", "Survives network retries and restarts without double-counting", "Continuous completeness audits catch silent gaps automatically"],
    cons: ["Substantial operational complexity maintaining massive Flink RocksDB state checkpoints", "Strict idempotency-key contracts required from upstream producers", "Reprocessing historical ledger bugs requires careful state bootstrapping"],
    tips: [
      "Always pair streaming financial sinks with an out-of-band completeness checker verifying `SUM(amount)` matches source OLTP.",
      "Set careful RocksDB state TTLs tied to settlement windows (e.g., 30-90 days) so Flink state doesn't grow unboundedly over years.",
      "Test Flink checkpoint/savepoint restores regularly via chaos drills before trusting disaster recovery SLAs."
    ]
  },
  {
    id: "pl-013",
    num: 13,
    moduleId: "mod-02",
    title: "Internal Multi-DB Log-Tail CDC + Push Consumer Proxy",
    tagline: "Uber-scale internal binlog ingestion decoupled from Kafka partition limits using push-based consumer proxies.",
    difficulty: "Advanced",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["High-Scale Trip/Order DBs", "Multi-Tenant Schema Logs", "Microservice Storage Streams"],
    companies: [
      { name: "Uber", role: "Built StorageTapper (MySQL/Schemaless CDC) + Kafka + uForwarder to scale beyond Kafka partition concurrency limits.", spotlight: true }
    ],
    articles: [
      { title: "Uber Data Platform: StorageTapper, Kafka, and uForwarder Architecture", outlet: "Uber Engineering Blog", url: "https://www.uber.com/blog/engineering/" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Distributed OLTP Fleets", tech: "MySQL / Uber Schemaless", detail: "Thousands of sharded transactional database instances." },
        { layer: "Capture", name: "Unified Binlog Tapper", tech: "StorageTapper", detail: "Tails storage engine logs and manages snapshot-to-stream handoff at scale." },
        { layer: "Buffer", name: "Multi-Region Kafka", tech: "Apache Kafka Clusters", detail: "Durable pub/sub log spanning multi-DC active-active clusters." },
        { layer: "Dispatch Proxy", name: "Push Consumer Proxy", tech: "uForwarder (gRPC Push)", detail: "Decouples Kafka partition counts from downstream RPC consumer worker scaling." },
        { layer: "Transform / Sink", name: "Stream & Lake Writers", tech: "Flink / Spark + Apache Hudi", detail: "Applies real-time alerts and upserts trip records into Hudi lakes." },
        { layer: "Serve", name: "Analytics & Live Maps", tech: "Presto & Pinot", detail: "Powers operations dashboards and trip billing accuracy." }
      ],
      altPath: "Slow Consumer RPC Head-of-Line Block -> uForwarder Non-Blocking DLQ Retry Topic"
    },
    softwareLevels: [
      { level: "CDC Fleet", pick: "Centralized Control-Plane Tapper", whyUpperHand: "Manages thousands of DB replicas via one config plane instead of fragile standalone Connect clusters." },
      { level: "Consumer Proxy", pick: "uForwarder vs. Native Kafka Poll", whyUpperHand: "Breaks the hard cap where max consumer concurrency <= partition count, and isolates poison pills cleanly." }
    ],
    superiority: {
      beats: "Vanilla Kafka Poll Consumers Tied 1:1 to Partitions with Blocking Retries",
      whySuperior: "Eliminates head-of-line blocking when one downstream RPC fails while keeping Kafka partition counts sane.",
      beatenBy: "Standard Debezium + Kafka Connect for normal company scales (<500 DBs) where extra proxy infrastructure isn't warranted.",
      ruleOfThumb: "Add push/DLQ proxy routing when downstream workers make variable-latency HTTP/RPC calls that stall partition commits."
    },
    metrics: { throughput: "Trillions of DB changes/day", costProfile: "$$$ Custom Infra Scale", opsBurden: "High", consistency: "At-Least-Once + Isolated DLQ" },
    pros: ["Eliminates head-of-line poison-message blocking", "Scales consumer worker pools independently of Kafka partition count", "Seamless active-active failover across clusters"],
    cons: ["High engineering investment only justified at hyperscale", "Out-of-order delivery occurs per-key if strict sequencing is relaxed for DLQ retries", "Complex operational telemetry across proxy tiers"],
    tips: [
      "Even at smaller scale, mimic uForwarder's pattern by routing failed consumer messages to tiered delay topics (`retry-1m`, `retry-1h`) instead of infinite retries.",
      "Always pair centralized CDC platforms with automated heartbeat lag SLAs per critical upstream DB."
    ]
  },
  {
    id: "pl-014",
    num: 14,
    moduleId: "mod-02",
    title: "Transactional Outbox Pattern CDC Publishing",
    tagline: "Guaranteeing atomic state updates between microservice databases and Kafka without fragile 2-phase commits.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Domain Business Events", "Order/Payment State Transitions", "Command Notifications"],
    companies: [
      { name: "E-Commerce & Microservice Platforms", role: "Solving dual-write race conditions cleanly across Java/Go/Python services.", spotlight: true },
      { name: "Event-Driven Payment Processors", role: "Writing domain events into an `outbox` table inside the exact same ACID transaction.", spotlight: false }
    ],
    articles: [
      { title: "Reliable Microservice Event Publishing with the Outbox Pattern and Debezium", outlet: "Medium / Debezium Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "App Service Transaction", tech: "Microservice + Postgres/MySQL", detail: "Commits business entity UPDATE + `INSERT INTO outbox` inside ONE SQL tx." },
        { layer: "Outbox Table", name: "Append-Only Event Row", tech: "`outbox` (id, aggregate_id, payload)", detail: "Stores curated clean domain event schemas rather than leaky internal rows." },
        { layer: "Capture", name: "Outbox Log Miner", tech: "Debezium Outbox Router", detail: "Reads committed outbox rows from WAL and routes by `aggregate_type` topic." },
        { layer: "Buffer", name: "Clean Domain Event Log", tech: "Kafka Domain Topics", detail: "Publishes clean public contracts without exposing internal table schemas." },
        { layer: "Transform", name: "Downstream Consumers", tech: "Flink / Analytics Sinks", detail: "Builds analytics & cross-service workflows with zero dual-write ghosts." },
        { layer: "Cleanup", name: "Partition Drop / Delete", tech: "DB Partition Rotation", detail: "Safely drops committed old outbox chunks without vacuum bloat." }
      ],
      altPath: "App Rollback Before Commit -> Event Never Enters WAL -> Zero Ghost Events Published"
    },
    softwareLevels: [
      { level: "Atomicity Pattern", pick: "Transactional Outbox + Debezium", whyUpperHand: "Solves the impossible 'write DB + publish Kafka' dual-write bug without slow XA/2PC distributed locks." },
      { level: "Schema Hygiene", pick: "Curated Outbox Payload vs. Raw Table CDC", whyUpperHand: "Shields downstream analytics/ML consumers whenever app teams refactor internal DB schemas." }
    ],
    superiority: {
      beats: "App Code Dual-Writing (`db.commit(); kafka.send()`) & Leaky Raw Table CDC",
      whySuperior: "Zero ghost events on rollbacks, zero lost events on pod crashes, and clean domain contracts.",
      beatenBy: "Zero-code Raw CDC (`pl-011`) when you cannot modify third-party/legacy app code to populate an outbox table.",
      ruleOfThumb: "Use Outbox for greenfield core microservices; use Raw CDC for legacy apps you can't alter."
    },
    metrics: { throughput: "5K - 200K domain events/sec", costProfile: "$ Low extra DB write + Debezium", opsBurden: "Low-Medium", consistency: "ACID Atomic with Business Tx" },
    pros: ["Eliminates partial failures between database state and Kafka events", "Clean, decoupled event contracts independent of internal SQL columns", "Sub-second publication latency"],
    cons: ["Requires modifying every service to write outbox rows transactionally", "High-volume outbox tables need automated cleanup/partition dropping to prevent bloat", "Downstream consumers must still handle occasional idempotent duplicate delivery"],
    tips: [
      "Daily-partition your `outbox` table (`PARTITION BY RANGE (created_at)`) and `DROP` old partitions instead of running `DELETE`s that trigger heavy autovacuum.",
      "Use Debezium's `EventRouter` SMT to map `outbox` rows directly to semantic Kafka topic names cleanly."
    ]
  },
  {
    id: "pl-015",
    num: 15,
    moduleId: "mod-02",
    title: "Monolith-to-Microservice Unified CDC & Snowflake/Flink Pipeline",
    tagline: "Extracting high-velocity delivery operations out of relational databases into real-time streaming and cloud warehouses simultaneously.",
    difficulty: "Intermediate",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Delivery & Fulfillment Logs", "Order Lifecycle Updates", "Live ETA Features"],
    companies: [
      { name: "DoorDash", role: "Transitioned fragmented legacy pipelines to unified Kafka + Flink feeding Snowflake, ML features, and Chronosphere.", spotlight: true }
    ],
    articles: [
      { title: "Building Scalable Real-Time Event Processing with Kafka and Flink at DoorDash", outlet: "DoorDash Engineering Blog", url: "https://careersatdoordash.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "App Events & Ops DBs", tech: "Mobile SDK + Postgres/Cockroach", detail: "Live courier GPS, order checkout, and merchant prep status changes." },
        { layer: "Ingest", name: "Unified Event Gateway", tech: "Iguazu Proxy + Debezium CDC", detail: "Validates schemas at ingress before events enter Kafka." },
        { layer: "Buffer", name: "Multi-Use Event Backbone", tech: "Apache Kafka", detail: "Single centralized streaming bus replacing dozens of fragile scripts." },
        { layer: "Transform", name: "Real-Time Flink Fabric", tech: "Apache Flink", detail: "Computes rolling kitchen wait times, anomalies, and normalized records." },
        { layer: "Dual Sink", name: "Warehouse & Feature Store", tech: "Snowflake + Redis/Feature Store", detail: "Updates ML models in real time AND lands structured rows in Snowflake." },
        { layer: "Observability", name: "App Error Routing", tech: "Chronosphere Metrics", detail: "Feeds live SLA & mobile crash dashboards concurrently." }
      ],
      altPath: "Schema Validation Fail at Gateway -> Quarantine Bad Topic Before Corrupting Flink"
    },
    softwareLevels: [
      { level: "Stream Engine", pick: "Apache Flink", whyUpperHand: "Serves sub-second ML feature calculation AND clean warehouse ingestion off one Kafka feed." },
      { level: "Warehouse", pick: "Snowflake Streaming / Snowpipe", whyUpperHand: "Absorbs continuous Flink micro-batches into analyst-ready SQL without separate batch ETL." }
    ],
    superiority: {
      beats: "Siloed Point-to-Point Cron Scripts per Destination",
      whySuperior: "Eliminates duplicate pipeline toil—write and validate events once, consume anywhere across ML, BI, and SRE.",
      beatenBy: "Simple ELT when mobile real-time signals and ML wait-time predictions aren't needed.",
      ruleOfThumb: "Invest in a unified Kafka + Flink gateway once multiple teams duplicate ingestion from the same core apps."
    },
    metrics: { throughput: "Billions of events/day", costProfile: "$$$ Kafka + Flink + Snowflake", opsBurden: "Medium-High", consistency: "At-Least-Once + Schematized" },
    pros: ["Eliminates brittle bespoke integrations between microservices and destinations", "Powers ML inference freshness alongside BI analytics", "Centralizes schema governance cleanly"],
    cons: ["Higher platform staffing required to operate Flink clusters reliably", "Backpressure in one slow sink must be isolated carefully", "Snowflake continuous streaming costs require micro-batch tuning"],
    tips: [
      "Always validate JSON/Protobuf schemas *before* Kafka entry (at an ingestion proxy) so bad client payloads never crash shared Flink jobs.",
      "Flush Snowflake Streaming buffers in 30s-60s batches unless <5s warehouse visibility is worth higher credit burn."
    ]
  },
  {
    id: "pl-016",
    num: 16,
    moduleId: "mod-02",
    title: "Serverless Managed Cloud WAL -> BigQuery Storage Write API",
    tagline: "Zero-Kafka serverless CDC streaming Cloud SQL / Postgres changes directly into BigQuery partitioned tables.",
    difficulty: "Foundational",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Cloud OLTP Transactions", "Fintech Account States", "SaaS App Tables"],
    companies: [
      { name: "GCP Digital Native Teams", role: "Streaming Postgres/MySQL operational tables cleanly into BigQuery via Datastream + Storage Write API.", spotlight: true },
      { name: "Lean Cloud Data Teams", role: "Replacing self-hosted Debezium+Kafka Connect for BigQuery-centric warehouses.", spotlight: false }
    ],
    articles: [
      { title: "Serverless Postgres CDC into BigQuery via Datastream & Storage Write API", outlet: "Medium / Google Cloud", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Managed OLTP DB", tech: "Cloud SQL / RDS Postgres", detail: "Logical replication (`pgoutput` publication) capturing row mutations." },
        { layer: "Capture", name: "Serverless CDC Engine", tech: "Google Cloud Datastream", detail: "Handles historical backfill + continuous WAL streaming without VM ops." },
        { layer: "Staging / Apply", name: "Storage Write CDC Stream", tech: "BigQuery Storage Write API", detail: "Native high-throughput CDC `UPSERT`/`DELETE` merge directly inside BigQuery." },
        { layer: "Storage", name: "Partitioned BQ Raw Tables", tech: "Google BigQuery", detail: "Queryable continuously within ~30-60 seconds of OLTP commit." },
        { layer: "Transform", name: "Incremental SQL Views/dbt", tech: "dbt-bigquery", detail: "Builds downstream analytical marts cleanly without managing Kafka." },
        { layer: "Serve", name: "BI & Operational SQL", tech: "Looker / Data Studio", detail: "Freshness measured in seconds with zero Kafka cluster maintenance." }
      ],
      altPath: "Unsupported Type / Primary Key Missing -> GCS Error Bucket Staging"
    },
    softwareLevels: [
      { level: "CDC Runner", pick: "Cloud Datastream vs. Self-Hosted Debezium", whyUpperHand: "Eliminates Kafka Connect clusters, Zookeeper/KRaft, and JVM scaling tuning completely." },
      { level: "Ingestion API", pick: "BigQuery Storage Write API", whyUpperHand: "Supports native CDC upserts/deletes cleanly and is 50%+ cheaper than legacy `insertAll` streaming." }
    ],
    superiority: {
      beats: "Managing Kafka + Debezium Just to Feed One BigQuery Warehouse",
      whySuperior: "Delivers sub-minute CDC replication to BigQuery with zero infrastructure servers to patch.",
      beatenBy: "Kafka + Debezium + Flink when you ALSO need non-warehouse sinks (Elasticsearch, Redis, microservices) or complex stream joins.",
      ruleOfThumb: "If your ONLY destination for OLTP CDC is BigQuery, avoid running Kafka unless multi-sink fan-out exists."
    },
    metrics: { throughput: "Up to GB/sec CDC changes", costProfile: "$$ Serverless Datastream + BQ Storage", opsBurden: "Ultra Low", consistency: "Ordered by Primary Key Merge" },
    pros: ["Zero servers or Kubernetes pods to maintain", "Seamless historical backfill followed automatically by streaming", "Dramatically lower TCO than operating Kafka just for BI"],
    cons: ["Tight GCP BigQuery lock-in", "Limited multi-destination fan-out compared to Kafka", "Tables must have primary keys for clean upserts/deletes"],
    tips: [
      "Tune BigQuery `max_staleness` on CDC target tables carefully—allowing 5-15 minute background merge intervals cuts BigQuery compute fees dramatically.",
      "Exclude massive immutable audit log tables from CDC Merge and route them append-only instead."
    ]
  },
  {
    id: "pl-017",
    num: 17,
    moduleId: "mod-02",
    title: "Serverless NoSQL Streams -> Firehose -> Iceberg/Parquet Pipeline",
    tagline: "Event-driven DynamoDB change capture flattening JSON payloads into columnar object storage without managing servers.",
    difficulty: "Foundational",
    latencyTier: "Micro-Batch (1m-15m)",
    dataKind: ["Key-Value Session Documents", "Shopping Carts", "Serverless App State"],
    companies: [
      { name: "Serverless AWS Consumer Apps", role: "Capturing DynamoDB item updates via Kinesis Data Streams + Firehose directly into S3 Iceberg/Parquet.", spotlight: true }
    ],
    articles: [
      { title: "DynamoDB Streams to S3 Iceberg Serverless Data Lake Patterns", outlet: "Medium / AWS Serverless", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "NoSQL Key-Value Store", tech: "Amazon DynamoDB", detail: "Millisecond app state mutations emitting ordered shard change records." },
        { layer: "Capture", name: "Change Stream Adapter", tech: "DynamoDB Streams / Kinesis", detail: "Captures OldImage/NewImage JSON diffs automatically with 24h replay." },
        { layer: "Buffer & Flatten", name: "Serverless Stream Router", tech: "Lambda + Data Firehose", detail: "Unmarshals DynamoDB attribute types (`{'S': '...'}`) into clean records." },
        { layer: "Format", name: "Columnar S3 Writer", tech: "Firehose -> Parquet / Iceberg", detail: "Batches 60s-300s buffers into compressed columnar S3 files." },
        { layer: "Transform", name: "Deduplicate Latest State", tech: "Athena / dbt / Glue", detail: "Reconstructs latest key snapshots or historical audit trails." },
        { layer: "Serve", name: "Serverless Analytics", tech: "Athena / QuickSight", detail: "Queries NoSQL history via SQL without touching DynamoDB RCUs." }
      ],
      altPath: "Lambda Deserialize Error -> Firehose S3 Error Prefix for Reprocessing"
    },
    softwareLevels: [
      { level: "Stream Router", pick: "Kinesis Data Firehose", whyUpperHand: "Serverless scaling, automatic compression/Parquet conversion, and S3 batching without managing Kafka brokers." },
      { level: "Storage", pick: "S3 Iceberg / Parquet", whyUpperHand: "Allows full analytical `JOIN`s and `GROUP BY`s that DynamoDB cannot run natively." }
    ],
    superiority: {
      beats: "Running DynamoDB `Scan` Operations for Analytics (Which Exhaust Provisioned Capacity)",
      whySuperior: "Zero read-capacity penalty on live operational DynamoDB tables and 100% serverless billing.",
      beatenBy: "Kafka + Flink when sub-second stream joins across multiple databases are needed.",
      ruleOfThumb: "Never run analytical scans on DynamoDB—mirror DynamoDB Streams through Kinesis/Firehose to Iceberg/Parquet."
    },
    metrics: { throughput: "Up to 100K+ writes/sec per stream", costProfile: "$ Pay-per-GB ingested", opsBurden: "Ultra Low", consistency: "At-Least-Once Per-Shard Order" },
    pros: ["100% serverless zero-infrastructure maintenance", "Avoids expensive DynamoDB table scans", "Natively outputs Parquet/Iceberg ready for Athena or Snowflake"],
    cons: ["DynamoDB Streams keep changes only 24 hours—prolonged outages lose data unless mirrored to Kinesis", "Schema inference can break if NoSQL attributes morph from string to number", "TTL deletes require filtering if unwanted in analytics"],
    tips: [
      "Prefer sending DynamoDB changes to **Kinesis Data Streams** (configurable up to 365-day retention) rather than DynamoDB Streams' rigid 24h window for critical billing tables.",
      "Unwrap DynamoDB Wire JSON (`{\"S\": ...}`) via lightweight Firehose transform Lambda before Parquet conversion."
    ]
  },
  {
    id: "pl-018",
    num: 18,
    moduleId: "mod-02",
    title: "MongoDB Document Oplog CDC -> Kafka -> Columnar Search/OLAP",
    tagline: "Liberating nested document catalogs and polymorphic schemas from MongoDB into fast analytical OLAP engines.",
    difficulty: "Intermediate",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Polymorphic Product Catalogs", "Nested CMS Documents", "Flexible JSON Attributes"],
    companies: [
      { name: "E-Commerce Catalog Platforms", role: "Syncing deeply nested MongoDB product/merchant docs into ClickHouse/Snowflake for BI & faceted analytics.", spotlight: true }
    ],
    articles: [
      { title: "Streaming MongoDB Change Streams to ClickHouse via Kafka Connect", outlet: "ClickHouse Blog / Medium", url: "https://clickhouse.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Document Cluster", tech: "MongoDB Replica Set Oplog", detail: "Primary document store emitting `ChangeStream` resume-token events." },
        { layer: "Capture", name: "Document CDC Source", tech: "Mongo Kafka Connector / Debezium", detail: "Streams full updated documents (`fullDocument: 'updateLookup'`) on mutations." },
        { layer: "Buffer", name: "Partitioned Stream Log", tech: "Apache Kafka", detail: "Buffers uneven burst edits across product/catalog deployments." },
        { layer: "Transform", name: "Flatten & Type Normalize", tech: "ClickHouse Materialized View / Flink", detail: "Extracts core typed columns (`price`, `sku`) + preserves extra attrs in JSON." },
        { layer: "Storage", name: "Columnar Merging Table", tech: "ClickHouse `ReplacingMergeTree`", detail: "Merges updated document versions asynchronously via version/timestamp column." },
        { layer: "Serve", name: "Real-Time Catalog Analytics", tech: "ClickHouse / Search UI", detail: "Sub-100ms aggregations over polymorphic attributes (`JSONExtract`)." }
      ],
      altPath: "Oplog Cursor Eviction During Long Pause -> Automated Full Collection Resync Trigger"
    },
    softwareLevels: [
      { level: "CDC Option", pick: "`updateLookup` Full Doc Mode", whyUpperHand: "Produces complete snapshots per mutation instead of sparse `$set` deltas that require expensive joins downstream." },
      { level: "OLAP Engine", pick: "ClickHouse `ReplacingMergeTree`", whyUpperHand: "De-duplicates mutated document versions cleanly in columnar storage at massive query speed." }
    ],
    superiority: {
      beats: "Running Heavy MongoDB Aggregation Pipelines Directly Against Transactional Secondaries",
      whySuperior: "100x faster multi-million-row analytics and joins without starving app read latency or hitting Mongo RAM caps.",
      beatenBy: "Postgres JSONB + Debezium when relational integrity matters more than document nesting.",
      ruleOfThumb: "Use `ReplacingMergeTree` + `FINAL` (or `argMax` views) to model MongoDB mutable documents cleanly in OLAP."
    },
    metrics: { throughput: "10K - 200K doc ops/sec", costProfile: "$$ Connect + ClickHouse", opsBurden: "Medium", consistency: "Eventual Compaction Deduplication" },
    pros: ["Preserves rich polymorphic nested fields alongside fast columnar SQL columns", "Zero heavy analytical aggregation load on MongoDB primary/secondaries", "Fast incremental freshness"],
    cons: ["MongoDB oplog retention can expire during prolonged outages, forcing full re-sync", "Sparse Mongo updates require `fullDocument` lookup which adds small read load", "Delete tombstones need explicit `is_deleted` flag handling in ReplacingMergeTree"],
    tips: [
      "Always track `_version` + `is_deleted` columns in `ReplacingMergeTree` rather than deleting rows immediately; query via `WHERE is_deleted = 0` after `FINAL` or `argMax`.",
      "Size MongoDB's oplog for >= 72 hours of peak write bursts so weekend consumer maintenance never loses resume tokens."
    ]
  },
  {
    id: "pl-019",
    num: 19,
    moduleId: "mod-02",
    title: "CQRS Materialized View Sync Pipeline (Postgres -> CDC -> Elastic/Redis)",
    tagline: "Eliminating cross-service RPC waterfalls and dual-writes by continuously materializing search & cache read views.",
    difficulty: "Intermediate",
    latencyTier: "Sub-Second (<1s)",
    dataKind: ["Searchable Listings & Profiles", "User Session Authorization", "Low-Latency Lookups"],
    companies: [
      { name: "Yelp / Airbnb / Marketplace Search", role: "Decoupling microservice write databases from full-text search & Redis cache read models via Kafka CDC.", spotlight: true }
    ],
    articles: [
      { title: "CQRS Read-Model Synchronization with Debezium, Kafka, and Elasticsearch", outlet: "Medium / Software Architecture", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Normalized Service DBs", tech: "Orders / Users / Inventory PG", detail: "Normalized microservices owning separate relational schemas." },
        { layer: "Capture", name: "Multi-Table CDC Streams", tech: "Debezium Connectors", detail: "Streams changes from all normalized entities concurrently into Kafka." },
        { layer: "Join Engine", name: "Stateful Stream Denormalizer", tech: "Flink / Kafka Streams", detail: "Joins Orders + Customers + Items in real-time RocksDB state into one JSON doc." },
        { layer: "Cache Sink", name: "Low-Latency KV Store", tech: "Redis / DynamoDB", detail: "Serves single-millisecond user/order lookups by ID." },
        { layer: "Search Sink", name: "Full-Text Inverted Index", tech: "Elasticsearch / OpenSearch", detail: "Powers typo-tolerant faceted UI search." },
        { layer: "Serve", name: "High-QPS Product APIs", tech: "Search & Read APIs", detail: "Zero runtime distributed SQL joins across microservice boundaries." }
      ],
      altPath: "Search Index Version Skew -> Re-index Entire Cache Cleanly by Replaying Compacted Kafka Topics"
    },
    softwareLevels: [
      { level: "Stream Joiner", pick: "Flink / Kafka Streams vs. Runtime API Fan-Out", whyUpperHand: "Pre-computes multi-service joins asynchronously so API reads require 1 fast lookup instead of 6 microservice hops." },
      { level: "Search Engine", pick: "Elasticsearch / OpenSearch", whyUpperHand: "Purpose-built BM25 inverted indexes & geo-distance filters vs. slow `LIKE '%foo%'` Postgres queries." }
    ],
    superiority: {
      beats: "Synchronous API Orchestrators Writing to Postgres + Redis + Elastic Sequentially",
      whySuperior: "Eliminates stale search caches on partial failures and lets you rebuild new Elasticsearch clusters purely from Kafka history.",
      beatenBy: "Single Postgres DB with GIN/tsvector indexes for small-to-medium apps where one database suffices cleanly.",
      ruleOfThumb: "Use CQRS stream materialization when read traffic needs denormalized full-text/sub-10ms views spanning multiple write services."
    },
    metrics: { throughput: "50K+ read-model updates/sec", costProfile: "$$ Flink + Elastic/Redis", opsBurden: "Medium-High", consistency: "Eventual (~200ms - 2s)" },
    pros: ["Sub-10ms read APIs completely isolated from write DB contention", "Zero cross-service runtime failure cascades", "Search index rebuilds happen without downtime via Kafka replay"],
    cons: ["Eventual consistency lag (~500ms) requires careful UI handling right after user edits", "Stream-side multi-table joins amplify state size", "Operating Elastic + Kafka + Redis increases infra surface area"],
    tips: [
      "Always include an explicit `source_lsn` or `version` field in Elasticsearch bulk upserts (`external` versioning) so late replays never overwrite newer edits!",
      "Keep Kafka topics log-compacted (`cleanup.policy=compact`) for entity snapshot streams so rebuilding a search index only scans latest state."
    ]
  },
  {
    id: "pl-020",
    num: 20,
    moduleId: "mod-02",
    title: "Immutable Event-Sourced Ledger Pipeline (Datomic/EventStore -> Lake)",
    tagline: "Capturing natively immutable business facts straight from append-only operational systems into audit-ready lakes.",
    difficulty: "Advanced",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Immutable Banking Transactions", "Audit Trails", "Time-Travel Business State"],
    companies: [
      { name: "Nubank", role: "Leveraged immutable Datomic architectures + Clojure + Kafka to stream clean append-only banking state across 100M+ users.", spotlight: true }
    ],
    articles: [
      { title: "Data Infrastructure at Nubank: Immutable Ledgers, Kafka, and Cloud Lakes", outlet: "Nubank Building / Medium", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Immutable Fact Store", tech: "Datomic / EventStoreDB", detail: "Operational system that strictly appends `(entity, attr, val, tx_time)` facts—never overwrites." },
        { layer: "Stream", name: "Fact Log Publisher", tech: "Kafka Immutable Fact Topics", detail: "Broadcasts immutable transaction logs naturally aligned with event streams." },
        { layer: "Validate", name: "Contract & PII Anonymizer", tech: "Clojure / Flink Consumers", detail: "Enforces strict EDN/Avro schemas and tags sensitive PII fields." },
        { layer: "Storage", name: "Append-Only Data Lake", tech: "S3 Parquet / Iceberg", detail: "Zero painful `MERGE`/upsert contention because history is natively append-only." },
        { layer: "Transform", name: "Temporal Materialization", tech: "Spark / Trino / dbt", detail: "Reconstructs exact balances at any arbitrary historical timestamp effortlessly." },
        { layer: "Serve", name: "Regulators, Risk & Fraud ML", tech: "ML Models & Audit Reports", detail: "Guaranteed historical reproducibility with zero training-serving discrepancy." }
      ],
      altPath: "Incorrect Business Posting -> Append Compensating Correction Event (Never Mutate Past)"
    },
    softwareLevels: [
      { level: "Source Philosophy", pick: "Append-Only Facts vs. In-Place `UPDATE`", whyUpperHand: "Eliminates SCD Type 2 guesswork and race conditions; analytics receives exact causal history automatically." },
      { level: "Lake Ingestion", pick: "Append-Only Iceberg", whyUpperHand: "Cheap sequential S3 writes without expensive Copy-on-Write file rewrites." }
    ],
    superiority: {
      beats: "Nightly Overwrite Snapshots Reconstructed Via Complex SCD2 Diffs",
      whySuperior: "100% lossless auditability, native time travel, and dramatically simpler streaming ingestion because records never mutate in place.",
      beatenBy: "Standard CRUD + Debezium when legacy apps require mutable SQL tables or cannot adopt event-sourcing complexity.",
      ruleOfThumb: "Financial, healthcare, and legal cores gain massive downstream data engineering simplicity from append-only operational ledgers."
    },
    metrics: { throughput: "Tens of millions of ledger facts/hr", costProfile: "$$ Standard Lake + Kafka", opsBurden: "Medium", consistency: "Strictly Immutable Causal Order" },
    pros: ["Zero lost state transitions—every past value remains intact", "Drastically faster append-only data lake ingestion", "Exact point-in-time replay for ML training and compliance audits"],
    cons: ["Requires architectural commitment across backend application teams", "Querying 'current state' requires periodic materialized snapshots for fast BI", "GDPR deletions require crypto-shredding per customer key instead of row deletes"],
    tips: [
      "Build nightly/hourly Iceberg 'current-state' snapshots alongside the immutable fact log so casual BI analysts don't scan full history every query.",
      "Encrypt PII attributes with per-customer KMS data keys (`crypto-shredding`) so GDPR erasure cleanly forgets keys while preserving anonymized immutable ledger totals."
    ]
  }
];
