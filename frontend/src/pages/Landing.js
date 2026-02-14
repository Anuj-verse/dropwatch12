import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Search, TrendingDown, Bell, BarChart3, Check } from 'lucide-react';
import { motion } from 'framer-motion';

export const Landing = ({ onAuthClick }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <section className="relative overflow-hidden gradient-hero py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-5xl md:text-7xl font-bold font-outfit tracking-tight text-slate-900 mb-6">
                Never Miss a
                <span className="text-emerald-600"> Price Drop</span>
              </h1>
              <p className="text-lg md:text-xl text-slate-600 mb-8 leading-relaxed">
                Track prices across Amazon, Flipkart & more. Get instant alerts when prices drop.
                Save money on every purchase.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  data-testid="hero-search-button"
                  onClick={() => navigate('/search')}
                  className="h-14 px-8 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-semibold text-lg cta-button"
                >
                  <Search className="w-5 h-5 mr-2" />
                  Start Searching
                </Button>
                <Button
                  data-testid="hero-how-it-works-button"
                  variant="outline"
                  onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                  className="h-14 px-8 rounded-full font-medium text-lg border-2"
                >
                  How It Works
                </Button>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative"
            >
              <img
                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?crop=entropy&cs=srgb&fm=jpg&q=85"
                alt="Product showcase"
                className="w-full max-w-md mx-auto rounded-2xl shadow-2xl"
              />
              <div className="absolute -bottom-6 -right-6 bg-white rounded-xl p-4 shadow-xl">
                <p className="text-sm font-medium text-slate-600">Price dropped</p>
                <p className="text-3xl font-bold font-outfit text-emerald-600">-25%</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold font-outfit text-center mb-16">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div
              whileHover={{ y: -8 }}
              className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6">
                <Search className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-semibold font-outfit mb-4">Search Products</h3>
              <p className="text-slate-600 leading-relaxed">
                Search any product and instantly see prices across Amazon, Flipkart, and Croma.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -8 }}
              className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6">
                <TrendingDown className="w-8 h-8 text-indigo-700" />
              </div>
              <h3 className="text-2xl font-semibold font-outfit mb-4">Track Prices</h3>
              <p className="text-slate-600 leading-relaxed">
                Click "Track" on any product. We'll monitor prices 24/7 and build a price history.
              </p>
            </motion.div>

            <motion.div
              whileHover={{ y: -8 }}
              className="bg-white border border-slate-200 rounded-2xl p-8 hover:shadow-xl transition-all duration-300"
            >
              <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mb-6">
                <Bell className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-2xl font-semibold font-outfit mb-4">Get Alerts</h3>
              <p className="text-slate-600 leading-relaxed">
                Receive instant alerts when prices drop. Never miss a deal again.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold font-outfit mb-4">
              Choose Your Plan
            </h2>
            <p className="text-lg text-slate-600">Start free, upgrade when you need more</p>
          </div>
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-white border-2 border-slate-200 rounded-2xl p-8">
              <h3 className="text-2xl font-bold font-outfit mb-2">Free</h3>
              <p className="text-4xl font-bold font-outfit text-emerald-600 mb-6">$0<span className="text-lg text-slate-600">/month</span></p>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-emerald-600" />
                  <span>Track up to 3 products</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-emerald-600" />
                  <span>Price history graphs</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-emerald-600" />
                  <span>Price drop alerts</span>
                </li>
              </ul>
              <Button
                data-testid="plan-free-button"
                onClick={onAuthClick}
                className="w-full h-12 rounded-full font-semibold"
                variant="outline"
              >
                Get Started
              </Button>
            </div>

            <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl p-8 relative overflow-hidden">
              <div className="absolute top-4 right-4 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm font-semibold">
                Popular
              </div>
              <h3 className="text-2xl font-bold font-outfit mb-2">Pro</h3>
              <p className="text-4xl font-bold font-outfit mb-6">$9.99<span className="text-lg opacity-90">/month</span></p>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center gap-3">
                  <Check className="w-5 h-5" />
                  <span>Track up to 50 products</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-5 h-5" />
                  <span>All Free features</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="w-5 h-5" />
                  <span>Priority support</span>
                </li>
              </ul>
              <Button
                data-testid="plan-pro-button"
                onClick={() => navigate('/pricing')}
                className="w-full h-12 bg-white text-emerald-600 hover:bg-slate-50 rounded-full font-semibold"
              >
                Upgrade to Pro
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 bg-gradient-to-br from-emerald-600 to-indigo-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold font-outfit mb-6">
            Start Saving Money Today
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of smart shoppers tracking prices and getting the best deals.
          </p>
          <Button
            data-testid="cta-get-started-button"
            onClick={() => navigate('/search')}
            className="h-14 px-10 bg-white text-emerald-600 hover:bg-slate-50 rounded-full font-semibold text-lg"
          >
            Get Started Free
          </Button>
        </div>
      </section>
    </div>
  );
};