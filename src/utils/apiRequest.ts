import { supabase } from "../supabase";

/**
 * Returns same-origin API headers and includes the current Supabase access token
 * when the user is signed in. Anonymous sandbox requests intentionally omit it
 * and are handled by the server's stricter guest rate limit.
 */
export async function getApiRequestHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error("Unable to verify your sign-in session. Please sign in again.");
  }

  if (data.session?.access_token) {
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }

  return headers;
}
