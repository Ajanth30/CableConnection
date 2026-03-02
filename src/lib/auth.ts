import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const ALL_PRIVILEGES = [
  "dashboard",
  "customers",
  "packages",
  "subscriptions",
  "payments",
  "reports",
  "users",
] as const;

export type Privilege = (typeof ALL_PRIVILEGES)[number];

export function hasPrivilege(privileges: string | undefined | null, privilege: Privilege): boolean {
  if (!privileges) return false;
  if (privileges === "all") return true;
  return privileges.split(",").map((p) => p.trim()).includes(privilege);
}

export function getPrivilegeList(privileges: string | undefined | null): string[] {
  if (!privileges) return [];
  if (privileges === "all") return [...ALL_PRIVILEGES];
  return privileges.split(",").map((p) => p.trim()).filter(Boolean);
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.isActive) return null;

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          privileges: user.role === "admin" ? "all" : user.privileges,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id!;
        token.privileges = user.privileges;
      }
      if (!token.privileges && token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { role: true, privileges: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.privileges = dbUser.role === "admin" ? "all" : dbUser.privileges;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role;
        session.user.id = token.id;
        session.user.privileges = token.privileges;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};
