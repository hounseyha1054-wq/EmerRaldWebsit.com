import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAppwriteUser } from '../lib/appwrite';
import { useAuth } from '../context/AuthContext';

/**
 * Appwrite redirects the user here after a successful Google OAuth login.
 * We read the Appwrite session, build a user object, and store it in AuthContext.
 */
const OAuthCallback = () => {
  const navigate = useNavigate();
  const { loginWithAppwrite } = useAuth();

  useEffect(() => {
    const finish = async () => {
      const appwriteUser = await getAppwriteUser();
      if (appwriteUser) {
        await loginWithAppwrite(appwriteUser);
      }
      navigate('/', { replace: true });
    };
    finish();
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent" />
        <p className="text-zinc-400 text-sm tracking-widest">SIGNING YOU IN...</p>
      </div>
    </div>
  );
};

export default OAuthCallback;
