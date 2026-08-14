#!/bin/bash
set -e

cat > /tmp/rs.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Updates recruitment.service.ts for the client text change.

Requirements store a typed client name now, so the nested relation select
becomes a scalar. The `candidate.requirement` errors were a knock-on: once the
include was invalid, TypeScript stopped knowing the relation existed at all.
"""
p = "apps/api/src/recruitment/recruitment.service.ts"
s = open(p).read()
before = s

s = s.replace(
    "requirement: { select: { id: true, title: true, requirementCode: true, primarySkill: true, client: { select: { name: true } } } },",
    "requirement: { select: { id: true, title: true, requirementCode: true, primarySkill: true, clientName: true } },")

s = s.replace(
    "requirement: { select: { id: true, title: true, requirementCode: true, primarySkill: true, employmentType: true, client: { select: { name: true } } } },",
    "requirement: { select: { id: true, title: true, requirementCode: true, primarySkill: true, employmentType: true, clientName: true } },")

# Any read of the old nested shape.
s = s.replace("candidate.requirement?.client?.name", "candidate.requirement?.clientName")
s = s.replace("c.requirement?.client?.name", "c.requirement?.clientName")

open(p, "w").write(s)
print("OK: recruitment.service.ts updated" if s != before else "SKIP: nothing matched")

# ---------------------------------------------------------------- consultants
p2 = "apps/api/src/bench-sales/consultants.service.ts"
try:
    s2 = open(p2).read()
    o2 = s2
    import re
    # Single error here — most likely a submissions include reaching for vendor.
    for pat in [
        r"\n\s*vendor: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*client: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*vendor: \{ select: \{ name: true \} \},",
        r"\n\s*client: \{ select: \{ name: true \} \},",
    ]:
        s2 = re.sub(pat, "", s2)
    s2 = s2.replace("s.vendor?.name", "s.vendorName").replace("s.client?.name", "s.clientName")
    if s2 != o2:
        open(p2, "w").write(s2)
        print("OK: consultants.service.ts updated")
    else:
        print("SKIP: consultants.service.ts — nothing matched")
except FileNotFoundError:
    print("SKIP: consultants.service.ts not found")
INVERGIS_EOF

python3 /tmp/rs.py
rm -f /tmp/rs.py

echo ''
echo 'Errors remaining by file:'
pnpm --filter @invergis/api build 2>&1 | grep -oE 'src/[a-z-]+/[a-z.-]+\.ts' | sort | uniq -c | sort -rn || echo '  none'
