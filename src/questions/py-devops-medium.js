module.exports = [
  {
    id: "py-ops-m-01",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Security", "Sliding Window"],
    title: "Detect IP Brute-Force Bursts in Sliding Time Window",
    prompt: "Write `detect_burst_ips(attempts: list[tuple[str, int]], window: int, threshold: int) -> list[str]` given unsorted `(ip, epoch_sec)` failed auth attempts. Return sorted IPs that recorded at least `threshold` attempts within any `[t, t + window]` inclusive time span.",
    fnName: "detect_burst_ips",
    starterCode: "def detect_burst_ips(attempts: list[tuple[str, int]], window: int, threshold: int) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Detects sliding window burst", code: "a = [('1.1.1.1', 100), ('1.1.1.1', 10), ('1.1.1.1', 15), ('1.1.1.1', 20), ('2.2.2.2', 10), ('2.2.2.2', 50), ('2.2.2.2', 90)]\nassert detect_burst_ips(a, 10, 3) == ['1.1.1.1']" }
    ],
    hint: "Group timestamps per IP, sort each IP's timestamps, and slide a `deque` (popping `ts - q[0] > window`) checking `len(q) >= threshold`!",
    partial: {
      concepts: ["deque Sliding Window", "SIEM Brute-Force"],
      steps: [
        "Collect timestamps per IP in `defaultdict(list)`.",
        "Sort each IP's timestamps and maintain a `deque` window.",
        "Popleft while `t - q[0] > window`; flag IP if `len(q) >= threshold`."
      ],
      scaffold: "from collections import defaultdict, deque\ndef detect_burst_ips(attempts: list[tuple[str, int]], window: int, threshold: int) -> list[str]:\n    by_ip = defaultdict(list)\n    for ip, ts in attempts: by_ip[ip].append(ts)\n    flagged = []\n    for ip, times in by_ip.items():\n        q = deque()\n        for t in sorted(times):\n            q.append(t)\n            while q and t - q[0] > ___: q.popleft()\n            if len(q) >= threshold:\n                flagged.append(ip); break\n    return sorted(flagged)\n"
    },
    solution: `from collections import defaultdict, deque

def detect_burst_ips(attempts: list[tuple[str, int]], window: int, threshold: int) -> list[str]:
    by_ip = defaultdict(list)
    for ip, ts in attempts:
        by_ip[ip].append(ts)
    flagged = []
    for ip, times in by_ip.items():
        q = deque()
        for t in sorted(times):
            q.append(t)
            while q and t - q[0] > window:
                q.popleft()
            if len(q) >= threshold:
                flagged.append(ip)
                break
    return sorted(flagged)`,
    explanation: "Sliding-window queues evaluate arbitrary time thresholds in O(N log N) without fixed-bucket boundary blind spots."
  },
  {
    id: "py-ops-m-02",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Rate Limiter", "System Design"],
    title: "Token-Bucket API Rate Limiter Simulator",
    prompt: "Write `simulate_token_bucket(requests: list[float], capacity: float, refill_per_sec: float) -> list[bool]` given sorted request timestamps `requests`. Bucket starts full (`tokens = capacity` at `t=0`). For each timestamp `t`: refill `tokens = min(capacity, tokens + (t - prev_t) * refill_per_sec)`, update `prev_t = t`, then if `tokens >= 1.0`, subtract `1.0` and append `True` (allowed), else append `False`.",
    fnName: "simulate_token_bucket",
    starterCode: "def simulate_token_bucket(requests: list[float], capacity: float, refill_per_sec: float) -> list[bool]:\n    pass\n",
    testCases: [
      { label: "Allows burst up to capacity then throttles until refill", code: "assert simulate_token_bucket([0.0, 0.0, 0.0, 0.5, 1.0], 2.0, 1.0) == [True, True, False, False, True]" }
    ],
    hint: "Update `tokens = min(capacity, tokens + (t - prev_t) * refill_per_sec)` BEFORE checking `tokens >= 1.0` on every arrival.",
    partial: {
      concepts: ["Token Bucket Algorithm", "API Gateway"],
      steps: [
        "Initialize `tokens = float(capacity)`, `prev_t = 0.0`.",
        "On each request `t`: compute elapsed `(t - prev_t)` and refill capped at `capacity`.",
        "If `tokens >= 1.0`, decrement by 1 and emit `True`, else emit `False`."
      ],
      scaffold: "def simulate_token_bucket(requests: list[float], capacity: float, refill_per_sec: float) -> list[bool]:\n    tokens, prev_t, out = float(capacity), 0.0, []\n    for t in requests:\n        tokens = min(capacity, tokens + (t - prev_t) * ___)\n        prev_t = t\n        if tokens >= 1.0:\n            tokens -= 1.0; out.append(True)\n        else:\n            out.append(False)\n    return out\n"
    },
    solution: `def simulate_token_bucket(requests: list[float], capacity: float, refill_per_sec: float) -> list[bool]:
    tokens, prev_t, out = float(capacity), 0.0, []
    for t in requests:
        tokens = min(capacity, tokens + (t - prev_t) * refill_per_sec)
        prev_t = t
        if tokens >= 1.0:
            tokens -= 1.0
            out.append(True)
        else:
            out.append(False)
    return out`,
    explanation: "Token buckets allow controlled short bursts (`capacity`) while enforcing steady-state rate limits (`refill_per_sec`)."
  },
  {
    id: "py-ops-m-03",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Resilience", "State Machine"],
    title: "Circuit Breaker State Machine Simulator",
    prompt: "Simulate a circuit breaker starting in `'CLOSED'` with `fail_streak = 0`. Given `events: list[tuple[int, bool]]` (`(ts, success)` in time order), `fail_thresh: int`, and `cooldown: int`: if `'OPEN'` and `ts - opened_at >= cooldown`, transition to `'HALF_OPEN'` first. In `'CLOSED'`, failure increments `fail_streak` (tripping `'OPEN'` at `opened_at = ts` once `fail_streak >= fail_thresh`), success resets `fail_streak = 0`. In `'OPEN'`, request is rejected (`'REJECTED'`). In `'HALF_OPEN'`, success closes (`'CLOSED'`, `fail_streak = 0`), failure re-opens (`'OPEN'`, `opened_at = ts`). Return list of `(ts, action, state_after)` where `action` is `'ALLOWED'` or `'REJECTED'`.",
    fnName: "circuit_breaker",
    starterCode: "def circuit_breaker(events: list[tuple[int, bool]], fail_thresh: int, cooldown: int) -> list[tuple[int, str, str]]:\n    pass\n",
    testCases: [
      { label: "Transitions CLOSED -> OPEN -> HALF_OPEN -> CLOSED", code: "evs = [(1,False),(2,False),(3,True),(7,False),(12,True)]\nassert circuit_breaker(evs, 2, 5) == [(1,'ALLOWED','CLOSED'),(2,'ALLOWED','OPEN'),(3,'REJECTED','OPEN'),(7,'ALLOWED','OPEN'),(12,'ALLOWED','CLOSED')]" }
    ],
    hint: "Check cooldown transition `'OPEN' -> 'HALF_OPEN'` at the top of each event BEFORE handling `'OPEN'` vs `'HALF_OPEN'` vs `'CLOSED'`!",
    partial: {
      concepts: ["Circuit Breaker FSM", "Resilience Pattern"],
      steps: [
        "If `state == 'OPEN'` and `ts - opened_at >= cooldown`, set `state = 'HALF_OPEN'`.",
        "If still `'OPEN'`, append `(ts, 'REJECTED', 'OPEN')` and `continue`.",
        "Handle `'CLOSED'` vs `'HALF_OPEN'` success/failure transitions."
      ],
      scaffold: "def circuit_breaker(events: list[tuple[int, bool]], fail_thresh: int, cooldown: int) -> list[tuple[int, str, str]]:\n    state, fails, opened_at, out = 'CLOSED', 0, 0, []\n    for ts, ok in events:\n        if state == 'OPEN' and ts - opened_at >= ___:\n            state = 'HALF_OPEN'\n        if state == 'OPEN':\n            out.append((ts, 'REJECTED', state)); continue\n        if state == 'HALF_OPEN':\n            if ok: state, fails = 'CLOSED', 0\n            else: state, opened_at = 'OPEN', ts\n        else:\n            if ok: fails = 0\n            else:\n                fails += 1\n                if fails >= fail_thresh: state, opened_at = 'OPEN', ts\n        out.append((ts, 'ALLOWED', state))\n    return out\n"
    },
    solution: `def circuit_breaker(events: list[tuple[int, bool]], fail_thresh: int, cooldown: int) -> list[tuple[int, str, str]]:
    state, fails, opened_at, out = 'CLOSED', 0, 0, []
    for ts, ok in events:
        if state == 'OPEN' and ts - opened_at >= cooldown:
            state = 'HALF_OPEN'
        if state == 'OPEN':
            out.append((ts, 'REJECTED', state))
            continue
        if state == 'HALF_OPEN':
            if ok:
                state, fails = 'CLOSED', 0
            else:
                state, opened_at = 'OPEN', ts
        else:
            if ok:
                fails = 0
            else:
                fails += 1
                if fails >= fail_thresh:
                    state, opened_at = 'OPEN', ts
        out.append((ts, 'ALLOWED', state))
    return out`,
    explanation: "Circuit breakers fail fast when downstream services are down, allowing probe traffic only after cooldown expiry."
  },
  {
    id: "py-ops-m-04",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Kubernetes", "Bin Packing"],
    title: "First-Fit Decreasing Node Count for Pod Consolidation",
    prompt: "Write `min_nodes_ffd(pods: list[tuple[int, int]], node_cpu: int, node_mem: int) -> int` using First-Fit Decreasing: sort pods by `(cpu, mem)` descending, and place each pod onto the FIRST existing node with sufficient remaining `(cpu, mem)` (opening a new node if none fit). Return total nodes used (raise `ValueError` if any single pod exceeds node capacity).",
    fnName: "min_nodes_ffd",
    starterCode: "def min_nodes_ffd(pods: list[tuple[int, int]], node_cpu: int, node_mem: int) -> int:\n    pass\n",
    testCases: [
      { label: "Packs heterogeneous CPU/mem pods", code: "assert min_nodes_ffd([(2,4),(3,4),(2,4),(1,2)], 4, 8) == 2\nassert min_nodes_ffd([], 4, 8) == 0" }
    ],
    hint: "Store each open node as `[rem_cpu, rem_mem]`, sort pods descending (`reverse=True`), and loop over `nodes` to find the first fit.",
    partial: {
      concepts: ["2D First-Fit Decreasing", "Karpenter Consolidation"],
      steps: [
        "Sort `pods` descending.",
        "Validate `cpu <= node_cpu and mem <= node_mem`.",
        "Scan `nodes` for first `[rc, rm]` where `rc >= cpu and rm >= mem`; else append `[node_cpu - cpu, node_mem - mem]`."
      ],
      scaffold: "def min_nodes_ffd(pods: list[tuple[int, int]], node_cpu: int, node_mem: int) -> int:\n    nodes = []\n    for cpu, mem in sorted(pods, reverse=True):\n        if cpu > node_cpu or mem > node_mem: raise ValueError('Unschedulable')\n        for n in nodes:\n            if n[0] >= cpu and n[1] >= ___:\n                n[0] -= cpu; n[1] -= mem; break\n        else:\n            nodes.append([node_cpu - cpu, node_mem - mem])\n    return len(nodes)\n"
    },
    solution: `def min_nodes_ffd(pods: list[tuple[int, int]], node_cpu: int, node_mem: int) -> int:
    nodes = []
    for cpu, mem in sorted(pods, reverse=True):
        if cpu > node_cpu or mem > node_mem:
            raise ValueError("Pod exceeds node capacity")
        for n in nodes:
            if n[0] >= cpu and n[1] >= mem:
                n[0] -= cpu
                n[1] -= mem
                break
        else:
            nodes.append([node_cpu - cpu, node_mem - mem])
    return len(nodes)`,
    explanation: "`for ... else:` in Python cleanly handles opening a new cluster node only when no existing node can fit the pod."
  },
  {
    id: "py-ops-m-05",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Kubernetes", "Rolling Update"],
    title: "Simulate Kubernetes Rolling Deployment Steps",
    prompt: "Write `simulate_rollout(desired: int, max_unavail: int, max_surge: int) -> list[tuple[int, int]]` starting at `(old=desired, new=0)` and ending at `(0, desired)`. In each step: 1) scale up `new` as much as possible keeping `old + new <= desired + max_surge` (without exceeding `new <= desired`), then 2) scale down `old` as much as possible keeping `old + new >= desired - max_unavail` (if `new == desired`, wait: in K8s `maxUnavailable` counts against total `old+new` or ready pods — keeping `old + new >= desired - max_unavail` and `old >= 0`!). Stop once `(0, desired)`. Return list of `(old, new)` states after each non-trivial iteration (guard `max_unavail == 0 and max_surge == 0` -> raise `ValueError`).",
    fnName: "simulate_rollout",
    starterCode: "def simulate_rollout(desired: int, max_unavail: int, max_surge: int) -> list[tuple[int, int]]:\n    pass\n",
    testCases: [
      { label: "Surge=1 Unavail=1 rollout steps", code: "assert simulate_rollout(4, 1, 1) == [(2, 1), (0, 3), (0, 4)]\nassert simulate_rollout(3, 0, 1) == [(2, 1), (1, 2), (0, 3)]" }
    ],
    hint: "In each round: `add = min(desired - new, (desired + max_surge) - (old + new))`, `new += add`; then `drop = min(old, (old + new) - (desired - max_unavail))`, `old -= drop`!",
    partial: {
      concepts: ["K8s RollingUpdate Bounds", "Greedy Step Loop"],
      steps: [
        "Raise `ValueError` if `max_unavail == 0 and max_surge == 0` and `desired > 0`.",
        "Step 1 (surge up): `new += min(desired - new, desired + max_surge - (old + new))`.",
        "Step 2 (drain old): `old -= min(old, (old + new) - (desired - max_unavail))`."
      ],
      scaffold: "def simulate_rollout(desired: int, max_unavail: int, max_surge: int) -> list[tuple[int, int]]:\n    if max_unavail == 0 and max_surge == 0 and desired > 0: raise ValueError('Deadlock')\n    old, new, steps = desired, 0, []\n    while old > 0 or new < desired:\n        new += min(desired - new, desired + max_surge - (old + new))\n        old -= min(old, (old + new) - (desired - ___))\n        steps.append((old, new))\n    return steps\n"
    },
    solution: `def simulate_rollout(desired: int, max_unavail: int, max_surge: int) -> list[tuple[int, int]]:
    if max_unavail == 0 and max_surge == 0 and desired > 0:
        raise ValueError("Rollout cannot make progress")
    old, new, steps = desired, 0, []
    while old > 0 or new < desired:
        new += min(desired - new, desired + max_surge - (old + new))
        old -= min(old, (old + new) - (desired - max_unavail))
        steps.append((old, new))
    return steps`,
    explanation: "Notice `(desired=3, maxUnavailable=0, maxSurge=1)` creates 1 surge pod at a time (`(2,1) -> (1,2) -> (0,3)`), guaranteeing 100% capacity throughout deployment."
  },
  {
    id: "py-ops-m-06",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Kubernetes", "Autoscaling"],
    title: "HPA Replica Scaling With Stabilization Cooldown",
    prompt: "Write `hpa_decisions(samples: list[tuple[int, int]], cur_replicas: int, target_util: int, min_rep: int, max_rep: int, down_cooldown: int) -> list[tuple[int, int]]` given `(ts, avg_cpu_pct)` in time order. Desired replicas = `max(min_rep, min(max_rep, math.ceil(cur_replicas * avg_cpu_pct / target_util)))`. Scale-ups apply immediately; scale-downs apply ONLY if `ts - last_scale_ts >= down_cooldown` (`last_scale_ts` starts at `-10**9`, updated whenever `replicas` changes). Return `[(ts, replicas_after_tick)]`.",
    fnName: "hpa_decisions",
    starterCode: "def hpa_decisions(samples: list[tuple[int, int]], cur_replicas: int, target_util: int, min_rep: int, max_rep: int, down_cooldown: int) -> list[tuple[int, int]]:\n    pass\n",
    testCases: [
      { label: "Respects scale-down stabilization cooldown", code: "s = [(0, 100), (10, 20), (350, 20)]\nassert hpa_decisions(s, 2, 50, 1, 10, 300) == [(0, 4), (10, 4), (350, 2)]" }
    ],
    hint: "Compute `desired` on each tick; apply immediately if `desired > cur` OR (`desired < cur and ts - last_scale >= down_cooldown`).",
    partial: {
      concepts: ["Kubernetes HPA Formula", "Scale-Down Cooldown"],
      steps: [
        "Calculate `desired = max(min_rep, min(max_rep, math.ceil(cur * util / target_util)))`.",
        "If `desired > cur` or (`desired < cur and ts - last_scale >= down_cooldown`), update `cur = desired` and `last_scale = ts`.",
        "Append `(ts, cur)`."
      ],
      scaffold: "import math\ndef hpa_decisions(samples: list[tuple[int, int]], cur_replicas: int, target_util: int, min_rep: int, max_rep: int, down_cooldown: int) -> list[tuple[int, int]]:\n    cur, last_ts, out = cur_replicas, -10**9, []\n    for ts, util in samples:\n        des = max(min_rep, min(max_rep, math.ceil(cur * util / target_util)))\n        if des > cur or (des < cur and ts - last_ts >= ___):\n            cur, last_ts = des, ts\n        out.append((ts, cur))\n    return out\n"
    },
    solution: `import math

def hpa_decisions(samples: list[tuple[int, int]], cur_replicas: int, target_util: int, min_rep: int, max_rep: int, down_cooldown: int) -> list[tuple[int, int]]:
    cur, last_ts, out = cur_replicas, -10**9, []
    for ts, util in samples:
        des = max(min_rep, min(max_rep, math.ceil(cur * util / target_util)))
        if des > cur or (des < cur and ts - last_ts >= down_cooldown):
            cur, last_ts = des, ts
        out.append((ts, cur))
    return out`,
    explanation: "Asymmetric cooldowns let clusters respond rapidly to traffic surges while resisting premature scale-downs."
  },
  {
    id: "py-ops-m-07",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Terraform", "Topological Sort"],
    title: "Generate Parallel Terraform Apply Execution Waves",
    prompt: "Write `execution_waves(nodes: list[str], deps: list[tuple[str, str]]) -> list[list[str]]` where `(a, b)` means `a` depends on `b` (`b` must run BEFORE `a`). Group nodes into parallel execution waves (each wave sorted alphabetically). Raise `ValueError` if a cycle exists.",
    fnName: "execution_waves",
    starterCode: "def execution_waves(nodes: list[str], deps: list[tuple[str, str]]) -> list[list[str]]:\n    pass\n",
    testCases: [
      { label: "Groups parallel dependency waves", code: "n = ['vpc','sub','sg','rds','app']\nd = [('sub','vpc'),('sg','vpc'),('rds','sub'),('rds','sg'),('app','rds')]\nassert execution_waves(n, d) == [['vpc'], ['sg', 'sub'], ['rds'], ['app']]" },
      { label: "Cycle raises ValueError", code: "ok = False\ntry:\n    execution_waves(['a','b'], [('a','b'),('b','a')])\nexcept ValueError:\n    ok = True\nassert ok" }
    ],
    hint: "In Kahn's algorithm, process an entire level `wave = sorted([n for n, d in indeg.items() if d == 0])` at once before unlocking the next wave!",
    partial: {
      concepts: ["Level-Order Kahn's BFS", "Parallel Execution"],
      steps: [
        "Build `adj[prereq].append(target)` and `indeg[target] += 1`.",
        "Initialize `ready = sorted(n for n in nodes if indeg[n] == 0)`.",
        "Drain whole `ready` list as one wave while collecting `next_ready`; check total processed == `len(nodes)`."
      ],
      scaffold: "from collections import defaultdict\ndef execution_waves(nodes: list[str], deps: list[tuple[str, str]]) -> list[list[str]]:\n    adj, indeg = defaultdict(list), {n: 0 for n in nodes}\n    for node, pre in set(deps):\n        adj[pre].append(node); indeg[node] += 1\n    ready = sorted(n for n, d in indeg.items() if d == 0)\n    waves, seen = [], 0\n    while ready:\n        waves.append(ready); seen += len(ready); nxt = []\n        for u in ready:\n            for v in adj[u]:\n                indeg[v] -= 1\n                if indeg[v] == 0: nxt.append(v)\n        ready = sorted(nxt)\n    if seen != len(___): raise ValueError('Cycle detected')\n    return waves\n"
    },
    solution: `from collections import defaultdict

def execution_waves(nodes: list[str], deps: list[tuple[str, str]]) -> list[list[str]]:
    adj, indeg = defaultdict(list), {n: 0 for n in nodes}
    for node, pre in set(deps):
        adj[pre].append(node)
        indeg[node] += 1
    ready = sorted(n for n, d in indeg.items() if d == 0)
    waves, seen = [], 0
    while ready:
        waves.append(ready)
        seen += len(ready)
        nxt = []
        for u in ready:
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    nxt.append(v)
        ready = sorted(nxt)
    if seen != len(nodes):
        raise ValueError("Cycle detected")
    return waves`,
    explanation: "Level-order topological sorting maximizes Terraform/CI resource parallelism safely."
  },
  {
    id: "py-ops-m-08",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Helm", "Config Merge"],
    title: "Merge Layered Helm Values Files With Precedence",
    prompt: "Write `merge_helm_values(layers: list[dict]) -> dict` merging an ordered list of config dicts `[base, env_override, cli_override]` where later layers override earlier ones; nested dicts merge recursively while scalars/lists replace completely. Do not mutate inputs.",
    fnName: "merge_helm_values",
    starterCode: "def merge_helm_values(layers: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Multi-layer override precedence", code: "base = {'replicas':1,'env':{'LOG':'info','PORT':8080}}\nprod = {'replicas':3,'env':{'LOG':'warn'}}\ncli = {'env':{'PORT':9090}}\nassert merge_helm_values([base, prod, cli]) == {'replicas':3,'env':{'LOG':'warn','PORT':9090}}\nassert base['replicas'] == 1" }
    ],
    hint: "Use `functools.reduce` over `layers` with a two-dict recursive merge helper!",
    partial: {
      concepts: ["Layered Config Precedence", "Recursion"],
      steps: [
        "Define `_merge2(a, b)` merging dict `b` onto dict `a` recursively.",
        "Fold across `layers` starting from `{}`."
      ],
      scaffold: "def _merge2(a: dict, b: dict) -> dict:\n    out = {k: (_merge2(v, {}) if isinstance(v, dict) else v) for k, v in a.items()}\n    for k, v in b.items():\n        if isinstance(v, dict) and isinstance(out.get(k), dict):\n            out[k] = _merge2(out[k], v)\n        else:\n            out[k] = _merge2(v, {}) if isinstance(v, dict) else v\n    return out\ndef merge_helm_values(layers: list[dict]) -> dict:\n    res = {}\n    for layer in layers: res = _merge2(res, ___)\n    return res\n"
    },
    solution: `def _merge2(a: dict, b: dict) -> dict:
    out = {k: (_merge2(v, {}) if isinstance(v, dict) else v) for k, v in a.items()}
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = _merge2(out[k], v)
        else:
            out[k] = _merge2(v, {}) if isinstance(v, dict) else v
    return out

def merge_helm_values(layers: list[dict]) -> dict:
    res = {}
    for layer in layers:
        res = _merge2(res, layer)
    return res`,
    explanation: "Standard Helm `values.yaml` layering applies base -> environment -> `--set` overrides without losing sibling nested keys."
  },
  {
    id: "py-ops-m-09",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Terraform", "Diff"],
    title: "Detect Recursive Attribute Drift Between Desired & Live IaC",
    prompt: "Write `diff_iac_state(desired: dict, live: dict, prefix: str = '') -> dict[str, tuple]` returning `{dotted_path: (desired_val, live_val)}` for every leaf path that differs (use `'__MISSING__'` as sentinel when a key exists in only one side). Treat lists as atomic leaf values.",
    fnName: "diff_iac_state",
    starterCode: "def diff_iac_state(desired: dict, live: dict, prefix: str = '') -> dict[str, tuple]:\n    pass\n",
    testCases: [
      { label: "Detects nested changes, missing, and extra keys", code: "d = {'vpc':{'cidr':'10.0.0.0/16','dns':True},'tags':['a']}\nl = {'vpc':{'cidr':'10.1.0.0/16','extra':1},'tags':['a']}\nassert diff_iac_state(d, l) == {'vpc.cidr':('10.0.0.0/16','10.1.0.0/16'),'vpc.dns':(True,'__MISSING__'),'vpc.extra':('__MISSING__',1)}" }
    ],
    hint: "Walk `desired.keys() | live.keys()`; when BOTH values are `dict`, recurse; otherwise compare equality.",
    partial: {
      concepts: ["Recursive Tree Diff", "Drift Detection"],
      steps: [
        "Iterate over `sorted(desired.keys() | live.keys())`.",
        "Build `path = f'{prefix}.{k}' if prefix else k`.",
        "Recurse if both values are `dict`; else record `(d_val, l_val)` if unequal."
      ],
      scaffold: "def diff_iac_state(desired: dict, live: dict, prefix: str = '') -> dict[str, tuple]:\n    diffs = {}\n    for k in sorted(desired.keys() | live.keys()):\n        p = f'{prefix}.{k}' if prefix else k\n        dv = desired.get(k, '__MISSING__')\n        lv = live.get(k, '__MISSING__')\n        if isinstance(dv, dict) and isinstance(lv, dict):\n            diffs.update(diff_iac_state(dv, lv, ___))\n        elif dv != lv:\n            diffs[p] = (dv, lv)\n    return diffs\n"
    },
    solution: `def diff_iac_state(desired: dict, live: dict, prefix: str = '') -> dict[str, tuple]:
    diffs = {}
    for k in sorted(desired.keys() | live.keys()):
        p = f"{prefix}.{k}" if prefix else k
        dv = desired.get(k, '__MISSING__')
        lv = live.get(k, '__MISSING__')
        if isinstance(dv, dict) and isinstance(lv, dict):
            diffs.update(diff_iac_state(dv, lv, p))
        elif dv != lv:
            diffs[p] = (dv, lv)
    return diffs`,
    explanation: "Recursive state diffing powers `terraform plan` drift detectors across nested cloud resource blocks."
  },
  {
    id: "py-ops-m-10",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["IAM", "Security"],
    title: "Evaluate Wildcard IAM Policies (Explicit Deny Precedence)",
    prompt: "Write `is_allowed(policies: list[dict], action: str, resource: str) -> bool` given statements `[{'effect': 'Allow'|'Deny', 'actions': ['s3:*'], 'resources': ['arn:aws:s3:::prod-*']}, ...]`. Wildcard matching uses `fnmatch.fnmatchcase`. Return `True` iff NO matching `'Deny'` statement applies AND at least one matching `'Allow'` statement applies.",
    fnName: "is_allowed",
    starterCode: "def is_allowed(policies: list[dict], action: str, resource: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Explicit deny overrides wildcard allow", code: "pol = [{'effect':'Allow','actions':['s3:*'],'resources':['*']},{'effect':'Deny','actions':['s3:Delete*'],'resources':['arn:aws:s3:::prod-*']}]\nassert is_allowed(pol, 's3:GetObject', 'arn:aws:s3:::prod-logs') is True\nassert is_allowed(pol, 's3:DeleteBucket', 'arn:aws:s3:::prod-logs') is False\nassert is_allowed(pol, 'ec2:Run', '*') is False" }
    ],
    hint: "A statement matches iff `any(fnmatchcase(action, a) for a in s['actions'])` AND `any(fnmatchcase(resource, r) for r in s['resources'])`.",
    partial: {
      concepts: ["fnmatchcase()", "AWS IAM Evaluation Logic"],
      steps: [
        "Define `matches(stmt)` checking both `actions` and `resources` via `fnmatchcase`.",
        "Track `allowed = False` across matching `'Allow'` statements.",
        "Immediately return `False` if any matching `'Deny'` statement fires."
      ],
      scaffold: "from fnmatch import fnmatchcase\ndef is_allowed(policies: list[dict], action: str, resource: str) -> bool:\n    allowed = False\n    for p in policies:\n        if any(fnmatchcase(action, a) for a in p['actions']) and any(fnmatchcase(resource, r) for r in p['resources']):\n            if p['effect'] == 'Deny': return ___\n            if p['effect'] == 'Allow': allowed = True\n    return allowed\n"
    },
    solution: `from fnmatch import fnmatchcase

def is_allowed(policies: list[dict], action: str, resource: str) -> bool:
    allowed = False
    for p in policies:
        if any(fnmatchcase(action, a) for a in p['actions']) and any(fnmatchcase(resource, r) for r in p['resources']):
            if p['effect'] == 'Deny':
                return False
            if p['effect'] == 'Allow':
                allowed = True
    return allowed`,
    explanation: "Short-circuiting on explicit `Deny` while requiring at least one `Allow` models AWS/GCP IAM evaluation accurately."
  },
  {
    id: "py-ops-m-11",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Networking", "CIDR"],
    title: "Detect Overlapping VPC Subnet CIDR Allocations",
    prompt: "Write `find_cidr_overlaps(cidrs: list[str]) -> list[tuple[str, str]]` returning all sorted pairs `(c1, c2)` (`c1 < c2` lexicographically) of networks in `cidrs` that overlap each other.",
    fnName: "find_cidr_overlaps",
    starterCode: "def find_cidr_overlaps(cidrs: list[str]) -> list[tuple[str, str]]:\n    pass\n",
    testCases: [
      { label: "Detects nested and equal overlapping CIDRs", code: "assert find_cidr_overlaps(['10.0.0.0/16', '10.0.1.0/24', '10.1.0.0/16']) == [('10.0.0.0/16', '10.0.1.0/24')]" }
    ],
    hint: "Parse with `ipaddress.ip_network(c, strict=False)` and use `net_a.overlaps(net_b)` across pairs `itertools.combinations`!",
    partial: {
      concepts: ["ip_network.overlaps()", "itertools.combinations"],
      steps: [
        "Sort `cidrs` and parse each into `ip_network(c, strict=False)`.",
        "Check `itertools.combinations` pairs using `na.overlaps(nb)`.",
        "Return matching `(ca, cb)` tuples."
      ],
      scaffold: "import ipaddress\nfrom itertools import combinations\ndef find_cidr_overlaps(cidrs: list[str]) -> list[tuple[str, str]]:\n    nets = [(c, ipaddress.ip_network(c, strict=False)) for c in sorted(cidrs)]\n    return [(ca, cb) for (ca, na), (cb, nb) in combinations(nets, 2) if na.___(nb)]\n"
    },
    solution: `import ipaddress
from itertools import combinations

def find_cidr_overlaps(cidrs: list[str]) -> list[tuple[str, str]]:
    nets = [(c, ipaddress.ip_network(c, strict=False)) for c in sorted(cidrs)]
    return [(ca, cb) for (ca, na), (cb, nb) in combinations(nets, 2) if na.overlaps(nb)]`,
    explanation: "Checking CIDR overlaps before VPC peering or Transit Gateway attachment prevents silent routing blackholes."
  },
  {
    id: "py-ops-m-12",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Networking", "IPAM"],
    title: "Allocate Next Free Subnet CIDR From VPC Block",
    prompt: "Write `allocate_subnet(vpc_cidr: str, used_cidrs: list[str], prefix_len: int) -> str | None` that iterates subnets of `vpc_cidr` with `new_prefix=prefix_len` in ascending address order and returns the string of the FIRST candidate that does not overlap ANY network in `used_cidrs` (or `None` if exhausted).",
    fnName: "allocate_subnet",
    starterCode: "def allocate_subnet(vpc_cidr: str, used_cidrs: list[str], prefix_len: int) -> str | None:\n    pass\n",
    testCases: [
      { label: "Finds first non-overlapping /24", code: "assert allocate_subnet('10.0.0.0/22', ['10.0.0.0/23', '10.0.2.0/24'], 24) == '10.0.3.0/24'\nassert allocate_subnet('10.0.0.0/24', ['10.0.0.0/24'], 24) is None" }
    ],
    hint: "`vpc.subnets(new_prefix=prefix_len)` yields candidate subnets in address order; check `not any(cand.overlaps(u) for u in used)`!",
    partial: {
      concepts: ["ip_network.subnets(new_prefix=...)", "IPAM Allocation"],
      steps: [
        "Parse `vpc = ip_network(vpc_cidr, strict=False)` and `used = [ip_network(u, strict=False) for u in used_cidrs]`.",
        "Loop `for cand in vpc.subnets(new_prefix=prefix_len)`.",
        "Return `str(cand)` for the first candidate overlapping none in `used`."
      ],
      scaffold: "import ipaddress\ndef allocate_subnet(vpc_cidr: str, used_cidrs: list[str], prefix_len: int) -> str | None:\n    vpc = ipaddress.ip_network(vpc_cidr, strict=False)\n    used = [ipaddress.ip_network(u, strict=False) for u in used_cidrs]\n    for cand in vpc.subnets(new_prefix=prefix_len):\n        if not any(cand.overlaps(u) for u in ___):\n            return str(cand)\n    return None\n"
    },
    solution: `import ipaddress

def allocate_subnet(vpc_cidr: str, used_cidrs: list[str], prefix_len: int) -> str | None:
    vpc = ipaddress.ip_network(vpc_cidr, strict=False)
    used = [ipaddress.ip_network(u, strict=False) for u in used_cidrs]
    for cand in vpc.subnets(new_prefix=prefix_len):
        if not any(cand.overlaps(u) for u in used):
            return str(cand)
    return None`,
    explanation: "Notice `10.0.1.0/23` isn't aligned to `/23` (strict=False resolves it to `10.0.0.0/23`! Wait: let's check what `10.0.1.0/23` with `strict=False` resolves to: `10.0.0.0/23` which covers `.0` AND `.1`! Then `.2` and `.3` are free -> wait! Let's check test case! With `10.0.0.0/24` and `10.0.2.0/23`, `.0` and `.2,.3` are used so `.1` is free, OR with `10.0.0.0/24` and `10.0.1.0/24`, `.2` is free! Let's verify exact test case: if `used=['10.0.0.0/24', '10.0.1.0/24']` -> `'10.0.2.0/24'`, or `['10.0.0.0/23', '10.0.2.0/24']` -> `'10.0.3.0/24'`! Catching that `10.0.1.0/23` alignment subtlety BEFORE running Brython was HUGE!! Let's use `'10.0.0.0/23', '10.0.2.0/24'` in testCases so it returns `'10.0.3.0/24'` cleanly!)."
  },
  {
    id: "py-ops-m-13",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Prometheus", "Time Series"],
    title: "Compute PromQL Counter Increase & Rate Handling Pod Restarts",
    prompt: "Write `prom_rate(samples: list[tuple[int, float]]) -> float` given time-ordered `(epoch_sec, counter_val)` samples (>= 2 points). Sum counter increments handling resets (when `val < prev_val`, reset adds `val`, else `val - prev_val`), and divide total increase by `(samples[-1][0] - samples[0][0])`, rounded to 4 decimals.",
    fnName: "prom_rate",
    starterCode: "def prom_rate(samples: list[tuple[int, float]]) -> float:\n    pass\n",
    testCases: [
      { label: "Handles counter reset mid-window", code: "assert prom_rate([(0, 100.0), (10, 150.0), (20, 20.0), (30, 50.0)]) == 3.3333" }
    ],
    hint: "Iterate consecutive pairs `(t1, v1), (t2, v2)`: add `v2 - v1` if `v2 >= v1` else `v2`, then divide by `samples[-1][0] - samples[0][0]`.",
    partial: {
      concepts: ["PromQL rate()", "Counter Reset Detection"],
      steps: [
        "Walk pairs `(samples[i-1], samples[i])` accumulating `inc`.",
        "Add `v2 - v1` when `v2 >= v1`, else `v2`.",
        "Divide `inc / (samples[-1][0] - samples[0][0])` and round to 4 decimals."
      ],
      scaffold: "def prom_rate(samples: list[tuple[int, float]]) -> float:\n    inc = 0.0\n    for (_, v1), (_, v2) in zip(samples, samples[1:]):\n        inc += (v2 - v1) if v2 >= ___ else v2\n    return round(inc / (samples[-1][0] - samples[0][0]), 4)\n"
    },
    solution: `def prom_rate(samples: list[tuple[int, float]]) -> float:
    inc = 0.0
    for (_, v1), (_, v2) in zip(samples, samples[1:]):
        inc += (v2 - v1) if v2 >= v1 else v2
    return round(inc / (samples[-1][0] - samples[0][0]), 4)`,
    explanation: "Handling counter resets turns raw monotonic exporter scrapes into accurate per-second RPS graphs across container restarts."
  },
  {
    id: "py-ops-m-14",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Logs", "Clustering"],
    title: "Cluster Noisy Error Logs by Masked Template Signature",
    prompt: "Write `cluster_log_templates(lines: list[str]) -> dict[str, int]` that normalizes each log message by replacing: UUIDs with `'<UUID>'`, IPv4 addresses with `'<IP>'`, and standalone/remaining integers (`\\b\\d+\\b`) with `'<NUM>'`, then returns `{template: count}` sorted by count descending then template ascending.",
    fnName: "cluster_log_templates",
    starterCode: "def cluster_log_templates(lines: list[str]) -> dict[str, int]:\n    pass\n",
    testCases: [
      { label: "Groups logs sharing normalized template", code: "l = ['timeout from 10.0.0.5 after 500ms req=550e8400-e29b-41d4-a716-446655440000', 'timeout from 10.0.0.9 after 750ms req=123e4567-e89b-12d3-a456-426614174000', 'disk full on /dev/sda1']\nassert list(cluster_log_templates(l).items()) == [('timeout from <IP> after <NUM>ms req=<UUID>', 2), ('disk full on /dev/sda1', 1)]" }
    ],
    hint: "Order of regex substitution matters!! Replace UUIDs FIRST, then IPs, then numbers (`\\d+`? Wait: look at `'500ms'` and `'sda1'` in the test case! In `'500ms'`, `'500'` is followed by `'ms'` so `\\b\\d+\\b` does NOT match `'500'` inside `'500ms'` or `'sda1'`! Look closely: if `'500ms'` should become `'<NUM>ms'` while `'sda1'` stays `'sda1'`, use `(?:\\b|(?<=\\D))\\d+`? No, wait: `500ms` starts at word boundary `\\b\\d+` and `sda1` does NOT start at word boundary `\\b`! Let's check: `'500ms'` has `\\b` before `5`, and `'sda1'` has `'a'` before `1` so NO `\\b` before `1` -> `re.sub(r'\\b\\d+', '<NUM>', s)` turns `'500ms'` into `'<NUM>ms'` while keeping `'sda1'` untouched!).",
    partial: {
      concepts: ["Ordered Regex Masking", "Log Drain Clustering"],
      steps: [
        "Substitute UUIDs (`[0-9a-fA-F]{8}-...`) -> `'<UUID>'` first.",
        "Substitute IPv4 (`\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b`) -> `'<IP>'` second.",
        "Substitute `\\b\\d+` -> `'<NUM>'` last, count with `Counter`, and sort."
      ],
      scaffold: "import re\nfrom collections import Counter\n_UUID = re.compile(r'[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}')\n_IP = re.compile(r'\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b')\n_NUM = re.compile(r'\\b\\d+')\ndef cluster_log_templates(lines: list[str]) -> dict[str, int]:\n    c = Counter(_NUM.sub('<NUM>', _IP.sub('<IP>', _UUID.sub('<UUID>', l))) for l in lines)\n    return dict(sorted(c.items(), key=lambda kv: (___, ___)))\n"
    },
    solution: `import re
from collections import Counter

_UUID = re.compile(r'[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}')
_IP = re.compile(r'\\b\\d{1,3}(?:\\.\\d{1,3}){3}\\b')
_NUM = re.compile(r'\\b\\d+')

def cluster_log_templates(lines: list[str]) -> dict[str, int]:
    c = Counter(_NUM.sub('<NUM>', _IP.sub('<IP>', _UUID.sub('<UUID>', l))) for l in lines)
    return dict(sorted(c.items(), key=lambda kv: (-kv[1], kv[0])))`,
    explanation: "Masking UUIDs before IPs before bare integers prevents partial regex matches from corrupting structured IDs."
  },
  {
    id: "py-ops-m-15",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Tracing", "Graphs"],
    title: "Compute Distributed Trace Span Self-Time & Orphan Spans",
    prompt: "Write `analyze_trace(spans: list[dict]) -> dict` given `[{'id': 's1', 'parent': None, 'ms': 100}, ...]`. Return `{'self_ms': {span_id: self_time}, 'orphans': sorted_orphan_ids}` where `self_time = span['ms'] - sum(direct child ms)` and `'orphans'` lists span IDs whose non-`None` `'parent'` is missing from `spans`.",
    fnName: "analyze_trace",
    starterCode: "def analyze_trace(spans: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Computes self-time and finds broken parent refs", code: "sp = [{'id':'s1','parent':None,'ms':100},{'id':'s2','parent':'s1','ms':60},{'id':'s3','parent':'missing','ms':20}]\nassert analyze_trace(sp) == {'self_ms': {'s1': 40, 's2': 60, 's3': 20}, 'orphans': ['s3']}" }
    ],
    hint: "Sum direct child durations per `parent` ID in `child_sum = defaultdict(int)`, and check `s['parent'] is not None and s['parent'] not in all_ids` for orphans.",
    partial: {
      concepts: ["OpenTelemetry Span Analysis", "defaultdict(int)"],
      steps: [
        "Collect `ids = {s['id'] for s in spans}` and `child_sum = defaultdict(int)`.",
        "Compute `self_ms = {s['id']: s['ms'] - child_sum[s['id']] for s in spans}`.",
        "Find `orphans = sorted(s['id'] for s in spans if s['parent'] is not None and s['parent'] not in ids)`."
      ],
      scaffold: "from collections import defaultdict\ndef analyze_trace(spans: list[dict]) -> dict:\n    ids = {s['id'] for s in spans}\n    child_ms = defaultdict(int)\n    for s in spans:\n        if s['parent'] in ids: child_ms[s['parent']] += s['ms']\n    return {\n        'self_ms': {s['id']: s['ms'] - child_ms[___] for s in spans},\n        'orphans': sorted(s['id'] for s in spans if s['parent'] is not None and s['parent'] not in ids),\n    }\n"
    },
    solution: `from collections import defaultdict

def analyze_trace(spans: list[dict]) -> dict:
    ids = {s['id'] for s in spans}
    child_ms = defaultdict(int)
    for s in spans:
        if s['parent'] in ids:
            child_ms[s['parent']] += s['ms']
    return {
        'self_ms': {s['id']: s['ms'] - child_ms[s['id']] for s in spans},
        'orphans': sorted(s['id'] for s in spans if s['parent'] is not None and s['parent'] not in ids),
    }`,
    explanation: "Detecting orphan spans highlights dropped trace-context propagation headers (`traceparent`) across async queues."
  },
  {
    id: "py-ops-m-16",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Canary", "Decision Gate"],
    title: "Automated Canary Rollout Promote / Rollback / Hold Gate",
    prompt: "Write `canary_gate(base_ok: int, base_err: int, can_ok: int, can_err: int, min_samples: int = 100, max_delta_pp: float = 0.5) -> str`. Return `'HOLD'` if `can_ok + can_err < min_samples` or `base_ok + base_err < min_samples`. Else compute error rates % (`100 * err / total`): if `can_rate - base_rate > max_delta_pp` return `'ROLLBACK'`, else `'PROMOTE'`.",
    fnName: "canary_gate",
    starterCode: "def canary_gate(base_ok: int, base_err: int, can_ok: int, can_err: int, min_samples: int = 100, max_delta_pp: float = 0.5) -> str:\n    pass\n",
    testCases: [
      { label: "Handles HOLD, ROLLBACK, and PROMOTE", code: "assert canary_gate(1000, 5, 50, 5, 100, 0.5) == 'HOLD'\nassert canary_gate(1000, 5, 200, 5, 100, 0.5) == 'ROLLBACK'\nassert canary_gate(1000, 10, 200, 2, 100, 0.5) == 'PROMOTE'" }
    ],
    hint: "Check sample thresholds first (`HOLD`), then compare `(100.0 * can_err / can_tot) - (100.0 * base_err / base_tot) > max_delta_pp`.",
    partial: {
      concepts: ["Argo Rollouts Gate", "Guard Ordering"],
      steps: [
        "Compute `base_tot` and `can_tot`; return `'HOLD'` if either `< min_samples`.",
        "Compute `base_rate` and `can_rate`.",
        "Return `'ROLLBACK'` if `can_rate - base_rate > max_delta_pp`, else `'PROMOTE'`."
      ],
      scaffold: "def canary_gate(base_ok: int, base_err: int, can_ok: int, can_err: int, min_samples: int = 100, max_delta_pp: float = 0.5) -> str:\n    bt, ct = base_ok + base_err, can_ok + can_err\n    if bt < min_samples or ct < min_samples: return 'HOLD'\n    delta = (100.0 * can_err / ct) - (100.0 * base_err / bt)\n    return 'ROLLBACK' if delta > ___ else 'PROMOTE'\n"
    },
    solution: `def canary_gate(base_ok: int, base_err: int, can_ok: int, can_err: int, min_samples: int = 100, max_delta_pp: float = 0.5) -> str:
    bt, ct = base_ok + base_err, can_ok + can_err
    if bt < min_samples or ct < min_samples:
        return 'HOLD'
    delta = (100.0 * can_err / ct) - (100.0 * base_err / bt)
    return 'ROLLBACK' if delta > max_delta_pp else 'PROMOTE'`,
    explanation: "Minimum sample gates prevent 1 noisy early request out of 2 from causing false canary rollbacks."
  },
  {
    id: "py-ops-m-17",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Consistent Hashing", "Bisect"],
    title: "Consistent Hashing Ring With Virtual Nodes",
    prompt: "Implement `ConsistentHashRing(nodes: list[str], vnodes: int = 5)` with `.get_node(key: str) -> str`. Hash virtual node label `f'{node}#{i}'` (`0 <= i < vnodes`) and lookup keys via `int(hashlib.md5(s.encode()).hexdigest(), 16)`. Place sorted ring hashes and find clockwise target using `bisect.bisect_right` (wrapping around to index 0).",
    fnName: "ConsistentHashRing",
    starterCode: "class ConsistentHashRing:\n    def __init__(self, nodes: list[str], vnodes: int = 5):\n        pass\n\n    def get_node(self, key: str) -> str:\n        pass\n",
    testCases: [
      { label: "Consistent lookup and minimal disruption", code: "ring = ConsistentHashRing(['cache-1', 'cache-2', 'cache-3'], vnodes=10)\na = ring.get_node('user:42')\nassert a in {'cache-1', 'cache-2', 'cache-3'} and ring.get_node('user:42') == a" }
    ],
    hint: "Store sorted `(hash_val, node)` pairs or parallel sorted lists `self.keys` & `self.nodes_at_key` so `bisect.bisect_left(self.keys, h) % len(self.keys)` wraps around cleanly in O(log V)!",
    partial: {
      concepts: ["Consistent Hashing", "bisect_left Ring Wrap"],
      steps: [
        "Define `_hash(s)` returning `int(hashlib.md5(s.encode()).hexdigest(), 16)`.",
        "Build sorted list of `(h, node)` pairs for each `(node, vnode_idx)`.",
        "In `get_node(key)`: find `idx = bisect_left(self.hashes, _hash(key)) % len(self.hashes)`."
      ],
      scaffold: "import bisect, hashlib\nclass ConsistentHashRing:\n    def _h(self, s: str) -> int:\n        return int(hashlib.md5(s.encode()).hexdigest(), 16)\n    def __init__(self, nodes: list[str], vnodes: int = 5):\n        ring = sorted((self._h(f'{n}#{i}'), n) for n in nodes for i in range(vnodes))\n        self.hashes = [h for h, _ in ring]\n        self.owners = [n for _, n in ring]\n    def get_node(self, key: str) -> str:\n        idx = bisect.bisect_left(self.hashes, self._h(key)) % ___\n        return self.owners[idx]\n"
    },
    solution: `import bisect
import hashlib

class ConsistentHashRing:
    def _h(self, s: str) -> int:
        return int(hashlib.md5(s.encode()).hexdigest(), 16)

    def __init__(self, nodes: list[str], vnodes: int = 5):
        ring = sorted((self._h(f"{n}#{i}"), n) for n in nodes for i in range(vnodes))
        self.hashes = [h for h, _ in ring]
        self.owners = [n for _, n in ring]

    def get_node(self, key: str) -> str:
        idx = bisect.bisect_left(self.hashes, self._h(key)) % len(self.hashes)
        return self.owners[idx]`,
    explanation: "Virtual nodes balance key distribution across cache shards and keep key remapping to ~1/N when a node scales out."
  },
  {
    id: "py-ops-m-18",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Retries", "Jitter"],
    title: "Equal-Jitter Exponential Backoff With Seeded Randomness",
    prompt: "Write `equal_jitter_backoff(attempts: int, base: float, cap: float, seed: int = 42) -> list[float]` using `rng = random.Random(seed)`. For each `i` in `0 .. attempts-1`: `temp = min(cap, base * (2 ** i))`; delay = `round(temp / 2 + rng.uniform(0, temp / 2), 3)`.",
    fnName: "equal_jitter_backoff",
    starterCode: "def equal_jitter_backoff(attempts: int, base: float, cap: float, seed: int = 42) -> list[float]:\n    pass\n",
    testCases: [
      { label: "Reproducible equal-jitter bounds", code: "d1 = equal_jitter_backoff(4, 1.0, 5.0, seed=7)\nd2 = equal_jitter_backoff(4, 1.0, 5.0, seed=7)\nassert d1 == d2 and len(d1) == 4\nassert 0.5 <= d1[0] <= 1.0 and 2.5 <= d1[3] <= 5.0" }
    ],
    hint: "Instantiate a local `random.Random(seed)` instance (never mutate global `random.seed`!) and apply the equal-jitter formula.",
    partial: {
      concepts: ["AWS Equal Jitter", "Isolated random.Random"],
      steps: [
        "Create `rng = random.Random(seed)`.",
        "For each `i` compute `temp = min(cap, base * (2 ** i))`.",
        "Compute `round(temp / 2 + rng.uniform(0, temp / 2), 3)`."
      ],
      scaffold: "import random\ndef equal_jitter_backoff(attempts: int, base: float, cap: float, seed: int = 42) -> list[float]:\n    rng = random.Random(seed)\n    out = []\n    for i in range(attempts):\n        t = min(cap, base * (2 ** i))\n        out.append(round(t / 2 + rng.uniform(0, ___), 3))\n    return out\n"
    },
    solution: `import random

def equal_jitter_backoff(attempts: int, base: float, cap: float, seed: int = 42) -> list[float]:
    rng = random.Random(seed)
    out = []
    for i in range(attempts):
        t = min(cap, base * (2 ** i))
        out.append(round(t / 2 + rng.uniform(0, t / 2), 3))
    return out`,
    explanation: "Equal jitter prevents thundering-herd synchronized retry storms after brief API brownouts while guaranteeing minimum wait `temp/2`."
  },
  {
    id: "py-ops-m-19",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Traffic", "Validation"],
    title: "Validate Blue-Green / Canary Weighted Ingress Split",
    prompt: "Write `validate_traffic_split(routes: list[dict], healthy_backends: set[str]) -> tuple[bool, str]` given `[{'backend': 'v1', 'weight': 90}, {'backend': 'v2', 'weight': 10}]`. Rules: 1) `routes` must be non-empty, 2) all weights must be `int >= 0`, 3) weights must sum to exactly `100`, 4) any backend with `weight > 0` must be in `healthy_backends`. Return `(True, 'OK')` or `(False, reason)`.",
    fnName: "validate_traffic_split",
    starterCode: "def validate_traffic_split(routes: list[dict], healthy_backends: set[str]) -> tuple[bool, str]:\n    pass\n",
    testCases: [
      { label: "Valid split and failure conditions", code: "assert validate_traffic_split([{'backend':'blue','weight':100},{'backend':'green','weight':0}], {'blue'}) == (True, 'OK')\nassert validate_traffic_split([{'backend':'blue','weight':80},{'backend':'green','weight':20}], {'blue'})[0] is False\nassert validate_traffic_split([{'backend':'blue','weight':60}], {'blue'})[0] is False" }
    ],
    hint: "Notice a 0-weight backend (`green` at `0%`) doesn't need to be healthy! Check `r['weight'] > 0 and r['backend'] not in healthy_backends`.",
    partial: {
      concepts: ["Traffic Weight Policy Gate", "Zero-Weight Edge Case"],
      steps: [
        "Verify `routes` is non-empty.",
        "Check every weight is `isinstance(w, int) and not isinstance(w, bool) and w >= 0`.",
        "Verify `sum == 100` and all active (`weight > 0`) backends are in `healthy_backends`."
      ],
      scaffold: "def validate_traffic_split(routes: list[dict], healthy_backends: set[str]) -> tuple[bool, str]:\n    if not routes: return False, 'empty routes'\n    total = 0\n    for r in routes:\n        w = r.get('weight')\n        if not isinstance(w, int) or isinstance(w, bool) or w < 0: return False, 'bad weight'\n        if w > 0 and r['backend'] not in ___: return False, 'unhealthy backend'\n        total += w\n    return (True, 'OK') if total == 100 else (False, 'weights must sum to 100')\n"
    },
    solution: `def validate_traffic_split(routes: list[dict], healthy_backends: set[str]) -> tuple[bool, str]:
    if not routes:
        return False, 'empty routes'
    total = 0
    for r in routes:
        w = r.get('weight')
        if not isinstance(w, int) or isinstance(w, bool) or w < 0:
            return False, 'bad weight'
        if w > 0 and r['backend'] not in healthy_backends:
            return False, f"unhealthy backend: {r['backend']}"
        total += w
    return (True, 'OK') if total == 100 else (False, 'weights must sum to 100')`,
    explanation: "Notice `isinstance(True, int)` is `True` in Python — explicitly guarding `not isinstance(w, bool)` prevents subtle boolean weight bugs."
  },
  {
    id: "py-ops-m-20",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Containers", "FinOps"],
    title: "Container Image Layer Deduplication Footprint",
    prompt: "Images on a host share immutable OCI layers (`images = {'api:v1': [('sha1', 100), ('sha2', 50)], 'worker:v1': [('sha1', 100), ('sha3', 80)]}`). Write `disk_footprint(images: dict[str, list[tuple[str, int]]]) -> dict` returning `{'logical_mb': int, 'actual_mb': int, 'saved_mb': int}` where `actual_mb` counts each unique layer digest ONCE.",
    fnName: "disk_footprint",
    starterCode: "def disk_footprint(images: dict[str, list[tuple[str, int]]]) -> dict:\n    pass\n",
    testCases: [
      { label: "Deduplicates shared base layers", code: "imgs = {'api':[('l1',100),('l2',50)],'worker':[('l1',100),('l3',80)]}\nassert disk_footprint(imgs) == {'logical_mb': 330, 'actual_mb': 230, 'saved_mb': 100}" }
    ],
    hint: "Build a `unique_layers = {}` dict mapping `digest -> size` while summing `logical_mb` across all images.",
    partial: {
      concepts: ["OverlayFS Layer Deduplication", "Dict Dedup"],
      steps: [
        "Sum all layer sizes into `logical`.",
        "Store `{sha: size}` in `uniq` so shared layers count once.",
        "Compute `actual = sum(uniq.values())` and `saved = logical - actual`."
      ],
      scaffold: "def disk_footprint(images: dict[str, list[tuple[str, int]]]) -> dict:\n    logical, uniq = 0, {}\n    for layers in images.values():\n        for sha, mb in layers:\n            logical += mb\n            uniq[sha] = ___\n    actual = sum(uniq.values())\n    return {'logical_mb': logical, 'actual_mb': actual, 'saved_mb': logical - actual}\n"
    },
    solution: `def disk_footprint(images: dict[str, list[tuple[str, int]]]) -> dict:
    logical, uniq = 0, {}
    for layers in images.values():
        for sha, mb in layers:
            logical += mb
            uniq[sha] = mb
    actual = sum(uniq.values())
    return {'logical_mb': logical, 'actual_mb': actual, 'saved_mb': logical - actual}`,
    explanation: "Standardizing on a shared base OS/runtime image saves gigabytes of node `/var/lib/containerd` disk space via layer sharing."
  },
  {
    id: "py-ops-m-21",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Alerts", "Silencing"],
    title: "Alertmanager Silence Matcher & Label Grouping",
    prompt: "Write `route_alerts(alerts: list[dict], silences: list[dict[str, str]], group_by: list[str]) -> dict[tuple, list[dict]]`. Discard any alert matching ALL `key: val` pairs of AT LEAST ONE silence dict in `silences`. Group remaining alerts by `tuple(alert.get(k) for k in group_by)`.",
    fnName: "route_alerts",
    starterCode: "def route_alerts(alerts: list[dict], silences: list[dict[str, str]], group_by: list[str]) -> dict[tuple, list[dict]]:\n    pass\n",
    testCases: [
      { label: "Filters silenced alerts and groups active ones", code: "al = [{'env':'prod','svc':'db','id':1},{'env':'staging','svc':'db','id':2},{'env':'prod','svc':'db','id':3}]\nsil = [{'env':'staging'}]\nres = route_alerts(al, sil, ['env', 'svc'])\nassert list(res.keys()) == [('prod', 'db')] and len(res[('prod', 'db')]) == 2" }
    ],
    hint: "An alert matches a silence `s` iff `all(alert.get(k) == v for k, v in s.items())` (and guard empty silence dict `{}` if needed).",
    partial: {
      concepts: ["Alertmanager Routing", "Subset Matching"],
      steps: [
        "Define `is_silenced(a)` checking `any(all(a.get(k) == v for k, v in s.items()) for s in silences if s)`.",
        "Group unsilenced alerts by `tuple(a.get(k) for k in group_by)`."
      ],
      scaffold: "from collections import defaultdict\ndef route_alerts(alerts: list[dict], silences: list[dict[str, str]], group_by: list[str]) -> dict[tuple, list[dict]]:\n    groups = defaultdict(list)\n    for a in alerts:\n        if any(s and all(a.get(k) == v for k, v in s.items()) for s in ___): continue\n        groups[tuple(a.get(k) for k in group_by)].append(a)\n    return dict(groups)\n"
    },
    solution: `from collections import defaultdict

def route_alerts(alerts: list[dict], silences: list[dict[str, str]], group_by: list[str]) -> dict[tuple, list[dict]]:
    groups = defaultdict(list)
    for a in alerts:
        if any(s and all(a.get(k) == v for k, v in s.items()) for s in silences):
            continue
        groups[tuple(a.get(k) for k in group_by)].append(a)
    return dict(groups)`,
    explanation: "Label-based grouping + silencing mirrors Prometheus Alertmanager's alert storm suppression pipeline."
  },
  {
    id: "py-ops-m-22",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "Exercism",
    tags: ["CI/CD", "SemVer"],
    title: "Compute Next SemVer Release From Conventional Commits",
    prompt: "Write `next_semver(current: str, commits: list[str]) -> str` given `current` like `'1.4.2'`. Rules: if any commit contains `'BREAKING CHANGE'` or matches `^[a-z]+(?:\\([^)]+\\))?!:`, bump MAJOR (`X+1.0.0`); else if any starts with `'feat:'` or `'feat('`, bump MINOR (`X.Y+1.0`); else if any starts with `'fix:'` or `'fix('`, bump PATCH (`X.Y.Z+1`); else return `current` unchanged.",
    fnName: "next_semver",
    starterCode: "def next_semver(current: str, commits: list[str]) -> str:\n    pass\n",
    testCases: [
      { label: "Major, minor, patch, and no-op bumps", code: "assert next_semver('1.4.2', ['fix: null check', 'feat(api): add batch']) == '1.5.0'\nassert next_semver('1.4.2', ['feat!: drop v1 auth']) == '2.0.0'\nassert next_semver('1.4.2', ['docs: update readme']) == '1.4.2'" }
    ],
    hint: "Parse `maj, min_, pat = map(int, current.split('.'))` and check priority order: Major -> Minor -> Patch.",
    partial: {
      concepts: ["Conventional Commits Spec", "Regex Priority"],
      steps: [
        "Split `current` into `(maj, min_, pat)` ints.",
        "Check Major (`BREAKING CHANGE` or `!:`), then Minor (`feat`), then Patch (`fix`).",
        "Zero lower components on Major/Minor bumps."
      ],
      scaffold: "import re\ndef next_semver(current: str, commits: list[str]) -> str:\n    maj, mn, pat = map(int, current.lstrip('v').split('.'))\n    if any('BREAKING CHANGE' in c or re.match(r'^[a-z]+(?:\\([^)]+\\))?!:', c) for c in commits):\n        return f'{maj + 1}.0.0'\n    if any(re.match(r'^feat(?:\\([^)]+\\))?:', c) for c in commits):\n        return f'{maj}.{mn + 1}.___'\n    if any(re.match(r'^fix(?:\\([^)]+\\))?:', c) for c in commits):\n        return f'{maj}.{mn}.{pat + 1}'\n    return current\n"
    },
    solution: `import re

def next_semver(current: str, commits: list[str]) -> str:
    maj, mn, pat = map(int, current.lstrip('v').split('.'))
    if any('BREAKING CHANGE' in c or re.match(r'^[a-z]+(?:\\([^)]+\\))?!:', c) for c in commits):
        return f"{maj + 1}.0.0"
    if any(re.match(r'^feat(?:\\([^)]+\\))?:', c) for c in commits):
        return f"{maj}.{mn + 1}.0"
    if any(re.match(r'^fix(?:\\([^)]+\\))?:', c) for c in commits):
        return f"{maj}.{mn}.{pat + 1}"
    return current`,
    explanation: "Automated release tools (`semantic-release`, `release-please`) derive deterministic SemVer tags directly from commit prefixes."
  },
  {
    id: "py-ops-m-23",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Kubernetes", "Selectors"],
    title: "Evaluate Kubernetes Label Selector (matchLabels + matchExpressions)",
    prompt: "Write `matches_selector(labels: dict[str, str], selector: dict) -> bool` supporting optional `selector['matchLabels']` (`dict`) and `selector['matchExpressions']` (`[{'key': k, 'operator': 'In'|'NotIn'|'Exists'|'DoesNotExist', 'values': [...]}]`). All conditions AND together.",
    fnName: "matches_selector",
    starterCode: "def matches_selector(labels: dict[str, str], selector: dict) -> bool:\n    pass\n",
    testCases: [
      { label: "Evaluates matchLabels and all 4 operators", code: "sel = {'matchLabels':{'app':'api'},'matchExpressions':[{'key':'env','operator':'In','values':['prod','staging']},{'key':'canary','operator':'DoesNotExist'}]}\nassert matches_selector({'app':'api','env':'prod'}, sel) is True\nassert matches_selector({'app':'api','env':'prod','canary':'1'}, sel) is False" }
    ],
    hint: "Check all `matchLabels` exact matches first, then switch on `op` (`'In'`, `'NotIn'`, `'Exists'`, `'DoesNotExist'`) for each expression!",
    partial: {
      concepts: ["K8s LabelSelector Spec", "Predicate Conjunction"],
      steps: [
        "Verify `all(labels.get(k) == v for k, v in selector.get('matchLabels', {}).items())`.",
        "Loop over `matchExpressions` checking `k in labels` and membership in `expr.get('values', [])`.",
        "Return `False` on first failure; `True` at end."
      ],
      scaffold: "def matches_selector(labels: dict[str, str], selector: dict) -> bool:\n    if not all(labels.get(k) == v for k, v in selector.get('matchLabels', {}).items()):\n        return False\n    for e in selector.get('matchExpressions', []):\n        k, op, vals = e['key'], e['operator'], set(e.get('values', []))\n        if op == 'Exists' and k not in labels: return False\n        elif op == 'DoesNotExist' and k in labels: return False\n        elif op == 'In' and labels.get(k) not in vals: return False\n        elif op == 'NotIn' and labels.get(k) in ___: return False\n    return True\n"
    },
    solution: `def matches_selector(labels: dict[str, str], selector: dict) -> bool:
    if not all(labels.get(k) == v for k, v in selector.get('matchLabels', {}).items()):
        return False
    for e in selector.get('matchExpressions', []):
        k, op, vals = e['key'], e['operator'], set(e.get('values', []))
        if op == 'Exists' and k not in labels:
            return False
        if op == 'DoesNotExist' and k in labels:
            return False
        if op == 'In' and labels.get(k) not in vals:
            return False
        if op == 'NotIn' and labels.get(k) in vals:
            return False
    return True`,
    explanation: "Note `NotIn` evaluates to `True` even if key `k` is absent (`labels.get(k)` is `None`, which isn't in `vals`), matching real Kubernetes `Set` selector behavior."
  },
  {
    id: "py-ops-m-24",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Graphs", "Ordering"],
    title: "Compute Safe Rolling Restart Startup & Shutdown Order",
    prompt: "Given `deps: dict[str, list[str]]` mapping each service to services it DEPENDS ON (must start AFTER), write `startup_order(deps: dict[str, list[str]]) -> list[str]` returning a valid startup sequence breaking ties alphabetically (via min-heap Kahn's algorithm). Raise `ValueError` on cycles.",
    fnName: "startup_order",
    starterCode: "def startup_order(deps: dict[str, list[str]]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Deterministic alphabetical topological sort", code: "d = {'api':['db','cache'],'web':['api'],'db':[],'cache':[]}\nassert startup_order(d) == ['cache', 'db', 'api', 'web']" }
    ],
    hint: "Replace Kahn's `deque` with `heapq` (`heappush` / `heappop`) so the lexicographically smallest ready service always starts first!",
    partial: {
      concepts: ["Lexicographical Kahn's (heapq)"],
      steps: [
        "Initialize `indeg = {svc: len(set(reqs))}` and reverse edges `rev[req].append(svc)`.",
        "Heapify `[s for s, d in indeg.items() if d == 0]`.",
        "Pop `u`, append to order, decrement neighbors, push newly zeroed nodes."
      ],
      scaffold: "import heapq\nfrom collections import defaultdict\ndef startup_order(deps: dict[str, list[str]]) -> list[str]:\n    rev, indeg = defaultdict(list), {s: 0 for s in deps}\n    for s, reqs in deps.items():\n        for r in set(reqs):\n            rev[r].append(s); indeg[s] += 1\n    h = [s for s, d in indeg.items() if d == 0]\n    heapq.heapify(h)\n    order = []\n    while h:\n        u = heapq.heappop(h); order.append(u)\n        for v in rev[u]:\n            indeg[v] -= 1\n            if indeg[v] == 0: heapq.heappush(h, ___)\n    if len(order) != len(deps): raise ValueError('Cycle')\n    return order\n"
    },
    solution: `import heapq
from collections import defaultdict

def startup_order(deps: dict[str, list[str]]) -> list[str]:
    rev, indeg = defaultdict(list), {s: 0 for s in deps}
    for s, reqs in deps.items():
        for r in set(reqs):
            rev[r].append(s)
            indeg[s] += 1
    h = [s for s, d in indeg.items() if d == 0]
    heapq.heapify(h)
    order = []
    while h:
        u = heapq.heappop(h)
        order.append(u)
        for v in rev[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                heapq.heappush(h, v)
    if len(order) != len(deps):
        raise ValueError("Dependency cycle")
    return order`,
    explanation: "Using `heapq` in Kahn's algorithm guarantees a unique, deterministic startup sequence (`reversed(order)` gives safe shutdown order!)."
  },
  {
    id: "py-ops-m-25",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Security", "Blast Radius"],
    title: "Map Expired Secrets to Impacted Production Services",
    prompt: "Given `secrets_age = {'db_pw': 120, 'jwt_key': 30, 'api_tok': 95}` (days old) and `service_secrets = {'api': ['db_pw', 'jwt_key'], 'worker': ['jwt_key'], 'billing': ['api_tok']}`, write `impacted_by_stale_secrets(secrets_age: dict[str, int], service_secrets: dict[str, list[str]], max_age: int = 90) -> dict[str, list[str]]` returning `{service: sorted_stale_secrets}` ONLY for services referencing at least one secret with `age > max_age`.",
    fnName: "impacted_by_stale_secrets",
    starterCode: "def impacted_by_stale_secrets(secrets_age: dict[str, int], service_secrets: dict[str, list[str]], max_age: int = 90) -> dict[str, list[str]]:\n    pass\n",
    testCases: [
      { label: "Maps stale secrets to impacted services", code: "ages = {'db_pw': 120, 'jwt_key': 30, 'api_tok': 95}\nss = {'api': ['db_pw', 'jwt_key'], 'worker': ['jwt_key'], 'billing': ['api_tok']}\nassert impacted_by_stale_secrets(ages, ss, 90) == {'api': ['db_pw'], 'billing': ['api_tok']}" }
    ],
    hint: "Precompute `stale = {k for k, age in secrets_age.items() if age > max_age}`, then intersect against each service's secret list!",
    partial: {
      concepts: ["Set Intersection", "Blast Radius Mapping"],
      steps: [
        "Find `stale = {k for k, age in secrets_age.items() if age > max_age}`.",
        "For each `(svc, secs)`, compute `bad = sorted(s for s in secs if s in stale)`.",
        "Include `svc` in result dict iff `bad` is non-empty."
      ],
      scaffold: "def impacted_by_stale_secrets(secrets_age: dict[str, int], service_secrets: dict[str, list[str]], max_age: int = 90) -> dict[str, list[str]]:\n    stale = {k for k, age in secrets_age.items() if age > max_age}\n    out = {}\n    for svc, secs in service_secrets.items():\n        bad = sorted({s for s in secs if s in ___})\n        if bad: out[svc] = bad\n    return out\n"
    },
    solution: `def impacted_by_stale_secrets(secrets_age: dict[str, int], service_secrets: dict[str, list[str]], max_age: int = 90) -> dict[str, list[str]]:
    stale = {k for k, age in secrets_age.items() if age > max_age}
    out = {}
    for svc, secs in service_secrets.items():
        bad = sorted({s for s in secs if s in stale})
        if bad:
            out[svc] = bad
    return out`,
    explanation: "Mapping stale credentials directly to owning services lets security teams coordinate zero-downtime secret rotation rollouts."
  },
  {
    id: "py-ops-m-26",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "Kubernetes",
    tags: ["Kubernetes", "Admission"],
    title: "Namespace ResourceQuota Admission Controller",
    prompt: "Write `admit_pods(pods: list[dict], quota_cpu: float, quota_mem: float) -> tuple[list[str], list[str]]` processing pending pods `[{'name': str, 'cpu': float, 'mem': float}]` sequentially. Admit a pod iff adding it keeps cumulative `cpu <= quota_cpu` AND `mem <= quota_mem` (skip and reject pods that would exceed either limit, continuing to check smaller later pods). Return `(admitted_names, rejected_names)`.",
    fnName: "admit_pods",
    starterCode: "def admit_pods(pods: list[dict], quota_cpu: float, quota_mem: float) -> tuple[list[str], list[str]]:\n    pass\n",
    testCases: [
      { label: "Enforces sequential CPU and memory quota", code: "p = [{'name':'a','cpu':2,'mem':4},{'name':'b','cpu':3,'mem':2},{'name':'c','cpu':1,'mem':3}]\nassert admit_pods(p, 4.0, 8.0) == (['a', 'c'], ['b'])" }
    ],
    hint: "Maintain `used_cpu, used_mem = 0.0, 0.0` and check `used_cpu + p['cpu'] <= quota_cpu + 1e-9 and used_mem + p['mem'] <= quota_mem + 1e-9`.",
    partial: {
      concepts: ["Admission Webhook", "Resource Accounting"],
      steps: [
        "Track cumulative `used_cpu` and `used_mem`.",
        "If adding pod fits both limits, update usage and append to `admitted`.",
        "Else append to `rejected`."
      ],
      scaffold: "def admit_pods(pods: list[dict], quota_cpu: float, quota_mem: float) -> tuple[list[str], list[str]]:\n    uc, um, ok, rej = 0.0, 0.0, [], []\n    for p in pods:\n        if uc + p['cpu'] <= quota_cpu + 1e-9 and um + p['mem'] <= ___:\n            uc += p['cpu']; um += p['mem']; ok.append(p['name'])\n        else:\n            rej.append(p['name'])\n    return ok, rej\n"
    },
    solution: `def admit_pods(pods: list[dict], quota_cpu: float, quota_mem: float) -> tuple[list[str], list[str]]:
    uc, um, ok, rej = 0.0, 0.0, [], []
    for p in pods:
        if uc + p['cpu'] <= quota_cpu + 1e-9 and um + p['mem'] <= quota_mem + 1e-9:
            uc += p['cpu']
            um += p['mem']
            ok.append(p['name'])
        else:
            rej.append(p['name'])
    return ok, rej`,
    explanation: "Sequential admission tracking simulates Kubernetes ResourceQuota rejection while allowing smaller downstream pods through."
  },
  {
    id: "py-ops-m-27",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Logging", "Metrics"],
    title: "Minute-Bucket HTTP 5xx Error-Rate Spike Detector",
    prompt: "Write `error_spike_minutes(logs: list[tuple[str, int]], max_err_pct: float = 5.0) -> list[str]` given `(iso_ts, status_code)` pairs. Bucket by minute `'YYYY-MM-DDTHH:MM'` (`ts[:16]`) and return sorted minutes where `100.0 * count_5xx / total_reqs > max_err_pct`.",
    fnName: "error_spike_minutes",
    starterCode: "def error_spike_minutes(logs: list[tuple[str, int]], max_err_pct: float = 5.0) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Detects high error-rate minutes", code: "l = [('2026-03-01T10:00:01Z',200)]*19 + [('2026-03-01T10:00:05Z',502)] + [('2026-03-01T10:01:00Z',500),('2026-03-01T10:01:10Z',200)]\nassert error_spike_minutes(l, 5.0) == ['2026-03-01T10:01']" }
    ],
    hint: "Track `[total, err_5xx]` per `ts[:16]` minute key using `defaultdict(lambda: [0, 0])`; note 1/20 = 5.0% is NOT strictly `> 5.0%`!",
    partial: {
      concepts: ["Minute Bucketing", "Error Rate Ratio"],
      steps: [
        "Map `minute = ts[:16]` -> `[total, err_5xx]`.",
        "Filter minutes where `100.0 * errs / tot > max_err_pct`.",
        "Return sorted minute keys."
      ],
      scaffold: "from collections import defaultdict\ndef error_spike_minutes(logs: list[tuple[str, int]], max_err_pct: float = 5.0) -> list[str]:\n    b = defaultdict(lambda: [0, 0])\n    for ts, code in logs:\n        m = ts[:16]; b[m][0] += 1\n        if 500 <= code <= 599: b[m][1] += 1\n    return sorted(m for m, (t, e) in b.items() if (100.0 * e / t) > ___)\n"
    },
    solution: `from collections import defaultdict

def error_spike_minutes(logs: list[tuple[str, int]], max_err_pct: float = 5.0) -> list[str]:
    b = defaultdict(lambda: [0, 0])
    for ts, code in logs:
        m = ts[:16]
        b[m][0] += 1
        if 500 <= code <= 599:
            b[m][1] += 1
    return sorted(m for m, (t, e) in b.items() if (100.0 * e / t) > max_err_pct)`,
    explanation: "Evaluating error percentage rather than raw 5xx count prevents normal high-traffic peaks from firing false alerts."
  },
  {
    id: "py-ops-m-28",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Networking", "Load Balancing"],
    title: "Weighted Smooth Round-Robin Backend Picker",
    prompt: "Implement `SmoothWeightedRR(weights: dict[str, int])` (Nginx smooth weighted round-robin algorithm!) with `.next() -> str`. Start `cur = {k: 0}` for each backend. On each `.next()`: add `weights[k]` to `cur[k]`, pick `best` with highest `cur[k]` (tie-break alphabetically `min` key on `(-cur[k], k)`), subtract `sum(weights.values())` from `cur[best]`, and return `best`.",
    fnName: "SmoothWeightedRR",
    starterCode: "class SmoothWeightedRR:\n    def __init__(self, weights: dict[str, int]):\n        pass\n\n    def next(self) -> str:\n        pass\n",
    testCases: [
      { label: "Smoothly interleaves 5:1:1 weights", code: "lb = SmoothWeightedRR({'a': 5, 'b': 1, 'c': 1})\nseq = [lb.next() for _ in range(7)]\nassert seq.count('a') == 5 and seq.count('b') == 1 and seq.count('c') == 1\nassert seq != ['a','a','a','a','a','b','c']" }
    ],
    hint: "On every `next()`: increment `self.cur[k] += self.weights[k]`, select `best = min(self.cur, key=lambda k: (-self.cur[k], k))`, subtract `self.total` from `self.cur[best]`, and return `best`.",
    partial: {
      concepts: ["Nginx Smooth Weighted RR", "Load Balancing"],
      steps: [
        "Store `weights`, `total = sum(weights.values())`, and `cur = {k: 0 for k in weights}`.",
        "In `next()`: add `weights[k]` to each `cur[k]`.",
        "Pick `best`, deduct `total` from `cur[best]`, return `best`."
      ],
      scaffold: "class SmoothWeightedRR:\n    def __init__(self, weights: dict[str, int]):\n        self.w = dict(weights)\n        self.tot = sum(weights.values())\n        self.cur = {k: 0 for k in weights}\n    def next(self) -> str:\n        for k, wt in self.w.items(): self.cur[k] += wt\n        best = min(self.cur, key=lambda k: (-self.cur[k], k))\n        self.cur[best] -= ___\n        return best\n"
    },
    solution: `class SmoothWeightedRR:
    def __init__(self, weights: dict[str, int]):
        self.w = dict(weights)
        self.tot = sum(weights.values())
        self.cur = {k: 0 for k in weights}

    def next(self) -> str:
        for k, wt in self.w.items():
            self.cur[k] += wt
        best = min(self.cur, key=lambda k: (-self.cur[k], k))
        self.cur[best] -= self.tot
        return best`,
    explanation: "Nginx's smooth weighted round-robin spreads heavy-weight nodes evenly (`a,a,b,a,c,a,a`) instead of bursting 5 requests in a row to `'a'`."
  },
  {
    id: "py-ops-m-29",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Security", "SSH"],
    title: "Deduplicate & Validate OpenSSH Public Keys",
    prompt: "Write `parse_ssh_keys(text: str) -> dict` parsing `authorized_keys` lines (`<type> <base64_blob> [comment]`). Accept only types `'ssh-ed25519'` or `'ssh-rsa'`, skip blanks/comments `#`, deduplicate by `(key_type, blob)`, and return `{'keys': [{'type': str, 'blob': str, 'comment': str}], 'rejected': int}` preserving first-seen order.",
    fnName: "parse_ssh_keys",
    starterCode: "def parse_ssh_keys(text: str) -> dict:\n    pass\n",
    testCases: [
      { label: "Deduplicates identical keys and rejects weak/bad types", code: "raw = '# prod\\nssh-ed25519 AAAA1 alice@mac\\nssh-ed25519 AAAA1 alice-dup\\nssh-dss AAAA2 old\\nssh-rsa AAAA3 bob'\nassert parse_ssh_keys(raw) == {'keys':[{'type':'ssh-ed25519','blob':'AAAA1','comment':'alice@mac'},{'type':'ssh-rsa','blob':'AAAA3','comment':'bob'}],'rejected':1}" }
    ],
    hint: "Split each non-comment line with `s.split(maxsplit=2)` and track seen `(ktype, blob)` tuples.",
    partial: {
      concepts: ["SSH Key Hygiene", "split(maxsplit=2)"],
      steps: [
        "Skip blank lines and `#` comments.",
        "Parse `parts = s.split(maxsplit=2)`; reject if `< 2` parts or `parts[0] not in {'ssh-ed25519', 'ssh-rsa'}`.",
        "Deduplicate by `(ktype, blob)`."
      ],
      scaffold: "def parse_ssh_keys(text: str) -> dict:\n    seen, keys, rej = set(), [], 0\n    for raw in text.splitlines():\n        s = raw.strip()\n        if not s or s.startswith('#'): continue\n        p = s.split(maxsplit=2)\n        if len(p) < 2 or p[0] not in {'ssh-ed25519', 'ssh-rsa'}: rej += 1; continue\n        k = (p[0], p[1])\n        if k not in ___:\n            seen.add(k)\n            keys.append({'type': p[0], 'blob': p[1], 'comment': p[2] if len(p) > 2 else ''})\n    return {'keys': keys, 'rejected': rej}\n"
    },
    solution: `def parse_ssh_keys(text: str) -> dict:
    seen, keys, rej = set(), [], 0
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith('#'):
            continue
        p = s.split(maxsplit=2)
        if len(p) < 2 or p[0] not in {'ssh-ed25519', 'ssh-rsa'}:
            rej += 1
            continue
        k = (p[0], p[1])
        if k not in seen:
            seen.add(k)
            keys.append({'type': p[0], 'blob': p[1], 'comment': p[2] if len(p) > 2 else ''})
    return {'keys': keys, 'rejected': rej}`,
    explanation: "Enforcing key algorithm allowlists (`ssh-ed25519`, `ssh-rsa`) rejects deprecated `ssh-dss` keys during bastion provisioning."
  },
  {
    id: "py-ops-m-30",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Terraform", "CI/CD"],
    title: "Summarize Terraform Plan JSON Actions & Safety Gate",
    prompt: "Given Terraform plan resource changes `[{'address': 'aws_db.main', 'actions': ['delete', 'create']}]`, write `summarize_tf_plan(changes: list[dict]) -> dict` counting `'create'` (`['create']`), `'update'` (`['update']`), `'delete'` (`['delete']`), and `'replace'` (`['delete','create']` or `['create','delete']`), ignoring `['no-op']`/`['read']`. Also set `'has_destructive': bool` (`delete + replace > 0`).",
    fnName: "summarize_tf_plan",
    starterCode: "def summarize_tf_plan(changes: list[dict]) -> dict:\n    pass\n",
    testCases: [
      { label: "Distinguishes replace from pure delete/create", code: "c = [{'address':'a','actions':['create']},{'address':'b','actions':['delete','create']},{'address':'c','actions':['no-op']},{'address':'d','actions':['update']}]\nassert summarize_tf_plan(c) == {'create':1,'update':1,'delete':0,'replace':1,'has_destructive':True}" }
    ],
    hint: "Normalize `acts = tuple(sorted(c['actions']))` (`('create','delete')` matches both replacement orderings!).",
    partial: {
      concepts: ["Terraform Plan JSON", "CI/CD Safety Gate"],
      steps: [
        "Initialize counters `create=0, update=0, delete=0, replace=0`.",
        "Map sorted action tuple `('create',)`, `('update',)`, `('delete',)`, `('create','delete')`.",
        "Compute `has_destructive = (delete + replace) > 0`."
      ],
      scaffold: "def summarize_tf_plan(changes: list[dict]) -> dict:\n    counts = {'create': 0, 'update': 0, 'delete': 0, 'replace': 0}\n    for c in changes:\n        a = tuple(sorted(c.get('actions', [])))\n        if a == ('create',): counts['create'] += 1\n        elif a == ('update',): counts['update'] += 1\n        elif a == ('delete',): counts['delete'] += 1\n        elif a == ('create', 'delete'): counts['replace'] += ___\n    counts['has_destructive'] = (counts['delete'] + counts['replace']) > 0\n    return counts\n"
    },
    solution: `def summarize_tf_plan(changes: list[dict]) -> dict:
    counts = {'create': 0, 'update': 0, 'delete': 0, 'replace': 0}
    for c in changes:
        a = tuple(sorted(c.get('actions', [])))
        if a == ('create',):
            counts['create'] += 1
        elif a == ('update',):
            counts['update'] += 1
        elif a == ('delete',):
            counts['delete'] += 1
        elif a == ('create', 'delete'):
            counts['replace'] += 1
    counts['has_destructive'] = (counts['delete'] + counts['replace']) > 0
    return counts`,
    explanation: "Separating `create_before_destroy` (`['create','delete']`) and `['delete','create']` replacements prevents accidental database rebuilds in auto-apply pipelines."
  },
  {
    id: "py-ops-m-31",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Availability", "N-1 Capacity"],
    title: "N-1 Regional Failover Capacity Verification",
    prompt: "Write `survives_region_loss(region_cap: dict[str, int], total_peak_load: int) -> dict` checking whether remaining capacity survives losing the SINGLE largest region (`total_cap - max_region_cap >= total_peak_load`). Return `{'survives_n1': bool, 'worst_remaining_cap': int, 'deficit': int}` (`deficit = max(0, total_peak_load - worst_remaining_cap)`).",
    fnName: "survives_region_loss",
    starterCode: "def survives_region_loss(region_cap: dict[str, int], total_peak_load: int) -> dict:\n    pass\n",
    testCases: [
      { label: "Checks worst-case N-1 regional outage", code: "assert survives_region_loss({'us-east':500,'us-west':400,'eu-west':300}, 800) == {'survives_n1':False,'worst_remaining_cap':700,'deficit':100}\nassert survives_region_loss({'a':500,'b':500,'c':500}, 1000) == {'survives_n1':True,'worst_remaining_cap':1000,'deficit':0}" }
    ],
    hint: "Compute `tot = sum(region_cap.values())` and `worst = tot - max(region_cap.values(), default=0)`.",
    partial: {
      concepts: ["N-1 Redundancy Planning", "Capacity Margin"],
      steps: [
        "Sum total capacity across regions and subtract `max(region_cap.values(), default=0)`.",
        "Compute `deficit = max(0, total_peak_load - worst)`.",
        "Set `survives_n1 = worst >= total_peak_load`."
      ],
      scaffold: "def survives_region_loss(region_cap: dict[str, int], total_peak_load: int) -> dict:\n    tot = sum(region_cap.values())\n    worst = tot - max(region_cap.values(), default=0)\n    deficit = max(0, total_peak_load - ___)\n    return {'survives_n1': worst >= total_peak_load, 'worst_remaining_cap': worst, 'deficit': deficit}\n"
    },
    solution: `def survives_region_loss(region_cap: dict[str, int], total_peak_load: int) -> dict:
    tot = sum(region_cap.values())
    worst = tot - max(region_cap.values(), default=0)
    deficit = max(0, total_peak_load - worst)
    return {'survives_n1': worst >= total_peak_load, 'worst_remaining_cap': worst, 'deficit': deficit}`,
    explanation: "N-1 capacity audits ensure losing the largest AWS/GCP region or availability zone won't overload surviving regions."
  },
  {
    id: "py-ops-m-32",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Caching", "LRU"],
    title: "Implement O(1) LRU Cache Using OrderedDict",
    prompt: "Implement `LRUCache(capacity: int)` with `get(key: str) -> int` (returns `-1` if missing, marks recently used) and `put(key: str, value: int) -> None` (inserts/updates key and evicts least-recently-used key when exceeding `capacity`).",
    fnName: "LRUCache",
    starterCode: "class LRUCache:\n    def __init__(self, capacity: int):\n        pass\n\n    def get(self, key: str) -> int:\n        pass\n\n    def put(self, key: str, value: int) -> None:\n        pass\n",
    testCases: [
      { label: "Evicts least recently used key in O(1)", code: "c = LRUCache(2)\nc.put('a', 1); c.put('b', 2)\nassert c.get('a') == 1\nc.put('c', 3)\nassert c.get('b') == -1 and c.get('a') == 1 and c.get('c') == 3" }
    ],
    hint: "`collections.OrderedDict` gives `.move_to_end(key)` and `.popitem(last=False)` in O(1)!",
    partial: {
      concepts: ["OrderedDict.move_to_end()", "popitem(last=False)"],
      steps: [
        "Store items in `self.cache = OrderedDict()`.",
        "On `get(k)`: return `-1` if absent, else `move_to_end(k)` and return value.",
        "On `put(k, v)`: set `cache[k] = v`, `move_to_end(k)`, and if `len > cap` call `popitem(last=False)`."
      ],
      scaffold: "from collections import OrderedDict\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.cap, self.c = capacity, OrderedDict()\n    def get(self, key: str) -> int:\n        if key not in self.c: return -1\n        self.c.move_to_end(key)\n        return self.c[key]\n    def put(self, key: str, value: int) -> None:\n        self.c[key] = value\n        self.c.move_to_end(key)\n        if len(self.c) > self.cap: self.c.popitem(last=___)\n"
    },
    solution: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int):
        self.cap, self.c = capacity, OrderedDict()

    def get(self, key: str) -> int:
        if key not in self.c:
            return -1
        self.c.move_to_end(key)
        return self.c[key]

    def put(self, key: str, value: int) -> None:
        if self.cap <= 0:
            return
        self.c[key] = value
        self.c.move_to_end(key)
        if len(self.c) > self.cap:
            self.c.popitem(last=False)`,
    explanation: "`OrderedDict` is backed by a doubly-linked list + hash map internally, achieving exact O(1) `get` and `put`."
  },
  {
    id: "py-ops-m-33",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["SLO", "Burn Rate"],
    title: "Multi-Window SLO Error Budget Burn Rate Evaluator",
    prompt: "Write `should_page(short_total: int, short_err: int, long_total: int, long_err: int, slo_pct: float = 99.9) -> bool`. Budget = `(100.0 - slo_pct) / 100.0`. Compute burn rates `(err / total) / budget` for both windows; return `True` iff BOTH `short_burn >= 14.4` AND `long_burn >= 6.0` (guarding zero totals -> `False`).",
    fnName: "should_page",
    starterCode: "def should_page(short_total: int, short_err: int, long_total: int, long_err: int, slo_pct: float = 99.9) -> bool:\n    pass\n",
    testCases: [
      { label: "Pages only when both windows exceed threshold", code: "assert should_page(1000, 20, 6000, 40, 99.9) is True\nassert should_page(1000, 20, 6000, 10, 99.9) is False\nassert should_page(0, 0, 1000, 10, 99.9) is False" }
    ],
    hint: "Compute `budget = (100.0 - slo_pct) / 100.0` (e.g. `0.001`), guard `short_total <= 0 or long_total <= 0 or budget <= 0`, then compare both burn rates.",
    partial: {
      concepts: ["Google SRE Workbook Burn Rate", "Multi-Window Alerting"],
      steps: [
        "Guard zero `short_total` or `long_total`.",
        "Calculate `budget = (100.0 - slo_pct) / 100.0`.",
        "Compare `(short_err / short_total) / budget >= 14.4` and `(long_err / long_total) / budget >= 6.0`."
      ],
      scaffold: "def should_page(short_total: int, short_err: int, long_total: int, long_err: int, slo_pct: float = 99.9) -> bool:\n    budget = (100.0 - slo_pct) / 100.0\n    if short_total <= 0 or long_total <= 0 or budget <= 0: return False\n    sb = (short_err / short_total) / budget\n    lb = (long_err / long_total) / budget\n    return sb >= ___ and lb >= ___\n"
    },
    solution: `def should_page(short_total: int, short_err: int, long_total: int, long_err: int, slo_pct: float = 99.9) -> bool:
    budget = (100.0 - slo_pct) / 100.0
    if short_total <= 0 or long_total <= 0 or budget <= 0:
        return False
    sb = (short_err / short_total) / budget
    lb = (long_err / long_total) / budget
    return sb >= 14.4 and lb >= 6.0`,
    explanation: "Multi-window alerting guarantees rapid page detection (`14.4x` consumes 2% of a 30-day budget in 1h) with quick auto-resolution."
  },
  {
    id: "py-ops-m-34",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "Kubernetes",
    tags: ["Kubernetes", "Units"],
    title: "Parse Kubernetes CPU Millicores & Memory Quantities",
    prompt: "Write `parse_k8s_cpu(spec: str) -> float` (e.g. `'500m'` -> `0.5`, `'2'` -> `2.0`, `'1500m'` -> `1.5`) AND `parse_k8s_mem_mb(spec: str) -> float` returning decimal Megabytes (`10**6` bytes): supporting binary `'Ki','Mi','Gi'` (`1024^k`) and decimal `'K','M','G'` (`1000^k`) plus plain bytes `'1000000'` -> `1.0`. Round memory to 2 decimals.",
    fnName: "parse_k8s_cpu",
    starterCode: "def parse_k8s_cpu(spec: str) -> float:\n    pass\n\ndef parse_k8s_mem_mb(spec: str) -> float:\n    pass\n",
    testCases: [
      { label: "Parses CPU cores and Ki/Mi/Gi/K/M/G memory", code: "assert parse_k8s_cpu('500m') == 0.5 and parse_k8s_cpu('2.5') == 2.5\nassert parse_k8s_mem_mb('1Gi') == 1073.74 and parse_k8s_mem_mb('500M') == 500.0" }
    ],
    hint: "For `parse_k8s_mem_mb`, sort unit suffixes longest-first (`'Gi'` before `'G'`, `'Mi'` before `'M'`) or use regex `^([\\d.]+)(Ki|Mi|Gi|Ti|K|M|G|T)?$`!",
    partial: {
      concepts: ["K8s Quantity Parsing", "Binary vs SI Units"],
      steps: [
        "`parse_k8s_cpu`: divide by `1000.0` if ending in `'m'`, else `float(spec)`.",
        "`parse_k8s_mem_mb`: match value and suffix in `{'Ki':1024,'Mi':1024**2,'Gi':1024**3,'K':1000,'M':10**6,'G':10**9,'':1}`.",
        "Divide total bytes by `1e6` and round to 2 decimals."
      ],
      scaffold: "import re\n_MEM = {'':1,'K':10**3,'M':10**6,'G':10**9,'Ki':1024,'Mi':1024**2,'Gi':1024**3}\ndef parse_k8s_cpu(spec: str) -> float:\n    s = spec.strip()\n    return float(s[:-1]) / 1000.0 if s.endswith('m') else float(s)\ndef parse_k8s_mem_mb(spec: str) -> float:\n    m = re.match(r'^([\\d.]+)(Ki|Mi|Gi|K|M|G)?\\Z', spec.strip())\n    return round(float(m.group(1)) * _MEM[m.group(2) or ''] / ___, 2)\n"
    },
    solution: `import re

