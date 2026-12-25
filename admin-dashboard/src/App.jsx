import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  AlertCircle, Archive, ArrowUp, BadgeCheck, Bell, Building2, ChevronDown, ChevronRight,
  ClipboardCheck, ExternalLink, FileSearch, LayoutDashboard, LocateFixed, LogOut, MapPin, Menu, Search,
  Pencil, RotateCcw, Save, Settings, ShieldCheck, Sprout, Tag, Trash2, X,
} from 'lucide-react';
import { API_BASE, clearToken, fetchProperties, login, logout, manageProperty, validateSession } from './services/api.js';
import { formatDate, formatMoney, friendlyStatus, getContact, getDashboardStatistics, getLocation, getManagementActionOptions, getTitle, getType, listingStatus, matchesPropertyCategory, verificationStatus } from './services/propertyService.js';
import { fetchEnquiries } from './services/api.js';
import { MessageSquare, Phone, Mail, ArrowUpDown } from 'lucide-react';
import MapLocationPicker from './components/MapLocationPicker.jsx';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/enquiries', label: 'Enquiries', icon: MessageSquare },
  { to: '/properties', label: 'All Properties', icon: Building2 },
  { to: '/unverified', label: 'Unverified', icon: ClipboardCheck },
  { to: '/verified', label: 'Verified Properties', icon: BadgeCheck },
  { to: '/rejected', label: 'Rejected Properties', icon: AlertCircle },
  { to: '/active', label: 'Active Properties', icon: Building2 },
  { to: '/sold', label: 'Sold Properties', icon: Tag },
  { to: '/archived', label: 'Archived Properties', icon: FileSearch },
  { to: '/deleted', label: 'Deleted Properties', icon: Trash2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const managementActionPresentation = {
  verify: { label: 'Verify Property', icon: BadgeCheck },
  unverify: { label: 'Unverify Property', icon: ShieldCheck },
  reject: { label: 'Reject Property', icon: X },
  sold: { label: 'Mark Sold', icon: Tag },
  archive: { label: 'Archive Property', icon: Archive },
  activate: { label: 'Reactivate Property', icon: BadgeCheck },
  delete: { label: 'Delete Property', icon: Trash2 },
  restore: { label: 'Restore Property', icon: RotateCcw },
};

function samePropertySnapshot(current, next) {
  if (current.length !== next.length) return false;
  const watchedFields = ['id', 'source_table', 'updated_at', 'created_at', 'deleted_at', 'status', 'listing_status', 'verification_status', 'title', 'property_title', 'property_name', 'address', 'city', 'pincode', 'latitude', 'longitude', 'total_area', 'area_unit', 'length', 'width', 'rate_per_sqft', 'rate_per_unit', 'discount', 'discount_percent', 'total_amount', 'facing', 'land_type', 'road_access', 'water_sources', 'agriculture_details', 'social_media_link', 'maha_rera_registered', 'contact_role', 'agent_full_name', 'agent_contact_number', 'contact_name', 'contact_number'];
  return current.every((row, index) => watchedFields.every(field => row[field] === next[index]?.[field]));
}

const editablePropertyFields = {
  properties: [
    { key: 'agent_full_name', label: 'Contact name' }, { key: 'agent_contact_number', label: 'Contact number', type: 'phone' },
    { key: 'address', label: 'Address' }, { key: 'city', label: 'City' }, { key: 'pincode', label: 'Pincode' },
    { key: 'latitude', label: 'Latitude', type: 'number' }, { key: 'longitude', label: 'Longitude', type: 'number' },
    { key: 'total_area', label: 'Area', type: 'number' }, { key: 'length', label: 'Length', type: 'number' }, { key: 'width', label: 'Width', type: 'number' },
    { key: 'rate_per_sqft', label: 'Rate per sq.ft.', type: 'number' }, { key: 'discount', label: 'Discount', type: 'number' }, { key: 'total_amount', label: 'Total amount', type: 'number' },
    { key: 'facing', label: 'Facing', type: 'facing' }, { key: 'social_media_link', label: 'Social media link' }, { key: 'maha_rera_registered', label: 'RERA registered', type: 'boolean' },
  ],
  agricultural_properties: [
    { key: 'title', label: 'Property title' }, { key: 'contact_name', label: 'Contact name' }, { key: 'contact_number', label: 'Contact number', type: 'phone' },
    { key: 'contact_role', label: 'Contact role' }, { key: 'address', label: 'Address' }, { key: 'city', label: 'City' }, { key: 'pincode', label: 'Pincode' },
    { key: 'latitude', label: 'Latitude', type: 'number' }, { key: 'longitude', label: 'Longitude', type: 'number' },
    { key: 'total_area', label: 'Area', type: 'number' }, { key: 'area_unit', label: 'Area unit' }, { key: 'length', label: 'Length', type: 'number' }, { key: 'width', label: 'Width', type: 'number' },
    { key: 'rate_per_unit', label: 'Rate per unit', type: 'number' }, { key: 'discount_percent', label: 'Discount percent', type: 'number' }, { key: 'total_amount', label: 'Total amount', type: 'number' },
    { key: 'facing', label: 'Facing', type: 'facing' }, { key: 'land_type', label: 'Land type' }, { key: 'road_access', label: 'Road access' },
    { key: 'water_sources', label: 'Water sources', type: 'textarea' }, { key: 'agriculture_details', label: 'Agriculture details', type: 'textarea' },
    { key: 'social_media_link', label: 'Social media link' }, { key: 'maha_rera_registered', label: 'RERA registered', type: 'boolean' },
  ],
};

function editableValue(value, field) {
  if (field.type === 'boolean') return value === true || String(value).toLowerCase() === 'true' ? 'true' : value === false || String(value).toLowerCase() === 'false' ? 'false' : '';
  if (field.type === 'facing' && Array.isArray(value)) return value.join(', ');
  return value == null ? '' : String(value);
}

function normalizeAdminPhoneInput(value) {
  const digits = value.replace(/\D/g, '');
  return /^91[6-9]\d{9}$/.test(digits) ? digits.slice(2) : digits;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;
    validateSession().catch(() => null).then(value => {
      if (mounted) { setSession(value); setChecking(false); }
    });
    return () => { mounted = false; };
  }, []);

  const onLogin = value => setSession(value);
  const onLogout = async () => { await logout(); setSession(null); };

  if (checking) return <LoadingPage />;
  return <Routes>
    <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage onLogin={onLogin} />} />
    <Route path="/*" element={session ? <DashboardShell session={session} onLogout={onLogout} /> : <Navigate to="/login" replace />} />
  </Routes>;
}

function LoginPage({ onLogin }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!userId.trim() || !password) { setError('Enter both your User ID and password.'); return; }
    setBusy(true);
    try { onLogin(await login(userId.trim(), password)); }
    catch (reason) { setError(reason.message || 'Unable to sign in.'); }
    finally { setBusy(false); }
  }

  return <main className="center-page login-background"><form className="auth-card" onSubmit={submit}>
    <Brand /><div className="eyebrow">PROPERTY MANAGEMENT</div><h1>Welcome Back</h1>
    <p className="muted">Sign in to the PlotBy Management Dashboard.</p>
    <label className="field-label" htmlFor="userId">User ID</label>
    <input id="userId" className="text-input" autoComplete="username" value={userId} onChange={event => setUserId(event.target.value)} placeholder="Enter your User ID" disabled={busy} />
    <label className="field-label" htmlFor="password">Password</label>
    <div className="password-wrap"><input id="password" className="text-input" type={visible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" disabled={busy} /><button type="button" className="show-password" onClick={() => setVisible(value => !value)}>{visible ? 'Hide' : 'Show'}</button></div>
    <button className="primary-button full-button" disabled={busy}>{busy ? <><span className="button-spinner" /> Signing in…</> : 'Login to Dashboard'}</button>
    {error && <p className="error-message"><AlertCircle size={16} />{error}</p>}
    <div className="secure-note"><ShieldCheck size={15} /> Local development login · credentials stay on the backend</div>
  </form></main>;
}

