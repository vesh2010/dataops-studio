module.exports = [
  {
    id: "dev-001", num: 101, track: "devops", moduleId: "dev-mod-01",
    title: "Ephemeral PR Preview Environments (Branch-Per-Deploy + Auto-TTL)",
    tagline: "Spins up isolated full-stack preview URLs per pull request and tears them down automatically on merge/close.",
    difficulty: "Foundational", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["Pull Requests", "Docker Images", "K8s Namespaces"],
    companies: [
      { name: "Vercel & Netlify Platforms", role: "Pioneered immutable preview URLs per Git branch so QA and PMs review live builds before merge.", spotlight: true },
      { name: "Linear / Figma Product Teams", role: "Ephemeral backend + DB seeded namespaces eliminated shared staging bottlenecks.", spotlight: false }
    ],
    articles: [
      { title: "Replacing Bottlenecked Staging Servers With Ephemeral Preview Environments", outlet: "Medium / Platform Engineering", url: "https://medium.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "PR Opened / Pushed", tech: "GitHub PR Event + Branch SHA", detail: "Developer pushes feature branch triggering webhook with commit SHA and PR number." },
        { layer: "Build CI", name: "Fast Layer Build", tech: "GitHub Actions + BuildKit Cache", detail: "Compiles container tagged with PR SHA in under 90s using remote layer cache." },
        { layer: "Orchestrate", name: "Namespace / Route Gen", tech: "Helm / Crossplane + PR Slug", detail: "Templates isolated `pr-482` namespace plus ephemeral DB branch or seed schema." },
        { layer: "Network", name: "Wildcard TLS Routing", tech: "Envoy Gateway + ExternalDNS", detail: "Provisions `pr-482.preview.company.dev` with Let's Encrypt wildcard cert." },
        { layer: "Verify", name: "PR Comment + E2E Smoke", tech: "Playwright + PR Bot Status", detail: "Posts live preview link directly onto GitHub PR and runs E2E checks." },
        { layer: "Monitor", name: "TTL / Merge Reaper", tech: "PR Closed Webhook + Kyverno TTL", detail: "Deletes namespace, DNS record, and volume snapshots automatically on close." }
      ],
      altPath: "Orphaned PR (>7d Idle) -> Scheduled Reaper Deletes Namespace & Reclaims Cloud Cost"
    },
    softwareLevels: [
      { level: "CI Runner", pick: "GitHub Actions / Buildkite", whyUpperHand: "Native PR metadata (`github.event.pull_request`) + concurrency cancel-in-progress stops wasted builds." },
      { level: "Runtime", pick: "K8s Namespaces / Cloudflare Previews", whyUpperHand: "Sub-second namespace provisioning vs. 20-minute VM/Terraform cloning." },
      { level: "Database", pick: "Neon Branching / Seeded Docker PG", whyUpperHand: "Copy-on-write DB branching gives realistic data in 1s without copying terabytes." }
    ],
    superiority: {
      beats: "Single Shared Mutable Staging Environment",
      whySuperior: "Eliminates 'who broke staging?' merge queues and lets 20 engineers test incompatible migrations concurrently.",
      beatenBy: "Production Feature Flags + Canary (for 1,000-service monoliths too heavy to spin up per PR).",
      ruleOfThumb: "Use whenever shared staging contention slows PR reviews; always pair with an idle TTL reaper so dev bills stay flat."
    },
    metrics: { throughput: "50-500 previews/day", costProfile: "$ Low with TTL auto-sleep", opsBurden: "Low", consistency: "Isolated per-PR SHA" },
    pros: ["Zero staging environment queues between teams", "Catches UI/routing bugs before merging to main", "Safe DB migration dry-runs per PR"],
    cons: ["Heavy stateful microservice graphs still need mocked/shared dependencies", "Forgetting teardown automation leaks cloud cost fast"],
    tips: ["Always set `concurrency: { group: 'pr-${{ github.event.number }}', cancel-in-progress: true }` to abort stale pushes immediately.", "Store shared downstream mocks in a read-only base namespace so previews only boot modified services."]
  },
  {
    id: "dev-002", num: 102, track: "devops", moduleId: "dev-mod-01",
    title: "Trunk-Based Monorepo CI With Affected-Graph Remote Caching",
    tagline: "Rebuilds only changed dependency subgraphs using SHA-keyed CAS caches, turning 45-minute CI runs into 90 seconds.",
    difficulty: "Intermediate", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["DAG Tasks", "Build Artifacts", "Test Logs"],
    companies: [
      { name: "Google (Blaze) & Meta (Buck2)", role: "Monorepo builds serving tens of thousands of engineers via remote execution caches.", spotlight: true },
      { name: "Uber & Airbnb Frontend/Backend Teams", role: "Migrated siloed repos into affected-graph monorepos cutting duplicate CI work by 80%.", spotlight: false }
    ],
    articles: [
      { title: "Scaling Monorepo CI to 1000s of Daily Commits With Bazel Remote Cache", outlet: "Engineering Blogs / Medium", url: "https://bazel.build" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Short-Lived Trunk PR", tech: "Git Diff vs `origin/main`", detail: "Small PRs (<24h lifetime) target `main` directly without long-lived release branches." },
        { layer: "Transform", name: "Affected DAG Resolver", tech: "Bazel / Nx / Turborepo Graph", detail: "Computes transitive dependents touched by changed files, skipping untouched targets." },
        { layer: "Storage", name: "Remote CAS Object Cache", tech: "Buildbarn / S3 Remote Cache", detail: "Hashes inputs + compiler versions to restore exact pre-built outputs in milliseconds." },
        { layer: "Build CI", name: "Sharded Parallel Test Grid", tech: "4-16 Ephemeral CI Workers", detail: "Splits remaining uncached unit/integration suites by historical runtime duration." },
        { layer: "Verify", name: "Hermetic Artifact Signoff", tech: "Coverage + Lint + Typecheck", detail: "Publishes green commit status required by branch protection rules." },
        { layer: "Publish", name: "Atomic Multi-Service Tag", tech: "Git SHA Container Matrix", detail: "Tags only modified deployable targets onto main." }
      ],
      altPath: "Remote Cache Corruption / Poisoning -> Read-Only PR Cache + Write-Only Main Cache Separation"
    },
    softwareLevels: [
      { level: "Build Orchestrator", pick: "Bazel / Turborepo / Nx", whyUpperHand: "Content-addressed hashing guarantees identical inputs never recompile twice across developers and CI." },
      { level: "Cache Store", pick: "S3 / GCS / Cloudflare R2", whyUpperHand: "Read-heavy cache pulls cost pennies compared to re-running 32-vCPU compile workers." }
    ],
    superiority: {
      beats: "GitFlow Long-Lived Branches & Rebuild-Everything CI Scripts",
      whySuperior: "Avoids merge-hell Friday nights and skips 85% of redundant compile/test steps.",
      beatenBy: "Polyrepo independence when distinct orgs ship incompatible languages/release schedules.",
      ruleOfThumb: "PR workers must only READ from main's remote cache (`RO`), while trusted `main` builds WRITE (`RW`) so PRs never poison production caches."
    },
    metrics: { throughput: "80%+ cache hit rate", costProfile: "$ Drops CI runner bill 60-80%", opsBurden: "Medium", consistency: "Deterministic content hash" },
    pros: ["Dramatically shorter developer feedback loops", "Atomic cross-service API refactoring in one PR", "Enforces uniform tooling and lint rules"],
    cons: ["High initial investment to fix undeclared build inputs", "Cache key leaks break determinism if host env vars leak in"],
    tips: ["Split CI test shards by historical duration (`--split-by=timings`) rather than file count so one worker never bottlenecks the whole job.", "Strictly ban PR forks from writing to shared remote build caches (cache-poisoning security risk)."]
  },
  {
    id: "dev-003", num: 103, track: "devops", moduleId: "dev-mod-01",
    title: "Keyless OIDC Cloud Authentication Pipelines (Zero Static Secrets)",
    tagline: "Replaces brittle long-lived IAM keys with 15-minute cryptographic OIDC JWT federation scoped to exact branches.",
    difficulty: "Foundational", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["OIDC JWT", "STS Tokens", "IAM Claims"],
    companies: [
      { name: "GitHub Security Engineering", role: "Deprecated static cloud secrets across internal workflows using native OIDC token minting.", spotlight: true },
      { name: "Stripe & Monzo Security Ops", role: "Zero long-lived AWS/GCP static keys stored in CI settings across hundreds of repos.", spotlight: false }
    ],
    articles: [
      { title: "Why Senior DevOps Engineers Ban AWS_ACCESS_KEY_ID in CI/CD Using OIDC", outlet: "AWS Security / Medium", url: "https://docs.github.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Trusted Branch Workflow", tech: "GitHub Actions (`id-token: write`)", detail: "Job requests signed JWT containing repo, branch, environment, and actor claims." },
        { layer: "Security", name: "OIDC Token Minting", tech: "CI OIDC IdP (`token.actions`)", detail: "Signs short-lived asymmetric JWT using provider's rotating private key." },
        { layer: "Control", name: "STS Trust Exchange", tech: "AWS STS `AssumeRoleWithWebIdentity`", detail: "Cloud IAM validates JWT signature against JWKS and enforces `sub` claim rules." },
        { layer: "Vault", name: "Ephemeral Session Creds", tech: "15-min Scoped IAM Role", detail: "Issues temporary AccessKey/SessionToken bound strictly to `env:production`." },
        { layer: "Deploy", name: "Least-Privilege Action", tech: "Terraform / ECR / Cloud Run", detail: "Executes deploy API calls cleanly; token self-expires after step completes." },
        { layer: "Monitor", name: "CloudTrail Attribution", tech: "OIDC `RoleSessionName`", detail: "Audit logs trace every cloud mutation directly back to workflow run ID and commit SHA." }
      ],
      altPath: "PR / Untrusted Fork Claim Mismatch -> Cloud IAM Rejects `sub` Condition Instantly (`AccessDenied`)"
    },
    softwareLevels: [
      { level: "Identity Exchange", pick: "OIDC Workload Identity / AWS STS", whyUpperHand: "Eliminates secret rotation toil and blast radius if a CI provider cache is compromised." },
      { level: "Guardrail", pick: "Strict `sub` Claim Conditions", whyUpperHand: "Never trust wildcard `org/*`; lock production roles to `repo:org/app:environment:prod`." }
    ],
    superiority: {
      beats: "Long-Lived Static `AWS_ACCESS_KEY_ID` / Service Account JSON Secrets",
      whySuperior: "Zero leaked key rotation panics; stolen job tokens expire minutes after completion.",
      beatenBy: "Self-hosted SPIFFE/SPIRE attestation when running offline/on-prem without public OIDC IdPs.",
      ruleOfThumb: "First security audit rule for any project: search CI secrets for static cloud keys and replace 100% with OIDC + GitHub Environments."
    },
    metrics: { throughput: "15m token TTL", costProfile: "$0 (native cloud IAM)", opsBurden: "Very Low", consistency: "Cryptographically scoped" },
    pros: ["Eliminates leaked static secret rotation emergencies", "Environment-gated prod role assumption", "Exact run-level audit trails in CloudTrail"],
    cons: ["Misconfigured wildcard `sub` filters open access to unintended branches", "Requires OIDC setup per cloud account"],
    tips: ["Include `ref:refs/heads/main` OR `environment:production` in IAM trust `StringEquals`, never `StringLike: org/*`.", "Pair production environment roles with required human reviewers for high-risk infra deploys."]
  },
  {
    id: "dev-004", num: 104, track: "devops", moduleId: "dev-mod-01",
    title: "Zero-Downtime Blue-Green Releases & Instant Traffic Flip",
    tagline: "Boots the complete next release alongside live traffic, warms caches, tests synthetically, and flips the router in <100ms.",
    difficulty: "Intermediate", latencyTier: "Zero-Downtime Rollout",
    dataKind: ["HTTP Traffic", "Load Balancer Rules", "Health Probes"],
    companies: [
      { name: "Booking.com & Ticketmaster Release Infra", role: "Instant Blue-Green router cuts handling peak flash traffic with instant revert.", spotlight: true },
      { name: "Amazon ECS / AWS CodeDeploy", role: "Dual target-group listener swaps isolating new releases before external exposure.", spotlight: false }
    ],
    articles: [
      { title: "Blue-Green Deployments at Scale: Cache Warming & DB Backward Compatibility", outlet: "Martin Fowler / Medium", url: "https://martinfowler.com" }
    ],
    diagram: {
      stages: [
        { layer: "Deploy", name: "Provision Green Fleet", tech: "ECS / K8s / ASG v2", detail: "Deploys full 100% replica capacity alongside live Blue fleet with zero live traffic." },
        { layer: "Verify", name: "Cache Warm & Synthetic QA", tech: "Internal Test Port :8443", detail: "Pre-loads in-memory caches and runs end-to-end smoke checks directly against Green." },
        { layer: "Control", name: "Wait Ready Quorum", tech: "Readiness Probes Passing", detail: "Confirms 100% Green instances respond HTTP 200 across all Availability Zones." },
        { layer: "Network", name: "Atomic LB Listener Swap", tech: "ALB / Envoy Weight 0->100%", detail: "Switches production target group pointer instantaneously while draining Blue connections." },
        { layer: "Monitor", name: "Burn-In Watch Window", tech: "5xx Rate + p99 Latency Guard", detail: "Keeps Blue running warm (zero traffic) for 15-30 mins as instant insurance." },
        { layer: "Storage", name: "Drain & Decommission Blue", tech: "Graceful Deregistration Delay", detail: "Tears down old Blue fleet only after SLA stability window confirms clean release." }
      ],
      altPath: "Post-Flip Error Spike -> Flip Listener Pointer Back to Warm Blue Fleet in <5 Seconds"
    },
    softwareLevels: [
      { level: "Router", pick: "AWS ALB / Envoy / NGINX Upstream", whyUpperHand: "LB target-group swap avoids slow DNS TTL propagation caching issues." },
      { level: "Schema Discipline", pick: "Expand-Contract DB Migrations", whyUpperHand: "Blue and Green run concurrently against the same DB, so breaking column drops must happen in a follow-up PR." }
    ],
    superiority: {
      beats: "In-Place Rolling Updates & SSH Server Restarts",
      whySuperior: "Zero mixed-version API skewness for end users + 2-second rollback without rebuilding containers.",
      beatenBy: "Progressive Canary Rollouts (limits failure blast radius to 1-5% instead of 100% at flip time).",
      ruleOfThumb: "Never mutate a DB column in a destructive way in the same Blue-Green deploy—both Green and fallback Blue must share DB compatibility."
    },
    metrics: { throughput: "Instant 0->100% flip", costProfile: "$$ 2x compute during deploy window", opsBurden: "Low", consistency: "Single active version per request" },
    pros: ["2-second instant rollback to pre-warmed Blue instances", "No mixed v1/v2 UI/API asset version skew", "Full pre-production synthetic validation"],
    cons: ["Briefly doubles compute capacity during release", "Stateful WebSockets still drop upon fleet swap unless drained cleanly"],
    tips: ["Always configure a warm-up script (`curl` top endpoints/caches) before shifting Green live to avoid cold-JVM/cold-cache CPU spikes.", "Never flip DNS records for Blue-Green—flip Load Balancer target groups."]
  },
  {
    id: "dev-005", num: 105, track: "devops", moduleId: "dev-mod-01",
    title: "Progressive Canary Rollouts With Automated Metric Rollback (Argo Rollouts)",
    tagline: "Shifts 1% -> 5% -> 25% -> 100% of live requests while Prometheus SLO judges automatically promote or abort.",
    difficulty: "Advanced", latencyTier: "Zero-Downtime Rollout",
    dataKind: ["Canary Requests", "SLI Metrics", "Error Ratio"],
    companies: [
      { name: "Netflix Kayenta & Intuit Argo Team", role: "Automated statistical canary analysis catching subtle latency regressions before 100% impact.", spotlight: true },
      { name: "Lyft Envoy Platform", role: "Header-routed internal dogfooding followed by automated weighted canary rings.", spotlight: false }
    ],
    articles: [
      { title: "Automated Canary Analysis With Argo Rollouts and Prometheus SLO Gates", outlet: "CNCF Blog / Medium", url: "https://argo-rollouts.readthedocs.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Canary ReplicaSet v2", tech: "Argo Rollouts / Flagger", detail: "Creates minimal v2 canary pods alongside stable v1 fleet." },
        { layer: "Network", name: "Weighted Traffic Split", tech: "Envoy / Istio / ALB 5% Weight", detail: "Routes 5% (or internal beta headers) to Canary while keeping 95% on stable v1." },
        { layer: "Monitor", name: "Baseline vs Canary Probe", tech: "Prometheus `AnalysisRun`", detail: "Scrapes 5xx error ratio, p99 latency, and business KPIs at 1-minute intervals." },
        { layer: "Control", name: "Automated Judge Gate", tech: "Mann-Whitney / Threshold Check", detail: "Compares Canary health against SLO limits or side-by-side Baseline pod." },
        { layer: "Deploy", name: "Stepwise Ramp 25->50->100%", tech: "Progressive Traffic Promotion", detail: "Promotes weights steadily only while consecutive metric checks stay green." },
        { layer: "Storage", name: "Scale Down Stable v1", tech: "ReplicaSet Cleanup", detail: "Completes full cutover cleanly once 100% traffic passes final bake window." }
      ],
      altPath: "SLO Violation in 5% Ring -> Instant 0% Canary Cut + Scale Down + PagerDuty Annotation"
    },
    softwareLevels: [
      { level: "Controller", pick: "Argo Rollouts / Flagger", whyUpperHand: "Automates traffic weights + Prometheus queries natively inside Kubernetes instead of fragile bash sleep scripts." },
      { level: "Low-Traffic Fix", pick: "Shadow Mirroring / Internal Dogfooding", whyUpperHand: "Low-QPS endpoints lack statistical significance at 1%; route staff/shadow traffic first." }
    ],
    superiority: {
      beats: "All-At-Once 100% Deploys & Manual Grafana Watching",
      whySuperior: "Caps blast radius of memory leaks or N+1 query bugs to <5% of users and rolls back unsupervised.",
      beatenBy: "Feature Flags (dark launches per user cohort with zero infra churn).",
      ruleOfThumb: "Canary requires minimum QPS (~50+ RPS) so 5% samples carry real error signal; pair with a small Baseline pod so comparisons use equal uptime."
    },
    metrics: { throughput: "1% -> 5% -> 25% -> 100%", costProfile: "$ Minimal extra pods", opsBurden: "Medium", consistency: "Automated statistical safety" },
    pros: ["Bounds bad release blast radius to small percentages", "Zero human babysitting needed during overnight rollouts", "Detects slow p99 latency degradation before full rollout"],
    cons: ["Needs clean L7 traffic router (Gateway API/Mesh/ALB)", "Low-traffic APIs produce noisy error rates at 1-5% weights"],
    tips: ["Run an identical Baseline ReplicaSet running v1 alongside Canary v2 during checks so JVM/JIT warm-up bias doesn't trigger false rollbacks.", "Avoid flaky non-deterministic synthetic thresholds; gate on error rate + p95/p99 ratio."]
  },
  {
    id: "dev-006", num: 106, track: "devops", moduleId: "dev-mod-01",
    title: "Hermetic Multi-Stage Distroless Container Builds",
    tagline: "Strips compilers, shells, and CVEs from final images, shrinking 950MB containers down to locked-down 28MB artifacts.",
    difficulty: "Foundational", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["Dockerfiles", "OCI Layers", "RootFS"],
    companies: [
      { name: "Google Distroless & Chainguard", role: "Eliminated shells (`sh`/`bash`), `curl`, and package managers from production containers.", spotlight: true },
      { name: "Datadog & Cloudflare Edge Images", role: "90% smaller image sizes cut cluster autoscaling pull times from 45s to <4s.", spotlight: false }
    ],
    articles: [
      { title: "Why 10-Year DevOps Engineers Never Ship Compilers or Bash in Production Containers", outlet: "Chainguard / Medium", url: "https://github.com/GoogleContainerTools/distroless" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Pinned Base Digest", tech: "SHA256 Pinned `builder` Image", detail: "Pins exact compiler image digest (`FROM golang:1.23@sha256:...`) not mutable `:latest`." },
        { layer: "Build CI", name: "Stage 1: Compile & Cache", tech: "BuildKit `--mount=type=cache`", detail: "Compiles static binary / wheels using persistent BuildKit dependency mount caches." },
        { layer: "Transform", name: "Stage 2: Strip & Minimal Copy", tech: "`gcr.io/distroless/static` / Chainguard", detail: "Copies ONLY compiled runtime binary + CA certs into a shell-less minimal base." },
        { layer: "Security", name: "Non-Root UID & ReadOnly FS", tech: "`USER 65532:65532`", detail: "Drops root UID inside image manifest so containers work cleanly under restricted PSPs." },
        { layer: "Verify", name: "CVE Gate + Size Audit", tech: "Trivy / Dive Layer Check", detail: "Confirms zero CRITICAL CVEs and small pull size before registry push." },
        { layer: "Storage", name: "Fast Multi-Arch Registry Push", tech: "OCI Index (`amd64` + `arm64`)", detail: "Publishes slim Graviton/x86 manifest ready for fast K8s node pulls." }
      ],
      altPath: "CRITICAL CVE Found in Base Layer -> Automated Daily Rebuild Triggers Upstream Base Patch"
    },
    softwareLevels: [
      { level: "Base Image", pick: "Google Distroless / Chainguard Wolfi", whyUpperHand: "Zero shell makes RCE reverse-shell attacks vastly harder and eliminates hundreds of OS package CVEs." },
      { level: "Debugging", pick: "`kubectl debug -it --image=busybox`", whyUpperHand: "Use Kubernetes Ephemeral Debug Containers in emergencies instead of bloating every prod pod with `bash`." }
    ],
    superiority: {
      beats: "Single-Stage Ubuntu/Debian Containers Running as Root",
      whySuperior: "10-30x faster autoscaling image pulls + 80% fewer vulnerability scanner alerts.",
      beatenBy: "Unikernels or Native Wasm Edge Workers (for tiny stateless edge handlers).",
      ruleOfThumb: "If `FROM ubuntu` ships `gcc`, `git`, and `curl` to production, split it into a multi-stage Distroless build immediately."
    },
    metrics: { throughput: "20-40 MB runtime image", costProfile: "$ Massive node pull & ECR savings", opsBurden: "Low", consistency: "Bitwise digest pinned" },
    pros: ["Dramatically cuts pod cold-start scale-out latency", "Shrinks attack surface (no shell/wget inside prod)", "Eliminates spurious OS-level CVE noise"],
    cons: ["Needs ephemeral debug sidecar when troubleshooting live containers", "Native C-extension Python/Node wheels need matching libc (glibc vs musl)"],
    tips: ["Use `--mount=type=cache,target=/root/.cache` with BuildKit so multi-stage rebuilds don't redownload dependencies on every commit.", "Order `COPY package*.json` + `install` BEFORE `COPY . .` so source edits hit cached dependency layers."]
  },
  {
    id: "dev-007", num: 107, track: "devops", moduleId: "dev-mod-01",
    title: "High-Velocity Merge Queue & Speculative CI Batching",
    tagline: "Prevents semantic merge conflicts between concurrent green PRs from ever breaking the `main` branch.",
    difficulty: "Intermediate", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["PR Queue", "Speculative Commits", "Test Runs"],
    companies: [
      { name: "Shopify Engineering", role: "Built custom Merge Queue shipping 400+ PRs/day cleanly into a giant Rails monolith.", spotlight: true },
      { name: "GitHub Merge Queue / Bors-ng", role: "Automated speculative bisection keeping `main` 100% deployable at any second.", spotlight: false }
    ],
    articles: [
      { title: "How Shopify's Merge Queue Solved the Broken Main Branch Problem", outlet: "Shopify Engineering", url: "https://shopify.engineering" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Approved Green PRs", tech: "PR A + PR B + PR C Approved", detail: "Independent PRs pass branch checks individually while `main` keeps moving ahead." },
        { layer: "Control", name: "Queue Enqueue & Order", tech: "GitHub Merge Queue FIFO", detail: "Places approved PRs into an ordered deployment train awaiting post-merge combination." },
        { layer: "Transform", name: "Speculative Merge Branches", tech: "Group `[main+A]`, `[main+A+B]`", detail: "Creates temporary speculative merge trees testing multiple queued PRs in parallel." },
        { layer: "Build CI", name: "Fast Integration Suite", tech: "Targeted Smoke & Type Checks", detail: "Verifies that PR A + PR B together don't silently conflict semantically." },
        { layer: "Verify", name: "Auto Binary Bisect on Fail", tech: "Evict Bad PR, Keep Clean Batch", detail: "If `[A+B]` fails, automatically splits and isolates the single offending PR without blocking others." },
        { layer: "Publish", name: "Fast-Forward Clean `main`", tech: "100% Passing `main` Commit", detail: "Merges validated commits so main NEVER goes red." }
      ],
      altPath: "PR B Fails Combined Speculative Run -> Auto-Eject PR B Only; PR A & PR C Merge Cleanly"
    },
    softwareLevels: [
      { level: "Queue Engine", pick: "GitHub Merge Queue / Graphite / Mergify", whyUpperHand: "Speculative parallelism prevents linear serialized queues from starving high-commit teams." }
    ],
    superiority: {
      beats: "Direct Merge + Require Strict Up-to-Date Branch Rebase",
      whySuperior: "Eliminates the frustrating race where 10 engineers keep clicking 'Update branch' forever on busy repos.",
      beatenBy: "Direct protected branch rules on tiny <5 dev repos (simpler overhead).",
      ruleOfThumb: "Add a Merge Queue the moment engineers complain about either broken `main` or endless rebase cycles."
    },
    metrics: { throughput: "50-500 merges/day", costProfile: "$$ Extra parallel batch CI runs", opsBurden: "Very Low", consistency: "100% green trunk invariant" },
    pros: ["Guarantees every commit on `main` actually passes CI together", "Stops developers from manually rebasing every 10 minutes", "Automatically isolates bad PRs via batch bisection"],
    cons: ["Adds queue wait minutes if CI suite itself takes >15 mins", "Needs flaky tests eliminated first or whole batches stall"],
    tips: ["Quarantine flaky tests relentlessly before enabling Merge Queue—even a 1% flake rate causes repeated batch rejections.", "Tune batch size (e.g. 3-5 PRs) to balance throughput vs speculative CI runner cost."]
  },
  {
    id: "dev-008", num: 108, track: "devops", moduleId: "dev-mod-01",
    title: "Decoupled Deployment vs Release via Feature Flags (OpenFeature)",
    tagline: "Separates pushing code cleanly to production from turning features on for users, making rollback a 50ms config flip.",
    difficulty: "Intermediate", latencyTier: "Sub-Second (<1s)",
    dataKind: ["Boolean / JSON Rules", "User Cohorts", "Telemetry"],
    companies: [
      { name: "Facebook Gatekeeper & Meta Configerator", role: "Decoupled daily binary pushes from risky feature exposure for billions of users.", spotlight: true },
      { name: "Atlassian & DoorDash Platform", role: "Standardized OpenFeature SDK kill switches wrapping every risky DB/API path.", spotlight: false }
    ],
    articles: [
      { title: "Feature Toggles & Decoupling Deploy From Release at Scale", outlet: "Martin Fowler / CNCF OpenFeature", url: "https://openfeature.dev" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Trunk Code Behind Flag", tech: "OpenFeature SDK Wrapper", detail: "Incomplete/risky code ships cleanly inside `if (flag('new-checkout'))` straight to `main`." },
        { layer: "Control", name: "Targeted Rule Evaluation", tech: "Flagsmith / LaunchDarkly / Flipt", detail: "Admin toggles beta staff cohort -> 5% region -> 100% rollout without touching CI." },
        { layer: "Stream", name: "Streaming Flag Sync", tech: "SSE / Relay Proxy / Edge KV", detail: "Pushes rule deltas across all app pods in <200ms with zero runtime DB queries." },
        { layer: "Transform", name: "Consistent MurmurHash", tech: "Deterministic `userId % 100`", detail: "Guarantees a given user stays in the same experiment bucket across page reloads." },
        { layer: "Monitor", name: "Metric Guard + Kill Switch", tech: "Error Ratio Per Flag Variant", detail: "Correlates checkout drop or latency spike specifically to flag `true` vs `false`." },
        { layer: "Storage", name: "Flag Retirement Sweep", tech: "Automated Stale-Flag PR Bot", detail: "Removes dead conditional branches once rollout hits 100% to prevent code rot." }
      ],
      altPath: "Unexpected Prod Bug -> Flip Kill Switch Off in 50ms Without Redeploy or Container Restart"
    },
    softwareLevels: [
      { level: "Standard API", pick: "CNCF OpenFeature + Local Cache Proxy", whyUpperHand: "Avoids vendor lock-in while sub-millisecond in-memory evaluation prevents network hops per request." }
    ],
    superiority: {
      beats: "Long-Lived Git Feature Branches & Reverted Rollback Deployments",
      whySuperior: "Lets teams merge daily (Trunk-Based Dev) AND shut off broken logic 100x faster than rolling back containers.",
      beatenBy: "Simple Git deploys for infrastructure-level changes (DB upgrades, OS patches, kernel versions).",
      ruleOfThumb: "Never query flag APIs synchronously on hot paths; evaluate rules locally in memory from a streaming daemon/cache."
    },
    metrics: { throughput: "<1ms local flag eval", costProfile: "$ Low (OSS Flipt/Cloudflare)", opsBurden: "Low", consistency: "Deterministic user bucketing" },
    pros: ["50ms zero-downtime kill switch for broken features", "Enables dark launches & progressive user rings", "Eliminates painful long-lived Git feature branches"],
    cons: ["Accumulated stale flags create messy nested branches if uncleaned", "Requires testing both flag=true and flag=false paths"],
    tips: ["Create an expiration date + owner ticket the moment a release flag is added so dead flags get deleted within 30 days of 100% rollout.", "Always define a rock-solid safe fallback value in code if the flag provider is unreachable."]
  },
  {
    id: "dev-009", num: 109, track: "devops", moduleId: "dev-mod-01",
    title: "Mobile & Android CI/CD Signed Release Trains (Gradle + Staged Rollout)",
    tagline: "Automates reproducible APK/AAB compilation, Keystore signing, Firebase/emulator checks, and 1%->100% Play Store tracks.",
    difficulty: "Intermediate", latencyTier: "Scheduled / Release Train",
    dataKind: ["APK / AAB", "Keystore Certs", "Instrumented Tests"],
    companies: [
      { name: "Spotify & Airbnb Mobile Infra", role: "Weekly automated mobile release trains shipping reliably across millions of Android/iOS phones.", spotlight: true },
      { name: "Duolingo Release Engineering", role: "Staged Play Store % tracks paired with Crashlytics auto-halt thresholds.", spotlight: false }
    ],
    articles: [
      { title: "Production Android CI/CD Pipelines: Gradle Cache, Play Signing & Staged Tracks", outlet: "ProAndroidDev / Medium", url: "https://developer.android.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Weekly Release Cut Branch", tech: "Fastlane / Tag `release/2.4`", detail: "Cuts predictable release branch while trunk continues merging features for next train." },
        { layer: "Build CI", name: "Gradle Cache + `bundleRelease`", tech: "Gradle Build Cache + R8 Shrink", detail: "Builds APK & Android App Bundle (`AAB`) while caching compiled DEX modules." },
        { layer: "Security", name: "Ephemeral Upload Signing", tech: "Decoded Keystore + Play App Signing", detail: "Injects upload key only inside protected release job; Play holds root distribution key." },
        { layer: "Verify", name: "Device Matrix Robo & UI Run", tech: "Firebase Test Lab / Connected S25", detail: "Runs Compose/Espresso/WebView smoke tests across real flagship & budget devices." },
        { layer: "Deploy", name: "Internal -> Staged Track", tech: "Play Publishing API (`5%` Rollout)", detail: "Promotes signed AAB via Internal -> Alpha -> 5% Production track." },
        { layer: "Monitor", name: "Crash-Free Session Gate", tech: "Crashlytics / Android Vitals ANR", detail: "Halts rollout instantly if crash-free users drop below 99.8% SLA." }
      ],
      altPath: "ANR / Crash Spike at 5% -> Pause Play Staged Rollout + Cherry-Pick Hotfix to Train Branch"
    },
    softwareLevels: [
      { level: "Artifact Format", pick: "AAB (Store) + Signed APK (Direct)", whyUpperHand: "AAB cuts user downloads via ABI splitting, while signed APK enables instant direct sideload verification." },
      { level: "Signing Model", pick: "Google Play App Signing", whyUpperHand: "Separates CI upload key from master Play Store key so an upload key leak can be rotated cleanly." }
    ],
    superiority: {
      beats: "Laptop-Built Manual Release APKs Uploaded by One Engineer",
      whySuperior: "Eliminates 'works on my laptop JDK' bugs, stolen keystores on laptops, and unverified Friday Play Console uploads.",
      beatenBy: "Server-driven UI / web bundle OTA (for rapid UI tweaks inside Play Store policy bounds).",
      ruleOfThumb: "Never commit `.jks` keystores or `keystore.properties` into Git; mount secrets purely in ephemeral release CI runners."
    },
    metrics: { throughput: "5-12m Gradle CI build", costProfile: "$ Low-Medium (macOS only needed for iOS)", opsBurden: "Medium", consistency: "Deterministic signed artifacts" },
    pros: ["Automated reproducible APKs/AABs from clean runners", "Built-in Play Console staged rollout limits blast radius", "Prevents single-point-of-failure laptop keystores"],
    cons: ["App Store / Play review timing prevents instant backend-style 1-minute rollbacks", "Cold Gradle builds are heavy without remote build cache"],
    tips: ["Enable Gradle Configuration Cache + Build Cache (`org.gradle.caching=true`) to cut CI build times by 50%+.", "Always run `apksigner verify --verbose` on release outputs before distribution."]
  },
  {
    id: "dev-010", num: 110, track: "devops", moduleId: "dev-mod-01",
    title: "DORA Metrics Engineering Delivery Telemetry Pipeline",
    tagline: "Measures Deployment Frequency, Lead Time for Changes, Change Failure Rate & MTTR directly from Git/CI/PagerDuty events.",
    difficulty: "Foundational", latencyTier: "Near-Real-Time (1s-60s)",
    dataKind: ["Git Webhooks", "Deploy Events", "Incident Tickets"],
    companies: [
      { name: "Google Cloud DORA / DevLake", role: "Empirical benchmark linking elite engineering velocity directly with system reliability.", spotlight: true },
      { name: "Monzo & Goldman Engineering Metrics", role: "Automated bottleneck discovery identifying slow PR review vs slow CI vs flaky staging.", spotlight: false }
    ],
    articles: [
      { title: "Implementing DORA Four Key Metrics With Apache DevLake & Cloud Events", outlet: "Google Cloud / Medium", url: "https://dora.dev" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "GitHub + CI + Incident Hooks", tech: "Webhooks (PR, Deploy, PagerDuty)", detail: "Captures immutable timestamps for commit authored, PR merged, deploy succeeded, incident resolved." },
        { layer: "Ingest", name: "Four Keys Event Receiver", tech: "Cloud Function / EventBridge", detail: "Validates webhook signatures and writes standardized events atomically." },
        { layer: "Storage", name: "Unified Delivery Warehouse", tech: "BigQuery / Postgres / ClickHouse", detail: "Joins commit SHAs -> deploy tags -> incident correlation IDs cleanly." },
        { layer: "Transform", name: "4-Metric SQL / dbt Models", tech: "dbt Incremental Fact Tables", detail: "Calculates Lead Time (`deploy - commit`), Deploy Freq, CFR (`failed / total`), and MTTR." },
        { layer: "Monitor", name: "Engineering Bottleneck Board", tech: "Grafana / DevLake UI", detail: "Visualizes team-level PR pickup time vs CI time vs rollout safety trends." },
        { layer: "Verify", name: "Blameless Review Loop", tech: "Sprint Retro Guardrails", detail: "Tracks system constraints (never used for individual developer quota rankings)." }
      ],
      altPath: "Missing Deploy Tag Link -> Fallback Correlation via Release PR Labels & Jira Tags"
    },
    softwareLevels: [
      { level: "Collector", pick: "Apache DevLake / Four Keys", whyUpperHand: "Pre-built GitHub/GitLab/ArgoCD/PagerDuty schema mappers prevent fragile custom webhook scripts." }
    ],
    superiority: {
      beats: "Vanity Story-Point Velocity & Lines-of-Code Tracking",
      whySuperior: "Balances BOTH speed (Freq/Lead Time) and stability (CFR/MTTR) so faster shipping never sacrifices reliability.",
      beatenBy: "Direct PR review SLA bots when you only need a fast unblock nudge.",
      ruleOfThumb: "Use DORA metrics strictly to improve system bottlenecks (PR queue, CI speed, test flakes)—never measure or rank individual engineers by commit counts."
    },
    metrics: { throughput: "Real-time webhook stream", costProfile: "$ Minimal (<$10/mo)", opsBurden: "Low", consistency: "Correlated SHA lineage" },
    pros: ["Pinpoints whether delays stem from PR reviews, CI duration, or manual approvals", "Prevents gaming by pairing speed metrics with failure rates", "Objective justification for platform engineering investments"],
    cons: ["Broken if incident tools don't tag which deploy SHA triggered the outage", "Toxic if misapplied by management for individual performance KPIs"],
    tips: ["Include `git_sha` labels in Kubernetes deployments AND Sentry/Datadog releases so incidents link automatically back to exact commits.", "Track Change Failure Rate honestly—include hotfixes and instant rollbacks as failures."]
  }
];
