import { useMemo, useState } from 'react';
import { submitContactSubmission } from '../services/contentApi.js';

function QuickIcon({ type }) {
  if (type === 'phone') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.9 3.8c.4-.4 1-.5 1.5-.2l2.3 1.3c.6.3.8 1 .6 1.6l-.6 2c.8 1.8 2.2 3.2 4 4l2-.6c.6-.2 1.3 0 1.6.6l1.3 2.3c.3.5.2 1.1-.2 1.5l-1.8 1.8c-.6.6-1.5.8-2.3.5-2.8-.9-5.4-2.6-7.5-4.8-2.2-2.1-3.9-4.7-4.8-7.5-.3-.8-.1-1.7.5-2.3z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  if (type === 'email') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18v12H3z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  if (type === 'whatsapp') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9.3 8.4c.3-.3.8-.2 1 .1l.9 1.4c.2.3.2.7 0 1l-.4.5c.8 1.3 1.9 2.3 3.2 3l.5-.4c.3-.2.7-.2 1 0l1.3.8c.4.3.5.8.2 1.2-.3.5-.9.9-1.5.9-3 0-7.1-4-7.1-7.1 0-.6.3-1.2.9-1.4z" fill="currentColor" />
      </svg>
    );
  }

  if (type === 'map') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s6-5.4 6-10a6 6 0 1 0-12 0c0 4.6 6 10 6 10z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="11" r="2.2" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4h10l2 3v12H5V7z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="m9 10 2 2 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ContactSection({ contact }) {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const quickLinks = useMemo(() => {
    if (Array.isArray(contact?.quickLinks) && contact.quickLinks.length) {
      return contact.quickLinks;
    }

    return [
      { id: 'quick-call', icon: 'phone', label: 'Call', link: `tel:${contact?.phone || ''}` },
      { id: 'quick-email', icon: 'email', label: 'Email', link: `mailto:${contact?.email || ''}` },
      { id: 'quick-whatsapp', icon: 'whatsapp', label: 'WhatsApp', link: '#' },
      { id: 'quick-map', icon: 'map', label: 'Map', link: '#contact' },
    ];
  }, [contact]);

  function handleInputChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('');

    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setStatus('Name, email, and message are required.');
      return;
    }

    try {
      setSaving(true);
      await submitContactSubmission({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        message: formData.message.trim(),
      });
      setStatus('Thank you. Your message has been sent.');
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch (error) {
      setStatus(error.message || 'Failed to submit your message.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="contact" className="contact-section cosmic-contact">
      <div className="contact-top">
        <h2>{contact?.title || 'Contact With Us'}</h2>
        <div className="contact-quick-actions">
          {quickLinks.map((item, index) => (
            <a key={item.id || index} href={item.link || '#contact'} aria-label={item.label || 'Quick action'} title={item.label || 'Quick action'}>
              <QuickIcon type={item.icon} />
            </a>
          ))}
        </div>
      </div>
      <p className="contact-intro">{contact?.intro || "Let's discuss your project and build a premium digital experience for your brand."}</p>

      <div className="contact-layout">
        <div className="contact-details-wrap">
          <div className="contact-info-grid">
            <article className="contact-info-card">
              <span className="contact-label">Phone</span>
              <a className="contact-value" href={`tel:${contact?.phone || ''}`}>{contact?.phone || 'Not set yet'}</a>
            </article>
            <article className="contact-info-card">
              <span className="contact-label">Email</span>
              <a className="contact-value" href={`mailto:${contact?.email || ''}`}>{contact?.email || 'Not set yet'}</a>
            </article>
            <article className="contact-info-card">
              <span className="contact-label">Address</span>
              <p className="contact-value">{contact?.address || 'Not set yet'}</p>
            </article>
          </div>

          <form className="contact-inline-form" onSubmit={handleSubmit}>
            <input
              placeholder="Your Name"
              value={formData.name}
              onChange={(event) => handleInputChange('name', event.target.value)}
              required
            />
            <input
              placeholder="Your Email"
              type="email"
              value={formData.email}
              onChange={(event) => handleInputChange('email', event.target.value)}
              required
            />
            <input
              placeholder="Your Phone"
              value={formData.phone}
              onChange={(event) => handleInputChange('phone', event.target.value)}
            />
            <input
              placeholder="Your Message"
              value={formData.message}
              onChange={(event) => handleInputChange('message', event.target.value)}
              required
            />
            <button type="submit" disabled={saving}>{saving ? 'Sending...' : (contact?.formButtonLabel || 'Send Message')}</button>
          </form>
          {status ? <p className="contact-form-status">{status}</p> : null}
        </div>

        <div className="contact-map-card">
          <div className="map-placeholder">
            {contact?.mapImage ? <img src={contact.mapImage} alt="Office location map" /> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactSection;
