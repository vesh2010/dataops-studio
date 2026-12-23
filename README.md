# DataOps Studio

Offline-first interactive **SQL & Python Practice Lab (`500` problems)**, **Data Engineering & Senior DevOps Architect Curriculum (`200` visual interactive courses)**, **Tinder-style Portrait Swipe Reels**, and a **Native Kotlin Android App + Home Screen Widget** tailored for Samsung Galaxy S25 Ultra (Android 15 / API 35).

## Key Features

- **500 Interactive Coding Problems (`250` SQL + `250` Python · `11,500` total pts):**
  - **100 Warmup (`5` pts)**, **100 Easy (`10` pts)**, **200 Medium (`25` pts)**, and **100 Tough (`50` pts)** labs across **Data Engineering** and **DevOps / SRE**.
  - Executed 100% client-side offline via **SQLite WASM (`sql.js`)** and **Brython (`Python 3.12`)**.
  - Progressive Hint Deck: hidden Conceptual Hint → incremental Step-by-Step Partial Guide + `___` Scaffold Skeleton → optional Full Solution.
- **200 Visual Interactive Architecture Courses (`100` Data Engineering + `100` Senior DevOps):**
  - **Data Engineering (Modules 1–10):** Batch ELT, CDC (Debezium/Outbox), Streaming/Kappa (Flink/Kafka), Open Lakehouses (Iceberg/Delta/Hudi), Real-Time OLAP (ClickHouse/Pinot/Druid), ML Feature Stores & Vector/RAG, OTel Telemetry, Hyperscale Storage, Data Quality & Governance, Edge/IoT/Graph.
  - **Senior DevOps 10-Yr Architect (Modules 11–20):** Ephemeral PR Previews, GitOps (ArgoCD/Flux) & SLSA L3 Supply Chain Security, Layered Terraform & Crossplane, Kubernetes Internals & Cilium eBPF, Karpenter/KEDA/Gateway API/Istio Ambient, Cloud Networking & Anycast Edge Security, Vault/Pod Identity Zero-Trust, Multi-Region HA/DR & Chaos, SRE Error Budgets & FinOps, and Patroni/Online DDL/Kafka KRaft/Valkey.
  - **Multi-Colored Interactive SVG Diagrams:** Non-purple 6-color architectural blueprints with clickable stages, Mermaid export, real company spotlights, Head-to-Head Comparator, and 400+ Field Tips Advisor.
- **Fullscreen Portrait Swipe Reels & Spaced Repetition:**
  - Right swipe (**Learned ✓**) awards `+15 XP`, builds your daily streak (`5`/day goal + automatic Streak Shields), and marks course completion; Left swipe (**Review Later ↺**) re-queues into spaced review.
- **Native Galaxy S25 Ultra Android App + Home Screen Widget (`android-app/`):**
  - `compileSdk 35` / `targetSdk 35` (`minSdk 26`) with Android 15 edge-to-edge display-cutout & keyboard inset handling, offline `WebViewAssetLoader`, haptic feedback bridge, and **Topic of the Day** (`4x2` resizable One UI Home Screen widget with daily rotation, 3-stage color chips, live streak counter, **Next ↻**, and Swipe Reel deep-link).
- **Cross-Device Sync & Offline Retention:**
  - Automatic local persistence (`localStorage` + `IndexedDB`) across restarts, JSON import/export backup, plus optional **Supabase Auth & Cloud Sync**.

## Download & Install (Release 0.1)

Download `DataOps-Studio-S25-Ultra.apk` from [**Releases → v0.1**](../../releases/tag/v0.1) on your Android device, install it, and pin **Topic of the Day (DE & DevOps)** from your Home Screen Widgets drawer.

## Local Development & Building

```powershell
# 1. Install dependencies
npm install

# 2. Validate all 500 problems, 200 courses, and emit Python harness
npm run validate

# 3. Build single-file index.html, Cloudflare dist-web/, and sync Android web assets + widget_topics.json
npm run build:all
```

### Building the Android APK (`android-app/`)

```powershell
# Sync web assets & res/raw/widget_topics.json first
npm run build:android

# Build APK (requires JDK 17 + Android SDK Platform 35 / Build-Tools 35.0.0)
cd android-app
./gradlew assembleDebug
```

Outputs `android-app/app/build/outputs/apk/debug/app-debug.apk`.
