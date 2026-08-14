#!/bin/bash
set -e

cat > /tmp/fx3.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Completes the submissions filter block.

The type signature was renamed but the destructuring and the where clause
still used the old id names — so the two halves disagreed.
"""
p = "apps/api/src/bench-sales/submissions.service.ts"
s = open(p).read()
before = s

s = s.replace(
    "      search, status, consultantId, vendorId, clientId, recruiterId, requirementId,",
    "      search, status, consultantId, vendorName, clientName, recruiterId, requirementId,")

# Vendor is a typed name now, so filtering is a text match rather than an id
# comparison — and there is no prime vendor to fall back to.
s = s.replace(
    "      ...(vendorId ? { OR: [{ vendorId }, { primeVendorId: vendorId }] } : {}),",
    '      ...(vendorName ? { vendorName: { contains: vendorName, mode: "insensitive" as const } } : {}),\n'
    '      ...(clientName ? { clientName: { contains: clientName, mode: "insensitive" as const } } : {}),')

# Any leftover clientId filter.
import re
s = re.sub(r"\s*\.\.\.\(clientId \? \{ clientId \} : \{\}\),", "", s)

open(p, "w").write(s)
print("OK: submissions filter block" if s != before else "SKIP: nothing matched")
INVERGIS_EOF

python3 /tmp/fx3.py
rm -f /tmp/fx3.py

echo ''
echo '--- remaining errors ---'
pnpm --filter @invergis/api build 2>&1 | grep -c 'error TS' || echo '0'
echo ''
echo '--- by file ---'
pnpm --filter @invergis/api build 2>&1 | grep 'error TS' | grep -oE 'src/[a-z-]+/[a-z.-]+\.ts' | sort | uniq -c | sort -rn || true
