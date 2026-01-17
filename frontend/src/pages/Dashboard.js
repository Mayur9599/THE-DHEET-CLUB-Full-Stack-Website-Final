import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Package, User as UserIcon, LogOut, Truck, ExternalLink, ChevronRight, Clock, CheckCircle, RotateCcw } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const STATUS_COLORS = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock },
  confirmed: { bg: 'bg-blue-100', text: 'text-blue-700', icon: CheckCircle },
  shipped: { bg: 'bg-purple-100', text: 'text-purple-700', icon: Truck },
  delivered: { bg: 'bg-green-100', text: 'text-green-700', icon: Package },
  cancelled: { bg: 'bg-red-100', text: 'text-red-700', icon: RotateCcw }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API}/orders`);
      setOrders(response.data);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Calculate expected delivery date
  const getExpectedDelivery = (createdAt) => {
    const orderDate = new Date(createdAt);
    const maxDate = new Date(orderDate);
    maxDate.setDate(maxDate.getDate() + 7);
    return maxDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="dashboard-page">
      <div className="max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="mb-12 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-4 text-dheet-black" data-testid="dashboard-title">
              My Account
            </h1>
            <p className="text-ash-grey text-sm uppercase tracking-widest">Welcome back, {user.name}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm uppercase tracking-widest text-ash-grey hover:text-dheet-black transition-colors"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
            <UserIcon className="w-8 h-8 mb-3 text-dheet-black" />
            <p className="text-xs text-ash-grey uppercase tracking-widest mb-1">Account</p>
            <p className="text-sm text-dheet-black truncate">{user.email}</p>
          </div>
          <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
            <Package className="w-8 h-8 mb-3 text-dheet-black" />
            <p className="text-xs text-ash-grey uppercase tracking-widest mb-1">Total Orders</p>
            <p className="font-syne font-bold text-2xl text-dheet-black">{orders.length}</p>
          </div>
          <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
            <Truck className="w-8 h-8 mb-3 text-dheet-black" />
            <p className="text-xs text-ash-grey uppercase tracking-widest mb-1">In Transit</p>
            <p className="font-syne font-bold text-2xl text-dheet-black">
              {orders.filter(o => o.status === 'shipped').length}
            </p>
          </div>
          <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
            <CheckCircle className="w-8 h-8 mb-3 text-dheet-black" />
            <p className="text-xs text-ash-grey uppercase tracking-widest mb-1">Delivered</p>
            <p className="font-syne font-bold text-2xl text-dheet-black">
              {orders.filter(o => o.status === 'delivered').length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-ash-grey/20 mb-8">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-6 py-4 text-sm uppercase tracking-widest font-medium transition-colors ${
              activeTab === 'orders' ? 'text-dheet-black border-b-2 border-dheet-black' : 'text-ash-grey hover:text-dheet-black'
            }`}
          >
            Order History
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-6 py-4 text-sm uppercase tracking-widest font-medium transition-colors ${
              activeTab === 'profile' ? 'text-dheet-black border-b-2 border-dheet-black' : 'text-ash-grey hover:text-dheet-black'
            }`}
          >
            Profile
          </button>
        </div>

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div>
            {loading ? (
              <div className="text-center py-16">
                <p className="text-ash-grey">Loading orders...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="text-center py-24 border border-ash-grey/20 bg-sand-beige/10">
                <Package className="w-16 h-16 mx-auto mb-6 text-ash-grey" />
                <p className="text-xl text-ash-grey mb-8">No orders yet</p>
                <Link 
                  to="/shop" 
                  className="inline-block bg-dheet-black text-bone-white px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
                >
                  Start Shopping
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => {
                  const statusConfig = STATUS_COLORS[order.status] || STATUS_COLORS.pending;
                  const StatusIcon = statusConfig.icon;
                  
                  return (
                    <div key={order.id} className="border border-ash-grey/20 bg-sand-beige/10 overflow-hidden" data-testid={`order-${order.id}`}>
                      {/* Order Header */}
                      <div className="p-6 border-b border-ash-grey/20">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <p className="font-syne font-bold text-lg text-dheet-black">
                                {order.id}
                              </p>
                              <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-bold uppercase tracking-widest ${statusConfig.bg} ${statusConfig.text}`}>
                                <StatusIcon className="w-3 h-3" />
                                {order.status}
                              </span>
                            </div>
                            <p className="text-sm text-ash-grey">
                              Ordered on {new Date(order.created_at).toLocaleDateString('en-IN', { 
                                day: 'numeric', month: 'long', year: 'numeric' 
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="font-syne font-bold text-xl text-dheet-black">
                                ₹{order.total_amount?.toLocaleString()}
                              </p>
                              <p className="text-xs text-ash-grey uppercase">
                                {order.items?.length} item{order.items?.length > 1 ? 's' : ''}
                              </p>
                            </div>
                            <Link
                              to={`/track/${order.id}`}
                              className="flex items-center gap-1 text-dheet-black hover:text-ash-grey transition-colors"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* Tracking Info */}
                      {(order.tracking_number || order.status === 'shipped') && (
                        <div className="px-6 py-4 bg-blue-50 border-b border-ash-grey/20">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <Truck className="w-5 h-5 text-blue-600" />
                              <div>
                                {order.tracking_number ? (
                                  <>
                                    <p className="text-sm font-medium text-dheet-black">
                                      Tracking: <span className="font-mono">{order.tracking_number}</span>
                                    </p>
                                    {order.courier && (
                                      <p className="text-xs text-ash-grey capitalize">via {order.courier}</p>
                                    )}
                                  </>
                                ) : (
                                  <p className="text-sm text-blue-700">Your order is on the way!</p>
                                )}
                              </div>
                            </div>
                            <Link
                              to={`/track/${order.id}`}
                              className="inline-flex items-center gap-2 bg-dheet-black text-bone-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Track
                            </Link>
                          </div>
                        </div>
                      )}

                      {/* Expected Delivery */}
                      {order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <div className="px-6 py-3 bg-sand-beige/30 border-b border-ash-grey/20">
                          <p className="text-sm text-ash-grey">
                            <Clock className="w-4 h-4 inline mr-2" />
                            Expected by <span className="text-dheet-black font-medium">{getExpectedDelivery(order.created_at)}</span>
                          </p>
                        </div>
                      )}

                      {/* Order Details */}
                      <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Items */}
                          <div>
                            <p className="text-xs text-ash-grey uppercase tracking-widest mb-3">Items</p>
                            <div className="space-y-2">
                              {order.items?.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm">
                                  <span className="text-dheet-black">
                                    {item.name || item.product_id} 
                                    <span className="text-ash-grey ml-1">(Size: {item.size})</span>
                                  </span>
                                  <span className="text-ash-grey">×{item.quantity}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Address */}
                          <div>
                            <p className="text-xs text-ash-grey uppercase tracking-widest mb-3">Delivery Address</p>
                            <div className="text-sm">
                              <p className="text-dheet-black font-medium">{order.address?.full_name}</p>
                              <p className="text-ash-grey">{order.address?.address_line1}</p>
                              <p className="text-ash-grey">
                                {order.address?.city}, {order.address?.state} - {order.address?.pincode}
                              </p>
                              <p className="text-ash-grey mt-1">Phone: {order.address?.phone}</p>
                            </div>
                          </div>
                        </div>

                        {/* Payment Info */}
                        {order.payment_method && (
                          <div className="mt-4 pt-4 border-t border-ash-grey/10">
                            <p className="text-xs text-ash-grey">
                              Payment: <span className="uppercase">{order.payment_method}</span>
                              {order.payment_method === 'cod' && order.cod_balance > 0 && (
                                <span className="text-yellow-600 ml-2">
                                  (₹{order.cod_balance} to pay on delivery)
                                </span>
                              )}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="max-w-xl">
            <div className="border border-ash-grey/20 bg-sand-beige/10 p-8">
              <h2 className="font-syne font-bold text-xl uppercase mb-6 text-dheet-black">Profile Information</h2>
              <div className="space-y-6">
                <div>
                  <p className="text-xs text-ash-grey uppercase tracking-widest mb-2">Name</p>
                  <p className="text-dheet-black font-medium">{user.name}</p>
                </div>
                <div>
                  <p className="text-xs text-ash-grey uppercase tracking-widest mb-2">Email</p>
                  <p className="text-dheet-black font-medium">{user.email}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
