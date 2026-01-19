import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AboutSEO } from '../components/SEO';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const DEFAULT_LOGO = "https://customer-assets.emergentagent.com/job_streetwear-club/artifacts/cbwo28p7_Untitled%20design_20260117_113456_0000.png";

const About = () => {
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO);

  useEffect(() => {
    fetchLogo();
  }, []);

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

  return (
    <>
      <AboutSEO />
      <div className="min-h-screen bg-bone-white pt-32 px-4 md:px-8 pb-24" data-testid="about-page">
        <div className="max-w-4xl mx-auto">
          {/* Brand Logo - From CMS */}
          <div className="mb-24 text-center">
            <img 
              src={logoUrl} 
              alt="THE DHEET CLUB" 
              className="w-[120px] sm:w-[150px] md:w-[180px] lg:w-[200px] h-auto object-contain mx-auto mb-8"
              style={{ filter: 'none' }}
              data-testid="about-logo"
            />
            <p className="text-xl md:text-2xl text-ash-grey uppercase tracking-[0.3em] font-medium">
              Silent Power
            </p>
          </div>

        <div className="space-y-24">
          {/* Philosophy Section */}
          <section className="space-y-8">
            <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight text-dheet-black">Our Philosophy</h2>
            <div className="space-y-6 text-xl font-light leading-relaxed text-ash-grey">
              <p>
                The Dheet Club is not loud.<br/>
                It exists for those who move in silence and stand their ground.
              </p>
              <p>
                We build for the unbothered.<br/>
                For those who don't need validation.<br/>
                For the ones who are built different.
              </p>
              <p>
                Every piece is intentional.<br/>
                Every drop is limited.<br/>
                No restocks. No compromises.
              </p>
            </div>
          </section>

          {/* Values Section */}
          <section className="space-y-8">
            <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight text-dheet-black">What We Stand For</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4 text-dheet-black">Silent Confidence</h3>
                <p className="text-ash-grey leading-relaxed">
                  True power doesn't announce itself. It's felt in every gesture, every stance, every choice.
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4 text-dheet-black">Controlled Power</h3>
                <p className="text-ash-grey leading-relaxed">
                  Strength that's mastered, not flaunted. Presence that commands without demanding.
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4 text-dheet-black">Unbothered Mindset</h3>
                <p className="text-ash-grey leading-relaxed">
                  Moving through noise with clarity. Standing firm in your ground, unshaken.
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4 text-dheet-black">Minimal Luxury</h3>
                <p className="text-ash-grey leading-relaxed">
                  No excess. No distraction. Just intentional design that speaks for itself.
                </p>
              </div>
            </div>
          </section>

          {/* Quality Section */}
          <section className="space-y-8 py-16 border-t border-b border-ash-grey/20">
            <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight text-dheet-black">Built to Last</h2>
            <div className="space-y-6 text-ash-grey leading-relaxed">
              <p>
                At The Dheet Club, every T-shirt begins with fabric that holds weight, structure, and intent.
              </p>
              <p>
                Built from premium fabric.<br/>
                Designed with intention.<br/>
                Made to endure wear, time, and repetition.
              </p>
              <p>
                This is not fast fashion.<br/>
                This is The Dheet Club.
              </p>
            </div>
          </section>

          {/* Closing */}
          <section className="text-center space-y-8 py-16">
            <p className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight text-dheet-black">
              No Validation Required.
            </p>
            <p className="text-xl text-ash-grey font-light">
              Welcome to the club.
            </p>
          </section>
        </div>
      </div>
      </div>
    </>
  );
};

export default About;
