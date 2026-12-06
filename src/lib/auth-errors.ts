export function signInError(code?: string): string {
  if (code === "invalid_credentials") return "Email or password not recognized. If you joined with Google, use Google or choose Set / reset password below.";
  if (code === "email_not_confirmed") return "Confirm your email using the link in your inbox before signing in.";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "Too many attempts. Please wait a few minutes before trying again.";
  return "Sign-in could not finish. Please check your connection and try again.";
}