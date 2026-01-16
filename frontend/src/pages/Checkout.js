import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';
import { CreditCard, Truck, Tag } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COD_ADVANCE = 150; // Fixed COD confirmation fee

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { cart, cartTotal, refetchCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('online'); // 'online' or 'cod'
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

  // Coupon data from cart page
  const [couponCode, setCouponCode] = useState(location.state?.couponCode || null);
  const [discountAmount, setDiscountAmount] = useState(location.state?.discountAmount || 0);
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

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

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    setCouponLoading(true);
    try {
      const response = await axios.post(`${API}/apply-coupon`, {
        code: couponInput.trim(),
        cart_total: cartTotal
      });

      if (response.data.valid) {
        setCouponCode(response.data.coupon_code);
        setDiscountAmount(response.data.discount_amount);
        toast.success(`Coupon applied! You save ₹${response.data.discount_amount}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid coupon code');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode(null);
    setDiscountAmount(0);
    setCouponInput('');
    toast.success('Coupon removed');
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

  // Calculate amounts
  const subtotalAfterDiscount = cartTotal - discountAmount;
  const paymentAmount = paymentMethod === 'cod' ? COD_ADVANCE : subtotalAfterDiscount;
  const amountOnDelivery = paymentMethod === 'cod' ? subtotalAfterDiscount - COD_ADVANCE : 0;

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
      // Create order with payment method and coupon
      const orderData = {
        items: cart.map(item => ({
          product_id: item.product_id,
          size: item.size,
          quantity: item.quantity,
          price: item.product.price,
          name: item.product.name
        })),
        address: selectedAddress,
        total_amount: cartTotal,
        discount_amount: discountAmount,
        coupon_code: couponCode,
        payment_method: paymentMethod
      };

      const { data: razorpayData } = await axios.post(`${API}/orders/create-razorpay-order`, orderData);

      // Razorpay options
      const options = {
        key: razorpayData.key_id,
        amount: razorpayData.amount * 100,
        currency: 'INR',
        name: 'THE DHEET CLUB',
        description: paymentMethod === 'cod' ? 'COD Confirmation Fee (₹150)' : 'Order Payment',
        order_id: razorpayData.razorpay_order_id,
        handler: async (response) => {
          try {
            await axios.post(`${API}/orders/verify-payment`, {
              order_id: razorpayData.order_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });

            toast.success(paymentMethod === 'cod' 
              ? 'COD order confirmed! Pay remaining amount on delivery.' 
              : 'Order placed successfully!');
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

            {/* Payment Method */}
            <div>
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-6 text-dheet-black">Payment Method</h2>
              
              <div className="space-y-4">
                {/* Online Payment */}
                <label
                  className={`block border p-6 cursor-pointer transition-colors ${
                    paymentMethod === 'online'
                      ? 'border-dheet-black bg-sand-beige/20'
                      : 'border-ash-grey/20 hover:border-ash-grey/50'
                  }`}
                  data-testid="payment-online"
                >
                  <input
                    type="radio"
                    name="payment"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={() => setPaymentMethod('online')}
                    className="sr-only"
                  />
                  <div className="flex items-start gap-4">
                    <CreditCard className="w-6 h-6 text-dheet-black mt-1" />
                    <div className="flex-1">
                      <p className="font-bold text-dheet-black uppercase tracking-widest">Pay Online</p>
                      <p className="text-sm text-ash-grey mt-1">UPI, Credit/Debit Card, Net Banking via Razorpay</p>
                      <p className="text-sm font-medium text-dheet-black mt-2">Pay ₹{subtotalAfterDiscount} now</p>
                    </div>
                  </div>
                </label>

                {/* Cash on Delivery */}
                <label
                  className={`block border p-6 cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-dheet-black bg-sand-beige/20'
                      : 'border-ash-grey/20 hover:border-ash-grey/50'
                  }`}
                  data-testid="payment-cod"
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="sr-only"
                  />
                  <div className="flex items-start gap-4">
                    <Truck className="w-6 h-6 text-dheet-black mt-1" />
                    <div className="flex-1">
                      <p className="font-bold text-dheet-black uppercase tracking-widest">Cash on Delivery</p>
                      <p className="text-sm text-ash-grey mt-1">Pay ₹{COD_ADVANCE} online to confirm, rest on delivery</p>
                      <div className="mt-3 p-3 bg-dheet-black/5 border border-dheet-black/10">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-ash-grey">Confirmation Fee (non-refundable)</span>
                          <span className="text-dheet-black font-medium">₹{COD_ADVANCE}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-ash-grey">Pay on Delivery</span>
                          <span className="text-dheet-black font-medium">₹{subtotalAfterDiscount - COD_ADVANCE}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Coupon Section (if not already applied from cart) */}
            {!couponCode && (
              <div>
                <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-6 text-dheet-black">Apply Coupon</h2>
                <div className="flex items-center gap-2 mb-4">
                  <Tag className="w-4 h-4 text-ash-grey" />
                  <span className="text-sm text-ash-grey">Have a discount code?</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="ENTER COUPON CODE"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="flex-1 bg-transparent border border-ash-grey/30 px-4 py-3 text-sm uppercase tracking-widest text-dheet-black focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50"
                    data-testid="checkout-coupon-input"
                  />
                  <button
                    onClick={handleApplyCoupon}
                    disabled={couponLoading}
                    className="bg-dheet-black text-bone-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 disabled:opacity-50"
                    data-testid="checkout-apply-coupon-button"
                  >
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </div>
              </div>
            )}

            {/* Applied Coupon Display */}
            {couponCode && (
              <div className="flex items-center justify-between bg-dheet-black/5 p-4 border border-dheet-black/10">
                <div className="flex items-center gap-3">
                  <Tag className="w-5 h-5 text-dheet-black" />
                  <div>
                    <p className="text-sm font-bold text-dheet-black uppercase">{couponCode} applied</p>
                    <p className="text-xs text-ash-grey">You save ₹{discountAmount}</p>
                  </div>
                </div>
                <button
                  onClick={handleRemoveCoupon}
                  className="text-xs uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors"
                >
                  Remove
                </button>
              </div>
            )}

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
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-8 text-dheet-black">Payment Summary</h2>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Subtotal</span>
                  <span className="text-dheet-black">₹{cartTotal}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({couponCode})</span>
                    <span>-₹{discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-ash-grey">Shipping</span>
                  <span className="text-dheet-black">Free</span>
                </div>
                
                {paymentMethod === 'cod' && (
                  <>
                    <div className="border-t border-ash-grey/20 pt-4">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-ash-grey">Pay Now (Confirmation)</span>
                        <span className="text-dheet-black font-medium">₹{COD_ADVANCE}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-ash-grey">Pay on Delivery</span>
                        <span className="text-dheet-black font-medium">₹{amountOnDelivery}</span>
                      </div>
                    </div>
                  </>
                )}

                <div className="border-t border-ash-grey/20 pt-4 flex justify-between font-bold text-xl">
                  <span className="text-dheet-black">{paymentMethod === 'cod' ? 'Pay Now' : 'Total'}</span>
                  <span className="text-dheet-black" data-testid="checkout-total">₹{paymentAmount}</span>
                </div>
                
                {paymentMethod === 'cod' && (
                  <div className="flex justify-between text-sm text-ash-grey">
                    <span>Order Total</span>
                    <span>₹{subtotalAfterDiscount}</span>
                  </div>
                )}
              </div>
              <button
                onClick={handlePayment}
                disabled={loading || !selectedAddress}
                className="w-full bg-dheet-black text-bone-white px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="pay-now-button"
              >
                {loading ? 'Processing...' : paymentMethod === 'cod' ? `Pay ₹${COD_ADVANCE} to Confirm` : `Pay ₹${paymentAmount}`}
              </button>
              <p className="text-xs text-ash-grey text-center mt-4">
                {paymentMethod === 'cod' 
                  ? 'COD confirmation fee is non-refundable' 
                  : 'Secure payment via Razorpay'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
