import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import HeroSection from '../components/HeroSection.jsx';
import ServicesSection from '../components/ServicesSection.jsx';
import WhyChooseSection from '../components/WhyChooseSection.jsx';
import PortfolioSection from '../components/PortfolioSection.jsx';
import TestimonialSection from '../components/TestimonialSection.jsx';
import ContactSection from '../components/ContactSection.jsx';
import FooterSection from '../components/FooterSection.jsx';
import { getPublicReviews, getSiteContent, submitPublicReview } from '../services/contentApi.js';
import defaultContent from '../utils/defaultContent.js';

function HomePage() {
  const [content, setContent] = useState(defaultContent);
  const [loading, setLoading] = useState(true);

  const reveal = {
    initial: { opacity: 0, y: 28 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.65, ease: 'easeOut' },
  };

  function buildReviewSlide(review) {
    return {
      id: review.id || `review-${Date.now()}`,
      quote: review.quote,
      author: review.author,
      avatar: review.avatar || '',
      rating: Number(review.rating || 5),
    };
  }

  function mergeReviewSlides(baseSlides, userReviews) {
    const normalizedBase = Array.isArray(baseSlides) ? baseSlides : [];
    const mappedUserReviews = (Array.isArray(userReviews) ? userReviews : []).map(buildReviewSlide);
    const userIds = new Set(mappedUserReviews.map((item) => item.id));
    const cleanBase = normalizedBase.filter((item) => !userIds.has(item.id));
    return [...mappedUserReviews, ...cleanBase];
  }

  async function handleFooterReviewSubmit(review) {
    const result = await submitPublicReview(review);
    return result?.message || 'Review submitted and waiting for admin approval.';
  }

  useEffect(() => {
    async function loadContent() {
      try {
        const [data, reviewData] = await Promise.all([
          getSiteContent(),
          getPublicReviews().catch(() => ({ reviews: [] })),
        ]);
        const userReviews = Array.isArray(reviewData?.reviews) ? reviewData.reviews : [];
        const mergedSlides = mergeReviewSlides(data?.testimonial?.slides, userReviews);
        setContent({
          ...data,
          testimonial: {
            ...(data?.testimonial || {}),
            slides: mergedSlides,
          },
        });
      } catch {
        setContent(defaultContent);
      } finally {
        setLoading(false);
      }
    }

    loadContent();
  }, []);

  if (loading) {
    return <main className="page-wrap"><p className="status">Loading website content...</p></main>;
  }

  return (
    <main id="home" className="page-wrap">
      <motion.div {...reveal} transition={{ ...reveal.transition, duration: 0.72 }}>
        <HeroSection
          hero={content.hero}
          siteName={content?.navbar?.brandName ?? content?.meta?.siteName}
          navbar={content?.navbar}
        />
      </motion.div>
      <motion.div {...reveal}>
        <ServicesSection services={content.services} />
      </motion.div>
      <motion.div {...reveal}>
        <WhyChooseSection whyChoose={content.whyChoose} />
      </motion.div>
      <motion.div {...reveal}>
        <PortfolioSection portfolio={content.portfolio} />
      </motion.div>
      <motion.div {...reveal}>
        <TestimonialSection testimonial={content.testimonial} />
      </motion.div>
      <motion.div {...reveal}>
        <ContactSection contact={content.contact} />
      </motion.div>
      <motion.div {...reveal}>
        <FooterSection footer={content.footer} onSubmitReview={handleFooterReviewSubmit} />
      </motion.div>
    </main>
  );
}

export default HomePage;
