import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { MongoClient, type Db } from "mongodb";

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is not set. Add it to client/.env.local (or the Vercel project environment variables).");
}

const mongoDbName = process.env.MONGODB_DB || "smart-waste";
const baseURL = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
const googleClientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();

function createAuth(db: Db, mongoClient: MongoClient) {
  return betterAuth({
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
}

export type Auth = ReturnType<typeof createAuth>;

type AuthState = { auth: Auth; client: MongoClient };

// Cache on globalThis so dev hot reloads and warm serverless instances reuse one pool.
// The MongoDB driver permanently closes a topology when its first connect attempt fails,
// so we connect explicitly, clear the cache on failure, and let the route retry.
const globalForAuth = globalThis as unknown as { __smartwasteAuth?: Promise<AuthState> | null };

async function connectAuth(): Promise<AuthState> {
  const client = new MongoClient(mongoUri as string, {
    connectTimeoutMS: 10_000,
    serverSelectionTimeoutMS: 10_000,
  });
  try {
    await client.connect();
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  }
  return { auth: createAuth(client.db(mongoDbName), client), client };
}

export async function getAuth(): Promise<Auth> {
  if (!globalForAuth.__smartwasteAuth) {
    globalForAuth.__smartwasteAuth = connectAuth().catch((error) => {
      globalForAuth.__smartwasteAuth = null;
      throw error;
    });
  }
  const state = await globalForAuth.__smartwasteAuth;
  return state.auth;
}

/** Drop the cached client so the next request opens a fresh MongoDB connection. */
export async function resetAuth(): Promise<void> {
  const pending = globalForAuth.__smartwasteAuth;
  globalForAuth.__smartwasteAuth = null;
  if (!pending) return;
  try {
    const state = await pending;
    await state.client.close().catch(() => {});
  } catch {
    // The connection attempt failed and already closed its own client.
  }
}
