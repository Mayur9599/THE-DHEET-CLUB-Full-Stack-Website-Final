import React, { useState } from 'react';
import axios from 'axios';
import { Mail, Phone } from 'lucide-react';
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
    <div className="min-h-screen bg-dheet-black pt-32 px-4 md:px-8 pb-24" data-testid="contact-page">
      <div className="max-w-5xl mx-auto">
        <div className="mb-16 text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/vpji0p9j_73910.png" 
            alt="THE DHEET CLUB" 
            className="h-20 w-20 object-contain mx-auto mb-8 opacity-60"
          />
          <h1 className="font-syne font-bold text-5xl md:text-7xl uppercase tracking-tight mb-6" data-testid="contact-title">Contact Us</h1>
          <p className="text-ash-grey text-sm uppercase tracking-widest">We're here to help</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Contact Info */}
          <div className="space-y-12">
            <div>
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-8">Get in Touch</h2>
              <p className="text-ash-grey leading-relaxed mb-8">
                Have questions about your order, our products, or anything else? We're here to help.
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Mail className="w-5 h-5 text-sand-beige" />
                  <h3 className="text-sm font-bold uppercase tracking-widest">Email Support</h3>
                </div>
                <a href="mailto:mayur.innani@thedheetclub.com" className="block text-ash-grey hover:text-bone-white transition-colors mb-2">
                  mayur.innani@thedheetclub.com
                </a>
                <a href="mailto:onkar.munale@thedheetclub.com" className="block text-ash-grey hover:text-bone-white transition-colors">
                  onkar.munale@thedheetclub.com
                </a>
              </div>

              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Phone className="w-5 h-5 text-sand-beige" />
                  <h3 className="text-sm font-bold uppercase tracking-widest">Customer Support</h3>
                </div>
                <a href="tel:+917666313466" className="block text-ash-grey hover:text-bone-white transition-colors mb-2">
                  +91 7666313466
                </a>
                <a href="tel:+917875750009" className="block text-ash-grey hover:text-bone-white transition-colors">
                  +91 7875750009
                </a>
              </div>
            </div>

            <div className="pt-8 border-t border-ash-grey/20">
              <p className="text-sm text-ash-grey uppercase tracking-widest mb-4">Business Hours</p>
              <p className="text-ash-grey">Monday - Saturday: 10:00 AM - 7:00 PM IST</p>
              <p className="text-ash-grey">Sunday: Closed</p>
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
                  className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest"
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
                  className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest"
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
                  className="w-full bg-transparent border-b border-ash-grey px-0 py-4 focus:border-bone-white focus:outline-none transition-colors placeholder:text-ash-grey/50 text-sm uppercase tracking-widest resize-none"
                  data-testid="contact-message-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-bone-white text-dheet-black px-8 py-5 text-sm font-bold uppercase tracking-widest hover:bg-sand-beige transition-all duration-300 transform active:scale-95 disabled:opacity-50"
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