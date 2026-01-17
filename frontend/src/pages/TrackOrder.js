import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Package, Truck, CheckCircle, Clock, MapPin, Phone, ExternalLink, AlertCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Order status timeline
const STATUS_STEPS = [
  { key: 'pending', label: 'Order Placed', icon: Clock },
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: Package }
];

const TrackOrder = () => {
  const { orderId: paramOrderId } = useParams();
  const [orderId, setOrderId] = useState(paramOrderId || '');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (paramOrderId) {
      fetchTracking(paramOrderId);
    }
  }, [paramOrderId]);

  const fetchTracking = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${API}/track/${id}`);
      setTracking(response.data);
    } catch (err) {
      setError('Order not found. Please check your order ID.');
      setTracking(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (orderId.trim()) {
      fetchTracking(orderId.trim());
    }
  };

  const getStatusIndex = (status) => {
    const idx = STATUS_STEPS.findIndex(s => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const currentIndex = tracking ? getStatusIndex(tracking.status) : -1;

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="track-order-page">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <Truck className="w-16 h-16 mx-auto mb-6 text-dheet-black" />
          <h1 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-4 text-dheet-black">
            Track Order
          </h1>
          <p className="text-ash-grey text-sm uppercase tracking-widest">
            Enter your order ID to track your shipment
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="mb-12">
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Enter Order ID (e.g., ORD_XXXXXX)"
              className="flex-1 bg-transparent border-b-2 border-ash-grey px-0 py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
              data-testid="order-id-input"
            />
            <button
              type="submit"
              disabled={loading || !orderId.trim()}
              className="bg-dheet-black text-bone-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all disabled:opacity-50"
              data-testid="track-button"
            >
              {loading ? 'Tracking...' : 'Track'}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 p-6 mb-8 flex items-center gap-4">
            <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Tracking Result */}
        {tracking && (
          <div className="border border-ash-grey/20 bg-sand-beige/10" data-testid="tracking-result">
            {/* Order Header */}
            <div className="p-6 border-b border-ash-grey/20">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm text-ash-grey uppercase tracking-widest mb-1">Order ID</p>
                  <p className="font-syne font-bold text-2xl text-dheet-black">{tracking.order_id}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-sm text-ash-grey uppercase tracking-widest mb-1">Status</p>
                  <span className={`inline-block px-4 py-2 text-xs font-bold uppercase tracking-widest ${
                    tracking.status === 'delivered' ? 'bg-green-100 text-green-700' :
                    tracking.status === 'shipped' ? 'bg-blue-100 text-blue-700' :
                    tracking.status === 'confirmed' ? 'bg-yellow-100 text-yellow-700' :
                    tracking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                    'bg-ash-grey/20 text-ash-grey'
                  }`}>
                    {tracking.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Status Timeline */}
            {tracking.status !== 'cancelled' && (
              <div className="p-6 border-b border-ash-grey/20">
                <div className="flex items-center justify-between relative">
                  {/* Progress Line */}
                  <div className="absolute top-5 left-0 right-0 h-0.5 bg-ash-grey/20" />
                  <div 
                    className="absolute top-5 left-0 h-0.5 bg-dheet-black transition-all duration-500"
                    style={{ width: `${(currentIndex / (STATUS_STEPS.length - 1)) * 100}%` }}
                  />
                  
                  {STATUS_STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const isComplete = idx <= currentIndex;
                    const isCurrent = idx === currentIndex;
                    
                    return (
                      <div key={step.key} className="relative z-10 flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                          isComplete ? 'bg-dheet-black text-bone-white' : 'bg-ash-grey/20 text-ash-grey'
                        } ${isCurrent ? 'ring-4 ring-sand-beige' : ''}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <p className={`mt-2 text-xs uppercase tracking-wider text-center ${
                          isComplete ? 'text-dheet-black font-bold' : 'text-ash-grey'
                        }`}>
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tracking Details */}
            {(tracking.tracking_number || tracking.courier) && (
              <div className="p-6 border-b border-ash-grey/20">
                <h3 className="font-syne font-bold text-lg uppercase mb-4 text-dheet-black">Shipment Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {tracking.courier && (
                    <div>
                      <p className="text-sm text-ash-grey uppercase tracking-widest mb-1">Courier Partner</p>
                      <p className="text-dheet-black font-medium capitalize">{tracking.courier}</p>
                    </div>
                  )}
                  {tracking.tracking_number && (
                    <div>
                      <p className="text-sm text-ash-grey uppercase tracking-widest mb-1">Tracking Number</p>
                      <p className="text-dheet-black font-medium font-mono">{tracking.tracking_number}</p>
                    </div>
                  )}
                  {tracking.expected_delivery && (
                    <div>
                      <p className="text-sm text-ash-grey uppercase tracking-widest mb-1">Expected Delivery</p>
                      <p className="text-dheet-black font-medium">
                        {new Date(tracking.expected_delivery).toLocaleDateString('en-IN', {
                          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
                        })}
                      </p>
                    </div>
                  )}
                </div>
                
                {tracking.tracking_url && (
                  <a
                    href={tracking.tracking_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-6 bg-dheet-black text-bone-white px-6 py-3 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Track on {tracking.courier}
                  </a>
                )}
              </div>
            )}

            {/* Items */}
            {tracking.items && tracking.items.length > 0 && (
              <div className="p-6">
                <h3 className="font-syne font-bold text-lg uppercase mb-4 text-dheet-black">Items in Order</h3>
                <div className="space-y-3">
                  {tracking.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center py-3 border-b border-ash-grey/10 last:border-0">
                      <div>
                        <p className="text-dheet-black font-medium">{item.name || item.product_id}</p>
                        <p className="text-sm text-ash-grey">Size: {item.size} | Qty: {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Help Section */}
        <div className="mt-12 text-center">
          <p className="text-ash-grey text-sm mb-4">
            Need help with your order?
          </p>
          <Link
            to="/contact"
            className="inline-block border border-dheet-black text-dheet-black px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TrackOrder;