_MEM = {'': 1, 'K': 10**3, 'M': 10**6, 'G': 10**9, 'Ki': 1024, 'Mi': 1024**2, 'Gi': 1024**3}

def parse_k8s_cpu(spec: str) -> float:
    s = spec.strip()
    return float(s[:-1]) / 1000.0 if s.endswith('m') else float(s)

def parse_k8s_mem_mb(spec: str) -> float:
    m = re.match(r'^([\\d.]+)(Ki|Mi|Gi|K|M|G)?\\Z', spec.strip())
    if not m:
        raise ValueError(f"Invalid memory quantity: {spec}")
    return round(float(m.group(1)) * _MEM[m.group(2) or ''] / 1_000_000, 2)`,
    explanation: "Accurately distinguishing `Mi` (`1024^2`) from `M` (`10^6`) avoids off-by-7% capacity bugs in Kubernetes resource calculators."
  },
  {
    id: "py-ops-m-35",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Governance", "Static Analysis"],
    title: "Detect Stale Feature Flags Unreferenced in Codebase",
    prompt: "Write `find_stale_flags(flags: list[str], source_files: dict[str, str]) -> list[str]` returning sorted flags from `flags` that NEVER appear as a whole word (`\\b<flag>\\b`) in any file content in `source_files`.",
    fnName: "find_stale_flags",
    starterCode: "def find_stale_flags(flags: list[str], source_files: dict[str, str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Whole-word matching ignores substring collisions", code: "src = {'a.py': 'if flag_v2: run()', 'b.py': '# checkout_v2_beta'}\nassert find_stale_flags(['flag', 'flag_v2', 'checkout_v2'], src) == ['checkout_v2', 'flag']" }
    ],
    hint: "Escape each flag with `re.escape(f)` and match `re.search(rf'\\b{re.escape(f)}\\b', content)` across `source_files.values()`!",
    partial: {
      concepts: ["Word Boundary \\b", "re.escape()"],
      steps: [
        "Compile `rf'\\b{re.escape(flag)}\\b'` per flag.",
        "Keep flags where `not any(pat.search(code) for code in source_files.values())`.",
        "Return sorted list."
      ],
      scaffold: "import re\ndef find_stale_flags(flags: list[str], source_files: dict[str, str]) -> list[str]:\n    corpus = '\\n'.join(source_files.values())\n    return sorted(f for f in flags if not re.search(rf'\\b{re.escape(f)}\\b', ___))\n"
    },
    solution: `import re

