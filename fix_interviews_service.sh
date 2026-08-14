#!/bin/bash
set -e

cat > /tmp/iv.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Updates interviews.service.ts for the client/vendor text change.

Interviews store the client and vendor as typed names now, so the relation
includes have to go and the scalar columns are selected instead.
"""
import re

p = "apps/api/src/bench-sales/interviews.service.ts"
s = open(p).read()
before = s

# Relation includes → nothing. clientName and vendorName come back with the
# record by default, so no select entry is needed.
patterns = [
    r"\n\s*client: \{ select: \{ id: true, name: true \} \},",
    r"\n\s*vendor: \{ select: \{ id: true, name: true \} \},",
    r"\n\s*client: \{ select: \{ name: true \} \},",
    r"\n\s*vendor: \{ select: \{ name: true \} \},",
]
for pat in patterns:
    s = re.sub(pat, "", s)

# A one-line include of both, seen at line 134.
s = s.replace(
    "      include: { client: { select: { name: true } }, vendor: { select: { name: true } } },\n",
    "")

# Any leftover empty include block.
s = re.sub(r"\n\s*include: \{\s*\},", "", s)

# create/update: the ids become names.
s = s.replace("        vendorId: dto.vendorId || null,", "        vendorName: dto.vendorName || null,")
s = s.replace("        clientId: dto.clientId || null,", "        clientName: dto.clientName || null,")
s = s.replace("      vendorId: dto.vendorId || null,", "      vendorName: dto.vendorName || null,")
s = s.replace("      clientId: dto.clientId || null,", "      clientName: dto.clientName || null,")

# Reads of the old relation shape.
s = s.replace("i.client?.name", "i.clientName")
s = s.replace("i.vendor?.name", "i.vendorName")
s = s.replace("interview.client?.name", "interview.clientName")
s = s.replace("interview.vendor?.name", "interview.vendorName")

open(p, "w").write(s)
print("OK: interviews.service.ts updated" if s != before else "SKIP: nothing matched")

# ---------------------------------------------------------------- DTO
d = "apps/api/src/bench-sales/dto/submission.dto.ts"
try:
    ds = open(d).read()
    orig = ds
    # The DTO still accepts ids; interviews and submissions now take names.
    ds = ds.replace(
        '@ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;',
        '@ApiPropertyOptional() @IsOptional() @IsString() vendorName?: string;')
    ds = ds.replace(
        '@ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;',
        '@ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;')
    ds = ds.replace(
        '@ApiPropertyOptional() @IsOptional() @IsString() primeVendorId?: string;', "")
    if ds != orig:
        open(d, "w").write(ds)
        print("OK: submission DTO now takes names")
except FileNotFoundError:
    print("SKIP: submission DTO not found at expected path")
INVERGIS_EOF

python3 /tmp/iv.py
rm -f /tmp/iv.py

echo ''
echo 'Remaining errors in interviews/submissions:'
pnpm --filter @invergis/api build 2>&1 | grep -E 'interviews.service|submissions.service' | grep 'error TS' | head -12 || echo '  none'
