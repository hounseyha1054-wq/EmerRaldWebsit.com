import { Client, Account, OAuthProvider } from 'appwrite';

const client = new Client()
  .setEndpoint(import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1')
  .setProject(import.meta.env.VITE_APPWRITE_PROJECT_ID || '6a79f6ad000b31365190');

export const account = new Account(client);
export { OAuthProvider };

/**
 * Redirect to Google OAuth via Appwrite.
 *
 * Uses the token flow: Appwrite sends the browser back to /oauth-callback
 * with `userId` and `secret` in the URL, and we exchange them for a session
 * there. The older createOAuth2Session flow relies on a cookie set on
 * Appwrite's domain, which Safari, Firefox and Chrome's third-party cookie
 * blocking throw away, so the user comes back "signed in" with no session.
 *
 * On failure Appwrite redirects to the same page with an `error` parameter.
 */
export const loginWithGoogle = () => {
  const callback = `${window.location.origin}/oauth-callback`;
  account.createOAuth2Token({
    provider: OAuthProvider.Google,
    success: callback,
    failure: callback,
  });
};

/**
 * Exchange the `userId` + `secret` from the OAuth redirect for a session,
 * then return the signed-in user. The secret works once only.
 */
export const completeOAuthLogin = async (userId, secret) => {
  await account.createSession({ userId, secret });
  return account.get();
};

/**
 * Get the currently logged-in Appwrite user, or null.
 */
export const getAppwriteUser = async () => {
  try {
    return await account.get();
  } catch {
    return null;
  }
};

/**
 * Check whether the Appwrite session is still valid.
 * Returns true or false, or null when it could not be checked (for example
 * the network is down), so callers do not sign people out on a bad connection.
 */
export const hasAppwriteSession = async () => {
  try {
    await account.get();
    return true;
  } catch (err) {
    return err?.code === 401 ? false : null;
  }
};

/**
 * Sign out from Appwrite session.
 */
export const logoutAppwrite = async () => {
  try {
    await account.deleteSession({ sessionId: 'current' });
  } catch {
    // session may already be gone
  }
};
