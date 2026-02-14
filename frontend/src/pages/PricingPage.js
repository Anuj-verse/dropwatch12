import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Check, Zap } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const PricingPage = ({ onAuthClick }) => {
  const { user, token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    if (!isAuthenticated) {
      onAuthClick();
      return;
    }

    if (user?.subscription_plan === 'pro') {
      toast.info('You are already on the Pro plan!');
      return;
    }

    setLoading(true);
    try {
      const originUrl = window.location.origin;
      const response = await axios.post(
        `${API}/subscription/create-checkout`,
        { plan: 'pro', origin_url: originUrl },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Failed to create checkout session');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold font-outfit mb-4">Choose Your Plan</h1>
          <p className="text-xl text-slate-600">Start free, upgrade when you need more tracking power</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <Card className="border-2 border-slate-200">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold font-outfit mb-2">Free</h3>
              <p className="text-5xl font-bold font-outfit text-slate-900 mb-2">
                $0
                <span className="text-xl text-slate-600 font-normal">/month</span>
              </p>
              <p className="text-slate-600 mb-6">Perfect for casual shoppers</p>

              <ul className="space-y-4 mb-8">
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Track up to <strong>3 products</strong></span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Price comparison across Amazon, Flipkart & Croma</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Price history graphs</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Price drop alerts</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Basic support</span>
                </li>
              </ul>

              <Button
                data-testid="free-plan-button"
                disabled={user?.subscription_plan === 'free'}
                onClick={!isAuthenticated ? onAuthClick : undefined}
                className="w-full h-12 rounded-full font-semibold"
                variant="outline"
              >
                {user?.subscription_plan === 'free' ? 'Current Plan' : 'Get Started'}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-4 border-emerald-600 relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 px-4 py-1 rounded-bl-xl font-semibold text-sm">
              POPULAR
            </div>
            <CardContent className="p-8 bg-gradient-to-br from-emerald-50 to-white">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-6 h-6 text-emerald-600" />
                <h3 className="text-2xl font-bold font-outfit">Pro</h3>
              </div>
              <p className="text-5xl font-bold font-outfit text-emerald-600 mb-2">
                $9.99
                <span className="text-xl text-slate-600 font-normal">/month</span>
              </p>
              <p className="text-slate-600 mb-6">For serious deal hunters</p>

              <ul className="space-y-4 mb-8">
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Track up to <strong>50 products</strong></span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>All Free plan features</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Advanced price analytics</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Priority alerts</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <span>Priority support</span>
                </li>
              </ul>

              <Button
                data-testid="pro-plan-button"
                onClick={handleUpgrade}
                disabled={loading || user?.subscription_plan === 'pro'}
                className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-semibold shadow-lg hover:shadow-xl transition-all"
              >
                {loading ? 'Processing...' : user?.subscription_plan === 'pro' ? 'Current Plan' : 'Upgrade to Pro'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 text-center">
          <p className="text-slate-600">
            All plans include secure payment processing via Stripe
          </p>
        </div>
      </div>
    </div>
  );
};