function DashboardShell({ session, onLogout }) {
  const [enquiryVersion, reloadEnquiries] = useState(0);
  const navigate = useNavigate();
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  const [rows, setRows] = useState([]);
  const [tableErrors, setTableErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [actionDialog, setActionDialog] = useState(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState(() => {
    try { return JSON.parse(window.localStorage.getItem('plotby.dashboard.notifications.v1') || '[]'); }
    catch { return []; }
  });
  const [notificationCursor, setNotificationCursor] = useState(() => {
    const saved = Number(window.localStorage.getItem('plotby.dashboard.notification-cursor.v1'));
    const cursor = Number.isFinite(saved) && saved > 0 ? saved : Date.now();
    if (!(Number.isFinite(saved) && saved > 0)) window.localStorage.setItem('plotby.dashboard.notification-cursor.v1', String(cursor));
    return cursor;
  });
  const refreshInFlight = useRef(null);

  useEffect(() => {
    const syncPath = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  const navigateTo = (path, options) => {
    if (typeof path === 'string') setCurrentPath(path.split('?')[0] || '/');
    navigate(path, options);
  };

  const refresh = useCallback(async ({ silent = false } = {}) => {
    if (refreshInFlight.current) return refreshInFlight.current;
    if (!silent) setLoading(true); setError('');
    refreshInFlight.current = (async () => {
      try {
        const result = await fetchProperties();
        setRows(current => samePropertySnapshot(current, result.properties) ? current : result.properties);
        setTableErrors(current => current.join('\n') === result.errors.join('\n') ? current : result.errors);
      } catch (reason) {
        if (/session expired/i.test(reason.message)) { clearToken(); window.location.assign('/login'); return; }
        setError(reason.message || 'Could not fetch property records.');
      } finally {
        if (!silent) setLoading(false);
        refreshInFlight.current = null;
      }
    })();
    return refreshInFlight.current;
  }, []);
  const appendNotification = useCallback(property => {
    if (!property?.id || !property?.source_table) return;
    const key = `${property.source_table}:${property.id}`;
    const notification = { ...property, notificationKey: key, receivedAt: new Date().toISOString(), read: false };
    setNotifications(current => {
      if (current.some(item => item.notificationKey === key)) return current;
      const next = [notification, ...current].slice(0, 100);
      window.localStorage.setItem('plotby.dashboard.notifications.v1', JSON.stringify(next));
      return next;
    });
  }, []);
  const markNotificationRead = key => {
    setNotifications(current => {
      const next = current.map(item => item.notificationKey === key ? { ...item, read: true } : item);
      window.localStorage.setItem('plotby.dashboard.notifications.v1', JSON.stringify(next));
      return next;
    });
  };
  const markAllNotificationsRead = () => {
    setNotifications(current => {
      const next = current.map(item => ({ ...item, read: true }));
      window.localStorage.setItem('plotby.dashboard.notifications.v1', JSON.stringify(next));
      return next;
    });
  };
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => { void refresh({ silent: true }); }, 60_000);
    return () => window.clearInterval(timer);
  }, [refresh]);
  useEffect(() => {
    if (typeof window.EventSource !== 'function') return undefined;
    const stream = new window.EventSource(`${API_BASE}/api/dashboard/notifications`, { withCredentials: true });
    let opened = false;
    stream.onopen = () => {
      if (opened) void refresh({ silent: true });
      opened = true;
    };
    stream.addEventListener('property-submitted', event => {
      let property;
      try { property = JSON.parse(event.data); } catch { return; }
      appendNotification(property);
      setRows(current => current.some(item => item.source_table === property.source_table && String(item.id) === String(property.id))
        ? current : [property, ...current]);
    });
    stream.onerror = () => { /* EventSource reconnects automatically; onopen refreshes missed property rows. */ };
    return () => stream.close();
  }, [appendNotification, refresh]);
  useEffect(() => {
    for (const row of rows) {
      const submitted = new Date(row.created_at || '').getTime();
      // Reconcile the pending verification queue too. A record can arrive
      // before the dashboard opens or without a usable timestamp, so relying
      // only on the saved timestamp cursor can leave it out of Notifications.
      if (!row.deleted_at && (verificationStatus(row) === 'unverified' || (Number.isFinite(submitted) && submitted > notificationCursor))) appendNotification(row);
    }
    if (tableErrors.length === 0) {
      const nextCursor = Date.now();
      if (nextCursor > notificationCursor) {
        setNotificationCursor(nextCursor);
        window.localStorage.setItem('plotby.dashboard.notification-cursor.v1', String(nextCursor));
      }
    }
  }, [appendNotification, notificationCursor, rows, tableErrors]);

  const normalizedPath = currentPath.replace(/\/+$/, '') || '/';
  const unverifiedCount = useMemo(() => rows.reduce((count, row) => count + Number(!row.deleted_at && verificationStatus(row) === 'unverified'), 0), [rows]);
  const pendingNotifications = useMemo(() => notifications.filter(item => {
    const current = rows.find(row => row.source_table === item.source_table && String(row.id) === String(item.id));
    return current && !current.deleted_at && verificationStatus(current) === 'unverified';
  }), [notifications, rows]);
  const unreadCount = useMemo(() => pendingNotifications.reduce((count, item) => count + Number(!item.read), 0), [pendingNotifications]);
  const active = navItems.find(item => item.to === normalizedPath)?.label || (normalizedPath.startsWith('/property/') ? 'Property Details' : 'Overview');
  const openProperty = property => navigateTo(`/property/${encodeURIComponent(property.id)}?source=${encodeURIComponent(property.source_table)}`);
  const onManageProperty = async (property, action, details) => {
    const result = await manageProperty(property.id, property.source_table, action, details);
    await refresh();
    const messages = {
      verify: ['Property Verified', Object.prototype.hasOwnProperty.call(property, 'verified_by') && Object.prototype.hasOwnProperty.call(property, 'verified_at') ? 'The status, verifier name, and verification time were saved. Checklist answers are not stored.' : 'The property verification status was saved. This table has no verifier audit fields.'],
      reject: ['Property Rejected', 'The property rejection status was saved successfully.'],
      unverify: ['Marked Unverified', 'The property verification status was reset to unverified.'],
      sold: ['Marked as Sold Out', 'The property listing status was saved as sold.'],
      archive: ['Property Archived', 'The property listing status was saved as archived.'],
      activate: ['Property Restored', 'The property listing status was saved as active.'],
      delete: ['Property Moved to Deleted Properties', 'This property can be restored for 10 days.'],
      restore: ['Property Restored', 'The property is back in the property register.'],
      edit: ['Property Information Updated', 'The updated property details were saved successfully.'],
    };
    const [title, message] = messages[action] || ['Done', 'The property update was saved successfully.'];
    setActionDialog({ title, message });
    return result;
  };
  const onAlreadyVerified = () => setActionDialog({ title: 'Already Verified', message: 'This property is already verified. No changes were made.' });
  const propertyMatch = /^\/property\/([^/]+)$/.exec(normalizedPath);
  const sourceTable = new URLSearchParams(window.location.search).get('source');
  let currentPage;
  if (normalizedPath === '/') currentPage = <Overview rows={rows} loading={loading} onOpen={openProperty} />;
  else if (normalizedPath === '/notifications') currentPage = <NotificationsPage notifications={pendingNotifications} rows={rows} onOpen={property => { markNotificationRead(property.notificationKey); openProperty(property); }} onMarkAllRead={markAllNotificationsRead} />;
  else if (normalizedPath === '/enquiries') currentPage = <EnquiriesPage version={enquiryVersion} />;
  else if (normalizedPath === '/properties') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} />;
  else if (normalizedPath === '/unverified') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} filter="unverified" title="Unverified Properties" />;
  else if (normalizedPath === '/verified') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} filter="verified" title="Verified Properties" />;
  else if (normalizedPath === '/rejected') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} filter="rejected" title="Rejected Properties" />;
  else if (normalizedPath === '/active') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} filter="active" title="Active Properties" />;
  else if (normalizedPath === '/sold') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} filter="sold" title="Sold Properties" />;
  else if (normalizedPath === '/archived') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} filter="archived" title="Archived Properties" />;
  else if (normalizedPath === '/deleted') currentPage = <PropertyList rows={rows} loading={loading} onOpen={openProperty} onRestore={property => void onManageProperty(property, 'restore')} filter="deleted" title="Deleted Properties" />;
  else if (normalizedPath === '/settings') currentPage = <SettingsPage session={session} onLogout={onLogout} />;
  else if (propertyMatch) currentPage = <PropertyDetails rows={rows} propertyId={decodeURIComponent(propertyMatch[1])} sourceTable={sourceTable} onBack={path => navigateTo(path || '/properties')} onManage={onManageProperty} onAlreadyVerified={onAlreadyVerified} />;
  else currentPage = <Navigate to="/" replace />;

  return <div className="app-frame">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand compact /><span>MANAGEMENT</span><button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav>{navItems.map(({ to, label, icon: Icon }) => <button key={to} type="button" aria-current={normalizedPath === to ? 'page' : undefined} onClick={() => { setCurrentPath(to); navigateTo(to); setMenuOpen(false); }} className={`nav-link ${normalizedPath === to ? 'nav-active' : ''}`}><Icon size={18} /><span>{label}</span>{label === 'Unverified' && <span className="nav-count">{unverifiedCount}</span>}{label === 'Notifications' && unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}</button>)}</nav>
      <button className="nav-link sidebar-logout" onClick={onLogout}><LogOut size={18} /><span>Logout</span></button>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <section className="main-column">
      <header className="topbar"><button className="icon-button menu-trigger" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu /></button><div className="breadcrumbs"><span>PlotBy</span><span className="crumb-divider">/</span><b>{active}</b></div>
        <div className="topbar-actions"><button className="refresh-button" onClick={() => normalizedPath === '/enquiries' ? reloadEnquiries(v => v + 1) : void refresh()} disabled={loading && normalizedPath !== '/enquiries'}>{loading && normalizedPath !== '/enquiries' ? 'Refreshing…' : 'Refresh'}</button><div className="notification-anchor"><button className="icon-button notification-button" aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationOpen} onClick={() => setNotificationOpen(value => !value)}><Bell size={18} />{unreadCount > 0 && <span className="notification-count">{unreadCount}</span>}</button>{notificationOpen && <div className="notification-panel" role="dialog" aria-label="New property notifications"><div className="notification-header"><b>Pending Properties</b><span>{unreadCount} unread</span></div>{pendingNotifications.length ? pendingNotifications.map(item => {
          const current = rows.find(row => row.source_table === item.source_table && String(row.id) === String(item.id)) || item;
          return <button key={item.notificationKey} className={`notification-item ${item.read ? 'notification-read' : ''}`} onClick={() => { markNotificationRead(item.notificationKey); setNotificationOpen(false); openProperty(current); }}><span className="notification-item-title">{getTitle(current)}</span><span>{getType(current)} · {getContact(current).name}</span><span>{new Date(current.created_at || item.receivedAt).toLocaleString()} · Unverified</span></button>;
        }) : <p className="notification-empty">No unverified property submissions.</p>}</div>}</div><div className="avatar">{String(session.userId).slice(0, 1).toUpperCase()}</div><div className="user-top"><b>{session.userId}</b><small>Management</small></div><button className="icon-button logout-button" title="Log out" onClick={onLogout}><LogOut size={17} /></button></div></header>
      <main className="page-content">
        {normalizedPath !== '/enquiries' && <div className="capability-notice"><ShieldCheck size={17} /><span><b>Authenticated dashboard management enabled.</b> One shared property record set is reused across sections and refreshes every 60 seconds. Verification checklist and agent name are validated, but the existing schema has no audit fields to store them.</span></div>}
        {error && <ErrorBanner message={error} onRetry={() => void refresh()} />}
        {tableErrors.map(message => <ErrorBanner key={message} message={message} onRetry={() => void refresh()} />)}
        {currentPage}
      </main>
    </section>
    {actionDialog && <div className="modal-backdrop action-feedback-backdrop" role="presentation"><section className="panel action-feedback-modal" role="dialog" aria-modal="true" aria-labelledby="action-feedback-title"><div className="action-feedback-icon"><BadgeCheck size={27} /></div><h2 id="action-feedback-title">{actionDialog.title}</h2><p>{actionDialog.message}</p><button className="primary-button" autoFocus onClick={() => setActionDialog(null)}>Done</button></section></div>}
  </div>;
}

