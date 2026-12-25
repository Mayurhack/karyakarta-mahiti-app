import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import {
  Users,
  Plus,
  LogOut,
  Search,
  Download,
  ShieldCheck,
  User as UserIcon,
  MapPin,
  Settings,
  Database,
  RefreshCw,
  Trash2
} from 'lucide-react';
import {
  getFirebaseClientAuth,
  isClientFirebaseConfigured
} from './config/firebase.js';
import { api } from './services/api.js';
import {
  VARG_SHIKSHIT_OPTIONS,
  GANVESH_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  formatGujaratiDate
} from './constants/gujarati.js';
import { getTranslator, getOptionLabel } from './constants/i18n.js';
import LanguageToggle from './components/LanguageToggle.jsx';
import LoginForm from './components/LoginForm.jsx';
import MemberTable from './components/MemberTable.jsx';
import MemberFormModal from './components/MemberFormModal.jsx';
import UserManagementPanel from './components/UserManagementPanel.jsx';

const DEMO_SESSION_KEY = 'karyakarta_demo_session';
const LANG_KEY = 'karyakarta_lang';

function translateFirebaseError(err, t) {
  const code = err?.code || '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return t('errInvalidCreds');
  }
  if (code === 'auth/invalid-email') {
    return t('errInvalidEmail');
  }
  if (code === 'auth/too-many-requests') {
    return t('errTooManyReq');
  }
  return err?.message || t('errLoginGeneric');
}

