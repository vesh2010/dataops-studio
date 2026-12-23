module.exports = [
  {
    id: "dev-011", num: 111, track: "devops", moduleId: "dev-mod-02",
    title: "ArgoCD GitOps Pull Architecture & ApplicationSets Fleet Sync",
    tagline: "Replaces imperative CI `kubectl apply` scripts with declarative in-cluster pull reconciliation and self-healing drift repair.",
    difficulty: "Intermediate", latencyTier: "Real-Time Reconciliation",
    dataKind: ["YAML / Helm", "Git Repo Commits", "K8s Desired State"],
    companies: [
      { name: "Intuit & BlackRock Platform", role: "Built and scaled ArgoCD across thousands of production Kubernetes clusters via ApplicationSets.", spotlight: true },
      { name: "Adobe Cloud Platform", role: "Managed fleet-wide add-ons and multi-region microservice rollouts with zero cluster creds in CI.", spotlight: false }
    ],
    articles: [
      { title: "ArgoCD ApplicationSets in Production: GitOps Patterns After 10 Years", outlet: "CNCF / Medium", url: "https://argo-cd.readthedocs.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "App Repo + GitOps Config Repo", tech: "Separated Code vs Manifest Git", detail: "Keeps app build CI strictly separated from desired cluster deployment state." },
        { layer: "Build CI", name: "Build + Digest Bump PR", tech: "CI Updates Image SHA in GitOps", detail: "CI never holds kubeconfig; it opens/pushes signed manifest SHA bump into GitOps repo." },
        { layer: "Control", name: "ArgoCD Repo Server & Diff", tech: "Helm / Kustomize Template Render", detail: "Renders manifests inside cluster and compares `Live` K8s API state vs `Desired` Git state." },
        { layer: "Deploy", name: "ApplicationSet Cluster Sync", tech: "Matrix / Cluster Generators", detail: "Automatically fans out add-ons and apps across dev/stage/prod regional clusters." },
        { layer: "Verify", name: "Custom Health Lua Checks", tech: "Deployment / CRD Health Wait", detail: "Tracks Pods, Rollouts, and Ingress readiness before marking sync `Healthy`." },
        { layer: "Monitor", name: "Drift Detection & Auto-Heal", tech: "`selfHeal: true` + `prune: true`", detail: "Reverts unauthorized manual `kubectl edit` hotfixes back to Git truth automatically." }
      ],
      altPath: "Bad Git Commit Deployed -> `git revert` Cleanly Rolls Entire Fleet Back With Audit History"
    },
    softwareLevels: [
      { level: "Security Boundary", pick: "Pull GitOps (Zero Kubeconfig in CI)", whyUpperHand: "Compromised CI runners cannot execute arbitrary `kubectl` commands directly inside production clusters." },
      { level: "Repo Split", pick: "Separate App Repo & Env GitOps Repo", whyUpperHand: "Prevents infinite CI webhook loops when updating manifest tags and keeps infra audit logs clean." }
    ],
    superiority: {
      beats: "CI Push Deploys Running `kubectl apply` With Cluster Admin Tokens",
      whySuperior: "Eliminates manual drift, locks cluster credentials inside cluster, and turns Git history into exact deployment audit log.",
      beatenBy: "Direct Flux v2 when you want smaller footprint & composable controllers without UI overhead.",
      ruleOfThumb: "Never let CI pipelines push straight into prod Kubernetes API servers; let CI write Git, and let ArgoCD/Flux pull inside the cluster."
    },
    metrics: { throughput: "3-min poll + <5s webhook", costProfile: "$ Minimal in-cluster controller", opsBurden: "Low", consistency: "Guaranteed Git == Cluster" },
    pros: ["Zero cluster admin tokens stored in external CI", "Instant drift protection against manual kubectl edits", "One-command `git revert` cluster rollback"],
    cons: ["Requires disciplined separation of secrets (use ESO/SealedSecrets)", "Large Helm monorepos can spike repo-server CPU without sharding"],
    tips: ["Enable `syncOptions: [ServerSideApply=true]` to avoid `last-applied-configuration` 262KB annotation limits on large CRDs.", "Disable `selfHeal` on dev sandbox namespaces if developers need quick ad-hoc testing, keep strict `selfHeal: true` in prod."]
  },
  {
    id: "dev-012", num: 112, track: "devops", moduleId: "dev-mod-02",
    title: "Flux v2 Composable GitOps & OCI Artifact Reconciliation",
    tagline: "Reconciles OCI-packaged Kubernetes manifests directly from registries without needing Git server availability at cluster edge.",
    difficulty: "Advanced", latencyTier: "Real-Time Reconciliation",
    dataKind: ["OCI Artifacts", "Kustomizations", "HelmReleases"],
    companies: [
      { name: "Deutsche Telekom & Swisscom Telco Edge", role: "Synced edge/far-edge Kubernetes clusters reliably using Flux OCI pull models.", spotlight: true },
      { name: "Weaveworks & D2iQ Customers", role: "Adopted Flux Image Automation for automated patch rollouts on immutable clusters.", spotlight: false }
    ],
    articles: [
      { title: "ArgoCD vs Flux v2 Using OCI Artifacts in Production Kubernetes", outlet: "FluxCD / Medium", url: "https://fluxcd.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "CI Validates & Packages OCI", tech: "`flux push artifact` (Cosign Signed)", detail: "Packages validated YAML/Kustomize bundles directly as immutable OCI artifacts in ECR/GHCR." },
        { layer: "Security", name: "Signature Verification Gate", tech: "Flux Source Controller + Cosign", detail: "Cluster refuses to unpack any manifest artifact without valid cryptographic Cosign signature." },
        { layer: "Control", name: "Kustomize / Helm Controllers", tech: "Independent Micro-Controllers", detail: "Reconciles namespace-scoped CRDs using dedicated RBAC service accounts per tenant." },
        { layer: "Deploy", name: "DependsOn Ordered Apply", tech: "CRDs -> Operators -> Workloads", detail: "Enforces strict dependency ordering (`dependsOn`) so CRDs boot before app pods." },
        { layer: "Verify", name: "Health Check & Drift Prune", tech: "Kstatus Wait + Server-Side Apply", detail: "Marks `HelmRelease` ready only when all rollout endpoints pass health checks." },
        { layer: "Monitor", name: "Image Update Automation", tech: "Automated SemVer Image Bot", detail: "Optional controller detects signed patch tags and updates manifests cleanly." }
      ],
      altPath: "Broken Helm Upgrade -> Flux Auto-Rollbacks Failed `HelmRelease` to Last Working Revision"
    },
    softwareLevels: [
      { level: "Multi-Tenancy", pick: "Flux Per-Namespace ServiceAccount Impersonation", whyUpperHand: "Each team's Kustomization executes with strict namespace RBAC instead of shared cluster-admin controller risk." }
    ],
    superiority: {
      beats: "Cloning Full Git Repos Into Thousands of Edge Clusters",
      whySuperior: "Pulling immutable signed OCI bundles avoids Git rate limits, ships faster, and integrates natively with Kubernetes RBAC.",
      beatenBy: "ArgoCD when teams heavily depend on rich visual DAG web UI & SSO self-service portal.",
      ruleOfThumb: "Prefer Flux v2 + OCI artifacts for headless multi-tenant/edge fleets; prefer ArgoCD when developers want visual rollout dashboards."
    },
    metrics: { throughput: "<100MB total controller RAM", costProfile: "$ Lowest footprint", opsBurden: "Low-Medium", consistency: "Signed OCI immutable state" },
    pros: ["Smallest memory/CPU footprint of any GitOps engine", "Strong native multi-tenant RBAC isolation", "Decouples cluster availability from GitHub outages via OCI"],
    cons: ["Steeper CLI-first workflow without default GUI (needs Capacitor/Weave GitOps UI)", "Debugging across 4 CRDs takes initial learning"],
    tips: ["Always set `serviceAccountName` on multi-tenant Flux `Kustomization`s so team A cannot accidentally apply ClusterRoles or edit team B's namespace.", "Test Helm chart failures with `remediation.retries: 3` and `rollbackOnFailure` enabled."]
  },
  {
    id: "dev-013", num: 113, track: "devops", moduleId: "dev-mod-02",
    title: "SLSA Level 3 Supply Chain Security & Keyless Cosign Signing",
    tagline: "Proves cryptographically that every production binary was built inside your exact CI workflow with zero tampering.",
    difficulty: "Advanced", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["Cosign Signatures", "SLSA Provenance", "Rekor Logs"],
    companies: [
      { name: "Google Cloud & Chainguard", role: "Enforced SLSA Build L3 provenance + Sigstore Cosign keyless signing on production binaries.", spotlight: true },
      { name: "npm / PyPI / Kubernetes Releases", role: "Adopted Sigstore keyless OIDC provenance to stop dependency confusion & SolarWinds-style attacks.", spotlight: false }
    ],
    articles: [
      { title: "Securing Containers End-to-End With SLSA L3 & Keyless Sigstore Cosign", outlet: "OpenSSF / Medium", url: "https://slsa.dev" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Signed Git Commit SHA", tech: "Verified Branch + Protected Runner", detail: "Locks build triggers to isolated ephemeral cloud runners without developer SSH access." },
        { layer: "Build CI", name: "Hermetic Digest Build", tech: "Isolated Builder + Provenance Gen", detail: "Generates non-falsifiable SLSA L3 attestation binding source SHA -> output image digest." },
        { layer: "Security", name: "Keyless Fulcio + Rekor Sign", tech: "Sigstore Cosign + OIDC Token", detail: "Mints short-lived x509 cert bound to GitHub workflow OIDC identity & records public transparency proof." },
        { layer: "Storage", name: "Attach OCI Referrers", tech: "Image + `.sig` + `.att` in GHCR/ECR", detail: "Stores signature & provenance attestations cleanly alongside immutable image digest." },
        { layer: "Control", name: "Admission Policy Verify", tech: "Kyverno `verifyImages` Webhook", detail: "Blocks ANY container missing valid signature matching your exact GitHub repo OIDC issuer." },
        { layer: "Monitor", name: "Continuous Attestation Audit", tech: "Cluster-Wide Unsigned Pod Alert", detail: "Alerts immediately if break-glass unsigned workload enters runtime." }
      ],
      altPath: "Unsigned / Manual Laptop Pushed Image -> K8s Kyverno Webhook Denies Pod Scheduling Instantly"
    },
    softwareLevels: [
      { level: "Signing", pick: "Sigstore Cosign Keyless (Fulcio+Rekor)", whyUpperHand: "No private signing key to leak or rotate—ties signatures cleanly to ephemeral CI OIDC certificates." }
    ],
    superiority: {
      beats: "Unverified Container Tags (`:latest`) & Unprotected GPG Key Scripts",
      whySuperior: "Closes the gap between Git commit and runtime pod—hackers compromising the registry alone cannot slip unsigned malware past K8s admission.",
      beatenBy: "Private Sigstore / AWS Signer deployments inside regulated air-gapped networks that disallow public Rekor transparency logs.",
      ruleOfThumb: "Never sign mutable `:latest` tags; always sign and deploy by immutable `@sha256:...` digest."
    },
    metrics: { throughput: "<1s admission check", costProfile: "$ Free OSS Sigstore", opsBurden: "Medium", consistency: "Tamper-evident provenance" },
    pros: ["Stops compromised registry image swaps dead at cluster admission", "Zero private signing keys to manage in keyless mode", "Meets strict SOC2/FedRAMP supply-chain mandates"],
    cons: ["Breaks quick manual local `docker push` workflows unless dev clusters waive signing", "Public Rekor logs expose workflow metadata unless private Rekor is run"],
    tips: ["Start Kyverno `verifyImages` in `Audit` mode for 2 weeks so existing third-party Helm charts don't break before switching to `Enforce`.", "Pin issuer AND exact `subjectRegExp` to your own GitHub organization repos."]
  },
  {
    id: "dev-014", num: 114, track: "devops", moduleId: "dev-mod-02",
    title: "Automated SBOM Generation & Continuous CVE Vulnerability Gates",
    tagline: "Indexes every transitive package once inside an SBOM and flags newly disclosed zero-days without rebuilding every service.",
    difficulty: "Intermediate", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["SPDX / CycloneDX", "CVE Feeds", "VEX Overrides"],
    companies: [
      { name: "Cloudflare & Cisco Security Teams", role: "Automated CycloneDX SBOM archival so Log4j-style incidents answer 'where is library X running?' in seconds.", spotlight: true },
      { name: "Anchore / Aqua Enterprise Stacks", role: "Replaced flaky nightly image re-scans with decoupled SBOM vulnerability matching.", spotlight: false }
    ],
    articles: [
      { title: "Why Generating SBOMs Once Beats Slow Daily Container Scans", outlet: "Anchore / Medium", url: "https://anchore.com" }
    ],
    diagram: {
      stages: [
        { layer: "Build CI", name: "Built Container Image", tech: "Multi-Stage OCI Output", detail: "Final production image built cleanly by CI pipeline." },
        { layer: "Transform", name: "Extract Dependency Graph", tech: "Syft (`CycloneDX` / `SPDX` JSON)", detail: "Catalogs every OS lib, Python wheel, Node package, and Go module binary SHA inside image." },
        { layer: "Storage", name: "Store & Sign SBOM", tech: "OCI Attestation + Dependency-Track", detail: "Uploads signed SBOM artifact linked to image digest into searchable inventory." },
        { layer: "Verify", name: "Diff Against Live NVD/GHSA", tech: "Grype / Trivy Match", detail: "Evaluates CRITICAL/HIGH CVEs with `--ignore-unfixed` reducing false-positive noise." },
        { layer: "Control", name: "VEX & SLA Gate Check", tech: "VEX Non-Affected Exceptions", detail: "Suppresses unreachable CVEs safely using expiring VEX statements; blocks exploitable ones." },
        { layer: "Monitor", name: "Zero-Day Retroactive Alert", tech: "Continuous SBOM Re-Match (6h)", detail: "Alerts within hours whenever a brand-new CVE hits previously shipped images in prod." }
      ],
      altPath: "New Zero-Day CVE Disclosed -> Query Saved Prod SBOMs Instantly Instead of Pulling 500 GB Images"
    },
    softwareLevels: [
      { level: "SBOM + Scanner", pick: "Syft + Grype (or Trivy) + Dependency-Track", whyUpperHand: "Separating SBOM indexing from CVE lookup lets security query 1,000 services in 200ms during an emergency zero-day." }
    ],
    superiority: {
      beats: "Running Full `docker pull` + Scan Cron Jobs Every Night",
      whySuperior: "Zero bandwidth waste and answers executive zero-day impact questions across every cluster instantly.",
      beatenBy: "Runtime eBPF reachability profilers (Wiz/Tetragon/Falco) that also prove which vulnerable packages are actually loaded in memory.",
      ruleOfThumb: "Use `--ignore-unfixed` initially on CI blocks so engineers aren't blocked by OS vendor CVEs with no upstream patch available yet."
    },
    metrics: { throughput: "2-5s per image SBOM", costProfile: "$ Low (OSS Syft/Grype)", opsBurden: "Low", consistency: "Exact digest inventory" },
    pros: ["Instant inventory during Log4j/XZ-style zero-day outbreaks", "Prevents alert fatigue when paired with VEX expirations", "Zero runtime performance penalty on workloads"],
    cons: ["Static SBOMs still report unreached library functions", "Strict blocking can stall hotfixes unless break-glass exceptions exist"],
    tips: ["Always add an expiration date (`validUntil`) onto CVE/VEX suppressions so ignored risks resurface cleanly later.", "Distroless images slash SBOM CVE counts by 80%+ overnight."]
  },
  {
    id: "dev-015", num: 115, track: "devops", moduleId: "dev-mod-02",
    title: "Immutable Build-Once / Promote-Everywhere Digest Pipeline",
    tagline: "Never recompiles per environment; passes the exact verified SHA-256 artifact with runtime env config injected cleanly.",
    difficulty: "Foundational", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["Immutable Digests", "External Config", "Promotions"],
    companies: [
      { name: "Heroku 12-Factor App Platform", role: "Institutionalized strict separation of build slug, config, and release promotion.", spotlight: true },
      { name: "Uber & Coinbase Release Infra", role: "Banned per-environment rebuilds so staging tests run on the exact binary bytes shipped to prod.", spotlight: false }
    ],
    articles: [
      { title: "Stop Rebuilding Docker Images for Staging and Prod (12-Factor Promotion)", outlet: "12Factor / Medium", url: "https://12factor.net" }
    ],
    diagram: {
      stages: [
        { layer: "Build CI", name: "Build Once & Push Digest", tech: "`ghcr.io/app@sha256:9f8c...`", detail: "Compiles code + frontends ONCE on merge to `main` with runtime placeholders." },
        { layer: "Verify", name: "Automated Suite in Dev", tech: "Smoke + Contract Tests", detail: "Deploys exact SHA digest to `dev` cluster using `dev` runtime config/Env." },
        { layer: "Deploy", name: "Promote SHA to Staging", tech: "GitOps PR / Kargo Promotion", detail: "Copies ONLY the exact SHA string from `dev` values file into `staging` values." },
        { layer: "Control", name: "Soak & E2E Approval Gate", tech: "Synthetics + Perf Signoff", detail: "Verifies exact binary under prod-like TLS, DB latency, and config." },
        { layer: "Storage", name: "Promote Same SHA to Prod", tech: "Manual / Timed Promotion", detail: "Rolls out bitwise-identical artifact bytes to production." },
        { layer: "Monitor", name: "Runtime Config Injection", tech: "Env Vars / ConfigMaps / ESO", detail: "Binds URLs and secrets dynamically at startup (e.g. `window.__CONFIG__` / `Env`)." }
      ],
      altPath: "Frontend Env Mismatch -> Inject Runtime Config via `/config.js` Endpoint Instead of Rebuild"
    },
    softwareLevels: [
      { level: "Promotion Orchestrator", pick: "Kargo (Akuity) / GitOps PR Automation", whyUpperHand: "Tracks SHA promotion paths cleanly across Dev -> Stage -> EU-Prod / US-Prod without rebuilding." }
    ],
    superiority: {
      beats: "Rebuilding Per Environment (`npm run build:staging` then `npm run build:prod`)",
      whySuperior: "Eliminates compiler nondeterminism bugs where staging passed and prod broke on slightly shifted dependency locks.",
      beatenBy: "Framework edge builds when compile-time static pre-rendering requires origin secrets (still solve with runtime ISR where possible).",
      ruleOfThumb: "If `staging` and `prod` have different container SHA-256 digests for the same commit, your release pipeline has a hidden reliability hole."
    },
    metrics: { throughput: "Zero rebuild time on promote", costProfile: "$ Saves 66% CI compile cost", opsBurden: "Low", consistency: "Bitwise identical Dev == Prod" },
    pros: ["100% guarantee that tested bytes equal production bytes", "Instant promotion without waiting 10 minutes for rebuilds", "Cleaner security provenance with one digest per commit"],
    cons: ["SPAs baked with build-time `VITE_*` vars need runtime JSON config injection pattern", "Requires clean 12-factor config decoupling"],
    tips: ["Notice how this app itself decouples runtime settings via a separate non-cached `cloud-config.js` file so cached bundles don't break across envs.", "Delete or immutable-lock registry tags in prod so tags can never be overwritten silently."]
  },
  {
    id: "dev-016", num: 116, track: "devops", moduleId: "dev-mod-02",
    title: "Kubernetes Admission Policy-as-Code (Kyverno / OPA Gatekeeper)",
    tagline: "Enforces security, FinOps labels, image pinning, and network defaults directly on the Kubernetes API server before pods run.",
    difficulty: "Intermediate", latencyTier: "Real-Time Reconciliation",
    dataKind: ["AdmissionReview JSON", "Rego / Kyverno YAML", "Audit Reports"],
    companies: [
      { name: "Nirmata & T-Mobile Platform Teams", role: "Enforced 40+ zero-trust container & multi-tenant cluster guardrails with Kyverno.", spotlight: true },
      { name: "Microsoft AKS & Google Anthos Policies", role: "Standardized OPA Gatekeeper constraint templates across enterprise fleets.", spotlight: false }
    ],
    articles: [
      { title: "Kyverno vs OPA Gatekeeper: Kubernetes Policy-as-Code Architectural Tradeoffs", outlet: "CNCF / Medium", url: "https://kyverno.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Manifest Submitted to API", tech: "kubectl / Helm / ArgoCD", detail: "Any pod, deployment, or service request arrives at Kubernetes API server." },
        { layer: "Control", name: "Mutating Admission Webhook", tech: "Kyverno Mutate / Inject Defaults", detail: "Automatically injects safe defaults (e.g. default team tags, securityContext, PDB labels)." },
        { layer: "Security", name: "Validating Admission Webhook", tech: "Kyverno / CEL / OPA Constraint", detail: "Rejects privileged containers, `:latest` tags, missing CPU/mem limits, or hostPath mounts." },
        { layer: "Verify", name: "Built-in K8s CEL Policies", tech: "`ValidatingAdmissionPolicy` (Fast)", detail: "Runs lightweight checks in-process inside API server without external webhook latency." },
        { layer: "Monitor", name: "Cluster PolicyReports", tech: "Policy Reporter Dashboard", detail: "Surfaces existing non-compliant workloads smoothly via `Audit` before flipping `Enforce`." },
        { layer: "Deploy", name: "Admitted to etcd & Scheduler", tech: "Compliant Pod Scheduled", detail: "Only compliant, cost-tagged, hardened workloads persist to etcd." }
      ],
      altPath: "Policy Webhook Outage -> Exempt `kube-system` + Set `failurePolicy: Ignore` on Non-Critical Policies"
    },
    softwareLevels: [
      { level: "Policy Engine", pick: "Kyverno + Native K8s CEL", whyUpperHand: "Kyverno YAML needs zero Rego DSL learning curve and natively supports mutate + generate + image signing." }
    ],
    superiority: {
      beats: "Wiki Checklists & Manual YAML PR Reviews Alone",
      whySuperior: "Guarantees zero privilege escalations or unpinned `:latest` images even when emergencies bypass PR reviews.",
      beatenBy: "Static CI `conftest`/`kyverno test` runs for catching violations earlier (always run BOTH CI + Admission!).",
      ruleOfThumb: "ALWAYS exempt `kube-system` and CNI/CSI namespaces in Admission Webhook `namespaceSelector`, or a broken webhook can lock down cluster recovery!"
    },
    metrics: { throughput: "<15ms per AdmissionReview", costProfile: "$ Low (in-cluster)", opsBurden: "Low-Medium", consistency: "Hard cluster invariant" },
    pros: ["Prevents privileged/hostNetwork container misconfigurations automatically", "Can auto-generate NetworkPolicies whenever new namespaces appear", "Audit reports track compliance posture over time"],
    cons: ["Misconfigured `failurePolicy: Fail` can brick cluster control plane upgrades", "Requires CI dry-run testing so developers aren't surprised at apply time"],
    tips: ["Use native Kubernetes `ValidatingAdmissionPolicy` (CEL, stable in K8s 1.30+) for simple field checks—it has zero webhook network hop or outage risk.", "Run the exact same policies inside CI PR checks via `kyverno apply` so devs get instant feedback."]
  },
  {
    id: "dev-017", num: 117, track: "devops", moduleId: "dev-mod-02",
    title: "Automated Dependency & Base-Image Patch Trains (Renovate + Canary Smoke)",
    tagline: "Prevents 18-month 'dependency debt bankruptcy' by auto-grouping, testing, and automerging minor/security updates continuously.",
    difficulty: "Foundational", latencyTier: "Scheduled / Daily Sync",
    dataKind: ["Lockfiles", "Dockerfile Base Tags", "Terraform Modules"],
    companies: [
      { name: "Spotify Fleet Upgrades", role: "Automated minor/patch library upgrades across thousands of repos preventing brittle annual migrations.", spotlight: true },
      { name: "Mend Renovate Enterprise Adopters", role: "Grouped weekly PR schedules eliminating notification fatigue across dev teams.", spotlight: false }
    ],
    articles: [
      { title: "How Senior Platform Teams Keep 200 Repos Patched Without Drowning in PRs", outlet: "Mend / Medium", url: "https://docs.renovatebot.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Scheduled Repo Scanner", tech: "Renovate Cron (Mon 06:00)", detail: "Scans `package.json`, `requirements.txt`, `Dockerfile`, `versions.tf`, and Helm charts." },
        { layer: "Transform", name: "Smart Package Grouping", tech: "`groupName` + Digest Pinning", detail: "Bundles minor patches (e.g. all AWS SDK or ESLint packages) into ONE clean weekly PR." },
        { layer: "Build CI", name: "Re-Lock & Vulnerability Scan", tech: "CI + Ephemeral Integration Tests", detail: "Runs unit, contract, and container CVE checks automatically on the update branch." },
        { layer: "Verify", name: "Confidence & Age Gate", tech: "`minimumReleaseAge: 3 days`", detail: "Waits 3 days after npm/PyPI publish so compromised supply-chain releases get yanked before adoption." },
        { layer: "Control", name: "Auto-Merge Patch / Review Major", tech: "Branch Protection + Automerge", detail: "Auto-merges safe green patch/minor updates; assigns breaking major bumps cleanly." },
        { layer: "Monitor", name: "Security Dashboard Alert", tech: "Pinned Digest Changelog", detail: "Provides rich release-notes diff cleanly inside PR descriptions." }
      ],
      altPath: "Broken Dependency Test -> PR Stays Unmerged Without Blocking Other Groups; Pauses Upgrade Safely"
    },
    softwareLevels: [
      { level: "Updater", pick: "Renovate Bot (over basic Dependabot)", whyUpperHand: "Handles Terraform modules, custom regexes, package grouping, and digest pinning natively out of the box." }
    ],
    superiority: {
      beats: "Ignoring Dependencies for 2 Years Until Security Forces Emergency Major Upgrades",
      whySuperior: "Spreads upgrade work smoothly into automated 2-minute incremental patches backed by CI tests.",
      beatenBy: "Strict enterprise air-gapped internal package curation boards where security vets upgrades centrally.",
      ruleOfThumb: "Set `minimumReleaseAge: '3 days'` for non-CVE bumps—it protects you automatically against fresh npm/PyPI supply-chain hijacks!"
    },
    metrics: { throughput: "Weekly batched PRs", costProfile: "$0 OSS Renovate", opsBurden: "Very Low", consistency: "Reproducible SHA digests" },
    pros: ["Eliminates surprise multi-version major upgrade emergencies", "`minimumReleaseAge` shields against freshly poisoned registry releases", "Updates Dockerfiles, Terraform, and GitHub Actions hashes automatically"],
    cons: ["Without grouping rules, high PR volume annoys teams", "Requires trustworthy automated test coverage before enabling `automerge`"],
    tips: ["Use Renovate regex managers to track custom version pins inside Makefiles or custom YAML configs.", "Exclude high-risk database engines from automerge—keep human eyes on Postgres/Redis major upgrades."]
  },
  {
    id: "dev-018", num: 118, track: "devops", moduleId: "dev-mod-02",
    title: "Break-Glass Emergency Hotfix & Dual-Approval Prod Override Architecture",
    tagline: "Enables 2-minute outage recovery without bypassing audit trails or leaving backdoor static admin access behind.",
    difficulty: "Advanced", latencyTier: "Incident Recovery (<2m)",
    dataKind: ["Break-Glass Tokens", "Audit Events", "Hotfix Commits"],
    companies: [
      { name: "Stripe & PagerDuty Incident Command", role: "Designed self-expiring emergency bypass protocols that reconcile back cleanly into Git.", spotlight: true },
      { name: "Google BeyondCorp Break-Glass", role: "Audited dual-party emergency privilege escalation triggering automatic Slack + security paging.", spotlight: false }
    ],
    articles: [
      { title: "Designing Auditable Break-Glass Access for Kubernetes & CI/CD Emergencies", outlet: "SRE Weekly / Medium", url: "https://sre.google" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Outage Declared / Incident ID", tech: "PagerDuty / Incident Bot Command", detail: "Incident Commander triggers `/breakglass reason='INC-402 DB hotfix'` from war-room." },
        { layer: "Control", name: "Dual-Party JIT Peer Approval", tech: "Slack / Teleport Dual Auth", detail: "Second on-call engineer clicks Approve; action is permanently tied to incident ticket." },
        { layer: "Security", name: "Time-Boxed Elevated Token", tech: "60-min Auto-Expiring Role", detail: "Mints temporary override permission (or emergency PR fast-track bypass) with hard TTL." },
        { layer: "Deploy", name: "Hotfix Patch / Policy Override", tech: "Signed Emergency Commit / Tag", detail: "Deploys emergency fix rapidly with audit banner attached to change log." },
        { layer: "Monitor", name: "Mandatory Security Paging", tech: "WORM Audit Log + Slack Alert", detail: "Logs every keystroke/command executed during break-glass session." },
        { layer: "Verify", name: "Post-Incident Git Reconciliation", tech: "48h Auto-Check Reminder", detail: "Ensures temporary state changes are codified cleanly back into Terraform/GitOps." }
      ],
      altPath: "Expired 60m Window With Drift -> Scheduled Reconciliation Pages Owner to Commit Back to Git"
    },
    softwareLevels: [
      { level: "Access Broker", pick: "Teleport / AWS IAM Identity Center JIT", whyUpperHand: "Records SSH/kubectl sessions and auto-revokes elevation after 60 minutes without manual cleanup." }
    ],
    superiority: {
      beats: "Giving 15 Engineers Permanent `cluster-admin` 'Just in Case'",
      whySuperior: "Zero standing production admin privilege while preserving rapid 2-minute outage recovery.",
      beatenBy: "Automated circuit-breakers/feature-flag kill switches (when outages don't need infra access at all).",
      ruleOfThumb: "If an emergency process is too slow or broken, people will build secret backdoors—test your break-glass drill quarterly in daylight!"
    },
    metrics: { throughput: "<60s peer approval", costProfile: "$ Low", opsBurden: "Low-Medium", consistency: "Full WORM session audit" },
    pros: ["Eliminates permanent prod admin risk for compliance audits", "Doesn't deadlock engineers during critical 3 AM outages", "Captures full session playback for blameless postmortems"],
    cons: ["Overly complex approval chains fail if Slack/IdP itself is down", "Requires out-of-band console fallback for complete AWS/IdP outage"],
    tips: ["Always have ONE offline hardware-MFA root break-glass path in case your SSO/Slack provider goes down simultaneously.", "Auto-open a post-incident Jira task whenever break-glass fires to force Git reconciliation."]
  },
  {
    id: "dev-019", num: 119, track: "devops", moduleId: "dev-mod-02",
    title: "Private Registry Pull-Through Mirror & Harbor Vulnerability Quarantine",
    tagline: "Shields clusters from Docker Hub rate limits, external outages, and upstream package deletes using signed local proxy caches.",
    difficulty: "Intermediate", latencyTier: "Zero-Downtime Rollout",
    dataKind: ["OCI Layers", "Proxy Caches", "Admission Rules"],
    companies: [
      { name: "Spotify & Airbnb Infra Teams", role: "Protected massive autoscaling events from Docker Hub 429 rate limits via internal mirrors.", spotlight: true },
      { name: "Harbor / AWS ECR Pull-Through Caches", role: "Cut cross-internet egress while scanning cached third-party images before cluster pull.", spotlight: false }
    ],
    articles: [
      { title: "Surviving Upstream Registry Outages & Rate Limits With OCI Pull-Through Caches", outlet: "CNCF Harbor / Medium", url: "https://goharbor.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Upstream Public Registries", tech: "Docker Hub / GHCR / Quay", detail: "External OSS charts (`nginx`, `postgres`, `busybox`) prone to rate limits or deletes." },
        { layer: "Ingest", name: "Pull-Through Proxy Cache", tech: "ECR Pull-Through / Harbor", detail: "Intercepts image pulls seamlessly using registry credentials and caches immutable blobs locally." },
        { layer: "Security", name: "Scan & Quarantine Gate", tech: "Trivy Built-in Policy", detail: "Scans newly cached upstream images automatically and blocks CRITICAL-CVE artifacts." },
        { layer: "Storage", name: "In-Region S3 / VPC Storage", tech: "Co-Located Region Object Store", detail: "Stores verified OCI blobs in the exact same cloud region as Kubernetes worker nodes." },
        { layer: "Control", name: "Containerd Mirror Rewrite", tech: "Node `hosts.toml` Config", detail: "Routes `docker.io` node pulls seamlessly through private VPC cache without internet egress." },
        { layer: "Verify", name: "Upstream Outage Resilience", tech: "Zero External Pull Failures", detail: "Autoscaling pods pull cached layers at 10 Gbps LAN speed even if Docker Hub is offline." }
      ],
      altPath: "Upstream Tag Deleted / Compromised -> Local Immutable Cache Digest Keeps Autoscaling Unbroken"
    },
    softwareLevels: [
      { level: "Cache Engine", pick: "AWS ECR Pull-Through / GAR / Harbor", whyUpperHand: "Managed cloud pull-through eliminates maintaining Harbor Postgres/Redis storage while avoiding NAT Gateway egress fees." }
    ],
    superiority: {
      beats: "Worker Nodes Pulling Directly Over NAT Gateways From Public Docker Hub",
      whySuperior: "Zero 429 rate-limit failures during auto-scaling spikes + cuts NAT Gateway per-GB charges dramatically.",
      beatenBy: "Zot / Spegel P2P node-level layer sharing (when scaling 1,000 nodes simultaneously with identical huge ML containers).",
      ruleOfThumb: "Never let production autoscalers depend on public internet registries—one upstream 429 during an outage blocks emergency pod replacement."
    },
    metrics: { throughput: "10 Gbps local VPC pull", costProfile: "$ Eliminates NAT egress charges", opsBurden: "Very Low", consistency: "Cached immutable blobs" },
    pros: ["Eliminates Docker Hub `TooManyRequests` pod startup outages", "Saves substantial NAT Gateway data-processing fees", "Protects against sudden upstream OSS image deletion"],
    cons: ["Needs credential rotation if caching private authenticated upstreams", "Slight storage cost for stale cached OSS tags without GC policy"],
    tips: ["Pair pull-through registry caches with an OCI lifecycle rule expiring unused cached images after 90 days.", "Consider Spegel (stateless P2P node OCI mirror) for multi-GB LLM/ML worker clusters."]
  },
  {
    id: "dev-020", num: 120, track: "devops", moduleId: "dev-mod-02",
    title: "Ephemeral Autoscaled CI Runners (Actions Runner Controller / Firecracker)",
    tagline: "Replaces slow shared multi-tenant CI VMs with clean single-use microVMs or Kubernetes runner pods destroyed after one job.",
    difficulty: "Intermediate", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["CI Jobs", "MicroVMs / Pods", "Docker Builds"],
    companies: [
      { name: "GitHub / AWS Firecracker Runners", role: "Hardware-isolated single-use runner instances destroying temp tokens immediately post-job.", spotlight: true },
      { name: "Cloudflare & Mercari K8s Platform", role: "Deployed GitHub Actions Runner Controller (ARC) on spot nodes cutting CI spend by 65%.", spotlight: false }
    ],
    articles: [
      { title: "Self-Hosted GitHub Actions at Scale With Kubernetes ARC & Spot Nodes", outlet: "GitHub Engineering / Medium", url: "https://docs.github.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "CI Workflow Queued Event", tech: "GitHub Webhook / Scale Set", detail: "PR opens or pushes trigger pending workflow job requiring `ubuntu-latest` or ARM64 runner." },
        { layer: "Control", name: "ARC Autoscaling Listener", tech: "Actions Runner Controller v2", detail: "Watches queue depth directly and creates ephemeral runner pod specs only on demand." },
        { layer: "Compute", name: "Karpenter Spot Node Boot", tech: "ARM64 Graviton / Spot NVMe", detail: "Spins up spot NVMe node matching high CPU/IO requirements within 35s." },
        { layer: "Build CI", name: "Single-Use Clean Runner", tech: "Pod Terminates After 1 Job", detail: "Executes job cleanly in isolation—no leftover temp files or leaked secrets from prior builds." },
        { layer: "Storage", name: "Shared NVMe / Registry Cache", tech: "BuildKit Remote Cache Daemon", detail: "Retains fast build layer cache externally even though runner pod itself is disposable." },
        { layer: "Monitor", name: "Scale Back to Zero Pods", tech: "`minRunners: 0` Idle Cleanup", detail: "Destroys pod and consolidates idle EC2 nodes down to near-$0 overnight cost." }
      ],
      altPath: "Spot Instance Interrupted Mid-Build -> K8s Re-Queues Ephemeral Runner Pod Automatically"
    },
    softwareLevels: [
      { level: "Isolation", pick: "ARC + Kata / Firecracker (or Dedicated Spot Pool)", whyUpperHand: "NEVER run untrusted public PR forks inside shared cluster-privileged Docker-in-Docker pods!" }
    ],
    superiority: {
      beats: "Long-Lived Persistent Jenkins EC2 Agents & Shared Docker Daemons",
      whySuperior: "Zero 'disk full on Jenkins agent' surprises, ARM64 support, and 60% cheaper CI compute using Spot.",
      beatenBy: "Hosted managed runners (Cloudflare/GitHub/Depot) for tiny teams under $100/mo CI spend.",
      ruleOfThumb: "Never grant Docker-in-Docker privileges (`privileged: true`) to runners executing external public PR forks—use rootless BuildKit or Kata/Firecracker microVMs."
    },
    metrics: { throughput: "0 -> 200 concurrent runners", costProfile: "$ 60-75% cheaper than hosted seats", opsBurden: "Medium", consistency: "Clean ephemeral env per job" },
    pros: ["Eliminates crusty leftover files and hidden Jenkins agent state", "Accesses internal private VPC databases/registries cleanly", "Runs fast ARM64 Graviton & custom GPU test jobs"],
    cons: ["Requires external cache (S3/BuildKit) so ephemeral runs stay fast", "Unprotected privileged DinD pods risk container breakout on untrusted PRs"],
    tips: ["Use `kubernetes` or rootless BuildKit mode instead of legacy privileged Docker-in-Docker wherever possible.", "Run `minRunners: 0` outside working hours and keep 2 warm runners during business peak."]
  }
];
