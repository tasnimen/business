import { useEffect, useMemo, useRef, useState } from 'react';
import {
  adminLogin,
  adminLogout,
  checkBackendHealth,
  getContactSubmissions,
  getAdminReviews,
  getRecoveryQuestion,
  getSiteContentHistory,
  getSiteContent,
  markContactSubmissionRead,
  deleteContactSubmission,
  deleteAdminReview,
  restoreSiteContentSnapshot,
  requestPasswordReset,
  resetPassword,
  setAdminReviewVisibility,
  getReviewEditRequests,
  markReviewEditRequestRead,
  applyReviewEditRequest,
  deleteReviewEditRequest,
  updateSiteContent,
} from '../services/contentApi.js';
import defaultContent from '../utils/defaultContent.js';

const ADMIN_DRAFT_KEY = 'admin_content_draft_v1';

function deepClone(payload) {
  return JSON.parse(JSON.stringify(payload));
}

function normalizeContent(data) {
  return {
    ...defaultContent,
    ...data,
    navbar: {
      ...defaultContent.navbar,
      ...(data?.navbar || {}),
      links: Array.isArray(data?.navbar?.links) ? data.navbar.links : defaultContent.navbar.links,
      cta: {
        ...defaultContent.navbar.cta,
        ...(data?.navbar?.cta || {}),
      },
    },
    hero: {
      ...defaultContent.hero,
      ...(data?.hero || {}),
      primaryButton: {
        ...defaultContent.hero.primaryButton,
        ...(data?.hero?.primaryButton || {}),
      },
      secondaryButton: {
        ...defaultContent.hero.secondaryButton,
        ...(data?.hero?.secondaryButton || {}),
      },
      visuals: {
        ...defaultContent.hero.visuals,
        ...(data?.hero?.visuals || {}),
      },
    },
    services: {
      ...defaultContent.services,
      ...(data?.services || {}),
      items: Array.isArray(data?.services?.items) ? data.services.items : [],
    },
    whyChoose: {
      ...defaultContent.whyChoose,
      ...(data?.whyChoose || {}),
      points: Array.isArray(data?.whyChoose?.points) ? data.whyChoose.points : [],
    },
    portfolio: {
      ...defaultContent.portfolio,
      ...(data?.portfolio || {}),
      items: Array.isArray(data?.portfolio?.items) ? data.portfolio.items : [],
    },
    testimonial: {
      ...defaultContent.testimonial,
      ...(data?.testimonial || {}),
      slides: Array.isArray(data?.testimonial?.slides) ? data.testimonial.slides : [],
    },
    contact: {
      ...defaultContent.contact,
      ...(data?.contact || {}),
      quickLinks: Array.isArray(data?.contact?.quickLinks) ? data.contact.quickLinks : defaultContent.contact.quickLinks,
    },
    footer: {
      ...defaultContent.footer,
      ...(data?.footer || {}),
      form: {
        ...defaultContent.footer.form,
        ...(data?.footer?.form || {}),
      },
    },
  };
}

function SectionEditor({ title, children, defaultOpen = false }) {
  return (
    <details className="editor-accordion" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="editor-body">{children}</div>
    </details>
  );
}

function AdminAuth({ onLoggedIn }) {
  const [mode, setMode] = useState('login');
  const [password, setPassword] = useState('');
  const [authStatus, setAuthStatus] = useState('');
  const [question, setQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newRecoveryQuestion, setNewRecoveryQuestion] = useState('');
  const [newRecoveryAnswer, setNewRecoveryAnswer] = useState('');
  const [resetToken, setResetToken] = useState('');

  async function handleLogin(event) {
    event.preventDefault();
    setAuthStatus('Checking password...');

    try {
      const result = await adminLogin(password);
      localStorage.setItem('admin_auth_token', result.token);
      onLoggedIn(result.token);
    } catch (error) {
      setAuthStatus(error.message || 'Login failed.');
    }
  }

  async function openRecovery() {
    setMode('recover');
    setAuthStatus('Loading recovery question...');

    try {
      const result = await getRecoveryQuestion();
      setQuestion(result.recoveryQuestion);
      setAuthStatus('');
    } catch (error) {
      setAuthStatus(error.message || 'Failed to load recovery question.');
    }
  }

  async function verifyRecoveryAnswer(event) {
    event.preventDefault();
    setAuthStatus('Verifying recovery answer...');

    try {
      const result = await requestPasswordReset(recoveryAnswer);
      setResetToken(result.resetToken);
      setMode('reset');
      setAuthStatus('Recovery verified. Set your new password now.');
    } catch (error) {
      setAuthStatus(error.message || 'Recovery failed.');
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault();

    if (newPassword.trim().length < 6) {
      setAuthStatus('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setAuthStatus('Password and confirm password do not match.');
      return;
    }

    setAuthStatus('Updating password...');

    try {
      await resetPassword({
        resetToken,
        newPassword,
        newRecoveryQuestion: newRecoveryQuestion.trim() || undefined,
        newRecoveryAnswer: newRecoveryAnswer.trim() || undefined,
      });

      setMode('login');
      setPassword('');
      setRecoveryAnswer('');
      setNewPassword('');
      setConfirmPassword('');
      setNewRecoveryAnswer('');
      setResetToken('');
      setAuthStatus('Password reset successful. Please login now.');
    } catch (error) {
      setAuthStatus(error.message || 'Password reset failed.');
    }
  }

  return (
    <main className="admin-login-wrap">
      <section className="admin-auth-card">
        <h1>Agency Dashboard Login</h1>
        <p>Secure access for your website control panel.</p>

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="admin-auth-form">
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter admin password"
                required
              />
            </label>
            <button type="submit">Login to Dashboard</button>
            <button type="button" className="link-btn" onClick={openRecovery}>Forgot Password?</button>
          </form>
        )}

        {mode === 'recover' && (
          <form onSubmit={verifyRecoveryAnswer} className="admin-auth-form">
            <label>
              Recovery Question
              <input value={question} disabled />
            </label>
            <label>
              Recovery Answer
              <input value={recoveryAnswer} onChange={(event) => setRecoveryAnswer(event.target.value)} required />
            </label>
            <button type="submit">Verify Answer</button>
            <button type="button" className="link-btn" onClick={() => setMode('login')}>Back to Login</button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetPassword} className="admin-auth-form">
            <label>
              New Password
              <input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
            </label>
            <label>
              Confirm Password
              <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
            </label>
            <label>
              New Recovery Question (optional)
              <input value={newRecoveryQuestion} onChange={(event) => setNewRecoveryQuestion(event.target.value)} />
            </label>
            <label>
              New Recovery Answer (optional)
              <input value={newRecoveryAnswer} onChange={(event) => setNewRecoveryAnswer(event.target.value)} />
            </label>
            <button type="submit">Reset Password</button>
            <button type="button" className="link-btn" onClick={() => setMode('login')}>Back to Login</button>
          </form>
        )}

        <p className="status">{authStatus}</p>
      </section>
    </main>
  );
}