export default function App() {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'gu';
  });
  const t = useMemo(() => getTranslator(lang), [lang]);

  const handleLangChange = useCallback((nextLang) => {
    const normalized = nextLang === 'en' ? 'en' : 'gu';
    setLang(normalized);
    localStorage.setItem(LANG_KEY, normalized);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const [health, setHealth] = useState({
    loading: true,
    mode: 'firebase',
    demoMode: false,
    firebaseConfigured: false
  });

  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginPageOpen, setLoginPageOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('members');
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [columns, setColumns] = useState([]);

  const [notice, setNotice] = useState({ type: '', text: '' });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVarg, setFilterVarg] = useState('');
  const [filterGanvesh, setFilterGanvesh] = useState('');
  const [filterBlood, setFilterBlood] = useState('');
  const [filterNagar, setFilterNagar] = useState('');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [savingMember, setSavingMember] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = user?.role === 'admin';

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev.text === text ? { type: '', text: '' } : prev));
    }, 4500);
  }, []);

  // Load backend mode
  useEffect(() => {
    let active = true;
    api
      .getHealth()
      .then((res) => {
        if (!active) return;
        setHealth({
          loading: false,
          mode: res.mode,
          demoMode: Boolean(res.demoMode),
          firebaseConfigured: Boolean(res.firebaseConfigured)
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({
          loading: false,
          mode: 'error',
          demoMode: false,
          firebaseConfigured: false
        });
      });
    return () => {
      active = false;
    };
  }, []);

  // Auth lifecycle
  useEffect(() => {
    if (health.loading) return undefined;

    if (health.demoMode) {
      const saved = sessionStorage.getItem(DEMO_SESSION_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          api
            .getMe(parsed.token)
            .then((res) => {
              setToken(parsed.token);
              setUser(res.user);
            })
            .catch(() => {
              sessionStorage.removeItem(DEMO_SESSION_KEY);
              setToken('');
              setUser(null);
            })
            .finally(() => setAuthLoading(false));
          return undefined;
        } catch {
          sessionStorage.removeItem(DEMO_SESSION_KEY);
        }
      }
      setAuthLoading(false);
      return undefined;
    }

    const fbAuth = getFirebaseClientAuth();
    if (!fbAuth) {
      setAuthLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(fbAuth, async (fbUser) => {
      if (!fbUser) {
        setToken('');
        setUser(null);
        setAuthLoading(false);
        return;
      }

      try {
        const idToken = await fbUser.getIdToken();
        const me = await api.getMe(idToken);
        setToken(idToken);
        setUser(me.user);
      } catch (err) {
        setLoginError(err.message || t('errServerAuth'));
        setToken('');
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [health.loading, health.demoMode, t]);

  const fetchMembers = useCallback(
    async (authToken) => {
      if (!authToken) return;
      setMembersLoading(true);
      try {
        const res = await api.listMembers(authToken);
        setMembers(res.members || []);
      } catch (err) {
        showNotice('error', err.message || t('errFetchMembers'));
      } finally {
        setMembersLoading(false);
      }
    },
    [showNotice, t]
  );

  const fetchUsers = useCallback(
    async (authToken) => {
      if (!authToken) return;
      setUsersLoading(true);
      try {
        const res = await api.listUsers(authToken);
        setUsers(res.users || []);
      } catch (err) {
        showNotice('error', err.message || t('errFetchUsers'));
      } finally {
        setUsersLoading(false);
      }
    },
    [showNotice, t]
  );

  const fetchColumns = useCallback(
    async (authToken) => {
      if (!authToken) return;
      try {
        const res = await api.listColumns(authToken);
        setColumns(res.columns || []);
      } catch (err) {
        showNotice('error', err.message || t('errFetchMembers'));
      }
    },
    [showNotice, t]
  );

  const fetchPublicHome = useCallback(async () => {
    setMembersLoading(true);
    try {
      const res = await api.listPublicHome();
      setMembers(res.members || []);
      setColumns(res.columns || []);
    } catch (err) {
      showNotice('error', err.message || t('errFetchMembers'));
    } finally {
      setMembersLoading(false);
    }
  }, [showNotice, t]);

  useEffect(() => {
    if (!health.loading && !authLoading && !user) fetchPublicHome();
  }, [health.loading, authLoading, user, fetchPublicHome]);

  useEffect(() => {
    if (token && user) {
      fetchMembers(token);
      fetchColumns(token);
      if (user.role === 'admin') {
        fetchUsers(token);
      }
    }
  }, [token, user, fetchMembers, fetchColumns, fetchUsers]);

  const getFreshToken = async () => {
    if (health.demoMode) return token;
    const fbAuth = getFirebaseClientAuth();
    if (fbAuth?.currentUser) {
      return fbAuth.currentUser.getIdToken();
    }
    return token;
  };

  const handleLogin = async (email, password) => {
    setLoginError('');
    setLoginLoading(true);
    try {
      if (health.demoMode) {
        const session = await api.demoLogin(email, password);
        sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
        setToken(session.token);
        setUser(session.user);
        setLoginPageOpen(false);
      } else {
        const fbAuth = getFirebaseClientAuth();
        if (!fbAuth) {
          throw new Error(t('firebaseClientMissing'));
        }
        const cred = await signInWithEmailAndPassword(fbAuth, email, password);
        const idToken = await cred.user.getIdToken();
        const me = await api.getMe(idToken);
        setToken(idToken);
        setUser(me.user);
        setLoginPageOpen(false);
      }
    } catch (err) {
      setLoginError(translateFirebaseError(err, t));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    if (health.demoMode) {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
    } else {
      const fbAuth = getFirebaseClientAuth();
      if (fbAuth) await signOut(fbAuth);
    }
    setToken('');
    setUser(null);
    setMembers([]);
    setUsers([]);
    setColumns([]);
    setActiveTab('members');
  };

  const handleSaveMember = async (formData, editId) => {
    setSavingMember(true);
    try {
      const activeToken = await getFreshToken();
      if (editId) {
        const res = await api.updateMember(activeToken, editId, formData);
        setMembers((prev) =>
          prev.map((m) => (m.id === editId ? res.member : m))
        );
        showNotice('success', t('noticeUpdated'));
      } else {
        const res = await api.createMember(activeToken, formData);
        setMembers((prev) => [res.member, ...prev]);
        showNotice('success', t('noticeCreated'));
      }
      setFormOpen(false);
      setEditingMember(null);
    } finally {
      setSavingMember(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const activeToken = await getFreshToken();
      await api.deleteMember(activeToken, deleteTarget.id);
      setMembers((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setDeleteTarget(null);
      showNotice('success', t('noticeDeleted'));
    } catch (err) {
      showNotice('error', err.message || t('errDeleteMember'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateUser = async (payload) => {
    const activeToken = await getFreshToken();
    const res = await api.createUser(activeToken, payload);
    setUsers((prev) => [res.user, ...prev]);
  };

  const handleToggleRole = async (uid, newRole) => {
    try {
      const activeToken = await getFreshToken();
      const res = await api.updateUserRole(activeToken, uid, newRole);
      setUsers((prev) => prev.map((u) => (u.uid === uid ? res.user : u)));
      showNotice('success', t('noticeRoleUpdated'));
    } catch (err) {
      showNotice('error', err.message || t('errRoleChange'));
    }
  };

  const handleResetUserPassword = async (uid, password) => {
    const activeToken = await getFreshToken();
    await api.resetUserPassword(activeToken, uid, password);
    showNotice('success', t('noticePasswordUpdated'));
  };

  const handleCreateColumn = async (payload) => {
    const activeToken = await getFreshToken();
    const res = await api.createColumn(activeToken, payload);
    setColumns((prev) => [...prev, res.column]);
  };

  const handleUpdateColumn = async (id, payload) => {
    const activeToken = await getFreshToken();
    const res = await api.updateColumn(activeToken, id, payload);
    setColumns((prev) => prev.map((c) => (c.id === id ? res.column : c)));
  };

  const handleDeleteColumn = async (id) => {
    const activeToken = await getFreshToken();
    await api.deleteColumn(activeToken, id);
    setColumns((prev) => prev.filter((c) => c.id !== id));
  };

  const handleRestoreDefaultColumns = async () => {
    const activeToken = await getFreshToken();
    const res = await api.restoreDefaultColumns(activeToken);
    setColumns(res.columns || []);
  };

  const activeColIds = useMemo(
    () => new Set(columns.map((c) => c.id)),
    [columns]
  );

  const uniqueNagars = useMemo(() => {
    const set = new Set(members.map((m) => m.nagar).filter(Boolean));
    return Array.from(set).sort();
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (activeColIds.has('vargShikshit') && filterVarg && m.vargShikshit !== filterVarg) {
        return false;
      }
      if (activeColIds.has('ganvesh') && filterGanvesh && m.ganvesh !== filterGanvesh) {
        return false;
      }
      if (activeColIds.has('bloodGroup') && filterBlood && m.bloodGroup !== filterBlood) {
        return false;
      }
      if (activeColIds.has('nagar') && filterNagar && m.nagar !== filterNagar) {
        return false;
      }
      if (!q) return true;
      const hay = columns
        .map((col) => {
          const val = col.isBuiltin ? m[col.id] : m.customFields?.[col.id];
          return Array.isArray(val) ? val.join(' ') : String(val ?? '');
        })
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [
    members,
    columns,
    activeColIds,
    searchQuery,
    filterVarg,
    filterGanvesh,
    filterBlood,
    filterNagar
  ]);

  const stats = useMemo(() => {
    const purnaGanvesh = members.filter((m) => m.ganvesh === 'પૂર્ણ').length;
    const shikshit = members.filter(
      (m) => m.vargShikshit && m.vargShikshit !== 'કોઈ વર્ગ નથી થયો'
    ).length;
    return {
      total: members.length,
      purnaGanvesh,
      shikshit,
      nagars: uniqueNagars.length
    };
  }, [members, uniqueNagars]);

  const exportCsv = () => {
    const headers = columns.map((col) =>
      lang === 'en' ? col.labelEn || col.labelGu : col.labelGu
    );
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredMembers.map((m) =>
      columns
        .map((col) => {
          const val = col.isBuiltin ? m[col.id] : m.customFields?.[col.id];
          if (Array.isArray(val)) return val.join(', ');
          if (col.id === 'vargShikshit') return getOptionLabel(val, lang, 'varg');
          if (col.id === 'ganvesh') return getOptionLabel(val, lang, 'ganvesh');
          if (col.id === 'bloodGroup') return getOptionLabel(val, lang, 'blood');
          if (col.type === 'date' && val) return formatGujaratiDate(String(val));
          return val ?? '';
        })
        .map(escapeCell)
        .join(',')
    );
    const csvContent =
      '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `karyakarta-mahiti-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportExcel = async () => {
    const XLSX = await import('xlsx');
    const headers = columns.map((col) =>
      lang === 'en' ? col.labelEn || col.labelGu : col.labelGu
    );
    const rows = filteredMembers.map((m) =>
      columns.map((col) => {
        const val = col.isBuiltin ? m[col.id] : m.customFields?.[col.id];
        if (Array.isArray(val)) return val.join(', ');
        if (col.id === 'vargShikshit') return getOptionLabel(val, lang, 'varg');
        if (col.id === 'ganvesh') return getOptionLabel(val, lang, 'ganvesh');
        if (col.id === 'bloodGroup') return getOptionLabel(val, lang, 'blood');
        if (col.type === 'date' && val) return formatGujaratiDate(String(val));
        return val ?? '';
      })
    );
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = headers.map((header, index) => {
      const contentWidth = rows.reduce(
        (width, row) => Math.max(width, String(row[index] ?? '').length),
        String(header ?? '').length
      );
      return { wch: Math.min(36, Math.max(12, contentWidth + 2)) };
    });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Karyakarta');
    XLSX.writeFile(
      workbook,
      `karyakarta-mahiti-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  if (health.loading || authLoading) {
    return (
      <div className="login-page">
        <div className="panel" style={{ padding: '28px 36px', textAlign: 'center' }}>
          {t('loading')}
        </div>
      </div>
    );
  }

  if (!user && loginPageOpen) {
    return (
      <LoginForm
        lang={lang}
        onLangChange={handleLangChange}
        onLogin={handleLogin}
        demoMode={health.demoMode}
        firebaseReady={isClientFirebaseConfigured}
        loading={loginLoading}
        error={loginError}
        onCancel={() => setLoginPageOpen(false)}
      />
    );
  }

  return (
    <div className="app-shell">
      {health.demoMode && (
        <div className="demo-banner">
          <strong>{t('demoBannerStrong')}</strong> {t('demoBannerBody')}
        </div>
      )}

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">ॐ</div>
            <div>
              <h1 className="brand-title">स्वयंसेवक</h1>
              <p className="brand-subtitle">अकोटा भाग</p>
            </div>
          </div>

          <div className="topbar-actions">
            <LanguageToggle lang={lang} onChange={handleLangChange} />

            {user ? (
              <>
                <div className="user-pill">
                  <span>{user.name || user.email}</span>
                  <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-user'}`}>
                    {isAdmin ? <ShieldCheck size={13} /> : <UserIcon size={13} />}
                    {isAdmin ? t('roleAdmin') : t('roleUser')}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  {t('logout')}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setLoginPageOpen(true)}
              >
                <UserIcon size={15} />
                {t('loginBtn')}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-container">
        {notice.text && (
          <div
            className={`alert ${
              notice.type === 'error' ? 'alert-error' : 'alert-success'
            }`}
          >
            {notice.text}
          </div>
        )}

        {isAdmin && (
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'members' ? 'active' : ''}`}
              onClick={() => setActiveTab('members')}
            >
              <Database size={16} />
              {t('tabMembers')}
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              <Settings size={16} />
              {t('tabUsers')}
            </button>
          </div>
        )}

        {activeTab === 'users' && isAdmin ? (
          <UserManagementPanel
            lang={lang}
            users={users}
            currentUserId={user.uid}
            onCreateUser={handleCreateUser}
            onToggleRole={handleToggleRole}
            onResetUserPassword={handleResetUserPassword}
            loading={usersLoading}
            columns={columns}
            onCreateColumn={handleCreateColumn}
            onUpdateColumn={handleUpdateColumn}
            onDeleteColumn={handleDeleteColumn}
            onRestoreDefaults={handleRestoreDefaultColumns}
          />
        ) : (
          <>
            <section className="stats-grid">
              <div className="stat-card">
                <div>
                  <p className="stat-label">{t('statTotal')}</p>
                  <p className="stat-value">{stats.total}</p>
                </div>
                <div className="stat-icon">
                  <Users size={22} />
                </div>
              </div>

              <div className="stat-card">
                <div>
                  <p className="stat-label">{t('statNagars')}</p>
                  <p className="stat-value">{stats.nagars}</p>
                </div>
                <div
                  className="stat-icon"
                  style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}
                >
                  <MapPin size={22} />
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="toolbar">
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
                    {t('memberListTitle')} ({filteredMembers.length})
                  </h2>
                  <p
                    style={{
                      margin: '2px 0 0',
                      fontSize: '0.82rem',
                      color: 'var(--text-muted)'
                    }}
                  >
                    {user
                      ? isAdmin ? t('adminPermHint') : t('userPermHint')
                      : t('publicPermHint')}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => (user ? fetchMembers(token) : fetchPublicHome())}
                    disabled={membersLoading}
                  >
                    <RefreshCw size={15} />
                    {t('refresh')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={exportCsv}
                    disabled={!filteredMembers.length}
                  >
                    <Download size={15} />
                    {t('exportCsv')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={exportExcel}
                    disabled={!filteredMembers.length}
                  >
                    <Download size={15} />
                    {t('exportExcel')}
                  </button>
                  {user && <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setEditingMember(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus size={16} />
                    {t('addMemberBtn')}
                  </button>}
                </div>
              </div>

              <div className="filters-grid" style={{ marginBottom: 14 }}>
                <div style={{ position: 'relative' }}>
                  <Search
                    size={16}
                    color="#6b7280"
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: '50%',
                      transform: 'translateY(-50%)'
                    }}
                  />
                  <input
                    type="text"
                    className="input"
                    style={{ paddingLeft: 34 }}
                    placeholder={t('searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {activeColIds.has('vargShikshit') && (
                  <select
                    className="select"
                    value={filterVarg}
                    onChange={(e) => setFilterVarg(e.target.value)}
                  >
                    <option value="">{t('allVarg')}</option>
                    {VARG_SHIKSHIT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {getOptionLabel(opt, lang, 'varg')}
                      </option>
                    ))}
                  </select>
                )}

                {activeColIds.has('ganvesh') && (
                  <select
                    className="select"
                    value={filterGanvesh}
                    onChange={(e) => setFilterGanvesh(e.target.value)}
                  >
                    <option value="">{t('allGanvesh')}</option>
                    {GANVESH_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {getOptionLabel(opt, lang, 'ganvesh')}
                      </option>
                    ))}
                  </select>
                )}

                {activeColIds.has('bloodGroup') && (
                  <select
                    className="select"
                    value={filterBlood}
                    onChange={(e) => setFilterBlood(e.target.value)}
                  >
                    <option value="">{t('allBlood')}</option>
                    {BLOOD_GROUP_OPTIONS.map((bg) => (
                      <option key={bg} value={bg}>
                        {getOptionLabel(bg, lang, 'blood')}
                      </option>
                    ))}
                  </select>
                )}

                {activeColIds.has('nagar') && (
                  <select
                    className="select"
                    value={filterNagar}
                    onChange={(e) => setFilterNagar(e.target.value)}
                  >
                    <option value="">{t('allNagar')}</option>
                    {uniqueNagars.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <MemberTable
                lang={lang}
                members={filteredMembers}
                columns={columns}
                canEdit={Boolean(user)}
                isAdmin={isAdmin}
                loading={membersLoading}
                onEdit={(member) => {
                  setEditingMember(member);
                  setFormOpen(true);
                }}
                onDeleteRequest={(member) => setDeleteTarget(member)}
              />
            </section>
          </>
        )}
      </main>

      <MemberFormModal
        lang={lang}
        isOpen={formOpen}
        initialData={editingMember}
        columns={columns}
        onClose={() => {
          setFormOpen(false);
          setEditingMember(null);
        }}
        onSave={handleSaveMember}
        saving={savingMember}
      />

      {deleteTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 className="modal-title">{t('deleteConfirmTitle')}</h2>
            </div>
            <div className="modal-body">
              <p style={{ margin: 0 }}>
                {t('deleteConfirmTextBefore')}
                <strong>{deleteTarget.name}</strong>
                {t('deleteConfirmTextAfter')}
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                {t('cancelBtn')}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                <Trash2 size={15} />
                {deleting ? t('deletingBtn') : t('confirmDeleteBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
