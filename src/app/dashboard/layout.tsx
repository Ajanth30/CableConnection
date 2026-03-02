import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";
import { headers } from "next/headers";

const routePrivilegeMap: Record<string, string> = {
  "/dashboard": "dashboard",
  "/dashboard/customers": "customers",
  "/dashboard/packages": "packages",
  "/dashboard/subscriptions": "subscriptions",
  "/dashboard/payments": "payments",
  "/dashboard/reports": "reports",
  "/dashboard/users": "users",
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const headerList = headers();
  const pathname = (headerList.get("x-invoke-path") || headerList.get("x-nextjs-page") || "")
    .replace(/\/\[.*\]$/, "");

  const matchedRoute = Object.keys(routePrivilegeMap)
    .sort((a, b) => b.length - a.length)
    .find((route) => pathname.startsWith(route));

  if (matchedRoute) {
    const requiredPrivilege = routePrivilegeMap[matchedRoute];
    if (requiredPrivilege === "users" && session.user.role !== "admin") {
      redirect("/dashboard");
    }
    if (requiredPrivilege !== "users" && !hasPrivilege(session.user.privileges, requiredPrivilege as any)) {
      const firstPriv = session.user.privileges.split(",")[0]?.trim();
      if (firstPriv === "payments") redirect("/dashboard/payments");
      redirect("/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <main className="lg:pl-64 pt-14 lg:pt-0">
        <div className="p-3 sm:p-4 md:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
