import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Package, User as UserIcon, LogOut } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (!user) return null;

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="dashboard-page">
      <div className="max-w-[1400px] mx-auto">
        <div className="mb-16 flex items-start justify-between">
          <div>
            <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-6 text-dheet-black" data-testid="dashboard-title">Dashboard</h1>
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

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-16">
          {/* Profile Card */}
          <div className="border border-ash-grey/20 p-8 bg-sand-beige/10">
            <UserIcon className="w-12 h-12 mb-4 text-dheet-black" />
            <h2 className="font-syne font-bold text-xl uppercase tracking-tight mb-2 text-dheet-black">Profile</h2>
            <p className="text-sm text-ash-grey mb-4">{user.email}</p>
          </div>

          {/* Orders Card */}
          <div className="border border-ash-grey/20 p-8 bg-sand-beige/10">
            <Package className="w-12 h-12 mb-4 text-dheet-black" />
            <h2 className="font-syne font-bold text-xl uppercase tracking-tight mb-2 text-dheet-black">Orders</h2>
            <p className="text-3xl font-bold text-dheet-black">{orders.length}</p>
          </div>
        </div>

        {/* Orders Section */}
        <div>
          <h2 className="font-syne font-bold text-3xl uppercase tracking-tight mb-8 text-dheet-black">Order History</h2>
          
          {loading ? (
            <p className="text-ash-grey">Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className="text-center py-24 border border-ash-grey/20 bg-sand-beige/10">
              <p className="text-xl text-ash-grey mb-8">No orders yet</p>
              <Link 
                to="/shop" 
                className="inline-block border border-dheet-black text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => (
                <div key={order.id} className="border border-ash-grey/20 p-6 bg-sand-beige/10" data-testid={`order-${order.id}`}>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <div>
                      <p className="text-sm text-ash-grey uppercase tracking-widest mb-2">
                        Order #{order.id.substring(0, 8)}
                      </p>
                      <p className="font-bold text-xl text-dheet-black">₹{order.total_amount}</p>
                    </div>
                    <div className="mt-4 md:mt-0">
                      <span className={`inline-block px-4 py-2 text-xs font-bold uppercase tracking-widest ${
                        order.status === 'confirmed'
                          ? 'bg-dheet-black text-bone-white'
                          : 'bg-ash-grey/20 text-ash-grey'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-ash-grey mb-2">Delivery Address:</p>
                      <p className="text-dheet-black">{order.address.full_name}</p>
                      <p className="text-ash-grey">{order.address.address_line1}</p>
                      <p className="text-ash-grey">{order.address.city}, {order.address.state} - {order.address.pincode}</p>
                    </div>
                    <div>
                      <p className="text-ash-grey mb-2">Items:</p>
                      {order.items.map((item, idx) => (
                        <p key={idx} className="text-ash-grey">
                          {item.name} (Size: {item.size}, Qty: {item.quantity})
                        </p>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-ash-grey/20">
                    <p className="text-xs text-ash-grey">Ordered on {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
