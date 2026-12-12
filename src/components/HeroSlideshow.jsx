import { useEffect, useState } from "react";

/**
 * Right-side hero visual with a 4-second automatic crossfade slideshow,
 * burgundy content overlay, navigation dots, and two subtle floating info cards.
 */
export default function HeroSlideshow({ slides, intervalMs = 4000 }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || !slides || slides.length <= 1) {
      return undefined;
    }
    const timerId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timerId);
  }, [isPaused, activeIndex, slides, intervalMs]);

  if (!slides || slides.length === 0) {
    return null;
  }

  const activeSlide = slides[activeIndex] ?? slides[0];

  return (
    <div
      className="ll-hero-visual"
      role="region"
      aria-roledescription="carousel"
      aria-label="Blood donation and healthcare highlights"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="ll-hero-float-card ll-hero-float-top" aria-hidden="true">
        <span className="ll-hero-float-icon">❤️</span>
        <div className="ll-hero-float-text">
          <strong>Every Drop Counts</strong>
          <small>Your donation matters.</small>
        </div>
      </div>

      <div className="ll-hero-slide-frame">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <img
              key={slide.id}
              src={slide.src}
              alt={slide.alt}
              className={`ll-hero-slide-img${isActive ? " is-active" : ""}`}
              aria-hidden={!isActive}
              loading={index === 0 ? "eager" : "lazy"}
              decoding="async"
            />
          );
        })}

        <div className="ll-hero-slide-scrim" aria-hidden="true" />

        <div className="ll-hero-overlay-card">
          <div className="ll-hero-overlay-copy" key={activeSlide.id} aria-live="polite">
            <h3>{activeSlide.heading}</h3>
            <p>{activeSlide.description}</p>
          </div>

          <div className="ll-hero-dots" role="tablist" aria-label="Choose hero slide">
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Slide ${index + 1}: ${slide.heading}`}
                  className={`ll-hero-dot${isActive ? " is-active" : ""}`}
                  onClick={() => setActiveIndex(index)}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="ll-hero-float-card ll-hero-float-bottom" aria-hidden="true">
        <span className="ll-hero-float-icon">🩸</span>
        <div className="ll-hero-float-text">
          <strong>Blood Donation</strong>
          <small>Be a lifesaver today.</small>
        </div>
      </div>
    </div>
  );
}
