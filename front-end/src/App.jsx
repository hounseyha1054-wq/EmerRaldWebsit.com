import { useState } from 'react';
import Navbar from './Components/Navbar';
import Footer from './Components/Footer';
import Homepage from './pages/Homepage';
import CookieBanner from './Components/CookieBanner';
import AuthModal from './Components/AuthModal';
import BackToTop from './Components/BackToTop';
import OAuthCallback from './pages/OAuthCallback';
import PaymentResult from './pages/PaymentResult';
import NotFound from './pages/NotFound';
import NotificationContainer from './Components/NotificationContainer';
import { Routes, Route } from 'react-router-dom';

export const Url_backend = import.meta.env.VITE_BACKEND_URL || 'https://emerraldwebsit-com-3.onrender.com';

const App = () => {
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <div className="bg-zinc-950 min-h-screen">
      <NotificationContainer />

      <Navbar onAuthOpen={() => setAuthOpen(true)} />

      <Routes>
        <Route path="/" element={<Homepage onAuthRequired={() => setAuthOpen(true)} />} />
        <Route path="/oauth-callback" element={<OAuthCallback />} />
        <Route path="/payment/success" element={<PaymentResult />} />
        <Route path="/payment/cancel" element={<PaymentResult cancelled />} />
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Footer />
      <BackToTop />
      <CookieBanner />

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  );
};

export default App;
