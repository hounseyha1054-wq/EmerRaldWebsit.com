import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { completeOAuthLogin, getAppwriteUser } from '../lib/appwrite';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

/* Appwrite adds ?error={"message":...,"type":...,"code":...} on failure */
const readOAuthError = (raw) => {
  if (!raw) return '';
  try {
    return JSON.parse(raw).message || raw;
  } catch {
    return raw;
  }
};

const OAuthCallback = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { loginWithAppwrite } = useAuth();
  const notify = useNotification();
  const started = useRef(false);

  useEffect(() => {
    // The secret can be used once only, so never run this twice
    // (React StrictMode runs effects twice in development).
    if (started.current) return;
    started.current = true;

    const finish = async () => {
      const userId = params.get('userId');
      const secret = params.get('secret');
      const oauthError = readOAuthError(params.get('error'));

      try {
        let appwriteUser = null;

        if (userId && secret) {
          appwriteUser = await completeOAuthLogin(userId, secret);
        } else if (!oauthError) {
          // Opened without OAuth parameters — reuse a session if one exists.
          appwriteUser = await getAppwriteUser();
        }

        if (appwriteUser) {
          await loginWithAppwrite(appwriteUser);
        } else {
          console.error('Google sign-in failed:', oauthError || 'no session returned');
          notify.error(
            oauthError
              ? `Google sign-in failed: ${oauthError}`
              : 'Google sign-in was not completed. Please try again.'
          );
        }
      } catch (err) {
        console.error('Google sign-in failed:', err);
        notify.error(`Google sign-in failed: ${err?.message || 'please try again.'}`);
      }

      navigate('/', { replace: true });
    };

    finish();
  }, [params, navigate, loginWithAppwrite, notify]);

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-center px-6" role="status">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-emerald-500 border-t-transparent" />
        <p className="font-serif text-2xl text-white mt-2">Signing you in</p>
        <p className="text-zinc-500 text-sm">One moment while we finish with Google…</p>
      </div>
    </div>
  );
};

export default OAuthCallback;
