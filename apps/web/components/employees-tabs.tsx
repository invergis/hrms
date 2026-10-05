"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/employees", label: "W2 Employees" },
  { href: "/employees/c2c", label: "C2C Employees" },
];

export function EmployeesTabs() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/employees" ? pathname === href : pathname.startsWith(href);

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
