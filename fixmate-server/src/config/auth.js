
import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

import { admin as adminPlugin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";

import {
  defaultStatements,
  adminAc,
} from "better-auth/plugins/admin/access";

// =====================================
// 1. Environment Variables Validation
// =====================================

const requiredEnv = [
  "MONGODB_URI",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`${key} is missing from environment variables.`);
  }
}

// =====================================
// 2. MongoDB Connection
// =====================================

export const mongoClient = new MongoClient(
  process.env.MONGODB_URI
);

const db = mongoClient.db();

// =====================================
// 3. FixMate Role & Access Control
// =====================================

const statement = {
  ...defaultStatements,
  fixmate: ["access"],
};

const ac = createAccessControl(statement);

const adminRole = ac.newRole({
  ...adminAc.statements,
  fixmate: ["access"],
});

const customerRole = ac.newRole({
  fixmate: ["access"],
});

const technicianRole = ac.newRole({
  fixmate: ["access"],
});

// =====================================
// 4. Trusted Origins
// =====================================

const trustedOrigins = [
  // Production Frontend
  "https://fix-mate-bice.vercel.app",

  // Current Vercel Preview Deployment
  "https://fix-mate-r4bomlw8r-ai-web-engineering.vercel.app",

  // Local Development
  "http://localhost:3000",

  // Additional Client URLs from Render
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean),
];

// =====================================
// 5. Better Auth Configuration
// =====================================

const auth = betterAuth({
  database: mongodbAdapter(db, {
    client: mongoClient,
  }),

  secret: process.env.BETTER_AUTH_SECRET,

  // IMPORTANT:
  // This must be the public Frontend URL,
  // because Better Auth requests go through
  // the Next.js rewrite proxy.

  baseURL: process.env.BETTER_AUTH_URL,

  trustedOrigins,

  emailAndPassword: {
    enabled: true,
  },

  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
      },

      area: {
        type: "string",
        required: false,
      },

      bio: {
        type: "string",
        required: false,
      },
    },
  },

  plugins: [
    adminPlugin({
      defaultRole: "customer",

      ac,

      roles: {
        admin: adminRole,
        customer: customerRole,
        technician: technicianRole,
      },
    }),
  ],
});

export default auth;
