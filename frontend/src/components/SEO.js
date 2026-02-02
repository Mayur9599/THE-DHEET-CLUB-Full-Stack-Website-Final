import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useSEO } from '../context/SEOContext';

// Site URL from environment
const SITE_URL = process.env.REACT_APP_BACKEND_URL || 'https://finview-admin.preview.emergentagent.com';

// SEO Component for dynamic meta tags - Now uses admin-controlled settings
const SEO = ({ 
  title,
  description,
  image,
  url,
  type = 'website',
  product = null,
  breadcrumbs = null,
  noIndex = false
}) => {
  const seoSettings = useSEO();
  
  // Use admin-controlled defaults
  const SITE_NAME = seoSettings.site_name || 'THE DHEET CLUB';
  const DEFAULT_IMAGE = seoSettings.default_image || '';
  const DEFAULT_DESCRIPTION = seoSettings.default_description || 'Premium streetwear for men.';
  
  const pageDescription = description || DEFAULT_DESCRIPTION;
  const pageTitle = title ? `${title} | ${SITE_NAME}` : seoSettings.default_title || `${SITE_NAME} - Premium Men's Streetwear`;
  const pageUrl = url ? `${SITE_URL}${url}` : SITE_URL;
  const pageImage = image || DEFAULT_IMAGE;

  // Build social links array for schema
  const socialLinksArray = [];
  if (seoSettings.social_links?.instagram) socialLinksArray.push(seoSettings.social_links.instagram);
  if (seoSettings.social_links?.facebook) socialLinksArray.push(seoSettings.social_links.facebook);
  if (seoSettings.social_links?.twitter) socialLinksArray.push(seoSettings.social_links.twitter);
  if (seoSettings.social_links?.youtube) socialLinksArray.push(seoSettings.social_links.youtube);

  // JSON-LD Structured Data - Now uses admin-controlled settings
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": SITE_NAME,
    "url": SITE_URL,
    "logo": DEFAULT_IMAGE || undefined,
    "description": seoSettings.organization_description || DEFAULT_DESCRIPTION,
    "sameAs": socialLinksArray.length > 0 ? socialLinksArray : undefined,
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
      <meta name="description" content={pageDescription} />
      <meta name="keywords" content={seoSettings.keywords || ''} />
      <meta name="robots" content={noIndex ? 'noindex, nofollow' : 'index, follow'} />
      <link rel="canonical" href={pageUrl} />

      {/* Open Graph Tags */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      {pageImage && <meta property="og:image" content={pageImage} />}
      <meta property="og:url" content={pageUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter Card Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      {pageImage && <meta name="twitter:image" content={pageImage} />}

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

// Pre-configured SEO components for common pages - Now dynamic
export const HomeSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="Premium Men's Streetwear"
      description={`${seoSettings.site_name} - ${seoSettings.default_description}`}
      url="/"
    />
  );
};

export const ShopSEO = ({ category }) => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title={category ? `${category} T-Shirts` : 'Shop All T-Shirts'}
      description={`Shop premium ${category || ''} t-shirts for men at ${seoSettings.site_name}. High-quality fabric, clean silhouettes, limited drops. Free shipping on orders above ₹999.`}
      url="/shop"
      breadcrumbs={[
        { name: 'Home', url: '/' },
        { name: 'Shop', url: '/shop' },
        ...(category ? [{ name: category }] : [])
      ]}
    />
  );
};

export const ProductSEO = ({ product }) => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title={product?.name}
      description={product?.description || `${product?.name} - Premium quality ${product?.category || 't-shirt'} from ${seoSettings.site_name}. ${product?.fabric || 'Premium cotton'}. Limited edition streetwear.`}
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
};

export const AboutSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="About Us"
      description={`${seoSettings.site_name} - Built for those who move in silence. Our philosophy: Silent confidence, controlled power, unbothered mindset, minimal luxury. No validation required.`}
      url="/about"
      breadcrumbs={[
        { name: 'Home', url: '/' },
        { name: 'About' }
      ]}
    />
  );
};

export const ContactSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="Contact Us"
      description={`Get in touch with ${seoSettings.site_name}. Customer support for orders, returns, and general inquiries. WhatsApp support available.`}
      url="/contact"
      breadcrumbs={[
        { name: 'Home', url: '/' },
        { name: 'Contact' }
      ]}
    />
  );
};

export const CartSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="Shopping Cart"
      description={`Your shopping cart at ${seoSettings.site_name}. Review your items and proceed to checkout.`}
      url="/cart"
      noIndex={true}
    />
  );
};

export const CheckoutSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="Checkout"
      description={`Complete your order at ${seoSettings.site_name}. Secure checkout with multiple payment options.`}
      url="/checkout"
      noIndex={true}
    />
  );
};

export const DashboardSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="My Account"
      description={`Manage your ${seoSettings.site_name} account. View orders, track shipments, and update your profile.`}
      url="/dashboard"
      noIndex={true}
    />
  );
};

export const TrackOrderSEO = () => {
  const seoSettings = useSEO();
  return (
    <SEO 
      title="Track Order"
      description={`Track your ${seoSettings.site_name} order. Get real-time updates on your shipment status.`}
      url="/track"
      breadcrumbs={[
        { name: 'Home', url: '/' },
        { name: 'Track Order' }
      ]}
    />
  );
};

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
