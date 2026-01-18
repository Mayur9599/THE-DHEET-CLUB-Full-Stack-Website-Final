import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';
import { ProductSEO } from '../components/SEO';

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

  const nextImage = () => {
    if (product && product.images.length > 1) {
      setCurrentImage((prev) => (prev + 1) % product.images.length);
    }
  };

  const prevImage = () => {
    if (product && product.images.length > 1) {
      setCurrentImage((prev) => (prev - 1 + product.images.length) % product.images.length);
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
    <>
      {product && <ProductSEO product={product} />}
      <div className="min-h-screen bg-bone-white pt-20 sm:pt-24 md:pt-32 px-4 md:px-8 pb-16 sm:pb-20 md:pb-24" data-testid="product-detail-page">
        <div className="max-w-[1400px] mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-16">
            {/* Images */}
            <div>
              {/* Main Image with Swipe on Mobile */}
              <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-3 sm:mb-4">
                <img 
                  src={product.images[currentImage]} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                  data-testid="product-main-image"
                />
                
                {/* Image Navigation Arrows */}
                {product.images.length > 1 && (
                  <>
                  <button
                    onClick={prevImage}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 bg-bone-white/80 backdrop-blur-sm flex items-center justify-center text-dheet-black hover:bg-bone-white transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 bg-bone-white/80 backdrop-blur-sm flex items-center justify-center text-dheet-black hover:bg-bone-white transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  
                  {/* Image Indicators */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    {product.images.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentImage(idx)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          currentImage === idx ? 'bg-dheet-black' : 'bg-ash-grey/50'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            
            {/* Thumbnails - Hidden on Mobile, Shown on Desktop */}
            {product.images.length > 1 && (
              <div className="hidden sm:flex gap-2 sm:gap-4">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImage(idx)}
                    className={`relative overflow-hidden aspect-square w-16 sm:w-20 md:w-24 bg-sand-beige/20 border-2 ${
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
          <div className="space-y-5 sm:space-y-6 md:space-y-8">
            <div>
              <p className="text-xs sm:text-sm text-ash-grey uppercase tracking-widest mb-2 sm:mb-4">{product.collection}</p>
              <h1 className="font-syne font-bold text-2xl sm:text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight mb-2 sm:mb-4 text-dheet-black" data-testid="product-name">
                {product.name}
              </h1>
              <p className="text-xl sm:text-2xl md:text-3xl font-medium mb-3 sm:mb-4 md:mb-6 text-dheet-black" data-testid="product-price">₹{product.price}</p>
              <p className="text-sm sm:text-base text-ash-grey leading-relaxed">{product.description}</p>
              {product.limited && (
                <p className="text-xs sm:text-sm text-dheet-black uppercase tracking-widest mt-3 sm:mt-4 font-bold">
                  Limited Drop — No Restock
                </p>
              )}
            </div>

            {/* Size Selection */}
            <div>
              <label className="block text-xs sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4 text-dheet-black">Select Size</label>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {product.sizes && product.sizes.map((size) => {
                  const stock = product.stock ? product.stock[size] || 0 : 0;
                  const isAvailable = stock > 0;
                  return (
                    <button
                      key={size}
                      onClick={() => isAvailable && setSelectedSize(size)}
                      disabled={!isAvailable}
                      className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 border flex items-center justify-center text-xs sm:text-sm font-bold uppercase transition-all ${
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
              <label className="block text-xs sm:text-sm font-bold uppercase tracking-widest mb-3 sm:mb-4 text-dheet-black">Quantity</label>
              <div className="flex items-center gap-3 sm:gap-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 sm:w-12 sm:h-12 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center text-lg"
                  data-testid="decrease-quantity"
                >
                  -
                </button>
                <span className="text-lg sm:text-xl font-medium w-8 sm:w-12 text-center text-dheet-black" data-testid="quantity-display">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-10 h-10 sm:w-12 sm:h-12 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center text-lg"
                  data-testid="increase-quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={handleAddToCart}
                disabled={loading}
                className="flex-1 bg-dheet-black text-bone-white px-4 sm:px-6 md:px-8 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50"
                data-testid="add-to-cart-button"
              >
                {loading ? 'Adding...' : 'Add to Cart'}
              </button>
              <button
                onClick={handleWishlist}
                className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 border border-ash-grey text-dheet-black hover:border-dheet-black transition-colors flex items-center justify-center"
                data-testid="wishlist-button"
              >
                {isInWishlist(product.id) ? <Heart className="w-5 h-5 fill-current" /> : <Heart className="w-5 h-5" />}
              </button>
            </div>

            {/* Product Info - Collapsible on Mobile */}
            <div className="space-y-4 sm:space-y-6 pt-6 sm:pt-8 border-t border-ash-grey/20">
              {product.fabric && (
                <div>
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-2 sm:mb-3 text-dheet-black">Fabric & Fit</h3>
                  <p className="text-xs sm:text-sm text-ash-grey">{product.fabric}</p>
                  {product.fit && <p className="text-xs sm:text-sm text-ash-grey mt-1 sm:mt-2">{product.fit}</p>}
                </div>
              )}

              {product.philosophy && (
                <div>
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-2 sm:mb-3 text-dheet-black">Design Philosophy</h3>
                  <p className="text-xs sm:text-sm text-ash-grey">{product.philosophy}</p>
                </div>
              )}

              {product.care && (
                <div>
                  <h3 className="text-xs sm:text-sm font-bold uppercase tracking-widest mb-2 sm:mb-3 text-dheet-black">Care Instructions</h3>
                  <p className="text-xs sm:text-sm text-ash-grey">{product.care}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
};

export default ProductDetail;
