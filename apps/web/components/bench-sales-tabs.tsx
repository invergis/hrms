"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/bench-sales", label: "Dashboard" },
  { href: "/bench-sales/consultants", label: "Consultants" },
  { href: "/bench-sales/requirements", label: "Requirements" },
  { href: "/bench-sales/submissions", label: "Submissions" },
  { href: "/bench-sales/interviews", label: "Interviews" },
  { href: "/bench-sales/partners", label: "Partners" },
  { href: "/bench-sales/reports", label: "Reports" },
];

export function BenchSalesTabs() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/bench-sales" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="mb-[19px] flex flex-wrap gap-[7px] rounded-[11px] border border-line bg-white p-3.5">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`rounded-full border px-[13px] py-2 text-[12.5px] font-semibold no-underline transition-colors ${
            isActive(t.href) ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
