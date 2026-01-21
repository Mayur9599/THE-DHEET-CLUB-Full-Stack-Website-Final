import React from 'react';
import { Helmet } from 'react-helmet-async';

const SITE_NAME = 'THE DHEET CLUB';
const SITE_URL = 'https://page-builder-117.preview.emergentagent.com';
const DEFAULT_IMAGE = 'https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png';
const DEFAULT_DESCRIPTION = 'Premium streetwear for men. Oversized t-shirts, regular fit essentials, and statement typography tees. Silent by design. Dheet by nature.';

// SEO Component for dynamic meta tags
const SEO = ({ 
  title,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  url,
  type = 'website',
  product = null,
  breadcrumbs = null,
  noIndex = false
}) => {
  const pageTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} - Premium Men's Streetwear`;
  const pageUrl = url ? `${SITE_URL}${url}` : SITE_URL;
  const pageImage = image || DEFAULT_IMAGE;

  // JSON-LD Structured Data
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": SITE_NAME,
    "url": SITE_URL,
    "logo": DEFAULT_IMAGE,
    "description": "Premium men's streetwear brand focused on oversized t-shirts and statement pieces.",
    "sameAs": [
      "https://instagram.com/thedheelclub",
      "https://facebook.com/thedheelclub"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer service",
      "availableLanguage": ["English", "Hindi"]
    }
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": SITE_NAME,
    "url": SITE_URL,
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${SITE_URL}/shop?search={search_term_string}`,
      "query-input": "required name=search_term_string"
    }
  };

  const productSchema = product ? {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description || product.name,
    "image": product.images?.[0] || DEFAULT_IMAGE,
    "brand": {
      "@type": "Brand",
      "name": SITE_NAME
    },
    "offers": {
      "@type": "Offer",
      "url": `${SITE_URL}/product/${product.id}`,
      "priceCurrency": "INR",
      "price": product.price,
      "availability": product.stock && Object.values(product.stock).some(v => v > 0) 
        ? "https://schema.org/InStock" 
        : "https://schema.org/OutOfStock",
      "seller": {
        "@type": "Organization",
        "name": SITE_NAME
      }
    },
    "sku": product.sku || product.id,
    "category": product.category || "T-Shirts"
  } : null;

  const breadcrumbSchema = breadcrumbs ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url ? `${SITE_URL}${item.url}` : undefined
    }))
  } : null;

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noIndex ? 'noindex, nofollow' : 'index, follow'} />
      <link rel="canonical" href={pageUrl} />

      {/* Open Graph Tags */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={pageImage} />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter Card Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={pageImage} />

      {/* Product-specific OG tags */}
      {product && (
        <>
          <meta property="og:type" content="product" />
          <meta property="product:price:amount" content={product.price} />
          <meta property="product:price:currency" content="INR" />
          <meta property="product:availability" content={
            product.stock && Object.values(product.stock).some(v => v > 0) ? 'in stock' : 'out of stock'
          } />
          <meta property="product:brand" content={SITE_NAME} />
          <meta property="product:category" content={product.category || 'T-Shirts'} />
        </>
      )}

      {/* JSON-LD Structured Data */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
      {productSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      )}
      {breadcrumbSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      )}
    </Helmet>
  );
};

// Pre-configured SEO components for common pages
export const HomeSEO = () => (
  <SEO 
    title="Premium Men's Streetwear"
    description="THE DHEET CLUB - Premium streetwear for men. Oversized t-shirts, regular fit essentials, and statement typography tees. Silent by design. Dheet by nature. Free shipping across India."
    url="/"
  />
);

export const ShopSEO = ({ category }) => (
  <SEO 
    title={category ? `${category} T-Shirts` : 'Shop All T-Shirts'}
    description={`Shop premium ${category || ''} t-shirts for men at THE DHEET CLUB. High-quality fabric, clean silhouettes, limited drops. Free shipping on orders above ₹999.`}
    url="/shop"
    breadcrumbs={[
      { name: 'Home', url: '/' },
      { name: 'Shop', url: '/shop' },
      ...(category ? [{ name: category }] : [])
    ]}
  />
);

export const ProductSEO = ({ product }) => (
  <SEO 
    title={product?.name}
    description={product?.description || `${product?.name} - Premium quality ${product?.category || 't-shirt'} from THE DHEET CLUB. ${product?.fabric || 'Premium cotton'}. Limited edition streetwear.`}
    image={product?.images?.[0]}
    url={`/product/${product?.id}`}
    type="product"
    product={product}
    breadcrumbs={[
      { name: 'Home', url: '/' },
      { name: 'Shop', url: '/shop' },
      { name: product?.category || 'T-Shirts', url: `/shop?category=${encodeURIComponent(product?.category || '')}` },
      { name: product?.name }
    ]}
  />
);

export const AboutSEO = () => (
  <SEO 
    title="About Us"
    description="THE DHEET CLUB - Built for those who move in silence. Our philosophy: Silent confidence, controlled power, unbothered mindset, minimal luxury. No validation required."
    url="/about"
    breadcrumbs={[
      { name: 'Home', url: '/' },
      { name: 'About' }
    ]}
  />
);

export const ContactSEO = () => (
  <SEO 
    title="Contact Us"
    description="Get in touch with THE DHEET CLUB. Customer support for orders, returns, and general inquiries. WhatsApp support available."
    url="/contact"
    breadcrumbs={[
      { name: 'Home', url: '/' },
      { name: 'Contact' }
    ]}
  />
);

export const CartSEO = () => (
  <SEO 
    title="Shopping Cart"
    description="Your shopping cart at THE DHEET CLUB. Review your items and proceed to checkout."
    url="/cart"
    noIndex={true}
  />
);

export const CheckoutSEO = () => (
  <SEO 
    title="Checkout"
    description="Complete your order at THE DHEET CLUB. Secure checkout with multiple payment options."
    url="/checkout"
    noIndex={true}
  />
);

export const DashboardSEO = () => (
  <SEO 
    title="My Account"
    description="Manage your THE DHEET CLUB account. View orders, track shipments, and update your profile."
    url="/dashboard"
    noIndex={true}
  />
);

export const TrackOrderSEO = () => (
  <SEO 
    title="Track Order"
    description="Track your THE DHEET CLUB order. Get real-time updates on your shipment status."
    url="/track"
    breadcrumbs={[
      { name: 'Home', url: '/' },
      { name: 'Track Order' }
    ]}
  />
);

export const PolicySEO = ({ title, description, url }) => (
  <SEO 
    title={title}
    description={description}
    url={url}
    breadcrumbs={[
      { name: 'Home', url: '/' },
      { name: title }
    ]}
  />
);

export default SEO;
