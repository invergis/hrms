"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import {
  IconDashboard, IconUsers, IconUser, IconBriefcase, IconWallet, IconReceipt,
  IconTrendingUp, IconChart, IconSettings, IconCalendar, IconChevronDown, IconMenu, IconX, IconFileText,
} from "@/components/icons";
import { useCan } from "@/hooks/use-permissions";
import { apiFetchClient } from "@/lib/api-client-browser";

type NavLeaf = { href: string; label: string };
type NavItem =
  | { href: string; label: string; icon: React.ReactNode; module: string }
  | { key: string; label: string; icon: React.ReactNode; module: string; children: NavLeaf[] };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <IconDashboard />, module: "DASHBOARD" },
  { href: "/employees", label: "Employees", icon: <IconUser />, module: "EMPLOYEES" },
  {
    key: "recruitment",
    label: "Recruitment",
    module: "RECRUITMENT",
    icon: <IconUsers />,
    children: [
      { href: "/recruitment", label: "Dashboard" },
      { href: "/recruitment/requirements", label: "Requirements" },
      { href: "/recruitment/candidates", label: "Candidates" },
      { href: "/recruitment/pipeline", label: "Pipeline" },
      { href: "/recruitment/partners", label: "Vendors" },
      { href: "/recruitment/tasks", label: "Tasks" },
    ],
  },
  {
    key: "bench-sales",
    label: "Bench Sales",
    module: "BENCH_SALES",
    icon: <IconBriefcase />,
    children: [
      { href: "/bench-sales", label: "Dashboard" },
      { href: "/bench-sales/consultants", label: "Consultants" },
      { href: "/bench-sales/submissions", label: "Submissions" },
      { href: "/bench-sales/interviews", label: "Interviews" },
      { href: "/bench-sales/reports", label: "Reports" },
    ],
  },
  { href: "/payroll", label: "Payroll", icon: <IconWallet />, module: "PAYROLL" },
  { href: "/timesheets", label: "Timesheets", icon: <IconCalendar />, module: "TIMESHEETS" },
  { href: "/expenses", label: "Expenses", icon: <IconReceipt />, module: "EXPENSES" },
  { href: "/revenue", label: "Revenue", icon: <IconTrendingUp />, module: "REVENUE" },
  { href: "/vendor-invoices", label: "Vendor invoices", icon: <IconFileText />, module: "INVOICES" },
];

const INSIGHTS: NavItem[] = [
  { href: "/reports", label: "Reports", icon: <IconChart />, module: "REPORTS" },
  { href: "/settings", label: "Settings", icon: <IconSettings />, module: "SETTINGS" },
];

const SECTIONS = [
  { label: "Workspace", items: NAV },
  { label: "Insights", items: INSIGHTS },
];

// Group landing pages must match exactly, or every child route would also
// light up the parent link.
const EXACT_ONLY = ["/recruitment", "/bench-sales"];

// Every expandable group's key, derived from NAV so a new group doesn't need
// a second hardcoded list kept in sync with the first.
const GROUP_KEYS = [...NAV, ...INSIGHTS].filter((item): item is Extract<NavItem, { key: string }> => "key" in item).map((item) => item.key);

