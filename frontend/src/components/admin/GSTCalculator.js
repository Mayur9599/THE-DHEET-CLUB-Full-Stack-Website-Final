import React, { useState } from 'react';
import { Calculator, X, ChevronUp, ChevronDown } from 'lucide-react';

const GSTCalculator = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [gstRate, setGstRate] = useState(18);
  const [shippingCost, setShippingCost] = useState('');

  const cp = parseFloat(costPrice) || 0;
  const sp = parseFloat(sellingPrice) || 0;
  const shipping = parseFloat(shippingCost) || 0;

  // Calculations
  const gstAmount = (sp * gstRate) / (100 + gstRate);
  const priceWithoutGST = sp - gstAmount;
  const totalCost = cp + shipping;
  const grossProfit = sp - totalCost;
  const netProfit = priceWithoutGST - totalCost;
  const marginPercent = sp > 0 ? ((grossProfit / sp) * 100) : 0;
  const markupPercent = totalCost > 0 ? ((grossProfit / totalCost) * 100) : 0;

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-4 md:bottom-8 md:right-8 z-50 bg-bone-white text-dheet-black p-4 shadow-lg hover:bg-sand-beige transition-colors flex items-center gap-2"
        data-testid="gst-calculator-toggle"
      >
        <Calculator className="w-5 h-5" />
        <span className="hidden md:inline text-sm font-bold uppercase">GST Calculator</span>
      </button>
    );
  }

  return (
    <div 
      className={`fixed ${isMinimized ? 'bottom-24 md:bottom-8' : 'bottom-24 md:bottom-8'} right-4 md:right-8 z-50 bg-dheet-black text-bone-white shadow-2xl border border-ash-grey/30 w-[320px] md:w-[380px] transition-all`}
      data-testid="gst-calculator-panel"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-ash-grey/20 bg-ash-grey/10">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4" />
          <span className="font-bold text-sm uppercase">GST & Margin Calculator</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setIsMinimized(!isMinimized)} className="p-1 hover:bg-ash-grey/20 transition-colors">
            {isMinimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-ash-grey/20 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Input Fields */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Cost Price (₹)</label>
              <input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0"
                className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-2 text-sm focus:border-bone-white focus:outline-none"
                data-testid="gst-cost-price"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Selling Price (₹)</label>
              <input
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="0"
                className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-2 text-sm focus:border-bone-white focus:outline-none"
                data-testid="gst-selling-price"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">Shipping Cost (₹)</label>
              <input
                type="number"
                value={shippingCost}
                onChange={(e) => setShippingCost(e.target.value)}
                placeholder="0"
                className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-2 text-sm focus:border-bone-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-ash-grey uppercase mb-1">GST Rate (%)</label>
              <select
                value={gstRate}
                onChange={(e) => setGstRate(parseFloat(e.target.value))}
                className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-2 text-sm focus:border-bone-white focus:outline-none"
              >
                <option value={5}>5%</option>
                <option value={12}>12%</option>
                <option value={18}>18%</option>
                <option value={28}>28%</option>
              </select>
            </div>
          </div>

          {/* Results */}
          <div className="border-t border-ash-grey/20 pt-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-ash-grey">GST Amount ({gstRate}%)</span>
              <span className="font-mono">₹{gstAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-ash-grey">Price without GST</span>
              <span className="font-mono">₹{priceWithoutGST.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-ash-grey">Total Cost (CP + Shipping)</span>
              <span className="font-mono">₹{totalCost.toFixed(2)}</span>
            </div>
            
            <div className="border-t border-ash-grey/20 pt-3">
              <div className="flex justify-between text-sm">
                <span className="text-ash-grey">Gross Profit</span>
                <span className={`font-mono font-bold ${grossProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  ₹{grossProfit.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm mt-2">
                <span className="text-ash-grey">Net Profit (after GST)</span>
                <span className={`font-mono font-bold ${netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  ₹{netProfit.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-ash-grey/20">
              <div className="bg-ash-grey/10 p-3 text-center">
                <p className="text-xs text-ash-grey uppercase">Margin %</p>
                <p className={`font-bold text-lg ${marginPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {marginPercent.toFixed(1)}%
                </p>
              </div>
              <div className="bg-ash-grey/10 p-3 text-center">
                <p className="text-xs text-ash-grey uppercase">Markup %</p>
                <p className={`font-bold text-lg ${markupPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {markupPercent.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          {/* Quick Clear */}
          <button
            onClick={() => { setCostPrice(''); setSellingPrice(''); setShippingCost(''); }}
            className="w-full text-xs text-ash-grey hover:text-bone-white uppercase tracking-widest py-2 border border-ash-grey/20 hover:border-ash-grey/40 transition-colors"
          >
            Clear All
          </button>
        </div>
      )}
    </div>
  );
};

export default GSTCalculator;
