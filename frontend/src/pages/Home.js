import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Home = () => {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const [featuredRes, bestsellerRes] = await Promise.all([
        axios.get(`${API}/products?featured=true`),
        axios.get(`${API}/products?bestseller=true`)
      ]);
      setFeaturedProducts(featuredRes.data.slice(0, 3));
      setBestsellers(bestsellerRes.data.slice(0, 3));
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  return (
    <div className="min-h-screen bg-bone-white" data-testid="home-page">
      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center px-4 sm:px-6 md:px-8 relative overflow-hidden bg-dheet-black text-bone-white" data-testid="hero-section">
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: `url(https://images.pexels.com/photos/3451274/pexels-photo-3451274.jpeg)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }} />
        
        <div className="relative z-10 text-center max-w-5xl mx-auto w-full">
          <h1 className="font-syne font-extrabold text-4xl sm:text-5xl md:text-6xl lg:text-8xl uppercase tracking-tighter leading-[0.9] mb-6" data-testid="hero-title">
            Premium<br/>T-Shirts for Men
          </h1>
          
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-ash-grey uppercase tracking-[0.2em] sm:tracking-[0.3em] mb-8 sm:mb-12 font-medium" data-testid="hero-subtitle">
            Silent Power
          </p>

          {/* SEO Content */}
          <div className="max-w-3xl mx-auto mb-8 sm:mb-12 text-ash-grey text-sm sm:text-base leading-relaxed px-4">
            <p className="mb-4 text-bone-white font-medium">
              Silent by design. Dheet by nature.
            </p>
            <p>
              The Dheet Club is a men's streetwear brand focused on <Link to="/shop?collection=oversized" className="text-sand-beige hover:text-bone-white transition-colors">oversized t-shirts</Link>, <Link to="/shop?collection=regular" className="text-sand-beige hover:text-bone-white transition-colors">regular fit essentials</Link>, and <Link to="/shop?collection=typography" className="text-sand-beige hover:text-bone-white transition-colors">statement typography t-shirts</Link>. Made with premium cotton and clean silhouettes, our pieces are designed for those who stay unbothered, move their own way, and wear confidence quietly. This isn't fast fashion — it's everyday armor.
            </p>
          </div>
          
          <Link 
            to="/shop" 
            className="inline-block w-full sm:w-auto bg-bone-white text-dheet-black px-8 sm:px-12 py-4 sm:py-5 text-xs sm:text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95"
            data-testid="hero-cta-button"
          >
            Explore Collection
          </Link>
        </div>
      </section>

      {/* Featured Collection */}
      <section className="py-24 md:py-32 px-4 md:px-8 bg-bone-white" data-testid="featured-section">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-16">
            <h2 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-4 text-dheet-black">Featured</h2>
            <p className="text-ash-grey text-sm uppercase tracking-widest">First Strike Collection</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-12">
            {featuredProducts.map((product) => (
              <Link 
                to={`/product/${product.id}`} 
                key={product.id} 
                className="group"
                data-testid={`featured-product-${product.id}`}
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-6">
                  <img 
                    src={product.images[0]} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:opacity-90 transition-opacity duration-500"
                  />
                  {product.limited && (
                    <span className="absolute top-4 left-4 bg-dheet-black text-bone-white px-4 py-2 text-xs uppercase tracking-widest font-bold">
                      Limited
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  <h3 className="font-syne font-bold text-xl uppercase tracking-tight text-dheet-black">{product.name}</h3>
                  <p className="text-sm text-ash-grey uppercase tracking-widest">{product.collection}</p>
                  <p className="text-lg font-medium text-dheet-black">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-16">
            <Link 
              to="/shop" 
              className="inline-block border border-dheet-black text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-dheet-black hover:text-bone-white transition-all duration-300 transform active:scale-95"
              data-testid="view-all-button"
            >
              View All
            </Link>
          </div>
        </div>
      </section>

      {/* Brand Philosophy */}
      <section className="py-24 md:py-32 px-4 md:px-8 bg-sand-beige/30" data-testid="philosophy-section">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight text-dheet-black">
            No Validation<br/>Required
          </h2>
          <p className="text-xl text-ash-grey font-light leading-relaxed">
            Built for those who move in silence.<br/>
            Stand your ground. Built different.
          </p>
        </div>
      </section>

      {/* Bestsellers */}
      <section className="py-24 md:py-32 px-4 md:px-8 bg-bone-white" data-testid="bestsellers-section">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-16">
            <h2 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-4 text-dheet-black">Bestsellers</h2>
            <p className="text-ash-grey text-sm uppercase tracking-widest">Most Wanted</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-12">
            {bestsellers.map((product) => (
              <Link 
                to={`/product/${product.id}`} 
                key={product.id} 
                className="group"
                data-testid={`bestseller-product-${product.id}`}
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-sand-beige/20 mb-6">
                  <img 
                    src={product.images[0]} 
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:opacity-90 transition-opacity duration-500"
                  />
                </div>
                <div className="space-y-2">
                  <h3 className="font-syne font-bold text-xl uppercase tracking-tight text-dheet-black">{product.name}</h3>
                  <p className="text-sm text-ash-grey uppercase tracking-widest">{product.collection}</p>
                  <p className="text-lg font-medium text-dheet-black">₹{product.price}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Drop Banner */}
      <section className="py-24 md:py-32 px-4 md:px-8 bg-dheet-black text-bone-white" data-testid="drop-banner">
        <div className="max-w-[1400px] mx-auto text-center">
          <h2 className="font-syne font-extrabold text-5xl md:text-7xl uppercase tracking-tighter mb-6">
            FIRST STRIKE
          </h2>
          <Link 
            to="/shop?limited=true" 
            className="inline-block bg-bone-white text-dheet-black px-12 py-5 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95"
            data-testid="drop-cta-button"
          >
            Shop Limited
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
