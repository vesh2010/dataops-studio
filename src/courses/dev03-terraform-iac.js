module.exports = [
  {
    id: "dev-021", num: 121, track: "devops", moduleId: "dev-mod-03",
    title: "Small-Blast-Radius Layered State & Remote S3/GCS Locking",
    tagline: "Splits monolithic Terraform state into independent blast-radius layers (Network -> Data -> Compute) with strict state locking.",
    difficulty: "Foundational", latencyTier: "Scheduled / Infra Apply",
    dataKind: ["tfstate JSON", "State Locks", "HCL Outputs"],
    companies: [
      { name: "Gruntwork & HashiCorp Reference Arch", role: "Decoupled foundational VPC/IAM state from volatile application compute deployments.", spotlight: true },
      { name: "Stripe Cloud Foundation Team", role: "Enforced layered remote-state read boundaries so an app deploy can never corrupt core VPC routing.", spotlight: false }
    ],
    articles: [
      { title: "How to Structure Terraform Projects After 10 Years of Production Mistakes", outlet: "Gruntwork / Medium", url: "https://developer.hashicorp.com/terraform" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Layered Repo Directories", tech: "`00-net/` -> `10-data/` -> `20-app/`", detail: "Separates static core VPC from RDS databases and frequent K8s/ECS app releases." },
        { layer: "Security", name: "Atomic State Lock Check", tech: "S3 Native Lock (`use_lockfile`) / GCS", detail: "Blocks concurrent `terraform apply` runs that would corrupt JSON state silently." },
        { layer: "Control", name: "Read-Only Remote State Lookup", tech: "`data.terraform_remote_state` / SSM", detail: "Consumes VPC IDs and subnet lists via SSM Parameter Store or read-only remote state." },
        { layer: "Transform", name: "Targeted Plan & Blast Diff", tech: "`terraform plan -out=tfplan`", detail: "Reviews exact diff isolated strictly to the touched layer (never 900 unrelated resources)." },
        { layer: "Storage", name: "Encrypted Versioned State", tech: "KMS-Encrypted S3 Bucket Versioning", detail: "Retains immutable versioned backups of every historical `.tfstate` snapshot." },
        { layer: "Verify", name: "Post-Apply Smoke Check", tech: "Outputs Exported to SSM/Registry", detail: "Publishes clean endpoints for downstream layers without tight HCL coupling." }
      ],
      altPath: "State Lock Left Stale After Crash -> Inspect Running CI First, Then Safely Release Lock"
    },
    softwareLevels: [
      { level: "Layer Glue", pick: "SSM Parameter Store / Cloud Secrets > `terraform_remote_state`", whyUpperHand: "Publishing VPC IDs to SSM avoids granting app devs read access to sensitive database state buckets." }
    ],
    superiority: {
      beats: "Single 5,000-Resource Monolithic `main.tf` State File",
      whySuperior: "Plans finish in 8 seconds instead of 12 minutes, and a typo in microservice IAM never puts core VPC or RDS at risk.",
      beatenBy: "Monorepo Stacks (Terragrunt / TF Stacks) when dependencies between 50 layers need single-command DAG orchestration.",
      ruleOfThumb: "Group resources into the same state ONLY if they share the same owner, security sensitivity, and change cadence."
    },
    metrics: { throughput: "5-15s per layer `plan`", costProfile: "$ Near zero (S3 + KMS)", opsBurden: "Low", consistency: "ACID lock serialization" },
    pros: ["Bounds accidental `destroy` blast radius strictly to one layer", "Fast plans make PR infrastructure reviews practical", "Separates state read permissions cleanly by sensitivity"],
    cons: ["Requires passing outputs cleanly across layer boundaries", "Cross-layer refactors need ordered applies"],
    tips: ["Enable S3 bucket versioning + KMS encryption + `use_lockfile = true` (Terraform 1.10+ native S3 lock removes DynamoDB table boilerplate!).", "Never mix `prod` and `staging` inside Terraform workspaces of the same state backend bucket—isolate accounts/buckets."]
  },
  {
    id: "dev-022", num: 122, track: "devops", moduleId: "dev-mod-03",
    title: "Terragrunt & Terraform Stacks DRY Multi-Region Orchestration",
    tagline: "Eliminates copy-pasted backend blocks across dev/stage/prod-us/prod-eu while orchestrating cross-module dependency DAGs.",
    difficulty: "Intermediate", latencyTier: "Scheduled / Infra Apply",
    dataKind: ["HCL Inputs", "Module Versions", "DAG Graph"],
    companies: [
      { name: "Spotify & Monzo Cloud Platform", role: "Kept 30+ accounts identical using thin versioned root wrappers and pinned module tags.", spotlight: true },
      { name: "HashiCorp Terraform Stacks Users", role: "Multi-region coordinated rollouts across US/EU/APAC clusters from unified declarations.", spotlight: false }
    ],
    articles: [
      { title: "DRY Multi-Region Terraform Architecture With Terragrunt & Pinned Modules", outlet: "Gruntwork / Medium", url: "https://terragrunt.gruntwork.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Central Versioned Modules", tech: "`terraform-aws-eks?ref=v3.2.0`", detail: "Application & infra modules live in versioned Git tags tested independently." },
        { layer: "Control", name: "Thin Per-Env Config Tree", tech: "`live/prod/ap-south-1/eks/terragrunt.hcl`", detail: "Stores ONLY environment inputs & pinned module tag—zero duplicated backend/provider HCL." },
        { layer: "Transform", name: "Auto-Generate Backend & Inputs", tech: "Generated `backend.tf` + Mock Outputs", detail: "Generates per-folder unique S3 key paths automatically preventing accidental state collisions." },
        { layer: "Build CI", name: "Dependency DAG Parallel Apply", tech: "`terragrunt run-all plan` / Graph", detail: "Resolves VPC -> EKS -> Addons order and parallelizes independent modules safely." },
        { layer: "Verify", name: "Staged Tag Promotion", tech: "Test `v3.2.0` in Dev Before Prod", detail: "Upgrades `dev` first, verifies, then bumps tag in `prod` via Git PR." },
        { layer: "Storage", name: "Per-Unit Isolated State", tech: "Zero Shared Blast Radius", detail: "Every leaf directory holds its own crisp isolated state file." }
      ],
      altPath: "Upstream Module Not Applied Yet -> Mock Outputs Allow Clean Dry-Run `plan` Across Unbuilt DAG"
    },
    softwareLevels: [
      { level: "Wrapper Choice", pick: "Terragrunt or Native TF Stacks (over Copy-Paste Folders)", whyUpperHand: "Guarantees dev/stage/prod differ ONLY in tiny scalar inputs + pinned SemVer tags rather than diverging HCL copies." }
    ],
    superiority: {
      beats: "Copy-Pasting `vpc.tf` and `eks.tf` Across 6 Environment Folders",
      whySuperior: "Eliminates subtle config drift where staging uses an older module structure than prod.",
      beatenBy: "Plain Terraform directories on simple 1-region 3-folder setups (avoid extra wrapper complexity unnecessarily!).",
      ruleOfThumb: "Pin production module `source` strictly to immutable Git tags (`?ref=v2.4.1`), NEVER floating `ref=main`!"
    },
    metrics: { throughput: "Parallel multi-region DAG", costProfile: "$0 OSS", opsBurden: "Medium", consistency: "DRY template parity" },
    pros: ["Zero copy-paste backend/provider boilerplate across environments", "Allows Dev/Stage/Prod to test different module versions safely", "Prevents accidental state key collisions"],
    cons: ["Adds Terragrunt/Stacks abstraction for newcomers to learn", "Needs explicit mock outputs for cross-module `plan` before initial apply"],
    tips: ["Use `dependency` blocks with `mock_outputs_allowed_terraform_commands = ['validate', 'plan']` so multi-module plans work smoothly on fresh stacks.", "Keep nesting shallow (`region/component`) so paths stay human-readable."]
  },
  {
    id: "dev-023", num: 123, track: "devops", moduleId: "dev-mod-03",
    title: "Zero-Downtime Immutable Infrastructure Lifecycle (`create_before_destroy`)",
    tagline: "Prevents Terraform from accidentally destroying active databases, load balancers, or security groups before replacements go live.",
    difficulty: "Intermediate", latencyTier: "Zero-Downtime Rollout",
    dataKind: ["Lifecycle Rules", "EC2 Launch Templates", "TG Attachments"],
    companies: [
      { name: "Airbnb Core Infra", role: "Eliminated mid-apply target-group outages via `create_before_destroy` and `name_prefix` patterns.", spotlight: true },
      { name: "Datadog AWS Operations", role: "Protected stateful KMS keys and RDS instances with mandatory `prevent_destroy` lifecycle gates.", spotlight: false }
    ],
    articles: [
      { title: "Terraform Footguns: Avoiding Accidental Downtime With Lifecycle Rules", outlet: "HashiCorp / Medium", url: "https://developer.hashicorp.com/terraform" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Immutable Config Change", tech: "Launch Template / Cert / SG Edit", detail: "Change forces resource replacement (`-/+`) in Terraform plan graph." },
        { layer: "Control", name: "Lifecycle Check & Name Prefix", tech: "`name_prefix` + `create_before_destroy`", detail: "Uses randomized `name_prefix` instead of fixed `name` so new & old resources coexist briefly." },
        { layer: "Deploy", name: "Create Replacement Resource First", tech: "Green SG / Green Cert / Green ASG", detail: "Provisions replacement resource cleanly alongside running production infra." },
        { layer: "Verify", name: "Attach Downstream Consumers", tech: "ALB / Instance Refresh Health Wait", detail: "Points load balancer / instances to new resource and confirms health probes pass." },
        { layer: "Storage", name: "Destroy Old Resource Safely", tech: "Post-Cutover Cleanup", detail: "Deletes obsolete resource ONLY after zero traffic depends on it." },
        { layer: "Security", name: "`prevent_destroy` Safeguard", tech: "Protected RDS / KMS / S3 State", detail: "Stateful datastores block `terraform apply` completely if plan shows `-/` destruction." }
      ],
      altPath: "Fixed Name Collision (`AlreadyExists`) -> Always Pair `create_before_destroy` With `name_prefix`"
    },
    softwareLevels: [
      { level: "State Guard", pick: "`lifecycle { prevent_destroy = true }`", whyUpperHand: "Fails Terraform plans immediately at validation time if any refactor attempts to recreate production RDS or S3." }
    ],
    superiority: {
      beats: "Default Terraform Destroy-Then-Create Ordering on Production Infra",
      whySuperior: "Eliminates the infamous 4-minute blackhole when updating Security Groups, SSL certs, or ASG Launch Templates.",
      beatenBy: "External Blue-Green cluster swaps (when replacing an entire EKS cluster cleanly without in-place mutation risk).",
      ruleOfThumb: "Every security group, TLS cert, IAM role, and launch template attached to live traffic MUST use `name_prefix` + `create_before_destroy = true`."
    },
    metrics: { throughput: "0s cutover gap", costProfile: "$0", opsBurden: "Very Low", consistency: "Ordered dependency graph" },
    pros: ["Eliminates surprise mid-apply production outages", "Protects irreplaceable databases and KMS keys from typos", "Plays nicely with ASG Instance Refresh rolling swaps"],
    cons: ["Forget `name_prefix` and `create_before_destroy` fails with AWS DuplicateName errors", "`prevent_destroy` requires manual removal before intentional teardown"],
    tips: ["Always inspect `grep -E 'forces replacement'` in PR plans automatically using CI plan-summary bots!", "Put `ignore_changes = [desired_capacity]` on ASGs managed by Cluster Autoscaler/Karpenter so Terraform doesn't revert autoscaling."]
  },
  {
    id: "dev-024", num: 124, track: "devops", moduleId: "dev-mod-03",
    title: "Versioned Private Terraform Registry & Contract Testing",
    tagline: "Treats internal infrastructure modules like versioned public APIs with ephemeral sandbox tests before publishing SemVer tags.",
    difficulty: "Advanced", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["HCL Modules", "`terraform test`", "SemVer Releases"],
    companies: [
      { name: "Capital One & JPMC Cloud Enablement", role: "Published golden compliant VPC/RDS/EKS modules enforcing CIS security out of the box.", spotlight: true },
      { name: "HashiCorp Registry Maintainers", role: "Adopted native `terraform test` (.tftest.hcl) eliminating external Go boilerplate for simple checks.", spotlight: false }
    ],
    articles: [
      { title: "Writing Golden Infrastructure Modules With Native `terraform test` & SemVer", outlet: "HashiCorp Blog / Medium", url: "https://developer.hashicorp.com/terraform/language/tests" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Golden Module Repo PR", tech: "`terraform-aws-rds-postgres`", detail: "Encodes company encryption, backup retention, VPC placement, and KMS rules cleanly." },
        { layer: "Verify", name: "Static Lint & Policy Checks", tech: "`tflint` + `checkov` + `terraform validate`", detail: "Fast 10-second static verification of types, variable constraints, and security defaults." },
        { layer: "Build CI", name: "Unit & Real Ephemeral Tests", tech: "`terraform test` (Mock + Apply)", detail: "Runs fast mocked plan assertions plus isolated sandbox apply & teardown checks." },
        { layer: "Control", name: "SemVer Release & Changelog", tech: "Release Please -> `v4.1.0`", detail: "Flags breaking variable removals as MAJOR `v5.0.0`, safe additions as MINOR." },
        { layer: "Storage", name: "Publish to Registry", tech: "Private Terraform Registry / Git Tag", detail: "Makes tested module consumable across 50 product teams via 10 lines of HCL." },
        { layer: "Monitor", name: "Fleet Version Adoption", tech: "Renovate Tracking + Deprecation", detail: "Guides teams cleanly off outdated module versions onto patched releases." }
      ],
      altPath: "Module Test Fails Mid-Sandbox Apply -> `finally` Block Tears Down Test Cloud Infra Safely"
    },
    softwareLevels: [
      { level: "Test Runner", pick: "Native `terraform test` (.tftest.hcl) / Terratest", whyUpperHand: "Native HCL `mock_provider` tests validate complex `for_each`/count logic in 1s without spawning paid cloud resources." }
    ],
    superiority: {
      beats: "Unversioned Copy-Pasted HCL Snippets Across Application Teams",
      whySuperior: "Teams get compliant encrypted databases & IAM roles with zero security expertise while platform engineers roll fixes via SemVer.",
      beatenBy: "Over-abstracted 'god modules' wrapping 80 Terraform resources with 150 boolean flags (keep modules cohesive!).",
      ruleOfThumb: "Never build giant mega-modules that force every team into 100 unused variables; compose small cohesive domain modules (`vpc`, `eks`, `rds`)."
    },
    metrics: { throughput: "50+ consumer squads", costProfile: "$ Tiny sandbox test spend", opsBurden: "Medium", consistency: "Compliant golden defaults" },
    pros: ["Embeds CIS encryption, logging, and tagging defaults automatically", "Prevents accidental breaking changes across teams via SemVer", "Drastically accelerates new service provisioning"],
    cons: ["Over-engineered wrapper modules hide useful Terraform provider features", "Requires disciplined SemVer hygiene on variable renames"],
    tips: ["Use Terraform variable `validation {}` blocks liberally so typos fail fast locally before hitting AWS APIs.", "Avoid wrapping trivial 1-resource wrappers (don't wrap `aws_s3_bucket` without real security defaults)."]
  },
  {
    id: "dev-025", num: 125, track: "devops", moduleId: "dev-mod-03",
    title: "Multi-Account Cloud Landing Zone & Automated Account Vending",
    tagline: "Gives every team and environment (`dev`, `stage`, `prod`, `security`, `shared`) its own isolated AWS/GCP account boundary.",
    difficulty: "Advanced", latencyTier: "Scheduled / Infra Apply",
    dataKind: ["Org Accounts", "SCPs", "Audit Aggregators"],
    companies: [
      { name: "AWS Well-Architected / Monzo Bank", role: "Isolated 100+ microservices into separate accounts stopping noisy-neighbor API quotas and credential bleed.", spotlight: true },
      { name: "Airbnb & Netflix Account Architecture", role: "Automated account vending baselines shipping VPCs, CloudTrail, GuardDuty, and SSO in 15 minutes.", spotlight: false }
    ],
    articles: [
      { title: "Why 10-Year Architects Put Every Environment in a Separate Cloud Account", outlet: "AWS Architecture / Medium", url: "https://aws.amazon.com/organizations" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Account Request PR (YAML)", tech: "Git Request (`team: billing, env: prod`)", detail: "Product team submits structured YAML requesting isolated cloud environment." },
        { layer: "Control", name: "Account Vending Factory", tech: "AFT / Control Tower / GCP Folders", detail: "Creates isolated AWS Account or GCP Project placed inside correct Organization Unit (OU)." },
        { layer: "Security", name: "Mandatory Org Guardrails", tech: "Service Control Policies (SCPs)", detail: "Enforces un-bypassable root bans: cannot disable CloudTrail, cannot open public S3/RDS, region lock." },
        { layer: "Network", name: "Baseline VPC & SSO Attach", tech: "RAM Shared Subnets + IAM SSO", detail: "Attaches pre-carved non-overlapping IPv4 CIDR block & wires SSO permission sets." },
        { layer: "Monitor", name: "Centralized Log & Audit Sink", tech: "Delegated Security & Log Accounts", detail: "Streams CloudTrail, VPC Flow Logs, and GuardDuty findings to tamper-proof Security Account." },
        { layer: "Verify", name: "Cost Tagging & Budget Alerts", tech: "Billing Alerts + FinOps Tags", detail: "Hands over ready account endpoint automatically in ~15 minutes." }
      ],
      altPath: "Rogue Admin Tries Deleting Audit Logs -> Org SCP Rejects Call Even for Account Administrator"
    },
    softwareLevels: [
      { level: "Isolation Unit", pick: "AWS Account / GCP Project (vs Single Shared Account)", whyUpperHand: "Accounts isolate blast radius, API rate limits, IAM wildcards, AND simplify exact per-team billing natively." }
    ],
    superiority: {
      beats: "Shoving Dev, Staging, Prod & Billing Inside One Giant Shared Cloud Account",
      whySuperior: "An IAM `*:Resource:*` mistake in dev literally cannot touch production datastores or trigger account-wide AWS API throttling.",
      beatenBy: "Single-account namespace isolation only at early <5 person startup pre-PMF stage.",
      ruleOfThumb: "At minimum create 4 accounts Day 1: `management` (empty of workloads), `security-logs` (WORM logs), `shared-net/ci`, and separate `dev`/`prod` workload accounts."
    },
    metrics: { throughput: "~15m new account provision", costProfile: "$0 org overhead", opsBurden: "Medium", consistency: "Un-bypassable SCP safety" },
    pros: ["Hard cloud-level blast radius & API quota isolation", "Clean per-team FinOps billing without tagging hacks", "Tamper-proof centralized security logs"],
    cons: ["Sharing VPCs/DNS/ECR across accounts requires AWS RAM & Transit Gateway planning", "CIDR IP allocation needs upfront IPAM planning"],
    tips: ["Never run application workloads inside the root Organization Management account (SCPs don't apply to the management account!).", "Use AWS IPAM / NetBox before creating accounts so VPC CIDRs never overlap later during peering."]
  },
  {
    id: "dev-026", num: 126, track: "devops", moduleId: "dev-mod-03",
    title: "Automated Drift Detection & Scheduled IaC Plan Reconciliation",
    tagline: "Catches sneaky console clicks (`ClickOps`) within hours before forgotten manual tweaks break future emergency applies.",
    difficulty: "Intermediate", latencyTier: "Scheduled / Daily Sync",
    dataKind: ["Live Cloud APIs", "`.tfstate`", "Slack Drift Reports"],
    companies: [
      { name: "Spotify & Spacelift Adopters", role: "Ran read-only scheduled `terraform plan` sweeps every 6h surfacing console firewall edits fast.", spotlight: true },
      { name: "Slack / GitLab Infrastructure", role: "Automated drift alerts posting offending CloudTrail IAM actor alongside exact diff.", spotlight: false }
    ],
    articles: [
      { title: "Ending ClickOps Quietly: Automated Terraform Drift Detection Architectures", outlet: "Spacelift / Medium", url: "https://spacelift.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Scheduled Read-Only Trigger", tech: "Cron Every 6h / Atlantis / Spacelift", detail: "Runs read-only OIDC role (`ReadOnlyAccess` / `plan`-only) against production layers." },
        { layer: "Control", name: "Detailed Exit-Code Plan", tech: "`terraform plan -detailed-exitcode`", detail: "Returns `0` (clean), `1` (error), or `2` (live cloud diverged from Git!)." },
        { layer: "Ingest", name: "Parse Diff + Exclude Noise", tech: "JSON Plan Filter (`jq` / OPA)", detail: "Filters noisy timestamp updates cleanly, spotlighting modified rules, SG CIDRs, or IAM." },
        { layer: "Monitor", name: "Correlate With CloudTrail Actor", tech: "Who Clicked in Console?", detail: "Queries recent audit trail to identify whether AWS Service or human ClickOps made change." },
        { layer: "Verify", name: "Alert Slack / Open GitHub Issue", tech: "Readable Diff Summary", detail: "Posts actionable diff with recommendation: import into HCL OR revert via `apply`." },
        { layer: "Deploy", name: "Optional Safe Self-Heal", tech: "Auto-Apply ONLY Low-Risk Tags/WAF", detail: "Never blindly auto-apply stateful DB/networking drift without human confirmation!" }
      ],
      altPath: "Exit Code `2` Detected -> Team Fixes Drift Within 24h Instead of Discovering During Outage"
    },
    softwareLevels: [
      { level: "Run Role", pick: "Separate Read-Only Plan Role vs Write Apply Role", whyUpperHand: "Scheduled drift checks run automatically on cron with zero risk of mutating live production infrastructure." }
    ],
    superiority: {
      beats: "Running `terraform plan` Only When Someone Happens to Modify That Folder Months Later",
      whySuperior: "Eliminates terrifying 80-line unknown drift surprises right when you desperately need an emergency security patch.",
      beatenBy: "Continuous in-cluster controllers like Crossplane/ArgoCD (when infra lives natively inside K8s reconciliation loops).",
      ruleOfThumb: "Never blindly auto-reconcile (`auto-apply`) Terraform drift on stateful layers; alert & confirm so you don't accidentally revert an intentional incident mitigation!"
    },
    metrics: { throughput: "6h drift detection SLA", costProfile: "$ Near zero CI cron", opsBurden: "Low", consistency: "Git == Live Cloud check" },
    pros: ["Exposes hidden ClickOps edits while fresh in everyone's memory", "Keeps emergency `terraform apply` clean and predictable", "Strengthens security compliance audits"],
    cons: ["Read-only checks on huge states can hit cloud API rate limits if staggered poorly", "Some AWS resources suffer perpetual provider metadata diffs requiring `ignore_changes`"],
    tips: ["Use `-detailed-exitcode`: exit `0` = no changes, `2` = drift present (fail/alert cleanly!).", "Stagger cron triggers by layer instead of firing 100 `plan` jobs simultaneously at `:00`."]
  },
  {
    id: "dev-027", num: 127, track: "devops", moduleId: "dev-mod-03",
    title: "Pre-Plan Terraform Policy-as-Code & FinOps PR Cost Bot",
    tagline: "Blocks public buckets, unencrypted volumes, and $15k/month accidental NAT/GPU provisions right inside PR comments before `apply`.",
    difficulty: "Intermediate", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["`tfplan.json`", "OPA Policies", "Price Catalogs"],
    companies: [
      { name: "Infracost & Airbnb FinOps Engineering", role: "Added line-by-line `$X/mo` infrastructure cost diffs straight into every Terraform PR.", spotlight: true },
      { name: "Snyk / Checkov DevSecOps Adopters", role: "Evaluated `tfplan.json` post-variable-resolution rather than brittle raw HCL regex scans.", spotlight: false }
    ],
    articles: [
      { title: "Evaluating Resolved `tfplan.json` With OPA Conftest & Infracost in CI", outlet: "Infracost / Medium", url: "https://www.infracost.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "PR Modifies `.tf` Files", tech: "Terraform PR Opened", detail: "Developer proposes new RDS instance, S3 bucket, or Kubernetes node pool." },
        { layer: "Transform", name: "Generate Resolved JSON Plan", tech: "`terraform show -json tfplan`", detail: "Expands all variables, `for_each`, modules, and default tags into exact concrete JSON." },
        { layer: "Security", name: "OPA Conftest Security Gate", tech: "Rego Rules Over `resource_changes`", detail: "Hard-blocks public `0.0.0.0/0` ingress, unencrypted EBS, missing KMS keys, or `*` IAM." },
        { layer: "Monitor", name: "Infracost Monthly Delta Calc", tech: "PR Diff Cost Breakdown", detail: "Calculates `Monthly cost will increase by +$1,420/mo` with per-resource line items." },
        { layer: "Verify", name: "Threshold Escalation Gate", tech: "Finance Signoff Above +$1k/mo", detail: "Routes expensive GPU/RDS upgrades for FinOps lead review automatically." },
        { layer: "Deploy", name: "Signed Exact Plan Apply", tech: "Apply Verified `tfplan` Only", detail: "Ensures merge executes the exact inspected plan binary cleanly." }
      ],
      altPath: "Violation Found (`0.0.0.0/0` Port 5432) -> CI Fails & Prints Exact Remediation Line in 15 Seconds"
    },
    softwareLevels: [
      { level: "Scan Target", pick: "Compiled `tfplan.json` > Raw HCL Text", whyUpperHand: "Raw HCL regexes miss values injected via variables or dynamic `for_each` maps; `tfplan.json` has 100% resolved values." }
    ],
    superiority: {
      beats: "Discovering Public Exposure or $10k Billing Surprises 30 Days Later on Cloud Invoice",
      whySuperior: "Shifts BOTH security AND cloud cost awareness left directly to the engineer authoring the PR.",
      beatenBy: "Cloud SCPs (must always keep SCPs too as un-bypassable runtime backstop!).",
      ruleOfThumb: "Test OPA rules against `terraform show -json tfplan`, NOT raw `.tf` files, AND post Infracost cost diffs cleanly in PR comments."
    },
    metrics: { throughput: "<20s policy + cost check", costProfile: "$ Prevents $10k+ billing mistakes", opsBurden: "Low", consistency: "Resolved JSON accuracy" },
    pros: ["Eliminates surprise 10x AWS/GCP monthly bill shocks", "Evaluates actual computed variables and module outputs accurately", "Educates devs directly inside PR review loops"],
    cons: ["Needs clean handling of usage-based costs (egress/requests) via Infracost usage files", "Policy changes need automated unit tests (`conftest verify`)"],
    tips: ["Always pipe `terraform plan` output into an artifact (`-out=tfplan`) so merge runs `terraform apply tfplan` rather than re-planning under changed conditions.", "Keep OPA violation messages human-friendly with copy-paste fix snippets."]
  },
  {
    id: "dev-028", num: 128, track: "devops", moduleId: "dev-mod-03",
    title: "Ephemeral Terraform Preview Stacks With TTL Cleanups",
    tagline: "Allows testing real cloud queues, buckets, and IAM roles per PR cleanly without leaking zombie cloud infrastructure.",
    difficulty: "Intermediate", latencyTier: "CI / Rollout (<5m)",
    dataKind: ["PR Workspaces", "Tagged Resources", "TTL Reaper"],
    companies: [
      { name: "Databricks & HashiCorp QA Teams", role: "Isolated ephemeral cloud integration environments torn down via scheduled tag reapers.", spotlight: true },
      { name: "Env0 / Scalr Platform Users", role: "Auto-enforced `ttl_expires_at` tags destroying forgotten dev cloud resources at 7 PM daily.", spotlight: false }
    ],
    articles: [
      { title: "Building Self-Destructing Ephemeral Cloud Environments With Terraform & TTL Reapers", outlet: "Env0 / Medium", url: "https://env0.com" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "PR Label `ephemeral-env`", tech: "Opt-In CI Dispatch / PR Tag", detail: "Spins up cloud stack only when developer opts in or touches infra modules." },
        { layer: "Transform", name: "Inject PR Prefix & TTL Tag", tech: "`ephemeral=true`, `expires_at=...`", detail: "Scopes every bucket, role, queue, and state key to `pr-129-*` plus mandatory TTL tag." },
        { layer: "Deploy", name: "Provision Isolated Stack", tech: "Dedicated Sandbox Cloud Account", detail: "Applies stack ONLY inside disposable Sandbox Account (never production!)." },
        { layer: "Verify", name: "Run Integration E2E Suite", tech: "Real S3/SQS/IAM Validation", detail: "Executes real cloud integration tests impossible to mock fully locally." },
        { layer: "Storage", name: "PR Close -> `terraform destroy`", tech: "Guaranteed Trigger on Close/Merge", detail: "Runs `destroy` automatically plus cleans up remote state file cleanly." },
        { layer: "Monitor", name: "AWS Nuke / Cloud Custodian Reaper", tech: "Daily Sweep (`expires_at < now`)", detail: "Fallback reaper terminates leaked zombie infrastructure even if CI webhook missed." }
      ],
      altPath: "`terraform destroy` Hangs on Non-Empty Bucket -> Set `force_destroy = true` Safely in Sandbox"
    },
    softwareLevels: [
      { level: "Fail-Safe", pick: "Sandbox Account + Cloud Nuke Sweeper", whyUpperHand: "CI hooks occasionally miss `closed` timeouts—a daily `expires_at` tag sweeper guarantees zero runaway sandbox bills." }
    ],
    superiority: {
      beats: "Mocking AWS IAM/SQS Perfectly in LocalStack Then Failing on Real IAM Quirks in Prod",
      whySuperior: "Tests genuine cloud permissions and quotas safely while capping lifespan and cost automatically.",
      beatenBy: "LocalStack/Miniflare unit mocks for rapid 2-second developer iteration (use BOTH!).",
      ruleOfThumb: "Never point ephemeral `terraform destroy` pipelines at shared accounts—isolate ephemeral stacks inside dedicated disposable sandbox accounts."
    },
    metrics: { throughput: "2-6m sandbox lifecycle", costProfile: "$ Capped by TTL sweep", opsBurden: "Low", consistency: "Real cloud API parity" },
    pros: ["Catches subtle IAM permission & cloud resource name limits early", "Zero forgotten zombie NAT Gateways draining budget", "Clean parallel testing per PR"],
    cons: ["Slow heavy resources (RDS/EKS) take 12-18 mins; keep them pooled or mocked", "Requires careful resource name length prefixes (`<=63` chars)"],
    tips: ["Use `default_tags` on the Terraform AWS provider to stamp `created_by`, `pr_num`, and `ttl` onto every resource automatically.", "Gate ephemeral RDS creation behind label triggers rather than firing on every typo commit."]
  },
  {
    id: "dev-029", num: 129, track: "devops", moduleId: "dev-mod-03",
    title: "Zero-Downtime Terraform Refactoring (`moved` & `import` Blocks)",
    tagline: "Renames modules, reorganizes `count` -> `for_each`, and adopts legacy ClickOps resources declaratively without destroying production.",
    difficulty: "Advanced", latencyTier: "Scheduled / Infra Apply",
    dataKind: ["`moved` Blocks", "`import` Blocks", "State Mappings"],
    companies: [
      { name: "Spotify & HashiCorp Enterprise Migrations", role: "Migrated thousands of ClickOps security groups and renamed modules cleanly through reviewed PRs.", spotlight: true },
      { name: "Cloudflare Platform Refactoring", role: "Used declarative `moved` blocks to eliminate risky local engineer `terraform state mv` laptop surgery.", spotlight: false }
    ],
    articles: [
      { title: "Mastering Zero-Downtime Terraform Refactors With Declarative `moved` & `import`", outlet: "HashiCorp / Medium", url: "https://developer.hashicorp.com/terraform" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Identify Legacy / ClickOps Infra", tech: "Rename or `count -> for_each`", detail: "Need to refactor module name or convert brittle numeric index `[0]` to stable map key `for_each`." },
        { layer: "Transform", name: "Author Declarative `moved` Block", tech: "`moved { from = ... to = ... }`", detail: "Tells Terraform cleanly in Git PR that existing cloud object moved addresses (ZERO destroy!)." },
        { layer: "Ingest", name: "Adopt Legacy via `import` Block", tech: "`import { to = ... id = ... }`", detail: "Brings existing manually created resources into HCL & even auto-generates starter config (`-generate-config-out`)." },
        { layer: "Verify", name: "Verify Zero Destroys in Plan", tech: "`Plan: 0 to add, 0 to change, 0 to destroy`", detail: "Team reviews PR confirming plan prints pure moves/imports with ZERO replacements!" },
        { layer: "Deploy", name: "CI Applies Safe State Update", tech: "Reviewed PR Merge Apply", detail: "CI commits exact state address remap atomically without developer touching production state manually." },
        { layer: "Storage", name: "Retire Old `moved` Blocks", tech: "Post-Apply Follow-up Cleanup", detail: "Optionally removes `moved` blocks in next PR once all env states are updated." }
      ],
      altPath: "Plan Shows `1 to destroy` -> Stop Immediately! Address Mapping Mismatch Caught Before Damage"
    },
    softwareLevels: [
      { level: "Refactor Mechanism", pick: "Declarative `moved`/`import` Blocks > CLI `state mv`", whyUpperHand: "CLI `state mv` happens un-reviewed on a laptop BEFORE PR check; declarative blocks appear clearly inside GitHub PR diffs!" }
    ],
    superiority: {
      beats: "Running Imperative `terraform state mv` Commands Manually From Developer Laptops",
      whySuperior: "Full peer review + safe rollback + works identically across Dev, Staging, and Prod automatically on merge!",
      beatenBy: "Manual `state rm` ONLY when intentionally detaching shared infra cleanly without destroying it.",
      ruleOfThumb: "Prefer `for_each = toset(...)` over `count` from Day 1; removing item `[0]` from a `count` list shifts indices and forces destructive recreation!"
    },
    metrics: { throughput: "0s downtime refactor", costProfile: "$0", opsBurden: "Low", consistency: "PR-reviewed state changes" },
    pros: ["Eliminates terrifying live laptop `state mv` typos", "Applies identically across 10 environments in sequence", "Brings ClickOps resources cleanly under CI control"],
    cons: ["Requires keeping `moved` blocks until all active environments apply once", "Cross-state splits still need careful `state rm` + target `import` blocks"],
    tips: ["Use `terraform plan -generate-config-out=generated.tf` alongside `import` blocks to scaffold HCL for ugly ClickOps resources rapidly.", "Never use `count` for lists of security groups, IAM users, or subnets—always use `for_each` maps!"]
  },
  {
    id: "dev-030", num: 130, track: "devops", moduleId: "dev-mod-03",
    title: "Crossplane Kubernetes Control Plane vs Terraform Hybrid Cloud",
    tagline: "Turns AWS/GCP resources into Kubernetes CRDs for continuous drift healing & developer self-service inside K8s.",
    difficulty: "Advanced", latencyTier: "Real-Time Reconciliation",
    dataKind: ["XRDs / Claims", "Managed Resources", "API Loops"],
    companies: [
      { name: "Volvo Cars & Nike Cloud Platform", role: "Built internal self-service DB/Bucket platform APIs exposed as clean Kubernetes Crossplane Claims.", spotlight: true },
      { name: "Upbound Enterprise Platform Teams", role: "Paired Terraform for base VPC/Cluster bootstrap with Crossplane for app-owned RDS/SQS.", spotlight: false }
    ],
    articles: [
      { title: "Crossplane vs Terraform After 10 Years: When Continuous Reconciliation Beats Batch Runs", outlet: "CNCF Crossplane / Medium", url: "https://docs.crossplane.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "App Team K8s `Claim` YAML", tech: "`kind: PostgresInstanceClaim`", detail: "App devs request a database cleanly alongside `Deployment.yaml` inside their app repo." },
        { layer: "Control", name: "Platform XRD Composition", tech: "Crossplane Composite Resource", detail: "Maps simple 12-line dev claim onto compliant SubnetGroup + RDS + KMS + Secret sync." },
        { layer: "Deploy", name: "Cloud Provider Controller Loop", tech: "AWS/GCP Upbound Provider Pods", detail: "Continuously reconciles real AWS APIs toward desired state automatically." },
        { layer: "Security", name: "Inject Credentials Straight to Secret", tech: "`writeConnectionSecretToRef`", detail: "Writes generated DB endpoint & password straight into pod namespace K8s Secret—no copy-paste!" },
        { layer: "Monitor", name: "Continuous Self-Healing Loop", tech: "60s Control Loop Reconcile", detail: "Reverts unauthorized console changes within seconds rather than waiting for daily cron." },
        { layer: "Verify", name: "Terraform Base Bootstrap Layer", tech: "TF Builds VPC + EKS + Crossplane", detail: "Terraform boots foundational network & EKS once; Crossplane manages dynamic app infra inside." }
      ],
      altPath: "Namespace Deleted Accidentally -> Protect Stateful DBs With `deletionPolicy: Orphan`!"
    },
    softwareLevels: [
      { level: "Hybrid Split", pick: "Terraform (Foundations) + Crossplane (App Cloud Infra)", whyUpperHand: "Eliminates chicken-and-egg bootstrap while giving dev teams native GitOps/ArgoCD self-service for queues & buckets." }
    ],
    superiority: {
      beats: "Forcing App Teams to Open Separate Terraform PRs Every Time They Need One SQS Queue",
      whySuperior: "Zero drift (continuous 60s heal loop), unifies K8s + cloud infra into ArgoCD/Flux, and enables self-service platform APIs.",
      beatenBy: "Terraform for foundational static layers (landing zones, Transit Gateways, bare clusters, SaaS configs).",
      ruleOfThumb: "ALWAYS set `deletionPolicy: Orphan` on production Crossplane databases/buckets so deleting a K8s namespace can never cascade-delete customer data!"
    },
    metrics: { throughput: "60s continuous cloud reconcile", costProfile: "$ Control plane pods RAM", opsBurden: "High (initial) -> Low", consistency: "Always-on reconciliation" },
    pros: ["Unifies Kubernetes apps and cloud storage/queues in one GitOps workflow", "Continuous drift healing without waiting for CI crons", "Exposes simple golden claims hiding complex AWS wiring"],
    cons: ["Heavy controller RAM footprint (~1-2GB+ for full AWS providers)", "Debugging nested Composition templates is harder than reading `terraform plan`"],
    tips: ["Use `crossplane beta render` in CI PR checks so reviewers see resolved cloud resources cleanly before merging Compositions.", "Pin `deletionPolicy: Orphan` globally on stateful compositions."]
  }
];