function Overview({ rows, loading, onOpen }) {
  const stats = getDashboardStatistics(rows);
  const recent = rows.filter(row => !row.deleted_at).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))).slice(0, 5);
  const metricCards = [
    { icon: <Building2 />, label: 'Total Properties', value: stats.total, hint: 'All fetched records', tone: 'green' },
    { icon: <ClipboardCheck />, label: 'Unverified', value: stats.unverified, hint: 'Includes regular listings', tone: 'amber' },
    { icon: <BadgeCheck />, label: 'Verified', value: stats.verified, hint: 'Explicitly verified only', tone: 'green' },
    { icon: <AlertCircle />, label: 'Rejected', value: stats.rejected, hint: 'Explicitly rejected only', tone: 'red' },
    { icon: <Tag />, label: 'Sold', value: stats.sold, hint: 'Regular listing status', tone: 'blue' },
    { icon: <Archive />, label: 'Archived', value: stats.archived, hint: 'Regular listing status', tone: 'muted' },
  ];
  return <>
    <div className="page-heading"><div><div className="eyebrow">PLOTBY PROPERTY OPERATIONS</div><h1>Management Overview</h1><p>Live property records from the existing PlotBy database.</p></div><span className="live-pill"><i /> LIVE DATA</span></div>
    <section className="section-title-row"><div><h2>Property overview</h2><p>Verification and listing lifecycle are counted separately.</p></div></section>
    <div className="metrics-grid">{metricCards.map(item => <Metric key={item.label} {...item} value={loading ? null : item.value} />)}</div>
    <div className="overview-grid overview-grid-single">
      <section className="panel recent-panel"><PanelTitle title="Recent submissions" subtitle="Latest property records by submission date" /><div className="recent-list">
        {loading ? <SkeletonRows count={4} /> : recent.length ? recent.map(row => <PropertyRow key={`${row.source_table}:${row.id}`} row={row} onOpen={() => onOpen(row)} showDate />) : <EmptyState title="No property records" text="The existing tables returned no records." />}
      </div></section>
    </div>
  </>;
}

