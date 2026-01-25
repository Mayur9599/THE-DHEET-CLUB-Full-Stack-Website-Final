import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Calculator, X, ChevronUp, ChevronDown, Plus, Minus, Divide, X as Multiply, Percent, RotateCcw, GripVertical } from 'lucide-react';

const GSTCalculator = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState('gst'); // gst, arithmetic, percentage
  
  // Draggable state
  const [position, setPosition] = useState({ x: null, y: null }); // null means default position
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const panelRef = useRef(null);
  const buttonRef = useRef(null);
  
  // GST Calculator State
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [gstRate, setGstRate] = useState(18);
  const [shippingCost, setShippingCost] = useState('');

  // Arithmetic Calculator State
  const [arithmeticMode, setArithmeticMode] = useState('add'); // add, subtract, multiply, divide
  const [value1, setValue1] = useState('');
  const [value2, setValue2] = useState('');

  // Percentage Remover State
  const [finalAmount, setFinalAmount] = useState('');
  const [percentageRate, setPercentageRate] = useState('');

  // Drag handlers
  const handleMouseDown = useCallback((e) => {
    if (e.target.closest('input, select, button:not([data-drag-handle])')) return;
    
    const element = isOpen ? panelRef.current : buttonRef.current;
    if (!element) return;
    
    const rect = element.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    });
    setIsDragging(true);
    e.preventDefault();
  }, [isOpen]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    
    const newX = e.clientX - dragOffset.x;
    const newY = e.clientY - dragOffset.y;
    
    // Constrain to viewport
    const element = isOpen ? panelRef.current : buttonRef.current;
    if (element) {
      const rect = element.getBoundingClientRect();
      const maxX = window.innerWidth - rect.width;
      const maxY = window.innerHeight - rect.height;
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY))
      });
    }
  }, [isDragging, dragOffset, isOpen]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Touch handlers for mobile
  const handleTouchStart = useCallback((e) => {
    if (e.target.closest('input, select, button:not([data-drag-handle])')) return;
    
    const touch = e.touches[0];
    const element = isOpen ? panelRef.current : buttonRef.current;
    if (!element) return;
    
    const rect = element.getBoundingClientRect();
    setDragOffset({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top
    });
    setIsDragging(true);
  }, [isOpen]);

  const handleTouchMove = useCallback((e) => {
    if (!isDragging) return;
    
    const touch = e.touches[0];
    const newX = touch.clientX - dragOffset.x;
    const newY = touch.clientY - dragOffset.y;
    
    const element = isOpen ? panelRef.current : buttonRef.current;
    if (element) {
      const rect = element.getBoundingClientRect();
      const maxX = window.innerWidth - rect.width;
      const maxY = window.innerHeight - rect.height;
      
      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY))
      });
    }
  }, [isDragging, dragOffset, isOpen]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  // GST Calculations
  const cp = parseFloat(costPrice) || 0;
  const sp = parseFloat(sellingPrice) || 0;
  const shipping = parseFloat(shippingCost) || 0;
  const gstAmount = (sp * gstRate) / (100 + gstRate);
  const priceWithoutGST = sp - gstAmount;
  const totalCost = cp + shipping;
  const grossProfit = sp - totalCost;
  const netProfit = priceWithoutGST - totalCost;
  const marginPercent = sp > 0 ? ((grossProfit / sp) * 100) : 0;
  const markupPercent = totalCost > 0 ? ((grossProfit / totalCost) * 100) : 0;

  // CGST/SGST (Intra-state) or IGST (Inter-state)
  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;
  const igst = gstAmount;

  // Arithmetic Calculator Functions
  const calculateArithmetic = () => {
    const v1 = parseFloat(value1) || 0;
    const v2 = parseFloat(value2) || 0;
    
    switch (arithmeticMode) {
      case 'add': return v1 + v2;
      case 'subtract': return v1 - v2;
      case 'multiply': return v1 * v2;
      case 'divide': return v2 !== 0 ? v1 / v2 : 0; // Safe divide
      default: return 0;
    }
  };

  // Percentage Remover: Base = Final Amount / (1 + Percentage / 100)
  const calculateBaseFromPercentage = () => {
    const final = parseFloat(finalAmount) || 0;
    const percent = parseFloat(percentageRate) || 0;
    return final / (1 + percent / 100);
  };

  const baseAmount = calculateBaseFromPercentage();
  const percentageAmount = (parseFloat(finalAmount) || 0) - baseAmount;

  const clearGST = () => {
    setCostPrice('');
    setSellingPrice('');
    setShippingCost('');
  };

  const clearArithmetic = () => {
    setValue1('');
    setValue2('');
  };

  const clearPercentage = () => {
    setFinalAmount('');
    setPercentageRate('');
  };

  // Calculate position style
  const getPositionStyle = () => {
    if (position.x !== null && position.y !== null) {
      return {
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        right: 'auto',
        bottom: 'auto'
      };
    }
    // Default position
    return {
      position: 'fixed',
      bottom: isOpen ? '96px' : '96px',
      right: '16px'
    };
  };

  if (!isOpen) {
    return (
      <div
        ref={buttonRef}
        style={getPositionStyle()}
        className={`z-50 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <button
          onClick={() => !isDragging && setIsOpen(true)}
          className="bg-bone-white text-dheet-black p-4 shadow-lg hover:bg-sand-beige transition-colors flex items-center gap-2"
          data-testid="gst-calculator-toggle"
        >
          <GripVertical className="w-4 h-4 text-ash-grey md:hidden" data-drag-handle="true" />
          <Calculator className="w-5 h-5" />
          <span className="hidden md:inline text-sm font-bold uppercase">Calculator</span>
        </button>
      </div>
    );
  }

  return (
    <div 
      ref={panelRef}
      style={getPositionStyle()}
      className={`z-50 bg-dheet-black text-bone-white shadow-2xl border border-ash-grey/30 w-[340px] md:w-[400px] transition-all ${isDragging ? 'cursor-grabbing select-none' : ''}`}
      data-testid="gst-calculator-panel"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Header - Draggable */}
      <div 
        className={`flex items-center justify-between p-3 border-b border-ash-grey/20 bg-ash-grey/10 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <GripVertical className="w-4 h-4 text-ash-grey" data-drag-handle="true" />
          <Calculator className="w-4 h-4" />
          <span className="font-bold text-sm uppercase">Business Calculator</span>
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

      {/* Tab Navigation */}
      {!isMinimized && (
        <div className="flex border-b border-ash-grey/20">
          <button
            onClick={() => setActiveTab('gst')}
            className={`flex-1 px-3 py-2 text-xs font-bold uppercase ${activeTab === 'gst' ? 'bg-ash-grey/20 text-bone-white' : 'text-ash-grey hover:text-bone-white'}`}
          >
            GST & Margin
          </button>
          <button
            onClick={() => setActiveTab('arithmetic')}
            className={`flex-1 px-3 py-2 text-xs font-bold uppercase ${activeTab === 'arithmetic' ? 'bg-ash-grey/20 text-bone-white' : 'text-ash-grey hover:text-bone-white'}`}
          >
            Arithmetic
          </button>
          <button
            onClick={() => setActiveTab('percentage')}
            className={`flex-1 px-3 py-2 text-xs font-bold uppercase ${activeTab === 'percentage' ? 'bg-ash-grey/20 text-bone-white' : 'text-ash-grey hover:text-bone-white'}`}
          >
            % Remover
          </button>
        </div>
      )}

      {/* Body */}
      {!isMinimized && (
        <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
          
          {/* GST & Margin Tab */}
          {activeTab === 'gst' && (
            <>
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

              {/* GST Breakdown */}
              <div className="border-t border-ash-grey/20 pt-4 space-y-2">
                <p className="text-xs text-ash-grey uppercase font-bold">GST Breakdown</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-ash-grey/5 p-2 rounded">
                    <p className="text-xs text-ash-grey">Intra-State (CGST+SGST)</p>
                    <p className="font-mono">₹{cgst.toFixed(2)} + ₹{sgst.toFixed(2)}</p>
                  </div>
                  <div className="bg-ash-grey/5 p-2 rounded">
                    <p className="text-xs text-ash-grey">Inter-State (IGST)</p>
                    <p className="font-mono">₹{igst.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Results */}
              <div className="border-t border-ash-grey/20 pt-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Total GST ({gstRate}%)</span>
                  <span className="font-mono">₹{gstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Price without GST</span>
                  <span className="font-mono">₹{priceWithoutGST.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Total Cost (CP + Ship)</span>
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
                      {marginPercent.toFixed(2)}%
                    </p>
                  </div>
                  <div className="bg-ash-grey/10 p-3 text-center">
                    <p className="text-xs text-ash-grey uppercase">Markup %</p>
                    <p className={`font-bold text-lg ${markupPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {markupPercent.toFixed(2)}%
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={clearGST}
                className="w-full text-xs text-ash-grey hover:text-bone-white uppercase tracking-widest py-2 border border-ash-grey/20 hover:border-ash-grey/40 transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3 h-3" /> Clear All
              </button>
            </>
          )}

          {/* Arithmetic Calculator Tab */}
          {activeTab === 'arithmetic' && (
            <>
              <div className="grid grid-cols-4 gap-2 mb-4">
                <button
                  onClick={() => setArithmeticMode('add')}
                  className={`p-3 border ${arithmeticMode === 'add' ? 'bg-green-500/20 border-green-500/50 text-green-400' : 'border-ash-grey/30 text-ash-grey hover:text-bone-white'}`}
                >
                  <Plus className="w-5 h-5 mx-auto" />
                  <span className="text-xs mt-1 block">Add</span>
                </button>
                <button
                  onClick={() => setArithmeticMode('subtract')}
                  className={`p-3 border ${arithmeticMode === 'subtract' ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'border-ash-grey/30 text-ash-grey hover:text-bone-white'}`}
                >
                  <Minus className="w-5 h-5 mx-auto" />
                  <span className="text-xs mt-1 block">Subtract</span>
                </button>
                <button
                  onClick={() => setArithmeticMode('multiply')}
                  className={`p-3 border ${arithmeticMode === 'multiply' ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' : 'border-ash-grey/30 text-ash-grey hover:text-bone-white'}`}
                >
                  <span className="text-xl font-bold">×</span>
                  <span className="text-xs mt-1 block">Multiply</span>
                </button>
                <button
                  onClick={() => setArithmeticMode('divide')}
                  className={`p-3 border ${arithmeticMode === 'divide' ? 'bg-purple-500/20 border-purple-500/50 text-purple-400' : 'border-ash-grey/30 text-ash-grey hover:text-bone-white'}`}
                >
                  <span className="text-xl font-bold">÷</span>
                  <span className="text-xs mt-1 block">Divide</span>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-1">Value 1</label>
                  <input
                    type="number"
                    step="0.01"
                    value={value1}
                    onChange={(e) => setValue1(e.target.value)}
                    placeholder="0"
                    className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-3 text-lg font-mono focus:border-bone-white focus:outline-none"
                  />
                </div>
                <div className="text-center text-2xl font-bold text-ash-grey">
                  {arithmeticMode === 'add' && '+'}
                  {arithmeticMode === 'subtract' && '−'}
                  {arithmeticMode === 'multiply' && '×'}
                  {arithmeticMode === 'divide' && '÷'}
                </div>
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-1">Value 2</label>
                  <input
                    type="number"
                    step="0.01"
                    value={value2}
                    onChange={(e) => setValue2(e.target.value)}
                    placeholder="0"
                    className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-3 text-lg font-mono focus:border-bone-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Result */}
              <div className="bg-ash-grey/10 p-4 mt-4 border border-ash-grey/20">
                <p className="text-xs text-ash-grey uppercase mb-1">Result</p>
                <p className="text-3xl font-bold font-mono text-bone-white">
                  {calculateArithmetic().toFixed(2)}
                </p>
                {arithmeticMode === 'divide' && parseFloat(value2) === 0 && (
                  <p className="text-xs text-red-400 mt-1">⚠ Cannot divide by zero</p>
                )}
              </div>

              <button
                onClick={clearArithmetic}
                className="w-full text-xs text-ash-grey hover:text-bone-white uppercase tracking-widest py-2 border border-ash-grey/20 hover:border-ash-grey/40 transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3 h-3" /> Clear
              </button>
            </>
          )}

          {/* Percentage Remover Tab */}
          {activeTab === 'percentage' && (
            <>
              <div className="bg-blue-500/10 border border-blue-500/30 p-3 text-sm text-blue-300 mb-4">
                <p className="font-bold mb-1">Formula:</p>
                <p className="font-mono text-xs">Base = Final ÷ (1 + Percentage/100)</p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-1">Final Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={finalAmount}
                    onChange={(e) => setFinalAmount(e.target.value)}
                    placeholder="e.g., 1180"
                    className="w-full bg-ash-grey/10 border border-ash-grey/30 px-3 py-3 text-lg font-mono focus:border-bone-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-ash-grey uppercase mb-1">Percentage Rate (%)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={percentageRate}
                      onChange={(e) => setPercentageRate(e.target.value)}
                      placeholder="e.g., 18"
                      className="flex-1 bg-ash-grey/10 border border-ash-grey/30 px-3 py-3 text-lg font-mono focus:border-bone-white focus:outline-none"
                    />
                    <div className="flex gap-1">
                      {[5, 12, 18, 28].map(rate => (
                        <button
                          key={rate}
                          onClick={() => setPercentageRate(rate.toString())}
                          className={`px-3 py-2 border text-sm ${parseFloat(percentageRate) === rate ? 'bg-bone-white/20 border-bone-white/50' : 'border-ash-grey/30 text-ash-grey hover:text-bone-white'}`}
                        >
                          {rate}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Results */}
              <div className="bg-ash-grey/10 p-4 mt-4 border border-ash-grey/20 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-ash-grey text-sm">Base Amount</span>
                  <span className="text-2xl font-bold font-mono text-green-400">
                    ₹{baseAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-ash-grey/20 pt-3">
                  <span className="text-ash-grey text-sm">Percentage Amount ({percentageRate || 0}%)</span>
                  <span className="text-lg font-mono text-bone-white">
                    ₹{percentageAmount.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Example */}
              <div className="bg-ash-grey/5 p-3 text-xs text-ash-grey border border-ash-grey/10 mt-4">
                <p className="font-bold mb-1">Example:</p>
                <p>If Final = ₹1180 and GST = 18%</p>
                <p>Base = 1180 ÷ 1.18 = ₹1000</p>
                <p>GST Amount = ₹180</p>
              </div>

              <button
                onClick={clearPercentage}
                className="w-full text-xs text-ash-grey hover:text-bone-white uppercase tracking-widest py-2 border border-ash-grey/20 hover:border-ash-grey/40 transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3 h-3" /> Clear
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default GSTCalculator;
