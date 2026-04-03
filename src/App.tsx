/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  TrendingDown, 
  TrendingUp, 
  Store, 
  Beef, 
  ChevronDown, 
  ChevronUp,
  Save,
  AlertCircle,
  BarChart3,
  ShoppingCart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  Legend
} from 'recharts';
import { cn } from './lib/utils';

// --- Types ---

interface Vendor {
  id: string;
  name: string;
  color: string;
}

interface MeatCut {
  id: string;
  name: string;
  prices: {
    [vendorId: string]: number | null;
  };
  quantity: number; // in lbs
}

// --- Constants ---

const VENDORS: Vendor[] = [
  { id: 'dopo', name: 'Restaurant Dopo', color: '#ef4444' }, // Red
  { id: 'sams', name: 'Sam\'s Club', color: '#3b82f6' },    // Blue
  { id: 'foodlion', name: 'Food Lion', color: '#10b981' }, // Green
  { id: 'carliecs', name: 'Carlie C\'s', color: '#f59e0b' }, // Amber
];

const INITIAL_CUTS: MeatCut[] = [
  { id: '1', name: 'Ribeye Steak', prices: { dopo: 15.99, sams: 12.49, foodlion: 14.99 }, quantity: 1 },
  { id: '2', name: 'Ground Beef (80/20)', prices: { dopo: 5.99, sams: 4.29, foodlion: 5.49 }, quantity: 1 },
  { id: '3', name: 'Chicken Breast', prices: { dopo: 4.99, sams: 2.99, foodlion: 3.99 }, quantity: 1 },
];

// --- Components ---

