#!/bin/bash
set -e

cat > /tmp/fx2.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""Completes the client/vendor change — Interview and the leftover back-relation."""
import re

p = "packages/database/prisma/schema.prisma"
s = open(p).read()
changes = []

# --- Interview: the earlier pattern assumed different spacing, so it never
#     matched. Match on the field names instead of exact whitespace.
m = re.search(r"(model Interview \{.*?)(\n\})", s, re.S)
if m:
    block = m.group(1)
    if "vendorName" not in block:
        cleaned = block
        cleaned = re.sub(r"\n\s+vendorId\s+String\?[^\n]*", "", cleaned)
        cleaned = re.sub(r"\n\s+vendor\s+Vendor\?[^\n]*", "", cleaned)
        cleaned = re.sub(r"\n\s+clientId\s+String\?[^\n]*", "", cleaned)
        cleaned = re.sub(r"\n\s+client\s+Client\?[^\n]*", "", cleaned)
        # Insert the text columns where the relations were.
        cleaned = cleaned.replace(
            "  requirementId  String?",
            "  // Typed per interview, matching how submissions record them.\n"
            "  clientName     String?\n"
            "  vendorName     String?\n"
            "  requirementId  String?", 1)
        if "clientName" not in cleaned:
            cleaned += "\n  clientName     String?\n  vendorName     String?"
        s = s[:m.start(1)] + cleaned + s[m.end(1):]
        changes.append("Interview client/vendor -> text")

# --- Vendor: primeSubmissions has no counterpart now that primeVendorId is gone.
s = re.sub(r"\n\s+primeSubmissions\s+Submission\[\][^\n]*", "", s)
if "primeSubmissions" not in s:
    changes.append("Vendor.primeSubmissions removed")

# --- Any other orphaned arrays pointing at the removed relations.
for model, fields in [("Vendor", ["submissions", "interviews"]),
                      ("Client", ["submissions", "interviews", "requirements"])]:
    mm = re.search(rf"(model {model} \{{.*?)(\n\}})", s, re.S)
    if not mm:
        continue
    block = mm.group(1)
    cleaned = block
    for f in fields:
        cleaned = re.sub(rf"\n\s+{f}\s+\w+\[\][^\n]*", "", cleaned)
    if cleaned != block:
        s = s[:mm.start(1)] + cleaned + s[mm.end(1):]
        changes.append(f"{model}: removed orphaned relation arrays")

open(p, "w").write(s)

for c in changes:
    print("OK:", c)
if not changes:
    print("SKIP: nothing left to change")

# Report anything still referencing the removed fields.
leftovers = []
for pat in [r"primeVendorId", r"@relation\(\"SubmissionVendor\"\)", r"@relation\(\"SubmissionPrimeVendor\"\)"]:
    if re.search(pat, s):
        leftovers.append(pat)
print("\nStill present (check manually):" if leftovers else "\nNo leftover references.")
for l in leftovers:
    print("  ", l)
INVERGIS_EOF

python3 /tmp/fx2.py
rm -f /tmp/fx2.py

echo ''
echo 'Validating the schema before migrating…'
pnpm --filter @invergis/database exec prisma validate && echo 'SCHEMA VALID — now run: pnpm db:migrate'
