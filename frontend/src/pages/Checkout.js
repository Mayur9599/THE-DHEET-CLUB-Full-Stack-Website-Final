import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Checkout = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, cartTotal, refetchCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    pincode: '',
    is_default: false
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (cart.length === 0) {
      navigate('/cart');
      return;
    }
    fetchAddresses();
  }, [user, cart]);

  const fetchAddresses = async () => {
    try {
      const response = await axios.get(`${API}/addresses`);
      setAddresses(response.data);
      const defaultAddr = response.data.find(addr => addr.is_default);
      if (defaultAddr) setSelectedAddress(defaultAddr);
    } catch (error) {
      console.error('Failed to fetch addresses:', error);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/addresses`, addressForm);
      toast.success('Address added');
      setShowAddressForm(false);
      setAddressForm({
        full_name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        pincode: '',
        is_default: false
      });
      fetchAddresses();
    } catch (error) {
      toast.error('Failed to add address');
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address');
      return;
    }

    setLoading(true);

    // Load Razorpay script
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded) {
      toast.error('Failed to load payment gateway');
      setLoading(false);
      return;
    }

    try {
      // Create order
      const orderData = {
        items: cart.map(item => ({
          product_id: item.product_id,
          size: item.size,
          quantity: item.quantity,
          price: item.product.price,
          name: item.product.name
        })),
        address: selectedAddress,
        total_amount: cartTotal
      };

      const { data: razorpayData } = await axios.post(`${API}/orders/create-razorpay-order`, orderData);

      // Razorpay options
      const options = {
        key: razorpayData.key_id,
        amount: razorpayData.amount * 100,
        currency: 'INR',
        name: 'THE DHEET CLUB',
        description: 'Order Payment',
        order_id: razorpayData.razorpay_order_id,
        handler: async (response) => {
          try {
            await axios.post(`${API}/orders/verify-payment`, {
              order_id: razorpayData.order_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            toast.success('Order placed successfully!');
            await refetchCart();
            navigate(`/order-confirmation/${razorpayData.order_id}`);
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: selectedAddress.full_name,
          email: user.email,
          contact: selectedAddress.phone
        },
        theme: {
          color: '#0E0E0E'
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', function (response) {
        toast.error('Payment failed. Please try again.');
      });
      razorpay.open();
    } catch (error) {
      toast.error('Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="checkout-page">
      <div className="max-w-[1200px] mx-auto">
        <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-16 text-dheet-black" data-testid="checkout-title">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-12">
            {/* Delivery Address */}
            <div>
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-6 text-dheet-black">Delivery Address</h2>
              
              {addresses.length > 0 && (
                <div className="space-y-4 mb-6">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`block border p-6 cursor-pointer transition-colors ${
                        selectedAddress?.id === addr.id
                          ? 'border-dheet-black bg-sand-beige/20'
                          : 'border-ash-grey/20 hover:border-ash-grey/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddress?.id === addr.id}
                        onChange={() => setSelectedAddress(addr)}
                        className="sr-only"
                      />
                      <div className="space-y-2">
                        <p className="font-bold text-dheet-black">{addr.full_name}</p>
                        <p className="text-sm text-ash-grey">{addr.address_line1}</p>
                        {addr.address_line2 && <p className="text-sm text-ash-grey">{addr.address_line2}</p>}
                        <p className="text-sm text-ash-grey">{addr.city}, {addr.state} - {addr.pincode}</p>
                        <p className="text-sm text-ash-grey">Phone: {addr.phone}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {!showAddressForm && (
                <button
                  onClick={() => setShowAddressForm(true)}
                  className="text-sm uppercase tracking-widest text-dheet-black hover:text-ash-grey transition-colors"
                  data-testid="add-new-address-button"
                >
                  + Add New Address
                </button>
              )}

              {showAddressForm && (
                <form onSubmit={handleAddAddress} className="border border-ash-grey/20 p-6 space-y-6 bg-sand-beige/10" data-testid="address-form">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <input
                      type="text"
                      placeholder="FULL NAME"
                      value={addressForm.full_name}
                      onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })}
                      required
                      className="bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                    />
                    <input
                      type="tel"
                      placeholder="PHONE"
                      value={addressForm.phone}
                      onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                      required
                      className="bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="ADDRESS LINE 1"
                    value={addressForm.address_line1}
                    onChange={(e) => setAddressForm({ ...addressForm, address_line1: e.target.value })}
                    required
                    className="w-full bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                  />
                  <input
                    type="text"
                    placeholder="ADDRESS LINE 2 (OPTIONAL)"
                    value={addressForm.address_line2}
                    onChange={(e) => setAddressForm({ ...addressForm, address_line2: e.target.value })}
                    className="w-full bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <input
                      type="text"
                      placeholder="CITY"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      required
                      className="bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                    />
                    <input
                      type="text"
                      placeholder="STATE"
                      value={addressForm.state}
                      onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                      required
                      className="bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                    />
                    <input
                      type="text"
                      placeholder="PINCODE"
                      value={addressForm.pincode}
                      onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                      required
                      className="bg-transparent border-b border-ash-grey px-0 py-3 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                    />
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="submit"
                      className="bg-dheet-black text-bone-white px-8 py-3 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="border border-ash-grey text-ash-grey px-8 py-3 text-xs font-bold uppercase tracking-widest hover:border-dheet-black hover:text-dheet-black transition-all duration-300"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Order Items */}
            <div>
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-6 text-dheet-black">Order Summary</h2>
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b border-ash-grey/20">
                    <div className="w-20 h-24 bg-sand-beige/20">
                      <img src={item.product?.images?.[0]} alt={item.product?.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-sm uppercase text-dheet-black">{item.product?.name}</h3>
                      <p className="text-xs text-ash-grey">Size: {item.size}</p>
                      <p className="text-xs text-ash-grey">Qty: {item.quantity}</p>
                      <p className="text-sm font-medium mt-2 text-dheet-black">₹{(item.product?.price || 0) * item.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Order Total */}
          <div className="lg:col-span-1">
            <div className="border border-ash-grey/20 p-8 sticky top-32 bg-sand-beige/10">
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-8 text-dheet-black">Total</h2>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Subtotal</span>
                  <span className="text-dheet-black">₹{cartTotal}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Shipping</span>
                  <span className="text-dheet-black">Free</span>
                </div>
                <div className="border-t border-ash-grey/20 pt-4 flex justify-between font-bold text-xl">
                  <span className="text-dheet-black">Total</span>
                  <span className="text-dheet-black" data-testid="checkout-total">₹{cartTotal}</span>
                </div>
              </div>
              <button
                onClick={handlePayment}
                disabled={loading || !selectedAddress}
                className="w-full bg-dheet-black text-bone-white px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="pay-now-button"
              >
                {loading ? 'Processing...' : 'Pay Now'}
              </button>
              <p className="text-xs text-ash-grey text-center mt-4">Secure payment via Razorpay</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
