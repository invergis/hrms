"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/employees", label: "Employees", icon: "♙" },
  { href: "/recruitment", label: "Recruitment", icon: "◇" },
  { href: "/payroll", label: "Payroll", icon: "▤" },
  { href: "/expenses", label: "Expenses", icon: "◫" },
  { href: "/revenue", label: "Revenue", icon: "↗" },
  { href: "/reports", label: "Reports", icon: "▥" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export function SidebarNav({ userName, companyName }: { userName?: string | null; companyName?: string }) {
  const pathname = usePathname();
  const initials = (userName ?? "")
    .split(/[\s@.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

  return (
    <aside className="flex w-[250px] shrink-0 flex-col gap-6 bg-navy px-3.5 py-6 text-[#d7e1ee]">
      {/* Logo sits on a white pill so the dark-blue wordmark stays legible
          against the navy sidebar. */}
      <Link href="/dashboard" className="mx-2.5 block rounded-[10px] bg-white px-4 py-3">
        <Image
          src="/logo.png"
          alt="Invergis Technologies"
          width={180}
          height={54}
          priority
          className="h-auto w-full"
        />
      </Link>

      <div className="rounded-[10px] bg-navy-light px-2.5 py-3.5 font-semibold text-white">
        {companyName ?? "Invergis Technologies"}
        <small className="mt-0.5 block font-normal text-sidebar-muted">Payroll workspace</small>
      </div>

      <nav className="grid gap-1">
        {NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-[11px] rounded-lg px-3 py-[11px] no-underline transition-colors ${
                active ? "bg-navy-hover text-white" : "text-sidebar-text hover:bg-navy-hover hover:text-white"
              }`}
            >
              <span className="w-[17px] text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 border-t border-navy-border px-2.5 pt-[13px]">
        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#3d92d4] font-extrabold text-[#123]">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block truncate text-white">{userName ?? "User"}</strong>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="block cursor-pointer border-0 bg-transparent p-0 text-left text-sidebar-muted hover:text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
