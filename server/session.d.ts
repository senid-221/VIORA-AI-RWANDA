import type { VioraUser } from "./googleAuth";

declare module "cookie-session" {
  interface CookieSessionObject {
    oauthState?: string;
    authMode?: "login" | "signup";
    returnTo?: string;
    user?: VioraUser;
  }
}
