import { createContext, useContext, useState } from 'react';

export const CookieContext = createContext();
export const useCookies = () => useContext(CookieContext);

const KEY = 'eb_cookies';

const CookieProvider = ({ children }) => {
  // 'accepted' | 'declined' | null (not answered yet)
  const [choice, setChoice] = useState(() => localStorage.getItem(KEY));

  const accept = () => {
    localStorage.setItem(KEY, 'accepted');
    setChoice('accepted');
  };

  const decline = () => {
    localStorage.setItem(KEY, 'declined');
    setChoice('declined');
  };

  /* Forget the answer so the banner asks again (footer "Cookie preferences"). */
  const reset = () => {
    localStorage.removeItem(KEY);
    setChoice(null);
  };

  return (
    <CookieContext.Provider
      value={{ accepted: choice === 'accepted', pending: choice === null, accept, decline, reset }}
    >
      {children}
    </CookieContext.Provider>
  );
};

export default CookieProvider;
