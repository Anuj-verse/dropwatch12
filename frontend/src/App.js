import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Toaster } from './components/ui/sonner';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { Landing } from './pages/Landing';
import { SearchPage } from './pages/SearchPage';
import { ProductPage } from './pages/ProductPage';
import { Dashboard } from './pages/Dashboard';
import { PricingPage } from './pages/PricingPage';
import { SubscriptionSuccess } from './pages/SubscriptionSuccess';
import './App.css';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/" />;
};

const AppContent = () => {
  const [showAuth, setShowAuth] = useState(false);

  return (
    <>
      <Navbar onAuthClick={() => setShowAuth(true)} />
      <Routes>
        <Route path="/" element={<Landing onAuthClick={() => setShowAuth(true)} />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/product/:productId" element={<ProductPage onAuthClick={() => setShowAuth(true)} />} />
        <Route path="/pricing" element={<PricingPage onAuthClick={() => setShowAuth(true)} />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subscription/success"
          element={
            <ProtectedRoute>
              <SubscriptionSuccess />
            </ProtectedRoute>
          }
        />
      </Routes>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      <Toaster position="top-right" />
    </>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;