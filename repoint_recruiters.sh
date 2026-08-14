#!/bin/bash
set -e

cat > /tmp/rp.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Points recruiter dropdowns at users with recruiter roles, and removes Client
from requirements.

Only the four dialogs that assign a recruiter change. Payroll, expenses,
revenue and reports keep using Employees — those genuinely refer to staff, not
to whoever is working the requisition.
"""
import re, os

# ---------------------------------------------------------------- recruiters
RECRUITER_FILES = [
    ("apps/web/components/consultant-dialog.tsx",   ["recruiterId", "accountManagerId"]),
    ("apps/web/components/recruitment-dialogs.tsx", ["recruiterId"]),
    ("apps/web/components/requirement-dialog.tsx",  ["recruiterId"]),
    ("apps/web/components/submission-dialogs.tsx",  ["recruiterId"]),
]

for path, fields in RECRUITER_FILES:
    if not os.path.exists(path):
        print(f"SKIP (missing): {path}"); continue
    s = open(path).read()
    if "useRecruiters" in s:
        print(f"SKIP: {os.path.basename(path)} already uses recruiters"); continue

    s = s.replace(
        'import { useEmployees } from "@/hooks/use-employees";',
        'import { useRecruiters } from "@/hooks/use-recruiters";')

    # The variable is named `employees` in these files; rename its source.
    s = s.replace(
        "const { data: employees } = useEmployees({ pageSize: 200 });",
        "const { data: recruiters } = useRecruiters();")

    # Each recruiter <select> maps over employees?.items; recruiters is a
    # plain array, so the mapping changes too.
    for field in fields:
        pattern = re.compile(
            r'(<select className=\{formInput\} value=\{v\.' + field + r' \?\? ""\} onChange=\{set\("' + field + r'"\)\}>\s*'
            r'<option value="">[^<]*</option>\s*)'
            r'\{employees\?\.items\.map\(\(e\) => <option key=\{e\.id\} value=\{e\.id\}>\{e\.name\}</option>\)\}',
            re.S)
        s, n = pattern.subn(
            r'\1{recruiters?.map((r) => (\n              <option key={r.id} value={r.id}>{r.name} — {r.role}</option>\n            ))}', s)
        if n:
            print(f"  repointed {field} in {os.path.basename(path)}")

    # Any stragglers using the old shape
    s = s.replace(
        "{employees?.items.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}",
        "{recruiters?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}")

    open(path, "w").write(s)
    print(f"OK: {os.path.basename(path)}")

# ---------------------------------------------------------------- client removal
REQ_FILES = [
    "apps/web/components/requirement-dialog.tsx",
    "apps/web/components/bench-partner-dialogs.tsx",
]

for path in REQ_FILES:
    if not os.path.exists(path):
        continue
    s = open(path).read()
    orig = s

    # Drop the Client field from the requirement form only. The column stays
    # in the database so existing records keep their value; nothing new
    # writes to it.
    s = re.sub(
        r'\s*<Field label="Client">\s*<select className=\{formInput\} value=\{v\.clientId \?\? ""\} onChange=\{set\("clientId"\)\}>\s*'
        r'<option value="">Select…</option>\s*'
        r'\{clients\?\.items\.map\(\(c\) => <option key=\{c\.id\} value=\{c\.id\}>\{c\.name\}</option>\)\}\s*'
        r'</select>\s*</Field>', "", s)

    if s != orig:
        open(path, "w").write(s)
        print(f"OK: Client field removed from {os.path.basename(path)}")
INVERGIS_EOF

python3 /tmp/rp.py
rm -f /tmp/rp.py

echo ""
echo "Verify:  grep -c useRecruiters apps/web/components/requirement-dialog.tsx   (expect 2)"
