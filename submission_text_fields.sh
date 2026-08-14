#!/bin/bash
set -e

cat > /tmp/fx.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Switches client and vendor to typed text on submissions and interviews.

Bench sales partners are often one-off, so maintaining them as records added
friction without much benefit. The id columns remain in the database, so
records created before this keep their links.
"""
p = "apps/web/components/submission-dialogs.tsx"
s = open(p).read()
changes = []

# ---- Submission: client, vendor, prime vendor ----
old_sub = '''        <Field label="Client">
          <select className={formInput} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">None</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Vendor">
          <select className={formInput} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">None</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="Prime vendor">
          <select className={formInput} value={v.primeVendorId ?? ""} onChange={set("primeVendorId")}>
            <option value="">None</option>
            {vendors?.items.filter((x) => x.isPrimeVendor).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>'''

new_sub = '''        <Field label="Client" hint="Typed per submission">
          <input className={formInput} value={v.clientName ?? ""} onChange={set("clientName")}
            placeholder="e.g. Northwind Retail" />
        </Field>
        <Field label="Vendor" hint="Typed per submission">
          <input className={formInput} value={v.vendorName ?? ""} onChange={set("vendorName")}
            placeholder="e.g. TechBridge Staffing" />
        </Field>'''

if old_sub in s:
    s = s.replace(old_sub, new_sub); changes.append("submission: client/vendor now text, prime vendor removed")

# ---- Interview: client, vendor ----
old_int = '''        <Field label="Client">
          <select className={formInput} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">None</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Vendor">
          <select className={formInput} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">None</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>'''

new_int = '''        <Field label="Client" hint="Typed per interview">
          <input className={formInput} value={v.clientName ?? ""} onChange={set("clientName")} />
        </Field>
        <Field label="Vendor" hint="Typed per interview">
          <input className={formInput} value={v.vendorName ?? ""} onChange={set("vendorName")} />
        </Field>'''

if old_int in s:
    s = s.replace(old_int, new_int); changes.append("interview: client/vendor now text")

# ---- State ----
s = s.replace(
    'consultantId: "", requirementId: "", clientId: "", vendorId: "", primeVendorId: "", recruiterId: "",',
    'consultantId: "", requirementId: "", clientName: "", vendorName: "", recruiterId: "",')
s = s.replace(
    'consultantId: "", submissionId: "", requirementId: "", vendorId: "", clientId: "",',
    'consultantId: "", submissionId: "", requirementId: "", vendorName: "", clientName: "",')
changes.append("state initialisers")

# ---- Auto-fill: copy names, not ids ----
s = s.replace(
    "      clientId: req?.client?.id ?? v.clientId,\n      vendorId: req?.vendor?.id ?? v.vendorId,",
    "      // Prefill from the requirement so a submission inherits its partners.\n"
    "      clientName: req?.clientName ?? req?.client?.name ?? v.clientName,\n"
    "      vendorName: req?.vendor?.name ?? v.vendorName,")

s = s.replace(
    "      clientId: sub?.client?.id ?? v.clientId,\n      vendorId: sub?.vendor?.id ?? v.vendorId,",
    "      clientName: sub?.clientName ?? v.clientName,\n"
    "      vendorName: sub?.vendorName ?? v.vendorName,")
changes.append("auto-fill copies names")

open(p, "w").write(s)
for c in changes:
    print("OK:", c)
INVERGIS_EOF

python3 /tmp/fx.py
rm -f /tmp/fx.py

echo ''
echo 'Remaining id references in this file (expect none):'
grep -n 'clientId\|vendorId\|primeVendorId' apps/web/components/submission-dialogs.tsx || echo '  none'
