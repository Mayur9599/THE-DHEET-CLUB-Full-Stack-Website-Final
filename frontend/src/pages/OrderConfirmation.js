import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle } from 'lucide-react';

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

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="order-confirmation-page">
      <div className="max-w-3xl mx-auto text-center">
        <CheckCircle className="w-24 h-24 mx-auto mb-8 text-dheet-black" data-testid="success-icon" />
        
        <h1 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-6 text-dheet-black" data-testid="confirmation-title">
          Order Confirmed
        </h1>
        
        <p className="text-xl text-ash-grey mb-12">
          Thank you for your order. We've received your payment and will start processing your order shortly.
        </p>

        <div className="border border-ash-grey/20 p-8 mb-12 text-left bg-sand-beige/10">
          <div className="mb-6">
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">Order Number</p>
            <p className="font-bold text-2xl text-dheet-black" data-testid="order-number">#{order.id.substring(0, 8)}</p>
          </div>

          <div className="mb-6">
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">Total Amount</p>
            <p className="font-bold text-2xl text-dheet-black" data-testid="order-total">₹{order.total_amount}</p>
          </div>

          <div className="mb-6">
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">Items Ordered</p>
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-ash-grey mb-2">
                <span>{item.name} (Size: {item.size})</span>
                <span>x{item.quantity}</span>
              </div>
            ))}
          </div>

          <div>
            <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">Delivery Address</p>
            <p className="text-dheet-black">{order.address.full_name}</p>
            <p className="text-ash-grey">{order.address.address_line1}</p>
            {order.address.address_line2 && <p className="text-ash-grey">{order.address.address_line2}</p>}
            <p className="text-ash-grey">{order.address.city}, {order.address.state} - {order.address.pincode}</p>
            <p className="text-ash-grey">Phone: {order.address.phone}</p>
          </div>
        </div>

        <div className="space-y-4">
          <Link 
            to="/dashboard" 
            className="inline-block bg-dheet-black text-bone-white px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 mr-4"
            data-testid="view-orders-button"
          >
            View All Orders
          </Link>
          <Link 
            to="/shop" 
            className="inline-block border border-dheet-black text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300"
            data-testid="continue-shopping-button"
          >
            Continue Shopping
          </Link>
        </div>

        <p className="text-sm text-ash-grey mt-12">
          A confirmation email has been sent to your registered email address.
        </p>
      </div>
    </div>
  );
};

export default OrderConfirmation;
