import { useEffect, useMemo, useState } from 'react';
import SectionTitle from './SectionTitle.jsx';
import ScrollNavLink from './ScrollNavLink.jsx';

function TestimonialSection({ testimonial }) {
  const slides = useMemo(() => {
    if (Array.isArray(testimonial?.slides) && testimonial.slides.length > 0) {
      return testimonial.slides;
    }

    return [
      {
        id: 'slide-default',
        quote: testimonial?.quote || 'Excellent service and amazing results! Highly recommend!',
        author: testimonial?.author || 'CEO, Tech Solutions',
        avatar: testimonial.avatar,
        rating: Number(testimonial?.rating || 5),
      },
    ];
  }, [testimonial]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const activeSlide = slides[activeIndex] || slides[0];

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <section id="testimonials" className="section-block testimonial-section">
      <SectionTitle title={testimonial?.title || 'What Our Clients Say'} />

      <article className="testimonial-slider-card">
        <div className="testimonial-main">
          <div className="testimonial-avatar">
            {activeSlide?.avatar ? <img src={activeSlide.avatar} alt={activeSlide.author} /> : null}
          </div>
          <div className="testimonial-copy">
            <p className="testimonial-quote">“{activeSlide?.quote}”</p>
            <div className="testimonial-stars">{'★'.repeat(Math.max(0, Math.min(5, Number(activeSlide?.rating || 0))))}</div>
            <span className="testimonial-author">{activeSlide?.author}</span>
          </div>
        </div>
        {slides.length > 1 ? (
          <div className="testimonial-dots" aria-label="Testimonial slide controls">
            {slides.map((slide, index) => (
              <button
                key={slide.id || index}
                type="button"
                className={index === activeIndex ? 'active' : ''}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
        ) : null}

      </article>

      <div className="testimonial-section-actions">
        <button
          type="button"
          className="testimonial-review-btn testimonial-readmore-btn"
          onClick={() => setShowAllReviews((prev) => !prev)}
        >
          {showAllReviews ? 'Hide Reviews' : 'Read More Reviews'}
        </button>
        <ScrollNavLink className="testimonial-review-btn" to={testimonial?.reviewLink || '#footer'}>
          {testimonial?.reviewButtonLabel || 'Give Your Review'}
        </ScrollNavLink>
      </div>

      {showAllReviews ? (
        <div className="testimonial-more-grid">
          {slides.map((slide, index) => (
            <article key={slide.id || index} className="testimonial-more-card">
              <div className="testimonial-more-head">
                <div className="testimonial-avatar">
                  {slide?.avatar ? <img src={slide.avatar} alt={slide.author || 'Client'} /> : null}
                </div>
                <div>
                  <strong className="testimonial-author">{slide?.author || 'Client'}</strong>
                  <div className="testimonial-stars">{'★'.repeat(Math.max(0, Math.min(5, Number(slide?.rating || 0))))}</div>
                </div>
              </div>
              <p className="testimonial-quote">“{slide?.quote || ''}”</p>
            </article>
          ))}
        </div>
      ) : null}

    </section>
  );
}

export default TestimonialSection;
