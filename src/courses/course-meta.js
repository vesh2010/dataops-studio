module.exports = {
  modules: [
    {
      id: "mod-01",
      num: 1,
      track: "de",
      title: "Batch Ingestion, Modern ELT & Lean Compute",
      shortTitle: "Batch & Modern ELT",
      range: "#1 - #10",
      summary: "From managed SaaS connectors and Snowflake/BigQuery dbt DAGs to DuckDB & Polars local-first pipelines."
    },
    {
      id: "mod-02",
      num: 2,
      track: "de",
      title: "Change Data Capture (CDC) & Event-Driven Sync",
      shortTitle: "CDC & Event Sync",
      range: "#11 - #20",
      summary: "Zero-impact binlog/WAL capture with Debezium, outbox publishing, and financial ledger CDC deduplication."
    },
    {
      id: "mod-03",
      num: 3,
      track: "de",
      title: "Real-Time Stream Processing & Kappa Architectures",
      shortTitle: "Streaming & Kappa",
      range: "#21 - #30",
      summary: "Netflix Keystone, Spotify Scio/Beam, Uber uForwarder, Flink watermarks, CEP, and stateful stream compute."
    },
    {
      id: "mod-04",
      num: 4,
      track: "de",
      title: "Open Data Lakehouse & Table Format Internals",
      shortTitle: "Open Lakehouses",
      range: "#31 - #40",
      summary: "Apache Iceberg, Delta Lake, and Apache Hudi internals: CoW vs. MoR, hidden partitioning, WAP, and Polaris."
    },
    {
      id: "mod-05",
      num: 5,
      track: "de",
      title: "Sub-Second Real-Time OLAP & High-Concurrency Analytics",
      shortTitle: "Real-Time OLAP",
      range: "#41 - #50",
      summary: "ClickHouse, Apache Pinot, and Apache Druid architectures serving millions of queries/sec at Cloudflare, Uber & Walmart."
    },
    {
      id: "mod-06",
      num: 6,
      track: "de",
      title: "ML Feature Stores, Distributed Training & Vector/RAG",
      shortTitle: "ML, Features & RAG",
      range: "#51 - #60",
      summary: "Eliminating training-serving skew, sequence embeddings, Ray/Spark chunking, pgvector pre-filtering, and Qdrant/Milvus."
    },
    {
      id: "mod-07",
      num: 7,
      track: "de",
      title: "Observability, Logs, Traces & SRE Telemetry",
      shortTitle: "Observability & SRE",
      range: "#61 - #70",
      summary: "OpenTelemetry, Rust-based Vector VRL routing, ClickStack 100x log cost cuts, tail sampling, and Agoda 1.8T/day ingress."
    },
    {
      id: "mod-08",
      num: 8,
      track: "de",
      title: "Trillion-Scale Messaging, Storage Overhauls & Ops",
      shortTitle: "Hyperscale Messaging",
      range: "#71 - #80",
      summary: "Discord Cassandra->ScyllaDB overhaul, multi-region MirrorMaker 2, webhook backoff queues, CERN EOS & Wikimedia."
    },
    {
      id: "mod-09",
      num: 9,
      track: "de",
      title: "Governance, Semantic Layers, Quality & Reverse ETL",
      shortTitle: "Quality & Governance",
      range: "#81 - #90",
      summary: "Airbnb Minerva metric layer, Schema Registry contracts, Great Expectations/Soda circuit breakers, OpenLineage & FinOps."
    },
    {
      id: "mod-10",
      num: 10,
      track: "de",
      title: "Edge, IoT, Geospatial, Graph & Specialized Domains",
      shortTitle: "Edge, IoT & Graph",
      range: "#91 - #100",
      summary: "MQTT/NATS/Redpanda -> QuestDB + Neo4j fraud rings, H3 ride matching, NASA COG/STAC, Clean Rooms & Sovereign Lakehouses."
    },
    {
      id: "dev-mod-01",
      num: 11,
      track: "devops",
      title: "CI/CD Pipelines, Merge Queues & Release Engineering",
      shortTitle: "CI/CD & Releases",
      range: "D#1 - D#10",
      summary: "Ephemeral PR previews, affected monorepo caching, OIDC keyless CI, Blue-Green, Argo Rollouts canaries & OpenFeature flags."
    },
    {
      id: "dev-mod-02",
      num: 12,
      track: "devops",
      title: "GitOps, Kubernetes Delivery & Supply Chain Security",
      shortTitle: "GitOps & SLSA",
      range: "D#11 - D#20",
      summary: "ArgoCD ApplicationSets, Flux OCI pull sync, SLSA L3 Cosign signing, Syft/Grype SBOM gates, Kyverno & ARC runners."
    },
    {
      id: "dev-mod-03",
      num: 13,
      track: "devops",
      title: "Terraform & IaC Architecture (10-Yr Principal Patterns)",
      shortTitle: "Terraform & IaC",
      range: "D#21 - D#30",
      summary: "Blast-radius layered states, Terragrunt/Stacks, create_before_destroy safety, landing zones, OPA/Infracost PRs, moved blocks & Crossplane."
    },
    {
      id: "dev-mod-04",
      num: 14,
      track: "devops",
      title: "Kubernetes Internals, Scheduling & Pod Lifecycle",
      shortTitle: "K8s Internals",
      range: "D#31 - D#40",
      summary: "etcd Raft loops, Cilium eBPF dataplane, QoS & OOM defense, Multi-AZ Topology Spread, preStop zero-502 drains, Restricted PSS & upgrades."
    },
    {
      id: "dev-mod-05",
      num: 15,
      track: "devops",
      title: "Kubernetes Scaling, Service Mesh & Internal Platforms",
      shortTitle: "K8s Scaling & Mesh",
      range: "D#41 - D#50",
      summary: "Karpenter Spot consolidation, KEDA lag autoscaling, HPA+VPA harmony, Gateway API, Istio Ambient/Linkerd, Backstage & multi-cluster cells."
    },
    {
      id: "dev-mod-06",
      num: 16,
      track: "devops",
      title: "Cloud Networking, DNS, Load Balancing & Edge Security",
      shortTitle: "Networking & Edge",
      range: "D#51 - D#60",
      summary: "Hub-Spoke Transit Gateway, free S3 Gateway Endpoints/PrivateLink, Anycast BGP failover, L4 DSR + L7 Envoy, Zero-Trust Access & IPv6."
    },
    {
      id: "dev-mod-07",
      num: 17,
      track: "devops",
      title: "Secrets, Pod Identity Federation & DevSecOps",
      shortTitle: "Secrets & Zero Trust",
      range: "D#61 - D#70",
      summary: "Vault dynamic DB leases, AWS Pod Identity / IMDSv2 hop-limit=1, ESO, KMS envelope encryption, Falco eBPF, JIT PAM & WORM compliance."
    },
    {
      id: "dev-mod-08",
      num: 18,
      track: "devops",
      title: "Multi-Region High Availability, Chaos & Overload Defense",
      shortTitle: "HA, DR & Chaos",
      range: "D#71 - D#80",
      summary: "Active-Active vs Warm Standby RPO/RTO, Raft consensus fencing, Chaos GameDays, load shedding, Redis token buckets, stampedes & K8s probes."
    },
    {
      id: "dev-mod-09",
      num: 19,
      track: "devops",
      title: "Production Observability, SRE SLOs & Cloud FinOps",
      shortTitle: "SRE & FinOps",
      range: "D#81 - D#90",
      summary: "Multi-window error budgets, OTel tail sampling, VictoriaMetrics/Mimir cardinality, Vector edge logs, continuous eBPF profiling, OpenCost & ICS."
    },
    {
      id: "dev-mod-10",
      num: 20,
      track: "devops",
      title: "Stateful Databases, Messaging Ops & Sovereign Edge",
      shortTitle: "DB & Messaging Ops",
      range: "D#91 - D#100",
      summary: "Patroni HA Postgres, Expand-Contract online migrations, Logical upgrade cutover, Kafka KRaft, SQS vs RabbitMQ Quorum, Valkey/Redis & Talos."
    }
  ],
  famousDuels: [
    { id: "duel-1", title: "DE: Cloud ELT (dbt + Snowflake) vs. Keystone Streaming (Kafka + Flink + Iceberg)", left: "pl-001", right: "pl-021" },
    { id: "duel-2", title: "DE: Lean Local-First (Polars + DuckDB) vs. Distributed Lakehouse (Spark 3 + Iceberg)", left: "pl-004", right: "pl-031" },
    { id: "duel-3", title: "DE: Edge OLAP (ClickHouse) vs. User-Facing OLAP (Apache Pinot)", left: "pl-041", right: "pl-042" },
    { id: "duel-4", title: "DE: CDC Streaming (Debezium -> Flink) vs. Periodic Monolith Offload", left: "pl-012", right: "pl-006" },
    { id: "duel-5", title: "DevOps: ArgoCD Pull GitOps vs. CI Push Kubectl Pipelines", left: "dev-011", right: "dev-004" },
    { id: "duel-6", title: "DevOps: Terraform Layered State vs. Crossplane Kubernetes Control Plane", left: "dev-021", right: "dev-030" },
    { id: "duel-7", title: "DevOps: Karpenter JIT Consolidation vs. KEDA Queue Scale-to-Zero", left: "dev-041", right: "dev-042" },
    { id: "duel-8", title: "DevOps: Istio Ambient Mode (mTLS) vs. Cilium eBPF Kernel Networking", left: "dev-045", right: "dev-032" },
    { id: "duel-9", title: "DevOps: Hub-Spoke Transit Gateway vs. PrivateLink Endpoints", left: "dev-051", right: "dev-052" },
    { id: "duel-10", title: "DevOps: Patroni Postgres HA vs. Expand-Contract Zero-Downtime Migrations", left: "dev-091", right: "dev-092" }
  ],
  latencyTiers: [
    "Sub-Second (<1s)",
    "Near-Real-Time (1s-60s)",
    "Sub-Minute (<60s)",
    "Micro-Batch (1m-15m)",
    "Batch (15m-24h)",
    "CI / Rollout (<5m)",
    "Zero-Downtime Rollout",
    "Real-Time Reconciliation",
    "Scheduled / Infra Apply",
    "Scheduled / Daily Sync",
    "Incident Recovery (<2m)",
    "Global Multi-Region"
  ]
};
