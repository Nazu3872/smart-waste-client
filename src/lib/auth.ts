import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is not set. Add it to client/.env.local (or the Vercel project environment variables).");
}

const mongoDbName = process.env.MONGODB_DB || "smart-waste";
const baseURL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
const googleClientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();

// Reuse the MongoClient across dev hot-reloads to avoid opening a connection per reload.
const globalForAuth = globalThis as unknown as { __smartwasteMongo?: MongoClient };
const mongoClient = globalForAuth.__smartwasteMongo ?? new MongoClient(mongoUri);
if (process.env.NODE_ENV !== "production") globalForAuth.__smartwasteMongo = mongoClient;

const db = mongoClient.db(mongoDbName);

export const auth = betterAuth({
  appName: "SmartWaste",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: mongodbAdapter(db, { client: mongoClient }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      // Users can edit their phone number, but never their own role or active flag.
      phoneNumber: { type: "string", required: false, defaultValue: "", input: true },
      role: { type: "string", required: false, defaultValue: "customer", input: false },
      isActive: { type: "boolean", required: false, defaultValue: true, input: false },
    },
  },
  plugins: [
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: "1h",
      },
    }),
  ],
  trustedOrigins: Array.from(
    new Set([baseURL, process.env.NEXT_PUBLIC_APP_URL || baseURL, "http://localhost:3000"].filter(Boolean))
  ),
});

export type Auth = typeof auth;
