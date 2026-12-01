import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const clerk = clerkMiddleware();

// E2E_DISABLE_CLERK=1 (set only by playwright.config.ts) skips Clerk: on a dev
// instance every fresh browser otherwise round-trips to Clerk's handshake.
const proxy: typeof clerk = (req, event) =>
  process.env.E2E_DISABLE_CLERK === "1" ? NextResponse.next() : clerk(req, event);

export default proxy;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