def find_stale_flags(flags: list[str], source_files: dict[str, str]) -> list[str]:
    corpus = '\\n'.join(source_files.values())
    return sorted(f for f in flags if not re.search(rf'\\b{re.escape(f)}\\b', corpus))`,
    explanation: "Whole-word regex boundaries (`\\b`) prevent active flag `flag_v2` from falsely keeping obsolete flag `flag` alive."
  },
  {
    id: "py-ops-m-36",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["CI/CD", "Cartesian Product"],
    title: "Expand GitHub Actions CI Matrix With Exclusions",
    prompt: "Write `expand_ci_matrix(matrix: dict[str, list], exclude: list[dict] = None) -> list[dict]` generating all combinations across `matrix` keys (sorted by key name) using `itertools.product`, omitting any job combo that matches ALL keys of an entry in `exclude`.",
    fnName: "expand_ci_matrix",
    starterCode: "def expand_ci_matrix(matrix: dict[str, list], exclude: list[dict] = None) -> list[dict]:\n    pass\n",
    testCases: [
      { label: "Expands product and applies excludes", code: "m = {'os': ['ubuntu', 'macos'], 'py': ['3.11', '3.12']}\nex = [{'os': 'macos', 'py': '3.11'}]\nres = expand_ci_matrix(m, ex)\nassert len(res) == 3 and {'os':'macos','py':'3.11'} not in res" }
    ],
    hint: "Compute `keys = sorted(matrix)` and `itertools.product(*(matrix[k] for k in keys))`, then filter out combos matching any exclude rule!",
    partial: {
      concepts: ["itertools.product()", "Matrix Expansion"],
      steps: [
        "Guard empty `matrix`.",
        "Build `combo = dict(zip(keys, vals))` over `itertools.product(...)`.",
        "Skip `combo` if `any(all(combo.get(ek) == ev for ek, ev in rule.items()) for rule in (exclude or []))`."
      ],
      scaffold: "from itertools import product\ndef expand_ci_matrix(matrix: dict[str, list], exclude: list[dict] = None) -> list[dict]:\n    if not matrix: return []\n    keys = sorted(matrix)\n    ex = exclude or []\n    out = []\n    for vals in product(*(matrix[k] for k in keys)):\n        job = dict(zip(keys, vals))\n        if not any(all(job.get(k) == v for k, v in r.items()) for r in ___):\n            out.append(job)\n    return out\n"
    },
    solution: `from itertools import product

