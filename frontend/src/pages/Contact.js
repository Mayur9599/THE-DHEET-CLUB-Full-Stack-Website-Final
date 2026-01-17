import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Contact = () => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API}/contact`, formData);
      toast.success('Message sent successfully');
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      toast.error('Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="contact-page">
      <div className="max-w-5xl mx-auto">
        <div className="mb-16 text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_cc598b66-495d-4d4d-81a3-45b7e2262168/artifacts/4qcqfndd_Untitled%20design_20260117_113456_0000.png" 
            alt="THE DHEET CLUB" 
            className="h-24 w-auto object-contain mx-auto mb-8"
          />
          <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-6 text-dheet-black" data-testid="contact-title">Contact Us</h1>
          <p className="text-ash-grey text-sm uppercase tracking-widest">We're here to help</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Contact Info */}
          <div className="space-y-12">
            <div>
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-8 text-dheet-black">Get in Touch</h2>
              <p className="text-ash-grey leading-relaxed mb-8">
                Have questions about your order, our products, or anything else? We're here to help.
              </p>
            </div>

            <div className="pt-8 border-t border-ash-grey/20">
              <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">Business Hours</p>
              <p className="text-dheet-black">Monday - Saturday: 10:00 AM - 7:00 PM IST</p>
              <p className="text-dheet-black">Sunday: Closed</p>
            </div>
          </div>

          {/* Contact Form */}
          <div>
            <form onSubmit={handleSubmit} className="space-y-6" data-testid="contact-form">
              <div>
                <input
                  type="text"
                  placeholder="NAME"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                  data-testid="contact-name-input"
                />
              </div>

              <div>
                <input
                  type="email"
                  placeholder="EMAIL"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest text-dheet-black"
                  data-testid="contact-email-input"
                />
              </div>

              <div>
                <textarea
                  placeholder="MESSAGE"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                  rows={6}
                  className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-dheet-black focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest resize-none text-dheet-black"
                  data-testid="contact-message-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-dheet-black text-bone-white px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-ink-black transition-all duration-300 transform active:scale-95 disabled:opacity-50"
                data-testid="contact-submit-button"
              >
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
