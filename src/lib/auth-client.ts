import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { Auth } from "./auth";

/**
 * Better Auth browser client.
 * `inferAdditionalFields<Auth>()` brings `role`, `phoneNumber` and `isActive`
 * onto `session.user` / sign-up payloads without importing any server code.
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<Auth>()],
});

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  phoneNumber?: string;
  role: "customer" | "operator" | "admin";
  isActive?: boolean;
};

export type AppSession = {
  user: SessionUser;
  session: { id: string; expiresAt: Date | string; [key: string]: unknown };
};