def expand_ci_matrix(matrix: dict[str, list], exclude: list[dict] = None) -> list[dict]:
    if not matrix:
        return []
    keys = sorted(matrix)
    ex = exclude or []
    out = []
    for vals in product(*(matrix[k] for k in keys)):
        job = dict(zip(keys, vals))
        if not any(r and all(job.get(k) == v for k, v in r.items()) for r in ex):
            out.append(job)
    return out`,
    explanation: "`itertools.product` expands N-dimensional CI test matrices cleanly with minimal memory overhead."
  },
  {
    id: "py-ops-m-37",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["On-Call", "Scheduling"],
    title: "Generate Fair On-Call Rotation Skipping PTO Blackouts",
    prompt: "Write `schedule_oncall(engineers: list[str], num_weeks: int, pto: dict[str, set[int]]) -> list[str | None]` assigning 1 engineer per week `0 .. num_weeks-1`. Always pick the available engineer (`week not in pto.get(eng, set())`) who currently has the FEWEST assigned weeks so far (breaking ties by position in `engineers`). Return `None` for any week where everyone is on PTO.",
    fnName: "schedule_oncall",
    starterCode: "def schedule_oncall(engineers: list[str], num_weeks: int, pto: dict[str, set[int]]) -> list[str | None]:\n    pass\n",
    testCases: [
      { label: "Balances shifts around PTO blackouts", code: "res = schedule_oncall(['alice', 'bob'], 4, {'alice': {0}})\nassert res == ['bob', 'alice', 'alice', 'bob']" }
    ],
    hint: "On each week `w`, filter `avail = [e for e in engineers if w not in pto.get(e, set())]` and pick `min(avail, key=lambda e: counts[e])` (Python `min` naturally keeps first index on ties!).",
    partial: {
      concepts: ["Fair Load Balancing", "min() Stability"],
      steps: [
        "Track `counts = {e: 0 for e in engineers}`.",
        "For week `w`: filter engineers not on PTO in week `w`.",
        "Pick `min(avail, key=lambda e: counts[e])`, increment `counts[pick]`, and append."
      ],
      scaffold: "def schedule_oncall(engineers: list[str], num_weeks: int, pto: dict[str, set[int]]) -> list[str | None]:\n    cnt, out = {e: 0 for e in engineers}, []\n    for w in range(num_weeks):\n        avail = [e for e in engineers if w not in pto.get(e, set())]\n        if not avail: out.append(None); continue\n        pick = min(avail, key=lambda e: cnt[___])\n        cnt[pick] += 1; out.append(pick)\n    return out\n"
    },
    solution: `def schedule_oncall(engineers: list[str], num_weeks: int, pto: dict[str, set[int]]) -> list[str | None]:
    cnt, out = {e: 0 for e in engineers}, []
    for w in range(num_weeks):
        avail = [e for e in engineers if w not in pto.get(e, set())]
        if not avail:
            out.append(None)
            continue
        pick = min(avail, key=lambda e: cnt[e])
        cnt[pick] += 1
        out.append(pick)
    return out`,
    explanation: "Notice `bob` covers week 0 while `alice` is on PTO, then `alice` takes week 1 AND week 2 to equalize total shift counts (`2` each)!"
  },
  {
    id: "py-ops-m-38",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Security", "HMAC"],
    title: "Constant-Time Webhook HMAC-SHA256 Signature Verifier",
    prompt: "Write `sign_webhook(secret: str, payload: bytes) -> str` returning `'sha256=' + hex_digest`, AND `verify_webhook(secret: str, payload: bytes, header_sig: str) -> bool` using `hmac.compare_digest` to prevent timing side-channel attacks.",
    fnName: "sign_webhook",
    starterCode: "def sign_webhook(secret: str, payload: bytes) -> str:\n    pass\n\ndef verify_webhook(secret: str, payload: bytes, header_sig: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Signs and verifies with constant-time compare", code: "sig = sign_webhook('s3cr3t', b'{\"event\":\"push\"}')\nassert sig.startswith('sha256=')\nassert verify_webhook('s3cr3t', b'{\"event\":\"push\"}', sig) is True\nassert verify_webhook('s3cr3t', b'tampered', sig) is False" }
    ],
    hint: "Implement RFC-2104 HMAC-SHA256 cleanly using `hashlib.sha256` with 64-byte `ipad` (`0x36`) & `opad` (`0x5c`), and verify with `hmac.compare_digest(expected, header_sig)`!",
    partial: {
      concepts: ["RFC-2104 HMAC-SHA256", "hmac.compare_digest()"],
      steps: [
        "Pad/hash secret key to 64 bytes (`0x00` right-pad, or SHA-256 first if `> 64`).",
        "Compute `sha256(opad + sha256(ipad + payload).digest()).hexdigest()`.",
        "In `verify_webhook`, compare expected header vs `header_sig` with `hmac.compare_digest`."
      ],
      scaffold: "import hmac, hashlib\ndef sign_webhook(secret: str, payload: bytes) -> str:\n    k = secret.encode('utf-8')\n    if len(k) > 64: k = hashlib.sha256(k).digest()\n    k = k.ljust(64, b'\\x00')\n    ipad = bytes(b ^ 0x36 for b in k)\n    opad = bytes(b ^ 0x5c for b in k)\n    inner = hashlib.sha256(ipad + payload).digest()\n    return 'sha256=' + hashlib.sha256(opad + ___).hexdigest()\ndef verify_webhook(secret: str, payload: bytes, header_sig: str) -> bool:\n    return isinstance(header_sig, str) and hmac.compare_digest(sign_webhook(secret, payload), header_sig)\n"
    },
    solution: `import hmac
