import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SidebarNav } from "@/components/sidebar-nav";

// Uses auth() rather than decoding the cookie by hand: Auth.js v5 salts and
// names its session cookie in a version-specific way, and getting it wrong
// silently fails the session check, causing a redirect loop against middleware.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");
  // Middleware normally catches this first; this is a second line of defence
  // so a stale session can never render a page whose requests all 401.
  if ((session as { error?: string }).error === "RefreshAccessTokenError") {
    redirect("/login?expired=1");
  }

  return (
    // Flex rather than a fixed grid column, so the sidebar can collapse out
    // entirely on mobile and the main area reclaims the full width.
    <div className="flex min-h-screen flex-col bg-bg lg:flex-row">
      <SidebarNav userName={session.user?.email} />
      <main className="min-w-0 flex-1 bg-white px-[clamp(16px,3vw,38px)] pb-10 pt-[clamp(18px,2.5vw,28px)]">
        <div className="mx-auto w-full max-w-[1600px]">{children}</div>
      </main>
    </div>
  );
}