function NotificationsPage({ notifications, rows, onOpen, onMarkAllRead }) {
  const ordered = [...notifications].sort((a, b) => String(b.created_at || b.receivedAt || '').localeCompare(String(a.created_at || a.receivedAt || '')));
  const unread = notifications.filter(item => !item.read).length;
  return <><div className="page-heading"><div><div className="eyebrow">PROPERTY ACTIVITY</div><h1>Notifications</h1><p>New property submissions detected from the existing property records.</p></div>{unread > 0 && <button className="outline-button" onClick={onMarkAllRead}>Mark all as read</button>}</div>
    <section className="panel notification-page-panel"><div className="notification-page-summary"><Bell size={17} /><span>{unread ? `${unread} unread` : 'All caught up'}</span><span>{ordered.length} notifications</span></div>{ordered.length ? <div className="notification-page-list">{ordered.map(item => {
      const current = rows.find(row => row.source_table === item.source_table && String(row.id) === String(item.id)) || item;
      const status = verificationStatus(current);
      return <button key={item.notificationKey} className={`notification-page-item ${item.read ? 'notification-read' : ''}`} onClick={() => onOpen(item)}><span className="activity-unread-dot" aria-hidden="true" /><span className="notification-page-copy"><b>{getTitle(current)}</b><small>{getType(current)} · {getLocation(current)}</small><small>{getContact(current).name} · {formatDate(current.created_at || item.receivedAt)}</small></span><span className={`status-pill ${status === 'verified' ? 'status-verified' : status === 'rejected' ? 'status-rejected' : 'status-unverified'}`}><i />{status ? friendlyStatus(status) : friendlyStatus(current.verification_status || 'unverified')}</span><ChevronRight size={17} /></button>;
    })}</div> : <EmptyState title="No notifications yet" text="When a new property is submitted and fetched, it will appear here. Use Refresh to check for new records." />}</section>
  </>;
}

function PropertyList({ rows, loading, onOpen, onRestore, filter = 'all', title = 'All Properties' }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [source, setSource] = useState('all');
  const [sort, setSort] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const values = useMemo(() => {
    const filtered = rows.filter(row => {
      const searchable = [row.id, getTitle(row), getLocation(row), getType(row), row.pincode, row.survey_number, row.survey_no, getContact(row).name, getContact(row).phone].join(' ').toLowerCase();
      const matchQuery = !deferredQuery.trim() || searchable.includes(deferredQuery.trim().toLowerCase());
      const matchSource = source === 'all' || (source === row.source_table);
      const matchStatus = matchesPropertyCategory(row, filter);
      return matchQuery && matchSource && matchStatus;
    });
    return filtered.sort((a, b) => {
      if (sort === 'oldest') return String(a.created_at || '').localeCompare(String(b.created_at || ''));
      if (sort === 'verified') return Number(verificationStatus(b) === 'verified') - Number(verificationStatus(a) === 'verified') || String(b.created_at || '').localeCompare(String(a.created_at || ''));
      if (sort === 'pending') return Number(verificationStatus(a) !== 'unverified') - Number(verificationStatus(b) !== 'unverified') || String(b.created_at || '').localeCompare(String(a.created_at || ''));
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
  }, [rows, deferredQuery, source, sort, filter]);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(values.length / pageSize));
  const visibleRows = values.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useEffect(() => { setCurrentPage(page => Math.min(page, pageCount)); }, [pageCount]);
  useEffect(() => { setCurrentPage(1); }, [query, source, sort, filter]);

  return <><div className="page-heading"><div><div className="eyebrow">PROPERTY REGISTER</div><h1>{title}</h1><p>Search and review residential and agricultural property records.</p></div><span className="record-count">{loading ? 'Loading…' : `${values.length} records`}</span></div>
    <section className="panel properties-panel"><div className="filter-row"><div className="search-box"><Search size={17} /><input aria-label="Search properties" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title, contact, location, ID or survey number" /></div>
      <label className="select-wrap"><span>Table</span><select value={source} onChange={event => setSource(event.target.value)}><option value="all">All tables</option><option value="properties">Residential / plots</option><option value="agricultural_properties">Agricultural land</option></select><ChevronDown size={14} /></label>
      <label className="select-wrap"><span>Sort</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="verified">Verified first</option><option value="pending">Pending first</option></select><ChevronDown size={14} /></label>
    </div>
    {loading ? <SkeletonRows count={6} /> : values.length ? filter === 'deleted' ? <><div className="deleted-property-list">{visibleRows.map(row => <DeletedPropertyCard key={`${row.source_table}:${row.id}`} row={row} onOpen={() => onOpen(row)} onRestore={() => onRestore?.(row)} />)}</div><div className="pagination-row"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, values.length)} of {values.length}</span><div><button className="outline-button" disabled={currentPage <= 1} onClick={() => setCurrentPage(page => page - 1)}>Previous</button><span>Page {currentPage} of {pageCount}</span><button className="outline-button" disabled={currentPage >= pageCount} onClick={() => setCurrentPage(page => page + 1)}>Next</button></div></div></> : <><div className="property-table-wrap"><table className="property-table"><thead><tr><th>PROPERTY</th><th>CONTACT</th><th>LOCATION</th><th>TYPE</th><th>AREA</th><th>PRICE</th><th>STATUS</th><th>LISTING</th><th /></tr></thead><tbody>{visibleRows.map(row => <tr key={`${row.source_table}:${row.id}`} onClick={() => onOpen(row)} tabIndex="0" onKeyDown={event => event.key === 'Enter' && onOpen(row)}><PropertyCell row={row} /></tr>)}</tbody></table></div><div className="mobile-property-list">{visibleRows.map(row => <PropertyCard key={`${row.source_table}:${row.id}`} row={row} onOpen={() => onOpen(row)} />)}</div><div className="pagination-row"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, values.length)} of {values.length}</span><div><button className="outline-button" disabled={currentPage <= 1} onClick={() => setCurrentPage(page => page - 1)}>Previous</button><span>Page {currentPage} of {pageCount}</span><button className="outline-button" disabled={currentPage >= pageCount} onClick={() => setCurrentPage(page => page + 1)}>Next</button></div></div></> : <EmptyState title="No matching properties" text={rows.length ? 'Try changing your search or filters.' : 'No property records were returned by Supabase.'} />}
    <p className="table-footnote">Verification status and listing lifecycle are stored separately. Regular property verification requires applying the supplied migration.</p></section>
  </>;
}