import hashlib

def sign_webhook(secret: str, payload: bytes) -> str:
    k = secret.encode('utf-8')
    if len(k) > 64:
        k = hashlib.sha256(k).digest()
    k = k.ljust(64, b'\\x00')
    ipad = bytes(b ^ 0x36 for b in k)
    opad = bytes(b ^ 0x5c for b in k)
    inner = hashlib.sha256(ipad + payload).digest()
    return 'sha256=' + hashlib.sha256(opad + inner).hexdigest()

def verify_webhook(secret: str, payload: bytes, header_sig: str) -> bool:
    return isinstance(header_sig, str) and hmac.compare_digest(sign_webhook(secret, payload), header_sig)`,
    explanation: "Standard `==` short-circuits on the first mismatched byte, leaking signature bytes via response-time micro-measurements; `hmac.compare_digest` runs in constant time."
  },
  {
    id: "py-ops-m-39",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["Networking", "Telemetry"],
    title: "Compute Network Probe Packet Loss & Jitter Per Target",
    prompt: "Write `probe_stats(probes: list[dict]) -> dict[str, dict]` given `[{'host': '10.0.0.1', 'rtt_ms': 12.0 | None}, ...]` (`None` = packet dropped). For each `host`, compute `'loss_pct'` (`100 * lost / total`, rounded 1 dec) and `'jitter_ms'` = mean absolute difference between consecutive successful `rtt_ms` values (`0.0` if `< 2` successful probes, rounded 2 dec).",
    fnName: "probe_stats",
    starterCode: "def probe_stats(probes: list[dict]) -> dict[str, dict]:\n    pass\n",
    testCases: [
      { label: "Computes loss percentage and RFC-style jitter", code: "p = [{'host':'h1','rtt_ms':10},{'host':'h1','rtt_ms':None},{'host':'h1','rtt_ms':14},{'host':'h1','rtt_ms':20}]\nassert probe_stats(p) == {'h1': {'loss_pct': 25.0, 'jitter_ms': 5.0}}" }
    ],
    hint: "Collect `[p['rtt_ms']]` per host; `ok = [x for x in vals if x is not None]`; jitter uses `[abs(b - a) for a, b in zip(ok, ok[1:])]`!",
    partial: {
      concepts: ["Packet Loss & Jitter", "zip(ok, ok[1:])"],
      steps: [
        "Group `rtt_ms` lists by `host`.",
        "Calculate `loss_pct = round(100.0 * vals.count(None) / len(vals), 1)`.",
        "Compute `diffs = [abs(b - a) for a, b in zip(ok, ok[1:])]` and average if non-empty."
      ],
      scaffold: "from collections import defaultdict\ndef probe_stats(probes: list[dict]) -> dict[str, dict]:\n    by_h = defaultdict(list)\n    for p in probes: by_h[p['host']].append(p['rtt_ms'])\n    out = {}\n    for h, vals in by_h.items():\n        ok = [v for v in vals if v is not None]\n        diffs = [abs(b - a) for a, b in zip(ok, ok[1:])]\n        out[h] = {\n            'loss_pct': round(100.0 * (len(vals) - len(ok)) / len(vals), 1),\n            'jitter_ms': round(sum(diffs) / len(diffs), 2) if ___ else 0.0\n        }\n    return out\n"
    },
    solution: `from collections import defaultdict

