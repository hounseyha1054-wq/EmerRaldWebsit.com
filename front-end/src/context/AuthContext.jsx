import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import axios from 'axios';
import { useNotification } from './NotificationContext';
import { Url_backend } from '../App';
import { getAppwriteUser, hasAppwriteSession, logoutAppwrite } from '../lib/appwrite';

export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

/* ── helpers ────────────────────────────────────────── */
const readStorage = () => {
  try {
    const t = localStorage.getItem('eb_token');
    const u = localStorage.getItem('eb_user');
    return { token: t || '', user: u ? JSON.parse(u) : null };
  } catch {
    return { token: '', user: null };
  }
};

const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(readStorage().token);
  const [user,  setUser]  = useState(readStorage().user);
  const notify = useNotification();

  /* On mount — sync with the Appwrite session (Google sign-in) */
  useEffect(() => {
    const checkAppwrite = async () => {
      if (token === 'appwrite_session') {
        // Signed in with Google earlier: sign out here if that session has
        // expired or was revoked. Unknown (offline) leaves things as they are.
        if ((await hasAppwriteSession()) === false) {
          setToken('');
          setUser(null);
          localStorage.removeItem('eb_token');
          localStorage.removeItem('eb_user');
        }
        return;
      }
      if (token) return;                      // already logged in via email/password
      if (window.location.pathname === '/oauth-callback') return; // handled there
      const appwriteUser = await getAppwriteUser();
      if (appwriteUser) {
        const u = {
          id:       appwriteUser.$id,
          name:     appwriteUser.name,
          email:    appwriteUser.email,
          provider: 'google',
        };
        setUser(u);
        setToken('appwrite_session');         // sentinel so isLoggedIn is true
        localStorage.setItem('eb_user',  JSON.stringify(u));
        localStorage.setItem('eb_token', 'appwrite_session');
      }
    };
    checkAppwrite();
  }, []);

  /* ── persist helpers ── */
  const persist = (tkn, usr) => {
    setToken(tkn);
    setUser(usr);
    localStorage.setItem('eb_token', tkn);
    localStorage.setItem('eb_user',  JSON.stringify(usr));
  };

  const clear = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('eb_token');
    localStorage.removeItem('eb_user');
  };

  /* ── email/password register ── */
  const register = useCallback(async (name, email, password) => {
    try {
      const res = await axios.post(`${Url_backend}/api/user/register`, { name, email, password });
      if (res.data.success) {
        persist(res.data.token, res.data.user);
        notify.success('Welcome to Emerald Bistro!');
        return true;
      }
      notify.error(res.data.message);
      return false;
    } catch (err) {
      notify.error(err.response?.data?.message || 'Registration failed');
      return false;
    }
  }, []);

  /* ── email/password login ── */
  const login = useCallback(async (email, password) => {
    try {
      const res = await axios.post(`${Url_backend}/api/user/login`, { email, password });
      if (res.data.success) {
        persist(res.data.token, res.data.user);
        notify.success(`Welcome back, ${res.data.user.name}!`);
        return true;
      }
      notify.error(res.data.message);
      return false;
    } catch (err) {
      notify.error(err.response?.data?.message || 'Login failed');
      return false;
    }
  }, []);

  /* ── called by OAuthCallback after Appwrite Google session ── */
  const loginWithAppwrite = useCallback(async (appwriteUser) => {
    const u = {
      id:       appwriteUser.$id,
      name:     appwriteUser.name,
      email:    appwriteUser.email,
      provider: 'google',
    };
    persist('appwrite_session', u);
    notify.success(`Welcome, ${u.name}!`);
  }, []);

  /* ── logout (handles both email/password and Google) ── */
  const logout = useCallback(async () => {
    if (user?.provider === 'google') {
      await logoutAppwrite();
    }
    clear();
    notify.success('Signed out successfully');
  }, [user]);

  return (
    <AuthContext.Provider value={{
      token,
      user,
      register,
      login,
      loginWithAppwrite,
      logout,
      isLoggedIn: !!token,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