function PropertyDetails({ rows, propertyId, sourceTable, onBack, onManage, onAlreadyVerified }) {
  const [busyAction, setBusyAction] = useState('');
  const [actionError, setActionError] = useState('');
  const [editingInformation, setEditingInformation] = useState(false);
  const [editValues, setEditValues] = useState({});
  const [editError, setEditError] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editingMapLocation, setEditingMapLocation] = useState(false);
  const [mapLocationValues, setMapLocationValues] = useState({});
  const [mapLocationError, setMapLocationError] = useState('');
  const [mapLocationBusy, setMapLocationBusy] = useState(false);
  const [modalAction, setModalAction] = useState('');
  const [mapResetToken, setMapResetToken] = useState(0);
  const [checklist, setChecklist] = useState([false, false, false, false, false]);
  const [verifiedBy, setVerifiedBy] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const property = rows.find(row => String(row.id) === String(propertyId) && (!sourceTable || row.source_table === sourceTable));
  if (!property) return <><div className="page-heading"><div><div className="eyebrow">PROPERTY DETAILS</div><h1>Property not found</h1></div><button className="outline-button" onClick={onBack}>Back to properties</button></div><EmptyState title="Record unavailable" text="It may have been removed or Supabase did not return it." /></>;
  const editFields = editablePropertyFields[property.source_table].filter(field => Object.prototype.hasOwnProperty.call(property, field.key));
  function startEditingInformation() {
    setEditValues(Object.fromEntries(editFields.map(field => [field.key, editableValue(property[field.key], field)])));
    setEditError('');
    setEditingInformation(true);
  }
  function startEditingMapLocation() {
    setMapLocationValues({
      address: property.address ?? '',
      city: property.city ?? '',
      pincode: property.pincode ?? '',
      latitude: property.latitude == null ? '' : String(property.latitude),
      longitude: property.longitude == null ? '' : String(property.longitude),
    });
    setMapLocationError('');
    setEditingMapLocation(true);
  }
  async function submitMapLocationEdit(event) {
    event.preventDefault();
    if (mapLocationBusy) return;
    const latitudeText = String(mapLocationValues.latitude ?? '').trim();
    const longitudeText = String(mapLocationValues.longitude ?? '').trim();
    const latitude = Number(latitudeText);
    const longitude = Number(longitudeText);
    if (!latitudeText || !longitudeText || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      setMapLocationError('Enter valid coordinates: latitude from -90 to 90 and longitude from -180 to 180.');
      return;
    }
    const updates = {
      address: String(mapLocationValues.address ?? '').trim() || null,
      city: String(mapLocationValues.city ?? '').trim() || null,
      pincode: String(mapLocationValues.pincode ?? '').trim() || null,
      latitude,
      longitude,
    };
    const changedUpdates = Object.fromEntries(Object.entries(updates).filter(([field, value]) => {
      const current = property[field];
      if (field === 'latitude' || field === 'longitude') return current == null || current === '' || Number(current) !== value;
      return String(current ?? '').trim() !== String(value ?? '').trim();
    }));
    if (!Object.keys(changedUpdates).length) {
      setMapLocationError('No location changes to save.');
      return;
    }
    setMapLocationBusy(true);
    setMapLocationError('');
    try {
      await onManage(property, 'edit', { updates: changedUpdates });
      setEditingMapLocation(false);
      setMapLocationValues({});
      setMapResetToken(token => token + 1);
    } catch (error) {
      setMapLocationError(error.message || 'Could not update the map location.');
    } finally {
      setMapLocationBusy(false);
    }
  }
  function updateInformationField(field, value) {
    setEditValues(current => {
      const next = { ...current, [field.key]: field.type === 'phone' ? normalizeAdminPhoneInput(value) : value };
      // Regular-property dimensions are recorded in feet and area in sq.ft.
      // Agricultural area uses acre units, so leave that field independent.
      if (property.source_table === 'properties' && (field.key === 'length' || field.key === 'width')) {
        const lengthText = String(next.length ?? '').trim();
        const widthText = String(next.width ?? '').trim();
        const length = Number(lengthText);
        const width = Number(widthText);
        next.total_area = lengthText && widthText && Number.isFinite(length) && Number.isFinite(width)
          ? String(length * width)
          : '';
      }
      return next;
    });
  }
  async function submitInformationEdit(event) {
    event.preventDefault();
    if (editBusy) return;
    const phoneField = editFields.find(field => field.type === 'phone');
    const phoneChanged = phoneField && (editValues[phoneField.key] ?? '') !== editableValue(property[phoneField.key], phoneField);
    if (phoneChanged && !/^\d{10}$/.test(editValues[phoneField.key] || '')) {
      setEditError('Enter a valid 10-digit contact phone number.');
      return;
    }
    const changedFields = editFields.filter(field => (editValues[field.key] ?? '') !== editableValue(property[field.key], field));
    if (!changedFields.length) {
      setEditError('No property information has changed.');
      return;
    }
    const updates = Object.fromEntries(changedFields.map(field => {
      const value = editValues[field.key] ?? '';
      if (field.type === 'number') return [field.key, value.trim() === '' ? null : Number(value)];
      if (field.type === 'boolean') return [field.key, value === '' ? null : value === 'true'];
      if (field.type === 'facing' && Array.isArray(property[field.key])) return [field.key, value.split(',').map(item => item.trim()).filter(Boolean)];
      return [field.key, value.trim() || null];
    }));
    setEditBusy(true);
    setEditError('');
    try {
      await onManage(property, 'edit', { updates });
      setEditingInformation(false);
      setEditValues({});
    } catch (error) {
      setEditError(error.message || 'Could not update property information.');
    } finally {
      setEditBusy(false);
    }
  }
  const contact = getContact(property);
  const status = verificationStatus(property);
  const currentListingStatus = listingStatus(property);
  const latitude = property.latitude == null || property.latitude === '' ? NaN : Number(property.latitude);
  const longitude = property.longitude == null || property.longitude === '' ? NaN : Number(property.longitude);
  const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  const mapBounds = hasCoordinates ? [Math.max(-180, longitude - 0.01), Math.max(-90, latitude - 0.01), Math.min(180, longitude + 0.01), Math.min(90, latitude + 0.01)].join(',') : '';
  const mapEmbedUrl = hasCoordinates ? `https://www.openstreetmap.org/export/embed.html?bbox=${mapBounds}&layer=mapnik&marker=${latitude},${longitude}` : '';
  const mapOpenUrl = hasCoordinates ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${latitude},${longitude}`)}` : '';
  const actions = getManagementActionOptions(property).map(action => ({ ...action, ...managementActionPresentation[action.id], ...(action.id === 'archive' && currentListingStatus === 'archived' ? { label: 'Reactivate Property', icon: BadgeCheck } : {}) }));
  async function runAction(action) {
    const selectedAction = actions.find(item => item.id === action);
    if (!selectedAction?.supported || busyAction) return;
    if (action === 'verify' && status === 'verified') { onAlreadyVerified(); return; }
    if (action === 'verify' || action === 'reject') { setModalAction(action); setActionError(''); return; }
    if (action === 'delete' && !window.confirm(`Move ${getTitle(property)} to Deleted Properties? You can restore it for 10 days.`)) return;
    if (action === 'restore' && !window.confirm(`Restore ${getTitle(property)} to the property register?`)) return;
    const effectiveAction = action === 'archive' && currentListingStatus === 'archived' ? 'activate' : action;
    if (action === 'unverify' && !window.confirm(`Change ${getTitle(property)} verification status to Unverified?`)) return;
    if (!['delete', 'restore', 'unverify'].includes(action) && !window.confirm(`Change ${getTitle(property)} listing status to ${effectiveAction === 'sold' ? 'Sold Out' : effectiveAction === 'activate' ? 'Active' : 'Archived'}?`)) return;
    await submitAction(effectiveAction);
  }
  async function submitAction(action, details = {}) {
    setBusyAction(action);
    setActionError('');
    try {
      await onManage(property, action, details);
      setModalAction('');
      setChecklist([false, false, false, false, false]); setVerifiedBy(''); setRejectionReason('');
      if (action === 'delete') onBack('/properties');
    } catch (error) {
      setActionError(error.message || 'The property action failed.');
    } finally {
      setBusyAction('');
    }
  }
  function submitVerification() {
    if (modalAction === 'verify') return submitAction('verify', { checklist, verifiedBy: verifiedBy.trim() });
    if (modalAction === 'reject') return submitAction('reject', { rejectionReason: rejectionReason.trim() });
  }
  const detailRows = [
    ['Property ID', property.id], ['Property type', getType(property)], ['Contact name', contact.name], ['Contact number', contact.phone], ['Contact role', property.contact_role],
    ['Address', property.address], ['City', property.city], ['Pincode', property.pincode], ['Latitude', hasCoordinates ? latitude : null], ['Longitude', hasCoordinates ? longitude : null],
    ['Area', property.total_area == null ? null : `${property.total_area} ${property.area_unit || (property.source_table === 'agricultural_properties' ? 'acre' : 'sq.ft.')}`],
    ['Length', property.length], ['Width', property.width], ['Price', formatMoney(property.total_amount)],
    ['Rate', property.source_table === 'properties' ? property.rate_per_sqft : property.rate_per_unit],
    ['Survey number', property.survey_number || property.survey_no], ['Land type', property.land_type], ['Road access', property.road_access],
    ['Water sources', property.water_sources], ['Agriculture details', property.agriculture_details], ['Building information', property.building_information],
    ['Floor', property.floor], ['Flat number', property.flat_number], ['Carpet area', property.carpet_area], ['Specifications', property.property_specifications],
    ['Facing', property.facing], ['RERA registered', property.maha_rera_registered == null ? null : property.maha_rera_registered ? 'Yes' : 'No'],
    ['Verified by', property.verified_by], ['Verified at', formatDate(property.verified_at)],
    ['Submitted', formatDate(property.created_at)], ['Updated', formatDate(property.updated_at)],
    ['Verification status', status ? friendlyStatus(status) : 'No recognized verification value'],
    ['Listing status', currentListingStatus ? friendlyStatus(currentListingStatus) : 'Not available in this table'],
  ].filter(([, value]) => value !== null && value !== undefined && value !== '');
  const media = [property.images, property.property_images, property.documents, property.qr_code_image_url].filter(Boolean);
  return <><div className="page-heading detail-page-heading"><div><button className="back-link" onClick={() => onBack()}>← All Properties</button><div className="eyebrow">PROPERTY DETAILS</div><h1>{getTitle(property)}</h1><p>Record #{String(property.id)} · Submitted {formatDate(property.created_at)}</p></div><StatusBadge row={property} /></div>
    <div className="detail-type-row"><span className="type-pill">{getType(property)}</span><span className="type-pill">{property.source_table === 'properties' ? 'Residential properties' : 'Agricultural properties'}</span></div>
    <section className="panel detail-panel"><div className="detail-panel-heading"><h2>Available property information</h2>{!editingInformation ? <button className="outline-button" type="button" onClick={startEditingInformation}><Pencil size={14} />Edit information</button> : <div className="detail-edit-actions"><button className="outline-button" type="button" disabled={editBusy} onClick={() => { setEditingInformation(false); setEditError(''); }}><X size={14} />Cancel</button><button className="primary-button" type="submit" form="property-information-form" disabled={editBusy}><Save size={14} />{editBusy ? 'Saving…' : 'Save changes'}</button></div>}</div>
      {editingInformation ? <form id="property-information-form" className="property-edit-grid" onSubmit={event => void submitInformationEdit(event)}>{editFields.map(field => <label className={`property-edit-field ${field.type === 'textarea' ? 'property-edit-field-wide' : ''}`} key={field.key}><span>{field.label}{field.type === 'phone' ? ' (10 digits)' : ''}{property.source_table === 'properties' && field.key === 'total_area' ? ' (auto-calculated from length × width)' : ''}</span>{field.type === 'boolean' ? <select className="text-input" value={editValues[field.key] || ''} onChange={event => setEditValues(values => ({ ...values, [field.key]: event.target.value }))}><option value="">Not specified</option><option value="true">Yes</option><option value="false">No</option></select> : field.type === 'textarea' ? <textarea className="text-input" rows="3" value={editValues[field.key] || ''} onChange={event => setEditValues(values => ({ ...values, [field.key]: event.target.value }))} /> : <input className="text-input" type={field.type === 'number' ? 'number' : 'text'} step={field.type === 'number' ? 'any' : undefined} inputMode={field.type === 'phone' ? 'numeric' : undefined} maxLength={field.type === 'phone' ? 12 : undefined} value={editValues[field.key] || ''} readOnly={property.source_table === 'properties' && field.key === 'total_area'} onChange={event => updateInformationField(field, event.target.value)} />}</label>)}{editError && <p className="error-message property-edit-error" role="alert"><AlertCircle size={16} />{editError}</p>}</form> : <div className="detail-grid">{detailRows.map(([label, value]) => <div className="detail-item" key={label}><small>{label}</small><b>{Array.isArray(value) || typeof value === 'object' ? JSON.stringify(value) : String(value)}</b></div>)}</div>}
      {property.description && <div className="description-block"><h3>Description</h3><p>{String(property.description)}</p></div>}
      {!!media.length && <div className="media-block"><h3>Available documents and media</h3><p>Existing property fields only. No inspection evidence is stored in the supplied schema.</p>{media.map((value, index) => <MediaValue key={index} value={value} />)}</div>}
    </section>
    <section className="panel property-map-panel"><div className="property-map-heading"><div><h2>Location verification</h2><p>{getLocation(property)}</p></div><div className="property-map-heading-actions">{!editingMapLocation && <button className="outline-button" type="button" onClick={startEditingMapLocation}><Pencil size={14} />Edit location</button>}{hasCoordinates && <a className="map-open-link" href={mapOpenUrl} target="_blank" rel="noreferrer"><MapPin size={15} />Open in Maps<ExternalLink size={13} /></a>}</div></div>{editingMapLocation && <form className="map-location-edit" onSubmit={event => void submitMapLocationEdit(event)}><label><span>Address</span><input className="text-input" value={mapLocationValues.address ?? ''} onChange={event => setMapLocationValues(values => ({ ...values, address: event.target.value }))} /></label><label><span>City</span><input className="text-input" value={mapLocationValues.city ?? ''} onChange={event => setMapLocationValues(values => ({ ...values, city: event.target.value }))} /></label><label><span>Pincode</span><input className="text-input" inputMode="numeric" value={mapLocationValues.pincode ?? ''} onChange={event => setMapLocationValues(values => ({ ...values, pincode: event.target.value }))} /></label><label><span>Latitude</span><input className="text-input" type="number" step="any" value={mapLocationValues.latitude ?? ''} onChange={event => setMapLocationValues(values => ({ ...values, latitude: event.target.value }))} /></label><label><span>Longitude</span><input className="text-input" type="number" step="any" value={mapLocationValues.longitude ?? ''} onChange={event => setMapLocationValues(values => ({ ...values, longitude: event.target.value }))} /></label>{mapLocationError && <p className="error-message map-location-edit-error" role="alert"><AlertCircle size={16} />{mapLocationError}</p>}<div className="map-location-edit-actions"><button className="outline-button" type="button" disabled={mapLocationBusy} onClick={() => { setEditingMapLocation(false); setMapLocationError(''); }}>Cancel</button><button className="primary-button" type="submit" disabled={mapLocationBusy}>{mapLocationBusy ? 'Saving…' : 'Save location'}</button></div></form>}{editingMapLocation ? <><p className="map-location-hint">Click the map to move the pin, or drag the pin to the correct property location.</p><MapLocationPicker latitude={mapLocationValues.latitude} longitude={mapLocationValues.longitude} onChange={({ latitude: nextLatitude, longitude: nextLongitude }) => setMapLocationValues(values => ({ ...values, latitude: nextLatitude, longitude: nextLongitude }))} /></> : hasCoordinates ? <><div className="property-map-frame"><iframe key={mapResetToken} title={`Map location for ${getTitle(property)}`} src={mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /><button className="map-recenter-button" type="button" aria-label="Return map to property location" title="Return to property location" onClick={() => setMapResetToken(token => token + 1)}><LocateFixed size={18} /></button></div><div className="property-coordinates"><MapPin size={14} /><span>Entered coordinates</span><code>{latitude}, {longitude}</code></div></> : <div className="property-map-missing"><MapPin size={17} /><span>No valid map coordinates were submitted for this property.</span></div>}</section>
    <section className="panel detail-actions-panel"><div><h2>Property management</h2><p>Changes are available to any authenticated dashboard session. Changes are confirmed by Supabase before success is shown.</p></div><div className="management-action-grid">{actions.map(({ id: actionId, label, icon: Icon, supported, reason }) => <div className={`management-action-wrap ${supported ? '' : 'unsupported'}`} key={actionId}><button className={`management-action action-${actionId}`} disabled={!!busyAction || !supported} title={reason || undefined} aria-describedby={!supported ? `reason-${actionId}` : undefined} onClick={() => void runAction(actionId)}><Icon size={17} /><span>{busyAction === actionId ? 'Working…' : label}</span></button>{!supported && <small id={`reason-${actionId}`} className="action-reason">{reason}</small>}</div>)}</div>{actionError && <p className="error-message" role="alert"><AlertCircle size={16} />{actionError}</p>}</section>
    {modalAction && <div className="modal-backdrop" role="presentation"><section className="panel verification-modal" role="dialog" aria-modal="true" aria-labelledby="verification-title"><button className="icon-button modal-close" aria-label="Close" onClick={() => setModalAction('')}><X size={18} /></button><div className="eyebrow">PROPERTY REVIEW</div><h2 id="verification-title">{modalAction === 'verify' ? 'Verify Property' : 'Reject Property'}</h2><p>{getTitle(property)}</p>{modalAction === 'verify' ? <>{hasCoordinates ? <a className="verification-map-link" href={mapOpenUrl} target="_blank" rel="noreferrer"><MapPin size={15} />Review entered map location ({latitude}, {longitude})<ExternalLink size={13} /></a> : <p className="verification-map-missing">No valid map coordinates were submitted; verify the location using the property address.</p>}<div className="checklist">{['Property location is correct.', 'I have personally visited the property.', 'Property details and measurements are correct.', 'Property ownership / agent details have been checked.', 'Property photographs and documents have been checked.'].map((item, index) => <label key={item}><input type="checkbox" checked={checklist[index]} onChange={event => setChecklist(values => values.map((value, i) => i === index ? event.target.checked : value))} />{item}</label>)}</div><label className="field-label" htmlFor="verified-by">Verified By (Agent Name)</label><input id="verified-by" className="text-input" value={verifiedBy} onChange={event => setVerifiedBy(event.target.value)} placeholder="Enter the agent who inspected the property" /></> : <><label className="field-label" htmlFor="rejection-reason">Rejection reason</label><textarea id="rejection-reason" className="text-input" rows="4" value={rejectionReason} onChange={event => setRejectionReason(event.target.value)} placeholder="Explain why this property is rejected" /></>}<p className="metric-footnote">{Object.prototype.hasOwnProperty.call(property, 'verified_by') && Object.prototype.hasOwnProperty.call(property, 'verified_at') ? 'Verified By and verification time are saved to this property. Checklist answers are not stored.' : 'This table does not include verifier audit fields; only the verification status can be saved.'}</p>{actionError && <p className="error-message" role="alert"><AlertCircle size={16} />{actionError}</p>}<div className="modal-actions"><button className="outline-button" onClick={() => setModalAction('')}>Cancel</button><button className="primary-button" disabled={!!busyAction || (modalAction === 'verify' ? checklist.some(value => !value) || !verifiedBy.trim() : !rejectionReason.trim())} onClick={() => void submitVerification()}>{busyAction ? 'Saving…' : modalAction === 'verify' ? 'Confirm Verification' : 'Confirm Rejection'}</button></div></section></div>}
  </>;
}