export function SidebarNav({ userName, companyName }: { userName?: string | null; companyName?: string }) {
  const pathname = usePathname();
  const { can } = useCan();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(GROUP_KEYS.map((key) => [key, pathname.startsWith(`/${key}`)])),
  );

  // Close the mobile drawer whenever the route changes, so tapping a link
  // doesn't leave the overlay covering the page you just navigated to.
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  // Opening one group closes the others, keeping the nav short enough that
  // Settings stays reachable without scrolling.
  const openGroupExclusive = (key: string) =>
    setOpenGroups(() => Object.fromEntries(GROUP_KEYS.map((k) => [k, k === key])));

  const isActive = (href: string) =>
    EXACT_ONLY.includes(href) ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  const initials = (userName ?? "")
    .split(/[\s@.]/).filter(Boolean).slice(0, 2)
    .map((p) => p[0]?.toUpperCase()).join("") || "U";

  const nav = (
    <>
      <div className="px-5 pb-2 pt-5">
        <Link href="/dashboard" className="block">
          <Image
            src="/logo.png"
            alt="Invergis Technologies"
            width={180}
            height={59}
            priority
            unoptimized
            className="h-auto w-full max-w-[164px]"
          />
        </Link>
        <div className="mt-1.5 text-[12px] font-medium text-label">
          {companyName ?? "Invergis Workspace"}
        </div>
      </div>

      <nav className="px-3 pb-3">
        {SECTIONS.map((section) => {
          const items = section.items.filter((item) => can(item.module));
          // A role with nothing visible in a section doesn't get an empty heading.
          if (!items.length) return null;
          return (
            <div key={section.label}>
              <div className="sidebar-section">{section.label}</div>
              <div className="grid gap-0.5">
                {items.map((item) => {
                  if (!("children" in item)) {
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`sidebar-link ${active ? "sidebar-link-active" : "sidebar-link-idle"}`}
                      >
                        <span className="shrink-0 opacity-90">{item.icon}</span>
                        {item.label}
                      </Link>
                    );
                  }

                  const groupActive = pathname.startsWith(`/${item.key}`);
                  const isOpen = openGroups[item.key];

                  return (
                    <div key={item.key}>
                      <button
                        onClick={() => openGroupExclusive(item.key)}
                        className={`sidebar-link w-full text-left ${
                          groupActive && !isOpen ? "sidebar-link-active" : "sidebar-link-idle"
                        }`}
                      >
                        <span className="shrink-0 opacity-90">{item.icon}</span>
                        <span className="flex-1">{item.label}</span>
                        <IconChevronDown
                          size={15}
                          className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>

                      {isOpen && (
                        <div className="mt-0.5 grid gap-0.5 pb-1 pl-[27px]">
                          {item.children.map((child) => (
                            <Link
                              key={child.href}
                              href={child.href}
                              className={`sidebar-sublink ${
                                isActive(child.href)
                                  ? "font-semibold text-link"
                                  : "text-nav hover:bg-blue-soft hover:text-ink"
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
              </div>
            </div>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-soft text-[11px] font-bold text-blue">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-[12.5px] font-semibold text-ink" title={userName ?? undefined}>
              {userName ?? "Signed in"}
            </strong>
            <button
              onClick={async () => {
                // Revoke the refresh token server-side before dropping the
                // session cookie — otherwise "logout" only clears the
                // browser's session while the refresh token stays valid.
                await apiFetchClient.post("/api/auth/logout").catch(() => {});
                // redirect: true is deliberate — next-auth's redirect:false path
                // awaits an internal session refetch first, which re-renders the
                // still-authenticated current page and races our own navigation,
                // leaving the user looking logged in on /dashboard after clicking
                // Sign out. redirect:true does `window.location.href` directly,
                // with no intervening refetch.
                await signOut({ redirect: true, callbackUrl: "/login" });
              }}
              className="cursor-pointer border-0 bg-transparent p-0 text-[12px] text-muted transition-colors hover:text-link"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar — the sidebar itself is hidden below lg. */}
      <div className="sticky top-0 z-40 flex print:hidden items-center gap-3 border-b border-line bg-white px-4 py-3 lg:hidden">
        <button onClick={() => setMobileOpen(true)} className="text-ink" aria-label="Open navigation">
          <IconMenu />
        </button>
        <Image src="/logo.png" alt="Invergis" width={120} height={39} unoptimized className="h-7 w-auto" />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-[#F8FAFD]/80 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className="sidebar-shell absolute left-0 top-0 flex h-full w-[min(270px,85vw)] flex-col overflow-y-auto">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-10 text-muted hover:text-ink"
              aria-label="Close navigation"
            >
              <IconX />
            </button>
            {nav}
          </aside>
        </div>
      )}

      <aside className="sidebar-shell hidden h-screen w-[250px] shrink-0 flex-col overflow-y-auto lg:sticky lg:top-0 lg:flex">
        {nav}
      </aside>
    </>
  );
}
