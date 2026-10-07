import type { ReactNode } from "react";
import { BriefcaseBusiness, ShieldCheck, Users, Wallet } from "lucide-react";

const HIGHLIGHTS = [
  { icon: Users, title: "People", text: "Employees, onboarding and documents in one record." },
  { icon: Wallet, title: "Payroll & billing", text: "Timesheets flow into payroll and client invoices." },
  { icon: BriefcaseBusiness, title: "Bench sales", text: "Consultants, submissions and partners side by side." },
];

/**
 * Split-screen frame for the signed-out pages (login, forgot and reset
 * password): a brand panel on wide screens, the form on the right. Below
 * the lg breakpoint the brand panel drops away and only the form shows.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#0E4673] via-blue-dark to-blue text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <BrandSquares />

        <div className="relative flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-white/80">
          Invergis HRMS
        </div>

        <div className="relative max-w-[460px]">
          <h2 className="text-[34px] font-bold leading-[1.15] tracking-tight xl:text-[40px]">
            Run your people and payroll from one place.
          </h2>
          <ul className="mt-10 grid gap-6">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-white/10 ring-1 ring-white/15">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">{title}</span>
                  <span className="block text-[14px] text-white/75">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between text-[12px] text-white/60">
          <span>© {new Date().getFullYear()} Invergis Technologies</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            Encrypted connection
          </span>
        </div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[400px]">
          {/* Plain img, not next/image: the optimizer adds nothing for a
              fixed-size static asset and has failed intermittently here. */}
          <img src="/logo.png" alt="Invergis Technologies" width={180} className="mb-10 h-auto w-[180px] max-w-full" />
          {children}
        </div>
      </main>
    </div>
  );
}

/** The square "pixels" from the Invergis logo, scaled up as a backdrop. */
function BrandSquares() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute -right-10 -top-10 h-[420px] w-[420px] text-white"
      viewBox="0 0 420 420"
      fill="currentColor"
    >
      <rect x="250" y="40" width="44" height="44" opacity=".10" />
      <rect x="330" y="40" width="44" height="44" opacity=".16" />
      <rect x="190" y="120" width="70" height="70" opacity=".08" />
      <rect x="300" y="110" width="100" height="100" opacity=".12" />
      <rect x="270" y="230" width="36" height="36" opacity=".10" />
      <rect x="120" y="60" width="28" height="28" opacity=".06" />
    </svg>
  );
}
