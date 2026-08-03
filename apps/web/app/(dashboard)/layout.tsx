import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/sidebar-nav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="grid min-h-screen grid-cols-[250px_1fr]">
      <SidebarNav userName={session.user?.email} />
      <main className="mx-auto w-full max-w-[1600px] overflow-hidden px-[clamp(18px,3vw,42px)] pb-[42px] pt-[25px]">
        {children}
      </main>
    </div>
  );
}
