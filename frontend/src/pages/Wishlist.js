import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';

const Wishlist = () => {
  const { user } = useAuth();
  const { wishlist, removeFromWishlist, addToCart } = useCart();

  const handleRemove = async (productId) => {
    const success = await removeFromWishlist(productId);
    if (success) {
      toast.success('Removed from wishlist');
    }
  };

  const handleAddToCart = async (productId) => {
    const product = wishlist.find(item => item.product_id === productId)?.product;
    if (!product) return;

    // Get first available size
    const availableSize = product.sizes?.find(size => product.stock?.[size] > 0);
    if (!availableSize) {
      toast.error('Product out of stock');
      return;
    }

    const success = await addToCart(productId, availableSize, 1);
    if (success) {
      toast.success('Added to cart');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24 flex items-center justify-center">
        <div className="text-center">
          <h2 className="font-syne font-bold text-3xl uppercase tracking-tight mb-4 text-dheet-black">Login Required</h2>
          <p className="text-ash-grey mb-8">Please login to view your wishlist</p>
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
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="wishlist-page">
      <div className="max-w-[1400px] mx-auto">
        <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-16 text-dheet-black" data-testid="wishlist-title">Wishlist</h1>

        {wishlist.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-xl text-ash-grey mb-8">Your wishlist is empty</p>
            <Link 
              to="/shop" 
              className="inline-block border border-dheet-black text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300"
            >
              Shop Now
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-16">
            {wishlist.map((item) => (
              <div key={item.id} className="group" data-testid={`wishlist-item-${item.product_id}`}>
                <Link to={`/product/${item.product_id}`} className="block relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-6">
                  <img 
                    src={item.product?.images?.[0]} 
                    alt={item.product?.name}
                    className="w-full h-full object-cover group-hover:opacity-90 transition-opacity duration-500"
                  />
                </Link>
                <div className="space-y-2">
                  <Link to={`/product/${item.product_id}`}>
                    <h3 className="font-syne font-bold text-xl uppercase tracking-tight text-dheet-black hover:text-ash-grey transition-colors">
                      {item.product?.name}
                    </h3>
                  </Link>
                  <p className="text-sm text-ash-grey uppercase tracking-widest">{item.product?.collection}</p>
                  <p className="text-lg font-medium text-dheet-black">₹{item.product?.price}</p>
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => handleAddToCart(item.product_id)}
                      className="flex-1 bg-dheet-black text-bone-white px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300"
                      data-testid={`add-to-cart-${item.product_id}`}
                    >
                      Add to Cart
                    </button>
                    <button
                      onClick={() => handleRemove(item.product_id)}
                      className="w-12 h-12 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center"
                      data-testid={`remove-${item.product_id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
