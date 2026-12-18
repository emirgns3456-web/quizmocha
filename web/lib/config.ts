const apiBase =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") ?? "http://localhost:8080";

// Public inbox shown on the Report a Problem page. Override with
// NEXT_PUBLIC_SUPPORT_EMAIL in production if you route a different address.
const supportEmail =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "destek@quizmocha.com";

export const config = {
  apiBase,
  wsBase: apiBase.replace(/^http/, "ws"),
  supportEmail,
};
