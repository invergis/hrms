#!/bin/bash
set -e

cat > /tmp/v2.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Adds clientName / vendorName alongside the existing relations.

Additive on purpose. The first attempt replaced the foreign keys outright,
which broke every query that joined on them — around sixty compile errors
across six services. Adding columns leaves all of that working, so the UI can
move to typed names at its own pace and the old columns can be dropped later,
or not at all.
"""
import re

p = "packages/database/prisma/schema.prisma"
s = open(p).read()
added = []

def add_fields(model, fields, anchor_field):
    """Insert text columns just after an existing field in a model."""
    global s, added
    m = re.search(rf"(model {model} \{{.*?)(\n\}})", s, re.S)
    if not m:
        print(f"FAIL: model {model} not found"); return
    block = m.group(1)
    if fields[0].split()[0] in block:
        print(f"SKIP: {model} already has {fields[0].split()[0]}"); return

    lines = "\n".join("  " + f for f in fields)
    # Place them next to the relation they shadow, so the pairing is obvious.
    anchor = re.search(rf"\n(\s+){anchor_field}\s", block)
    if anchor:
        insert_at = block.index(anchor.group(0)) + len(anchor.group(0).rstrip())
        new_block = block[:insert_at] + "\n" + lines + block[insert_at:]
    else:
        new_block = block + "\n" + lines

    s = s[:m.start(1)] + new_block + s[m.end(1):]
    added.append(f"{model}: {', '.join(f.split()[0] for f in fields)}")

COMMENT_REQ = "// Typed directly rather than selected. Kept alongside clientId so existing"
COMMENT_REQ2 = "// links and the reports that use them keep working."

add_fields("Requirement",
           [COMMENT_REQ, COMMENT_REQ2, "clientName     String?"],
           "clientId")

add_fields("Submission",
           ["// Bench sales records partners as typed names; the id columns remain",
            "// for records created before the change.",
            "clientName     String?",
            "vendorName     String?"],
           "clientId")

add_fields("Interview",
           ["clientName     String?",
            "vendorName     String?"],
           "clientId")

open(p, "w").write(s)
for a in added:
    print("OK:", a)
if not added:
    print("Nothing added — fields may already exist.")
INVERGIS_EOF

python3 /tmp/v2.py
rm -f /tmp/v2.py

echo ''
echo 'Validating…'
pnpm --filter @invergis/database exec prisma validate && echo '' && echo 'SCHEMA VALID — now run: pnpm db:migrate  (name it: client_vendor_names)'