function AdminPage() {
  const jsonImportInputRef = useRef(null);
  const [content, setContent] = useState(defaultContent);
  const [lastSyncedContent, setLastSyncedContent] = useState(defaultContent);
  const [authToken, setAuthToken] = useState(localStorage.getItem('admin_auth_token') || '');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [jsonDraft, setJsonDraft] = useState('');
  const [historySnapshots, setHistorySnapshots] = useState([]);
  const [contactSubmissions, setContactSubmissions] = useState([]);
  const [reviewSubmissions, setReviewSubmissions] = useState([]);
  const [reviewEditRequests, setReviewEditRequests] = useState([]);
  const [activeEditor, setActiveEditor] = useState('dashboard');
  const [chartRange, setChartRange] = useState('year');
  const [apiOnline, setApiOnline] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [reviewRequestFilter, setReviewRequestFilter] = useState('all');

  async function runApiPreflight({ showMessage = false } = {}) {
    const result = await checkBackendHealth();
    setApiOnline(Boolean(result.online));

    if (showMessage || !result.online) {
      setStatus(result.message);
    }

    return Boolean(result.online);
  }

  async function loadContentAndHistory(token) {
    if (!token) return;
    setLoading(true);
    try {
      const [data, history, leadData, reviewData, reviewEditData] = await Promise.all([
        getSiteContent(),
        getSiteContentHistory(token).catch(() => ({ snapshots: [] })),
        getContactSubmissions(token).catch(() => ({ submissions: [] })),
        getAdminReviews(token).catch(() => ({ reviews: [] })),
        getReviewEditRequests(token).catch(() => ({ requests: [] })),
      ]);
      const normalized = normalizeContent(data);
      setContent(normalized);
      setLastSyncedContent(deepClone(normalized));
      setJsonDraft(JSON.stringify(normalized, null, 2));
      setHistorySnapshots(Array.isArray(history?.snapshots) ? history.snapshots : []);
      setContactSubmissions(Array.isArray(leadData?.submissions) ? leadData.submissions : []);
      setReviewSubmissions(Array.isArray(reviewData?.reviews) ? reviewData.reviews : []);
      setReviewEditRequests(Array.isArray(reviewEditData?.requests) ? reviewEditData.requests : []);
    } catch (error) {
      setStatus(error.message || 'Failed to load content.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authToken) return;
    async function bootstrap() {
      const online = await runApiPreflight({ showMessage: true });
      if (!online) return;
      loadContentAndHistory(authToken);
    }

    bootstrap();
  }, [authToken]);

  useEffect(() => {
    if (!authToken) return undefined;
    const timer = setInterval(() => {
      runApiPreflight();
    }, 25000);
    return () => clearInterval(timer);
  }, [authToken]);

  const metrics = useMemo(() => {
    return {
      services: content.services.items.length,
      portfolio: content.portfolio.items.length,
      rating: Number(content.testimonial.rating || 0).toFixed(1),
      sections: Object.keys(content || {}).length,
    };
  }, [content]);

  const revenueSeries = useMemo(() => ({
    month: { labels: ['W1', 'W2', 'W3', 'W4'], values: [9, 14, 18, 24] },
    quarter: { labels: ['Jan', 'Feb', 'Mar'], values: [12, 19, 32] },
    year: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      values: [6, 12, 10, 15, 23, 19, 21, 29, 26, 35, 33, 41],
    },
  }), []);
  const activeSeries = revenueSeries[chartRange] || revenueSeries.year;
  const maxRevenueValue = Math.max(...activeSeries.values, 1);
  const chartPoints = activeSeries.values
    .map((value, index) => {
      const x = (index / Math.max(activeSeries.values.length - 1, 1)) * 100;
      const y = 100 - (value / maxRevenueValue) * 84 - 8;
      return `${x},${y}`;
    })
    .join(' ');
  const reviewEditStats = useMemo(() => {
    const total = reviewEditRequests.length;
    const pending = reviewEditRequests.filter((item) => item.status !== 'applied').length;
    const unread = reviewEditRequests.filter((item) => !item.read).length;
    const deleteCount = reviewEditRequests.filter((item) => item.requestType === 'delete').length;
    return { total, pending, unread, deleteCount };
  }, [reviewEditRequests]);
  const filteredReviewEditRequests = useMemo(() => {
    return reviewEditRequests.filter((item) => {
      if (reviewRequestFilter === 'all') return true;
      if (reviewRequestFilter === 'pending') return item.status !== 'applied';
      return item.requestType === reviewRequestFilter;
    });
  }, [reviewEditRequests, reviewRequestFilter]);

  function updateSection(section, field, value) {
    setContent((prev) => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  }

  function updateNested(section, parentField, field, value) {
    setContent((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [parentField]: { ...prev[section][parentField], [field]: value },
      },
    }));
  }

  function updateArrayItem(section, arrayField, index, key, value) {
    setContent((prev) => {
      const nextItems = [...prev[section][arrayField]];
      nextItems[index] = { ...nextItems[index], [key]: value };
      return { ...prev, [section]: { ...prev[section], [arrayField]: nextItems } };
    });
  }

  function addArrayItem(section, arrayField, template) {
    setContent((prev) => ({
      ...prev,
      [section]: { ...prev[section], [arrayField]: [...prev[section][arrayField], template] },
    }));
  }

  function removeArrayItem(section, arrayField, index) {
    setContent((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [arrayField]: prev[section][arrayField].filter((_, itemIndex) => itemIndex !== index),
      },
    }));
  }

  function updatePoint(index, value) {
    setContent((prev) => ({
      ...prev,
      whyChoose: {
        ...prev.whyChoose,
        points: prev.whyChoose.points.map((point, pointIndex) => (pointIndex === index ? value : point)),
      },
    }));
  }

  function addPoint() {
    setContent((prev) => ({ ...prev, whyChoose: { ...prev.whyChoose, points: [...prev.whyChoose.points, 'New point'] } }));
  }

  function removePoint(index) {
    setContent((prev) => ({
      ...prev,
      whyChoose: { ...prev.whyChoose, points: prev.whyChoose.points.filter((_, idx) => idx !== index) },
    }));
  }

  async function handleSave() {
    const online = await runApiPreflight();
    if (!online) {
      setStatus('Backend is offline. Run `npm run dev` from /Users/emonreja/Desktop/Tasnim/business and try save again.');
      return;
    }

    setStatus('Saving website content...');
    try {
      await updateSiteContent(content, authToken);
      setLastSyncedContent(deepClone(content));
      setJsonDraft(JSON.stringify(content, null, 2));
      const history = await getSiteContentHistory(authToken).catch(() => ({ snapshots: [] }));
      setHistorySnapshots(Array.isArray(history?.snapshots) ? history.snapshots : []);
      setStatus('All website content saved successfully.');
    } catch (error) {
      if (error.message?.toLowerCase().includes('unauthorized')) {
        setAuthToken('');
        localStorage.removeItem('admin_auth_token');
        setStatus('Session expired. Please login again.');
        return;
      }
      setStatus(error.message || 'Save failed.');
    }
  }

  async function refreshHistory() {
    const online = await runApiPreflight();
    if (!online) {
      setStatus('Cannot refresh backups while backend is offline.');
      return;
    }

    try {
      const history = await getSiteContentHistory(authToken);
      setHistorySnapshots(Array.isArray(history?.snapshots) ? history.snapshots : []);
      setStatus('Snapshot history refreshed.');
    } catch (error) {
      setStatus(error.message || 'Failed to load snapshot history.');
    }
  }

  async function restoreSnapshot(snapshotName) {
    const online = await runApiPreflight();
    if (!online) {
      setStatus('Cannot restore snapshot while backend is offline.');
      return;
    }

    setStatus(`Restoring snapshot ${snapshotName}...`);
    try {
      await restoreSiteContentSnapshot(snapshotName, authToken);
      await loadContentAndHistory(authToken);
      setStatus(`Snapshot restored: ${snapshotName}`);
    } catch (error) {
      setStatus(error.message || 'Restore failed.');
    }
  }

  async function handleLogout() {
    try {
      if (authToken) await adminLogout(authToken);
    } catch {
      // ignore
    }

    setAuthToken('');
    localStorage.removeItem('admin_auth_token');
    setStatus('');
  }

  function refreshJsonFromForm() {
    setJsonDraft(JSON.stringify(content, null, 2));
    setStatus('JSON editor synced from form.');
  }

  function applyJsonDraft() {
    try {
      const parsed = JSON.parse(jsonDraft);
      const normalized = normalizeContent(parsed);
      setContent(normalized);
      setStatus('JSON applied to form. Review and click Save All Changes.');
    } catch (error) {
      setStatus(`Invalid JSON: ${error.message}`);
    }
  }

  function discardUnsavedChanges() {
    const synced = deepClone(lastSyncedContent);
    setContent(synced);
    setJsonDraft(JSON.stringify(synced, null, 2));
    setStatus('Unsaved changes were discarded. Restored last saved version.');
  }

  function resetCurrentSectionToDefault() {
    const editableSections = ['meta', 'navbar', 'hero', 'services', 'whyChoose', 'portfolio', 'testimonial', 'contact', 'footer'];
    if (!editableSections.includes(activeEditor)) {
      setStatus('Open a website content section first, then use Reset Current Section.');
      return;
    }

    const nextSection = deepClone(defaultContent[activeEditor]);
    setContent((prev) => {
      const next = { ...prev, [activeEditor]: nextSection };
      setJsonDraft(JSON.stringify(next, null, 2));
      return next;
    });
    setStatus(`Section reset to default template: ${activeEditor}. Click Save All Changes to apply.`);
  }

  function resetAllToDefaultTemplate() {
    const ok = window.confirm('Reset whole website content to default template? This will replace current unsaved changes.');
    if (!ok) return;
    const next = deepClone(defaultContent);
    setContent(next);
    setJsonDraft(JSON.stringify(next, null, 2));
    setStatus('All sections reset to default template. Click Save All Changes to publish.');
    setActiveEditor('meta');
  }

  function saveDraftToBrowser() {
    localStorage.setItem(ADMIN_DRAFT_KEY, JSON.stringify(content));
    setStatus('Draft saved locally in your browser.');
  }

  function loadDraftFromBrowser() {
    const raw = localStorage.getItem(ADMIN_DRAFT_KEY);
    if (!raw) {
      setStatus('No local draft found.');
      return;
    }

    try {
      const parsed = JSON.parse(raw);
      const normalized = normalizeContent(parsed);
      setContent(normalized);
      setJsonDraft(JSON.stringify(normalized, null, 2));
      setStatus('Local draft loaded. Review and click Save All Changes.');
    } catch (error) {
      setStatus(`Local draft is invalid: ${error.message}`);
    }
  }

  function clearDraftFromBrowser() {
    localStorage.removeItem(ADMIN_DRAFT_KEY);
    setStatus('Local draft cleared.');
  }

  function exportWebsiteJson() {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `website-content-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus('Website JSON exported.');
  }

  function triggerJsonImport() {
    jsonImportInputRef.current?.click();
  }

  async function importWebsiteJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      const normalized = normalizeContent(parsed);
      setContent(normalized);
      setJsonDraft(JSON.stringify(normalized, null, 2));
      setStatus(`Imported JSON file: ${file.name}. Review and Save All Changes.`);
    } catch (error) {
      setStatus(`Failed to import JSON file: ${error.message}`);
    } finally {
      event.target.value = '';
    }
  }

  function createProjectTemplate() {
    return {
      id: `project-${Date.now()}`,
      name: 'New Project',
      category: 'Category',
      image: '',
      buttonLabel: 'View Project',
      link: '#',
    };
  }

  function createQuickLinkTemplate() {
    return {
      id: `quick-${Date.now()}`,
      icon: 'phone',
      label: 'Quick Action',
      link: '#contact',
    };
  }

  function handleTopNotifications() {
    setActiveEditor('backup');
    setStatus('Notifications shortcut opened backup history.');
  }

  function handleTopMessages() {
    setActiveEditor('leads');
    setStatus('Messages shortcut opened contact leads.');
  }

  function handleTopSettings() {
    setActiveEditor('meta');
    setStatus('Settings shortcut opened meta settings.');
  }

  function handleQuickAddProject() {
    addArrayItem('portfolio', 'items', createProjectTemplate());
    setActiveEditor('portfolio');
    setStatus('New project item added. Fill project details and save.');
  }

  function handleQuickAddClient() {
    addArrayItem('testimonial', 'slides', {
      id: `client-${Date.now()}`,
      quote: 'Client feedback goes here',
      author: 'New Client',
      avatar: '',
      rating: 5,
    });
    setActiveEditor('testimonial');
    setStatus('New client/testimonial slide added.');
  }

  function openReviewEditRequestsPanel() {
    setActiveEditor('reviewEditRequests');
    setStatus('Review edit requests panel opened.');
  }

  async function refreshContactSubmissions() {
    const online = await runApiPreflight();
    if (!online) {
      setStatus('Cannot load contact leads while backend is offline.');
      return;
    }

    try {
      const leadData = await getContactSubmissions(authToken);
      setContactSubmissions(Array.isArray(leadData?.submissions) ? leadData.submissions : []);
      setStatus('Contact leads loaded.');
    } catch (error) {
      setStatus(error.message || 'Failed to load contact leads.');
    }
  }

  async function markLeadAsRead(id) {
    try {
      await markContactSubmissionRead(id, authToken);
      setContactSubmissions((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)));
      setStatus('Lead marked as read.');
    } catch (error) {
      setStatus(error.message || 'Failed to update lead status.');
    }
  }

  async function removeContactLead(id) {
    try {
      await deleteContactSubmission(id, authToken);
      setContactSubmissions((prev) => prev.filter((item) => item.id !== id));
      setStatus('Contact lead deleted.');
    } catch (error) {
      setStatus(error.message || 'Failed to delete contact lead.');
    }
  }

  async function refreshReviews() {
    const online = await runApiPreflight();
    if (!online) {
      setStatus('Cannot load reviews while backend is offline.');
      return;
    }

    try {
      const reviewData = await getAdminReviews(authToken);
      setReviewSubmissions(Array.isArray(reviewData?.reviews) ? reviewData.reviews : []);
      setStatus('Reviews loaded.');
    } catch (error) {
      setStatus(error.message || 'Failed to load reviews.');
    }
  }

  async function toggleReviewVisibility(id, nextVisible) {
    try {
      await setAdminReviewVisibility(id, nextVisible, authToken);
      setReviewSubmissions((prev) => prev.map((item) => (item.id === id ? { ...item, visible: nextVisible } : item)));
      setStatus(`Review ${nextVisible ? 'published' : 'hidden'}.`);
    } catch (error) {
      setStatus(error.message || 'Failed to update review visibility.');
    }
  }

  async function removeReview(id) {
    try {
      await deleteAdminReview(id, authToken);
      setReviewSubmissions((prev) => prev.filter((item) => item.id !== id));
      setStatus('Review deleted.');
    } catch (error) {
      setStatus(error.message || 'Failed to delete review.');
    }
  }

  async function refreshReviewEditRequests() {
    const online = await runApiPreflight();
    if (!online) {
      setStatus('Cannot load review edit requests while backend is offline.');
      return;
    }

    try {
      const result = await getReviewEditRequests(authToken);
      setReviewEditRequests(Array.isArray(result?.requests) ? result.requests : []);
      setStatus('Review edit requests loaded.');
    } catch (error) {
      setStatus(error.message || 'Failed to load review edit requests.');
    }
  }

  async function markEditRequestRead(id) {
    try {
      await markReviewEditRequestRead(id, authToken);
      setReviewEditRequests((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)));
      setStatus('Edit request marked as read.');
    } catch (error) {
      setStatus(error.message || 'Failed to mark edit request.');
    }
  }

  async function applyEditRequest(id) {
    try {
      await applyReviewEditRequest(id, authToken);
      await Promise.all([refreshReviewEditRequests(), refreshReviews()]);
      setStatus('Edit request applied. Review moved to pending publish.');
    } catch (error) {
      setStatus(error.message || 'Failed to apply edit request.');
    }
  }

  async function removeEditRequest(id) {
    try {
      await deleteReviewEditRequest(id, authToken);
      setReviewEditRequests((prev) => prev.filter((item) => item.id !== id));
      setStatus('Edit request deleted.');
    } catch (error) {
      setStatus(error.message || 'Failed to delete edit request.');
    }
  }

  function handleCreateInvoiceTemplate() {
    const invoiceTemplate = {
      invoiceNo: `INV-${Date.now()}`,
      issueDate: new Date().toISOString().slice(0, 10),
      clientName: 'Client Name',
      service: 'Service Name',
      amount: 0,
      currency: 'USD',
      status: 'Draft',
    };
    const blob = new Blob([JSON.stringify(invoiceTemplate, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-template-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus('Invoice template exported.');
  }

  function handleGenerateReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      metrics,
      sections: Object.keys(content || {}),
      content,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `agency-report-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus('Report exported successfully.');
  }

  function handleSidebarItemClick(itemId) {
    setActiveEditor(itemId);
    if (typeof window !== 'undefined' && window.innerWidth <= 1100) {
      setIsSidebarOpen(false);
    }
  }

  if (!authToken) {
    return <AdminAuth onLoggedIn={setAuthToken} />;
  }

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { id: 'meta', label: 'Meta', icon: '🏠' },
    { id: 'navbar', label: 'Navbar', icon: '🧭' },
    { id: 'hero', label: 'Hero', icon: '✨' },
    { id: 'services', label: 'Services', icon: '🧩' },
    { id: 'whyChoose', label: 'Why Choose', icon: '✅' },
    { id: 'portfolio', label: 'Portfolio', icon: '🗂️' },
    { id: 'testimonial', label: 'Testimonial', icon: '💬' },
    { id: 'footer', label: 'Footer', icon: '📝' },
    { id: 'reviews', label: 'Reviews', icon: '⭐' },
    { id: 'reviewEditRequests', label: 'Review Edit Requests', icon: '🛠️' },
    { id: 'contact', label: 'Contact', icon: '📞' },
    { id: 'leads', label: 'Contact Leads', icon: '📥' },
    { id: 'json', label: 'JSON Editor', icon: '🧾' },
    { id: 'backup', label: 'Backup', icon: '💾' },
  ];
  const activeEditorLabel = sidebarItems.find((item) => item.id === activeEditor)?.label || 'Dashboard';

  return (
    <div className="admin-shell admin-neon-shell">
      <aside className={`admin-sidebar neon-sidebar ${isSidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="admin-logo neon-logo">
          <span className="brand-badge">◆</span>
          <div>
            <strong>Digital Agency</strong>
            <p>Admin Dashboard</p>
          </div>
        </div>
        <nav>
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item ${activeEditor === item.id ? 'active' : ''}`}
              onClick={() => handleSidebarItemClick(item.id)}
            >
              <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="admin-user">
          <div className="admin-user-avatar">A</div>
          <div>
            <strong>Admin</strong>
            <p>Online</p>
          </div>
        </div>
      </aside>
      <button
        type="button"
        aria-label="Close sidebar"
        className={`admin-sidebar-overlay ${isSidebarOpen ? 'show' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
      />

      <main className="admin-main admin-neon-main">
        <header className="admin-topbar">
          <button type="button" className="admin-mobile-menu-btn" onClick={() => setIsSidebarOpen(true)}>☰ Menu</button>
          <div className="admin-search">
            <input placeholder="Search anything..." />
          </div>
          <div className="admin-top-actions">
            <span className={`admin-api-badge ${apiOnline ? 'online' : 'offline'}`}>API: {apiOnline ? 'Online' : 'Offline'}</span>
            <button type="button" onClick={handleTopNotifications}>🔔</button>
            <button type="button" onClick={handleTopMessages}>✉️</button>
            <button type="button" onClick={handleTopSettings}>⚙️</button>
            <div className="admin-profile-chip">
              <div className="admin-user-avatar">A</div>
              <div>
                <strong>Admin</strong>
                <p>Online</p>
              </div>
            </div>
            <button type="button" className="danger" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        {activeEditor === 'dashboard' ? (
          <>
            <section className="admin-hero-banner">
              <div>
                <h1>Welcome Back, John!</h1>
                <p>Manage your digital agency efficiently from one control center.</p>
              </div>
              <div className="admin-banner-cta">
                <button type="button" onClick={handleTopSettings}>Settings</button>
                <button type="button" className="save-btn" onClick={handleQuickAddProject}>+ New Project</button>
              </div>
            </section>

            <section className="admin-dashboard-grid">
              <div className="admin-dashboard-main">
                <section className="admin-metrics neon-metrics">
                  <article className="metric-neon revenue"><h3>Total Revenue</h3><strong>$45,820</strong></article>
                  <article className="metric-neon website"><h3>Website Projects</h3><strong>{metrics.portfolio}</strong></article>
                  <article className="metric-neon apps"><h3>Services</h3><strong>{metrics.services}</strong></article>
                  <article className="metric-neon seo"><h3>Client Rating</h3><strong>{metrics.rating} / 5</strong></article>
                </section>

                <section className="admin-chart-card">
                  <div className="admin-chart-head">
                    <h3>Revenue Analytics</h3>
                    <div className="admin-range-switch">
                      <button type="button" className={chartRange === 'month' ? 'active' : ''} onClick={() => setChartRange('month')}>1M</button>
                      <button type="button" className={chartRange === 'quarter' ? 'active' : ''} onClick={() => setChartRange('quarter')}>3M</button>
                      <button type="button" className={chartRange === 'year' ? 'active' : ''} onClick={() => setChartRange('year')}>1Y</button>
                    </div>
                  </div>
                  <div className="admin-chart-visual" aria-hidden="true">
                    <svg className="revenue-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="revenueLine" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#2dd4ff" />
                          <stop offset="50%" stopColor="#50ff9f" />
                          <stop offset="100%" stopColor="#ffb347" />
                        </linearGradient>
                      </defs>
                      <polyline className="revenue-line-soft" points={chartPoints} />
                      <polyline className="revenue-line-main" points={chartPoints} />
                      {activeSeries.values.map((value, index) => {
                        const x = (index / Math.max(activeSeries.values.length - 1, 1)) * 100;
                        const y = 100 - (value / maxRevenueValue) * 84 - 8;
                        return <circle key={`${value}-${index}`} cx={x} cy={y} r="1.5" className="revenue-point" />;
                      })}
                    </svg>
                    <div className="chart-glow" />
                  </div>
                  <div className="revenue-label-row" style={{ gridTemplateColumns: `repeat(${activeSeries.labels.length}, minmax(0, 1fr))` }}>
                    {activeSeries.labels.map((label) => (
                      <span key={label}>{label}</span>
                    ))}
                  </div>
                </section>

                <section className="admin-split-cards">
                  <article className="neon-panel">
                    <h3>Services Overview</h3>
                    <p>Total Editable Sections: {metrics.sections}</p>
                  </article>
                  <article className="neon-panel">
                    <h3>Project Status</h3>
                    <p>Active content updates managed from this dashboard.</p>
                  </article>
                </section>
              </div>

              <aside className="admin-right-rail">
                <section className="neon-panel">
                  <div className="admin-panel-head">
                    <h3>Notifications</h3>
                    <button type="button" onClick={handleTopNotifications}>View All</button>
                  </div>
                  <ul className="admin-mini-list">
                    <li><strong>New Order Received</strong><span>10 min ago</span></li>
                    <li><strong>Payment Received</strong><span>1 hour ago</span></li>
                    <li><strong>New Client Joined</strong><span>3 hours ago</span></li>
                    <li><strong>SEO Report Generated</strong><span>5 hours ago</span></li>
                  </ul>
                </section>
                <section className="neon-panel">
                  <h3>Quick Actions</h3>
                  <div className="admin-quick-grid">
                    <button type="button" onClick={handleQuickAddProject}>Add Project</button>
                    <button type="button" onClick={handleQuickAddClient}>Add Client</button>
                    <button type="button" onClick={openReviewEditRequestsPanel}>Review Requests</button>
                    <button type="button" onClick={handleCreateInvoiceTemplate}>Create Invoice</button>
                    <button type="button" onClick={handleGenerateReport}>Generate Report</button>
                  </div>
                </section>
                <section className="neon-panel">
                  <h3>Tasks & Deadlines</h3>
                  <ul className="admin-mini-list task-list">
                    <li><strong>Website Redesign</strong><span>80%</span></li>
                    <li><strong>Ad Launch</strong><span>60%</span></li>
                    <li><strong>SEO Campaign</strong><span>90%</span></li>
                    <li><strong>Banner Design</strong><span>43%</span></li>
                  </ul>
                </section>
              </aside>
            </section>

            <section className="neon-panel admin-dashboard-controls">
              <h3>Dashboard Controls</h3>
              <div className="admin-quick-grid">
                <button type="button" onClick={handleSave}>Save All Changes</button>
                <button type="button" onClick={discardUnsavedChanges}>Reset Unsaved</button>
                <button type="button" onClick={resetCurrentSectionToDefault}>Reset Current Section</button>
                <button type="button" onClick={resetAllToDefaultTemplate}>Reset Full Template</button>
                <button type="button" onClick={saveDraftToBrowser}>Save Draft</button>
                <button type="button" onClick={loadDraftFromBrowser}>Load Draft</button>
                <button type="button" onClick={clearDraftFromBrowser}>Clear Draft</button>
                <button type="button" onClick={exportWebsiteJson}>Export JSON</button>
                <button type="button" onClick={triggerJsonImport}>Import JSON</button>
                <button type="button" onClick={refreshJsonFromForm}>Sync JSON</button>
                <button type="button" onClick={refreshHistory}>Refresh Backups</button>
                <button type="button" onClick={handleLogout}>Logout</button>
              </div>
            </section>
          </>
        ) : null}

        {activeEditor !== 'dashboard' ? (
          <section className="admin-content-manager neon-editor">
          <div className="admin-content-head">
            <h2>Website Content Manager: {activeEditorLabel}</h2>
            <div>
              <button type="button" onClick={discardUnsavedChanges}>Reset Unsaved</button>
              <button type="button" onClick={resetCurrentSectionToDefault}>Reset Section</button>
              <button type="button" className="save-btn" onClick={handleSave}>Save All Changes</button>
            </div>
          </div>
          <input
            ref={jsonImportInputRef}
            type="file"
            accept="application/json"
            className="hidden-json-input"
            onChange={importWebsiteJson}
          />
          <p className="status">{loading ? 'Loading content...' : status}</p>

          {activeEditor === 'meta' ? (
            <SectionEditor title="Meta Settings" defaultOpen>
            <label>Site Name<input value={content.meta.siteName} onChange={(e) => updateSection('meta', 'siteName', e.target.value)} /></label>
            <label>Tagline<input value={content.meta.tagline} onChange={(e) => updateSection('meta', 'tagline', e.target.value)} /></label>
            </SectionEditor>
          ) : null}

          {activeEditor === 'navbar' ? (
            <SectionEditor title="Navbar Section" defaultOpen>
            <label>Brand Name (logo text)<input value={content.navbar.brandName || ''} onChange={(e) => updateSection('navbar', 'brandName', e.target.value)} /></label>
            <label>Logo Image URL<input value={content.navbar.logoImage || ''} onChange={(e) => updateSection('navbar', 'logoImage', e.target.value)} /></label>
            <label>Logo Alt Text<input value={content.navbar.logoAlt || ''} onChange={(e) => updateSection('navbar', 'logoAlt', e.target.value)} /></label>
            {(content.navbar.links || []).map((item, index) => (
              <div key={item.id || index} className="admin-repeater">
                <label>Label<input value={item.label || ''} onChange={(e) => updateArrayItem('navbar', 'links', index, 'label', e.target.value)} /></label>
                <label>Link<input value={item.link || ''} onChange={(e) => updateArrayItem('navbar', 'links', index, 'link', e.target.value)} /></label>
                <button type="button" className="danger" onClick={() => removeArrayItem('navbar', 'links', index)}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => addArrayItem('navbar', 'links', { id: `nav-${Date.now()}`, label: 'New Link', link: '#home' })}>Add Nav Link</button>
            <label>CTA Label<input value={content.navbar.cta.label || ''} onChange={(e) => updateNested('navbar', 'cta', 'label', e.target.value)} /></label>
            <label>CTA Link<input value={content.navbar.cta.link || ''} onChange={(e) => updateNested('navbar', 'cta', 'link', e.target.value)} /></label>
            </SectionEditor>
          ) : null}

          {activeEditor === 'hero' ? (
            <SectionEditor title="Hero Section" defaultOpen>
            <label>Title<input value={content.hero.title} onChange={(e) => updateSection('hero', 'title', e.target.value)} /></label>
            <label>Highlight<input value={content.hero.highlight} onChange={(e) => updateSection('hero', 'highlight', e.target.value)} /></label>
            <label>Services Text<input value={content.hero.servicesText} onChange={(e) => updateSection('hero', 'servicesText', e.target.value)} /></label>
            <label>Primary Button Label<input value={content.hero.primaryButton.label} onChange={(e) => updateNested('hero', 'primaryButton', 'label', e.target.value)} /></label>
            <label>Primary Button Link<input value={content.hero.primaryButton.link} onChange={(e) => updateNested('hero', 'primaryButton', 'link', e.target.value)} /></label>
            <label>Secondary Button Label<input value={content.hero.secondaryButton.label} onChange={(e) => updateNested('hero', 'secondaryButton', 'label', e.target.value)} /></label>
            <label>Secondary Button Link<input value={content.hero.secondaryButton.link} onChange={(e) => updateNested('hero', 'secondaryButton', 'link', e.target.value)} /></label>
            <label>Laptop Image URL<input value={content.hero.visuals.laptopImage || ''} onChange={(e) => updateNested('hero', 'visuals', 'laptopImage', e.target.value)} /></label>
            <label>Side Image URL<input value={content.hero.visuals.sideImage || ''} onChange={(e) => updateNested('hero', 'visuals', 'sideImage', e.target.value)} /></label>
            <label>Phone Image URL<input value={content.hero.visuals.phoneImage || ''} onChange={(e) => updateNested('hero', 'visuals', 'phoneImage', e.target.value)} /></label>
            </SectionEditor>
          ) : null}

          {activeEditor === 'services' ? (
            <SectionEditor title="Services Section" defaultOpen>
            <label>Section Title<input value={content.services.title} onChange={(e) => updateSection('services', 'title', e.target.value)} /></label>
            {content.services.items.map((item, index) => (
              <div key={item.id || index} className="admin-repeater">
                <label>Icon<input value={item.icon} onChange={(e) => updateArrayItem('services', 'items', index, 'icon', e.target.value)} /></label>
                <label>Title<input value={item.title} onChange={(e) => updateArrayItem('services', 'items', index, 'title', e.target.value)} /></label>
                <label>Description<input value={item.description} onChange={(e) => updateArrayItem('services', 'items', index, 'description', e.target.value)} /></label>
                <button type="button" className="danger" onClick={() => removeArrayItem('services', 'items', index)}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => addArrayItem('services', 'items', { id: `service-${Date.now()}`, icon: '✨', title: 'New Service', description: 'Service description' })}>Add Service</button>
            </SectionEditor>
          ) : null}

          {activeEditor === 'whyChoose' ? (
            <SectionEditor title="Why Choose Section" defaultOpen>
            <label>Section Title<input value={content.whyChoose.title} onChange={(e) => updateSection('whyChoose', 'title', e.target.value)} /></label>
            <label>Intro<input value={content.whyChoose.intro} onChange={(e) => updateSection('whyChoose', 'intro', e.target.value)} /></label>
            <label>Image URL<input value={content.whyChoose.image || ''} onChange={(e) => updateSection('whyChoose', 'image', e.target.value)} /></label>
            {content.whyChoose.points.map((point, index) => (
              <div key={`${point}-${index}`} className="admin-repeater single-line">
                <input value={point} onChange={(e) => updatePoint(index, e.target.value)} />
                <button type="button" className="danger" onClick={() => removePoint(index)}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={addPoint}>Add Point</button>
            </SectionEditor>
          ) : null}

          {activeEditor === 'portfolio' ? (
            <SectionEditor title="Portfolio Section" defaultOpen>
            <label>Section Title<input value={content.portfolio.title} onChange={(e) => updateSection('portfolio', 'title', e.target.value)} /></label>
            {content.portfolio.items.map((item, index) => (
              <div key={item.id || index} className="admin-repeater">
                <label>Project Name<input value={item.name} onChange={(e) => updateArrayItem('portfolio', 'items', index, 'name', e.target.value)} /></label>
                <label>Category<input value={item.category} onChange={(e) => updateArrayItem('portfolio', 'items', index, 'category', e.target.value)} /></label>
                <label>Image URL<input value={item.image || ''} onChange={(e) => updateArrayItem('portfolio', 'items', index, 'image', e.target.value)} /></label>
                <label>Button Label<input value={item.buttonLabel} onChange={(e) => updateArrayItem('portfolio', 'items', index, 'buttonLabel', e.target.value)} /></label>
                <label>Project Link<input value={item.link} onChange={(e) => updateArrayItem('portfolio', 'items', index, 'link', e.target.value)} /></label>
                <button type="button" className="danger" onClick={() => removeArrayItem('portfolio', 'items', index)}>Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => addArrayItem('portfolio', 'items', createProjectTemplate())}>Add Project</button>
            </SectionEditor>
          ) : null}

          {activeEditor === 'testimonial' ? (
            <SectionEditor title="Testimonial Section" defaultOpen>
            <label>Section Title<input value={content.testimonial.title} onChange={(e) => updateSection('testimonial', 'title', e.target.value)} /></label>
            <label>Review Button Label<input value={content.testimonial.reviewButtonLabel || ''} onChange={(e) => updateSection('testimonial', 'reviewButtonLabel', e.target.value)} /></label>
            <label>Review Button Link<input value={content.testimonial.reviewLink || ''} onChange={(e) => updateSection('testimonial', 'reviewLink', e.target.value)} /></label>
            <label>Quote<input value={content.testimonial.quote} onChange={(e) => updateSection('testimonial', 'quote', e.target.value)} /></label>
            <label>Author<input value={content.testimonial.author} onChange={(e) => updateSection('testimonial', 'author', e.target.value)} /></label>
            <label>Avatar URL<input value={content.testimonial.avatar || ''} onChange={(e) => updateSection('testimonial', 'avatar', e.target.value)} /></label>
            <label>Rating (1-5)<input type="number" min="1" max="5" value={content.testimonial.rating} onChange={(e) => updateSection('testimonial', 'rating', Number(e.target.value))} /></label>
            {(content.testimonial.slides || []).map((slide, index) => (
              <div key={slide.id || index} className="admin-repeater">
                <label>Slide Quote<input value={slide.quote || ''} onChange={(e) => updateArrayItem('testimonial', 'slides', index, 'quote', e.target.value)} /></label>
                <label>Slide Author<input value={slide.author || ''} onChange={(e) => updateArrayItem('testimonial', 'slides', index, 'author', e.target.value)} /></label>
                <label>Slide Avatar URL<input value={slide.avatar || ''} onChange={(e) => updateArrayItem('testimonial', 'slides', index, 'avatar', e.target.value)} /></label>
                <label>Slide Rating<input type="number" min="1" max="5" value={slide.rating || 5} onChange={(e) => updateArrayItem('testimonial', 'slides', index, 'rating', Number(e.target.value))} /></label>
                <button type="button" className="danger" onClick={() => removeArrayItem('testimonial', 'slides', index)}>Remove Slide</button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('testimonial', 'slides', {
                id: `ts-${Date.now()}`,
                quote: 'New client feedback',
                author: 'Client Name',
                avatar: '',
                rating: 5,
              })}
            >
              Add Testimonial Slide
            </button>
            </SectionEditor>
          ) : null}

          {activeEditor === 'footer' ? (
            <SectionEditor title="Footer Review Section" defaultOpen>
            <label>Footer Title<input value={content.footer.title || ''} onChange={(e) => updateSection('footer', 'title', e.target.value)} /></label>
            <label>Footer Subtitle<input value={content.footer.subtitle || ''} onChange={(e) => updateSection('footer', 'subtitle', e.target.value)} /></label>
            <label>Copyright Text<input value={content.footer.copyright || ''} onChange={(e) => updateSection('footer', 'copyright', e.target.value)} /></label>
            <label>Name Placeholder<input value={content.footer.form?.namePlaceholder || ''} onChange={(e) => updateNested('footer', 'form', 'namePlaceholder', e.target.value)} /></label>
            <label>Email Placeholder<input value={content.footer.form?.emailPlaceholder || ''} onChange={(e) => updateNested('footer', 'form', 'emailPlaceholder', e.target.value)} /></label>
            <label>Photo Label<input value={content.footer.form?.photoLabel || ''} onChange={(e) => updateNested('footer', 'form', 'photoLabel', e.target.value)} /></label>
            <label>Review Placeholder<input value={content.footer.form?.reviewPlaceholder || ''} onChange={(e) => updateNested('footer', 'form', 'reviewPlaceholder', e.target.value)} /></label>
            <label>Submit Button Label<input value={content.footer.form?.submitButtonLabel || ''} onChange={(e) => updateNested('footer', 'form', 'submitButtonLabel', e.target.value)} /></label>
            </SectionEditor>
          ) : null}

          {activeEditor === 'contact' ? (
            <SectionEditor title="Contact Section" defaultOpen>
            <label>Section Title<input value={content.contact.title} onChange={(e) => updateSection('contact', 'title', e.target.value)} /></label>
            <label>Intro Text<input value={content.contact.intro || ''} onChange={(e) => updateSection('contact', 'intro', e.target.value)} /></label>
            <label>Phone<input value={content.contact.phone} onChange={(e) => updateSection('contact', 'phone', e.target.value)} /></label>
            <label>Email<input value={content.contact.email} onChange={(e) => updateSection('contact', 'email', e.target.value)} /></label>
            <label>Address<input value={content.contact.address} onChange={(e) => updateSection('contact', 'address', e.target.value)} /></label>
            <label>Map Image URL<input value={content.contact.mapImage || ''} onChange={(e) => updateSection('contact', 'mapImage', e.target.value)} /></label>
            <label>Form Button Label<input value={content.contact.formButtonLabel || ''} onChange={(e) => updateSection('contact', 'formButtonLabel', e.target.value)} /></label>
            {(content.contact.quickLinks || []).map((item, index) => (
              <div key={item.id || index} className="admin-repeater">
                <label>Icon (phone/email/whatsapp/map)<input value={item.icon || ''} onChange={(e) => updateArrayItem('contact', 'quickLinks', index, 'icon', e.target.value)} /></label>
                <label>Label<input value={item.label || ''} onChange={(e) => updateArrayItem('contact', 'quickLinks', index, 'label', e.target.value)} /></label>
                <label>Link<input value={item.link || ''} onChange={(e) => updateArrayItem('contact', 'quickLinks', index, 'link', e.target.value)} /></label>
                <button type="button" className="danger" onClick={() => removeArrayItem('contact', 'quickLinks', index)}>Remove Quick Link</button>
              </div>
            ))}
            <button type="button" onClick={() => addArrayItem('contact', 'quickLinks', createQuickLinkTemplate())}>Add Quick Link</button>
            </SectionEditor>
          ) : null}

          {activeEditor === 'reviews' ? (
            <SectionEditor title="Client Success Story Reviews Database" defaultOpen>
            <p className="status">Website review form submissions are stored here. You can publish/hide/delete any review.</p>
            <button type="button" onClick={refreshReviews}>Refresh Reviews</button>
            {reviewSubmissions.length === 0 ? (
              <p className="status">No reviews yet.</p>
            ) : (
              reviewSubmissions.map((review) => (
                <article key={review.id} className="admin-lead-item">
                  <div className="admin-lead-meta">
                    <strong>{review.author || 'Unknown'}</strong>
                    <span>{review.email || 'No email'}</span>
                    <span>{review.createdAt ? new Date(review.createdAt).toLocaleString() : '-'}</span>
                    <span>{review.visible === false ? 'Pending Approval' : 'Published'}</span>
                    <span>{'★'.repeat(Math.max(1, Math.min(5, Number(review.rating || 5))))}</span>
                  </div>
                  <p>{review.quote || '-'}</p>
                  <div>
                    <button type="button" onClick={() => toggleReviewVisibility(review.id, review.visible === false)}>
                      {review.visible === false ? 'Approve & Publish' : 'Hide Review'}
                    </button>
                    <button type="button" className="danger" onClick={() => removeReview(review.id)}>Delete Review</button>
                  </div>
                </article>
              ))
            )}
            </SectionEditor>
          ) : null}

          {activeEditor === 'reviewEditRequests' ? (
            <SectionEditor title="Review Edit Requests" defaultOpen>
            <p className="status">Users can request correction if they submitted review details incorrectly.</p>
            <div className="admin-review-request-head">
              <button type="button" onClick={refreshReviewEditRequests}>Refresh Edit Requests</button>
              <div className="admin-review-request-stats">
                <span>Total: {reviewEditStats.total}</span>
                <span>Pending: {reviewEditStats.pending}</span>
                <span>Unread: {reviewEditStats.unread}</span>
                <span>Delete: {reviewEditStats.deleteCount}</span>
              </div>
              <div className="admin-review-request-filters">
                <button type="button" className={reviewRequestFilter === 'all' ? 'active' : ''} onClick={() => setReviewRequestFilter('all')}>All</button>
                <button type="button" className={reviewRequestFilter === 'pending' ? 'active' : ''} onClick={() => setReviewRequestFilter('pending')}>Pending</button>
                <button type="button" className={reviewRequestFilter === 'update' ? 'active' : ''} onClick={() => setReviewRequestFilter('update')}>Update</button>
                <button type="button" className={reviewRequestFilter === 'delete' ? 'active' : ''} onClick={() => setReviewRequestFilter('delete')}>Delete</button>
              </div>
            </div>
            {filteredReviewEditRequests.length === 0 ? (
              <p className="status">No edit requests yet.</p>
            ) : (
              filteredReviewEditRequests.map((request) => (
                <article key={request.id} className="admin-lead-item admin-review-request-item">
                  <div className="admin-lead-meta">
                    <strong>{request.name || 'Unknown'}</strong>
                    <span>{request.email || '-'}</span>
                    <span>{request.requestType === 'delete' ? 'Delete Request' : 'Update Request'}</span>
                    <span>{request.createdAt ? new Date(request.createdAt).toLocaleString() : '-'}</span>
                    <span>{request.status || 'pending'}</span>
                    <span>{request.read ? 'Read' : 'Unread'}</span>
                  </div>
                  {request.proposedAuthor ? <p>Correct Name: {request.proposedAuthor}</p> : null}
                  {request.proposedQuote ? <p>Correct Review: {request.proposedQuote}</p> : null}
                  {request.proposedRating ? <p>Correct Rating: {request.proposedRating}</p> : null}
                  {request.notes ? <p>Note: {request.notes}</p> : null}
                  <div>
                    {!request.read ? (
                      <button type="button" onClick={() => markEditRequestRead(request.id)}>Mark as Read</button>
                    ) : null}
                    {request.status !== 'applied' ? (
                      <button type="button" onClick={() => applyEditRequest(request.id)}>
                        {request.requestType === 'delete' ? 'Apply Delete' : 'Apply Update'}
                      </button>
                    ) : null}
                    <button type="button" className="danger" onClick={() => removeEditRequest(request.id)}>Delete Request</button>
                  </div>
                </article>
              ))
            )}
            </SectionEditor>
          ) : null}

          {activeEditor === 'leads' ? (
            <SectionEditor title="Contact Leads Database" defaultOpen>
            <p className="status">All form submissions from Contact With Us section are stored here.</p>
            <button type="button" onClick={refreshContactSubmissions}>Refresh Leads</button>
            {contactSubmissions.length === 0 ? (
              <p className="status">No leads yet.</p>
            ) : (
              contactSubmissions.map((lead) => (
                <article key={lead.id} className="admin-lead-item">
                  <div className="admin-lead-meta">
                    <strong>{lead.name || 'Unknown'}</strong>
                    <span>{lead.email || '-'}</span>
                    <span>{lead.phone || 'No phone'}</span>
                    <span>{lead.createdAt ? new Date(lead.createdAt).toLocaleString() : '-'}</span>
                    <span>{lead.read ? 'Read' : 'Unread'}</span>
                  </div>
                  <p>{lead.message || '-'}</p>
                  <div>
                    {!lead.read ? (
                      <button type="button" onClick={() => markLeadAsRead(lead.id)}>Mark as Read</button>
                    ) : null}
                    <button type="button" className="danger" onClick={() => removeContactLead(lead.id)}>Delete Lead</button>
                  </div>
                </article>
              ))
            )}
            </SectionEditor>
          ) : null}

          {activeEditor === 'json' ? (
            <SectionEditor title="Advanced JSON Editor" defaultOpen>
            <p className="status">Use this for adding future sections/fields not yet in the visual editor. Keep valid JSON format.</p>
            <label>
              Full Website JSON
              <textarea
                className="admin-json-editor"
                value={jsonDraft}
                onChange={(e) => setJsonDraft(e.target.value)}
                spellCheck="false"
              />
            </label>
            <button type="button" onClick={refreshJsonFromForm}>Refresh JSON From Form</button>
            <button type="button" onClick={applyJsonDraft}>Apply JSON To Form</button>
            </SectionEditor>
          ) : null}

          {activeEditor === 'backup' ? (
            <SectionEditor title="Database Backup & Restore" defaultOpen>
            <p className="status">Every save creates a snapshot automatically. Use restore to roll back if needed.</p>
            <button type="button" onClick={refreshHistory}>Refresh Snapshot List</button>
            {historySnapshots.length === 0 ? (
              <p className="status">No snapshots found yet.</p>
            ) : (
              historySnapshots.map((snapshot) => (
                <div key={snapshot} className="admin-repeater single-line">
                  <input value={snapshot} readOnly />
                  <button type="button" onClick={() => restoreSnapshot(snapshot)}>Restore</button>
                </div>
              ))
            )}
            </SectionEditor>
          ) : null}
          </section>
        ) : null}
      </main>
    </div>
  );
}

export default AdminPage;
