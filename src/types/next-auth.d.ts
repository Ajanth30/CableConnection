import "next-auth";

declare module "next-auth" {
  interface User {
    role: string;
    privileges: string;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      privileges: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    privileges: string;
  }
}
