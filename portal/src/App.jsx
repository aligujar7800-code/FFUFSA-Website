import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, matchPath } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PortalNavbar from './components/PortalNavbar';
import ProductLoader from './components/ProductLoader';
import ProductsCatalog from './pages/ProductsCatalog';
import Dashboard from './pages/Dashboard';
import Checkout from './pages/Checkout';
import LogIn from './pages/LogIn';
import SignUp from './pages/SignUp';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import { BUSINESS_PRODUCTS } from './data/productsCatalog';

function isProductLoaderRoute(pathname) {
  const match = matchPath('/products/:productId?', pathname);
  if (!match) return false;
  const { productId } = match.params;
  if (!productId) return true;
  return BUSINESS_PRODUCTS.some((p) => p.id === productId);
}

function PortalShell() {
  const location = useLocation();
  const [displayedLocation, setDisplayedLocation] = useState(location);

  useEffect(() => {
    // Only defer swapping the rendered route when transitioning into a route covered by ProductLoader
    if (location.pathname === displayedLocation.pathname) {
      setDisplayedLocation(location);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !isProductLoaderRoute(location.pathname)) {
      setDisplayedLocation(location);
    }
  }, [location, displayedLocation.pathname]);

  const handleLoaderCovered = useCallback(() => {
    setDisplayedLocation(location);
  }, [location]);

  return (
    <>
      <ProductLoader onCovered={handleLoaderCovered} />
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#040508' }}>
        <PortalNavbar />
        <div style={{ flex: 1 }}>
          <Routes location={displayedLocation}>
            <Route path="/products/:productId?" element={<ProductsCatalog />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/login" element={<LogIn />} />
            <Route path="/log-in" element={<LogIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/sign-up" element={<SignUp />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<Navigate to="/products" replace />} />
          </Routes>
        </div>
        <footer className="portal-footer">
          <div className="portal-shell" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <span>© {new Date().getFullYear()} FFUFSA · Business Systems &amp; Cloud Platforms</span>
            <div style={{ display: 'flex', gap: 18 }}>
              <a href="/">Home</a>
              <a href="/work">Our Work</a>
              <a href="/services">Services</a>
              <a href="/contact">Contact</a>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PortalShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
