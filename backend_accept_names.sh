#!/bin/bash
set -e

cat > /tmp/be.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Accepts typed client and vendor names on submissions and interviews.

Additive: the id fields stay so anything still sending them keeps working,
and records created before this keep their links.
"""
import re

# ---------------------------------------------------------------- DTO
p = "apps/api/src/bench-sales/dto/submission.dto.ts"
s = open(p).read()

if "clientName" not in s:
    # Submission DTO
    s = s.replace(
        '  @ApiPropertyOptional() @IsOptional() @IsString() primeVendorId?: string;',
        '  @ApiPropertyOptional() @IsOptional() @IsString() primeVendorId?: string;\n'
        '  // Typed names — bench sales partners are recorded per submission\n'
        '  // rather than maintained as records.\n'
        '  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;\n'
        '  @ApiPropertyOptional() @IsOptional() @IsString() vendorName?: string;', 1)

    # Interview DTO — the second occurrence of clientId
    parts = s.split('  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;')
    if len(parts) >= 3:
        s = (parts[0]
             + '  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;'
             + parts[1]
             + '  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;\n'
               '  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;\n'
               '  @ApiPropertyOptional() @IsOptional() @IsString() vendorName?: string;'
             + "".join(parts[2:]))
    open(p, "w").write(s)
    print("OK: DTOs accept clientName / vendorName")
else:
    print("SKIP: DTOs already updated")

# ---------------------------------------------------------------- services
def add_to_writes(path, label):
    s = open(path).read()
    if "clientName: dto.clientName" in s:
        print(f"SKIP: {label} already writes names"); return
    before = s
    # Persist the typed names wherever the ids are already written.
    s = s.replace(
        "        clientId: dto.clientId || null,",
        "        clientId: dto.clientId || null,\n        clientName: dto.clientName || null,")
    s = s.replace(
        "        vendorId: dto.vendorId || null,",
        "        vendorId: dto.vendorId || null,\n        vendorName: dto.vendorName || null,")
    s = s.replace(
        "      clientId: dto.clientId || null,",
        "      clientId: dto.clientId || null,\n      clientName: dto.clientName || null,")
    s = s.replace(
        "      vendorId: dto.vendorId || null,",
        "      vendorId: dto.vendorId || null,\n      vendorName: dto.vendorName || null,")
    if s != before:
        open(path, "w").write(s)
        print(f"OK: {label} persists names")
    else:
        print(f"SKIP: {label} — no write blocks matched")

add_to_writes("apps/api/src/bench-sales/submissions.service.ts", "submissions.service.ts")
add_to_writes("apps/api/src/bench-sales/interviews.service.ts", "interviews.service.ts")
INVERGIS_EOF

python3 /tmp/be.py
rm -f /tmp/be.py

echo ''
echo 'Build check:'
pnpm --filter @invergis/api build 2>&1 | grep -c 'error TS' || echo '0'
