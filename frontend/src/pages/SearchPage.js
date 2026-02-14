import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import { Search, ExternalLink, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const SearchPage = () => {
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    searchProducts('');
  }, []);

  const searchProducts = async (searchQuery) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/products/search`, {
        params: { q: searchQuery }
      });
      setProducts(response.data);
    } catch (error) {
      toast.error('Failed to search products');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    searchProducts(query);
  };

  const getLowestPrice = (prices) => {
    if (!prices || prices.length === 0) return null;
    return Math.min(...prices.map(p => p.price));
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold font-outfit mb-4">Search Products</h1>
          <p className="text-lg text-slate-600">Compare prices across multiple stores</p>
        </div>

        <form onSubmit={handleSearch} className="mb-8">
          <div className="flex gap-4">
            <Input
              data-testid="search-input"
              type="text"
              placeholder="Search for products... (e.g., iPhone 15, MacBook Pro)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-14 text-lg rounded-xl bg-white"
            />
            <Button
              data-testid="search-button"
              type="submit"
              disabled={loading}
              className="h-14 px-8 bg-emerald-600 hover:bg-emerald-700 rounded-xl"
            >
              <Search className="w-5 h-5" />
            </Button>
          </div>
        </form>

        {loading ? (
          <div data-testid="search-loading" className="text-center py-12">
            <p className="text-lg text-slate-600">Searching...</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => {
              const lowestPrice = getLowestPrice(product.prices);
              return (
                <Card
                  key={product.product_id}
                  data-testid={`product-card-${product.product_id}`}
                  className="product-card overflow-hidden cursor-pointer"
                  onClick={() => navigate(`/product/${product.product_id}`)}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-48 object-cover"
                  />
                  <CardContent className="p-6">
                    <h3 className="text-xl font-semibold font-outfit mb-2">{product.name}</h3>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm text-slate-600">Starting from</p>
                        <p className="text-3xl font-bold font-outfit text-emerald-600">
                          ₹{lowestPrice?.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-slate-600">{product.prices?.length || 0} stores</p>
                      </div>
                    </div>
                    <Button
                      data-testid={`view-details-button-${product.product_id}`}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/product/${product.product_id}`);
                      }}
                    >
                      View Details
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};