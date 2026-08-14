#!/bin/bash
set -e

# 1. Clear the old assignments — they hold Employee ids the new
#    constraint would reject.
cat > /tmp/clear-recruiters.sql << 'INVERGIS_EOF'
-- Clear recruiter assignments before the foreign key moves to users.
-- These hold Employee ids, which do not exist in the users table, so the
-- constraint would fail on every existing row.
UPDATE requirements   SET "recruiterId" = NULL       WHERE "recruiterId" IS NOT NULL;
UPDATE consultants    SET "recruiterId" = NULL       WHERE "recruiterId" IS NOT NULL;
UPDATE consultants    SET "accountManagerId" = NULL  WHERE "accountManagerId" IS NOT NULL;
UPDATE submissions    SET "recruiterId" = NULL       WHERE "recruiterId" IS NOT NULL;
UPDATE candidates     SET "recruiterId" = NULL       WHERE "recruiterId" IS NOT NULL;
INVERGIS_EOF

docker compose exec -T postgres psql -U invergis -d invergis_hrms -f - < /tmp/clear-recruiters.sql
rm -f /tmp/clear-recruiters.sql

# 2. Repoint the schema.
cat > /tmp/mg.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Moves recruiter and account-manager fields from Employee to User.

A recruiter needs an account and permissions, so they exist as a User. Pointing
these foreign keys at Employee meant the dropdown offered users whose ids the
database rejected — the constraint failure this fixes.

Existing assignments are cleared first: an Employee id is not a valid User id,
so leaving them would make the migration fail on the old rows.
"""
import re

p = "packages/database/prisma/schema.prisma"
s = open(p).read()

# ---- Move the back-relations from Employee to User ----
employee_relations = '''  recruitingCandidates Candidate[]  @relation("CandidateRecruiter")'''
if employee_relations in s:
    # Strip the six relation lines from Employee.
    for line in [
        '  recruitingCandidates Candidate[]  @relation("CandidateRecruiter")\n',
        '  consultantsRecruited Consultant[] @relation("ConsultantRecruiter")\n',
        '  consultantsManaged   Consultant[] @relation("ConsultantAccountManager")\n',
        '  submissionsRecruited Submission[] @relation("SubmissionRecruiter")\n',
        '  requirementsOwned    Requirement[] @relation("RequirementRecruiter")\n',
    ]:
        s = s.replace(line, "")
    print("OK: removed recruiter relations from Employee")
else:
    print("SKIP: Employee relations already moved")

# ---- Add them to User ----
if 'requirementsOwned' not in s.split("model User {")[1].split("\n}")[0]:
    m = re.search(r"(model User \{.*?)(\n\})", s, re.S)
    additions = '''
  // Recruiting assignments live on User, not Employee: a recruiter needs an
  // account and permissions, and splitting the same person across two tables
  // meant assignment and login could never be connected.
  recruitingCandidates Candidate[]   @relation("CandidateRecruiter")
  consultantsRecruited Consultant[]  @relation("ConsultantRecruiter")
  consultantsManaged   Consultant[]  @relation("ConsultantAccountManager")
  submissionsRecruited Submission[]  @relation("SubmissionRecruiter")
  requirementsOwned    Requirement[] @relation("RequirementRecruiter")'''
    s = s[:m.end(1)] + additions + s[m.end(1):]
    print("OK: added recruiter relations to User")
else:
    print("SKIP: User relations already present")

# ---- Repoint each foreign key ----
swaps = [
    ('  recruiter     Employee?      @relation("CandidateRecruiter", fields: [recruiterId], references: [id])',
     '  recruiter     User?          @relation("CandidateRecruiter", fields: [recruiterId], references: [id])'),
    ('  recruiter       Employee?         @relation("RequirementRecruiter", fields: [recruiterId], references: [id])',
     '  recruiter       User?             @relation("RequirementRecruiter", fields: [recruiterId], references: [id])'),
    ('  recruiter       Employee? @relation("ConsultantRecruiter", fields: [recruiterId], references: [id])',
     '  recruiter       User?     @relation("ConsultantRecruiter", fields: [recruiterId], references: [id])'),
    ('  accountManager  Employee? @relation("ConsultantAccountManager", fields: [accountManagerId], references: [id])',
     '  accountManager  User?     @relation("ConsultantAccountManager", fields: [accountManagerId], references: [id])'),
    ('  recruiter      Employee?        @relation("SubmissionRecruiter", fields: [recruiterId], references: [id])',
     '  recruiter      User?            @relation("SubmissionRecruiter", fields: [recruiterId], references: [id])'),
]

done = 0
for old, new in swaps:
    if old in s:
        s = s.replace(old, new); done += 1
print(f"OK: repointed {done}/5 foreign keys" if done else "SKIP: already repointed")

open(p, "w").write(s)
INVERGIS_EOF

python3 /tmp/mg.py
rm -f /tmp/mg.py

echo ""
echo "NOW RUN:  pnpm db:migrate    (name it: recruiters_to_users)"
