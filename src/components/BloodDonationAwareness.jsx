import { useEffect, useState } from "react";

/**
 * Two-column Blood Donation Awareness section with an automatic 4-second
 * crossfade image slideshow on the left and synced dynamic content + CTAs on the right.
 */
export default function BloodDonationAwareness({
  slides,
  intervalMs = 4000,
  onBecomeDonor,
  onFindBlood,
}) {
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
    <section
      className="ll-awareness"
      id="blood-donation-awareness"
      aria-labelledby="ll-awareness-heading"
    >
      <div
        className="ll-awareness-media"
        role="region"
        aria-roledescription="carousel"
        aria-label="Blood donation awareness gallery"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="ll-awareness-frame">
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <img
                key={slide.id}
                src={slide.src}
                alt={slide.alt}
                className={`ll-awareness-img${isActive ? " is-active" : ""}`}
                aria-hidden={!isActive}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            );
          })}
          <div className="ll-awareness-vignette" aria-hidden="true" />
        </div>

        <div className="ll-awareness-dots" role="tablist" aria-label="Select awareness slide">
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${index + 1}: ${slide.title}`}
                className={`ll-awareness-dot${isActive ? " is-active" : ""}`}
                onClick={() => setActiveIndex(index)}
              />
            );
          })}
        </div>
      </div>

      <div className="ll-awareness-content">
        <div className="ll-awareness-label-row">
          <span className="ll-awareness-drop" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
              <path d="M12 2.5C9.4 6.5 5 11.7 5 15.6A7 7 0 0 0 19 15.6C19 11.7 14.6 6.5 12 2.5Z" />
            </svg>
          </span>
          <p className="eyebrow ll-awareness-eyebrow">BLOOD DONATION AWARENESS</p>
        </div>

        <h2 id="ll-awareness-heading" className="ll-awareness-heading">
          Give the Gift of <span className="ll-awareness-highlight">Life &amp; Hope</span>
        </h2>

        <div className="ll-awareness-divider" aria-hidden="true">
          <span className="ll-awareness-divider-line" />
          <span className="ll-awareness-counter">
            {String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
        </div>

        <div className="ll-awareness-slide-copy" key={activeSlide.id} aria-live="polite">
          <h3 className="ll-awareness-slide-title">{activeSlide.title}</h3>
          <p className="ll-awareness-slide-desc">{activeSlide.description}</p>
        </div>

        <div className="ll-awareness-actions">
          <button
            type="button"
            className="primary-btn ll-awareness-btn-primary"
            onClick={onBecomeDonor}
          >
            Become a Donor <span aria-hidden="true">→</span>
          </button>
          <button
            type="button"
            className="landing-secondary ll-awareness-btn-secondary"
            onClick={onFindBlood}
          >
            Find Blood <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
