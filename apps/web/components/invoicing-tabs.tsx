"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/invoicing", label: "Employees" },
  { href: "/invoicing/vendors", label: "Vendors" },
  { href: "/invoicing/invoices", label: "Invoices" },
  { href: "/invoicing/reports", label: "Reports" },
];

export function InvoicingTabs() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/invoicing" ? pathname === href : pathname.startsWith(href);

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
