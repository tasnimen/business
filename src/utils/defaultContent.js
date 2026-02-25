const defaultContent = {
  meta: {
    siteName: 'Nexora Digital',
    tagline: 'We Build Premium Digital Experiences',
  },
  navbar: {
    brandName: '',
    logoImage: '',
    logoAlt: 'Brand logo',
    links: [
      { id: 'nav-home', label: 'Home', link: '#home' },
      { id: 'nav-services', label: 'Services', link: '#services' },
      { id: 'nav-portfolio', label: 'Portfolio', link: '#portfolio' },
      { id: 'nav-about', label: 'About Us', link: '#why' },
      { id: 'nav-blog', label: 'Blog', link: '#portfolio' },
    ],
    cta: {
      label: 'Contact Us',
      link: '#contact',
    },
  },
  hero: {
    title: 'Grow Your Business Digitally',
    highlight: 'with Smart Solutions',
    servicesText: 'Website | App | SEO | Branding | Marketing | Automation',
    primaryButton: {
      label: 'Get Free Consultation',
      link: '#contact',
    },
    secondaryButton: {
      label: 'View Our Work',
      link: '#portfolio',
    },
    visuals: {
      laptopImage: '',
      phoneImage: '',
      sideImage: '',
    },
  },
  services: {
    title: 'Our Services',
    items: [],
  },
  whyChoose: {
    title: 'Why Choose Us?',
    intro: '',
    image: '',
    points: [],
  },
  portfolio: {
    title: 'Our Portfolio',
    items: [],
  },
  testimonial: {
    title: 'What Our Clients Say',
    reviewButtonLabel: 'Give Your Review',
    reviewLink: '#footer',
    quote: '',
    author: '',
    avatar: '',
    rating: 5,
    slides: [],
  },
  contact: {
    title: 'Contact With Us',
    intro: 'Let us plan your project, timeline, and budget with a clear strategy call.',
    phone: '',
    email: '',
    address: '',
    mapImage: '',
    formButtonLabel: 'Send Message',
    quickLinks: [
      { id: 'quick-call', icon: 'phone', label: 'Call', link: 'tel:' },
      { id: 'quick-email', icon: 'email', label: 'Email', link: 'mailto:' },
      { id: 'quick-whatsapp', icon: 'whatsapp', label: 'WhatsApp', link: '#' },
      { id: 'quick-map', icon: 'map', label: 'Map', link: '#contact' },
    ],
  },
  footer: {
    title: 'Share Your Review',
    subtitle: 'Your feedback helps us improve our service quality and client experience.',
    copyright: 'Digital Agency. All rights reserved.',
    form: {
      namePlaceholder: 'Your Name',
      emailPlaceholder: 'Your Email',
      reviewPlaceholder: 'Write your review',
      photoLabel: 'Add Your Photo',
      submitButtonLabel: 'Submit Review',
    },
  },
};

export default defaultContent;
