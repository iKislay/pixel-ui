import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";

// shortcut: no database, so the session lives in an encrypted cookie and cannot be revoked early; add one before accounts hold anything paid for
export const auth = betterAuth({
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
  plugins: [nextCookies()],
});
