import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CMSPage = () => {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const fetchPage = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API}/pages/${slug}`);
      setPage(response.data);
    } catch (err) {
      setError('Page not found');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bone-white flex items-center justify-center pt-20">
        <div className="animate-pulse text-ash-grey">Loading...</div>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-screen bg-bone-white flex flex-col items-center justify-center pt-20 px-4">
        <h1 className="font-syne font-bold text-4xl uppercase mb-4 text-dheet-black">Page Not Found</h1>
        <p className="text-ash-grey mb-8">The page you're looking for doesn't exist or has been moved.</p>
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 bg-dheet-black text-bone-white px-6 py-3 text-sm font-bold uppercase tracking-widest hover:bg-ash-grey transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{page.meta_title || page.title} | THE DHEET CLUB</title>
        {page.meta_description && <meta name="description" content={page.meta_description} />}
      </Helmet>

      <div className="min-h-screen bg-bone-white pt-20 md:pt-24" data-testid="cms-page">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 md:py-16">
          {/* Page Title */}
          <h1 className="font-syne font-bold text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight mb-8 text-dheet-black" data-testid="cms-page-title">
            {page.title}
          </h1>

          {/* Page Content - Rendered as HTML */}
          <div 
            className="prose prose-lg max-w-none text-dheet-black prose-headings:font-syne prose-headings:uppercase prose-headings:tracking-tight prose-a:text-ash-grey prose-a:hover:text-dheet-black prose-p:text-dheet-black/80 prose-li:text-dheet-black/80"
            dangerouslySetInnerHTML={{ __html: page.content }}
            data-testid="cms-page-content"
          />

          {/* Back Link */}
          <div className="mt-12 pt-8 border-t border-ash-grey/20">
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-sm text-ash-grey hover:text-dheet-black transition-colors uppercase tracking-widest"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Home
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default CMSPage;
