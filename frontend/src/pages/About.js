import React from 'react';

const About = () => {
  return (
    <div className="min-h-screen bg-dheet-black pt-32 px-4 md:px-8 pb-24" data-testid="about-page">
      <div className="max-w-4xl mx-auto">
        <div className="mb-24 text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_silent-power-1/artifacts/vpji0p9j_73910.png" 
            alt="THE DHEET CLUB" 
            className="h-24 w-24 object-contain mx-auto mb-12 opacity-60"
          />
          <h1 className="font-syne font-extrabold text-6xl md:text-8xl uppercase tracking-tighter leading-[0.9] mb-8" data-testid="about-title">
            THE DHEET<br/>CLUB
          </h1>
          <p className="text-xl md:text-2xl text-ash-grey uppercase tracking-[0.3em] font-medium">
            Silent Power
          </p>
        </div>

        <div className="space-y-24">
          {/* Philosophy Section */}
          <section className="space-y-8">
            <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight">Our Philosophy</h2>
            <div className="space-y-6 text-xl font-light leading-relaxed text-ash-grey">
              <p>
                The Dheet Club is not loud.<br/>
                It does not chase attention.<br/>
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
            <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight">What We Stand For</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4">Silent Confidence</h3>
                <p className="text-ash-grey leading-relaxed">
                  True power doesn't announce itself. It's felt in every gesture, every stance, every choice.
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4">Controlled Power</h3>
                <p className="text-ash-grey leading-relaxed">
                  Strength that's mastered, not flaunted. Presence that commands without demanding.
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4">Unbothered Mindset</h3>
                <p className="text-ash-grey leading-relaxed">
                  Moving through noise with clarity. Standing firm in your ground, unshaken.
                </p>
              </div>
              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight mb-4">Minimal Luxury</h3>
                <p className="text-ash-grey leading-relaxed">
                  No excess. No distraction. Just intentional design that speaks for itself.
                </p>
              </div>
            </div>
          </section>

          {/* Quality Section */}
          <section className="space-y-8 py-16 border-t border-b border-ash-grey/20">
            <h2 className="font-syne font-bold text-4xl md:text-5xl uppercase tracking-tight">Built to Last</h2>
            <div className="space-y-6 text-ash-grey leading-relaxed">
              <p>
                Premium cotton. 220-240 GSM weight. Oversized fits with drop shoulders.
                Every piece is crafted for those who know the difference between fast fashion and forever pieces.
              </p>
              <p>
                We don't do trends. We build staples.<br/>
                Limited quantities. No mass production.<br/>
                When it's gone, it's gone.
              </p>
            </div>
          </section>

          {/* Closing */}
          <section className="text-center space-y-8 py-16">
            <p className="font-syne font-bold text-3xl md:text-4xl uppercase tracking-tight">
              No Validation Required.
            </p>
            <p className="text-xl text-ash-grey font-light">
              Welcome to the club.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default About;