function enquiryRange(min, max, format = String) {
  if (min == null && max == null) return 'Any';
  if (min == null) return 'Up to ' + format(max);
  if (max == null) return 'From ' + format(min);
  if (Number(min) > Number(max)) return `Min ${format(min)} · Max ${format(max)}`;
  return min === max ? format(min) : `${format(min)} – ${format(max)}`;
}

function EnquiryCard({ row }) {
  const location = [...new Set([row.preferred_location, row.locality, row.preferred_city, row.pincode].filter(Boolean))].join(', ');
  const area = enquiryRange(row.min_area, row.max_area);
  const phone = row.mobile?.replace(/[^+0-9]/g, '');
  return <article className="panel enquiry-card">
    <header>
      <span className="iq-avatar">{row.profileName.slice(0, 1)}</span>
      <div><h2>{row.profileName}</h2><small>{formatDate(row.created_at)}</small></div>
      <span className={`iq-status ${row.status}`}>{row.status}</span>
    </header>
    <strong>{row.title}</strong>
    <div className="iq-place"><MapPin size={15} />{location}</div>
    {row.additional_requirements && <p>{row.additional_requirements}</p>}
    <dl>
      <div><dt>Budget</dt><dd>{enquiryRange(row.min_budget, row.max_budget, formatMoney)}</dd></div>
      <div><dt>Area</dt><dd>{area} {area !== 'Any' && row.area_unit}</dd></div>
      <div><dt>Purpose</dt><dd>{row.purpose || 'Any'}</dd></div>
    </dl>
    <footer>
      {phone && <a href={`tel:${phone}`}><Phone size={15}/>Call</a>}
      {row.email && <a href={`mailto:${encodeURIComponent(row.email).replace('%40','@')}`}><Mail size={15}/>Email</a>}
      <details>
        <summary>Details <ChevronDown size={16}/></summary>
        <dl>
          <div><dt>Property</dt><dd>{row.property_type}</dd></div>
          <div><dt>Facing</dt><dd>{row.facing || 'Any'}</dd></div>
          <div><dt>Road access</dt><dd>{row.road_access || 'Any'}</dd></div>
        </dl>
        <div>{[row.contact_name, row.mobile, row.email].filter(Boolean).join(' · ')}</div>
      </details>
    </footer>
  </article>;
}

