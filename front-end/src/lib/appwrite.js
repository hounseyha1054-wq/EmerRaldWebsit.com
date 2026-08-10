import { Client, Account, OAuthProvider } from 'appwrite';

const client = new Client()
  .setEndpoint(import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1')
  .setProject(import.meta.env.VITE_APPWRITE_PROJECT_ID || '6a79f6ad000b31365190');

export const account = new Account(client);
export { OAuthProvider };

/**
 * Redirect to Google OAuth via Appwrite.
 * successUrl / failureUrl are where Appwrite redirects back after auth.
 */
export const loginWithGoogle = () => {
  const base = window.location.origin;
  account.createOAuth2Session(
    OAuthProvider.Google,
    `${base}/oauth-callback`,   // success — we handle the session here
    `${base}/`                  // failure — back to home
  );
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
 * Sign out from Appwrite session.
 */
export const logoutAppwrite = async () => {
  try {
    await account.deleteSession('current');
  } catch {
    // session may already be gone
  }
};
