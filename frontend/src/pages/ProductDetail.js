import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, addToWishlist, removeFromWishlist, isInWishlist } = useCart();
  const [product, setProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [currentImage, setCurrentImage] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const response = await axios.get(`${API}/products/${id}`);
      setProduct(response.data);
      setCurrentImage(0);
    } catch (error) {
      console.error('Failed to fetch product:', error);
      toast.error('Product not found');
      navigate('/shop');
    }
  };

  const handleAddToCart = async () => {
    if (!user) {
      toast.error('Please login to add items to cart');
      navigate('/auth');
      return;
    }

    if (!selectedSize) {
      toast.error('Please select a size');
      return;
    }

    setLoading(true);
    const success = await addToCart(product.id, selectedSize, quantity);
    setLoading(false);

    if (success) {
      toast.success('Added to cart');
    } else {
      toast.error('Failed to add to cart');
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      toast.error('Please login to add to wishlist');
      navigate('/auth');
      return;
    }

    if (isInWishlist(product.id)) {
      const success = await removeFromWishlist(product.id);
      if (success) toast.success('Removed from wishlist');
    } else {
      const success = await addToWishlist(product.id);
      if (success) toast.success('Added to wishlist');
    }
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center">
        <p className="text-ash-grey">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="product-detail-page">
      <div className="max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          {/* Images */}
          <div>
            <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-4">
              <img 
                src={product.images[currentImage]} 
                alt={product.name}
                className="w-full h-full object-cover"
                data-testid="product-main-image"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-4">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImage(idx)}
                    className={`relative overflow-hidden aspect-square w-24 bg-sand-beige/20 border-2 ${
                      currentImage === idx ? 'border-dheet-black' : 'border-transparent'
                    }`}
                    data-testid={`thumbnail-${idx}`}
                  >
                    <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-8">
            <div>
              <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">{product.collection}</p>
              <h1 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight mb-4 text-dheet-black" data-testid="product-name">
                {product.name}
              </h1>
              <p className="text-3xl font-medium mb-6 text-dheet-black" data-testid="product-price">₹{product.price}</p>
              <p className="text-ash-grey leading-relaxed">{product.description}</p>
              {product.limited && (
                <p className="text-sm text-dheet-black uppercase tracking-widest mt-4 font-bold">
                  Limited Drop — No Restock
                </p>
              )}
            </div>

            {/* Size Selection */}
            <div>
              <label className="block text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Select Size</label>
              <div className="flex gap-3">
                {product.sizes && product.sizes.map((size) => {
                  const stock = product.stock ? product.stock[size] || 0 : 0;
                  const isAvailable = stock > 0;
                  return (
                    <button
                      key={size}
                      onClick={() => isAvailable && setSelectedSize(size)}
                      disabled={!isAvailable}
                      className={`w-16 h-16 border flex items-center justify-center text-sm font-bold uppercase transition-all ${
                        selectedSize === size
                          ? 'bg-dheet-black text-bone-white border-dheet-black'
                          : isAvailable
                          ? 'border-ash-grey text-dheet-black hover:border-dheet-black'
                          : 'border-ash-grey/30 text-ash-grey/30 cursor-not-allowed line-through'
                      }`}
                      data-testid={`size-${size}`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-sm font-bold uppercase tracking-widest mb-4 text-dheet-black">Quantity</label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-12 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center"
                  data-testid="decrease-quantity"
                >
                  -
                </button>
                <span className="text-xl font-medium w-12 text-center text-dheet-black" data-testid="quantity-display">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-12 h-12 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center"
                  data-testid="increase-quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={handleAddToCart}
                disabled={loading}
                className="flex-1 bg-dheet-black text-bone-white px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50"
                data-testid="add-to-cart-button"
              >
                {loading ? 'Adding...' : 'Add to Cart'}
              </button>
              <button
                onClick={handleWishlist}
                className="w-16 h-16 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center"
                data-testid="wishlist-button"
              >
                {isInWishlist(product.id) ? <Heart className="w-5 h-5 fill-current" /> : <Heart className="w-5 h-5" />}
              </button>
            </div>

            {/* Product Info */}
            <div className="space-y-6 pt-8 border-t border-ash-grey/20">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-widest mb-3 text-dheet-black">Fabric & Fit</h3>
                <p className="text-sm text-ash-grey">{product.fabric}</p>
                <p className="text-sm text-ash-grey mt-2">{product.fit}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-widest mb-3 text-dheet-black">Design Philosophy</h3>
                <p className="text-sm text-ash-grey">{product.philosophy}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-widest mb-3 text-dheet-black">Care Instructions</h3>
                <p className="text-sm text-ash-grey">{product.care}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
