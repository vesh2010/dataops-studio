module.exports = [
  {
    id: "pl-001",
    num: 1,
    moduleId: "mod-01",
    title: "Managed SaaS Cloud ELT (Connectors -> Warehouse -> dbt)",
    tagline: "Zero-infrastructure SaaS extraction feeding SQL-first Medallion models inside elastic cloud data warehouses.",
    difficulty: "Foundational",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["Relational SaaS APIs", "CRM & Billing Tables", "Structured JSON"],
    companies: [
      { name: "Wayfair", role: "Enterprise analytics engineering migrating legacy scripts into versioned dbt SQL DAGs.", spotlight: true },
      { name: "Shopify (Analytics Tier)", role: "High-volume e-commerce analytics powered by modular dbt models and cloud warehouses.", spotlight: false },
      { name: "Monzo (GTM & Ops Marts)", role: "ELT SaaS & operational tables combined with dbt transformations for self-serve BI.", spotlight: false }
    ],
    articles: [
      { title: "How Modern Analytics Teams Scale dbt + Airflow + Snowflake Pipelines", outlet: "Medium / dbt Engineering", url: "https://www.getdbt.com" },
      { title: "Shopify Data Science & Analytics Engineering Stack", outlet: "Shopify Engineering", url: "https://shopify.engineering" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "SaaS & App DBs", tech: "Stripe, Salesforce, Postgres", detail: "Operational sources exposing REST APIs or logical replication cursors." },
        { layer: "Ingest", name: "Managed ELT Sync", tech: "Airbyte / Fivetran / Stitch", detail: "Handles OAuth, API rate limits, pagination, and auto schema evolution." },
        { layer: "Storage (Raw)", name: "Bronze RAW Schema", tech: "Snowflake / BigQuery RAW", detail: "Immutable append-only raw landing tables on elastic cloud object storage." },
        { layer: "Transform", name: "SQL Medallion DAG", tech: "dbt Core / Cloud", detail: "Transforms Bronze -> Silver -> Gold star schemas with SQL tests." },
        { layer: "Orchestrate", name: "Workflow Control", tech: "Airflow / Dagster", detail: "Triggers downstream dbt models right after connector syncs succeed." },
        { layer: "Serve", name: "BI & Executive Marts", tech: "Looker / Superset / Sigma", detail: "Sub-second cached BI queries over pre-modeled Gold fact tables." }
      ],
      altPath: "Schema Drift / Sync Error -> Dead-Letter Raw Variant + PagerDuty/Slack Alert"
    },
    softwareLevels: [
      { level: "Ingest", pick: "Fivetran / Airbyte", whyUpperHand: "Eliminates maintaining hundreds of fragile API connectors; adapts automatically when SaaS vendors add fields." },
      { level: "Warehouse", pick: "Snowflake / BigQuery", whyUpperHand: "Decoupled elastic compute scales linearly without provisioning disks or vacuuming indexes." },
      { level: "Transform", pick: "dbt Core", whyUpperHand: "Brings git PR reviews, SQL modularity, lineage docs, and data tests vs. unversioned stored procedures." },
      { level: "Orchestrator", pick: "Airflow / Dagster", whyUpperHand: "Dependency-aware retries and backfills outperform isolated cron scripts." }
    ],
    superiority: {
      beats: "Custom Python Cron ETL Scripts & Legacy On-Premise SSIS Packages",
      whySuperior: "10x faster onboarding for new SaaS sources, near-zero infrastructure ops, and full SQL git lineage.",
      beatenBy: "CDC + Flink Streaming (for sub-minute latency) or Open Iceberg Lakehouse (above ~50-100 TB where warehouse compute/MAR costs surge).",
      ruleOfThumb: "Use as your default analytical foundation when SLAs are >= 15 minutes and data is primarily tabular/SaaS."
    },
    metrics: { throughput: "10M - 5B rows/day", costProfile: "$$ Pay per query/slot + MAR connector volume", opsBurden: "Very Low", consistency: "Periodic Snapshot / Eventual" },
    pros: ["Fastest engineering velocity for analytics teams", "Automatic schema lineage and SQL testing in dbt", "Elastic compute separation scales effortlessly"],
    cons: ["Monthly Active Row (MAR) pricing spikes on high-churn event logs", "Poor fit for sub-second streaming or unstructured blobs", "Full-refresh SQL models silently burn warehouse credits"],
    tips: [
      "Cluster large incremental fact tables by your MERGE join/date predicate so Snowflake/BigQuery skips 99% of micro-partitions.",
      "Route noisy clickstream/logs directly to object storage (S3/GCS) instead of paying per-row SaaS connector MAR fees.",
      "Enable Slim CI (`dbt build --select state:modified+`) in PR checks to cut warehouse CI compute by 75%+."
    ]
  },
  {
    id: "pl-002",
    num: 2,
    moduleId: "mod-01",
    title: "GitOps CLI ELT Pipeline (Meltano + Singer -> BigQuery -> dbt)",
    tagline: "Version-controlled, YAML-driven open-source extraction eliminating UI click-ops across dev, staging, and prod.",
    difficulty: "Foundational",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["SaaS & DB Extracts", "Structured Telemetry", "Config-as-Code Syncs"],
    companies: [
      { name: "GitLab Data Team", role: "Built and standardized Meltano + dbt CI/CD workflows for transparent enterprise data ops.", spotlight: true },
      { name: "Open-Source SaaS Startups", role: "Run containerized Singer taps/targets inside GitLab CI or Kubernetes cron.", spotlight: false }
    ],
    articles: [
      { title: "Airbyte vs Meltano: Declarative CLI ELT Architecture Case Studies", outlet: "Medium / Airbyte & Data Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "SaaS & Postgres DBs", tech: "Salesforce, Zendesk, PG", detail: "Business systems exposed via Singer-spec tap endpoints." },
        { layer: "Ingest", name: "Singer Tap Container", tech: "Meltano (`meltano.yml`)", detail: "Stateless Dockerized tap outputting typed JSONL + bookmark state." },
        { layer: "Buffer", name: "Singer State Backend", tech: "GCS / S3 / Postgres State", detail: "Stores incremental replication keys per stream cleanly." },
        { layer: "Load", name: "Singer Target Loader", tech: "target-bigquery / snowflake", detail: "Batches JSONL records into cloud warehouse staging tables." },
        { layer: "Transform", name: "GitOps SQL Models", tech: "dbt Core Plugin", detail: "Unified `meltano run` executes extract-load immediately followed by dbt." },
        { layer: "Serve", name: "BI & Internal Reporting", tech: "Looker / Preset", detail: "Deterministic environment parity from PR branch to production." }
      ],
      altPath: "Tap Crash -> Preserve Last Singer State JSON -> Resume Without Full Resync"
    },
    softwareLevels: [
      { level: "Ingest", pick: "Meltano + Singer SDK", whyUpperHand: "100% file/GitOps configurable (`meltano.yml`) with ephemeral branches vs. GUI-only point-and-click SaaS tools." },
      { level: "Compute Engine", pick: "BigQuery Serverless", whyUpperHand: "Zero idle cluster cost; pays purely for bytes/slots scanned during scheduled batch windows." },
      { level: "Packaging", pick: "Containerized Runners", whyUpperHand: "Runs identically on developer laptops, GitHub Actions, or Kubernetes workers." }
    ],
    superiority: {
      beats: "Opaque GUI-Only ETL Tools Without Git Branch Parity",
      whySuperior: "True software engineering workflows (code review, isolated PR staging, zero vendor lock-in) for extract-load definitions.",
      beatenBy: "Airbyte Cloud / Fivetran when your team lacks Python engineers to patch niche Singer taps.",
      ruleOfThumb: "Pick when platform engineers want every connector, transform, and secret treated strictly as versioned code."
    },
    metrics: { throughput: "1M - 500M rows/day", costProfile: "$ Compute + Container Runtime Only", opsBurden: "Low-Medium", consistency: "At-Least-Once with Cursor Dedup" },
    pros: ["Everything lives in Git with isolated dev/stage/prod parity", "Zero SaaS MAR connector licensing markup", "Easy custom Python Singer taps with the Meltano SDK"],
    cons: ["Smaller community connector catalog than Airbyte or Fivetran", "Python dependency conflicts across taps require isolated virtualenvs/containers", "No built-in UI for non-technical analysts"],
    tips: [
      "Always store Meltano state (`meltano state`) in a shared backend (S3/GCS/Postgres DB) rather than ephemeral container disks.",
      "Use Singer batch messages or Arrow-based targets where available instead of line-by-line JSON parsing for large tables.",
      "Pin exact tap PyPI/git commit hashes in `meltano.yml` so upstream updates never break prod silently."
    ]
  },
  {
    id: "pl-003",
    num: 3,
    moduleId: "mod-01",
    title: "Cloud Zero-ETL Native DB-to-Warehouse Mirror",
    tagline: "Cloud-provider-managed storage replication beaming OLTP database writes into analytical tables without ETL code.",
    difficulty: "Foundational",
    latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Transactional OLTP Tables", "High-Integrity Orders & Accounts", "Normalized Schemas"],
    companies: [
      { name: "AWS SaaS & Fintechs", role: "Aurora MySQL/Postgres Zero-ETL mirroring straight into Amazon Redshift Serverless.", spotlight: true },
      { name: "Google Cloud AlloyDB Users", role: "AlloyDB/Cloud SQL federated/Zero-ETL analytical syncs into BigQuery.", spotlight: false }
    ],
    articles: [
      { title: "Zero-ETL Integrations vs Traditional CDC Pipelines", outlet: "Medium / Cloud Data Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Cloud OLTP Database", tech: "Amazon Aurora / RDS", detail: "Primary production transactional store handling application reads/writes." },
        { layer: "Replication", name: "Storage-Layer Seeding", tech: "AWS Internal Log Shipping", detail: "Reads engine storage log under the hood without running heavy `SELECT *` queries." },
        { layer: "Transport", name: "Managed Control Plane", tech: "AWS Zero-ETL Service", detail: "Automatically handles DDL schema changes, initial snapshot, and continuous delta merge." },
        { layer: "Storage", name: "Read-Only Mirror DB", tech: "Amazon Redshift Target DB", detail: "Auto-managed columnar destination continuously caught up within 5-15 seconds." },
        { layer: "Transform", name: "Downstream Materialized Views", tech: "Redshift MV / dbt", detail: "Joins replicated OLTP tables into star schemas and aggregates." },
        { layer: "Serve", name: "Near-Real-Time Ops BI", tech: "QuickSight / Tableau", detail: "Live operational dashboards without touching production OLTP read replicas." }
      ],
      altPath: "Incompatible DDL / Target Pause -> Auto Reseed Specific Partition"
    },
    softwareLevels: [
      { level: "Replication", pick: "Cloud Native Zero-ETL", whyUpperHand: "Zero Kafka/Debezium clusters to operate, patch, or monitor for lag/schema breakage." },
      { level: "Analytics Engine", pick: "Redshift / BigQuery", whyUpperHand: "Auto-creates destination schemas and propagates `ALTER TABLE` DDLs transparently." }
    ],
    superiority: {
      beats: "Nightly `pg_dump`/Snapshot ETL Jobs & Single-Cloud Debezium Setup Overhead",
      whySuperior: "Delivers 10-second analytical freshness from OLTP databases with zero pipeline infrastructure or Glue/Spark code.",
      beatenBy: "Debezium + Kafka (for multi-cloud portability, PII masking in-flight, or complex event fan-out to microservices/ML).",
      ruleOfThumb: "Best when both source OLTP and warehouse live inside the same cloud vendor and you want raw tables mirrored fast."
    },
    metrics: { throughput: "Up to multi-TB/day OLTP changes", costProfile: "$$ Storage + Target Warehouse Compute", opsBurden: "Ultra Low", consistency: "Transactional Snapshot Isolation" },
    pros: ["Near-zero operational maintenance", "Seconds-level freshness without polling production tables", "Handles schema evolution automatically"],
    cons: ["Tight cloud vendor lock-in (AWS-to-AWS or GCP-to-GCP)", "Cannot transform, filter, or tokenize PII *before* landing in warehouse", "Limited support for non-cloud legacy DBs or multi-sink fan-out"],
    tips: [
      "Apply table inclusion/exclusion filters at integration setup so temporary staging or audit tables don't waste Redshift storage.",
      "Wrap mirrored tables in `dbt` views/incremental models so BI consumers stay shielded if upstream app teams rename columns.",
      "Monitor OLTP binlog/WAL retention limits—long-paused integrations can otherwise bloat primary DB disk."
    ]
  },
  {
    id: "pl-004",
    num: 4,
    moduleId: "mod-01",
    title: "Lean Local-First Vectorized Pipeline (Polars + DuckDB + dbt)",
    tagline: "Single-node Rust & vectorized C++ execution processing 10M-500M rows in seconds for near-zero cloud cost.",
    difficulty: "Foundational",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["Parquet Lakes (1GB - 500GB)", "CSV/JSON Exports", "Metric Snapshots"],
    companies: [
      { name: "Startups & Lean DE Teams", role: "Replacing idle multi-thousand-dollar Snowflake/Spark clusters for sub-terabyte workloads.", spotlight: true },
      { name: "MotherDuck Hybrid Deployments", role: "Local DuckDB dev pipelines promoting seamlessly to cloud DuckDB/S3 Parquet.", spotlight: false }
    ],
    articles: [
      { title: "The Modern Local-First Analytics Stack: DuckDB, Polars, and dbt-duckdb", outlet: "Medium / DEV Community", url: "https://dev.to" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Object Storage Files", tech: "S3 / GCS / Local Parquet", detail: "Raw partitioned Parquet, CSV, or NDJSON datasets." },
        { layer: "Pre-Process", name: "Lazy Multithreaded ETL", tech: "Polars (Rust LazyFrame)", detail: "Predicate pushdown + SIMD streaming parses & normalizes messy JSON/CSV." },
        { layer: "Storage / Engine", name: "In-Process Vector OLAP", tech: "DuckDB (`.duckdb` / Iceberg)", detail: "Columnar vectorized SQL engine streaming data out-of-core beyond RAM." },
        { layer: "Transform", name: "Embedded SQL Marts", tech: "dbt-duckdb / dbt-polars", detail: "Compiles standard dbt models executing cleanly inside a single GitHub Action/Fargate task." },
        { layer: "Publish", name: "Partitioned Parquet Output", tech: "S3 Zstd Parquet / R2", detail: "Writes Hive/Iceberg-partitioned Parquet back to object storage." },
        { layer: "Serve", name: "BI / Embedded Analytics", tech: "Evidence / Superset / API", detail: "Ultra-fast dashboards or static/serverless analytical APIs." }
      ],
      altPath: "OOM / Huge Join Spill -> DuckDB Temporary Disk Spill Directory"
    },
    softwareLevels: [
      { level: "DataFrame Prep", pick: "Polars (Rust)", whyUpperHand: "5-30x faster and 4x lower memory than single-threaded Pandas; avoids JVM startup overhead vs. Spark for <500 GB." },
      { level: "OLAP SQL Engine", pick: "DuckDB", whyUpperHand: "Vectorized multi-core SQL in a single embedded library; reads S3 Parquet directly via `httpfs` with zero cluster ops." },
      { level: "Modeling", pick: "dbt-duckdb", whyUpperHand: "Reuses standard dbt SQL skillsets locally at 0 cloud credit cost." }
    ],
    superiority: {
      beats: "Over-Provisioned Spark EMR Clusters & Idle Cloud Warehouses on Medium Datasets",
      whySuperior: "Processes 50 GB datasets on one 16-vCPU VM in seconds for pennies instead of managing multi-node clusters.",
      beatenBy: "Apache Spark / Snowflake / Trino when single datasets exceed single-node NVMe/RAM bounds (>1 TB hot shuffles) or demand 100+ concurrent writers.",
      ruleOfThumb: "Ask 'Does my active working dataset fit under ~500 GB compressed Parquet?' If yes, DuckDB + Polars beats distributed clusters on cost and speed."
    },
    metrics: { throughput: "100 GB/hr - 2 TB/hr on 1 beefy node", costProfile: "$ Minimal VM / Serverless Run", opsBurden: "Very Low", consistency: "Single-Writer ACID File/Parquet" },
    pros: ["Blazing local iteration speed with zero cloud bill", "Zero cluster orchestration, JVM tuning, or cold boot lag", "Out-of-core execution avoids crashing when data slightly exceeds RAM"],
    cons: ["Single-writer concurrency limit on `.duckdb` database files", "Not built for high-QPS customer-facing transactional writes", "Network bottleneck if pulling unindexed raw text from remote S3 without predicate pushdown"],
    tips: [
      "Always write intermediate files as Zstd-compressed Parquet (~128 MB-256 MB row groups) so Polars/DuckDB skip unneeded columns and stats.",
      "Use Polars `.sink_parquet()` lazy streaming mode rather than `.collect()` when cleaning oversized NDJSON dumps.",
      "Keep `.duckdb` ephemeral inside CI/CD compute tasks and export durable Gold tables directly to S3 Parquet or Iceberg."
    ]
  },
  {
    id: "pl-005",
    num: 5,
    moduleId: "mod-01",
    title: "Code-First Python Declarative Pipeline (dlt -> Open Lake / Warehouse)",
    tagline: "Lightweight Pythonic schema inference, automatic JSON normalization, and incremental state without framework bloat.",
    difficulty: "Foundational",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["Nested REST APIs", "Custom Internal Endpoints", "Dynamic JSON Payloads"],
    companies: [
      { name: "Taktile & Agile Fintechs", role: "Replacing sprawling custom requests/pandas scripts with maintainable `dlt` Python pipelines.", spotlight: true },
      { name: "Modern Platform Startups", role: "Syncing nested API responses straight into DuckDB, BigQuery, or Delta/Iceberg.", spotlight: false }
    ],
    articles: [
      { title: "Writing Clean Python Ingestion with dlt + DuckDB/Iceberg", outlet: "Medium / Modern Data Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "REST / GraphQL Endpoints", tech: "Custom APIs, Webhooks, S3", detail: "Nested, messy JSON arrays with evolving schemas." },
        { layer: "Extract", name: "Python Generator Source", tech: "dlt `@dlt.resource`", detail: "Yields paginated batches lazily with built-in HTTP retry & incremental cursor state." },
        { layer: "Normalize", name: "Schema Inferrer & Flattener", tech: "dlt Normalizer", detail: "Auto-flattens nested lists into child relational tables with `_dlt_parent_id` keys." },
        { layer: "Storage", name: "Typed Lakehouse / DW", tech: "Iceberg / Snowflake / DuckDB", detail: "Loads parquet/staging batches with schema contracts enforced." },
        { layer: "Transform", name: "SQL Modeling Layer", tech: "dbt / SQL Views", detail: "Joins auto-normalized child tables into clean reporting entities." },
        { layer: "Alert", name: "Schema Contract Alerts", tech: "Slack Schema Change Alerts", detail: "Alerts engineers or freezes evolution on breaking types." }
      ],
      altPath: "Unexpected New Field / Contract Violation -> Quarantine Variant Column or Halt Run"
    },
    softwareLevels: [
      { level: "Ingest", pick: "dlt (data load tool)", whyUpperHand: "Pip-installable Python library requiring 30 lines instead of Java/Docker Airbyte infrastructure for custom APIs." },
      { level: "Storage", pick: "Apache Iceberg / BigQuery", whyUpperHand: "Captures schema history natively without manual `ALTER TABLE` scripts." }
    ],
    superiority: {
      beats: "Raw `requests` + `pandas.to_sql()` Scripts",
      whySuperior: "Built-in incremental cursor checkpoints, nested array normalization, merge write-dispositions, and memory-safe streaming.",
      beatenBy: "Managed SaaS Connectors (Fivetran) when connecting 50 standard B2B SaaS apps with zero desire to touch Python.",
      ruleOfThumb: "Reach for `dlt` whenever a team needs custom Python API/internal data pipelines running inside Lambda, Airflow, or GitHub Actions."
    },
    metrics: { throughput: "100K - 100M events/run", costProfile: "$ Serverless Lambda / Cloud Run", opsBurden: "Low", consistency: "Incremental Cursor + MERGE" },
    pros: ["Zero server runtime — imports directly in any Python environment", "Automatically flattens deeply nested JSON into queryable tables", "Built-in schema contracts prevent silent type corruption"],
    cons: ["Requires Python maintenance unlike click-only managed SaaS tools", "Very high-throughput binary logs still belong in Debezium/Kafka", "CPU-bound normalization on giant JSON blobs benefits from Arrow/Parquet bypass"],
    tips: [
      "Use `@dlt.resource(write_disposition='merge', primary_key='id')` with `dlt.sources.incremental('updated_at')` for clean idempotent reruns.",
      "Attach `schema_contract={'columns': 'freeze'}` on strict financial tables to catch upstream breaking renames early.",
      "Stream straight to Arrow tables when extracting DB queries via `connectorx` + `dlt` for 10x faster loads."
    ]
  },
  {
    id: "pl-006",
    num: 6,
    moduleId: "mod-01",
    title: "Monolith Sharded RDBMS -> Data Lake Batch Offload",
    tagline: "Moving heavy analytical scans safely off production sharded PostgreSQL/MySQL databases onto cheap object storage.",
    difficulty: "Intermediate",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["Sharded OLTP Tables", "High-Row-Count History", "Normalized Relational Data"],
    companies: [
      { name: "Instagram (Sharded PG Era)", role: "Federated/offloaded analytics from sharded Postgres fleets into distributed Hadoop/Spark/Presto lakes.", spotlight: true },
      { name: "Slack / Early Fintechs", role: "Periodic read-replica extraction separating OLTP user traffic from heavy analytical SQL.", spotlight: false }
    ],
    articles: [
      { title: "Sharded PostgreSQL at Scale & Analytical Lake Offloading", outlet: "Medium / Instagram Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Sharded Prod OLTP", tech: "Read Replicas (PG/MySQL)", detail: "Dedicated read-only replicas protecting primary transactional write latency." },
        { layer: "Ingest", name: "Parallel Shard Extractor", tech: "Spark JDBC / Airbyte / Sqoop", detail: "Partitioned range queries across shard IDs (`WHERE shard_id = k`)." },
        { layer: "Staging", name: "Partitioned Parquet Zone", tech: "AWS S3 / GCS Landing", detail: "Compacted snappy/zstd Parquet partitioned by snapshot date & shard." },
        { layer: "Transform", name: "Distributed Union & Clean", tech: "Apache Spark / Trino", detail: "Consolidates 100s of logical shards into global unified fact tables." },
        { layer: "Storage", name: "Lakehouse Tables", tech: "Iceberg / Hive on S3", detail: "Supports petabyte historical analytics without touching OLTP storage." },
        { layer: "Serve", name: "Interactive SQL Engine", tech: "Presto / Trino / BI", detail: "Analysts run arbitrary full-table scans safely off production." }
      ],
      altPath: "Replica Lag Spike -> Backoff Read Concurrency & Resume by Cursor Checkpoint"
    },
    softwareLevels: [
      { level: "Extraction", pick: "Parallel Spark JDBC vs. Single Thread", whyUpperHand: "Splits range reads by primary key across executors so multi-terabyte shards copy in minutes instead of days." },
      { level: "Query Engine", pick: "Trino / Presto", whyUpperHand: "Queries across globally unioned shards effortlessly compared to painful cross-shard Postgres FDW." }
    ],
    superiority: {
      beats: "Running Analytical `GROUP BY` Queries Directly on Production Read Replicas",
      whySuperior: "Eliminates replica replication lag, table bloat, and CPU starvation while unifying hundreds of shards into one query plane.",
      beatenBy: "Debezium CDC Streaming (`pl-011`) when continuous sub-minute freshness is required or deletes must be captured without full scans.",
      ruleOfThumb: "Use batch replica offload when CDC is forbidden on legacy DB shards, transitioning later to WAL/binlog CDC."
    },
    metrics: { throughput: "1 TB - 50 TB/night across shards", costProfile: "$$ Ephemeral Spark/EMR Compute", opsBurden: "Medium", consistency: "Read-Replica Cutoff Point" },
    pros: ["Unifies hundreds of application DB shards into one analytical table", "Completely shields production user-facing databases from analytical query spikes", "Simple mental model with bounded batch windows"],
    cons: ["Hard deletes vanish silently between batch snapshots unless soft-delete flags exist", "Large full scans can still stress read replicas during nightly windows", "Latency stuck at hourly/daily refresh schedules"],
    tips: [
      "ALWAYS extract from a dedicated analytics read replica with a `max_standby_streaming_delay` tuned cleanly—never hit primaries.",
      "Avoid `OFFSET`/`LIMIT` pagination during DB extraction; use keyset cursors (`WHERE id > last_id ORDER BY id`) for O(1) seek speed.",
      "Enforce consistent UTC cutoff timestamps (`updated_at < window_end`) across all shards before kicking off downstream Spark unions."
    ]
  },
  {
    id: "pl-007",
    num: 7,
    moduleId: "mod-01",
    title: "Async High-Concurrency API -> Object Storage -> Warehouse Bulk Copy",
    tagline: "Decoupling slow rate-limited external APIs from fast database ingestion using async staging files and bulk COPY.",
    difficulty: "Intermediate",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["External Vendor Feeds", "Nested Pagination APIs", "Ad-Tech & Partner Metrics"],
    companies: [
      { name: "Ad-Tech & RevOps Data Platforms", role: "Ingesting Google Ads, Meta Marketing, and NetSuite APIs reliably at multi-account scale.", spotlight: true },
      { name: "Enterprise FinOps Pipelines", role: "Pulling multi-cloud AWS/GCP/Azure billing exports into centralized warehouse staging.", spotlight: false }
    ],
    articles: [
      { title: "Asyncio API Extraction + S3 Bulk COPY Patterns for Data Engineers", outlet: "Medium / Towards Data Science", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Rate-Limited APIs", tech: "HTTP/2 REST & GraphQL", detail: "Partner APIs enforcing 429 limits, sliding tokens, and async report jobs." },
        { layer: "Extract", name: "Token-Bucket Async Pool", tech: "Python `asyncio` / `httpx`", detail: "Fetches thousands of endpoints concurrently respecting per-tenant rate headers." },
        { layer: "Stage", name: "Immutable Land Zone", tech: "S3 Raw Gzipped NDJSON/Parquet", detail: "Stores raw vendor payloads untouched so transform bugs never require re-fetching APIs." },
        { layer: "Ingest Load", name: "Mass Parallel Bulk Load", tech: "Snowflake `COPY INTO` / Snowpipe", detail: "Loads millions of rows in seconds from staged cloud files." },
        { layer: "Transform", name: "Deduplicate & Parse", tech: "dbt VARIANT JSON Parse", detail: "Extracts typed columns and `QUALIFY ROW_NUMBER()` deduplicates retries." },
        { layer: "Serve", name: "Attribution & ROI Marts", tech: "Tableau / PowerBI", detail: "Joins external spend against internal conversion facts." }
      ],
      altPath: "HTTP 429/5xx -> Exponential Jitter Backoff + Per-Endpoint Cursor Checkpoint"
    },
    softwareLevels: [
      { level: "Extractor", pick: "`asyncio` + `tenacity`", whyUpperHand: "Handles 100x concurrent I/O-bound HTTP calls per CPU core vs. blocking synchronous Python `requests` loops." },
      { level: "Staging", pick: "S3 Raw Archive", whyUpperHand: "Prevents losing expensive/rate-limited API fetches when downstream warehouse schema parsing fails." },
      { level: "Loader", pick: "Bulk `COPY INTO` / Storage Integration", whyUpperHand: "Orders of magnitude faster and cheaper than row-by-row SQL `INSERT` statements." }
    ],
    superiority: {
      beats: "Synchronous `INSERT INTO` Scripts Calling APIs Row-by-Row",
      whySuperior: "Cleanly isolates flaky network retries (extract) from deterministic SQL parsing (load/transform) via S3 staging.",
      beatenBy: "Webhook Streaming Push (`Kafka` -> `Flink`) when partners offer reliable push webhooks instead of polling REST APIs.",
      ruleOfThumb: "Never transform inside an API extractor—persist raw responses to object storage first, then bulk-load."
    },
    metrics: { throughput: "5M - 500M API records/day", costProfile: "$ Low serverless compute + minimal DW load", opsBurden: "Medium", consistency: "Idempotent File + Dedup MERGE" },
    pros: ["Replayability without hammering rate-limited external vendor APIs", "Zero partial database corruption during HTTP outages", "Orders-of-magnitude faster bulk warehouse loading"],
    cons: ["Requires engineering rate-limiter logic and token refresh handling", "Schema breaks arrive inside raw NDJSON and must be handled downstream", "Not suited for streaming latency under a few minutes"],
    tips: [
      "Target 100 MB - 250 MB compressed chunk sizes before running Snowflake `COPY INTO` for maximum parallel file-reader throughput.",
      "Always honor the `Retry-After` HTTP response header with jitter so multiple workers don't thundering-herd a vendor gateway.",
      "Stamp every staged file path with `dt=YYYY-MM-DD/run_id=...` so reprocessing a single bad day is trivially deterministic."
    ]
  },
  {
    id: "pl-008",
    num: 8,
    moduleId: "mod-01",
    title: "Auditable SCD Type 2 History Pipeline (dbt Snapshots / Merge)",
    tagline: "Reconstructing exact historical point-in-time dimensions from mutable operational state tables cleanly.",
    difficulty: "Foundational",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["Mutable Customer Tiers", "Account Status & Pricing Tables", "Audit-Regulated State"],
    companies: [
      { name: "Monzo Bank", role: "Built hundreds of reproducible BigQuery + dbt models tracking exact historical account/user states.", spotlight: true },
      { name: "Fintech & Insurance Analytics", role: "Preserving exact policy, pricing tier, and KYC status valid at the moment any historical event occurred.", spotlight: false }
    ],
    articles: [
      { title: "Monzo Data Stack: BigQuery, dbt, and Reproducible Financial Analytics", outlet: "Monzo Engineering / Medium", url: "https://monzo.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Mutable Dimension Sync", tech: "Customer / Subscription Table", detail: "Current-state database table that overwrites `plan_tier` or `status` in place." },
        { layer: "Ingest", name: "Periodic State Capture", tech: "ELT / Warehouse Stage", detail: "Captures latest state snapshot on deterministic hourly/daily cadence." },
        { layer: "Transform (SCD2)", name: "Diff & Validity Ranges", tech: "dbt `snapshot` (`valid_from`, `valid_to`)", detail: "Detects column/timestamp diffs, closes old rows, and opens new valid ranges." },
        { layer: "Storage", name: "Historical Dimension Table", tech: "BigQuery / Snowflake Mart", detail: "Contains complete timeline (`is_current`, `dbt_valid_from`, `dbt_valid_to`)." },
        { layer: "Join Layer", name: "Point-in-Time Fact Join", tech: "dbt Intermediate Models", detail: "Joins events on `event_ts BETWEEN valid_from AND COALESCE(valid_to, '9999-12-31')`." },
        { layer: "Serve", name: "Cohort & Compliance BI", tech: "Looker / Audit Reports", detail: "Delivers historically accurate ARR/churn numbers that never drift retroactively." }
      ],
      altPath: "Deleted Record Handling (`invalidate_hard_deletes=True`) -> Close Historical Validity Window"
    },
    softwareLevels: [
      { level: "Versioning Engine", pick: "dbt Snapshots vs. Hand-Coded SQL Merge", whyUpperHand: "Standardizes surrogate keys (`dbt_scd_id`), hash checks (`check_cols`), and gapless intervals without bug-prone manual MERGE SQL." },
      { level: "Storage", pick: "Columnar Warehouse Partitioned", whyUpperHand: "Handles range joins cleanly when clustered by entity key + validity bounds." }
    ],
    superiority: {
      beats: "Direct Foreign-Key Joins Against Overwritten Dimension Tables",
      whySuperior: "Prevents silent historical rewriting (e.g., an enterprise upgrade today rewriting 2024 cohort revenue retroactively).",
      beatenBy: "True Binlog CDC History (`pl-011`) when multiple state flips happen *within* one batch interval (e.g., user upgrades and downgrades in 2 minutes).",
      ruleOfThumb: "Every mutable business entity (`users`, `subscriptions`, `pricing`) used for historical cohorts or compliance needs SCD2 snapshots or CDC logs."
    },
    metrics: { throughput: "1M - 200M rows/snapshot run", costProfile: "$ Minimal SQL MERGE cost", opsBurden: "Very Low", consistency: "Half-Open Interval Guarantee `[from, to)`" },
    pros: ["Restores accurate point-in-time historical reporting", "Eliminates manual MERGE edge-case bugs (overlapping timestamps)", "Built-in `check_cols` support even when source tables lack `updated_at`"],
    cons: ["Misses rapid multiple updates happening between scheduled snapshot runs", "Range joins (`BETWEEN`) are slower than equi-joins at multi-billion row scale", "Snapshot tables must NEVER be rebuilt destructively from scratch"],
    tips: [
      "Prefer `strategy='timestamp'` with a reliable `updated_at` over `strategy='check'` on wide tables to avoid full-row hash overhead.",
      "Always treat dbt snapshot tables as stateful production artifacts—never run `--full-refresh` on history you cannot regenerate from raw logs!",
      "Use half-open intervals (`ts >= valid_from AND ts < valid_to`) so boundary timestamps never match two rows."
    ]
  },
  {
    id: "pl-009",
    num: 9,
    moduleId: "mod-01",
    title: "Multi-Region Data Residency & Cross-Account Sync Pipeline",
    tagline: "Enforcing regional GDPR/sovereignty isolation before sharing anonymized aggregates globally.",
    difficulty: "Intermediate",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["Global User Telemetry", "PII + Billing Ledgers", "Regional Silos (EU/US/APAC)"],
    companies: [
      { name: "Global SaaS (Canva / Slack Pattern)", role: "Keeps raw regional PII inside sovereign AWS regions while feeding anonymous global metrics.", spotlight: true },
      { name: "Multinational Fintechs", role: "Regional GDPR/DPDP compliance hubs pushing anonymized aggregates centrally.", spotlight: false }
    ],
    articles: [
      { title: "Cross-Region Compliance & Data Localization Pipelines", outlet: "Canva Engineering / Medium", url: "https://www.canva.dev" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Regional App Cells", tech: "US-East / EU-Central / AP DBs", detail: "Regional databases locked inside sovereign country VPCs." },
        { layer: "Ingest", name: "In-Region Lake Sink", tech: "Regional Kafka/Airbyte -> S3", detail: "Raw PII never leaves the regional boundary during capture." },
        { layer: "Transform (Local)", name: "PII Hash, Redact & Aggregate", tech: "In-Region Spark / dbt", detail: "Drops emails/IPs, tokenizes IDs, or computes k-anonymous rollups inside region." },
        { layer: "Replicate", name: "Encrypted Cross-Region Transfer", tech: "S3 CRR + KMS / Snowflake Replication", detail: "Replicates ONLY cleared non-PII tables across regional control planes." },
        { layer: "Storage (Global)", name: "Unified Global Gold Mart", tech: "Central Warehouse / Iceberg", detail: "Combines global sanitized operational KPIs safely." },
        { layer: "Serve", name: "Global Exec & Finance BI", tech: "BI / Global Forecasting", detail: "Executive reporting without cross-border regulatory violations." }
      ],
      altPath: "GDPR Erasure Request -> In-Region Crypto-Shredding Before Global Sync"
    },
    softwareLevels: [
      { level: "Transfer", pick: "S3 Cross-Region Replication + KMS", whyUpperHand: "Native encrypted AWS backbone transfer with IAM boundary guarantees vs. ad-hoc cross-region DB queries." },
      { level: "Privacy Engine", pick: "In-Region Compute + Deterministic HMAC", whyUpperHand: "Strips PII *before* bytes cross regional VPC borders." }
    ],
    superiority: {
      beats: "Pulling Raw Global Data Into One US Warehouse & Hoping Permissions Hold",
      whySuperior: "Passes strict European/APAC compliance audits by physically keeping PII confined in-region.",
      beatenBy: "Single-Region Global Lake when regulatory residency laws do not apply.",
      ruleOfThumb: "Transform & de-identify inside the region of origin *before* cross-region replication."
    },
    metrics: { throughput: "100 GB - 10 TB/day per region", costProfile: "$$ Cross-region egress + multi-region compute", opsBurden: "Medium-High", consistency: "Regional Cutoff Synchronized" },
    pros: ["Strict GDPR / sovereign data residency compliance", "Isolates regional outages cleanly", "Global analytics remain unified without legal risk"],
    cons: ["Cross-region cloud data transfer egress fees add up fast", "Duplicated ingestion & staging infra per region", "Cross-region debugging requires federated access control"],
    tips: [
      "Compress with Zstd and aggregate to hourly/daily grain in-region to slash cross-region AWS egress bills by 10x.",
      "Share a rotated hardware-backed KMS HMAC salt selectively when pseudonymous global joins are legally approved.",
      "Never store raw regional S3 buckets without AWS SCP policies denying public/cross-region raw export."
    ]
  },
  {
    id: "pl-010",
    num: 10,
    moduleId: "mod-01",
    title: "Serverless Partition-Projected Cloud Log Analytics Pipeline",
    tagline: "Zero-crawler serverless querying directly over high-volume S3 logs using partition projection and Athena/BigQuery external tables.",
    difficulty: "Foundational",
    latencyTier: "Batch (15m-24h)",
    dataKind: ["ALB/CloudFront Access Logs", "VPC Flow Logs", "High-Volume Audit Archives"],
    companies: [
      { name: "AWS & Cloud Infrastructure Teams", role: "Querying billions of daily ALB/CloudFront/CloudTrail logs cleanly without warehouse ingestion cost.", spotlight: true },
      { name: "Security & Cost Analytics Teams", role: "On-demand investigation of historical S3 logs via Athena/Trino.", spotlight: false }
    ],
    articles: [
      { title: "Cost-Effective Serverless Data Pipelines with Glue, Athena & Partition Projection", outlet: "Medium / AWS Data Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Edge & Cloud Logs", tech: "CloudFront / ALB / CloudTrail", detail: "Continuously emits raw gzipped logs directly into date-prefixed S3 paths." },
        { layer: "Compaction", name: "Serverless Compaction Job", tech: "AWS Glue / DuckDB Lambda", detail: "Converts thousands of tiny text log files into big Parquet partitions." },
        { layer: "Catalog", name: "Zero-Crawler Metadata", tech: "Glue Catalog + Partition Projection", detail: "Computes S3 partition paths mathematically without `MSCK REPAIR` or crawlers." },
        { layer: "Storage", name: "Columnar S3 Lake", tech: "S3 Parquet (Zstd)", detail: "Stores years of logs at ~$23/TB/month with zero cluster idle spend." },
        { layer: "Compute", name: "Pay-Per-TB SQL Engine", tech: "Amazon Athena / Trino", detail: "Serverless Presto engine scanning only pruned date/hour folders & columns." },
        { layer: "Serve", name: "Security & Traffic Ad-Hoc BI", tech: "Athena Console / Grafana", detail: "On-demand security forensics and cost attribution." }
      ],
      altPath: "Missing Partition / Malformed Line -> Athena `IGNORE_MALFORMED_JSON` & DLQ Prefix"
    },
    softwareLevels: [
      { level: "Metadata", pick: "Partition Projection vs. Glue Crawlers", whyUpperHand: "Eliminates costly slow crawler runs over millions of hourly S3 folders; prunes partitions in milliseconds." },
      { level: "Query Engine", pick: "Amazon Athena", whyUpperHand: "Zero compute overhead between infrequent security or operational log investigations." }
    ],
    superiority: {
      beats: "Loading Sporadically Queried Infrastructure Logs Into Always-On ElasticSearch or Snowflake",
      whySuperior: "Zero idle storage/indexing RAM costs—you only pay ~$5 per TB scanned on rare queries.",
      beatenBy: "ClickHouse Observability (`pl-062`) when dashboards query logs continuously every few seconds.",
      ruleOfThumb: "Use Partition Projection + Parquet + Athena for logs queried ad-hoc or archived >30 days."
    },
    metrics: { throughput: "1 TB - 50 TB logs/day", costProfile: "$ Pure object storage + per-scan pricing", opsBurden: "Ultra Low", consistency: "Append-Only Eventual File Visibility" },
    pros: ["Virtually zero cost when queries aren't running", "No Hive metastore bloat or crawler failures on deep date partitions", "Scales seamlessly to petabytes of raw archives"],
    cons: ["Higher query latency (seconds) unsuitable for live sub-second alerting UIs", "Small gzipped files cripple query performance unless compacted to Parquet", "No ACID updates/deletes unless wrapped in Iceberg"],
    tips: [
      "Always compact tiny incoming CloudTrail/ALB text files into ~128 MB Parquet files to cut Athena query scans and bills by 20x-50x.",
      "Always include explicit partition predicates (`WHERE date >= '2026-01-01'`) in every query so Partition Projection doesn't reject or scan all prefixes.",
      "Use S3 Lifecycle Intelligent-Tiering or Glacier Instant Retrieval for audit partitions older than 90 days."
    ]
  }
];
