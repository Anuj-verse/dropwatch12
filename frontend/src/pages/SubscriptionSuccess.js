import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { CheckCircle, Loader } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const SubscriptionSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const navigate = useNavigate();
  const { token, refreshUser } = useAuth();
  const [status, setStatus] = useState('checking');
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (sessionId && token) {
      pollPaymentStatus();
    }
  }, [sessionId, token]);

  const pollPaymentStatus = async () => {
    if (attempts >= 5) {
      setStatus('timeout');
      return;
    }

    try {
      const response = await axios.get(`${API}/subscription/status/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.payment_status === 'paid') {
        setStatus('success');
        await refreshUser();
      } else {
        setAttempts(prev => prev + 1);
        setTimeout(pollPaymentStatus, 2000);
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setAttempts(prev => prev + 1);
      setTimeout(pollPaymentStatus, 2000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center">
          {status === 'checking' && (
            <>
              <Loader data-testid="payment-checking-loader" className="w-16 h-16 text-emerald-600 mx-auto mb-4 animate-spin" />
              <h2 className="text-2xl font-bold font-outfit mb-2">Processing Payment...</h2>
              <p className="text-slate-600">Please wait while we confirm your subscription</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle data-testid="payment-success-icon" className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold font-outfit mb-2">Payment Successful!</h2>
              <p className="text-slate-600 mb-6">Your subscription has been upgraded to Pro</p>
              <Button
                data-testid="go-to-dashboard-button"
                onClick={() => navigate('/dashboard')}
                className="bg-emerald-600 hover:bg-emerald-700 rounded-full px-8"
              >
                Go to Dashboard
              </Button>
            </>
          )}

          {status === 'timeout' && (
            <>
              <h2 className="text-2xl font-bold font-outfit mb-2">Payment Processing</h2>
              <p className="text-slate-600 mb-6">
                Your payment is being processed. Please check your email for confirmation.
              </p>
              <Button
                data-testid="back-to-home-button"
                onClick={() => navigate('/')}
                className="bg-emerald-600 hover:bg-emerald-700 rounded-full px-8"
              >
                Back to Home
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};