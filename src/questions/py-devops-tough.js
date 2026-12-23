module.exports = [
  {
    id: "py-ops-t-01",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "Kubernetes",
    tags: ["Kubernetes", "Scheduler"],
    title: "Kubernetes Pod Scheduler (Predicates + Balanced Scoring)",
    prompt: "Write `schedule_pods(nodes: list[dict], pods: list[dict]) -> dict[str, str | None]` scheduling pods sequentially. Each node has `{'name': str, 'cpu': float, 'mem': float, 'taints': set[str], 'zone': str}` (initially mutable free capacity `cpu, mem`). Each pod has `{'name': str, 'cpu': float, 'mem': float, 'tolerations': set[str], 'anti_affinity_app': str | None, 'app': str}`. A node is eligible iff: 1) `free_cpu >= pod.cpu` and `free_mem >= pod.mem`, 2) `node.taints <= pod.tolerations`, 3) if `pod.anti_affinity_app` is set, NO pod with `app == anti_affinity_app` is already placed in that node's `zone`. Among eligible nodes, score by lowest utilization balance `abs((rem_cpu / orig_cpu) - (rem_mem / orig_mem))`? Even cleaner: pick node maximizing `min(rem_cpu_after / orig_cpu, rem_mem_after / orig_mem)` (LeastAllocated / balanced headroom), tie-breaking by `node['name']` ASC. Update remaining capacity & zone apps on placement (or map to `None` if unschedulable).",
    fnName: "schedule_pods",
    starterCode: "def schedule_pods(nodes: list[dict], pods: list[dict]) -> dict[str, str | None]:\n    pass\n",
    testCases: [
      { label: "Enforces taints, anti-affinity, capacity, and picks max headroom", code: "ns = [{'name':'n1','cpu':4.0,'mem':8.0,'taints':set(),'zone':'z1'},{'name':'n2','cpu':4.0,'mem':8.0,'taints':{'gpu'},'zone':'z2'}]\nps = [{'name':'p1','cpu':2.0,'mem':4.0,'tolerations':{'gpu'},'anti_affinity_app':None,'app':'web'},{'name':'p2','cpu':2.0,'mem':4.0,'tolerations':{'gpu'},'anti_affinity_app':'web','app':'web'}]\nassert schedule_pods(ns, ps) == {'p1': 'n1', 'p2': 'n2'}" }
    ],
    hint: "Store working copies of `free_cpu`, `free_mem`, and `zone_apps[zone]` set; filter eligible nodes first, then pick `min(eligible, key=lambda n: (-min((n['free_cpu']-p['cpu'])/n['cpu'], (n['free_mem']-p['mem'])/n['mem']), n['name']))`.",
    partial: {
      concepts: ["K8s Predicates & Scoring", "Zone Anti-Affinity"],
      steps: [
        "Copy node state (`free_cpu`, `free_mem`) and track `zone_apps = defaultdict(set)`.",
        "Filter nodes satisfying capacity, `taints <= tolerations`, and zone anti-affinity.",
        "Pick best node by `(-headroom, name)`, deduct resources, and record app in `zone_apps[zone]`."
      ],
      scaffold: "from collections import defaultdict\ndef schedule_pods(nodes: list[dict], pods: list[dict]) -> dict[str, str | None]:\n    st = [{**n, 'fc': float(n['cpu']), 'fm': float(n['mem'])} for n in nodes]\n    zapps, res = defaultdict(set), {}\n    for p in pods:\n        cands = [n for n in st if n['fc'] >= p['cpu'] and n['fm'] >= p['mem'] and n['taints'] <= p['tolerations'] and (not p.get('anti_affinity_app') or p['anti_affinity_app'] not in zapps[n['zone']])]\n        if not cands: res[p['name']] = None; continue\n        pick = min(cands, key=lambda n: (-min((n['fc'] - p['cpu']) / n['cpu'], (n['fm'] - p['mem']) / n['mem']), n['___']))\n        pick['fc'] -= p['cpu']; pick['fm'] -= p['mem']\n        zapps[pick['zone']].add(p['app']); res[p['name']] = pick['name']\n    return res\n"
    },
    solution: `from collections import defaultdict

def schedule_pods(nodes: list[dict], pods: list[dict]) -> dict[str, str | None]:
    st = [{**n, 'fc': float(n['cpu']), 'fm': float(n['mem'])} for n in nodes]
    zapps, res = defaultdict(set), {}
    for p in pods:
        cands = [
            n for n in st
            if n['fc'] >= p['cpu'] and n['fm'] >= p['mem']
            and n['taints'] <= p['tolerations']
            and (not p.get('anti_affinity_app') or p['anti_affinity_app'] not in zapps[n['zone']])
        ]
        if not cands:
            res[p['name']] = None
            continue
        pick = min(
            cands,
            key=lambda n: (-min((n['fc'] - p['cpu']) / n['cpu'], (n['fm'] - p['mem']) / n['mem']), n['name'])
        )
        pick['fc'] -= p['cpu']
        pick['fm'] -= p['mem']
        zapps[pick['zone']].add(p['app'])
        res[p['name']] = pick['name']
    return res`,
    explanation: "Simulating kube-scheduler's Filter -> Score -> Bind pipeline prevents production scheduling deadlocks across tainted/zoned clusters."
  },
  {
    id: "py-ops-t-02",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "LeetCode",
    tags: ["Cron", "Parsing"],
    title: "Full 5-Field Cron Expression Matcher & Next-K Fire Times",
    prompt: "Write `next_cron_runs(expr: str, start_iso: str, k: int) -> list[str]` supporting standard 5-field cron `'min hour dom mon dow'` (with `'*'`, `'*/step'`, `'a-b'`, `'a-b/step'`, `'a,b,c'`!). Evaluate strictly AFTER `start_iso` (`YYYY-MM-DDTHH:MM`), checking minute-by-minute (`dom` & `dow` use standard Vixie cron: if BOTH `dom` and `dow` are restricted [neither `'*'`], match if EITHER matches; if one is `'*'`, require BOTH!). Note cron `dow`: `0` and `7` both mean Sunday (Python `.weekday()` has Monday=0..Sunday=6, so `(dt.weekday() + 1) % 7` maps Sunday->0, Mon->1..Sat->6!). Return `k` ISO strings `'%Y-%m-%dT%H:%M'`.",
    fnName: "next_cron_runs",
    starterCode: "def next_cron_runs(expr: str, start_iso: str, k: int) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Handles ranges, steps, lists, and Sunday 0/7", code: "assert next_cron_runs('*/15 9-10 * * 1-5', '2026-03-06T09:40', 3) == ['2026-03-06T09:45', '2026-03-06T10:00', '2026-03-06T10:15']\nassert next_cron_runs('0 0 1,15 * 0', '2026-03-01T00:00', 2) == ['2026-03-08T00:00', '2026-03-15T00:00']" }
    ],
    hint: "Parse each field string into a `set[int]` via `_expand_field(tok, lo, hi)` handling commas, slashes, hyphens, and `*`. Remember Vixie cron's `dom`/`dow` OR-when-both-restricted rule and map Sunday `7 -> 0`!",
    partial: {
      concepts: ["Vixie Cron Semantics", "Field Expansion Parser"],
      steps: [
        "Implement `_parse_field(field, lo, hi)` splitting on `,`, handling `/step` and `a-b` ranges.",
        "Normalize `dow` replacing `7` with `0`.",
        "Step `dt += timedelta(minutes=1)` checking minute, hour, month, and Vixie `dom`/`dow` condition until `k` matches."
      ],
      scaffold: "from datetime import datetime, timedelta\ndef _expand(tok, lo, hi):\n    res = set()\n    for part in tok.split(','):\n        rng, step = (part.split('/') + ['1'])[:2]\n        st = int(step)\n        if rng == '*': a, b = lo, hi\n        elif '-' in rng: a, b = map(int, rng.split('-'))\n        else: a, b = int(rng), (hi if '/' in part else int(rng))\n        res.update(range(a, b + 1, st))\n    return res\ndef next_cron_runs(expr: str, start_iso: str, k: int) -> list[str]:\n    f = expr.split()\n    mins, hrs, doms, mons = _expand(f[0],0,59), _expand(f[1],0,23), _expand(f[2],1,31), _expand(f[3],1,12)\n    dows = {0 if x == 7 else x for x in _expand(f[4],0,7)}\n    both = (f[2] != '*' and f[4] != '*')\n    cur = datetime.fromisoformat(start_iso) + timedelta(minutes=1)\n    out = []\n    while len(out) < k:\n        dow = (cur.weekday() + 1) % 7\n        day_ok = (cur.day in doms or dow in dows) if both else (cur.day in doms and dow in ___)\n        if cur.minute in mins and cur.hour in hrs and cur.month in mons and day_ok:\n            out.append(cur.strftime('%Y-%m-%dT%H:%M'))\n        cur += timedelta(minutes=1)\n    return out\n"
    },
    solution: `from datetime import datetime, timedelta

def _expand(tok: str, lo: int, hi: int) -> set[int]:
    res = set()
    for part in tok.split(','):
        if '/' in part:
            rng, st_s = part.split('/', 1)
            st = int(st_s)
        else:
            rng, st = part, 1
        if rng == '*':
            a, b = lo, hi
        elif '-' in rng:
            a, b = map(int, rng.split('-', 1))
        elif '/' in part:
            a, b = int(rng), hi
        else:
            a = b = int(rng)
        res.update(range(a, b + 1, st))
    return res

def next_cron_runs(expr: str, start_iso: str, k: int) -> list[str]:
    f = expr.split()
    mins, hrs, doms, mons = _expand(f[0], 0, 59), _expand(f[1], 0, 23), _expand(f[2], 1, 31), _expand(f[3], 1, 12)
    dows = {0 if x == 7 else x for x in _expand(f[4], 0, 7)}
    both_restricted = (f[2] != '*' and f[4] != '*')
    cur = datetime.fromisoformat(start_iso) + timedelta(minutes=1)
    out = []
    while len(out) < k:
        dow = (cur.weekday() + 1) % 7
        day_ok = (cur.day in doms or dow in dows) if both_restricted else (cur.day in doms and dow in dows)
        if cur.minute in mins and cur.hour in hrs and cur.month in mons and day_ok:
            out.append(cur.strftime('%Y-%m-%dT%H:%M'))
        cur += timedelta(minutes=1)
    return out`,
    explanation: "Accurately implementing Vixie cron's `DOM or DOW` rule when both fields are non-wildcard prevents classic scheduling surprises."
  },
  {
    id: "py-ops-t-03",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "SRE Runbook",
    tags: ["Networking", "Trie / LPM"],
    title: "IPv4 Longest-Prefix-Match (LPM) Binary Trie Router",
    prompt: "Implement `LPMRouter` with `.add_route(cidr: str, next_hop: str)` and `.lookup(ip: str) -> str | None` using a 32-bit binary prefix Trie so lookups run in O(32) = O(1) independent of routing table size!",
    fnName: "LPMRouter",
    starterCode: "class LPMRouter:\n    def __init__(self):\n        pass\n\n    def add_route(self, cidr: str, next_hop: str) -> None:\n        pass\n\n    def lookup(self, ip: str) -> str | None:\n        pass\n",
    testCases: [
      { label: "Matches most specific prefix route in O(32)", code: "r = LPMRouter()\nr.add_route('0.0.0.0/0', 'igw')\nr.add_route('10.0.0.0/8', 'tgw')\nr.add_route('10.1.2.0/24', 'local-nat')\nassert r.lookup('10.1.2.55') == 'local-nat'\nassert r.lookup('10.9.0.1') == 'tgw'\nassert r.lookup('8.8.8.8') == 'igw'" }
    ],
    hint: "Convert `net = ipaddress.IPv4Network(cidr, strict=False)` to 32-bit integer `int(net.network_address)` and walk bits `31` down to `32 - net.prefixlen` storing `hop` at the terminal Trie node!",
    partial: {
      concepts: ["Binary Prefix Trie", "Longest Prefix Match"],
      steps: [
        "Represent Trie node as `[child0, child1, hop_or_None]`.",
        "In `add_route`: walk `net.prefixlen` MSB bits of `int(net.network_address)` and attach `next_hop`.",
        "In `lookup`: walk all 32 bits of `int(IPv4Address(ip))`, updating `best` whenever a node carries a route."
      ],
      scaffold: "import ipaddress\nclass LPMRouter:\n    def __init__(self):\n        self.root = [None, None, None]\n    def add_route(self, cidr: str, next_hop: str) -> None:\n        net = ipaddress.IPv4Network(cidr, strict=False)\n        val, node = int(net.network_address), self.root\n        for shift in range(31, 31 - net.prefixlen, -1):\n            b = (val >> shift) & 1\n            if node[b] is None: node[b] = [None, None, None]\n            node = node[b]\n        node[2] = next_hop\n    def lookup(self, ip: str) -> str | None:\n        val, node, best = int(ipaddress.IPv4Address(ip)), self.root, self.root[2]\n        for shift in range(31, -1, -1):\n            b = (val >> shift) & 1\n            if node[b] is None: break\n            node = node[b]\n            if node[2] is not None: best = ___\n        return best\n"
    },
    solution: `import ipaddress

class LPMRouter:
    def __init__(self):
        self.root = [None, None, None]

    def add_route(self, cidr: str, next_hop: str) -> None:
        net = ipaddress.IPv4Network(cidr, strict=False)
        val, node = int(net.network_address), self.root
        for shift in range(31, 31 - net.prefixlen, -1):
            b = (val >> shift) & 1
            if node[b] is None:
                node[b] = [None, None, None]
            node = node[b]
        node[2] = next_hop

    def lookup(self, ip: str) -> str | None:
        val, node, best = int(ipaddress.IPv4Address(ip)), self.root, self.root[2]
        for shift in range(31, -1, -1):
            b = (val >> shift) & 1
            if node[b] is None:
                break
            node = node[b]
            if node[2] is not None:
                best = node[2]
        return best`,
    explanation: "Tracking `best` while descending the bit-trie resolves default `/0`, `/8`, and `/24` routes in <= 32 bit checks."
  },
  {
    id: "py-ops-t-04",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Firewall", "CIDR"],
    title: "Detect Shadowed Firewall Rules Across CIDR & Port Ranges",
    prompt: "Firewall rules `[{'id': str, 'src_cidr': str, 'port_range': tuple[int, int]}]` evaluate in list order. A later rule `r2` is SHADOWED if an earlier rule `r1` covers `r2`'s entire CIDR (`net2.subnet_of(net1)`) AND `r2`'s port range (`r1.p_lo <= r2.p_lo and r2.p_hi <= r1.p_hi`). Write `find_shadowed_rules(rules: list[dict]) -> list[str]` returning shadowed rule IDs in order.",
    fnName: "find_shadowed_rules",
    starterCode: "def find_shadowed_rules(rules: list[dict]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Detects CIDR + port range subsumption", code: "rs = [{'id':'r1','src_cidr':'10.0.0.0/8','port_range':(1,65535)},{'id':'r2','src_cidr':'10.1.0.0/16','port_range':(443,443)},{'id':'r3','src_cidr':'192.168.1.0/24','port_range':(80,443)},{'id':'r4','src_cidr':'192.168.1.0/24','port_range':(22,80)}]\nassert find_shadowed_rules(rs) == ['r2']" }
    ],
    hint: "Pre-parse `ipaddress.IPv4Network(r['src_cidr'], strict=False)` and check `net2.subnet_of(net1)` alongside port interval inclusion!",
    partial: {
      concepts: ["IPv4Network.subnet_of()", "Rule Subsumption"],
      steps: [
        "Parse `(id, net, lo, hi)` for each rule.",
        "For index `j`, check all `i < j`: if `net_j.subnet_of(net_i) and lo_i <= lo_j and hi_j <= hi_i`, rule `j` is shadowed."
      ],
      scaffold: "import ipaddress\ndef find_shadowed_rules(rules: list[dict]) -> list[str]:\n    parsed = [(r['id'], ipaddress.IPv4Network(r['src_cidr'], strict=False), r['port_range'][0], r['port_range'][1]) for r in rules]\n    shadowed = []\n    for j, (rid, net2, lo2, hi2) in enumerate(parsed):\n        if any(net2.subnet_of(net1) and lo1 <= lo2 and hi2 <= ___ for _, net1, lo1, hi1 in parsed[:j]):\n            shadowed.append(rid)\n    return shadowed\n"
    },
    solution: `import ipaddress

def find_shadowed_rules(rules: list[dict]) -> list[str]:
    parsed = [
        (r['id'], ipaddress.IPv4Network(r['src_cidr'], strict=False), r['port_range'][0], r['port_range'][1])
        for r in rules
    ]
    shadowed = []
    for j, (rid, net2, lo2, hi2) in enumerate(parsed):
        if any(net2.subnet_of(net1) and lo1 <= lo2 and hi2 <= hi1 for _, net1, lo1, hi1 in parsed[:j]):
            shadowed.append(rid)
    return shadowed`,
    explanation: "`subnet_of()` + port-range containment catches shadowed ACL rules that can never be reached."
  },
  {
    id: "py-ops-t-05",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "DataLemur",
    tags: ["Distributed Systems", "Fencing Tokens"],
    title: "Distributed Lock & Fencing Token Lease Manager",
    prompt: "Implement `LeaseManager` supporting: `.acquire(resource: str, owner: str, now: int, ttl: int) -> int | None` (grants lock if unlocked or expired `now >= expires_at`, incrementing monotonic global `token` starting at 1 and setting `expires_at = now + ttl`, else returns `None`), `.renew(resource: str, owner: str, token: int, now: int, ttl: int) -> bool` (extends `expires_at = now + ttl` iff currently held by `(owner, token)` and `now < expires_at`), and `.validate_write(resource: str, token: int) -> bool` (returns `True` iff `token >= last_fencing_token_issued_for_resource`? Even better: in Kleppmann's fencing tokens, storage accepts writes iff `token == current_highest_token` OR `token > last_accepted_token` — wait: let's define `is_valid_token(resource, token)`: `True` iff `resource` has a current active lease AND `token == active_token` AND `now < expires_at` -> let's pass `now` to `validate_write(resource, token, now)` AND check `token == active_token and now < expires_at`!).",
    fnName: "LeaseManager",
    starterCode: "class LeaseManager:\n    def __init__(self):\n        pass\n\n    def acquire(self, resource: str, owner: str, now: int, ttl: int) -> int | None:\n        pass\n\n    def renew(self, resource: str, owner: str, token: int, now: int, ttl: int) -> bool:\n        pass\n\n    def validate_write(self, resource: str, token: int, now: int) -> bool:\n        pass\n",
    testCases: [
      { label: "Handles lease acquisition, expiry takeover, and stale fencing token rejection", code: "lm = LeaseManager()\nt1 = lm.acquire('db', 'n1', 0, 10)\nassert t1 == 1 and lm.acquire('db', 'n2', 5, 10) is None\nassert lm.renew('db', 'n1', t1, 8, 10) is True\nassert lm.validate_write('db', t1, 12) is True\nt2 = lm.acquire('db', 'n2', 20, 10)\nassert t2 == 2 and lm.validate_write('db', t1, 21) is False and lm.validate_write('db', t2, 21) is True" }
    ],
    hint: "Store `self.leases[resource] = (owner, token, expires_at)` and monotonic `self.seq = 0`.",
    partial: {
      concepts: ["Distributed Leases", "Fencing Tokens"],
      steps: [
        "Keep `self.seq = 0` and `self.leases = {}`.",
        "In `acquire`: check if `resource not in leases or now >= leases[resource][2]`; increment `seq` and store `(owner, seq, now + ttl)`.",
        "In `renew` & `validate_write`: verify active lease (`now < exp`) and matching token."
      ],
      scaffold: "class LeaseManager:\n    def __init__(self):\n        self.seq, self.leases = 0, {}\n    def acquire(self, resource: str, owner: str, now: int, ttl: int) -> int | None:\n        cur = self.leases.get(resource)\n        if cur and now < cur[2]: return None\n        self.seq += 1\n        self.leases[resource] = (owner, self.seq, now + ttl)\n        return self.seq\n    def renew(self, resource: str, owner: str, token: int, now: int, ttl: int) -> bool:\n        cur = self.leases.get(resource)\n        if not cur or cur[0] != owner or cur[1] != token or now >= cur[2]: return False\n        self.leases[resource] = (owner, token, now + ___)\n        return True\n    def validate_write(self, resource: str, token: int, now: int) -> bool:\n        cur = self.leases.get(resource)\n        return bool(cur and cur[1] == token and now < cur[2])\n"
    },
    solution: `class LeaseManager:
    def __init__(self):
        self.seq, self.leases = 0, {}

    def acquire(self, resource: str, owner: str, now: int, ttl: int) -> int | None:
        cur = self.leases.get(resource)
        if cur and now < cur[2]:
            return None
        self.seq += 1
        self.leases[resource] = (owner, self.seq, now + ttl)
        return self.seq

    def renew(self, resource: str, owner: str, token: int, now: int, ttl: int) -> bool:
        cur = self.leases.get(resource)
        if not cur or cur[0] != owner or cur[1] != token or now >= cur[2]:
            return False
        self.leases[resource] = (owner, token, now + ttl)
        return True

    def validate_write(self, resource: str, token: int, now: int) -> bool:
        cur = self.leases.get(resource)
        return bool(cur and cur[1] == token and now < cur[2])`,
    explanation: "Monotonic fencing tokens prevent stale paused GC/network-partitioned lock holders from corrupting shared state after lease expiration."
  },
  {
    id: "py-ops-t-06",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "SRE Runbook",
    tags: ["Cascade Failure", "Simulation"],
    title: "Cascading Overload Failure Simulator Across Backend Pool",
    prompt: "A cluster has `nodes = [{'id': 'n1', 'cap': 100, 'load': 60}, ...]` in ring order. Initially `failed_id` crashes and its load is redistributed EVENLY (`floor` + `rem`? Let's make floating/int exact: divide equally among ALL remaining alive nodes? Wait: let's make it crisp! When node `u` crashes, its `load` splits evenly (`load / alive_count`) across all currently alive nodes! Any alive node whose `new_load > cap` ALSO crashes in the next cascade wave! Loop until either no new node exceeds `cap` or all nodes crash. Write `cascade_survivors(nodes: list[dict], failed_id: str) -> list[str]` returning sorted surviving node IDs).",
    fnName: "cascade_survivors",
    starterCode: "def cascade_survivors(nodes: list[dict], failed_id: str) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Simulates multi-wave cascading overload", code: "ns = [{'id':'n1','cap':100,'load':90},{'id':'n2','cap':100,'load':75},{'id':'n3','cap':250,'load':50}]\nassert cascade_survivors(ns, 'n1') == ['n3']" }
    ],
    hint: "Simulate wave-by-wave: `n1` (`load=90`) fails -> 2 alive nodes (`n2`, `n3`) each get `+45`: `n2` hits `120 > 100` (fails!), `n3` hits `95 <= 250`. Next wave: `n2` sheds `120` onto `n3` (`95 + 120 = 215 <= 250`), stabilizing at `['n3']`!",
    partial: {
      concepts: ["Fixed-Point Overload Cascade", "SRE Chaos Simulation"],
      steps: [
        "Initialize `alive = {n['id']: [n['cap'], float(n['load'])] for n in nodes}`.",
        "Start `failing = [failed_id]`.",
        "While `failing` and `alive` non-empty: sum `shed = sum(alive.pop(f)[1] for f in failing)`, add `shed / len(alive)` to every alive node, and set `failing = [k for k, (c, l) in alive.items() if l > c]`."
      ],
      scaffold: "def cascade_survivors(nodes: list[dict], failed_id: str) -> list[str]:\n    alive = {n['id']: [float(n['cap']), float(n['load'])] for n in nodes}\n    failing = [failed_id] if failed_id in alive else []\n    while failing:\n        shed = sum(alive.pop(f)[1] for f in failing)\n        if not alive: break\n        extra = shed / len(alive)\n        for st in alive.values(): st[1] += extra\n        failing = [k for k, (c, l) in alive.items() if l > ___]\n    return sorted(alive)\n"
    },
    solution: `def cascade_survivors(nodes: list[dict], failed_id: str) -> list[str]:
    alive = {n['id']: [float(n['cap']), float(n['load'])] for n in nodes}
    failing = [failed_id] if failed_id in alive else []
    while failing:
        shed = sum(alive.pop(f)[1] for f in failing)
        if not alive:
            break
        extra = shed / len(alive)
        for st in alive.values():
            st[1] += extra
        failing = [k for k, (c, l) in alive.items() if l > c]
    return sorted(alive)`,
    explanation: "Notice why N-1 capacity planning prevents domino cascading outages when one backend zone drops."
  },
  {
    id: "py-ops-t-07",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "LeetCode",
    tags: ["Graphs", "SPOF / Tarjan"],
    title: "Find Single-Point-of-Failure Nodes in Network Topology (Articulation Points)",
    prompt: "Given an undirected network graph `nodes: list[str]` and `links: list[tuple[str, str]]`, write `find_spof_nodes(nodes: list[str], links: list[tuple[str, str]]) -> list[str]` returning sorted articulation points (nodes whose removal splits a connected component into 2+ components).",
    fnName: "find_spof_nodes",
    starterCode: "def find_spof_nodes(nodes: list[str], links: list[tuple[str, str]]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Tarjan articulation points on mesh + bridge topology", code: "ns = ['a','b','c','d','e']\nes = [('a','b'),('b','c'),('c','a'),('c','d'),('d','e')]\nassert find_spof_nodes(ns, es) == ['c', 'd']" }
    ],
    hint: "Implement Tarjan's DFS tracking `disc[u]` and `low[u]`! Root `u` is an articulation point iff `children >= 2`; non-root `u` is one iff any neighbor `v` has `low[v] >= disc[u]`!",
    partial: {
      concepts: ["Tarjan's Articulation Points", "Network Resilience"],
      steps: [
        "Build undirected adjacency list.",
        "Run DFS tracking `disc`, `low`, `parent`, and root child count.",
        "Add `u` to `ap` if root with `children > 1`, or non-root with child `v` having `low[v] >= disc[u]`."
      ],
      scaffold: "from collections import defaultdict\ndef find_spof_nodes(nodes: list[str], links: list[tuple[str, str]]) -> list[str]:\n    adj = defaultdict(set)\n    for u, v in links:\n        if u != v: adj[u].add(v); adj[v].add(u)\n    disc, low, ap, t = {}, {}, set(), [0]\n    def dfs(u, par):\n        disc[u] = low[u] = t[0]; t[0] += 1; kids = 0\n        for v in adj[u]:\n            if v == par: continue\n            if v not in disc:\n                kids += 1; dfs(v, u); low[u] = min(low[u], low[v])\n                if (par is None and kids > 1) or (par is not None and low[v] >= ___): ap.add(u)\n            else: low[u] = min(low[u], disc[v])\n    for n in nodes:\n        if n not in disc: dfs(n, None)\n    return sorted(ap)\n"
    },
    solution: `from collections import defaultdict

def find_spof_nodes(nodes: list[str], links: list[tuple[str, str]]) -> list[str]:
    adj = defaultdict(set)
    for u, v in links:
        if u != v:
            adj[u].add(v)
            adj[v].add(u)
    disc, low, ap, t = {}, {}, set(), [0]
    def dfs(u, par):
        disc[u] = low[u] = t[0]
        t[0] += 1
        kids = 0
        for v in adj[u]:
            if v == par:
                continue
            if v not in disc:
                kids += 1
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if (par is None and kids > 1) or (par is not None and low[v] >= disc[u]):
                    ap.add(u)
            else:
                low[u] = min(low[u], disc[v])
    for n in nodes:
        if n not in disc:
            dfs(n, None)
    return sorted(ap)`,
    explanation: "Tarjan's linear-time DFS finds critical router/switch/AZ choke points where redundant links are missing."
  },
  {
    id: "py-ops-t-08",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "StrataScratch",
    tags: ["RBAC", "Security"],
    title: "Hierarchical RBAC Policy Graph Solver With Inherited Roles & Denies",
    prompt: "Roles inherit permissions (`role_inherits = {'admin': ['editor'], 'editor': ['viewer']}`). Given `user_roles: dict[str, list[str]]`, `role_inherits: dict[str, list[str]]`, and `role_rules: dict[str, list[tuple[str, str]]]` (`(resource, 'ALLOW'|'DENY')`), write `effective_access(user: str, user_roles: dict, role_inherits: dict, role_rules: dict) -> list[str]` returning sorted resources effectively `'ALLOW'`ed for `user` across ALL direct + transitively inherited roles (explicit `'DENY'` overrides `'ALLOW'`).",
    fnName: "effective_access",
    starterCode: "def effective_access(user: str, user_roles: dict, role_inherits: dict, role_rules: dict) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Resolves transitive inheritance and explicit denies", code: "ur = {'alice':['admin','contractor']}\nri = {'admin':['editor'],'editor':['viewer']}\nrr = {'viewer':[('logs','ALLOW')],'editor':[('db','ALLOW')],'contractor':[('db','DENY')]}\nassert effective_access('alice', ur, ri, rr) == ['logs']" }
    ],
    hint: "BFS from `user_roles.get(user, [])` across `role_inherits` to collect all effective roles, then accumulate `allows` and `denies` sets and return `sorted(allows - denies)`!",
    partial: {
      concepts: ["Transitive Role Graph BFS", "Deny-Overrides-Allow"],
      steps: [
        "BFS across `role_inherits` starting from `user_roles.get(user, [])`.",
        "Collect `allows` and `denies` sets from `role_rules` across all reachable roles.",
        "Return `sorted(allows - denies)`."
      ],
      scaffold: "from collections import deque\ndef effective_access(user: str, user_roles: dict, role_inherits: dict, role_rules: dict) -> list[str]:\n    roles, q = set(user_roles.get(user, [])), deque(user_roles.get(user, []))\n    while q:\n        r = q.popleft()\n        for sub in role_inherits.get(r, []):\n            if sub not in roles: roles.add(sub); q.append(sub)\n    allow, deny = set(), set()\n    for r in roles:\n        for res, eff in role_rules.get(r, []):\n            if eff == 'ALLOW': allow.add(res)\n            elif eff == 'DENY': deny.add(res)\n    return sorted(allow - ___)\n"
    },
    solution: `from collections import deque

def effective_access(user: str, user_roles: dict, role_inherits: dict, role_rules: dict) -> list[str]:
    roles, q = set(user_roles.get(user, [])), deque(user_roles.get(user, []))
    while q:
        r = q.popleft()
        for sub in role_inherits.get(r, []):
            if sub not in roles:
                roles.add(sub)
                q.append(sub)
    allow, deny = set(), set()
    for r in roles:
        for res, eff in role_rules.get(r, []):
            if eff == 'ALLOW':
                allow.add(res)
            elif eff == 'DENY':
                deny.add(res)
    return sorted(allow - deny)`,
    explanation: "Traversing role inheritance with `allow - deny` makes multi-team cloud permission audits crystal clear."
  },
  {
    id: "py-ops-t-09",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "DataLemur",
    tags: ["Tracing", "Critical Path"],
    title: "Distributed Trace Critical-Path Latency Span Chain",
    prompt: "In a distributed trace tree `spans = [{'id': 's1', 'parent': None, 'start': 0, 'end': 100}, ...]` where child spans may execute asynchronously/in parallel inside their parent's interval, write `trace_critical_chain(spans: list[dict]) -> list[str]` returning the path of span IDs from root to the leaf/node contributing the maximum `end` timestamp (`end` of trace): at each node, follow the child (or terminate if no child reaches its end) with maximum `end` (breaking ties by `id` ASC).",
    fnName: "trace_critical_chain",
    starterCode: "def trace_critical_chain(spans: list[dict]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Follows bottleneck async branch to trace end", code: "sp = [{'id':'gw','parent':None,'start':0,'end':100},{'id':'auth','parent':'gw','start':5,'end':25},{'id':'orders','parent':'gw','start':10,'end':95},{'id':'pg','parent':'orders','start':20,'end':90}]\nassert trace_critical_chain(sp) == ['gw', 'orders', 'pg']" }
    ],
    hint: "Build `children[parent]` and find `root` (`parent is None`); step down picking `min(kids, key=lambda c: (-c['end'], c['id']))` while children exist!",
    partial: {
      concepts: ["OpenTelemetry Critical Path", "Tree Traversal"],
      steps: [
        "Find root (`parent is None`) and group children by `parent`.",
        "Start `path = [root['id']]`, `cur = root`.",
        "While `children[cur['id']]` is non-empty, step to child with max `end` (tie-break `id` ASC)."
      ],
      scaffold: "from collections import defaultdict\ndef trace_critical_chain(spans: list[dict]) -> list[str]:\n    if not spans: return []\n    kids = defaultdict(list)\n    root = None\n    for s in spans:\n        if s['parent'] is None: root = s\n        else: kids[s['parent']].append(s)\n    path, cur = [root['id']], root\n    while kids[cur['id']]:\n        cur = min(kids[cur['id']], key=lambda c: (-c['end'], c['___']))\n        path.append(cur['id'])\n    return path\n"
    },
    solution: `from collections import defaultdict

def trace_critical_chain(spans: list[dict]) -> list[str]:
    if not spans:
        return []
    kids = defaultdict(list)
    root = None
    for s in spans:
        if s['parent'] is None:
            root = s
        else:
            kids[s['parent']].append(s)
    path, cur = [root['id']], root
    while kids[cur['id']]:
        cur = min(kids[cur['id']], key=lambda c: (-c['end'], c['id']))
        path.append(cur['id'])
    return path`,
    explanation: "Critical-path tracing identifies the exact slow downstream RPC chain dictating end-to-end user latency."
  },
  {
    id: "py-ops-t-10",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "LeetCode",
    tags: ["Concurrency", "Load Shedding"],
    title: "Adaptive Deadline-Aware Priority Request Scheduler",
    prompt: "An overloaded service holds queued requests in a bounded priority queue. Given requests `[(arrival_ms, priority, deadline_ms, exec_ms, req_id)]` (smaller `priority` integer = higher priority!) and 1 worker thread: write `process_requests(reqs: list[tuple]) -> tuple[list[str], list[str]]` returning `(completed_ids, sorted_shed_ids)`. Jump `now` across arrivals & task completions: whenever worker is free at `now`, pick highest priority (`(priority, arrival_ms, req_id)`) queued request; if `now + exec_ms > deadline_ms`, discard into `shed` and pick next, else execute advancing `now += exec_ms`.",
    fnName: "process_requests",
    starterCode: "def process_requests(reqs: list[tuple]) -> tuple[list[str], list[str]]:\n    pass\n",
    testCases: [
      { label: "Prioritizes urgent work and sheds expired deadlines", code: "r = [(0, 2, 20, 10, 'low'), (1, 1, 20, 8, 'high'), (2, 3, 12, 5, 'drop')]\ncomp, shed = process_requests(r)\nassert comp == ['low', 'high'] and shed == ['drop']" }
    ],
    hint: "Sort incoming requests by `arrival_ms`, keep a min-heap `pq` keyed by `(priority, arrival_ms, req_id, deadline_ms, exec_ms)`. When worker is idle and `pq` empty, fast-forward `now = next_arrival`; enqueue all arrivals `<= now`; pop `pq` dropping expired items until finding one fitting `now + exec_ms <= deadline_ms`!",
    partial: {
      concepts: ["Priority Load Shedding", "Event-Driven Worker Loop"],
      steps: [
        "Sort `reqs` by `arrival_ms` with cursor `i = 0`, `now = 0`, min-heap `pq = []`.",
        "Push all arrivals with `arr <= now`; if `pq` empty, advance `now = reqs[i][0]` and push.",
        "Pop best item: if `now + exec > deadline` record in `shed`; else advance `now += exec` and record in `completed`."
      ],
      scaffold: "import heapq\ndef process_requests(reqs: list[tuple]) -> tuple[list[str], list[str]]:\n    sr = sorted(reqs, key=lambda x: x[0])\n    i, n, now, pq, comp, shed = 0, len(sr), 0, [], [], []\n    while i < n or pq:\n        if not pq and i < n and sr[i][0] > now: now = sr[i][0]\n        while i < n and sr[i][0] <= now:\n            arr, pri, dl, ex, rid = sr[i]\n            heapq.heappush(pq, (pri, arr, rid, dl, ex)); i += 1\n        pri, arr, rid, dl, ex = heapq.heappop(pq)\n        if now + ex > ___: shed.append(rid)\n        else: comp.append(rid); now += ex\n    return comp, sorted(shed)\n"
    },
    solution: `import heapq

def process_requests(reqs: list[tuple]) -> tuple[list[str], list[str]]:
    sr = sorted(reqs, key=lambda x: x[0])
    i, n, now, pq, comp, shed = 0, len(sr), 0, [], [], []
    while i < n or pq:
        if not pq and i < n and sr[i][0] > now:
            now = sr[i][0]
        while i < n and sr[i][0] <= now:
            arr, pri, dl, ex, rid = sr[i]
            heapq.heappush(pq, (pri, arr, rid, dl, ex))
            i += 1
        pri, arr, rid, dl, ex = heapq.heappop(pq)
        if now + ex > dl:
            shed.append(rid)
        else:
            comp.append(rid)
            now += ex
    return comp, sorted(shed)`,
    explanation: "Deadline-aware load shedding drops doomed requests before burning CPU, protecting tail latency for viable high-priority traffic."
  },
  {
    id: "py-ops-t-11",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "SRE Runbook",
    tags: ["Kubernetes", "Scheduling"],
    title: "Kubernetes TopologySpreadConstraints MaxSkew Validator",
    prompt: "Verify whether existing pod placements `zone_counts: dict[str, int]` across cluster zones satisfy `maxSkew` (`max(zone_counts.values()) - min(zone_counts.values()) <= max_skew`). Write `place_with_skew(zone_counts: dict[str, int], new_pods: int, max_skew: int) -> dict[str, int] | None` that greedily places `new_pods` one-by-one into the zone with the lowest current count (tie-breaking alphabetically) and returns final counts iff final spread satisfies `<= max_skew`, else `None`.",
    fnName: "place_with_skew",
    starterCode: "def place_with_skew(zone_counts: dict[str, int], new_pods: int, max_skew: int) -> dict[str, int] | None:\n    pass\n",
    testCases: [
      { label: "Balances pods across zones and checks skew", code: "assert place_with_skew({'z1': 3, 'z2': 0, 'z3': 0}, 3, 1) is None\nassert place_with_skew({'z1': 3, 'z2': 0, 'z3': 0}, 4, 1) == {'z1': 3, 'z2': 2, 'z3': 2}" }
    ],
    hint: "Use a min-heap `(count, zone_name)` over `zone_counts`, popping & incrementing `new_pods` times, then compare `max(cnts) - min(cnts) <= max_skew`!",
    partial: {
      concepts: ["K8s TopologySpreadConstraints", "Min-Heap Balancing"],
      steps: [
        "Copy `counts = dict(zone_counts)` and build heap `[(c, z)]`.",
        "Repeat `new_pods` times: pop `(c, z)`, push `(c + 1, z)`, update `counts[z]`.",
        "Return `counts` iff `max(counts.values()) - min(counts.values()) <= max_skew`."
      ],
      scaffold: "import heapq\ndef place_with_skew(zone_counts: dict[str, int], new_pods: int, max_skew: int) -> dict[str, int] | None:\n    if not zone_counts: return None\n    cnt = dict(zone_counts)\n    h = [(c, z) for z, c in cnt.items()]\n    heapq.heapify(h)\n    for _ in range(new_pods):\n        c, z = heapq.heappop(h)\n        cnt[z] = c + 1\n        heapq.heappush(h, (c + 1, z))\n    return cnt if max(cnt.values()) - min(cnt.values()) <= ___ else None\n"
    },
    solution: `import heapq

def place_with_skew(zone_counts: dict[str, int], new_pods: int, max_skew: int) -> dict[str, int] | None:
    if not zone_counts:
        return None
    cnt = dict(zone_counts)
    h = [(c, z) for z, c in cnt.items()]
    heapq.heapify(h)
    for _ in range(new_pods):
        c, z = heapq.heappop(h)
        cnt[z] = c + 1
        heapq.heappush(h, (c + 1, z))
    return cnt if max(cnt.values()) - min(cnt.values()) <= max_skew else None`,
    explanation: "Scaling into underrepresented AZs heals zone skew after single-AZ disruptions."
  },
  {
    id: "py-ops-t-12",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Security", "SBOM"],
    title: "SBOM Transitive Vulnerability Reachability Analyzer",
    prompt: "Given package dependency graph `deps = {'app': ['web==1.0'], 'web==1.0': ['ssl==1.0', 'json==2.0']}` and vulnerable package set `cves = {'ssl==1.0': 'CVE-2026-111'}`, write `find_reachable_cves(roots: list[str], deps: dict[str, list[str]], cves: dict[str, str]) -> dict[str, list[str]]` returning `{root_app: sorted_unique_cves}` ONLY for root apps that transitively reach at least one CVE (handle cycles safely!).",
    fnName: "find_reachable_cves",
    starterCode: "def find_reachable_cves(roots: list[str], deps: dict[str, list[str]], cves: dict[str, str]) -> dict[str, list[str]]:\n    pass\n",
    testCases: [
      { label: "Detects transitive CVEs safely on cyclic graphs", code: "d = {'app1':['a','b'],'b':['c'],'c':['b','ssl'],'app2':['ok']}\ncves = {'ssl':'CVE-1','unused':'CVE-2'}\nassert find_reachable_cves(['app1','app2'], d, cves) == {'app1': ['CVE-1']}" }
    ],
    hint: "Run cycle-safe BFS/DFS per root app tracking visited nodes; collect `cves[pkg]` whenever `pkg in cves`.",
    partial: {
      concepts: ["SBOM Dependency Traversal", "Cycle-Safe BFS"],
      steps: [
        "For each `root`: run BFS with `seen = {root}`.",
        "If `node in cves`, add `cves[node]` to `found`.",
        "Store `out[root] = sorted(found)` iff `found` is non-empty."
      ],
      scaffold: "from collections import deque\ndef find_reachable_cves(roots: list[str], deps: dict[str, list[str]], cves: dict[str, str]) -> dict[str, list[str]]:\n    out = {}\n    for root in roots:\n        seen, q, found = {root}, deque([root]), set()\n        while q:\n            u = q.popleft()\n            if u in cves: found.add(cves[u])\n            for v in deps.get(u, []):\n                if v not in seen: seen.add(v); q.append(___)\n        if found: out[root] = sorted(found)\n    return out\n"
    },
    solution: `from collections import deque

def find_reachable_cves(roots: list[str], deps: dict[str, list[str]], cves: dict[str, str]) -> dict[str, list[str]]:
    out = {}
    for root in roots:
        seen, q, found = {root}, deque([root]), set()
        while q:
            u = q.popleft()
            if u in cves:
                found.add(cves[u])
            for v in deps.get(u, []):
                if v not in seen:
                    seen.add(v)
                    q.append(v)
        if found:
            out[root] = sorted(found)
    return out`,
    explanation: "Reachability-based SBOM scanning ignores unreferenced CVEs while mapping deep transitive risks directly to owning services."
  },
  {
    id: "py-ops-t-13",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "DataLemur",
    tags: ["Containers", "Garbage Collection"],
    title: "Container Registry Mark-and-Sweep Blob Garbage Collector",
    prompt: "Registry stores `tags = {'api:v1': 'm1', 'api:v2': 'm2'}`, manifest-to-layer edges `manifests = {'m1': ['b1', 'b2'], 'm2': ['b2', 'b3'], 'm_old': ['b1', 'b4']}`, and all stored blobs `all_blobs = {'b1': 100, 'b2': 200, 'b3': 150, 'b4': 500}`. Write `gc_registry(tags: dict, manifests: dict, all_blobs: dict[str, int]) -> dict` returning `{'reclaimable_blobs': sorted_ids, 'reclaimable_mb': int}` for blobs NOT reachable from any live tag.",
    fnName: "gc_registry",
    starterCode: "def gc_registry(tags: dict, manifests: dict, all_blobs: dict[str, int]) -> dict:\n    pass\n",
    testCases: [
      { label: "Finds unreachable blobs from untagged manifests", code: "t = {'api:v1':'m1','api:v2':'m2'}\nm = {'m1':['b1','b2'],'m2':['b2','b3'],'m_old':['b1','b4']}\nb = {'b1':100,'b2':200,'b3':150,'b4':500}\nassert gc_registry(t, m, b) == {'reclaimable_blobs': ['b4'], 'reclaimable_mb': 500}" }
    ],
    hint: "Mark phase: union all blobs referenced by `manifests.get(manifest_id, [])` across `tags.values()`; Sweep phase: subtract `marked` from `all_blobs.keys()`!",
    partial: {
      concepts: ["Mark-and-Sweep GC", "OCI Registry Storage"],
      steps: [
        "Build `live = {blob for mid in tags.values() for blob in manifests.get(mid, [])}`.",
        "Compute `dead = sorted(all_blobs.keys() - live)`.",
        "Sum `all_blobs[b]` across `dead`."
      ],
      scaffold: "def gc_registry(tags: dict, manifests: dict, all_blobs: dict[str, int]) -> dict:\n    live = {b for mid in tags.values() for b in manifests.get(mid, [])}\n    dead = sorted(all_blobs.keys() - ___)\n    return {'reclaimable_blobs': dead, 'reclaimable_mb': sum(all_blobs[b] for b in dead)}\n"
    },
    solution: `def gc_registry(tags: dict, manifests: dict, all_blobs: dict[str, int]) -> dict:
    live = {b for mid in tags.values() for b in manifests.get(mid, [])}
    dead = sorted(all_blobs.keys() - live)
    return {'reclaimable_blobs': dead, 'reclaimable_mb': sum(all_blobs[b] for b in dead)}`,
    explanation: "Notice `b1` is shared with `m_old` AND live `m1`, so mark-and-sweep preserves `b1` and reclaims only `b4`."
  },
  {
    id: "py-ops-t-14",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "LeetCode",
    tags: ["Distributed Systems", "Raft"],
    title: "Raft Leader Commit Index Advancement",
    prompt: "In Raft consensus, leader has `log_terms: list[int]` (1-indexed terms, e.g. `[1, 1, 2]` -> index 1..3), `current_term: int`, `commit_index: int`, and follower `match_index: list[int]` (including leader itself!). Leader may advance `commit_index` to the HIGHEST `N > commit_index` such that: 1) a strict majority (`> len(match_index) // 2`) of nodes have `match_index[i] >= N`, AND 2) `log_terms[N - 1] == current_term` (Raft safety rule: never commit old-term entries solely by counting replicas!). Write `advance_commit_index(log_terms: list[int], current_term: int, commit_index: int, match_index: list[int]) -> int`.",
    fnName: "advance_commit_index",
    starterCode: "def advance_commit_index(log_terms: list[int], current_term: int, commit_index: int, match_index: list[int]) -> int:\n    pass\n",
    testCases: [
      { label: "Enforces Raft current-term rule and majority quorum", code: "assert advance_commit_index([1, 2, 3], 3, 0, [3, 3, 1]) == 3\nassert advance_commit_index([1, 2, 2], 3, 0, [3, 3, 3]) == 0" }
    ],
    hint: "Scan `N` downwards from `len(log_terms)` to `commit_index + 1`: check `log_terms[N - 1] == current_term` and `sum(1 for m in match_index if m >= N) > len(match_index) // 2`.",
    partial: {
      concepts: ["Raft Section 5.4.2 Safety", "Majority Quorum"],
      steps: [
        "Compute `quorum = len(match_index) // 2 + 1`.",
        "Scan `N` from `len(log_terms)` down to `commit_index + 1`.",
        "Return first `N` where `log_terms[N - 1] == current_term` and at least `quorum` replicas have `m >= N`."
      ],
      scaffold: "def advance_commit_index(log_terms: list[int], current_term: int, commit_index: int, match_index: list[int]) -> int:\n    quorum = len(match_index) // 2 + 1\n    for n in range(len(log_terms), commit_index, -1):\n        if log_terms[n - 1] == current_term and sum(1 for m in match_index if m >= n) >= ___:\n            return n\n    return commit_index\n"
    },
    solution: `def advance_commit_index(log_terms: list[int], current_term: int, commit_index: int, match_index: list[int]) -> int:
    quorum = len(match_index) // 2 + 1
    for n in range(len(log_terms), commit_index, -1):
        if log_terms[n - 1] == current_term and sum(1 for m in match_index if m >= n) >= quorum:
            return n
    return commit_index`,
    explanation: "Raft's current-term constraint prevents Figure-8 leader overwrite anomalies across split votes."
  },
  {
    id: "py-ops-t-15",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "SRE Runbook",
    tags: ["Terraform", "Apply Engine"],
    title: "Terraform Apply With Partial Failure State & Rollback Plan",
    prompt: "Given `plan = ['vpc', 'sub', 'rds', 'app']` (topologically ordered apply steps), `deps = {'sub': ['vpc'], 'rds': ['sub'], 'app': ['rds']}`, and `will_fail: set[str]` (nodes that error during creation), write `apply_with_rollback(plan: list[str], deps: dict, will_fail: set[str]) -> dict` simulating apply in `plan` order: stop immediately on the first node `x in will_fail` (skipping remaining steps in `plan`!). Return `{'applied': list_succeeded_in_order, 'failed_at': str | None, 'rollback_order': list}` where `'rollback_order'` is `list(reversed(applied))` ONLY if `failed_at is not None`, else `[]`.",
    fnName: "apply_with_rollback",
    starterCode: "def apply_with_rollback(plan: list[str], deps: dict, will_fail: set[str]) -> dict:\n    pass\n",
    testCases: [
      { label: "Stops on failure and produces reverse rollback sequence", code: "res = apply_with_rollback(['vpc','sub','rds','app'], {}, {'rds'})\nassert res == {'applied': ['vpc', 'sub'], 'failed_at': 'rds', 'rollback_order': ['sub', 'vpc']}\nassert apply_with_rollback(['vpc','sub'], {}, set()) == {'applied': ['vpc', 'sub'], 'failed_at': None, 'rollback_order': []}" }
    ],
    hint: "Walk `plan` appending to `applied`; on `step in will_fail`, return immediately with `list(reversed(applied))`.",
    partial: {
      concepts: ["Transactional IaC Apply", "LIFO Rollback"],
      steps: [
        "Walk `plan` step-by-step.",
        "If `step in will_fail`, return `applied`, `failed_at=step`, and `list(reversed(applied))`.",
        "If loop finishes cleanly, return `failed_at=None` and `rollback_order=[]`."
      ],
      scaffold: "def apply_with_rollback(plan: list[str], deps: dict, will_fail: set[str]) -> dict:\n    applied = []\n    for step in plan:\n        if step in will_fail:\n            return {'applied': applied, 'failed_at': step, 'rollback_order': list(reversed(___))}\n        applied.append(step)\n    return {'applied': applied, 'failed_at': None, 'rollback_order': []}\n"
    },
    solution: `def apply_with_rollback(plan: list[str], deps: dict, will_fail: set[str]) -> dict:
    applied = []
    for step in plan:
        if step in will_fail:
            return {'applied': applied, 'failed_at': step, 'rollback_order': list(reversed(applied))}
        applied.append(step)
    return {'applied': applied, 'failed_at': None, 'rollback_order': []}`,
    explanation: "Destroying partially provisioned resources in exact reverse creation order respects dependency constraints cleanly."
  },
  {
    id: "py-ops-t-16",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "StrataScratch",
    tags: ["On-Call", "Intervals"],
    title: "Merge On-Call Primary Schedule With Override Intervals",
    prompt: "Primary schedule spans `[0, total_hours)` covered by `'primary_eng'`. Overrides are `[(start, end, eng)]` (`0 <= start < end <= total_hours`, applied in list order so later overrides overwrite earlier ones!). Write `resolve_oncall_timeline(total_hours: int, primary_eng: str, overrides: list[tuple[int, int, str]]) -> list[tuple[int, int, str]]` returning minimal merged contiguous `[(start, end, eng)]` intervals covering `[0, total_hours)` (coalescing adjacent intervals sharing the same engineer!).",
    fnName: "resolve_oncall_timeline",
    starterCode: "def resolve_oncall_timeline(total_hours: int, primary_eng: str, overrides: list[tuple[int, int, str]]) -> list[tuple[int, int, str]]:\n    pass\n",
    testCases: [
      { label: "Splits primary around overrides and coalesces adjacent shifts", code: "res = resolve_oncall_timeline(24, 'alice', [(4, 12, 'bob'), (10, 16, 'bob')])\nassert res == [(0, 4, 'alice'), (4, 16, 'bob'), (16, 24, 'alice')]" }
    ],
    hint: "Use coordinate compression over sorted boundary points `pts = sorted({0, total_hours} | {s for s,_,_ in overrides} | {e for _,e,_ in overrides})`! Each elementary interval `[pts[i], pts[i+1])` takes the LAST override covering it (or `primary_eng`), then merge adjacent intervals with the same engineer!",
    partial: {
      concepts: ["Coordinate Compression", "Interval Overwrite"],
      steps: [
        "Collect sorted unique endpoints `pts` from `0`, `total_hours`, and all override endpoints.",
        "For each elementary segment `[a, b)`: find last override with `s <= a and b <= e` else `primary_eng`.",
        "Coalesce consecutive segments having the same engineer."
      ],
      scaffold: "def resolve_oncall_timeline(total_hours: int, primary_eng: str, overrides: list[tuple[int, int, str]]) -> list[tuple[int, int, str]]:\n    pts = sorted({0, total_hours} | {x for s, e, _ in overrides for x in (s, e)})\n    out = []\n    for a, b in zip(pts, pts[1:]):\n        owner = primary_eng\n        for s, e, eng in overrides:\n            if s <= a and b <= e: owner = eng\n        if out and out[-1][2] == ___: out[-1] = (out[-1][0], b, owner)\n        else: out.append((a, b, owner))\n    return out\n"
    },
    solution: `def resolve_oncall_timeline(total_hours: int, primary_eng: str, overrides: list[tuple[int, int, str]]) -> list[tuple[int, int, str]]:
    if total_hours <= 0:
        return []
    pts = sorted({0, total_hours} | {x for s, e, _ in overrides for x in (s, e)})
    out = []
    for a, b in zip(pts, pts[1:]):
        owner = primary_eng
        for s, e, eng in overrides:
            if s <= a and b <= e:
                owner = eng
        if out and out[-1][2] == owner:
            out[-1] = (out[-1][0], b, owner)
        else:
            out.append((a, b, owner))
    return out`,
    explanation: "Coordinate compression over boundary endpoints solves arbitrary overlapping schedule overrides cleanly regardless of time granularity."
  },
  {
    id: "py-ops-t-17",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "DataLemur",
    tags: ["Telemetry", "Streaming Stats"],
    title: "Welford Online Mean & Sample Variance Tracker",
    prompt: "Implement `RunningStats` using Welford's single-pass numerically stable online algorithm with `.push(x: float)`, `.count() -> int`, `.mean() -> float`, and `.variance() -> float` (sample variance `M2 / (n - 1)`, returning `0.0` if `n < 2`). Round `mean` and `variance` to 4 decimals.",
    fnName: "RunningStats",
    starterCode: "class RunningStats:\n    def __init__(self):\n        pass\n\n    def push(self, x: float) -> None:\n        pass\n\n    def count(self) -> int:\n        pass\n\n    def mean(self) -> float:\n        pass\n\n    def variance(self) -> float:\n        pass\n",
    testCases: [
      { label: "Matches exact sample variance in O(1) memory", code: "rs = RunningStats()\nfor v in [10.0, 20.0, 30.0, 40.0]: rs.push(v)\nassert rs.count() == 4 and rs.mean() == 25.0 and rs.variance() == 166.6667" }
    ],
    hint: "On `push(x)`: `n += 1`; `d1 = x - mean`; `mean += d1 / n`; `d2 = x - mean`; `m2 += d1 * d2`!",
    partial: {
      concepts: ["Welford's Online Algorithm", "Numerical Stability"],
      steps: [
        "Initialize `n = 0, mu = 0.0, m2 = 0.0`.",
        "Update `d1 = x - mu`, `mu += d1 / n`, `m2 += d1 * (x - mu)`.",
        "Compute `m2 / (n - 1)` when `n >= 2`."
      ],
      scaffold: "class RunningStats:\n    def __init__(self):\n        self.n, self.mu, self.m2 = 0, 0.0, 0.0\n    def push(self, x: float) -> None:\n        self.n += 1\n        d1 = x - self.mu\n        self.mu += d1 / self.n\n        self.m2 += d1 * (x - ___)\n    def count(self) -> int: return self.n\n    def mean(self) -> float: return round(self.mu, 4)\n    def variance(self) -> float: return round(self.m2 / (self.n - 1), 4) if self.n >= 2 else 0.0\n"
    },
    solution: `class RunningStats:
    def __init__(self):
        self.n, self.mu, self.m2 = 0, 0.0, 0.0

    def push(self, x: float) -> None:
        self.n += 1
        d1 = x - self.mu
        self.mu += d1 / self.n
        self.m2 += d1 * (x - self.mu)

    def count(self) -> int:
        return self.n

    def mean(self) -> float:
        return round(self.mu, 4)

    def variance(self) -> float:
        return round(self.m2 / (self.n - 1), 4) if self.n >= 2 else 0.0`,
    explanation: "Welford's recurrence avoids catastrophic cancellation (`E[X^2] - E[X]^2`) on large offsets like epoch timestamps or microsecond counters."
  },
  {
    id: "py-ops-t-18",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "LeetCode",
    tags: ["Rate Limiter", "Sliding Window"],
    title: "Per-Tenant Sliding-Window Rate Limiter",
    prompt: "Implement `TenantRateLimiter(limit: int, window_sec: int)` with `.allow(tenant: str, ts: int) -> bool`. A tenant may execute at most `limit` allowed requests inside `[ts - window_sec + 1, ts]` inclusive! Rejected requests must NOT consume quota slots.",
    fnName: "TenantRateLimiter",
    starterCode: "class TenantRateLimiter:\n    def __init__(self, limit: int, window_sec: int):\n        pass\n\n    def allow(self, tenant: str, ts: int) -> bool:\n        pass\n",
    testCases: [
      { label: "Enforces sliding window without penalizing rejected requests", code: "rl = TenantRateLimiter(2, 10)\nassert rl.allow('t1', 1) is True\nassert rl.allow('t1', 5) is True\nassert rl.allow('t1', 8) is False\nassert rl.allow('t1', 11) is True\nassert rl.allow('t2', 8) is True" }
    ],
    hint: "Store `collections.deque()` per tenant, pop while `q and q[0] <= ts - window_sec`, and only `q.append(ts)` when `len(q) < limit`!",
    partial: {
      concepts: ["Sliding Window Log", "Tenant Isolation"],
      steps: [
        "Store `self.logs = defaultdict(deque)`.",
        "Evict timestamps `<= ts - self.win` from the front of `q`.",
        "If `len(q) < self.limit`, append `ts` and return `True`; else return `False`."
      ],
      scaffold: "from collections import defaultdict, deque\nclass TenantRateLimiter:\n    def __init__(self, limit: int, window_sec: int):\n        self.lim, self.win, self.q = limit, window_sec, defaultdict(deque)\n    def allow(self, tenant: str, ts: int) -> bool:\n        dq = self.q[tenant]\n        while dq and dq[0] <= ts - self.win: dq.popleft()\n        if len(dq) < self.lim:\n            dq.append(___); return True\n        return False\n"
    },
    solution: `from collections import defaultdict, deque

class TenantRateLimiter:
    def __init__(self, limit: int, window_sec: int):
        self.lim, self.win, self.q = limit, window_sec, defaultdict(deque)

    def allow(self, tenant: str, ts: int) -> bool:
        dq = self.q[tenant]
        while dq and dq[0] <= ts - self.win:
            dq.popleft()
        if len(dq) < self.lim:
            dq.append(ts)
            return True
        return False`,
    explanation: "Appending to `dq` only when admitted prevents rejected retry floods from permanently extending the user's lockout window."
  },
  {
    id: "py-ops-t-19",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "SRE Runbook",
    tags: ["Incidents", "Root Cause"],
    title: "Isolate Root-Cause Failing Services via Dependency DAG & Timestamps",
    prompt: "Given `deps: list[tuple[str, str]]` (`(caller, callee)` meaning `caller` depends on `callee`) and `failures: dict[str, int]` (`{failing_service: failed_at_ts}`), a failing service `s` is a ROOT-CAUSE candidate if NONE of its transitive dependencies (`callee` reachable from `s`) are ALSO in `failures` with `fail_ts <= failures[s]`. Write `find_root_causes(deps: list[tuple[str, str]], failures: dict[str, int]) -> list[str]` returning sorted root-cause services.",
    fnName: "find_root_causes",
    starterCode: "def find_root_causes(deps: list[tuple[str, str]], failures: dict[str, int]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Traces failure through transitive deps", code: "d = [('web','api'),('api','cache'),('api','db'),('cache','redis')]\nf = {'web':105,'api':102,'db':100,'redis':101}\nassert find_root_causes(d, f) == ['db', 'redis']" }
    ],
    hint: "For each failing service `s`, BFS downstream through `deps` (ignoring cycles); if ANY reachable dependency `v != s` is in `failures` with `failures[v] <= failures[s]`, `s` is downstream symptom, not root cause!",
    partial: {
      concepts: ["Transitive Symptom Elimination", "BFS"],
      steps: [
        "Build `callees[caller].append(callee)`.",
        "For each `s` in `failures`: BFS all reachable `v != s`.",
        "Keep `s` iff no reachable `v` satisfies `v in failures and failures[v] <= failures[s]`."
      ],
      scaffold: "from collections import defaultdict, deque\ndef find_root_causes(deps: list[tuple[str, str]], failures: dict[str, int]) -> list[str]:\n    adj = defaultdict(list)\n    for a, b in deps: adj[a].append(b)\n    roots = []\n    for s, ts in failures.items():\n        seen, q, is_symp = {s}, deque([s]), False\n        while q and not is_symp:\n            u = q.popleft()\n            for v in adj[u]:\n                if v not in seen:\n                    seen.add(v); q.append(v)\n                    if v in failures and failures[v] <= ___: is_symp = True; break\n        if not is_symp: roots.append(s)\n    return sorted(roots)\n"
    },
    solution: `from collections import defaultdict, deque

def find_root_causes(deps: list[tuple[str, str]], failures: dict[str, int]) -> list[str]:
    adj = defaultdict(list)
    for a, b in deps:
        adj[a].append(b)
    roots = []
    for s, ts in failures.items():
        seen, q, is_symp = {s}, deque([s]), False
        while q and not is_symp:
            u = q.popleft()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    q.append(v)
                    if v in failures and failures[v] <= ts:
                        is_symp = True
                        break
        if not is_symp:
            roots.append(s)
    return sorted(roots)`,
    explanation: "Notice `cache` itself isn't in `failures` (maybe cached bypass or delayed alert), yet `api` still detects transitive failure `redis`!"
  },
  {
    id: "py-ops-t-20",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Traffic", "Optimization"],
    title: "Latency-Optimal Multi-Region Traffic Routing Under Capacity Caps",
    prompt: "A service runs across regions `regions = [{'id': 'us-e', 'cap': 100, 'rtt': 20}, {'id': 'us-w', 'cap': 150, 'rtt': 50}, {'id': 'eu', 'cap': 100, 'rtt': 90}]`. Write `route_lowest_latency(regions: list[dict], demand: int) -> dict[str, int] | None` allocating `demand` RPS greedily to lowest-`rtt` regions (tie-break `id` ASC) up to each region's `cap`. Return `{region_id: assigned_rps}` (omit 0-assigned regions or keep 0? Keep only `assigned > 0`), or `None` if total capacity `< demand`.",
    fnName: "route_lowest_latency",
    starterCode: "def route_lowest_latency(regions: list[dict], demand: int) -> dict[str, int] | None:\n    pass\n",
    testCases: [
      { label: "Fills lowest RTT regions up to capacity", code: "regs = [{'id':'eu','cap':100,'rtt':90},{'id':'us-e','cap':100,'rtt':20},{'id':'us-w','cap':150,'rtt':50}]\nassert route_lowest_latency(regs, 180) == {'us-e': 100, 'us-w': 80}\nassert route_lowest_latency(regs, 999) is None" }
    ],
    hint: "Check `sum(r['cap'] for r in regions) < demand` first, then sort regions by `(r['rtt'], r['id'])` and assign `take = min(rem, r['cap'])`!",
    partial: {
      concepts: ["Greedy Capacity Routing", "Multi-Region Failover"],
      steps: [
        "Return `None` if total capacity `< demand`.",
        "Sort regions by `(r['rtt'], r['id'])`.",
        "Assign `take = min(rem, r['cap'])` while `rem > 0`."
      ],
      scaffold: "def route_lowest_latency(regions: list[dict], demand: int) -> dict[str, int] | None:\n    if sum(r['cap'] for r in regions) < demand: return None\n    rem, alloc = demand, {}\n    for r in sorted(regions, key=lambda x: (x['rtt'], x['id'])):\n        if rem <= 0: break\n        take = min(rem, r['___'])\n        if take > 0: alloc[r['id']] = take; rem -= take\n    return alloc\n"
    },
    solution: `def route_lowest_latency(regions: list[dict], demand: int) -> dict[str, int] | None:
    if sum(r['cap'] for r in regions) < demand:
        return None
    rem, alloc = demand, {}
    for r in sorted(regions, key=lambda x: (x['rtt'], x['id'])):
        if rem <= 0:
            break
        take = min(rem, r['cap'])
        if take > 0:
            alloc[r['id']] = take
            rem -= take
    return alloc`,
    explanation: "Capacity-capped latency routing prevents failover storms from tipping nearby regions over their autoscaling headroom."
  },
  {
    id: "py-ops-t-21",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "DataLemur",
    tags: ["CI/CD", "Caching"],
    title: "Evaluate Multi-Level CI Cache Key Hit & Prefix Fallback",
    prompt: "GitHub Actions `actions/cache` resolves a primary `key` and ordered `restore_keys` prefixes against `available_keys: dict[str, int]` (`{cache_key: created_epoch}`). Write `resolve_cache_key(primary: str, restore_keys: list[str], available_keys: dict[str, int]) -> str | None`: if `primary in available_keys`, return `primary` (exact hit!). Otherwise evaluate `restore_keys` in order: for the FIRST prefix `p` matching `>= 1` keys (`k.startswith(p)`), return the matching key with the LARGEST `created_epoch` (tie-break lexicographically). Return `None` if nothing matches.",
    fnName: "resolve_cache_key",
    starterCode: "def resolve_cache_key(primary: str, restore_keys: list[str], available_keys: dict[str, int]) -> str | None:\n    pass\n",
    testCases: [
      { label: "Exact match then ordered prefix newest-timestamp fallback", code: "avail = {'linux-deps-abc': 100, 'linux-deps-def': 200, 'linux-old': 999}\nassert resolve_cache_key('linux-deps-xyz', ['linux-deps-', 'linux-'], avail) == 'linux-deps-def'\nassert resolve_cache_key('linux-deps-abc', ['linux-'], avail) == 'linux-deps-abc'\nassert resolve_cache_key('win-x', ['win-'], avail) is None" }
    ],
    hint: "Check `if primary in available_keys: return primary`, then loop `for p in restore_keys` collecting `[k for k in available_keys if k.startswith(p)]` and pick `min(matches, key=lambda k: (-available_keys[k], k))`.",
    partial: {
      concepts: ["GitHub Actions Restore-Keys", "Ordered Prefix Resolution"],
      steps: [
        "Return `primary` immediately if exact match exists.",
        "For each prefix `p` in `restore_keys`, find keys starting with `p`.",
        "Return newest matching key (`max` timestamp) on the first prefix with hits."
      ],
      scaffold: "def resolve_cache_key(primary: str, restore_keys: list[str], available_keys: dict[str, int]) -> str | None:\n    if primary in available_keys: return primary\n    for p in restore_keys:\n        hits = [k for k in available_keys if k.startswith(p)]\n        if hits: return min(hits, key=lambda k: (-available_keys[k], ___))\n    return None\n"
    },
    solution: `def resolve_cache_key(primary: str, restore_keys: list[str], available_keys: dict[str, int]) -> str | None:
    if primary in available_keys:
        return primary
    for p in restore_keys:
        hits = [k for k in available_keys if k.startswith(p)]
        if hits:
            return min(hits, key=lambda k: (-available_keys[k], k))
    return None`,
    explanation: "Understanding ordered `restore-keys` fallback prevents grabbing an unrelated `linux-old` cache when `linux-deps-` has a match."
  },
  {
    id: "py-ops-t-22",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "LeetCode",
    tags: ["Kubernetes", "Disruption Budget"],
    title: "Multi-Node Drain Order Respecting PodDisruptionBudgets",
    prompt: "You want to drain ALL nodes in `drain_targets: list[str]` (a cluster has `placements = {'api': {'n1': 2, 'n2': 1, 'n3': 1}}`, `pdbs = {'api': 3}`). Draining node `n` temporarily drops pods on `n` (before rescheduling elsewhere — assume drained pods are NOT yet replaced during the step, OR simulate sequential drain where a node `n` can be drained iff for EVERY deployment running on `n`, remaining pods across UN-DRAINED nodes `>= pdbs[dep]`).Wait: if drained pods reschedule onto surviving nodes? Let's keep it deterministic: `drainable_nodes(placements: dict[str, dict[str, int]], pdbs: dict[str, int], candidates: list[str]) -> list[str]` returning sorted nodes from `candidates` that can EACH individually be drained safely right now without violating ANY deployment's `min_available`!",
    fnName: "drainable_nodes",
    starterCode: "def drainable_nodes(placements: dict[str, dict[str, int]], pdbs: dict[str, int], candidates: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Checks every deployment PDB across candidate nodes", code: "pl = {'api': {'n1': 2, 'n2': 1, 'n3': 1}, 'db': {'n2': 1, 'n3': 1}}\npdbs = {'api': 3, 'db': 1}\nassert drainable_nodes(pl, pdbs, ['n1', 'n2', 'n3']) == ['n2', 'n3']" }
    ],
    hint: "Compute `total[dep] = sum(node_cnts.values())` per deployment; node `n` is safe iff for every `dep` in `placements`, `total[dep] - placements[dep].get(n, 0) >= pdbs.get(dep, 0)`!",
    partial: {
      concepts: ["Kubernetes PDB Drain Safety", "Invariant Check"],
      steps: [
        "Precompute `totals[dep] = sum(cnts.values())`.",
        "For each node `n` in `candidates`, verify `totals[dep] - placements[dep].get(n, 0) >= pdbs.get(dep, 0)` for all `dep`.",
        "Return sorted safe node names."
      ],
      scaffold: "def drainable_nodes(placements: dict[str, dict[str, int]], pdbs: dict[str, int], candidates: list[str]) -> list[str]:\n    tots = {d: sum(nc.values()) for d, nc in placements.items()}\n    return sorted(n for n in candidates if all(tots[d] - placements[d].get(n, 0) >= pdbs.get(d, ___) for d in placements))\n"
    },
    solution: `def drainable_nodes(placements: dict[str, dict[str, int]], pdbs: dict[str, int], candidates: list[str]) -> list[str]:
    tots = {d: sum(nc.values()) for d, nc in placements.items()}
    return sorted(
        n for n in candidates
        if all(tots[d] - placements[d].get(n, 0) >= pdbs.get(d, 0) for d in placements)
    )`,
    explanation: "Cluster upgrade controllers check PDB safety across every workload co-located on a node before cordoning and draining."
  },
  {
    id: "py-ops-t-23",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "SRE Runbook",
    tags: ["Traffic", "Canary Ramp"],
    title: "Automated Canary Traffic Ramp Controller With Metric Rollback",
    prompt: "Simulate progressive canary rollout steps `steps = [10, 25, 50, 100]`. Given hourly probe results `checks = [(step_idx, err_pct), ...]`? Better: give `err_series: list[float]` (one observation per step attempt!) and `max_err_pct: float`: start at `weight = 0`, advance through `steps = [10, 25, 50, 100]` one observation at a time. At step `i`, set `weight = steps[i]`, inspect `err_series[i]`: if `err_series[i] > max_err_pct`, IMMEDIATELY abort & rollback (`weight = 0`, status `'ROLLED_BACK'`, `max_reached = steps[i]`)! If all steps pass, status is `'COMPLETED'` (`weight = 100`, `max_reached = 100`). Write `run_canary_ramp(steps: list[int], err_series: list[float], max_err_pct: float) -> dict`.",
    fnName: "run_canary_ramp",
    starterCode: "def run_canary_ramp(steps: list[int], err_series: list[float], max_err_pct: float) -> dict:\n    pass\n",
    testCases: [
      { label: "Aborts on regression and completes clean ramps", code: "assert run_canary_ramp([10, 25, 50, 100], [0.1, 0.2, 1.5, 0.1], 0.5) == {'status':'ROLLED_BACK','final_weight':0,'max_reached':50,'failed_step':2}\nassert run_canary_ramp([10, 50, 100], [0.1, 0.2, 0.3], 0.5) == {'status':'COMPLETED','final_weight':100,'max_reached':100,'failed_step':None}" }
    ],
    hint: "Zip `enumerate(zip(steps, err_series))`; on `err > max_err_pct` return immediately with `final_weight=0` and `failed_step=i`.",
    partial: {
      concepts: ["Progressive Delivery Ramp", "Fail-Fast Rollback"],
      steps: [
        "Loop `for i, (w, err) in enumerate(zip(steps, err_series))`.",
        "If `err > max_err_pct`, return `'ROLLED_BACK'` with `final_weight: 0, max_reached: w, failed_step: i`.",
        "If loop finishes, return `'COMPLETED'` with `final_weight: steps[-1]`."
      ],
      scaffold: "def run_canary_ramp(steps: list[int], err_series: list[float], max_err_pct: float) -> dict:\n    for i, (w, err) in enumerate(zip(steps, err_series)):\n        if err > ___:\n            return {'status': 'ROLLED_BACK', 'final_weight': 0, 'max_reached': w, 'failed_step': i}\n    last = steps[-1] if steps else 0\n    return {'status': 'COMPLETED', 'final_weight': last, 'max_reached': last, 'failed_step': None}\n"
    },
    solution: `def run_canary_ramp(steps: list[int], err_series: list[float], max_err_pct: float) -> dict:
    for i, (w, err) in enumerate(zip(steps, err_series)):
        if err > max_err_pct:
            return {'status': 'ROLLED_BACK', 'final_weight': 0, 'max_reached': w, 'failed_step': i}
    last = steps[-1] if steps else 0
    return {'status': 'COMPLETED', 'final_weight': last, 'max_reached': last, 'failed_step': None}`,
    explanation: "Progressive delivery limits blast radius (`10% -> 25% -> 50%`) before ever exposing 100% of users to a bad release."
  },
  {
    id: "py-ops-t-24",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "StrataScratch",
    tags: ["Networking", "CIDR Aggregation"],
    title: "Collapse & Summarize Contiguous IPv4 CIDR Blocks",
    prompt: "Write `summarize_cidrs(cidrs: list[str]) -> list[str]` that takes a list of IPv4 CIDR strings (including overlapping or adjacent sibling blocks like `'10.0.0.0/24'` and `'10.0.1.0/24'`) and collapses them into the minimal canonical list of summarized CIDR strings sorted by network address.",
    fnName: "summarize_cidrs",
    starterCode: "def summarize_cidrs(cidrs: list[str]) -> list[str]:\n    pass\n",
    testCases: [
      { label: "Merges adjacent /24s into /23 and absorbs subsets", code: "assert summarize_cidrs(['10.0.1.0/24', '10.0.0.0/24', '10.0.0.128/25', '192.168.1.0/24']) == ['10.0.0.0/23', '192.168.1.0/24']\nassert summarize_cidrs([]) == []" }
    ],
    hint: "Python's `ipaddress.collapse_addresses([ipaddress.IPv4Network(c, strict=False) for c in cidrs])` performs exact supernet merging and overlap pruning!",
    partial: {
      concepts: ["ipaddress.collapse_addresses()", "Route Summarization"],
      steps: [
        "Parse each CIDR via `ipaddress.IPv4Network(c, strict=False)`.",
        "Pass iterable to `ipaddress.collapse_addresses(...)`.",
        "Convert each collapsed network back to `str(n)`."
      ],
      scaffold: "import ipaddress\ndef summarize_cidrs(cidrs: list[str]) -> list[str]:\n    nets = [ipaddress.IPv4Network(c, strict=False) for c in cidrs]\n    return [str(n) for n in ipaddress.___(nets)]\n"
    },
    solution: `import ipaddress

def summarize_cidrs(cidrs: list[str]) -> list[str]:
    nets = [ipaddress.IPv4Network(c, strict=False) for c in cidrs]
    return [str(n) for n in ipaddress.collapse_addresses(nets)]`,
    explanation: "Route summarization keeps BGP/Security-Group rule counts beneath strict cloud-provider quotas (e.g., AWS 60-rule SG limit)."
  },
  {
    id: "py-ops-t-25",
    lang: "python",
    track: "devops",
    diff: "tough",
    style: "DataLemur",
    tags: ["Metrics", "Alerts"],
    title: "EWMA Control Chart Anomaly Detector (Adaptive Threshold)",
    prompt: "Implement adaptive anomaly detection `ewma_alerts(values: list[float], alpha: float = 0.3, k: float = 3.0) -> list[int]`: maintain exponentially weighted mean `mu` and variance `var` initialized at `mu = values[0]`, `var = 0.0` for `i = 0`. For `i >= 1`: check `i` BEFORE updating if `i >= 3` and `var > 0` and `abs(values[i] - mu) > k * math.sqrt(var)` -> flag `i`; THEN update `diff = values[i] - mu`, `mu = mu + alpha * diff`, `var = (1 - alpha) * (var + alpha * diff * diff)`! Return flagged indices.",
    fnName: "ewma_alerts",
    starterCode: "def ewma_alerts(values: list[float], alpha: float = 0.3, k: float = 3.0) -> list[int]:\n    pass\n",
    testCases: [
      { label: "Detects sudden shift against adaptive EWMA control bands", code: "vals = [10.0, 10.2, 9.8, 10.1, 9.9, 18.0, 10.0]\nassert ewma_alerts(vals, 0.3, 3.0) == [5]" }
    ],
    hint: "Use `i >= 3` warmup check + `var > 0`, test against `k * math.sqrt(var)` BEFORE updating `mu` and `var` so the spike doesn't inflate its own threshold!",
    partial: {
      concepts: ["EWMA Control Chart", "Adaptive Anomaly Detection"],
      steps: [
        "Guard `not values`; initialize `mu = values[0]`, `var = 0.0`.",
        "For `i >= 1`: if `i >= 3 and var > 0 and abs(x - mu) > k * math.sqrt(var)`, append `i`.",
        "Update `diff = x - mu`, `mu += alpha * diff`, `var = (1 - alpha) * (var + alpha * diff * diff)`."
      ],
      scaffold: "import math\ndef ewma_alerts(values: list[float], alpha: float = 0.3, k: float = 3.0) -> list[int]:\n    if not values: return []\n    mu, var, alerts = float(values[0]), 0.0, []\n    for i in range(1, len(values)):\n        x = values[i]\n        if i >= 3 and var > 0 and abs(x - mu) > k * math.sqrt(var): alerts.append(i)\n        diff = x - mu\n        mu += alpha * diff\n        var = (1.0 - alpha) * (var + alpha * diff * ___)\n    return alerts\n"
    },
    solution: `import math

def ewma_alerts(values: list[float], alpha: float = 0.3, k: float = 3.0) -> list[int]:
    if not values:
        return []
    mu, var, alerts = float(values[0]), 0.0, []
    for i in range(1, len(values)):
        x = values[i]
        if i >= 3 and var > 0 and abs(x - mu) > k * math.sqrt(var):
            alerts.append(i)
        diff = x - mu
        mu += alpha * diff
        var = (1.0 - alpha) * (var + alpha * diff * diff)
    return alerts`,
    explanation: "Incremental EWMA mean + variance updates adapt naturally to gradual traffic growth while still firing immediately on sharp latency regressions."
  }
];
