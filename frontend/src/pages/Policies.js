import React from 'react';

const PolicyPage = ({ title, content }) => {
  return (
    <div className="min-h-screen bg-dheet-black pt-32 px-4 md:px-8 pb-24">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-syne font-bold text-4xl md:text-6xl uppercase tracking-tight mb-16">{title}</h1>
        <div className="prose prose-invert max-w-none space-y-8 text-ash-grey leading-relaxed">
          {content}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicy = () => (
  <PolicyPage
    title="Privacy Policy"
    content={
      <>
        <p className="text-bone-white font-medium">Effective Date: December 2024</p>
        
        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Information We Collect</h2>
          <p>We collect information you provide directly to us, including name, email address, shipping address, phone number, and payment information when you make a purchase or create an account.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">How We Use Your Information</h2>
          <p>We use the information we collect to:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Process and fulfill your orders</li>
            <li>Send you order confirmations and shipping updates</li>
            <li>Respond to your comments and questions</li>
            <li>Improve our products and services</li>
            <li>Send you marketing communications (with your consent)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Information Sharing</h2>
          <p>We do not sell or rent your personal information to third parties. We may share your information with service providers who help us operate our business, such as payment processors and shipping companies.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Data Security</h2>
          <p>We take reasonable measures to protect your personal information from unauthorized access, use, or disclosure. However, no internet transmission is completely secure.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Your Rights</h2>
          <p>You have the right to access, correct, or delete your personal information. Contact us at mayur.innani@thedheetclub.com to exercise these rights.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Contact Us</h2>
          <p>If you have questions about this Privacy Policy, please contact us at:<br />
          Email: mayur.innani@thedheetclub.com<br />
          Phone: +91 7666313466</p>
        </section>
      </>
    }
  />
);

export const TermsAndConditions = () => (
  <PolicyPage
    title="Terms & Conditions"
    content={
      <>
        <p className="text-bone-white font-medium">Last Updated: December 2024</p>
        
        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Agreement to Terms</h2>
          <p>By accessing and using THE DHEET CLUB website, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use our services.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Products and Pricing</h2>
          <p>All products are subject to availability. Prices are in Indian Rupees (INR) and include applicable taxes. We reserve the right to modify prices without prior notice.</p>
          <p className="mt-4">Limited edition products are available while stocks last. No restocks will be made for limited edition items.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Orders and Payment</h2>
          <p>When you place an order, you are making an offer to purchase. We reserve the right to accept or reject any order. Payment must be received in full before we process your order.</p>
          <p className="mt-4">We accept payment via Razorpay, which supports UPI, credit cards, debit cards, and net banking.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Intellectual Property</h2>
          <p>All content on this website, including text, graphics, logos, and images, is the property of THE DHEET CLUB and is protected by copyright laws.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Limitation of Liability</h2>
          <p>THE DHEET CLUB shall not be liable for any indirect, incidental, or consequential damages arising from the use of our products or services.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Contact Information</h2>
          <p>For questions about these Terms, contact us at:<br />
          Email: mayur.innani@thedheetclub.com<br />
          Phone: +91 7666313466</p>
        </section>
      </>
    }
  />
);

export const ShippingPolicy = () => (
  <PolicyPage
    title="Shipping Policy"
    content={
      <>
        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Shipping Within India</h2>
          <p>We currently ship within India only. Free shipping is available on all orders.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Processing Time</h2>
          <p>Orders are processed within 2-3 business days. You will receive a confirmation email with tracking information once your order is shipped.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Delivery Time</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Metro Cities: 3-5 business days</li>
            <li>Other Cities: 5-7 business days</li>
            <li>Remote Areas: 7-10 business days</li>
          </ul>
          <p className="mt-4">Delivery times are estimates and may vary due to circumstances beyond our control.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Tracking</h2>
          <p>You will receive a tracking number via email once your order is shipped. You can track your order through our courier partner's website.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Failed Delivery</h2>
          <p>If delivery fails due to incorrect address or unavailability, the order will be returned to us. Additional shipping charges may apply for re-delivery.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Contact Us</h2>
          <p>For shipping inquiries, contact us at:<br />
          Email: mayur.innani@thedheetclub.com<br />
          Phone: +91 7666313466</p>
        </section>
      </>
    }
  />
);

export const ReturnsPolicy = () => (
  <PolicyPage
    title="Return & Refund Policy"
    content={
      <>
        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Return Window</h2>
          <p>We accept returns within 7 days of delivery. The product must be unused, unwashed, and in its original packaging with all tags attached.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Non-Returnable Items</h2>
          <p>Limited edition products marked as "No Restock" are final sale and cannot be returned or exchanged.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">How to Return</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Contact us at mayur.innani@thedheetclub.com with your order number</li>
            <li>Wait for return approval and instructions</li>
            <li>Pack the item securely with original packaging</li>
            <li>Ship the item back to the address provided</li>
          </ul>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Refund Process</h2>
          <p>Once we receive and inspect your return, we will process your refund within 5-7 business days. The refund will be credited to your original payment method.</p>
          <p className="mt-4">Shipping charges are non-refundable. Return shipping costs are the customer's responsibility unless the item is defective.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Exchanges</h2>
          <p>We currently do not offer direct exchanges. If you need a different size or item, please return the original item for a refund and place a new order.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Contact Us</h2>
          <p>For return inquiries, contact us at:<br />
          Email: mayur.innani@thedheetclub.com<br />
          Phone: +91 7666313466</p>
        </section>
      </>
    }
  />
);

export const CancellationPolicy = () => (
  <PolicyPage
    title="Cancellation Policy"
    content={
      <>
        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Order Cancellation</h2>
          <p>You can cancel your order within 24 hours of placing it, provided it has not been shipped. Once shipped, orders cannot be cancelled.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">How to Cancel</h2>
          <p>To cancel an order:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Contact us immediately at mayur.innani@thedheetclub.com</li>
            <li>Provide your order number and reason for cancellation</li>
            <li>Wait for confirmation of cancellation</li>
          </ul>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Refund for Cancelled Orders</h2>
          <p>If your order is successfully cancelled before shipping, a full refund will be processed within 5-7 business days to your original payment method.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Limited Edition Items</h2>
          <p>Limited edition products may have stricter cancellation policies. Please review product details before purchasing.</p>
        </section>

        <section>
          <h2 className="text-bone-white font-bold text-2xl uppercase tracking-tight mb-4">Contact Us</h2>
          <p>For cancellation requests, contact us at:<br />
          Email: mayur.innani@thedheetclub.com<br />
          Phone: +91 7666313466</p>
        </section>
      </>
    }
  />
);
