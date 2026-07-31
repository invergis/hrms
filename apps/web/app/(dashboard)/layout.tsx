import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

// Shell for the protected app area. Full Sidebar navigation (Employees,
// Payroll, Expenses, Revenue, Reports, Settings) fills in as each of those
// modules lands — for now it links only to what's built.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 border-r border-border bg-white p-4">
        <div className="mb-6 text-sm font-semibold">Invergis HRMS</div>
        <nav className="space-y-1 text-sm">
          <a href="/dashboard" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Dashboard
          </a>
          <a href="/employees" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Employees
          </a>
          <a href="/recruitment" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Recruitment
          </a>
          <a href="/payroll" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Payroll
          </a>
          <a href="/expenses" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Expenses
          </a>
          <a href="/revenue" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Revenue
          </a>
          <a href="/reports" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Reports
          </a>
          <a href="/settings" className="block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-50">
            Settings
          </a>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
