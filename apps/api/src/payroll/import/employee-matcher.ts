/**
 * Matches a name from a payroll spreadsheet to an employee already in the
 * system.
 *
 * Payroll providers export "Last, First Middle" while the HR record holds
 * "First Middle Last", so a direct string comparison never matches. Matching
 * is attempted in confidence order and always reports which method succeeded,
 * so a fuzzy match can be flagged for review rather than trusted silently.
 *
 * This never creates employees. An unmatched row is surfaced for an
 * administrator to resolve — inventing a record from a payroll file is how
 * duplicate employees get born.
 */

export interface MatchableEmployee {
  id: string;
  name: string;
  employeeCode: string;
  email: string | null;
  department: string;
  status: string;
}

export type MatchMethod = "employeeCode" | "email" | "name" | "manual";
export type MatchConfidence = "exact" | "strong" | "fuzzy";

export interface MatchResult {
  employee: MatchableEmployee | null;
  method: MatchMethod | null;
  confidence: MatchConfidence | null;
  /** Near-misses, offered to the administrator when nothing matched cleanly. */
  candidates: MatchableEmployee[];
}

/** Lowercase, strip punctuation and accents, collapse whitespace. */
function normalize(value: string): string {
  return value
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // é → e
    .toLowerCase()
    .replace(/[.,'']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Produces the plausible readings of a spreadsheet name.
 *
 * "Aenuka, Rakesh Kumar" yields both "rakesh kumar aenuka" and
 * "aenuka rakesh kumar", because which half is the surname isn't always
 * knowable and different providers disagree.
 */
function nameVariants(raw: string): string[] {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  const variants = new Set<string>();

  variants.add(normalize(cleaned));

  if (cleaned.includes(",")) {
    const [first, ...rest] = cleaned.split(",");
    const remainder = rest.join(",").trim();
    if (remainder) {
      variants.add(normalize(`${remainder} ${first}`)); // Last, First → First Last
      variants.add(normalize(`${first} ${remainder}`));
    }
  }

  // Suffixes and titles vary between systems and shouldn't block a match.
  const stripped = normalize(cleaned).replace(/\b(jr|sr|ii|iii|iv|md|phd|mr|mrs|ms|dr)\b/g, "").replace(/\s+/g, " ").trim();
  if (stripped) variants.add(stripped);

  return [...variants].filter(Boolean);
}

/** Word-set overlap: order-independent and tolerant of a missing middle name. */
function tokenSimilarity(a: string, b: string): number {
  const A = new Set(a.split(" ").filter((t) => t.length > 1));
  const B = new Set(b.split(" ").filter((t) => t.length > 1));
  if (A.size === 0 || B.size === 0) return 0;

  let shared = 0;
  A.forEach((t) => { if (B.has(t)) shared++; });
  return shared / Math.max(A.size, B.size);
}

/** Edit distance, for typos and transposed letters. */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = curr;
  }
  return prev[b.length];
}

const similarity = (a: string, b: string) => {
  const maxLen = Math.max(a.length, b.length);
  return maxLen === 0 ? 1 : 1 - levenshtein(a, b) / maxLen;
};

export function matchEmployee(
  raw: { name: string; employeeCode?: string | null; email?: string | null },
  employees: MatchableEmployee[],
): MatchResult {
  // --- 1. Employee code: unambiguous when present ---
  if (raw.employeeCode) {
    const code = normalize(raw.employeeCode);
    const hit = employees.find((e) => normalize(e.employeeCode) === code);
    if (hit) return { employee: hit, method: "employeeCode", confidence: "exact", candidates: [] };
  }

  // --- 2. Email: also unique, and safer than any name comparison ---
  if (raw.email) {
    const email = normalize(raw.email);
    const hit = employees.find((e) => e.email && normalize(e.email) === email);
    if (hit) return { employee: hit, method: "email", confidence: "exact", candidates: [] };
  }

  // --- 3. Name ---
  const variants = nameVariants(raw.name);

  for (const variant of variants) {
    const hit = employees.find((e) => normalize(e.name) === variant);
    if (hit) return { employee: hit, method: "name", confidence: "exact", candidates: [] };
  }

  // Score every employee against every variant and keep the best.
  const scored = employees
    .map((e) => {
      const target = normalize(e.name);
      const best = Math.max(
        ...variants.map((v) => Math.max(tokenSimilarity(v, target), similarity(v, target))),
      );
      return { employee: e, score: best };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored[0];

  // A confident match, but flagged so the difference gets a human glance —
  // paying the wrong person is worse than a moment's review.
  if (top && top.score >= 0.85) {
    return { employee: top.employee, method: "name", confidence: "strong", candidates: [] };
  }

  if (top && top.score >= 0.6) {
    return {
      employee: top.employee,
      method: "name",
      confidence: "fuzzy",
      candidates: scored.slice(0, 5).filter((s) => s.score >= 0.4).map((s) => s.employee),
    };
  }

  // Nothing close. Offer the nearest few so the administrator can pick.
  return {
    employee: null,
    method: null,
    confidence: null,
    candidates: scored.slice(0, 5).filter((s) => s.score >= 0.3).map((s) => s.employee),
  };
}
