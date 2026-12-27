/**
 * DEMO-ONLY CLIENT AUTHENTICATION BOUNDARY.
 *
 * Notice: Client-side JavaScript authentication CANNOT protect secrets or real data.
 * In production, replace this service with server-side HttpOnly session cookies,
 * bcrypt/Argon2 password hashing, RBAC enforcement, and rate-limited API routes.
 */

export const DEMO_AUTH_CONFIG = {
  isDemoOnly: true,
  demoEmail: "admin@akashmedicals.demo",
  // Intentional public demonstration credential — never used for real accounts
  demoPasscode: "akash2026",
  sessionStorageKey: "akash_medicals_demo_admin_authed",
} as const;

export const demoAuthService = {
  isAuthenticated(): boolean {
    if (typeof window === "undefined") return false;
    try {
      return (
        window.sessionStorage.getItem(DEMO_AUTH_CONFIG.sessionStorageKey) ===
        "true"
      );
    } catch {
      return false;
    }
  },

  login(email: string, passcode: string): { ok: boolean; message?: string } {
    const normalizedEmail = email.trim().toLowerCase();
    if (
      normalizedEmail === DEMO_AUTH_CONFIG.demoEmail &&
      passcode === DEMO_AUTH_CONFIG.demoPasscode
    ) {
      try {
        window.sessionStorage.setItem(
          DEMO_AUTH_CONFIG.sessionStorageKey,
          "true"
        );
      } catch {
        // Ignore
      }
      return { ok: true };
    }
    return {
      ok: false,
      message: `Use demo credentials: ${DEMO_AUTH_CONFIG.demoEmail} / ${DEMO_AUTH_CONFIG.demoPasscode}`,
    };
  },

  logout(): void {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(DEMO_AUTH_CONFIG.sessionStorageKey);
    } catch {
      // Ignore
    }
  },
};
