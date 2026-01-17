import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle, Truck, Package, Clock, ExternalLink, Copy } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const OrderConfirmation = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrder();
  }, [orderId]);

  const fetchOrder = async () => {
    try {
      const response = await axios.get(`${API}/orders/${orderId}`);
      setOrder(response.data);
    } catch (error) {
      console.error('Failed to fetch order:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    toast.success('Order ID copied!');
  };

  // Calculate expected delivery (3-7 business days from order)
  const getExpectedDelivery = () => {
    if (!order) return null;
    const orderDate = new Date(order.created_at);
    const minDays = 3;
    const maxDays = 7;
    const minDate = new Date(orderDate);
    const maxDate = new Date(orderDate);
    minDate.setDate(minDate.getDate() + minDays);
    maxDate.setDate(maxDate.getDate() + maxDays);
    
    return {
      min: minDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      max: maxDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <p className="text-ash-grey">Loading...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-ash-grey mb-8">Order not found</p>
          <Link to="/shop" className="inline-block border border-dheet-black text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const expectedDelivery = getExpectedDelivery();

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="order-confirmation-page">
      <div className="max-w-3xl mx-auto">
        {/* Success Header */}
        <div className="text-center mb-12">
          <CheckCircle className="w-20 h-20 mx-auto mb-6 text-green-600" data-testid="success-icon" />
          <h1 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight mb-4 text-dheet-black" data-testid="confirmation-title">
            Order Confirmed!
          </h1>
          <p className="text-ash-grey text-lg">
            Thank you for your order. We'll send you shipping confirmation soon.
          </p>
        </div>

        {/* Order Summary Card */}
        <div className="border border-ash-grey/20 bg-sand-beige/10 mb-8">
          {/* Order ID & Status */}
          <div className="p-6 border-b border-ash-grey/20">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">Order Number</p>
                <div className="flex items-center gap-3">
                  <p className="font-syne font-bold text-2xl text-dheet-black" data-testid="order-number">
                    {order.id}
                  </p>
                  <button
                    onClick={copyOrderId}
                    className="p-2 text-ash-grey hover:text-dheet-black transition-colors"
                    title="Copy Order ID"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">Status</p>
                <span className="inline-block px-4 py-2 text-xs font-bold uppercase tracking-widest bg-green-100 text-green-700">
                  {order.status}
                </span>
              </div>
            </div>
          </div>

          {/* Expected Delivery */}
          <div className="p-6 border-b border-ash-grey/20 bg-dheet-black/5">
            <div className="flex items-center gap-4">
              <Truck className="w-8 h-8 text-dheet-black flex-shrink-0" />
              <div>
                <p className="text-sm text-ash-grey uppercase tracking-widest mb-1">Expected Delivery</p>
                <p className="font-syne font-bold text-xl text-dheet-black">
                  {expectedDelivery.min} - {expectedDelivery.max}
                </p>
                <p className="text-sm text-ash-grey mt-1">
                  Delivery times may vary based on your location
                </p>
              </div>
            </div>
          </div>

          {/* Tracking Info (if available) */}
          {order.tracking_number && (
            <div className="p-6 border-b border-ash-grey/20">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">Tracking Number</p>
                  <p className="font-mono text-lg text-dheet-black">{order.tracking_number}</p>
                  {order.courier && (
                    <p className="text-sm text-ash-grey mt-1">Courier: {order.courier}</p>
                  )}
                </div>
                <Link
                  to={`/track/${order.id}`}
                  className="inline-flex items-center gap-2 bg-dheet-black text-bone-white px-6 py-3 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  Track Order
                </Link>
              </div>
            </div>
          )}

          {/* Order Amount */}
          <div className="p-6 border-b border-ash-grey/20">
            <div className="flex justify-between items-center">
              <p className="text-sm text-ash-grey uppercase tracking-widest">Total Amount</p>
              <p className="font-syne font-bold text-2xl text-dheet-black" data-testid="order-total">
                ₹{order.total_amount?.toLocaleString()}
              </p>
            </div>
            {order.payment_method && (
              <p className="text-sm text-ash-grey mt-2">
                Payment Method: <span className="uppercase">{order.payment_method}</span>
                {order.payment_method === 'cod' && order.cod_balance > 0 && (
                  <span className="text-yellow-600 ml-2">
                    (₹{order.cod_balance} to pay on delivery)
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Items */}
          <div className="p-6 border-b border-ash-grey/20">
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">Items Ordered</p>
            <div className="space-y-3">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center py-2">
                  <div>
                    <p className="text-dheet-black font-medium">{item.name || item.product_id}</p>
                    <p className="text-sm text-ash-grey">Size: {item.size}</p>
                  </div>
                  <p className="text-ash-grey">×{item.quantity}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Address */}
          <div className="p-6">
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">Delivery Address</p>
            <div className="text-dheet-black">
              <p className="font-medium">{order.address?.full_name}</p>
              <p className="text-ash-grey">{order.address?.address_line1}</p>
              {order.address?.address_line2 && <p className="text-ash-grey">{order.address?.address_line2}</p>}
              <p className="text-ash-grey">
                {order.address?.city}, {order.address?.state} - {order.address?.pincode}
              </p>
              <p className="text-ash-grey mt-2">Phone: {order.address?.phone}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Link
            to={`/track/${order.id}`}
            className="inline-flex items-center justify-center gap-2 bg-dheet-black text-bone-white px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
          >
            <Truck className="w-4 h-4" />
            Track Order
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 border border-dheet-black text-dheet-black px-8 py-4 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all"
            data-testid="view-orders-button"
          >
            <Package className="w-4 h-4" />
            View All Orders
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center gap-2 border border-ash-grey text-ash-grey px-8 py-4 text-sm font-bold uppercase tracking-widest hover:border-dheet-black hover:text-dheet-black transition-all"
            data-testid="continue-shopping-button"
          >
            Continue Shopping
          </Link>
        </div>

        {/* Info Footer */}
        <div className="text-center text-sm text-ash-grey">
          <p className="mb-2">A confirmation email has been sent to your registered email address.</p>
          <p>
            Need help? <Link to="/contact" className="text-dheet-black hover:underline">Contact our support team</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
