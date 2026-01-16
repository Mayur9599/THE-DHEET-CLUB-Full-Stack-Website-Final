import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Cart = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cart, removeFromCart, cartTotal } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);

  const handleRemove = async (itemId) => {
    const success = await removeFromCart(itemId);
    if (success) {
      toast.success('Item removed');
      // Reset coupon when cart changes
      if (appliedCoupon) {
        setAppliedCoupon(null);
        setDiscountAmount(0);
      }
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Please enter a coupon code');
      return;
    }

    setCouponLoading(true);
    try {
      const response = await axios.post(`${API}/apply-coupon`, {
        code: couponCode.trim(),
        cart_total: cartTotal
      });

      if (response.data.valid) {
        setAppliedCoupon(response.data.coupon_code);
        setDiscountAmount(response.data.discount_amount);
        toast.success(`Coupon applied! You save ₹${response.data.discount_amount}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid coupon code');
      setAppliedCoupon(null);
      setDiscountAmount(0);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
    toast.success('Coupon removed');
  };

  const handleCheckout = () => {
    if (!user) {
      toast.error('Please login to checkout');
      navigate('/auth');
      return;
    }
    // Pass coupon data to checkout
    navigate('/checkout', { 
      state: { 
        couponCode: appliedCoupon, 
        discountAmount: discountAmount 
      } 
    });
  };

  const finalTotal = cartTotal - discountAmount;

  if (!user) {
    return (
      <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24 flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-syne font-bold text-3xl uppercase tracking-tight mb-4 text-dheet-black">Login Required</h2>
          <p className="text-ash-grey mb-8">Please login to view your cart</p>
          <Link 
            to="/auth" 
            className="inline-block bg-dheet-black text-bone-white px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300"
          >
            Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="cart-page">
      <div className="max-w-[1400px] mx-auto">
        <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-16 text-dheet-black" data-testid="cart-title">Cart</h1>

        {cart.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-xl text-ash-grey mb-8">Your cart is empty</p>
            <Link 
              to="/shop" 
              className="inline-block border border-dheet-black text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300"
            >
              Shop Now
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-8">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-6 border-b border-ash-grey/20 pb-8" data-testid={`cart-item-${item.id}`}>
                  <Link to={`/product/${item.product_id}`} className="w-32 h-40 bg-sand-beige/20 flex-shrink-0">
                    <img 
                      src={item.product?.images?.[0]} 
                      alt={item.product?.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <Link to={`/product/${item.product_id}`}>
                        <h3 className="font-syne font-bold text-xl uppercase tracking-tight mb-2 text-dheet-black hover:text-ash-grey transition-colors">
                          {item.product?.name}
                        </h3>
                      </Link>
                      <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">{item.product?.collection}</p>
                      <p className="text-sm text-dheet-black">Size: {item.size}</p>
                      <p className="text-sm text-dheet-black">Quantity: {item.quantity}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-xl font-medium text-dheet-black">₹{(item.product?.price || 0) * item.quantity}</p>
                      <button
                        onClick={() => handleRemove(item.id)}
                        className="text-ash-grey hover:text-dheet-black transition-colors"
                        data-testid={`remove-item-${item.id}`}
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="border border-ash-grey/20 p-8 sticky top-32 bg-sand-beige/10">
                <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-8 text-dheet-black">Order Summary</h2>
                
                {/* Coupon Section */}
                <div className="mb-8 pb-6 border-b border-ash-grey/20">
                  <div className="flex items-center gap-2 mb-4">
                    <Tag className="w-4 h-4 text-ash-grey" />
                    <span className="text-sm uppercase tracking-widest text-ash-grey">Have a coupon?</span>
                  </div>
                  
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-dheet-black/5 p-4 border border-dheet-black/10">
                      <div>
                        <p className="text-sm font-bold text-dheet-black uppercase">{appliedCoupon}</p>
                        <p className="text-xs text-ash-grey">-₹{discountAmount} discount applied</p>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="text-xs uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors"
                        data-testid="remove-coupon-button"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="ENTER CODE"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        className="flex-1 bg-transparent border border-ash-grey/30 px-4 py-3 text-sm uppercase tracking-widest text-dheet-black focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50"
                        data-testid="coupon-input"
                      />
                      <button
                        onClick={handleApplyCoupon}
                        disabled={couponLoading}
                        className="bg-dheet-black text-bone-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 disabled:opacity-50"
                        data-testid="apply-coupon-button"
                      >
                        {couponLoading ? '...' : 'Apply'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex justify-between text-sm">
                    <span className="text-ash-grey">Subtotal</span>
                    <span className="text-dheet-black">₹{cartTotal}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount</span>
                      <span>-₹{discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-ash-grey">Shipping</span>
                    <span className="text-dheet-black">Free</span>
                  </div>
                  <div className="border-t border-ash-grey/20 pt-4 flex justify-between font-bold text-lg">
                    <span className="text-dheet-black">Total</span>
                    <span className="text-dheet-black" data-testid="cart-total">₹{finalTotal}</span>
                  </div>
                </div>
                <button
                  onClick={handleCheckout}
                  className="w-full bg-dheet-black text-bone-white px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95"
                  data-testid="checkout-button"
                >
                  Proceed to Checkout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