function EnquiriesPage({ version }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [oldest, setOldest] = useState(false);
  const [limit, setLimit] = useState(12);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    let current = true;
    async function load() {
      const rows = [];
      while (current) {
        const { enquiries, count } = await fetchEnquiries(rows.length);
        if (!current) return;
        rows.push(...enquiries);
        if (!enquiries.length || rows.length >= count) break;
      }
      if (current) setResult({ rows: [...new Map(rows.map(row => [row.id, row])).values()], version, revision });
    }
    load().catch(error => {
      if (current) setResult({ error: error.message, version, revision });
    });
    return () => { current = false; };
  }, [version, revision]);

  const term = useDeferredValue(query.trim().toLowerCase());
  const matches = useMemo(() => (result?.rows || []).filter(row =>
    !term || [row.profileName, row.contact_name, row.title, row.property_type, row.preferred_city,
      row.locality, row.preferred_location, row.pincode, row.mobile, row.email, row.purpose,
      row.additional_requirements].join(' ').toLowerCase().includes(term)
  ), [term, result]);
  const visible = matches.filter(row => status === 'all' || row.status === status);
  if (oldest) visible.reverse();
  return <>
    <div className="page-heading"><div><h1>Enquiries</h1>
      <p aria-live="polite">{result?.rows && `${visible.length} of ${result.rows.length} enquiries`}</p>
    </div></div>
    <div className="iq-tools">
      <label><Search size={17}/><input type="search" placeholder="Search by name, location, phone or keyword" aria-label="Search enquiries" value={query} onChange={event => { setQuery(event.target.value); setLimit(12); }}/></label>
      <button className="outline-button" onClick={() => setOldest(!oldest)}><ArrowUpDown size={16}/>{oldest ? 'Oldest first' : 'Newest first'}</button>
    </div>
    <div className="iq-tabs">{['all','pending','contacted','completed','closed'].map(key =>
      <button key={key} aria-pressed={status === key} onClick={() => { setStatus(key); setLimit(12); }}>
        {key} <b>{key === 'all' ? matches.length : matches.filter(row => row.status === key).length}</b>
      </button>)}</div>
    {result?.version !== version || result?.revision !== revision ? <SkeletonRows count={3} />
      : result.error ? <ErrorBanner message={result.error} onRetry={() => setRevision(v => v + 1)} />
      : !result.rows.length ? <EmptyState title="No enquiries yet" text="Submitted enquiries will appear here." />
      : !visible.length ? <div className="iq-empty">No matching enquiries. <button className="outline-button" onClick={() => { setQuery(''); setStatus('all'); }}>Clear filters</button></div>
      : <div className="enquiry-list">{visible.slice(0, limit).map(row => <EnquiryCard key={row.id} row={row}/>)}
        {visible.length > limit && <button className="outline-button" onClick={() => setLimit(limit + 12)}>Show more enquiries</button>}
      </div>}
  </>;
}
function SettingsPage({ session, onLogout }) {
  return <><div className="page-heading"><div><div className="eyebrow">LOCAL WORKSPACE</div><h1>Settings</h1><p>Dashboard account details.</p></div></div><section className="panel settings-panel"><div className="settings-row"><span><small>Signed in as</small><b>{session.userId}</b></span><span className="status-pill status-verified"><i /> Local session active</span></div><p>This temporary login is intended only for local development. It is not an administrator role system and must not be deployed publicly.</p><button className="outline-button" onClick={onLogout}><LogOut size={16} /> Log out</button></section></>;
}

