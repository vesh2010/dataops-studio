module.exports = [
  {
    id: "dev-031", num: 131, track: "devops", moduleId: "dev-mod-04",
    title: "Kubernetes Control Plane Loop (API Server -> etcd Raft -> Scheduler -> Kubelet)",
    tagline: "Reveals how level-triggered watch queues decouple declarative state from async pod creation across thousands of nodes.",
    difficulty: "Intermediate", latencyTier: "Real-Time Reconciliation",
    dataKind: ["K8s Objects", "etcd Raft WAL", "Watch Streams"],
    companies: [
      { name: "Google Borg / OpenAI Mega-Clusters", role: "Scaled single Kubernetes control planes to 7,500+ nodes via API Priority & Fairness + Informer caches.", spotlight: true },
      { name: "Shopify & Spotify Core K8s", role: "Tuned etcd NVMe fsync latency & watch bookmarks avoiding list-storm API blackouts.", spotlight: false }
    ],
    articles: [
      { title: "What Actually Happens When You Run `kubectl apply` (K8s Control Plane Internals)", outlet: "Kubernetes Docs / Medium", url: "https://kubernetes.io/docs/concepts/architecture/" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "API Server AuthN/AuthZ + Admit", tech: "HTTPS JSON -> Webhooks -> Mutate", detail: "Validates RBAC, runs mutating/validating admission webhooks, and checks OpenAPI schema." },
        { layer: "Storage", name: "etcd Raft Consensus Commit", tech: "Quorum fsync MVCC Revision", detail: "Persists object declaratively into etcd Raft WAL; emits `resourceVersion` watch event." },
        { layer: "Control", name: "Deployment -> ReplicaSet Watch", tech: "SharedInformer Event Queues", detail: "Controller Manager sees new `Deployment`, creates `ReplicaSet`, and spawns unbound Pods." },
        { layer: "Orchestrate", name: "kube-scheduler Filter & Score", tech: "Taints, Affinity, Resource Fit", detail: "Filters feasible nodes, scores spread/bin-packing balance, binds `spec.nodeName` cleanly." },
        { layer: "Compute", name: "Kubelet Pod Sync & CRI/CNI", tech: "containerd + CNI + CSI Mount", detail: "Node Kubelet sees bound Pod, pulls OCI image, allocates CNI IP, starts Linux cgroups/ns." },
        { layer: "Monitor", name: "Continuous Status & Probe Loop", tech: "`startup` / `readiness` / `liveness`", detail: "Updates `PodStatus` back into API Server triggering EndpointSlice traffic wiring." }
      ],
      altPath: "etcd High Disk Latency (`>10ms` fsync) -> API Timeouts & Leader Elections; Isolate etcd on NVMe"
    },
    softwareLevels: [
      { level: "State Store", pick: "Dedicated NVMe etcd Quorum (3 or 5 Nodes)", whyUpperHand: "Never run 2 or 4 etcd nodes (no fault tolerance gain!) and never colocate heavy disk I/O with etcd WAL." }
    ],
    superiority: {
      beats: "Imperative SSH Deployment Orchestration Loops",
      whySuperior: "Level-triggered asynchronous controllers recover automatically after network partitions or controller restarts without losing track.",
      beatenBy: "Serverless AWS ECS / Cloud Run for tiny teams with zero appetite for managing K8s upgrades or control planes.",
      ruleOfThumb: "90% of mysterious Kubernetes control-plane slowness comes down to etcd disk fsync stalls or un-paginated `LIST` calls hitting API Server RAM!"
    },
    metrics: { throughput: "5,000+ nodes per cluster", costProfile: "$ Managed CP ($73/mo EKS)", opsBurden: "Medium", consistency: "MVCC Raft linearizability" },
    pros: ["Resilient self-healing watch reconciliation survives controller crashes", "Strict pluggable CRI/CNI/CSI vendor independence", "Fine-grained Priority & Fairness prevents noisy client DoS"],
    cons: ["etcd WAL stalls lock the entire cluster scheduling loop", "Steep debugging curve across 6 async controllers"],
    tips: ["Always run odd-numbered etcd quorum (`3` or `5`), never `2` or `4`.", "Never use huge `LIST pods` loops in custom scripts—use Informers/watch with `resourceVersion=0` or Limit/Continue."]
  },
  {
    id: "dev-032", num: 132, track: "devops", moduleId: "dev-mod-04",
    title: "Cilium eBPF CNI Dataplane Replacing Legacy iptables kube-proxy",
    tagline: "Replaces O(N) iptables chains inside the Linux kernel with O(1) eBPF hash maps, Hubble L7 visibility, and WireGuard encryption.",
    difficulty: "Advanced", latencyTier: "Sub-Second (<1s)",
    dataKind: ["eBPF Maps", "Socket Packets", "Hubble Flows"],
    companies: [
      { name: "Datadog & Google GKE Dataplane V2", role: "Eliminated iptables lock contention and gained zero-overhead pod flow visibility at massive cluster scale.", spotlight: true },
      { name: "Capital One & Trip.com Infrastructure", role: "Cut service-to-service tail latency while enabling line-rate transparent node-to-node encryption.", spotlight: false }
    ],
    articles: [
      { title: "Why 10,000-Service Kubernetes Clusters Ditch iptables kube-proxy for Cilium eBPF", outlet: "Isovalent / CNCF", url: "https://cilium.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Pod Calls Service ClusterIP", tech: "`connect()` Syscall Hooked in Kernel", detail: "Instead of traversing thousands of iptables NAT chains, eBPF hooks socket connect directly." },
        { layer: "Control", name: "Cilium Agent & eBPF Map Sync", tech: "O(1) BPF Hash Lookup Table", detail: "Agent syncs EndpointSlices into atomic in-kernel eBPF service-to-pod backend hash maps." },
        { layer: "Network", name: "Direct Kernel Socket Routing", tech: "Bypasses iptables & Conntrack Overhead", detail: "Rewrites destination IP cleanly once at socket connect time for minimal CPU packet cost." },
        { layer: "Security", name: "Identity-Based L3/L4/L7 Policy", tech: "Security ID Cached in Packet Mark", detail: "Enforces DNS/HTTP method NetworkPolicies without brittle IP-range thrashing." },
        { layer: "Deploy", name: "Transparent WireGuard mTLS", tech: "Kernel-Level Pod-to-Pod Encrypt", detail: "Encrypts cross-node pod traffic cleanly without heavyweight app proxy sidecars." },
        { layer: "Monitor", name: "Hubble Live Flow Telemetry", tech: "DNS / HTTP / TCP Drop UI", detail: "Streams real-time dropped packets and DNS failures directly from eBPF ring buffers." }
      ],
      altPath: "Cluster IP Thrashing Under iptables -> Switching `kube-proxy-replacement=true` Cuts Tail Latency 40%"
    },
    softwareLevels: [
      { level: "CNI Engine", pick: "Cilium eBPF (kube-proxy replacement)", whyUpperHand: "iptables takes O(N) sequential chain updates on >5,000 Services causing random DNS/packet drops; Cilium stays O(1)." }
    ],
    superiority: {
      beats: "Legacy `kube-proxy` iptables Mode & Overlay-Only Flannel CNI",
      whySuperior: "O(1) routing speed, transparent WireGuard encryption, AND built-in L7/DNS Hubble observability without Envoy proxy RAM tax.",
      beatenBy: "Plain cloud VPC CNI (AWS VPC CNI alone) on small <50 node clusters needing zero CNI customization.",
      ruleOfThumb: "If your cluster runs >2,000 Services or needs zero-trust NetworkPolicies with DNS observability, enable Cilium kube-proxy replacement early."
    },
    metrics: { throughput: "O(1) kernel BPF lookup", costProfile: "$ Saves 200MB-1GB RAM/node vs sidecars", opsBurden: "Medium", consistency: "Identity-enforced network" },
    pros: ["Eliminates iptables lock storms during high pod churn", "Instant Hubble visibility showing exact `NetworkPolicy` packet drops", "Allows DNS-FQDN egress rules (`*.supabase.co`) safely"],
    cons: ["Requires Linux kernel >= 5.10 for full eBPF feature set", "Deep kernel debugging requires `cilium-dbg` expertise"],
    tips: ["Run `cilium connectivity test` right after CNI install before onboarding workloads.", "Remember AWS VPC CNI + Cilium Chaining Mode works when you want VPC native Pod IPs AND Cilium eBPF policy/Hubble!"]
  },
  {
    id: "dev-033", num: 133, track: "devops", moduleId: "dev-mod-04",
    title: "Pod QoS Classes (`Guaranteed` vs `Burstable`), CPU Limits & Linux OOM Killer Defense",
    tagline: "Stops CFS CPU throttling spikes and critical database OOMKills by configuring requests, limits, and Linux cgroups properly.",
    difficulty: "Intermediate", latencyTier: "Sub-Second (<1s)",
    dataKind: ["Cgroups v2", "CPU Quotas", "OOM Scores"],
    companies: [
      { name: "Indeed & Airbnb Core Compute Teams", role: "Removed unnecessary CPU limits eliminating artificial CFS quota tail-latency spikes across Go/Java pods.", spotlight: true },
      { name: "Cloudflare & Uber K8s Infra", role: "Pinned databases and stateful caches into `Guaranteed` QoS (`requests == limits`) to win OOM prioritization.", spotlight: false }
    ],
    articles: [
      { title: "Why 10-Year K8s Engineers Set Memory == Memory Limit & Drop CPU Limits", outlet: "Robust Perception / Medium", url: "https://home.robusta.dev" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Scheduler Reads `requests` Only", tech: "`resources.requests` (Node Capacity)", detail: "Scheduler checks ONLY `requests`, ignoring `limits` when placing pods on worker nodes." },
        { layer: "Transform", name: "Assign Pod QoS Class", tech: "Guaranteed / Burstable / BestEffort", detail: "Sets `Guaranteed` when CPU & Memory `requests == limits`; controls `oom_score_adj` priority." },
        { layer: "Control", name: "CPU Shares vs CFS Quota", tech: "Avoid Rigid CPU `limits` (Throttling)", detail: "Setting tight CPU `limits` triggers Linux 100ms CFS quota pauses even when node CPU sits 70% idle!" },
        { layer: "Storage", name: "Incompressible Memory Protection", tech: "`mem.request == mem.limit` Safe Rule", detail: "Memory cannot be throttled—exceeding node RAM invokes Linux kernel OOM Killer immediately." },
        { layer: "Verify", name: "Node Pressure Eviction Order", tech: "BestEffort Evicted First -> Guaranteed Last", detail: "Kubelet protects `Guaranteed` databases and control-plane pods last during memory crunch." },
        { layer: "Monitor", name: "Alert on `container_cpu_cfs_throttled`", tech: "Prometheus Throttling & OOMWatch", detail: "Detects hidden latency pauses and right-sizes requests via VPA recommendations." }
      ],
      altPath: "Pod Exceeds Memory Limit (`OOMKilled` Exit 137) -> Set Runtime Heap Flag `GOMEMLIMIT` / `-Xmx75%`"
    },
    softwareLevels: [
      { level: "Tuning Standard", pick: "`requests.cpu` (No CPU `limit`) + `requests.mem == limits.mem`", whyUpperHand: "Lets services burst into idle node CPU with zero throttling while protecting memory strictly against noisy neighbors!" }
    ],
    superiority: {
      beats: "Arbitrary CPU Limits & Undersized Overcommitted Memory Requests",
      whySuperior: "Eliminates invisible 100ms p99 freezes caused by CFS quota throttling while keeping OOM eviction predictable.",
      beatenBy: "Strict CPU `limits` ONLY on noisy multi-tenant untrusted sandboxes or Guaranteed low-jitter real-time telco pods.",
      ruleOfThumb: "CPU is compressible (drop `limits.cpu`, rely on `requests.cpu` shares); Memory is incompressible (set `requests.memory == limits.memory`!)."
    },
    metrics: { throughput: "Zero CFS pause stalls", costProfile: "$ Prevents 30% wasted node headroom", opsBurden: "Low", consistency: "Deterministic OOM order" },
    pros: ["Eliminates mysterious tail-latency spikes on Node/JVM/Go apps", "Protects mission-critical state pods with Guaranteed `oom_score_adj`", "Simplifies vertical right-sizing via VPA"],
    cons: ["Removing CPU limits requires monitoring noisy-neighbor CPU contention if nodes hit 95% total utilization", "JVM/Go runtimes need `GOMEMLIMIT`/`MaxRAMPercentage` below cgroup limit"],
    tips: ["Always configure `MaxRAMPercentage=75` (Java) or `GOMEMLIMIT=80%` (Go) so garbage collection runs BEFORE Linux kills the pod at 100% (`Exit 137`).", "Audit `container_cpu_cfs_throttled_periods_total / container_cpu_cfs_periods_total` in Grafana right now—you'll likely find throttled prod pods!"]
  },
  {
    id: "dev-034", num: 134, track: "devops", moduleId: "dev-mod-04",
    title: "Multi-AZ Fault Isolation With Topology Spread & PodDisruptionBudgets",
    tagline: "Prevents Kubernetes from packing all 3 replicas onto one EC2 node or single Availability Zone before maintenance drains hit.",
    difficulty: "Intermediate", latencyTier: "Zero-Downtime Rollout",
    dataKind: ["Pod Topology", "PDB Budgets", "Drain API"],
    companies: [
      { name: "Stripe & Monzo Multi-AZ Reliability", role: "Survived entire AWS Availability Zone power events seamlessly with zero customer downtime.", spotlight: true },
      { name: "Pinterest Kubernetes Fleet", role: "Audited PDB misconfigurations (`minAvailable: 100%`) that previously blocked critical node security patches.", spotlight: false }
    ],
    articles: [
      { title: "Surviving AWS AZ Failures & Node Drains With TopologySpreadConstraints & PDBs", outlet: "Kubernetes Blog / Medium", url: "https://kubernetes.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Multi-AZ Worker Pool", tech: "AZ-A + AZ-B + AZ-C Nodes", detail: "Cluster spans 3 independent Availability Zones with isolated power and fiber." },
        { layer: "Orchestrate", name: "TopologySpread Across Zones", tech: "`topologyKey: topology.kubernetes.io/zone`", detail: "Enforces `maxSkew: 1` across zones AND secondary host spread across separate VMs." },
        { layer: "Deploy", name: "PodDisruptionBudget Guard", tech: "`minAvailable: 2` (or `maxUnavailable: 1`)", detail: "Tells Kubernetes Eviction API never to drain too many pods simultaneously." },
        { layer: "Control", name: "Voluntary Drain / Karpenter Upgrade", tech: "`kubectl drain` Safe Serialization", detail: "Drains Node 1 cleanly; waits until Node 1's replacement pod passes Readiness on Node 4 before draining Node 2." },
        { layer: "Verify", name: "Survive Full AZ Outage", tech: "2/3 Replicas Stay Live Across Zones", detail: "Remaining 2 AZs continue serving traffic instantaneously if Zone-A vanishes." },
        { layer: "Monitor", name: "Validate Safe PDB Rules", tech: "Never Set `minAvailable == replicas`!", detail: "Audit policy rejects blocking PDBs (`1` pod deployment with `minAvailable: 1` freezes upgrades forever)." }
      ],
      altPath: "1-Replica App + `maxUnavailable: 0` PDB -> Blocks Node Drain & Security Patch Forever!"
    },
    softwareLevels: [
      { level: "Scheduling Rule", pick: "`topologySpreadConstraints` (`maxSkew: 1`) > Legacy `podAntiAffinity`", whyUpperHand: "Strict `podAntiAffinity` schedules 0 extra pods if you temporarily only have 2 nodes; `topologySpreadConstraints` supports flexible `ScheduleAnyway` fallback or crisp multi-level AZ+node spread." }
    ],
    superiority: {
      beats: "Default Bin-Packing Scheduler Placing All 3 Replicas Inside Same Zone or Host",
      whySuperior: "Eliminates 'single AZ blip took down all 3 replicas of auth-service' postmortems AND keeps rolling node OS patches 100% zero-downtime.",
      beatenBy: "Zonal pinning ONLY for ultra-chatty distributed caches/Kafka brokers where cross-AZ $0.01/GB data transfer dominates architecture.",
      ruleOfThumb: "Never set `minAvailable` equal to `replicas` (or `maxUnavailable: 0`) on a PDB—always use `maxUnavailable: 1` or `minAvailable: 50%` AND run >= 2 replicas for prod!"
    },
    metrics: { throughput: "0% traffic lost during AZ drop", costProfile: "$ Minimal cross-AZ LB balance", opsBurden: "Low", consistency: "Balanced maxSkew <= 1" },
    pros: ["Survives entire Availability Zone power/network partitions", "Makes Karpenter/EKS node upgrades completely automatic and outage-free", "Prevents single underlying host crash from killing every replica"],
    cons: ["Cross-AZ microservice chattiness costs $0.01-$0.02/GB unless Topology Aware Routing is enabled", "Bad PDB values silently stall cluster autoscaler and OS patching"],
    tips: ["Enable `trafficDistribution: PreferClose` (Kubernetes 1.31+) on Service manifests so in-zone pods talk to in-zone pods saving cross-AZ transfer bills while keeping multi-AZ resilience.", "Include both zone spread AND host spread constraints."]
  },
  {
    id: "dev-035", num: 135, track: "devops", moduleId: "dev-mod-04",
    title: "Graceful `SIGTERM` Draining, `preStop` Hooks & Zero-502 Pod Shutdown",
    tagline: "Fixes the classic Kubernetes 502 Bad Gateway race condition when terminating pods leave load balancer endpoints before draining ends.",
    difficulty: "Intermediate", latencyTier: "Zero-Downtime Rollout",
    dataKind: ["`SIGTERM` Signal", "EndpointSlices", "`preStop` Sleep"],
    companies: [
      { name: "Freestyle / Flant / Envoy SRE Teams", role: "Diagnosed and fixed async EndpointSlice vs `SIGTERM` race dropping connections during deploys.", spotlight: true },
      { name: "Datadog & DoorDash Gateway Teams", role: "Standardized `preStop: sleep 10` + `terminationGracePeriodSeconds: 60` across every HTTP pod.", spotlight: false }
    ],
    articles: [
      { title: "Why Kubernetes Drops Requests During Rolling Deploys (And the `preStop` Fix)", outlet: "Learnk8s / Medium", url: "https://learnk8s.io/graceful-shutdown" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Rollout Deletes Old Pod", tech: "Kube API Sets `deletionTimestamp`", detail: "Two ASYNC events fire simultaneously: Kubelet starts shutdown AND EndpointSlice removes IP." },
        { layer: "Control", name: "`preStop` Sleep Propagation Buffer", tech: "`preStop: sleep 10` (Async Safe)", detail: "Holds pod alive handling existing/straggler packets for 10s while ALB/kube-proxy/Envoy updates rules globally!" },
        { layer: "Network", name: "ALB / Envoy Stops New Traffic", tech: "Endpoint Removed From iptables/BPF", detail: "All cluster nodes and external ALBs finish flushing old Pod IP out of routing tables cleanly." },
        { layer: "Compute", name: "Kubelet Sends `SIGTERM` to PID 1", tech: "Use `exec` / Tini (Avoid `sh -c`!)", detail: "PID 1 receives `SIGTERM`, closes new listener cleanly, finishes in-flight DB queries." },
        { layer: "Verify", name: "Wait `terminationGracePeriodSeconds`", tech: "60s Draining Budget (> `preStop`)", detail: "App exits cleanly (`exit 0`) in <5s instead of brutal `SIGKILL` cutting active checkouts." },
        { layer: "Monitor", name: "Zero 502s Under Load Test", tech: "k6 Continuous Rollout Verification", detail: "Verifies 0.00% dropped requests across zero-downtime rolling replacement." }
      ],
      altPath: "Dockerfile Uses Shell Form `CMD npm start` -> `/bin/sh` Swallows `SIGTERM` Causing 30s Freeze + SIGKILL!"
    },
    softwareLevels: [
      { level: "Container Entrypoint", pick: "Exec Form `CMD [\"./app\"]` (or `tini`) + `preStop: sleep 10`", whyUpperHand: "Shell form wraps PID 1 inside `/bin/sh` which never forwards `SIGTERM` cleanly to your Node/Python/Java process!" }
    ],
    superiority: {
      beats: "Bare `SIGTERM` Shutdown Without `preStop` Propagation Buffer",
      whySuperior: "Eliminates sporadic 502/ECONNRESET spikes during autoscaling scale-ins and routine deploys.",
      beatenBy: "In-process sleep in app code ONLY after Readiness fails (still riskier than clean K8s `preStop` hook before `SIGTERM`).",
      ruleOfThumb: "`terminationGracePeriodSeconds` MUST exceed `preStop` sleep + longest slow request time (e.g. `10s preStop + 45s drain = 60s grace`), and NEVER use shell `CMD`!"
    },
    metrics: { throughput: "0% 502 rollout drops", costProfile: "$0", opsBurden: "Very Low", consistency: "Ordered endpoint drain" },
    pros: ["Eliminates intermittent 502 Bad Gateway spikes on deploys", "Prevents corrupted mid-request DB/Stripe calls via abrupt SIGKILL", "Works identically across ALB, NGINX, Envoy, and kube-proxy"],
    cons: ["Adds 10s per rolling batch step cleanly unless `maxSurge` creates replacements first", "Forgetting `terminationGracePeriodSeconds` > `preStop` sends SIGKILL early!"],
    tips: ["Run a continuous `hey` or `k6` loop hitting your API WHILE executing `kubectl rollout restart` to test true zero-502 shutdown.", "Always use JSON array exec form `CMD [\"node\", \"server.js\"]` or `ENTRYPOINT [\"/sbin/tini\", \"--\"]`."]
  },
  {
    id: "dev-036", num: 136, track: "devops", moduleId: "dev-mod-04",
    title: "InitContainers, Sidecars & Kubernetes Native Restartable Sidecars",
    tagline: "Solves the classic Pod lifecycle deadlock where logging/proxy sidecars prevented batch `Job` pods from ever completing.",
    difficulty: "Intermediate", latencyTier: "Real-Time Reconciliation",
    dataKind: ["InitContainers", "Native Sidecars (K8s 1.29+)", "Shared `emptyDir`"],
    companies: [
      { name: "Istio & Envoy Mesh Maintainers", role: "Migrated mesh proxy injection to Kubernetes native `restartPolicy: Always` initContainers (KEP-753).", spotlight: true },
      { name: "Cloud SQL / Vault Agent Platform Teams", role: "Fixed cron/batch Kubernetes Jobs hanging forever after main task exited cleanly.", spotlight: false }
    ],
    articles: [
      { title: "Kubernetes Native Sidecars Explained: Fixing Jobs, Ordering & Startup Races", outlet: "Kubernetes Blog / Medium", url: "https://kubernetes.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "Phase 1: Blocking InitContainers", tech: "DB Schema Migration / Wait DNS", detail: "Runs sequentially to completion (`exit 0`) BEFORE any app or sidecar boots." },
        { layer: "Control", name: "Phase 2: Native Sidecars Boot First", tech: "`initContainers` + `restartPolicy: Always`", detail: "Cloud SQL Proxy / Envoy / Vault Agent starts and passes Readiness BEFORE main app starts!" },
        { layer: "Compute", name: "Phase 3: Main App Starts Safely", tech: "App Container (Mesh/Proxy Already Ready)", detail: "Zero startup race (`Connection refused` to localhost:5432 proxy solved cleanly!)." },
        { layer: "Storage", name: "Shared Memory Volume Exchange", tech: "`emptyDir: { medium: Memory }`", detail: "Vault Agent / OTel shares tmpfs secrets or Unix sockets safely without touching disk." },
        { layer: "Verify", name: "Main App Job Finishes (`exit 0`)", tech: "Job Completion Detected", detail: "Batch ETL container finishes cleanly and signals completion." },
        { layer: "Monitor", name: "Auto-Terminate Native Sidecars", tech: "Reverse Order Clean Teardown", detail: "Kubelet cleanly sends `SIGTERM` to native sidecars after main container exits—Job completes cleanly!" }
      ],
      altPath: "Legacy Sidecar in Regular `containers:` List -> Batch Job Hangs Forever `NotReady` Waiting on Sidecar!"
    },
    softwareLevels: [
      { level: "Sidecar Pattern", pick: "Native Sidecar (`initContainers` + `restartPolicy: Always`, K8s 1.29+)", whyUpperHand: "Guarantees proxy/agent startup BEFORE app boots AND automatic shutdown AFTER batch jobs finish!" }
    ],
    superiority: {
      beats: "Legacy Sidecar Containers Inside `spec.containers[]` With Sleep Race Loops",
      whySuperior: "Fixes both startup ordering races (app hitting proxy before Envoy starts) AND Job/CronJob zombie termination hangs.",
      beatenBy: "DaemonSet host agents (for FluentBit / node-level metrics—don't pay per-pod sidecar RAM when 1 DaemonSet per node suffices!).",
      ruleOfThumb: "Don't blindly use per-pod sidecars for node-wide log collection (use a DaemonSet!); for per-pod auth/mesh proxies on K8s >=1.29, use Native Sidecars!"
    },
    metrics: { throughput: "Zero startup race drops", costProfile: "$ Eliminates wrapper hacks", opsBurden: "Low", consistency: "Deterministic container lifecycle" },
    pros: ["Eliminates app startup failures waiting for Vault/SQL Proxy", "Kubernetes Jobs/CronJobs with Istio/Vault terminate cleanly without bash hacks", "Independent readiness probes guarantee ordered startup"],
    cons: ["Requires Kubernetes >= 1.28 (default enabled >= 1.29)", "Every sidecar multiplies total pod memory requests across cluster"],
    tips: ["Always put Vault/CloudSQL temp secret mounts on `emptyDir: { medium: Memory }` so plaintext secrets never hit node EBS disks.", "Audit whether a per-node DaemonSet or Istio Ambient replaces 500 identical logging sidecars cleanly."]
  },
  {
    id: "dev-037", num: 137, track: "devops", moduleId: "dev-mod-04",
    title: "Defense-in-Depth Hardened Pod Security Context (Restricted PSS)",
    tagline: "Locks containers down with Non-Root UIDs, dropped Linux capabilities, ReadOnlyRootFilesystem, and Seccomp kernel syscalls.",
    difficulty: "Intermediate", latencyTier: "Sub-Second (<1s)",
    dataKind: ["SecurityContext", "SeccompProfile", "Linux Capabilities"],
    companies: [
      { name: "NSA/CISA Kubernetes Hardening Guide", role: "Baseline mandatory Pod Security Standards (`Restricted`) eliminating trivial container escapes.", spotlight: true },
      { name: "FinTech / Banking K8s Platforms", role: "Mandated `readOnlyRootFilesystem: true` + `drop: ['ALL']` blocking persistence malware drops.", spotlight: false }
    ],
    articles: [
      { title: "Implementing Kubernetes Restricted Pod Security Standards Without Breaking Apps", outlet: "CNCF Security / Medium", url: "https://kubernetes.io/docs/concepts/security/pod-security-standards/" }
    ],
    diagram: {
      stages: [
        { layer: "Control", name: "Namespace PSS Enforcement", tech: "`pod-security.kubernetes.io/enforce: restricted`", detail: "Built-in K8s controller enforces baseline hardening with zero third-party dependency." },
        { layer: "Security", name: "Non-Root User & Disable PrivEsc", tech: "`runAsNonRoot: true`, `allowPrivilegeEscalation: false`", detail: "Prevents `setuid` binaries or root UID escaping container namespace." },
        { layer: "Compute", name: "Drop All Linux Capabilities", tech: "`capabilities: { drop: ['ALL'] }`", detail: "Removes raw network sniffing (`CAP_NET_RAW`), kernel module loading, and `chown` powers." },
        { layer: "Storage", name: "Immutable Read-Only RootFS", tech: "`readOnlyRootFilesystem: true`", detail: "Blocks web-shell attackers from writing payloads/scripts anywhere in `/`—allow only explicit `/tmp` `emptyDir`." },
        { layer: "Verify", name: "Kernel Syscall Seccomp Filter", tech: "`seccompProfile: { type: RuntimeDefault }`", detail: "Blocks 40+ dangerous Linux syscalls (`ptrace`, `kexec_load`, `mount`) in kernel." },
        { layer: "Monitor", name: "Token Automount Disabled", tech: "`automountServiceAccountToken: false`", detail: "Withholds K8s API JWT from app pods that never query Kubernetes APIs." }
      ],
      altPath: "App Tries Writing `/tmp` or Cache -> Mount Tiny Bounded `emptyDir` (`sizeLimit: 100Mi`) at `/tmp`"
    },
    softwareLevels: [
      { level: "Admission Standard", pick: "Built-in K8s Pod Security Standards (`Restricted`)", whyUpperHand: "Zero external webhook overhead—ships natively inside every Kubernetes cluster out of the box." }
    ],
    superiority: {
      beats: "Default Permissive Pods Running Root With All Kernel Syscalls & Writable RootFS",
      whySuperior: "Turns most application RCE bugs into trapped non-root sandboxes unable to write malware, sniff ARP, or hit the K8s API.",
      beatenBy: "gVisor / Kata Containers microVM sandboxes when executing genuinely untrusted multi-tenant code/AI sandboxes.",
      ruleOfThumb: "Every microservice that doesn't manage pods needs `automountServiceAccountToken: false` + `readOnlyRootFilesystem: true` + `drop: ['ALL']`!"
    },
    metrics: { throughput: "Zero CPU overhead", costProfile: "$0 native K8s", opsBurden: "Low", consistency: "CIS Level 1 compliant" },
    pros: ["Stops web-shell persistence dead with read-only root filesystem", "Eliminates `CAP_NET_RAW` ARP spoofing inside VPC overlay networks", "Zero runtime overhead unlike heavy agent wrappers"],
    cons: ["Legacy apps writing logs/PIDs to `/var/run` need explicit `emptyDir` mounts cleanly mapped", "Nginx needs unprivileged port `8080` instead of `<1024` unless keeping `NET_BIND_SERVICE`"],
    tips: ["Use `nginxinc/nginx-unprivileged:alpine` or Distroless non-root images so apps natively listen on port 8080 without needing root.", "Always add explicit `sizeLimit` on `/tmp` `emptyDir` so runaway logs can't fill node disk and evict other pods!"]
  },
  {
    id: "dev-038", num: 138, track: "devops", moduleId: "dev-mod-04",
    title: "Kubernetes Operators, CRDs & Level-Triggered Reconciliation Loops",
    tagline: "Teaches how domain-specific automation encodes a human SRE's runbooks directly inside self-healing Go/Python control loops.",
    difficulty: "Advanced", latencyTier: "Real-Time Reconciliation",
    dataKind: ["CRD Specs", "Status Conditions", "Finalizers"],
    companies: [
      { name: "CloudNativePG / Prometheus Operator / Strimzi", role: "Encoded multi-node failover, TLS rotation, and zero-downtime rolling upgrades cleanly as Operators.", spotlight: true },
      { name: "CoreOS / RedHat Operator Framework", role: "Standardized idempotent `Reconcile()` + OwnerReferences + Finalizer cleanup across CNCF.", spotlight: false }
    ],
    articles: [
      { title: "Writing Idempotent Kubernetes Operators: Finalizers, Status & Drift Loops", outlet: "Kubebuilder / CNCF", url: "https://book.kubebuilder.io" }
    ],
    diagram: {
      stages: [
        { layer: "Source", name: "User Submits Domain CRD", tech: "`kind: PostgresCluster` YAML", detail: "Declares high-level intent (`instances: 3`, `backupBucket: s3://...`), hiding StatefulSet complexity." },
        { layer: "Control", name: "Watch Queue Triggers Reconcile", tech: "Level-Triggered `Reconcile(req)`", detail: "Controller wakes up cleanly on CRD edits, owned child pod crashes, or resync timers." },
        { layer: "Verify", name: "Observe Actual vs Desired State", tech: "Read Informer Cache (Never Direct API Spam)", detail: "Inspects live StatefulSets, Secrets, PVCs, and DB replication lag from local Informer cache." },
        { layer: "Deploy", name: "Idempotent Converge + OwnerRef", tech: "`ControllerReference` + `CreateOrUpdate`", detail: "Creates/patches missing child objects owned by parent CRD so cascade garbage collection works cleanly." },
        { layer: "Security", name: "Finalizer Clean External Teardown", tech: "`metadata.finalizers` Safe Delete Hook", detail: "Pauses CRD deletion until external S3/DNS/IAM cleanup succeeds, then removes finalizer." },
        { layer: "Monitor", name: "Update `.status.conditions` Only", tech: "`/status` Subresource Update", detail: "Writes accurate `Ready=True/False` conditions cleanly without triggering infinite self-reconcile loops." }
      ],
      altPath: "External Finalizer Hangs -> Add Timeout / Force Cleanup Path So Namespaces Don't Stick `Terminating`"
    },
    softwareLevels: [
      { level: "Framework", pick: "Kubebuilder / Operator SDK (Go) or Kopf (Python)", whyUpperHand: "Handles exponential backoff workqueues, leader election, and informer caches safely out of the box." }
    ],
    superiority: {
      beats: "Imperative Bash / Ansible Runbooks Executed Manually During Upgrades",
      whySuperior: "Monitors quorum health and executes ordered primary/replica switchovers continuously 24/7 cleanly.",
      beatenBy: "Plain Helm Charts for stateless REST APIs (never build a custom Operator when a Deployment + HPA suffices!).",
      ruleOfThumb: "Don't build an Operator just to template YAML—build an Operator ONLY when operational state needs continuous runtime orchestration (backups, quorums, shard rebalancing)."
    },
    metrics: { throughput: "Idempotent loop convergence", costProfile: "$ Low Go controller binary", opsBurden: "High to author, Low to operate", consistency: "Eventual strong convergence" },
    pros: ["Encodes complex DBA/SRE day-2 operational safety directly into cluster automation", "Automatic cascade cleanup via Kubernetes `ownerReferences`", "Exposes clean declarative team APIs cleanly via CRDs"],
    cons: ["Buggy Reconcile loops without backoff can hammer the API Server or cause reconciliation storms", "Requires upgrading CRDs cleanly alongside controller releases"],
    tips: ["NEVER return an immediate `requeue: true` on non-errors without backoff, and ALWAYS update `.status` separately from `.spec`!", "Set leader election cleanly (`--leader-elect`) so 2 standby Operator pods never mutate the same database simultaneously."]
  },
  {
    id: "dev-039", num: 139, track: "devops", moduleId: "dev-mod-04",
    title: "StatefulSets, Headless Services & CSI VolumeSnapshot Backup Architecture",
    tagline: "Gives databases, Kafka brokers, and search clusters stable DNS hostnames (`pod-0`), persistent storage identity, and point-in-time snapshots.",
    difficulty: "Intermediate", latencyTier: "Scheduled / Infra Apply",
    dataKind: ["PVC Volumes", "Headless DNS", "CSI Snapshots"],
    companies: [
      { name: "Zalando Patroni / CloudNativePG / Strimzi", role: "Ran high-throughput stateful Kafka and PostgreSQL clusters reliably on Kubernetes CSI NVMe.", spotlight: true },
      { name: "Grafana Mimir / ClickHouse Operators", role: "Automated zero-data-loss ordered rolling upgrades with `volumeClaimTemplates`.", spotlight: false }
    ],
    articles: [
      { title: "Running Stateful Databases Safely on Kubernetes: Headless Services & CSI Snapshots", outlet: "CNCF / Medium", url: "https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/" }
    ],
    diagram: {
      stages: [
        { layer: "Control", name: "Ordered Pod Identity Creation", tech: "`db-0` -> `db-1` -> `db-2`", detail: "Creates ordinal pods strictly in sequence only after preceding pod passes Readiness." },
        { layer: "Network", name: "Headless Service Stable DNS", tech: "`clusterIP: None` (`db-0.db.ns.svc`)", detail: "Bypasses load-balancer randomization so Raft/replication talks straight to exact ordinal pods." },
        { layer: "Storage", name: "`volumeClaimTemplate` Dynamic PVC", tech: "EBS GP3 / PD-SSD ReadWriteOnce", detail: "Pins dedicated persistent disk cleanly to `db-0` across pod restarts and rescheduling." },
        { layer: "Orchestrate", name: "Strict Same-AZ Reschedule Constraint", tech: "EBS Zone Affinity Lock", detail: "Because block volumes live inside ONE AWS AZ, re-binds `db-0` back within that exact AZ!" },
        { layer: "Verify", name: "Ordered Rolling Upgrade Safety", tech: "Reverse Order `db-2 -> db-1 -> db-0`", detail: "Upgrades replicas before touching primary; uses `Parallel` podManagementPolicy only when app supports it." },
        { layer: "Monitor", name: "Scheduled CSI Snapshot Offload", tech: "`VolumeSnapshot` + WAL Archive to S3", detail: "Takes instant crash-consistent EBS snapshots plus continuous WAL shipping for point-in-time recovery." }
      ],
      altPath: "AZ Outage Traps `db-0` EBS Volume -> Failover Quorum Reads Live Replicas in AZ-B (`db-1`/`db-2`)"
    },
    softwareLevels: [
      { level: "Storage Policy", pick: "`reclaimPolicy: Retain` + `WaitForFirstConsumer` Binding", whyUpperHand: "`WaitForFirstConsumer` delays EBS disk creation until Scheduler chooses node AZ, preventing impossible cross-AZ mount errors!" }
    ],
    superiority: {
      beats: "Kubernetes `Deployment` + Shared ReadWriteOnce PVCs (Which Deadlock on Multi-Pod Mounts!)",
      whySuperior: "Guarantees at-most-one writer per ordinal PVC, predictable DNS peer discovery, and safe ordered upgrades.",
      beatenBy: "Managed RDS / Aurora / Cloud Spanner when engineering org prefers offloading DBA paging & kernel patching.",
      ruleOfThumb: "ALWAYS set `volumeBindingMode: WaitForFirstConsumer` on StorageClasses AND `reclaimPolicy: Retain` on production databases!"
    },
    metrics: { throughput: "Stable identity `pod-{0..N}`", costProfile: "$$ GP3 EBS + S3 WAL", opsBurden: "High (vs RDS)", consistency: "1:1 Pod-to-Volume guarantee" },
    pros: ["Portable multi-cloud stateful architecture avoiding cloud vendor DB lock-in", "Deterministic `pod-0` network identities for Raft/Paxos clusters", "Instant CSI snapshotting before risky schema changes"],
    cons: ["Block PVCs are AZ-locked; cross-AZ failover requires multi-pod replication, not volume remount", "Pod termination on stuck dead nodes waits ~6 mins unless Node Shutdown handling is configured"],
    tips: ["Use `ebs-csi` `gp3` storage class (gives 3,000 baseline IOPS at 20% cheaper cost than legacy `gp2`!).", "Delete a StatefulSet with `--cascade=orphan` ONLY when replacing controllers without touching running DB pods."]
  },
  {
    id: "dev-040", num: 140, track: "devops", moduleId: "dev-mod-04",
    title: "Zero-Downtime Kubernetes Cluster Upgrades & etcd Disaster Recovery",
    tagline: "Executes minor K8s version upgrades without breaking deprecated APIs (`pluto`/`kubent`) and proves etcd backup restore works before disasters.",
    difficulty: "Advanced", latencyTier: "Scheduled / Infra Apply",
    dataKind: ["API Deprecations", "etcd Snapshots", "Node AMIs"],
    companies: [
      { name: "Spotify & Airbnb Fleet Engineering", role: "Built Blue-Green vs in-place cluster upgrade playbooks validating deprecated APIs before minor bumps.", spotlight: true },
      { name: "Fairwinds `pluto` & `kubent` Adopters", role: "Scanned live Helm releases & cluster manifests preventing upgrade-day CRD schema surprises.", spotlight: false }
    ],
    articles: [
      { title: "How Senior Platform Engineers Upgrade Production Kubernetes Without Downtime", outlet: "Fairwinds / Medium", url: "https://kubernetes.io" }
    ],
    diagram: {
      stages: [
        { layer: "Verify", name: "Scan Deprecated APIs (`pluto`/`kubent`)", tech: "Audit Live Helm + etcd Stored Objects", detail: "Detects removed APIs (e.g. legacy `flowcontrol` or old Ingress/Beta CRDs) BEFORE clicking Upgrade." },
        { layer: "Storage", name: "Encrypted etcd Snapshot Backup", tech: "`etcdctl snapshot save` -> S3", detail: "Takes verified etcd state snapshot right before control-plane bump (or verifies RDS/EKS snapshot)." },
        { layer: "Control", name: "Upgrade Control Plane (+1 Minor)", tech: "API Server -> Controller -> Scheduler", detail: "Upgrades CP first sequentially (`1.31 -> 1.32`); never skip minor versions cleanly." },
        { layer: "Deploy", name: "Upgrade Core Add-ons Matching Matrix", tech: "VPC CNI, CoreDNS, kube-proxy, CSI", detail: "Updates add-ons inside supported version skew window immediately post-control-plane bump." },
        { layer: "Compute", name: "Rolling Surge Node Replacement", tech: "Karpenter Drift / Surge ASG Nodes", detail: "Spins new AMI worker nodes, drains old nodes gracefully respecting PDBs, terminates stale VMs." },
        { layer: "Monitor", name: "Restore-Drill & Workload Verification", tech: "Quarterly etcd Restore + Smoke E2E", detail: "Proves etcd snapshot actually restores cleanly onto a test cluster (untested backups = no backups!)." }
      ],
      altPath: "Cluster Upgrade Breaks Core CNI/API -> Either Spin Pre-Tested Blue-Green Cluster OR Restore Verified etcd Snapshot"
    },
    softwareLevels: [
      { level: "Major Shift", pick: "In-Place Surge (App Clusters) vs Blue-Green Cluster Swap (Critical Prod)", whyUpperHand: "Dual Blue-Green K8s clusters + DNS/ALB shift give instant fallback if a major CNI or Linux kernel regression hits!" }
    ],
    superiority: {
      beats: "Letting Cluster Support End Until Cloud Provider Forces Emergency 3-Version Leap",
      whySuperior: "Quarterly +1 minor upgrades keep API changes small, predictable, and reversible with zero surprise outage.",
      beatenBy: "Auto-pilot serverless platforms (Cloud Run / GKE Autopilot / Cloudflare Workers) when you don't want cluster lifecycle responsibility.",
      ruleOfThumb: "Never check ONLY Git YAML for deprecated APIs—`kubent` inspects `helm` release secrets inside the live cluster that may differ from updated Git!"
    },
    metrics: { throughput: "0 downtime rolling bump", costProfile: "$ Minimal surge nodes", opsBurden: "Medium", consistency: "Verified API compatibility" },
    pros: ["Avoids cloud provider extended-support penalty fees ($0.60/hr+ per stale EKS cluster!)", "Catches broken Helm chart APIs weeks before upgrade day", "Continuous restore drills guarantee recovery confidence"],
    cons: ["Outdated PDBs (`minAvailable: 100%`) stall automated worker node rotation", "CNI/Calico/Cilium compatibility skew requires strict version matrix checks"],
    tips: ["Amazon EKS charges $0.60/hr ($432/mo extra!) per cluster on Extended Support—staying within standard K8s versions saves massive FinOps spend.", "Run `kubent` cleanly inside CI right against staging and production prior to every K8s minor upgrade."]
  }
];
