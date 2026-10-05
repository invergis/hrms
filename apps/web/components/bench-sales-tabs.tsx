"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/bench-sales", label: "Dashboard" },
  { href: "/bench-sales/consultants", label: "Consultants" },
  { href: "/bench-sales/submissions", label: "Submissions" },
  { href: "/bench-sales/interviews", label: "Interviews" },
  { href: "/bench-sales/reports", label: "Reports" },
];

export function BenchSalesTabs() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/bench-sales" ? pathname === href : pathname.startsWith(href);

  return (
    <div className="tabs">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`tab no-underline ${isActive(t.href) ? "tab-active" : "tab-idle"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
