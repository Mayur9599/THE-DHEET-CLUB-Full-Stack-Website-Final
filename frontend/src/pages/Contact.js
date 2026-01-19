import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Phone, Mail, MapPin, Clock, Instagram, Facebook, MessageCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Fallback logo - matches other pages
const DEFAULT_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

// Contact type icons
const CONTACT_ICONS = {
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
  instagram: Instagram,
  facebook: Facebook
};

const Contact = () => {
  const [loading, setLoading] = useState(false);
  const [brandInfo, setBrandInfo] = useState(null);
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  useEffect(() => {
    fetchBrandInfo();
    fetchLogo();
  }, []);

  const fetchBrandInfo = async () => {
    try {
      const response = await axios.get(`${API}/brand-info`);
      setBrandInfo(response.data);
    } catch (error) {
      console.error('Failed to fetch brand info:', error);
    }
  };

  const fetchLogo = async () => {
    try {
      const response = await axios.get(`${API}/logo`);
      if (response.data?.logo_url) {
        setLogoUrl(response.data.logo_url);
      }
    } catch (error) {
      console.error('Failed to fetch logo:', error);
    }
  };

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

  // Get visible contact details grouped by purpose
  const contacts = brandInfo?.contact_details?.filter(c => c.is_visible) || [];
  const addresses = brandInfo?.addresses?.filter(a => a.is_visible) || [];

  // Group contacts by type
  const phoneContacts = contacts.filter(c => c.type === 'phone');
  const whatsappContacts = contacts.filter(c => c.type === 'whatsapp');
  const emailContacts = contacts.filter(c => c.type === 'email');

  return (
    <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="contact-page">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-16 text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_cc598b66-495d-4d4d-81a3-45b7e2262168/artifacts/4qcqfndd_Untitled%20design_20260117_113456_0000.png" 
            alt="THE DHEET CLUB" 
            className="h-20 w-auto object-contain mx-auto mb-8"
          />
          <h1 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-4 text-dheet-black" data-testid="contact-title">
            Contact Us
          </h1>
          <p className="text-ash-grey text-sm uppercase tracking-widest">We're here to help</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Contact Info */}
          <div className="space-y-10">
            <div>
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-6 text-dheet-black">Get in Touch</h2>
              <p className="text-ash-grey leading-relaxed">
                Have questions about your order, our products, or anything else? We're here to help. Reach out through any of the channels below.
              </p>
            </div>

            {/* Phone Numbers */}
            {(phoneContacts.length > 0 || brandInfo?.support_phone) && (
              <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
                <div className="flex items-center gap-3 mb-4">
                  <Phone className="w-6 h-6 text-dheet-black" />
                  <h3 className="font-syne font-bold text-lg uppercase text-dheet-black">Phone</h3>
                </div>
                <div className="space-y-3">
                  {phoneContacts.length > 0 ? (
                    phoneContacts.map((contact, idx) => (
                      <div key={idx}>
                        <a 
                          href={`tel:${contact.value.replace(/\s/g, '')}`}
                          className="text-dheet-black hover:text-ash-grey transition-colors text-lg"
                        >
                          {contact.value}
                        </a>
                        {contact.label && (
                          <p className="text-xs text-ash-grey uppercase tracking-wider mt-1">{contact.label}</p>
                        )}
                      </div>
                    ))
                  ) : brandInfo?.support_phone && (
                    <a 
                      href={`tel:${brandInfo.support_phone.replace(/\s/g, '')}`}
                      className="text-dheet-black hover:text-ash-grey transition-colors text-lg"
                    >
                      {brandInfo.support_phone}
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* WhatsApp */}
            {whatsappContacts.length > 0 && (
              <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
                <div className="flex items-center gap-3 mb-4">
                  <MessageCircle className="w-6 h-6 text-dheet-black" />
                  <h3 className="font-syne font-bold text-lg uppercase text-dheet-black">WhatsApp</h3>
                </div>
                <div className="space-y-3">
                  {whatsappContacts.map((contact, idx) => (
                    <div key={idx}>
                      <a 
                        href={`https://wa.me/${contact.value.replace(/[+\s]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 text-sm font-bold uppercase tracking-widest hover:bg-green-700 transition-all"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Chat on WhatsApp
                      </a>
                      {contact.label && (
                        <p className="text-xs text-ash-grey uppercase tracking-wider mt-2">{contact.label}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Email */}
            {(emailContacts.length > 0 || brandInfo?.support_email) && (
              <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
                <div className="flex items-center gap-3 mb-4">
                  <Mail className="w-6 h-6 text-dheet-black" />
                  <h3 className="font-syne font-bold text-lg uppercase text-dheet-black">Email</h3>
                </div>
                <div className="space-y-3">
                  {emailContacts.length > 0 ? (
                    emailContacts.map((contact, idx) => (
                      <div key={idx}>
                        <a 
                          href={`mailto:${contact.value}`}
                          className="text-dheet-black hover:text-ash-grey transition-colors"
                        >
                          {contact.value}
                        </a>
                        {contact.label && (
                          <p className="text-xs text-ash-grey uppercase tracking-wider mt-1">{contact.label}</p>
                        )}
                      </div>
                    ))
                  ) : brandInfo?.support_email && (
                    <a 
                      href={`mailto:${brandInfo.support_email}`}
                      className="text-dheet-black hover:text-ash-grey transition-colors"
                    >
                      {brandInfo.support_email}
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Addresses */}
            {addresses.length > 0 && (
              <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
                <div className="flex items-center gap-3 mb-4">
                  <MapPin className="w-6 h-6 text-dheet-black" />
                  <h3 className="font-syne font-bold text-lg uppercase text-dheet-black">Address</h3>
                </div>
                <div className="space-y-6">
                  {addresses.map((addr, idx) => (
                    <div key={idx}>
                      {addr.label && (
                        <p className="text-xs text-ash-grey uppercase tracking-wider mb-2">{addr.label}</p>
                      )}
                      <p className="text-dheet-black">{addr.address_line1}</p>
                      {addr.address_line2 && <p className="text-dheet-black">{addr.address_line2}</p>}
                      <p className="text-dheet-black">{addr.city}, {addr.state} - {addr.pincode}</p>
                      <p className="text-dheet-black">{addr.country}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Business Hours */}
            {brandInfo?.business_hours && (
              <div className="border border-ash-grey/20 p-6 bg-sand-beige/10">
                <div className="flex items-center gap-3 mb-4">
                  <Clock className="w-6 h-6 text-dheet-black" />
                  <h3 className="font-syne font-bold text-lg uppercase text-dheet-black">Business Hours</h3>
                </div>
                <p className="text-dheet-black">{brandInfo.business_hours}</p>
              </div>
            )}
          </div>

          {/* Contact Form */}
          <div>
            <div className="border border-ash-grey/20 p-8 bg-sand-beige/10">
              <h2 className="font-syne font-bold text-2xl uppercase tracking-tight mb-8 text-dheet-black">Send a Message</h2>
              <form onSubmit={handleSubmit} className="space-y-6" data-testid="contact-form">
                <div>
                  <label className="block text-xs text-ash-grey uppercase tracking-widest mb-2">Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full bg-bone-white border border-ash-grey/30 px-4 py-4 focus:border-dheet-black focus:outline-none transition-colors text-sm text-dheet-black"
                    data-testid="contact-name-input"
                  />
                </div>

                <div>
                  <label className="block text-xs text-ash-grey uppercase tracking-widest mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="w-full bg-bone-white border border-ash-grey/30 px-4 py-4 focus:border-dheet-black focus:outline-none transition-colors text-sm text-dheet-black"
                    data-testid="contact-email-input"
                  />
                </div>

                <div>
                  <label className="block text-xs text-ash-grey uppercase tracking-widest mb-2">Message</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    rows={6}
                    className="w-full bg-bone-white border border-ash-grey/30 px-4 py-4 focus:border-dheet-black focus:outline-none transition-colors text-sm resize-none text-dheet-black"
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

            {/* Quick Help */}
            <div className="mt-8 p-6 border border-ash-grey/20 bg-dheet-black text-bone-white">
              <h3 className="font-syne font-bold text-lg uppercase mb-4">Need Quick Help?</h3>
              <div className="space-y-3 text-sm">
                <p>
                  <span className="text-sand-beige">Track Order:</span>{' '}
                  <a href="/track" className="hover:text-sand-beige transition-colors">Click here</a>
                </p>
                <p>
                  <span className="text-sand-beige">Return Request:</span>{' '}
                  <a href="/returns" className="hover:text-sand-beige transition-colors">View policy</a>
                </p>
                <p>
                  <span className="text-sand-beige">FAQs:</span>{' '}
                  <a href="/shipping" className="hover:text-sand-beige transition-colors">Shipping info</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
