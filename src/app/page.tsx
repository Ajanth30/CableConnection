import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, hasPrivilege } from "@/lib/auth";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  if (hasPrivilege(session.user.privileges, "dashboard")) {
    redirect("/dashboard");
  } else if (hasPrivilege(session.user.privileges, "payments")) {
    redirect("/dashboard/payments");
  } else {
    redirect("/dashboard");
  }
}
