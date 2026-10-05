"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/recruitment", label: "Dashboard" },
  { href: "/recruitment/requirements", label: "Requirements" },
  { href: "/recruitment/candidates", label: "Candidates" },
  { href: "/recruitment/pipeline", label: "Pipeline" },
  { href: "/recruitment/partners", label: "Vendors" },
  { href: "/recruitment/tasks", label: "Tasks" },
];

export function RecruitmentTabs() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/recruitment" ? pathname === href : pathname.startsWith(href);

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