export default function App() {
  const [cuts, setCuts] = useState<MeatCut[]>(() => {
    const saved = localStorage.getItem('meat-prices');
    return saved ? JSON.parse(saved) : INITIAL_CUTS;
  });
  
  const [newCutName, setNewCutName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'analytics'>('list');

  useEffect(() => {
    localStorage.setItem('meat-prices', JSON.stringify(cuts));
  }, [cuts]);

  const addCut = () => {
    if (!newCutName.trim()) return;
    const newCut: MeatCut = {
      id: crypto.randomUUID(),
      name: newCutName,
      prices: VENDORS.reduce((acc, v) => ({ ...acc, [v.id]: null }), {}),
      quantity: 1
    };
    setCuts([...cuts, newCut]);
    setNewCutName('');
    setIsAdding(false);
  };

  const deleteCut = (id: string) => {
    setCuts(cuts.filter(c => c.id !== id));
  };

  const updatePrice = (cutId: string, vendorId: string, value: string) => {
    const numValue = value === '' ? null : parseFloat(value);
    setCuts(cuts.map(c => {
      if (c.id === cutId) {
        return { ...c, prices: { ...c.prices, [vendorId]: numValue } };
      }
      return c;
    }));
  };

  const updateQuantity = (cutId: string, value: number) => {
    setCuts(cuts.map(c => {
      if (c.id === cutId) {
        return { ...c, quantity: Math.max(0, value) };
      }
      return c;
    }));
  };

  // --- Analytics ---

  const stats = useMemo(() => {
    const vendorTotals = VENDORS.map(v => {
      const total = cuts.reduce((acc, cut) => {
        const price = cut.prices[v.id];
        return acc + (price ? price * cut.quantity : 0);
      }, 0);
      return { name: v.name, total, color: v.color };
    });

    const cheapestVendor = [...vendorTotals].sort((a, b) => a.total - b.total)[0];
    
    return { vendorTotals, cheapestVendor };
  }, [cuts]);

  const chartData = useMemo(() => {
    return cuts.map(cut => ({
      name: cut.name,
      ...VENDORS.reduce((acc, v) => ({ ...acc, [v.name]: cut.prices[v.id] }), {})
    }));
  }, [cuts]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-red-600 p-2 rounded-lg shadow-sm">
              <Beef className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Meat Price Comparator</h1>
          </div>
          
          <nav className="flex bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => setActiveTab('list')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                activeTab === 'list' ? "bg-white shadow-sm text-red-600" : "text-slate-500 hover:text-slate-700"
              )}
            >
              Price List
            </button>
            <button 
              onClick={() => setActiveTab('analytics')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                activeTab === 'analytics' ? "bg-white shadow-sm text-red-600" : "text-slate-500 hover:text-slate-700"
              )}
            >
              Analytics
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'list' ? (
            <motion.div 
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {VENDORS.map(v => {
                  const total = stats.vendorTotals.find(vt => vt.name === v.name)?.total || 0;
                  const isCheapest = stats.cheapestVendor.name === v.name;
                  
                  return (
                    <div key={v.id} className={cn(
                      "p-4 rounded-2xl border transition-all",
                      isCheapest ? "bg-white border-green-200 shadow-md ring-1 ring-green-100" : "bg-white border-slate-200"
                    )}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{v.name}</span>
                        {isCheapest && <TrendingDown className="w-4 h-4 text-green-500" />}
                      </div>
                      <div className="text-2xl font-black text-slate-800">
                        ${total.toFixed(2)}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">Total Basket Cost</div>
                    </div>
                  );
                })}
              </div>

              {/* Meat Cuts List */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex flex-col">
                    <h2 className="font-bold text-slate-700 flex items-center gap-2">
                      <Store className="w-4 h-4" />
                      Vendor Pricing (per lb)
                    </h2>
                    <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-bold">
                      Sell Price = Best Cost / 0.40 (60% Gross Margin)
                    </p>
                  </div>
                  <button 
                    onClick={() => setIsAdding(true)}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Cut
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-white">
                        <th className="px-6 py-4">Meat Cut</th>
                        <th className="px-6 py-4">Qty (lbs)</th>
                        {VENDORS.map(v => (
                          <th key={v.id} className="px-6 py-4 text-center">{v.name}</th>
                        ))}
                        <th className="px-6 py-4 text-center bg-red-50 text-red-600">Sell Price (60% Margin)</th>
                        <th className="px-6 py-4 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cuts.map((cut) => {
                        const prices = Object.values(cut.prices).filter(p => p !== null) as number[];
                        const minPrice = prices.length > 0 ? Math.min(...prices) : null;
                        const sellingPrice = minPrice ? minPrice / 0.4 : null;

                        return (
                          <tr key={cut.id} className="group hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-800">{cut.name}</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <input 
                                  type="number"
                                  value={cut.quantity}
                                  onChange={(e) => updateQuantity(cut.id, parseFloat(e.target.value))}
                                  className="w-16 bg-slate-100 border-none rounded-lg px-2 py-1 text-sm font-medium focus:ring-2 focus:ring-red-500 outline-none"
                                  step="0.1"
                                />
                              </div>
                            </td>
                            {VENDORS.map(v => {
                              const price = cut.prices[v.id];
                              const isLowest = price !== null && price === minPrice;
                              
                              return (
                                <td key={v.id} className="px-6 py-4">
                                  <div className="relative flex justify-center">
                                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
                                    <input 
                                      type="number"
                                      value={price ?? ''}
                                      placeholder="0.00"
                                      onChange={(e) => updatePrice(cut.id, v.id, e.target.value)}
                                      className={cn(
                                        "w-24 pl-6 pr-2 py-2 rounded-xl text-sm font-bold border-2 transition-all outline-none text-center",
                                        isLowest 
                                          ? "bg-green-50 border-green-200 text-green-700 focus:border-green-400" 
                                          : "bg-white border-slate-100 text-slate-700 focus:border-red-200"
                                      )}
                                      step="0.01"
                                    />
                                    {isLowest && (
                                      <div className="absolute -top-2 -right-1 bg-green-500 text-[10px] text-white px-1.5 py-0.5 rounded-full font-black shadow-sm">
                                        BEST
                                      </div>
                                    )}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="px-6 py-4 bg-red-50/30">
                              <div className="text-center font-black text-red-600">
                                {sellingPrice ? `$${sellingPrice.toFixed(2)}` : '—'}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <button 
                                onClick={() => deleteCut(cut.id)}
                                className="p-2 text-slate-300 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {cuts.length === 0 && (
                  <div className="p-12 text-center">
                    <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle className="text-slate-400 w-8 h-8" />
                    </div>
                    <h3 className="text-slate-800 font-bold">No meat cuts added yet</h3>
                    <p className="text-slate-500 text-sm mt-1">Start by adding your first cut of meat to compare prices.</p>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="analytics"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Charts */}
              <div className="grid grid-cols-1 gap-8">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-lg font-bold text-slate-800">Price Comparison by Cut</h2>
                      <p className="text-sm text-slate-500">Visualizing price differences per pound</p>
                    </div>
                    <BarChart3 className="text-slate-400 w-6 h-6" />
                  </div>
                  
                  <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <Tooltip 
                          cursor={{ fill: '#f8fafc' }}
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend iconType="circle" />
                        {VENDORS.map(v => (
                          <Bar key={v.id} dataKey={v.name} fill={v.color} radius={[4, 4, 0, 0]} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5 text-red-500" />
                      Basket Total Analysis
                    </h3>
                    <div className="space-y-4">
                      {stats.vendorTotals.map(vt => {
                        const isCheapest = stats.cheapestVendor.name === vt.name;
                        const diff = vt.total - stats.cheapestVendor.total;
                        
                        return (
                          <div key={vt.name} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50">
                            <div>
                              <div className="text-xs font-bold text-slate-400 uppercase">{vt.name}</div>
                              <div className="text-xl font-black text-slate-800">${vt.total.toFixed(2)}</div>
                            </div>
                            {diff > 0 ? (
                              <div className="text-right">
                                <div className="text-xs text-slate-400">Extra Cost</div>
                                <div className="text-sm font-bold text-red-500">+${diff.toFixed(2)}</div>
                              </div>
                            ) : (
                              <div className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-black">
                                BEST VALUE
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-red-600 p-8 rounded-3xl text-white shadow-xl shadow-red-100 flex flex-col justify-center items-center text-center">
                    <div className="bg-white/20 p-4 rounded-full mb-4">
                      <TrendingDown className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">Smart Shopper Tip</h3>
                    <p className="text-red-100 text-sm leading-relaxed">
                      Buying your current basket at <span className="font-black text-white">{stats.cheapestVendor.name}</span> 
                      saves you up to <span className="font-black text-white">${(Math.max(...stats.vendorTotals.map(t => t.total)) - stats.cheapestVendor.total).toFixed(2)}</span> compared to the most expensive vendor.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Add Cut Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-xl font-bold text-slate-800">Add New Meat Cut</h3>
                <p className="text-sm text-slate-500">Enter the name of the meat cut you want to track.</p>
              </div>
              <div className="p-6">
                <input 
                  autoFocus
                  type="text"
                  value={newCutName}
                  onChange={(e) => setNewCutName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCut()}
                  placeholder="e.g. New York Strip"
                  className="w-full bg-slate-100 border-none rounded-2xl px-4 py-3 text-lg font-medium focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div className="p-6 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => setIsAdding(false)}
                  className="flex-1 px-4 py-3 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={addCut}
                  className="flex-1 px-4 py-3 rounded-2xl font-bold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-100"
                >
                  Add Cut
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-12 text-center">
        <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">
          Meat Price Comparator &bull; Save on every cut
        </p>
      </footer>
    </div>
  );
}
