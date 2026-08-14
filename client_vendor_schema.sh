#!/bin/bash
set -e

# Copy existing client/vendor names into the new text columns before
# the relations are dropped, so nothing reads as blank afterwards.
cat > /tmp/cv.sql << 'INVERGIS_EOF'
-- The ID columns are being replaced by text, so their values are dropped.
-- Names are copied across first where a linked record still exists, so
-- existing rows keep something readable rather than going blank.
ALTER TABLE requirements ADD COLUMN IF NOT EXISTS "clientName" TEXT;
ALTER TABLE submissions  ADD COLUMN IF NOT EXISTS "clientName" TEXT;
ALTER TABLE submissions  ADD COLUMN IF NOT EXISTS "vendorName" TEXT;
ALTER TABLE interviews   ADD COLUMN IF NOT EXISTS "clientName" TEXT;
ALTER TABLE interviews   ADD COLUMN IF NOT EXISTS "vendorName" TEXT;

UPDATE requirements r SET "clientName" = c.name
  FROM clients c WHERE r."clientId" = c.id AND r."clientName" IS NULL;

UPDATE submissions s SET "clientName" = c.name
  FROM clients c WHERE s."clientId" = c.id AND s."clientName" IS NULL;

UPDATE submissions s SET "vendorName" = v.name
  FROM vendors v WHERE s."vendorId" = v.id AND s."vendorName" IS NULL;

UPDATE interviews i SET "clientName" = c.name
  FROM clients c WHERE i."clientId" = c.id AND i."clientName" IS NULL;

UPDATE interviews i SET "vendorName" = v.name
  FROM vendors v WHERE i."vendorId" = v.id AND i."vendorName" IS NULL;
INVERGIS_EOF

docker compose exec -T postgres psql -U invergis -d invergis_hrms -f - < /tmp/cv.sql
rm -f /tmp/cv.sql

cat > /tmp/cv.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Replaces client/vendor foreign keys with typed text on requirements,
submissions and interviews.

Client and vendor are now entered per record rather than selected from a
saved list, so a relation is the wrong shape — it forces every value to exist
in another table first. Prime vendor is dropped entirely.

Recruitment keeps its vendor dropdown; only Bench Sales goes free text.
"""
import re

p = "packages/database/prisma/schema.prisma"
s = open(p).read()

changes = []

# ---------------------------------------------------------------- Requirement
# Client becomes text; vendor stays a relation because Recruitment still
# selects it from the vendor database.
old = '''  clientId        String?
  client          Client?           @relation(fields: [clientId], references: [id])'''
new = '''  // Typed per requirement rather than selected: clients are recorded as they
  // come in, not maintained as a list.
  clientName      String?'''
if old in s:
    s = s.replace(old, new); changes.append("Requirement.clientId -> clientName")

# ---------------------------------------------------------------- Submission
old_sub = '''  clientId       String?
  client         Client?          @relation(fields: [clientId], references: [id])
  vendorId       String?
  vendor         Vendor?          @relation("SubmissionVendor", fields: [vendorId], references: [id])
  primeVendorId  String?
  primeVendor    Vendor?          @relation("SubmissionPrimeVendor", fields: [primeVendorId], references: [id])'''
new_sub = '''  // Bench sales submissions record the client and vendor as typed names —
  // partners here are often one-off and not worth maintaining as records.
  clientName     String?
  vendorName     String?'''
if old_sub in s:
    s = s.replace(old_sub, new_sub); changes.append("Submission client/vendor/primeVendor -> text")

# ---------------------------------------------------------------- Interview
old_int = '''  clientId       String?
  client         Client?      @relation(fields: [clientId], references: [id])
  vendorId       String?
  vendor         Vendor?      @relation(fields: [vendorId], references: [id])'''
new_int = '''  clientName     String?
  vendorName     String?'''
if old_int in s:
    s = s.replace(old_int, new_int); changes.append("Interview client/vendor -> text")

# ---------------------------------------------------------------- back-relations
# Client and Vendor no longer have these children; leaving the arrays would
# make the schema invalid.
for line in [
    "  requirements Requirement[]\n",
    "  submissions  Submission[]\n",
    "  interviews   Interview[]\n",
    '  submissions   Submission[] @relation("SubmissionVendor")\n',
    '  primeFor      Submission[] @relation("SubmissionPrimeVendor")\n',
]:
    if line in s:
        s = s.replace(line, "")

# Client model loses every child relation, so scrub what remains inside it.
m = re.search(r"(model Client \{.*?)(\n\})", s, re.S)
if m:
    block = m.group(1)
    cleaned = re.sub(r"\n\s+(requirements|submissions|interviews)\s+\w+\[\][^\n]*", "", block)
    s = s[:m.start(1)] + cleaned + s[m.end(1):]

m = re.search(r"(model Vendor \{.*?)(\n\})", s, re.S)
if m:
    block = m.group(1)
    cleaned = re.sub(r"\n\s+(submissions|interviews|primeFor)\s+\w+\[\][^\n]*", "", block)
    s = s[:m.start(1)] + cleaned + s[m.end(1):]

open(p, "w").write(s)

for c in changes:
    print("OK:", c)
if not changes:
    print("SKIP: schema already updated")
INVERGIS_EOF

python3 /tmp/cv.py
rm -f /tmp/cv.py

echo ""
echo "NOW RUN:  pnpm db:migrate   (name it: client_vendor_text)"
echo "The API will not compile until the services are updated — that comes next."
