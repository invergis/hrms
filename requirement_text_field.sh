#!/bin/bash
set -e

cat > /tmp/rq1.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Makes Requirement a typed field on Add Submission.

Bench sales submissions now record the requirement, client and vendor as typed
names rather than links, so a submission no longer depends on any of them
existing as records first.
"""
p = "apps/web/components/submission-dialogs.tsx"
s = open(p).read()
changes = []

# --- The dropdown ---
old_field = '''        <Field label="Requirement" hint="Fills client and vendor" span={2}>
          <select className={formInput} value={v.requirementId ?? ""} onChange={onRequirementChange}>
            <option value="">None</option>
            {requirements?.items.map((r) => (
              <option key={r.id} value={r.id}>{r.requirementCode} — {r.title}</option>
            ))}
          </select>
        </Field>'''

new_field = '''        <Field label="Requirement" hint="Typed per submission" span={2}>
          <input className={formInput} value={v.requirementTitle ?? ""} onChange={set("requirementTitle")}
            placeholder="e.g. Senior React Developer" />
        </Field>'''

if old_field in s:
    s = s.replace(old_field, new_field); changes.append("requirement is now a text field")

# --- The prefill handler is no longer reachable ---
old_fn = '''  // Picking a requirement pre-fills its client and vendor — saves re-selecting
  // what the requirement already knows.
  function onRequirementChange(e: any) {
    const reqId = e.target.value;
    const req = requirements?.items.find((r) => r.id === reqId);
    setV({
      ...v,
      requirementId: reqId,
      // Prefill from the requirement so a submission inherits its partners.
      clientName: req?.clientName ?? req?.client?.name ?? v.clientName,
      vendorName: req?.vendor?.name ?? v.vendorName,
    });
  }

'''
if old_fn in s:
    s = s.replace(old_fn, ""); changes.append("removed the requirement prefill handler")

# --- State ---
s = s.replace(
    'consultantId: "", requirementId: "", clientName: "", vendorName: "", recruiterId: "",',
    'consultantId: "", requirementTitle: "", clientName: "", vendorName: "", recruiterId: "",')
changes.append("state uses requirementTitle")

# --- The requirements list is only still needed by other dialogs in this file;
#     drop the import here if nothing references it.
if "requirements?.items" not in s:
    s = s.replace("  const { data: requirements } = useRequirements({ pageSize: 200 });\n", "")
    s = s.replace(
        'import { useVendors, useClients, useRequirements } from "@/hooks/use-bench-partners";',
        'import { useVendors, useClients } from "@/hooks/use-bench-partners";')
    changes.append("dropped the now-unused requirements query")

open(p, "w").write(s)
for c in changes:
    print("OK:", c)
INVERGIS_EOF

cat > /tmp/rq2.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""Accepts requirementTitle on submissions and interviews."""
p = "apps/api/src/bench-sales/dto/submission.dto.ts"
s = open(p).read()

if "requirementTitle" not in s:
    s = s.replace(
        '  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;',
        '  @ApiPropertyOptional() @IsOptional() @IsString() requirementTitle?: string;\n'
        '  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;')
    open(p, "w").write(s)
    print("OK: DTO accepts requirementTitle")
else:
    print("SKIP: DTO already updated")

for path in ["apps/api/src/bench-sales/submissions.service.ts",
             "apps/api/src/bench-sales/interviews.service.ts"]:
    t = open(path).read()
    if "requirementTitle: dto.requirementTitle" in t:
        print(f"SKIP: {path.split('/')[-1]} already persists it"); continue
    before = t
    t = t.replace(
        "        clientName: dto.clientName || null,",
        "        requirementTitle: dto.requirementTitle || null,\n        clientName: dto.clientName || null,")
    if t != before:
        open(path, "w").write(t)
        print(f"OK: {path.split('/')[-1]} persists requirementTitle")
INVERGIS_EOF

python3 /tmp/rq1.py
python3 /tmp/rq2.py
rm -f /tmp/rq1.py /tmp/rq2.py

echo ''
echo 'Build check:'
pnpm --filter @invergis/api build 2>&1 | grep -c 'error TS' || echo '0'
