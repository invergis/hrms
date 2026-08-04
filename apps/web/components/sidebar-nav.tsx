"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

// Bench Sales is a nested group — a parent that expands to reveal its
// sub-pages, so the sidebar stays readable as the module count grows.
const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/employees", label: "Employees", icon: "♙" },
  {
    key: "recruitment",
    label: "Recruitment",
    icon: "◇",
    children: [
      { href: "/recruitment", label: "Dashboard" },
      { href: "/recruitment/requirements", label: "Requirements" },
      { href: "/recruitment/candidates", label: "Candidates" },
      { href: "/recruitment/pipeline", label: "Pipeline" },
      { href: "/recruitment/partners", label: "Vendors & Clients" },
      { href: "/recruitment/tasks", label: "Tasks" },
    ],
  },
  {
    key: "bench-sales",
    label: "Bench Sales",
    icon: "◈",
    children: [
      { href: "/bench-sales", label: "Dashboard" },
      { href: "/bench-sales/consultants", label: "Consultants" },
      { href: "/bench-sales/submissions", label: "Submissions" },
      { href: "/bench-sales/interviews", label: "Interviews" },
      { href: "/bench-sales/reports", label: "Reports" },
    ],
  },
  { href: "/payroll", label: "Payroll", icon: "▤" },
  { href: "/expenses", label: "Expenses", icon: "◫" },
  { href: "/revenue", label: "Revenue", icon: "↗" },
  { href: "/reports", label: "Reports", icon: "▥" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export function SidebarNav({ userName, companyName }: { userName?: string | null; companyName?: string }) {
  const pathname = usePathname();
  // Each collapsible group tracks its own open state, defaulting to open when
  // the current route lives inside it.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    recruitment: pathname.startsWith("/recruitment"),
    "bench-sales": pathname.startsWith("/bench-sales"),
  });

  // Opening one group closes the other, so the nav never grows tall enough to
  // push Settings off-screen on shorter displays.
  const openGroupExclusive = (key: string) =>
    setOpenGroups((g) => ({
      recruitment: key === "recruitment" ? !g.recruitment : false,
      "bench-sales": key === "bench-sales" ? !g["bench-sales"] : false,
    }));

  const initials = (userName ?? "")
    .split(/[\s@.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

  // Group landing pages ("/recruitment", "/bench-sales") must match exactly,
  // otherwise every child route would also light up the parent link.
  const EXACT_ONLY = ["/recruitment", "/bench-sales"];
  const isActive = (href: string) =>
    EXACT_ONLY.includes(href) ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="flex w-[250px] shrink-0 flex-col gap-6 overflow-y-auto bg-navy px-3.5 py-6 text-[#d7e1ee]">
      {/* The logo artwork is dark blue on transparent, which is invisible on
          navy — brightness(0) invert(1) renders it solid white instead. */}
      <Link href="/dashboard" className="block px-2.5 pt-1">
        <Image
          src="/logo.png"
          alt="Invergis Technologies"
          width={180}
          height={59}
          priority
          unoptimized
          style={{ filter: "brightness(0) invert(1)" }}
          className="h-auto w-full max-w-[170px]"
        />
      </Link>

      <div className="rounded-[10px] bg-navy-light px-3 py-2.5 text-[13px] font-semibold text-sidebar-text">
        Invergis Workspace
      </div>

      <nav className="grid gap-1">
        {NAV.map((item) => {
          if (!item.children) {
            const active = isActive(item.href!);
            return (
              <Link
                key={item.href}
                href={item.href!}
                className={`flex items-center gap-[11px] rounded-lg px-3 py-[11px] no-underline transition-colors ${
                  active ? "bg-navy-hover text-white" : "text-sidebar-text hover:bg-navy-hover hover:text-white"
                }`}
              >
                <span className="w-[17px] text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          }

          const groupKey = item.key!;
          const groupActive = pathname.startsWith(`/${groupKey}`);
          const isOpen = openGroups[groupKey];

          return (
            <div key={item.label}>
              <button
                onClick={() => openGroupExclusive(groupKey)}
                className={`flex w-full items-center gap-[11px] rounded-lg px-3 py-[11px] text-left transition-colors ${
                  groupActive ? "bg-navy-hover text-white" : "text-sidebar-text hover:bg-navy-hover hover:text-white"
                }`}
              >
                <span className="w-[17px] text-center">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                <span className="text-[10px]">{isOpen ? "▾" : "▸"}</span>
              </button>
              {isOpen && (
                <div className="mt-0.5 grid gap-0.5 border-l border-navy-border pl-3 ml-[19px]">
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`rounded-md px-3 py-2 text-[13px] no-underline transition-colors ${
                        isActive(child.href) ? "bg-navy-hover font-semibold text-white" : "text-sidebar-muted hover:text-white"
                      }`}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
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
