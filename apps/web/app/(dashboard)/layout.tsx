import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/sidebar-nav";

// Uses auth() rather than decoding the cookie by hand: Auth.js v5 salts and
// names its session cookie in a way that's version-specific, and getting it
// wrong silently fails the session check, causing a redirect loop against
// middleware. auth() is the supported API and worth the one warning it logs.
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
