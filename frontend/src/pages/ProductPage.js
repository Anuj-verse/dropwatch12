import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { ExternalLink, Heart, TrendingDown, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const ProductPage = ({ onAuthClick }) => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user, token, isAuthenticated } = useAuth();
  const [product, setProduct] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tracking, setTracking] = useState(false);
  const [isTracked, setIsTracked] = useState(false);

  useEffect(() => {
    fetchProduct();
    fetchHistory();
    if (isAuthenticated) {
      checkIfTracked();
    }
  }, [productId, isAuthenticated]);

  const fetchProduct = async () => {
    try {
      const response = await axios.get(`${API}/products/${productId}`);
      setProduct(response.data);
    } catch (error) {
      toast.error('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/products/${productId}/history`);
      setHistory(response.data);
    } catch (error) {
      console.error('Failed to load history');
    }
  };

  const checkIfTracked = async () => {
    try {
      const response = await axios.get(`${API}/track/list`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const tracked = response.data.find(p => p.product_id === productId);
      setIsTracked(!!tracked);
    } catch (error) {
      console.error('Failed to check tracking status');
    }
  };

  const handleTrack = async () => {
    if (!isAuthenticated) {
      onAuthClick();
      return;
    }

    setTracking(true);
    try {
      await axios.post(`${API}/track?product_id=${productId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Product tracked successfully!');
      setIsTracked(true);
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Track limit reached. Please upgrade your plan.');
        navigate('/pricing');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to track product');
      }
    } finally {
      setTracking(false);
    }
  };

  const handleUntrack = async () => {
    setTracking(true);
    try {
      await axios.delete(`${API}/track/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Product untracked');
      setIsTracked(false);
    } catch (error) {
      toast.error('Failed to untrack product');
    } finally {
      setTracking(false);
    }
  };

  const getLowestPrice = () => {
    if (!product?.prices || product.prices.length === 0) return null;
    return product.prices.reduce((min, p) => p.price < min.price ? p : min);
  };

  const formatHistoryData = () => {
    const grouped = {};
    history.forEach(item => {
      const date = new Date(item.timestamp).toLocaleDateString();
      if (!grouped[date]) {
        grouped[date] = {};
      }
      grouped[date][item.source] = item.price;
    });

    return Object.entries(grouped).map(([date, sources]) => ({
      date,
      ...sources
    })).slice(-14);
  };

  if (loading) {
    return (
      <div data-testid="product-loading" className="min-h-screen flex items-center justify-center">
        <p className="text-lg">Loading...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg">Product not found</p>
      </div>
    );
  }

  const lowestPrice = getLowestPrice();
  const chartData = formatHistoryData();

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <Button
          data-testid="back-button"
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <div>
            <img
              src={product.image}
              alt={product.name}
              className="w-full max-w-md mx-auto rounded-2xl shadow-lg"
            />
          </div>
          <div>
            <h1 className="text-4xl font-bold font-outfit mb-4">{product.name}</h1>
            <div className="mb-6">
              <p className="text-sm text-slate-600 mb-2">Best Price</p>
              <p className="text-5xl font-bold font-outfit text-emerald-600">
                ₹{lowestPrice?.price.toFixed(2)}
              </p>
              <p className="text-sm text-slate-600 mt-1">at {lowestPrice?.source}</p>
            </div>

            <div className="flex gap-4 mb-8">
              {isTracked ? (
                <Button
                  data-testid="untrack-button"
                  onClick={handleUntrack}
                  disabled={tracking}
                  variant="outline"
                  className="rounded-full px-6 h-12"
                >
                  <Heart className="w-5 h-5 mr-2 fill-red-500 text-red-500" />
                  Tracked
                </Button>
              ) : (
                <Button
                  data-testid="track-button"
                  onClick={handleTrack}
                  disabled={tracking}
                  className="bg-indigo-700 hover:bg-indigo-800 rounded-full px-6 h-12"
                >
                  <Heart className="w-5 h-5 mr-2" />
                  Track This Product
                </Button>
              )}
            </div>

            <Card>
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold font-outfit mb-4">Price Comparison</h3>
                <div className="space-y-3">
                  {product.prices?.map((price, index) => (
                    <div
                      key={index}
                      data-testid={`price-row-${price.source}`}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-xl"
                    >
                      <div>
                        <p className="font-semibold">{price.source}</p>
                        <p className="text-2xl font-bold font-outfit text-emerald-600">
                          ₹{price.price.toFixed(2)}
                        </p>
                      </div>
                      <Button
                        data-testid={`buy-button-${price.source}`}
                        onClick={() => window.open(price.affiliate_url, '_blank')}
                        className="bg-emerald-600 hover:bg-emerald-700 rounded-full"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Buy Now
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {chartData.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h3 className="text-2xl font-semibold font-outfit mb-6">Price History</h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="Amazon" stroke="#10B981" fill="#10B98120" />
                  <Area type="monotone" dataKey="Flipkart" stroke="#4338ca" fill="#4338ca20" />
                  <Area type="monotone" dataKey="Croma" stroke="#EF4444" fill="#EF444420" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};