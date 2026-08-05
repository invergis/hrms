# Test Plan

A structured pass over the whole application. Work top to bottom — later
sections assume earlier ones passed.

**Before starting:** generate realistic data, or most of this proves nothing.

```bash
pnpm --filter @invergis/database exec tsx prisma/generate-test-data.ts
```

That creates 100 employees, ~500 payroll records, 50 requirements, 50
consultants, submissions, interviews and 40 candidates. Everything is prefixed
`TD-` and can be removed with `--clean`.

**How to record results:** note the ID or page for anything that fails. "The
dashboard looks wrong" is hard to act on; "employee TD-EMP-042 shows negative
payroll cost" is fixable.

---

## 1. Data integrity — do the numbers mean anything?

This section matters most. A page can render perfectly and still be wrong, and
that is exactly the bug class that has slipped through before.

| # | Check | Expected |
|---|---|---|
| 1.1 | Dashboard: Payroll cost vs Employees page total | Same figure |
| 1.2 | Dashboard: Profit = Revenue − Payroll − Expenses | Arithmetic holds |
| 1.3 | Pick any employee — do Payroll/Revenue/Profit agree with their Payroll tab? | Consistent |
| 1.4 | Payroll list: does Net = Gross + additions − deductions on 3 random rows? | Yes |
| 1.5 | Any figure in the millions or billions? | **None** — that signals the Decimal concatenation bug |
| 1.6 | Revenue: Outstanding ever negative? | Never — it floors at zero |
| 1.7 | Bench sales: does Margin = Bill − Pay on 3 consultants? | Yes |
| 1.8 | Dashboard margin % vs manual calculation | Within rounding |

**If 1.5 fails anywhere, stop and report it.** It means arithmetic is running
on Prisma `Decimal` objects somewhere I haven't fixed.

---

## 2. Volume and performance

With 100 employees rather than 8, timings and pagination become meaningful.

| # | Check | Expected |
|---|---|---|
| 2.1 | Employees list load time | Under ~2s |
| 2.2 | Pagination: last page reachable, count correct | 100 across 9 pages at 12/page |
| 2.3 | Search "Sharma" — results filter, count updates | Yes |
| 2.4 | Change department filter, then page — does the filter survive? | Should reset to page 1, filter retained |
| 2.5 | Payroll list with ~500 records | Loads without stalling |
| 2.6 | Bench sales consultants, all filters applied at once | Returns sensible results, no error |
| 2.7 | Export CSV on Employees, Payroll, Consultants | File downloads, opens, rows match the screen |
| 2.8 | Bench Sales → Reports → run all 24 | Each returns without error |

---

## 3. Permissions

The scoped roles only matter if they actually block. Create test users in
Settings → Roles, then log in as each.

| # | Role | Should reach | Should be blocked |
|---|---|---|---|
| 3.1 | Recruiter | Recruitment (all pages), Reports | Employees, Payroll, Expenses, Revenue, Bench Sales, Settings |
| 3.2 | Bench Sales Recruiter | Bench Sales (all pages), Reports | Employees, Payroll, Recruitment, Settings |
| 3.3 | Finance Manager | Payroll, Expenses, Revenue, Reports | Employees, Recruitment, Bench Sales, Settings |
| 3.4 | Employee | Dashboard only | Everything else |

Also check:

- **3.5** Blocked pages show a clear message, not a blank screen or crash
- **3.6** Sidebar hides links the role cannot use
- **3.7** After changing a role's permissions, the user must sign out and back
  in for it to take effect — confirm this is the behaviour, not a bug report

---

## 4. Core workflows end to end

### 4.1 Employee lifecycle
1. Add employee → appears in list
2. Open profile → all tabs load
3. Edit → change work location → save → value persists on profile
4. Documents tab → upload a PDF → appears with Pending status
5. Mark Verified → status changes
6. Download it → file opens
7. History tab → shows the upload and the edit
8. Delete (soft) → disappears from list; "Show deleted" reveals it
9. Restore → returns to the list

### 4.2 Payroll
1. Add payroll for an employee
2. Live preview updates as you type hours and rate
3. Save → Gross/Net/Expense match the preview
4. Duplicate → creates a draft copy
5. Delete → confirmation appears, record goes

### 4.3 Recruitment
1. Add requirement → shows in list with correct client/vendor
2. Add candidate against it
3. Pipeline → move Applied → Screening → Interview → Offer
4. Hire → creates a real employee record
5. Check Employees list — the hire is there

### 4.4 Bench sales
1. Add consultant with a visa expiring in 20 days
2. List shows a red visa warning
3. Create submission for them
4. Consultant's marketing status auto-updates to Submitted
5. Schedule an interview → submission moves to Interview Scheduled
6. Record result "Selected" → submission moves to Selected
7. Consultant profile → activity history shows all of it

**4.4 is the most interconnected flow in the app.** If the cascades don't fire,
the dashboards and reports will quietly drift out of sync.

---

## 5. Edge cases

Deliberately awkward inputs. These are where things break.

| # | Try | Expected |
|---|---|---|
| 5.1 | Employee with a very long name (60+ chars) | Layout doesn't break |
| 5.2 | Salary of 0 | Accepted or clearly rejected — not a crash |
| 5.3 | Negative payroll deductions exceeding gross | Negative net is allowed; it's a real scenario |
| 5.4 | Search for something with no matches | Empty state message, not a blank table |
| 5.5 | Filter combination with no results | Same |
| 5.6 | Delete a vendor referenced by submissions | Blocked with an explanation |
| 5.7 | Delete an employee with payroll records | Offers cascade or keep, per the dialog |
| 5.8 | Upload a 15 MB file | Rejected with a size message |
| 5.9 | Upload a .exe | Rejected on type |
| 5.10 | Two browser tabs, edit the same record in both | Last write wins — confirm no crash |

---

## 6. Session and auth

| # | Check | Expected |
|---|---|---|
| 6.1 | Sign out → land on login | Yes |
| 6.2 | Navigate directly to /dashboard while signed out | Redirects to login |
| 6.3 | Wrong password | "Invalid email or password", no hint about which |
| 6.4 | Unknown email | Same message — must not reveal whether the account exists |
| 6.5 | Leave a tab idle 20+ minutes, then click something | Token refreshes silently, or a clean redirect to login |
| 6.6 | Forgot password | Token generated; check the API log for the link (email needs SMTP) |

---

## 7. Responsive

Resize to roughly 375px (mobile), 768px (tablet), and full desktop.

| # | Check | Expected |
|---|---|---|
| 7.1 | Sidebar below 1024px | Collapses to a hamburger; drawer opens and closes |
| 7.2 | Dashboard metric cards on mobile | Stack to one column |
| 7.3 | Tables on mobile | Scroll horizontally rather than squashing |
| 7.4 | Dialogs on mobile | Fit the screen; buttons reachable |
| 7.5 | Kanban pipeline on mobile | Usable — columns stack or scroll |

---

## 8. Cleanup

Once you're done:

```bash
pnpm --filter @invergis/database exec tsx prisma/generate-test-data.ts --clean
```

Removes everything prefixed `TD-` and leaves your original seed data intact.

---

## Reporting

For anything that fails, capture:

1. **Where** — page and, if relevant, record ID
2. **What you did** — the steps
3. **What happened** vs **what you expected**
4. **Terminal output** — the API and web logs at that moment

The terminal matters most. A 500 in the log names the file and line; a
screenshot of a blank page does not.