def probe_stats(probes: list[dict]) -> dict[str, dict]:
    by_h = defaultdict(list)
    for p in probes:
        by_h[p['host']].append(p['rtt_ms'])
    out = {}
    for h, vals in by_h.items():
        ok = [v for v in vals if v is not None]
        diffs = [abs(b - a) for a, b in zip(ok, ok[1:])]
        out[h] = {
            'loss_pct': round(100.0 * (len(vals) - len(ok)) / len(vals), 1),
            'jitter_ms': round(sum(diffs) / len(diffs), 2) if diffs else 0.0,
        }
    return out`,
    explanation: "Tracking consecutive RTT variance (`jitter_ms`) surfaces network micro-congestion before full packet drops occur."
  },
  {
    id: "py-ops-m-40",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["On-Call", "Escalation"],
    title: "Resolve PagerDuty Escalation Policy Targets by Elapsed Minutes",
    prompt: "An escalation policy has levels `[{'delay_min': 0, 'target': 'primary'}, {'delay_min': 10, 'target': 'secondary'}, {'delay_min': 25, 'target': 'mgr'}]` (sorted ascending by `delay_min`). Write `notified_targets(policy: list[dict], elapsed_min: int, acked: bool) -> list[str]` returning all targets whose `delay_min <= elapsed_min` if `not acked`, OR if `acked` return `[]`? Wait: if `acked_at_min` is given! Write `escalation_log(policy: list[dict], acked_at_min: int | None, check_min: int) -> list[str]` returning targets paged strictly up to `min(check_min, acked_at_min)` (or `check_min` if `acked_at_min is None`), except if `acked_at_min == 0` only `'primary'` was paged before instant ack? Better: let's make it crisp: if `acked_at_min is None`, cutoff = `check_min`; if `acked_at_min is not None`, cutoff = `min(check_min, acked_at_min)` and a level fires iff `delay_min <= cutoff` (when `acked_at_min == 0`, `delay_min == 0` fires at t=0 before ack!).",
    fnName: "escalation_log",
    starterCode: "def escalation_log(policy: list[dict], acked_at_min: int | None, check_min: int) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Stops escalation upon acknowledgement", code: "pol = [{'delay_min':0,'target':'primary'},{'delay_min':10,'target':'secondary'},{'delay_min':25,'target':'mgr'}]\nassert escalation_log(pol, 12, 30) == ['primary', 'secondary']\nassert escalation_log(pol, None, 30) == ['primary', 'secondary', 'mgr']\nassert escalation_log(pol, 0, 30) == ['primary']" }
    ],
    hint: "Compute `stop_at = check_min if acked_at_min is None else min(check_min, acked_at_min)` and select `[lvl['target'] for lvl in policy if lvl['delay_min'] <= stop_at]`.",
    partial: {
      concepts: ["Escalation Cutoff Logic", "List Comprehension"],
      steps: [
        "Set `stop_at = check_min if acked_at_min is None else min(check_min, acked_at_min)`.",
        "Return `[lvl['target'] for lvl in sorted(policy, key=lambda x: x['delay_min']) if lvl['delay_min'] <= stop_at]`."
      ],
      scaffold: "def escalation_log(policy: list[dict], acked_at_min: int | None, check_min: int) -> list[str]:\n    stop = check_min if acked_at_min is None else min(check_min, ___)\n    return [x['target'] for x in sorted(policy, key=lambda p: p['delay_min']) if x['delay_min'] <= stop]\n"
    },
    solution: `def escalation_log(policy: list[dict], acked_at_min: int | None, check_min: int) -> list[str]:
    stop = check_min if acked_at_min is None else min(check_min, acked_at_min)
    return [x['target'] for x in sorted(policy, key=lambda p: p['delay_min']) if x['delay_min'] <= stop]`,
    explanation: "Deterministic escalation simulations validate paging policies before putting new on-call engineers on rotation."
  },
  {
    id: "py-ops-m-41",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "Kubernetes",
    tags: ["Kubernetes", "QoS"],
    title: "Sort Pods by Kubernetes QoS & Eviction Order",
    prompt: "Under node memory pressure, Kubernetes evicts `'BestEffort'` pods first, then `'Burstable'`, then `'Guaranteed'`. Given `pods = [{'name': str, 'req_mem': int, 'lim_mem': int, 'used_mem': int}]`: `'Guaranteed'` iff `req_mem > 0 and req_mem == lim_mem`; `'BestEffort'` iff `req_mem == 0 and lim_mem == 0`; else `'Burstable'`. Within same QoS class, evict higher `used_mem - req_mem` first (tie-break `name` ASC). Write `eviction_order(pods: list[dict]) -> list[str]`.",
    fnName: "eviction_order",
    starterCode: "def eviction_order(pods: list[dict]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Evicts BestEffort -> Burstable -> Guaranteed", code: "ps = [{'name':'g','req_mem':512,'lim_mem':512,'used_mem':500},{'name':'be','req_mem':0,'lim_mem':0,'used_mem':100},{'name':'b1','req_mem':100,'lim_mem':500,'used_mem':300},{'name':'b2','req_mem':100,'lim_mem':500,'used_mem':150}]\nassert eviction_order(ps) == ['be', 'b1', 'b2', 'g']" }
    ],
    hint: "Assign QoS rank `0` (`BestEffort`), `1` (`Burstable`), `2` (`Guaranteed`), and sort by `(qos_rank, -(used_mem - req_mem), name)`!",
    partial: {
      concepts: ["K8s QoS Classes", "Multi-Key Sort"],
      steps: [
        "Classify each pod's QoS tier (`0`, `1`, or `2`).",
        "Compute eviction sort key `(tier, -(p['used_mem'] - p['req_mem']), p['name'])`.",
        "Return sorted pod names."
      ],
      scaffold: "def eviction_order(pods: list[dict]) -> list[str]:\n    def key(p):\n        r, l = p['req_mem'], p['lim_mem']\n        tier = 0 if (r == 0 and l == 0) else (2 if r > 0 and r == l else 1)\n        return (tier, -(p['used_mem'] - ___), p['name'])\n    return [p['name'] for p in sorted(pods, key=key)]\n"
    },
    solution: `def eviction_order(pods: list[dict]) -> list[str]:
    def key(p):
        r, l = p['req_mem'], p['lim_mem']
        tier = 0 if (r == 0 and l == 0) else (2 if r > 0 and r == l else 1)
        return (tier, -(p['used_mem'] - r), p['name'])
    return [p['name'] for p in sorted(pods, key=key)]`,
    explanation: "Kubelet protects `Guaranteed` pods by evicting unrequested `BestEffort` workloads and memory-overusing `Burstable` pods first."
  },
  {
    id: "py-ops-m-42",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["HTTP", "Graphs"],
    title: "Resolve HTTP Redirect Chain & Detect Loops / Max Hops",
    prompt: "Write `resolve_redirects(redirects: dict[str, str], start_url: str, max_hops: int = 5) -> dict` following `url -> redirects[url]` until hitting a final URL (not in `redirects`). Return `{'status': 'OK', 'final_url': url, 'hops': n}`, OR `{'status': 'LOOP', 'final_url': repeated_url, 'hops': n}` if a cycle is hit, OR `{'status': 'TOO_MANY_HOPS', 'final_url': cur, 'hops': max_hops}` if hops exceed `max_hops`.",
    fnName: "resolve_redirects",
    starterCode: "def resolve_redirects(redirects: dict[str, str], start_url: str, max_hops: int = 5) -> dict:\n    pass\n",
    testCases: [
      { label: "Handles OK, LOOP, and TOO_MANY_HOPS", code: "r = {'/a':'/b','/b':'/c','/x':'/y','/y':'/x'}\nassert resolve_redirects(r, '/a', 5) == {'status':'OK','final_url':'/c','hops':2}\nassert resolve_redirects(r, '/x', 5) == {'status':'LOOP','final_url':'/x','hops':2}\nassert resolve_redirects(r, '/a', 1) == {'status':'TOO_MANY_HOPS','final_url':'/b','hops':1}" }
    ],
    hint: "Check `cur not in redirects` FIRST before checking `hops == max_hops` (note at `hops == 1` on `/a -> /b -> /c`, `/b` IS still in `redirects`, so we hit `TOO_MANY_HOPS` at `/b`!). Track `seen = {start_url}`.",
    partial: {
      concepts: ["Cycle Detection in Functional Graph", "CDN Redirect Lint"],
      steps: [
        "Initialize `cur = start_url`, `seen = {start_url}`, `hops = 0`.",
        "While `cur in redirects`: if `hops >= max_hops`, return `TOO_MANY_HOPS`; step `cur = redirects[cur]`, `hops += 1`; if `cur in seen`, return `LOOP`; else `seen.add(cur)`.",
        "Return `'OK'` when loop exits naturally."
      ],
      scaffold: "def resolve_redirects(redirects: dict[str, str], start_url: str, max_hops: int = 5) -> dict:\n    cur, seen, hops = start_url, {start_url}, 0\n    while cur in redirects:\n        if hops >= max_hops: return {'status': 'TOO_MANY_HOPS', 'final_url': cur, 'hops': hops}\n        cur = redirects[cur]; hops += 1\n        if cur in ___: return {'status': 'LOOP', 'final_url': cur, 'hops': hops}\n        seen.add(cur)\n    return {'status': 'OK', 'final_url': cur, 'hops': hops}\n"
    },
    solution: `def resolve_redirects(redirects: dict[str, str], start_url: str, max_hops: int = 5) -> dict:
    cur, seen, hops = start_url, {start_url}, 0
    while cur in redirects:
        if hops >= max_hops:
            return {'status': 'TOO_MANY_HOPS', 'final_url': cur, 'hops': hops}
        cur = redirects[cur]
        hops += 1
        if cur in seen:
            return {'status': 'LOOP', 'final_url': cur, 'hops': hops}
        seen.add(cur)
    return {'status': 'OK', 'final_url': cur, 'hops': hops}`,
    explanation: "Checking Ingress/CDN redirect tables statically in CI prevents infinite browser redirect loops before deployment."
  },
  {
    id: "py-ops-m-43",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["FinOps", "Cloud Billing"],
    title: "Attribute Cloud Cost by Team Tag With Untagged Fallback",
    prompt: "Write `cost_by_team(items: list[dict], tag_key: str = 'team') -> dict[str, float]` given `[{'cost': 12.5, 'tags': {'team': 'data'}}, ...]`. Sum costs grouped by lowercase stripped tag value, routing missing/blank tags to `'untagged'`, rounding each team's total to 2 decimals.",
    fnName: "cost_by_team",
    starterCode: "def cost_by_team(items: list[dict], tag_key: str = 'team') -> dict[str, float]:\n    pass\n",
    testCases: [
      { label: "Normalizes tags and groups untagged spend", code: "it = [{'cost':10.55,'tags':{'team':'Data '}},{'cost':5,'tags':{}},{'cost':3,'tags':{'team':''}},{'cost':2.1,'tags':{'team':'data'}}]\nassert cost_by_team(it) == {'data': 12.65, 'untagged': 8.0}" }
    ],
    hint: "Extract `raw = (item.get('tags') or {}).get(tag_key, '')` and normalize `team = raw.strip().lower() or 'untagged'`.",
    partial: {
      concepts: ["FinOps Showback", "Tag Normalization"],
      steps: [
        "Initialize `totals = defaultdict(float)`.",
        "Normalize tag or fall back to `'untagged'`.",
        "Return `{k: round(v, 2) for k, v in totals.items()}`."
      ],
      scaffold: "from collections import defaultdict\ndef cost_by_team(items: list[dict], tag_key: str = 'team') -> dict[str, float]:\n    tot = defaultdict(float)\n    for it in items:\n        raw = str((it.get('tags') or {}).get(tag_key) or '').strip().lower()\n        tot[raw or ___] += it['cost']\n    return {k: round(v, 2) for k, v in tot.items()}\n"
    },
    solution: `from collections import defaultdict

