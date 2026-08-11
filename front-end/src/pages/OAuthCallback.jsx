import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAppwriteUser } from '../lib/appwrite';
import { useAuth } from '../context/AuthContext';

const OAuthCallback = () => {
  const navigate = useNavigate();
  const { loginWithAppwrite } = useAuth();

  useEffect(() => {
    const finish = async () => {
      let appwriteUser = null;

      // Retry a few times (session cookie can be slightly delayed)
      for (let i = 0; i < 5; i++) {
        appwriteUser = await getAppwriteUser();
        if (appwriteUser) break;
        await new Promise((r) => setTimeout(r, 300));
      }

      if (appwriteUser) {
        await loginWithAppwrite(appwriteUser);
      } else {
        console.error('OAuth succeeded but no Appwrite session found');
      }

      navigate('/', { replace: true });
    };

    finish();
  }, [navigate, loginWithAppwrite]);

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