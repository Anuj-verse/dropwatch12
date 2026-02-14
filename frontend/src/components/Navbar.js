import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Search, Bell, User, LogOut } from 'lucide-react';

export const Navbar = ({ onAuthClick }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-40 backdrop-blur-xl bg-white/70 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <Search className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold font-outfit text-slate-900">DropWatch</span>
          </Link>

          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <Button
                  data-testid="nav-search-button"
                  variant="ghost"
                  onClick={() => navigate('/search')}
                  className="hidden sm:flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Search
                </Button>
                <Button
                  data-testid="nav-dashboard-button"
                  variant="ghost"
                  onClick={() => navigate('/dashboard')}
                  className="flex items-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  Dashboard
                </Button>
                <Button
                  data-testid="nav-profile-button"
                  variant="ghost"
                  onClick={() => navigate('/pricing')}
                  className="flex items-center gap-2"
                >
                  <User className="w-4 h-4" />
                  {user?.subscription_plan === 'pro' ? 'Pro' : 'Free'}
                </Button>
                <Button
                  data-testid="nav-logout-button"
                  variant="ghost"
                  onClick={handleLogout}
                  className="flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  data-testid="nav-search-button"
                  variant="ghost"
                  onClick={() => navigate('/search')}
                >
                  Search
                </Button>
                <Button
                  data-testid="nav-login-button"
                  onClick={onAuthClick}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6"
                >
                  Log In
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};