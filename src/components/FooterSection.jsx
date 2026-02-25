import { useEffect, useState } from 'react';
import { submitReviewEditRequest } from '../services/contentApi.js';

function FooterSection({ footer, onSubmitReview }) {
  const [status, setStatus] = useState('');
  const [toast, setToast] = useState('');
  const [previewImage, setPreviewImage] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editModalTitle, setEditModalTitle] = useState('Request Review Edit');
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    requestType: 'update',
    proposedAuthor: '',
    proposedQuote: '',
    proposedRating: '',
    notes: '',
  });
  const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const imageFile = formData.get('avatar');
    let avatar = '';

    if (imageFile && imageFile instanceof File && imageFile.size > 0) {
      if (imageFile.size > MAX_IMAGE_SIZE_BYTES) {
        const message = 'Image is too large. Please upload an image under 2MB.';
        setStatus(message);
        setToast(message);
        return;
      }
      try {
        avatar = await readFileAsDataUrl(imageFile);
      } catch {
        setStatus('Image processing failed. Please try another picture.');
        return;
      }
    }

    const reviewPayload = {
      author: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      rating: Number(formData.get('rating') || 5),
      quote: String(formData.get('review') || '').trim(),
      avatar,
    };

    if (!reviewPayload.author || !reviewPayload.email || !reviewPayload.quote) {
      setStatus('Please fill your name, email, and review message.');
      return;
    }

    try {
      if (typeof onSubmitReview === 'function') {
        const message = await onSubmitReview(reviewPayload);
      setToast(message || 'Thanks! Your review was sent for admin approval.');
      }
      setStatus('');
      form.reset();
      setPreviewImage('');
    } catch (error) {
      const message = error?.message || 'Failed to submit review. Please try again.';
      setStatus(message);
      setToast(message);
    }
  }

  function updateEditField(field, value) {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleEditRequestSubmit(event) {
    event.preventDefault();
    const payload = {
      name: editForm.name.trim(),
      email: editForm.email.trim(),
      requestType: editForm.requestType,
      proposedAuthor: editForm.proposedAuthor.trim(),
      proposedQuote: editForm.proposedQuote.trim(),
      proposedRating: editForm.proposedRating ? Number(editForm.proposedRating) : undefined,
      notes: editForm.notes.trim(),
    };

    const hasProposal = Boolean(payload.proposedAuthor || payload.proposedQuote || payload.proposedRating);
    if (!payload.name || !payload.email || (payload.requestType === 'update' && !hasProposal)) {
      const message = payload.requestType === 'delete'
        ? 'Name and email are required for delete request.'
        : 'Name, email, and at least one corrected field are required.';
      setToast(message);
      return;
    }

    try {
      const result = await submitReviewEditRequest(payload);
      setToast(result?.message || 'Edit request sent to admin.');
      setEditModalOpen(false);
      setEditForm({
        name: '',
        email: '',
        requestType: 'update',
        proposedAuthor: '',
        proposedQuote: '',
        proposedRating: '',
        notes: '',
      });
    } catch (error) {
      setToast(error?.message || 'Failed to send edit request.');
    }
  }

  return (
    <footer id="footer" className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <h3>{footer?.title || 'Share Your Review'}</h3>
          <p>{footer?.subtitle || 'Your feedback helps us improve our service quality and client experience.'}</p>
          <small>© {new Date().getFullYear()} {footer?.copyright || 'Digital Agency. All rights reserved.'}</small>
        </div>

        <form className="footer-review-form" onSubmit={handleSubmit}>
          <input type="text" name="name" placeholder={footer?.form?.namePlaceholder || 'Your Name'} required />
          <input type="email" name="email" placeholder={footer?.form?.emailPlaceholder || 'Your Email'} required />
          <select name="rating" defaultValue="5" required>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
          <label className="footer-file-label">
            {footer?.form?.photoLabel || 'Add Your Photo'}
            <input
              type="file"
              name="avatar"
              accept="image/*"
              capture="environment"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  setPreviewImage('');
                  return;
                }
                const objectUrl = URL.createObjectURL(file);
                setPreviewImage(objectUrl);
              }}
            />
          </label>
          {previewImage ? <img className="footer-photo-preview" src={previewImage} alt="Review avatar preview" /> : null}
          <textarea name="review" placeholder={footer?.form?.reviewPlaceholder || 'Write your review'} rows={4} required />
          <button type="submit">{footer?.form?.submitButtonLabel || 'Submit Review'}</button>
          {status ? <p className="footer-review-status">{status}</p> : null}
        </form>
      </div>
      <div className="footer-edit-request-wrap">
        <button
          type="button"
          className="footer-edit-request-btn"
          onClick={() => {
            setEditForm((prev) => ({ ...prev, requestType: 'update' }));
            setEditModalTitle('Request Review Edit');
            setEditModalOpen(true);
          }}
        >
          Request Review Edit
        </button>
        <button
          type="button"
          className="footer-edit-request-btn danger"
          onClick={() => {
            setEditForm((prev) => ({ ...prev, requestType: 'delete' }));
            setEditModalTitle('Request Review Delete');
            setEditModalOpen(true);
          }}
        >
          Request Review Delete
        </button>
      </div>
      {editModalOpen ? (
        <div className="review-edit-modal-overlay" role="dialog" aria-modal="true">
          <div className="review-edit-modal">
            <h3>{editModalTitle}</h3>
            <p>Send correction request to admin. Admin will verify and publish after update.</p>
            <form className="review-edit-form" onSubmit={handleEditRequestSubmit}>
              <input
                value={editForm.name}
                onChange={(event) => updateEditField('name', event.target.value)}
                placeholder="Your Name"
                required
              />
              <input
                type="email"
                value={editForm.email}
                onChange={(event) => updateEditField('email', event.target.value)}
                placeholder="Your Email"
                required
              />
              <select
                value={editForm.requestType}
                onChange={(event) => updateEditField('requestType', event.target.value)}
              >
                <option value="update">Update Wrong Info</option>
                <option value="delete">Delete My Review</option>
              </select>
              <input
                value={editForm.proposedAuthor}
                onChange={(event) => updateEditField('proposedAuthor', event.target.value)}
                placeholder="Correct Name (optional)"
                disabled={editForm.requestType === 'delete'}
              />
              <textarea
                value={editForm.proposedQuote}
                onChange={(event) => updateEditField('proposedQuote', event.target.value)}
                placeholder="Correct Review Text (optional)"
                rows={3}
                disabled={editForm.requestType === 'delete'}
              />
              <input
                type="number"
                min="1"
                max="5"
                value={editForm.proposedRating}
                onChange={(event) => updateEditField('proposedRating', event.target.value)}
                placeholder="Correct Rating (1-5, optional)"
                disabled={editForm.requestType === 'delete'}
              />
              <textarea
                value={editForm.notes}
                onChange={(event) => updateEditField('notes', event.target.value)}
                placeholder={editForm.requestType === 'delete' ? 'Why do you want to delete? (optional)' : 'What was wrong? (optional note)'}
                rows={2}
              />
              <div className="review-edit-actions">
                <button type="submit">Send Request</button>
                <button type="button" className="danger" onClick={() => setEditModalOpen(false)}>Close</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {toast ? <div className="site-toast">{toast}</div> : null}
    </footer>
  );
}

export default FooterSection;
