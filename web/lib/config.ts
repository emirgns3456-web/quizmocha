const apiBase =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") ?? "http://localhost:8080";

// Public inbox shown on the Report a Problem and Contact pages. Override with
// NEXT_PUBLIC_SUPPORT_EMAIL in production if you route a different address.
// The legacy quizmocha.com mailbox is not used; quizzes live on .com.tr.
const rawSupportEmail =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "destek@quizmocha.com.tr";
const supportEmail = /^destek@quizmocha\.com$/i.test(rawSupportEmail)
  ? "destek@quizmocha.com.tr"
  : rawSupportEmail;

export const config = {
  apiBase,
  wsBase: apiBase.replace(/^http/, "ws"),
  supportEmail,
};
