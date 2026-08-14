#!/bin/bash
set -e

cat > /tmp/ps.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Updates partners.service.ts for the client/vendor text change.

Requirements no longer link to a Client record, and submissions no longer link
to Vendor at all — both are typed names now. Queries that filtered or included
those relations have to change shape, not just field name.
"""
import re

p = "apps/api/src/bench-sales/partners.service.ts"
s = open(p).read()
changes = []

# --- Vendor delete guard ---
# Submissions no longer reference vendors, so nothing can block the delete on
# that basis. Requirements still can.
old_guard = '''    const inUse = await this.prisma.client.submission.count({ where: { OR: [{ vendorId: id }, { primeVendorId: id }] } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${vendor.name}" — it is referenced by ${inUse} submission(s). Mark it Inactive instead.`);
    }'''
new_guard = '''    // Submissions record vendors as typed names now, so only requirements —
    // which still select from this list — can block a delete.
    const inUse = await this.prisma.client.requirement.count({ where: { vendorId: id } });
    if (inUse > 0) {
      throw new BadRequestException(
        `Cannot delete "${vendor.name}" — it is referenced by ${inUse} requirement(s). Mark it Inactive instead.`,
      );
    }'''
if old_guard in s:
    s = s.replace(old_guard, new_guard); changes.append("vendor delete guard")

# --- Requirement includes: client is a scalar now ---
s = s.replace(
    "          client: { select: { id: true, name: true } },\n", "")
s = s.replace(
    "        client: { select: { id: true, name: true } },\n", "")
if "client: { select: { id: true, name: true } }" not in s:
    changes.append("removed client includes")

# --- Requirement filters ---
# clientId no longer exists on Requirement.
s = re.sub(r"\s*\.\.\.\(clientId \? \{ clientId \} : \{\}\),", "", s)
s = s.replace("clientId?: string;", "clientName?: string;")
s = s.replace("const { search, status, clientId, vendorId,", "const { search, status, clientName, vendorId,")
s = re.sub(r"\{ client: \{ name: \{ contains: search, mode: \"insensitive\" \} \} \},",
           '{ clientName: { contains: search, mode: "insensitive" } },', s)
if "clientName" in s:
    changes.append("requirement filters use clientName")

# --- Client delete guard: requirements no longer reference clients ---
old_client_guard = re.search(
    r"const inUse = await this\.prisma\.client\.requirement\.count\(\{ where: \{ clientId: id \} \}\);.*?\n\s*\}", s, re.S)
if old_client_guard:
    s = s.replace(old_client_guard.group(0),
        '''// Nothing references a client record any more — client names are typed
    // directly onto requirements and submissions — so there is nothing to
    // guard against here.''')
    changes.append("client delete guard removed")

open(p, "w").write(s)
for c in changes:
    print("OK:", c)
if not changes:
    print("SKIP: no patterns matched — send the file and I'll do it precisely")
INVERGIS_EOF

python3 /tmp/ps.py
rm -f /tmp/ps.py

echo ''
echo 'Remaining errors in this file:'
pnpm --filter @invergis/api build 2>&1 | grep 'partners.service' | grep 'error TS' | head -10 || echo '  none'
