import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Bell, TrendingDown, Trash2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const Dashboard = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [tracked, setTracked] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTracked();
    fetchAlerts();
  }, []);

  const fetchTracked = async () => {
    try {
      const response = await axios.get(`${API}/track/list`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTracked(response.data);
    } catch (error) {
      toast.error('Failed to load tracked products');
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await axios.get(`${API}/alerts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAlerts(response.data);
    } catch (error) {
      console.error('Failed to load alerts');
    }
  };

  const handleUntrack = async (productId) => {
    try {
      await axios.delete(`${API}/track/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Product untracked');
      fetchTracked();
    } catch (error) {
      toast.error('Failed to untrack product');
    }
  };

  const getLowestPrice = (prices) => {
    if (!prices || prices.length === 0) return null;
    return Math.min(...prices.map(p => p.price));
  };

  if (loading) {
    return (
      <div data-testid="dashboard-loading" className="min-h-screen flex items-center justify-center">
        <p className="text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold font-outfit mb-4">Dashboard</h1>
          <div className="flex items-center gap-4 text-slate-600">
            <p>Plan: <span className="font-semibold text-emerald-600">{user?.subscription_plan === 'pro' ? 'Pro' : 'Free'}</span></p>
            <p>Tracked: <span className="font-semibold">{tracked.length}/{user?.track_limit}</span></p>
            {user?.subscription_plan !== 'pro' && (
              <Button
                data-testid="upgrade-banner-button"
                onClick={() => navigate('/pricing')}
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 rounded-full"
              >
                Upgrade to Pro
              </Button>
            )}
          </div>
        </div>

        {alerts.length > 0 && (
          <Card className="mb-8 border-emerald-200 bg-emerald-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Bell className="w-6 h-6 text-emerald-600" />
                <h2 className="text-2xl font-semibold font-outfit">Price Drop Alerts</h2>
              </div>
              <div className="space-y-3">
                {alerts.slice(0, 5).map((alert) => (
                  <div
                    key={alert.id}
                    data-testid={`alert-${alert.id}`}
                    className="bg-white p-4 rounded-xl flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold">{alert.product_name}</p>
                      <p className="text-sm text-slate-600">
                        Price dropped from ₹{alert.old_price.toFixed(2)} to{' '}
                        <span className="text-emerald-600 font-semibold">₹{alert.new_price.toFixed(2)}</span>{' '}
                        on {alert.source}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(alert.created_at).toLocaleString()}
                      </p>
                    </div>
                    <Button
                      data-testid={`view-alert-product-${alert.product_id}`}
                      onClick={() => navigate(`/product/${alert.product_id}`)}
                      className="bg-emerald-600 hover:bg-emerald-700 rounded-full"
                    >
                      View
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-6">
            <h2 className="text-2xl font-semibold font-outfit mb-6">Tracked Products</h2>
            {tracked.length === 0 ? (
              <div data-testid="no-tracked-products" className="text-center py-12">
                <TrendingDown className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-lg text-slate-600 mb-4">No products tracked yet</p>
                <Button
                  data-testid="start-tracking-button"
                  onClick={() => navigate('/search')}
                  className="bg-emerald-600 hover:bg-emerald-700 rounded-full"
                >
                  Start Tracking
                </Button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tracked.map((product) => {
                  const lowestPrice = getLowestPrice(product.prices);
                  return (
                    <Card
                      key={product.product_id}
                      data-testid={`tracked-product-${product.product_id}`}
                      className="overflow-hidden product-card"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-48 object-cover cursor-pointer"
                        onClick={() => navigate(`/product/${product.product_id}`)}
                      />
                      <CardContent className="p-4">
                        <h3 className="text-lg font-semibold font-outfit mb-2">{product.name}</h3>
                        <p className="text-2xl font-bold font-outfit text-emerald-600 mb-4">
                          ₹{lowestPrice?.toFixed(2)}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            data-testid={`view-product-${product.product_id}`}
                            onClick={() => navigate(`/product/${product.product_id}`)}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 rounded-full"
                          >
                            View
                          </Button>
                          <Button
                            data-testid={`untrack-product-${product.product_id}`}
                            onClick={() => handleUntrack(product.product_id)}
                            variant="outline"
                            className="rounded-full"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};