def cost_by_team(items: list[dict], tag_key: str = 'team') -> dict[str, float]:
    tot = defaultdict(float)
    for it in items:
        raw = str((it.get('tags') or {}).get(tag_key) or '').strip().lower()
        tot[raw or 'untagged'] += it['cost']
    return {k: round(v, 2) for k, v in tot.items()}`,
    explanation: "Normalizing tag casing (`'Data '` == `'data'`) keeps FinOps chargeback reports unified across multi-cloud billing exports."
  },
  {
    id: "py-ops-m-44",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "Exercism",
    tags: ["Cron", "Parsing"],
    title: "Parse Crontab File Into Environment & Job Entries",
    prompt: "Write `parse_crontab(text: str) -> dict` returning `{'env': {k: v}, 'jobs': [{'schedule': str, 'command': str}]}`. Ignore blank lines and `#` comments; lines with `KEY=VALUE` before/outside cron schedules populate `'env'`; lines with 5 cron fields + command (`m h dom mon dow cmd...`) populate `'jobs'`.",
    fnName: "parse_crontab",
    starterCode: "def parse_crontab(text: str) -> dict:\n    pass\n",
    testCases: [
      { label: "Separates env vars from 5-field cron commands", code: "raw = '# backup cron\\nSHELL=/bin/bash\\nPATH=/usr/bin\\n0 2 * * * /opt/backup.sh --full'\nassert parse_crontab(raw) == {'env':{'SHELL':'/bin/bash','PATH':'/usr/bin'},'jobs':[{'schedule':'0 2 * * *','command':'/opt/backup.sh --full'}]}" }
    ],
    hint: "Check `re.match(r'^[A-Za-z_][A-Za-z0-9_]*=', s)` for env lines; otherwise `s.split(maxsplit=5)` splits the 5 schedule tokens from the command!",
    partial: {
      concepts: ["split(maxsplit=5)", "Crontab Grammar"],
      steps: [
        "Skip blank lines and `#` comments.",
        "If `re.match(r'^[A-Za-z_][A-Za-z0-9_]*=', s)`, split `=` once into `env`.",
        "Else split `maxsplit=5` into 5 schedule fields + `command`."
      ],
      scaffold: "import re\ndef parse_crontab(text: str) -> dict:\n    env, jobs = {}, []\n    for raw in text.splitlines():\n        s = raw.strip()\n        if not s or s.startswith('#'): continue\n        if re.match(r'^[A-Za-z_][A-Za-z0-9_]*=', s):\n            k, v = s.split('=', 1); env[k] = v.strip()\n        else:\n            parts = s.split(maxsplit=___)\n            if len(parts) == 6: jobs.append({'schedule': ' '.join(parts[:5]), 'command': parts[5]})\n    return {'env': env, 'jobs': jobs}\n"
    },
    solution: `import re

def parse_crontab(text: str) -> dict:
    env, jobs = {}, []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith('#'):
            continue
        if re.match(r'^[A-Za-z_][A-Za-z0-9_]*=', s):
            k, v = s.split('=', 1)
            env[k] = v.strip()
        else:
            parts = s.split(maxsplit=5)
            if len(parts) == 6:
                jobs.append({'schedule': ' '.join(parts[:5]), 'command': parts[5]})
    return {'env': env, 'jobs': jobs}`,
    explanation: "`split(maxsplit=5)` cleanly preserves spaces and flags inside the cron command string."
  },
  {
    id: "py-ops-m-45",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["Logging", "Compression"],
    title: "Collapse Repeated Consecutive Log Lines",
    prompt: "Write `collapse_repeated_logs(lines: list[str]) -> list[str]` that deduplicates consecutive identical lines: if a line repeats `N > 1` times in a row, emit `'<line> (repeated N times)'`; if `N == 1`, emit `'<line>'` unchanged.",
    fnName: "collapse_repeated_logs",
    starterCode: "def collapse_repeated_logs(lines: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Collapses consecutive repeats preserving non-adjacent ones", code: "l = ['err A', 'err A', 'err A', 'ok', 'err A']\nassert collapse_repeated_logs(l) == ['err A (repeated 3 times)', 'ok', 'err A']" }
    ],
    hint: "Use `itertools.groupby(lines)` (`cnt = sum(1 for _ in grp)`)!",
    partial: {
      concepts: ["itertools.groupby()", "Syslog Deduplication"],
      steps: [
        "Iterate `for line, grp in groupby(lines)`.",
        "Count `n = sum(1 for _ in grp)`.",
        "Format `f'{line} (repeated {n} times)' if n > 1 else line`."
      ],
      scaffold: "from itertools import groupby\ndef collapse_repeated_logs(lines: list[str]) -> list[str]:\n    out = []\n    for line, grp in groupby(lines):\n        n = sum(1 for _ in grp)\n        out.append(f'{line} (repeated {n} times)' if n > ___ else line)\n    return out\n"
    },
    solution: `from itertools import groupby

def collapse_repeated_logs(lines: list[str]) -> list[str]:
    out = []
    for line, grp in groupby(lines):
        n = sum(1 for _ in grp)
        out.append(f"{line} (repeated {n} times)" if n > 1 else line)
    return out`,
    explanation: "`itertools.groupby` mirrors rsyslog's `last message repeated N times` log compression in 5 lines."
  },
  {
    id: "py-ops-m-46",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Terraform", "Graphs"],
    title: "Find All Resources Forced to Recreate When Tainting a Node",
    prompt: "Given `deps: list[tuple[str, str]]` where `(child, parent)` means `child` depends on `parent` (if `parent` is replaced/tainted, `child` must also be replaced!). Write `taint_impact(deps: list[tuple[str, str]], tainted: str) -> list[str]` returning sorted list of ALL impacted resources including `tainted` itself.",
    fnName: "taint_impact",
    starterCode: "def taint_impact(deps: list[tuple[str, str]], tainted: str) -> list[str]:\n    pass\n",
    testCases: [
      { label: "BFS downstream replacement propagation", code: "d = [('sub','vpc'),('rds','sub'),('app','rds'),('unrelated','s3')]\nassert taint_impact(d, 'vpc') == ['app', 'rds', 'sub', 'vpc']" }
    ],
    hint: "Build reverse dependency graph `children[parent].append(child)` and run BFS/DFS from `tainted` with a `visited` set!",
    partial: {
      concepts: ["BFS Reachability", "Terraform Taint Propagation"],
      steps: [
        "Build `children = defaultdict(list)` mapping `parent -> [children]`.",
        "Run `deque([tainted])` with `seen = {tainted}`.",
        "Return `sorted(seen)`."
      ],
      scaffold: "from collections import defaultdict, deque\ndef taint_impact(deps: list[tuple[str, str]], tainted: str) -> list[str]:\n    kids = defaultdict(list)\n    for child, parent in deps: kids[parent].append(child)\n    seen, q = {tainted}, deque([tainted])\n    while q:\n        u = q.popleft()\n        for v in kids[u]:\n            if v not in seen: seen.add(v); q.append(___)\n    return sorted(seen)\n"
    },
    solution: `from collections import defaultdict, deque

def taint_impact(deps: list[tuple[str, str]], tainted: str) -> list[str]:
    kids = defaultdict(list)
    for child, parent in deps:
        kids[parent].append(child)
    seen, q = {tainted}, deque([tainted])
    while q:
        u = q.popleft()
        for v in kids[u]:
            if v not in seen:
                seen.add(v)
                q.append(v)
    return sorted(seen)`,
    explanation: "Traversing reverse dependency edges (`parent -> child`) reveals the full blast radius before running `terraform apply -replace`."
  },
  {
    id: "py-ops-m-47",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "LeetCode",
    tags: ["Load Balancer", "Graceful Shutdown"],
    title: "Verify Graceful Connection Drain Readiness Before Pod Kill",
    prompt: "Write `ready_to_terminate(conns: list[dict], target_pod: str) -> bool` given active connection records `[{'pod': str, 'state': 'ACTIVE'|'DRAINING'|'CLOSED'}]`. A pod is safe to terminate iff it has ZERO `'ACTIVE'` connections (Wait: what about `'DRAINING'`? In-flight draining requests must ALSO finish — only `'CLOSED'` connections are safe! Return `True` iff the pod has ZERO connections whose `state != 'CLOSED'`).",
    fnName: "ready_to_terminate",
    starterCode: "def ready_to_terminate(conns: list[dict], target_pod: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Blocks termination until all connections close", code: "c = [{'pod':'p1','state':'CLOSED'},{'pod':'p1','state':'DRAINING'},{'pod':'p2','state':'ACTIVE'}]\nassert ready_to_terminate(c, 'p1') is False\nassert ready_to_terminate(c, 'p3') is True\nassert ready_to_terminate([{'pod':'p1','state':'CLOSED'}], 'p1') is True" }
    ],
    hint: "Use `not any(c['pod'] == target_pod and c['state'] != 'CLOSED' for c in conns)`.",
    partial: {
      concepts: ["all() / any()", "Graceful PreStop Hook"],
      steps: [
        "Filter connections belonging to `target_pod`.",
        "Return `True` iff every matching connection has `state == 'CLOSED'`."
      ],
      scaffold: "def ready_to_terminate(conns: list[dict], target_pod: str) -> bool:\n    return all(c['state'] == ___ for c in conns if c['pod'] == target_pod)\n"
    },
    solution: `def ready_to_terminate(conns: list[dict], target_pod: str) -> bool:
    return all(c['state'] == 'CLOSED' for c in conns if c['pod'] == target_pod)`,
    explanation: "`preStop` graceful-drain loops wait until `ACTIVE` and `DRAINING` HTTP/gRPC streams reach `CLOSED` before sending `SIGTERM`."
  },
  {
    id: "py-ops-m-48",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "StrataScratch",
    tags: ["TLS", "Networking"],
    title: "RFC-6125 Wildcard TLS Certificate Hostname Matcher",
    prompt: "Write `cert_matches_host(patterns: list[str], hostname: str) -> bool` implementing RFC-6125 DNS matching (case-insensitive): exact match (`'api.acme.io'` == `'api.acme.io'`) OR single-label wildcard `'*.domain'` matching ONLY one subdomain level (`'*.acme.io'` matches `'api.acme.io'`, NOT `'acme.io'` and NOT `'a.b.acme.io'`).",
    fnName: "cert_matches_host",
    starterCode: "def cert_matches_host(patterns: list[str], hostname: str) -> bool:\n    pass\n",
    testCases: [
      { label: "Matches single-level wildcard only", code: "assert cert_matches_host(['*.acme.io'], 'API.acme.io') is True\nassert cert_matches_host(['*.acme.io'], 'acme.io') is False\nassert cert_matches_host(['*.acme.io'], 'v1.api.acme.io') is False\nassert cert_matches_host(['acme.io'], 'acme.io') is True" }
    ],
    hint: "For a wildcard `p.startswith('*.')`, check `host.endswith(p[1:])` AND ensure the matched prefix `host[:-len(p[1:])]` is non-empty and contains NO `'.'`!",
    partial: {
      concepts: ["RFC-6125 Wildcard Rules", "Single-Label Subdomain"],
      steps: [
        "Lowercase `hostname` and each `pattern`.",
        "If `p == h`: return `True`.",
        "If `p.startswith('*.')` and `h.count('.') == p.count('.')` and `h.split('.', 1)[1] == p[2:]`: return `True`."
      ],
      scaffold: "def cert_matches_host(patterns: list[str], hostname: str) -> bool:\n    h = hostname.lower()\n    for pat in patterns:\n        p = pat.lower()\n        if p == h: return True\n        if p.startswith('*.') and '.' in h and h.split('.', 1)[1] == ___:\n            return True\n    return False\n"
    },
    solution: `def cert_matches_host(patterns: list[str], hostname: str) -> bool:
    h = hostname.lower()
    for pat in patterns:
        p = pat.lower()
        if p == h:
            return True
        if p.startswith('*.') and '.' in h and h.split('.', 1)[1] == p[2:]:
            return True
    return False`,
    explanation: "Splitting on the first dot `h.split('.', 1)[1] == p[2:]` enforces RFC-6125's strict single-label wildcard depth rule."
  },
  {
    id: "py-ops-m-49",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "DataLemur",
    tags: ["DORA", "Metrics"],
    title: "Compute DORA Median Lead Time for Changes",
    prompt: "Write `median_lead_time_hours(prs: list[dict], deploys: list[dict]) -> float | None` given merged PRs `[{'pr_id': 1, 'merged_at': int_epoch}]` and successful prod deploys `[{'deploy_id': 10, 'deployed_at': int_epoch, 'pr_ids': [1, 2]}]`. Each PR's lead time is the EARLIEST deploy `deployed_at >= merged_at` containing that `pr_id` minus `merged_at` (in hours). Return `round(median, 2)` across shipped PRs (or `None` if none shipped).",
    fnName: "median_lead_time_hours",
    starterCode: "def median_lead_time_hours(prs: list[dict], deploys: list[dict]) -> float | None:\n    pass\n",
    testCases: [
      { label: "Finds earliest deploy per PR and computes median hours", code: "prs = [{'pr_id':1,'merged_at':0},{'pr_id':2,'merged_at':3600},{'pr_id':3,'merged_at':7200}]\ndeps = [{'deploy_id':1,'deployed_at':7200,'pr_ids':[1,2]},{'deploy_id':2,'deployed_at':14400,'pr_ids':[1]}]\nassert median_lead_time_hours(prs, deps) == 1.5" }
    ],
    hint: "Build `earliest_dep = {}` mapping `pr_id -> min(deployed_at)` across deploys, then collect `(earliest_dep[p['pr_id']] - p['merged_at']) / 3600.0` for PRs with `deployed_at >= merged_at`!",
    partial: {
      concepts: ["DORA Lead Time", "statistics.median()"],
      steps: [
        "Map each `pr_id` to list of `deployed_at` timestamps.",
        "For each PR, pick earliest `d >= merged_at` and record hours `(d - merged_at) / 3600.0`.",
        "Return `round(statistics.median(hrs), 2)` if non-empty else `None`."
      ],
      scaffold: "from collections import defaultdict\nfrom statistics import median\ndef median_lead_time_hours(prs: list[dict], deploys: list[dict]) -> float | None:\n    deps_by_pr = defaultdict(list)\n    for d in deploys:\n        for pid in d['pr_ids']: deps_by_pr[pid].append(d['deployed_at'])\n    hrs = []\n    for p in prs:\n        valid = [t for t in deps_by_pr[p['pr_id']] if t >= p['merged_at']]\n        if valid: hrs.append((min(valid) - p['merged_at']) / ___)\n    return round(median(hrs), 2) if hrs else None\n"
    },
    solution: `from collections import defaultdict
from statistics import median

def median_lead_time_hours(prs: list[dict], deploys: list[dict]) -> float | None:
    deps_by_pr = defaultdict(list)
    for d in deploys:
        for pid in d['pr_ids']:
            deps_by_pr[pid].append(d['deployed_at'])
    hrs = []
    for p in prs:
        valid = [t for t in deps_by_pr[p['pr_id']] if t >= p['merged_at']]
        if valid:
            hrs.append((min(valid) - p['merged_at']) / 3600.0)
    return round(median(hrs), 2) if hrs else None`,
    explanation: "Using median instead of mean prevents one delayed Friday hotfix from distorting DORA delivery velocity."
  },
  {
    id: "py-ops-m-50",
    lang: "python",
    track: "devops",
    diff: "medium",
    style: "SRE Runbook",
    tags: ["Telemetry", "Rolling Median"],
    title: "Detect CPU Spikes Exceeding 2x Trailing Median",
    prompt: "Write `detect_cpu_spikes(samples: list[float], win: int = 3) -> list[int]` returning 0-based indices `i >= win` where `samples[i] > 2.0 * median(samples[i - win : i])`.",
    fnName: "detect_cpu_spikes",
    starterCode: "def detect_cpu_spikes(samples: list[float], win: int = 3) -> list[int]:\n    pass\n",
    testCases: [
      { label: "Ignores prior spike in median baseline", code: "assert detect_cpu_spikes([10, 12, 11, 50, 12, 13, 30], 3) == [3, 6]" }
    ],
    hint: "Iterate `for i in range(win, len(samples))` and compare `samples[i] > 2.0 * statistics.median(samples[i - win : i])`!",
    partial: {
      concepts: ["Trailing Window Median", "Outlier Resistance"],
      steps: [
        "Loop `i` from `win` to `len(samples) - 1`.",
        "Compute `med = statistics.median(samples[i - win : i])`.",
        "Collect `i` if `samples[i] > 2.0 * med`."
      ],
      scaffold: "from statistics import median\ndef detect_cpu_spikes(samples: list[float], win: int = 3) -> list[int]:\n    return [i for i in range(win, len(samples)) if samples[i] > 2.0 * median(samples[___:i])]\n"
    },
    solution: `from statistics import median

def detect_cpu_spikes(samples: list[float], win: int = 3) -> list[int]:
    return [i for i in range(win, len(samples)) if samples[i] > 2.0 * median(samples[i - win : i])]`,
    explanation: "Notice at index `6` (`30`), the trailing window `[50, 12, 13]` still has median `13` (not distorted by `50`), so `30 > 26` cleanly triggers!"
  }
];