function MediaValue({ value }) {
  const items = Array.isArray(value) ? value : [value];
  return <div className="media-values">{items.map((item, index) => {
    const url = typeof item === 'string' ? item : item?.url || item?.publicUrl || item?.uri;
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) return <a className="media-link" href={url} target="_blank" rel="noreferrer" key={index}><img src={url} alt="Property document or image" onError={event => { event.currentTarget.style.display = 'none'; }} /><span>Open image / document</span></a>;
    return <pre key={index}>{JSON.stringify(item, null, 2)}</pre>;
  })}</div>;
}

function PropertyRow({ row, onOpen, showDate = false }) {
  const TypeIcon = row.source_table === 'agricultural_properties' ? Sprout : Building2;
  return <button className="verified-property-row" onClick={onOpen}><span className={`property-avatar ${row.source_table === 'agricultural_properties' ? 'agri-avatar' : ''}`}><TypeIcon size={17} /></span><span className="verified-property-copy"><b>{getTitle(row)}</b><small><MapPin size={12} />{getLocation(row)}</small><span className="verified-property-type">{getType(row)}</span></span><StatusBadge row={row} />{showDate && <span className="recent-date">{formatDate(row.created_at)}</span>}<span className="view-details">View details <ChevronRight size={15} /></span></button>;
}

function DeletedPropertyCard({ row, onOpen, onRestore }) {
  const deletedAt = new Date(row.deleted_at).getTime();
  const expiresAt = deletedAt + 10 * 24 * 60 * 60 * 1000;
  const daysRemaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
  return <article className="deleted-property-card">
    <button className="deleted-property-main" type="button" onClick={onOpen}>
      <span className="property-avatar">{row.source_table === 'agricultural_properties' ? <Sprout size={17} /> : <Building2 size={17} />}</span>
      <span className="deleted-property-copy"><b>{getTitle(row)}</b><small><MapPin size={12} />{getLocation(row)}</small><small>{getType(row)} · Deleted {formatDate(row.deleted_at)}</small></span>
    </button>
    <div className="deleted-property-actions"><span className="deleted-expiry">{daysRemaining ? `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} left to restore` : 'Restore period ending'}</span><button type="button" className="primary-button" onClick={onRestore}><RotateCcw size={15} />Undo delete</button></div>
  </article>;
}

function PropertyCell({ row }) {
  const contact = getContact(row);
  return <><td><div className="table-property"><span className={`property-avatar ${row.source_table === 'agricultural_properties' ? 'agri-avatar' : ''}`}>{row.source_table === 'agricultural_properties' ? <Sprout size={16} /> : <Building2 size={16} />}</span><span><b>{getTitle(row)}</b><small>#{String(row.id).slice(0, 12)}</small></span></div></td><td><b>{contact.name}</b><small className="cell-sub">{contact.phone}</small></td><td><span className="location-cell"><MapPin size={13} />{getLocation(row)}</span></td><td><span className="type-pill">{getType(row)}</span></td><td>{row.total_area == null ? '—' : `${row.total_area} ${row.area_unit || (row.source_table === 'agricultural_properties' ? 'acre' : 'sq.ft.')}`}</td><td>{formatMoney(row.total_amount)}</td><td><StatusBadge row={row} /></td><td><span className="listing-status-text">{listingStatus(row) ? `Listing · ${friendlyStatus(listingStatus(row))}` : 'Listing · unavailable'}</span></td><td><span className="row-open">Details <ArrowUp size={13} /></span></td></>;
}

function PropertyCard({ row, onOpen }) {
  const contact = getContact(row);
  return <button className="mobile-property-card" onClick={onOpen}><span className="mobile-card-top"><span className="type-pill">{getType(row)}</span><StatusBadge row={row} /></span><b className="mobile-title">{getTitle(row)}</b><span className="mobile-location"><MapPin size={13} />{getLocation(row)}</span><span className="mobile-card-status"><span><small>Listing status</small><b>{listingStatus(row) ? friendlyStatus(listingStatus(row)) : 'Unavailable'}</b></span><span><small>Area</small><b>{row.total_area == null ? '—' : `${row.total_area} ${row.area_unit || (row.source_table === 'agricultural_properties' ? 'acre' : 'sq.ft.')}`}</b></span><span><small>Price</small><b>{formatMoney(row.total_amount)}</b></span><span><small>Contact</small><b>{contact.name}</b></span></span><small className="mobile-date">Submitted {formatDate(row.created_at)} · #{String(row.id).slice(0, 10)}</small></button>;
}

function StatusBadge({ row }) {
  const status = verificationStatus(row);
  if (!status) return <span className="status-pill status-unknown">Verification unavailable</span>;
  const category = status === 'verified' ? 'status-verified' : status === 'rejected' ? 'status-rejected' : 'status-unverified';
  return <span className={`status-pill ${category}`}><i />{friendlyStatus(status)}</span>;
}

function Metric({ icon, label, value, hint, tone }) {
  return <article className={`metric-card ${tone || ''}`}><span className="metric-icon">{icon}</span><div className="metric-value">{value === null ? <span className="skeleton skeleton-number" /> : value}</div><div className="metric-label">{label}</div>{hint && <small className="metric-footnote">{hint}</small>}</article>;
}

function PanelTitle({ title, subtitle, icon }) {
  return <div className="panel-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{icon}</div>;
}

function ErrorBanner({ message, onRetry }) {
  return <div className="error-banner"><AlertCircle size={18} /><span>{message}</span><button onClick={onRetry}>Retry</button></div>;
}

function EmptyState({ title, text }) {
  return <div className="empty-state"><span className="empty-icon"><FileSearch size={22} /></span><b>{title}</b><p>{text}</p></div>;
}

function SkeletonRows({ count }) {
  return <div className="skeleton-rows">{Array.from({ length: count }, (_, index) => <div className="skeleton-row" key={index}><span className="skeleton skeleton-avatar" /><span className="skeleton skeleton-line" /><span className="skeleton skeleton-short" /></div>)}</div>;
}

function LoadingPage() {
  return <main className="center-page"><div className="loading-mark"><Brand /><span className="loading-spinner" /><p>Restoring dashboard session…</p></div></main>;
}

function Brand({ compact = false }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}><span className="brand-mark">P</span>{!compact && <span className="brand-word">PLOTBY</span>}</div>;
}
