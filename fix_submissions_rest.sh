#!/bin/bash
set -e

cat > /tmp/sb.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Finishes submissions.service.ts, and the leftovers in partners and consultants.

Submissions store client and vendor as typed names; prime vendor is gone
entirely. The create and update blocks still wrote the old id columns.
"""
import re, os

def patch(path, fn, label):
    if not os.path.exists(path):
        print(f"SKIP (missing): {label}"); return
    s = open(path).read()
    out = fn(s)
    if out == s:
        print(f"SKIP (no change): {label}"); return
    open(path, "w").write(out)
    print(f"OK: {label}")

# ---------------------------------------------------------------- submissions
def submissions(s):
    # create / update data blocks
    s = re.sub(r"\n\s*clientId: dto\.clientId \|\| null,", "\n        clientName: dto.clientName || null,", s)
    s = re.sub(r"\n\s*vendorId: dto\.vendorId \|\| null,", "\n        vendorName: dto.vendorName || null,", s)
    # Prime vendor is removed outright, not renamed.
    s = re.sub(r"\n\s*primeVendorId: dto\.primeVendorId \|\| null,", "", s)

    # includes
    for pat in [
        r"\n\s*client: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*vendor: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*client: \{ select: \{ name: true \} \},",
        r"\n\s*vendor: \{ select: \{ name: true \} \},",
        r"\n\s*primeVendor: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*primeVendor: \{ select: \{ name: true \} \},",
    ]:
        s = re.sub(pat, "", s)

    # filters
    s = re.sub(r"\s*\.\.\.\(clientId \? \{ clientId \} : \{\}\),", "", s)
    s = re.sub(r"\s*\.\.\.\(vendorId \? \{ vendorId \} : \{\}\),", "", s)
    s = s.replace("clientId?: string;", "clientName?: string;")
    s = s.replace("vendorId?: string;", "vendorName?: string;")

    # reads
    s = s.replace("s.client?.name", "s.clientName").replace("s.vendor?.name", "s.vendorName")
    s = s.replace("sub?.client?.id", "sub?.clientName").replace("sub?.vendor?.id", "sub?.vendorName")

    # empty includes left behind
    s = re.sub(r"\n\s*include: \{\s*\},", "", s)
    return s

# ---------------------------------------------------------------- partners
def partners(s):
    for pat in [
        r"\n\s*client: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*client: \{ select: \{ name: true \} \},",
    ]:
        s = re.sub(pat, "", s)
    s = re.sub(r"\s*\.\.\.\(clientId \? \{ clientId \} : \{\}\),", "", s)
    s = s.replace("r.client?.name", "r.clientName")
    # The DTO no longer carries clientId.
    s = re.sub(r"\n\s*clientId: dto\.clientId \|\| null,", "\n        clientName: dto.clientName || null,", s)
    s = s.replace("clientId: dto.clientId,", "clientName: dto.clientName,")
    return s

# ---------------------------------------------------------------- consultants
def consultants(s):
    for pat in [
        r"\n\s*vendor: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*client: \{ select: \{ id: true, name: true \} \},",
        r"\n\s*vendor: \{ select: \{ name: true \} \},",
        r"\n\s*client: \{ select: \{ name: true \} \},",
    ]:
        s = re.sub(pat, "", s)
    return s

# ---------------------------------------------------------------- DTO
def dto(s):
    # Requirement DTO still needs clientName; submission DTO needs both names.
    if "clientName" not in s:
        s = s.replace(
            "  @ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;",
            "  @ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;\n"
            "  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;")
    return s

patch("apps/api/src/bench-sales/submissions.service.ts", submissions, "submissions.service.ts")
patch("apps/api/src/bench-sales/partners.service.ts", partners, "partners.service.ts")
patch("apps/api/src/bench-sales/consultants.service.ts", consultants, "consultants.service.ts")
patch("apps/api/src/bench-sales/dto/partners.dto.ts", dto, "partners DTO")

# The controller error is likely a query param that no longer exists.
p = "apps/api/src/bench-sales/partners.controller.ts"
if os.path.exists(p):
    s = open(p).read()
    o = s
    s = s.replace('@Query("clientId") clientId?: string,', '@Query("clientName") clientName?: string,')
    s = s.replace("search, status, clientId, vendorId,", "search, status, clientName, vendorId,")
    if s != o:
        open(p, "w").write(s)
        print("OK: partners.controller.ts")
INVERGIS_EOF

python3 /tmp/sb.py
rm -f /tmp/sb.py

echo ''
echo 'Errors remaining by file:'
pnpm --filter @invergis/api build 2>&1 | grep -oE 'src/[a-z-]+/[a-z.-]+\.ts' | sort | uniq -c | sort -rn || echo '  none'
