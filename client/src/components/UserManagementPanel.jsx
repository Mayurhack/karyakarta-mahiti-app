import React, { useState } from 'react';
import {
  UserPlus,
  ShieldCheck,
  User,
  Columns,
  Plus,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  KeyRound
} from 'lucide-react';
import { getTranslator } from '../constants/i18n.js';

const TYPES_WITH_OPTIONS = ['dropdown', 'radio', 'checkbox'];

export default function UserManagementPanel({
  lang,
  users,
  currentUserId,
  onCreateUser,
  onToggleRole,
  onResetUserPassword,
  loading,
  columns = [],
  onCreateColumn,
  onUpdateColumn,
  onDeleteColumn,
  onRestoreDefaults
}) {
  const t = getTranslator(lang);

  // User form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  // Column builder state
  const [editingColId, setEditingColId] = useState(null);
  const [colLabelGu, setColLabelGu] = useState('');
  const [colLabelEn, setColLabelEn] = useState('');
  const [colType, setColType] = useState('text');
  const [colRequired, setColRequired] = useState(false);
  const [colOptionsText, setColOptionsText] = useState('');
  const [colSubmitting, setColSubmitting] = useState(false);
  const [colError, setColError] = useState('');
  const [colSuccess, setColSuccess] = useState('');

  const needsOptions = TYPES_WITH_OPTIONS.includes(colType);

  const getTypeLabel = (type) => {
    const map = {
      text: t('colTypeText'),
      number: t('colTypeNumber'),
      date: t('colTypeDate'),
      textarea: t('colTypeTextarea'),
      dropdown: t('colTypeDropdown'),
      radio: t('colTypeRadio'),
      checkbox: t('colTypeCheckbox')
    };
    return map[type] || type;
  };

  const resetColForm = () => {
    setEditingColId(null);
    setColLabelGu('');
    setColLabelEn('');
    setColType('text');
    setColRequired(false);
    setColOptionsText('');
    setColError('');
  };

  const startEditCol = (col) => {
    setEditingColId(col.id);
    setColLabelGu(col.labelGu || '');
    setColLabelEn(col.labelEn || '');
    setColType(col.type || 'text');
    setColRequired(Boolean(col.required));
    setColOptionsText(Array.isArray(col.options) ? col.options.join(', ') : '');
    setColError('');
    setColSuccess('');
  };

  const handleSubmitUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 6) {
      setError(t('errPassLength'));
      return;
    }

    setSubmitting(true);
    try {
      await onCreateUser({ name, email, password, role });
      setName('');
      setEmail('');
      setPassword('');
      setRole('user');
      setSuccess(t('noticeUserCreated'));
    } catch (err) {
      setError(err.message || t('errCreateUser'));
    } finally {
      setSubmitting(false);
    }
  };

  const closePasswordDialog = () => {
    if (passwordSubmitting) return;
    setPasswordTarget(null);
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordError('');
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword.length < 6) {
      setPasswordError(t('errPassLength'));
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError(t('errPasswordMismatch'));
      return;
    }

    setPasswordSubmitting(true);
    try {
      await onResetUserPassword(passwordTarget.uid, newPassword);
      setPasswordTarget(null);
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setPasswordError(err.message || t('errPasswordUpdate'));
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const handleSubmitColumn = async (e) => {
    e.preventDefault();
    setColError('');
    setColSuccess('');

    if (!colLabelGu.trim() && !colLabelEn.trim()) {
      setColError(t('errColLabelReq'));
      return;
    }

    const parsedOptions = colOptionsText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (needsOptions && parsedOptions.length === 0) {
      setColError(t('errColOptionsReq'));
      return;
    }

    setColSubmitting(true);
    try {
      const payload = {
        labelGu: colLabelGu.trim() || colLabelEn.trim(),
        labelEn: colLabelEn.trim() || colLabelGu.trim(),
        type: colType,
        required: colRequired,
        options: needsOptions ? parsedOptions : []
      };

      if (editingColId) {
        await onUpdateColumn(editingColId, payload);
        setColSuccess(t('noticeColUpdated'));
      } else {
        await onCreateColumn(payload);
        setColSuccess(t('noticeColCreated'));
      }
      resetColForm();
    } catch (err) {
      setColError(err.message || t('errSaveMember'));
    } finally {
      setColSubmitting(false);
    }
  };

  const handleDeleteCol = async (col) => {
    if (!window.confirm(t('confirmDeleteCol'))) return;
    setColError('');
    setColSuccess('');
    try {
      await onDeleteColumn(col.id);
      if (editingColId === col.id) resetColForm();
      setColSuccess(t('noticeColDeleted'));
    } catch (err) {
      setColError(err.message || t('errDeleteMember'));
    }
  };

  const handleRestoreDefaults = async () => {
    setColError('');
    setColSuccess('');
    try {
      await onRestoreDefaults();
      setColSuccess(t('noticeColsRestored'));
    } catch (err) {
      setColError(err.message || t('errSaveMember'));
    }
  };

  const builtinCount = columns.filter((c) => c.isBuiltin).length;

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {/* Columns Management Section */}
      <div className="panel">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 4
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Columns size={19} color="var(--primary)" />
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>{t('customColsHeading')}</h3>
          </div>

          {builtinCount < 12 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleRestoreDefaults}
            >
              <RotateCcw size={14} />
              {t('restoreDefaultsBtn')}
            </button>
          )}
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          {t('customColsSub')}
        </p>

        {colError && <div className="alert alert-error">{colError}</div>}
        {colSuccess && <div className="alert alert-success">{colSuccess}</div>}

        <form onSubmit={handleSubmitColumn}>
          <div className="form-grid">
            <div>
              <label className="field-label">{t('colLabelGu')}</label>
              <input
                type="text"
                className="input"
                placeholder={t('colLabelGuPh')}
                value={colLabelGu}
                onChange={(e) => setColLabelGu(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">{t('colLabelEn')}</label>
              <input
                type="text"
                className="input"
                placeholder={t('colLabelEnPh')}
                value={colLabelEn}
                onChange={(e) => setColLabelEn(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">{t('colTypeLabel')}</label>
              <select
                className="select"
                value={colType}
                onChange={(e) => setColType(e.target.value)}
              >
                <option value="text">{t('colTypeText')}</option>
                <option value="number">{t('colTypeNumber')}</option>
                <option value="date">{t('colTypeDate')}</option>
                <option value="textarea">{t('colTypeTextarea')}</option>
                <option value="dropdown">{t('colTypeDropdown')}</option>
                <option value="radio">{t('colTypeRadio')}</option>
                <option value="checkbox">{t('colTypeCheckbox')}</option>
              </select>
            </div>

            <div>
              <label className="field-label">{t('colRequiredLabel')}</label>
              <select
                className="select"
                value={colRequired ? 'true' : 'false'}
                onChange={(e) => setColRequired(e.target.value === 'true')}
              >
                <option value="false">{t('colOptional')}</option>
                <option value="true">{t('colMandatory')}</option>
              </select>
            </div>

            {needsOptions && (
              <div className="form-full">
                <label className="field-label">{t('colOptionsLabel')}</label>
                <input
                  type="text"
                  className="input"
                  placeholder={t('colOptionsPh')}
                  value={colOptionsText}
                  onChange={(e) => setColOptionsText(e.target.value)}
                />
              </div>
            )}
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary" disabled={colSubmitting}>
              <Plus size={16} />
              {colSubmitting
                ? t('addingColumnBtn')
                : editingColId
                  ? t('updateColumnBtn')
                  : t('addColumnBtn')}
            </button>
            {editingColId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetColForm}
              >
                <X size={15} />
                {t('cancelEditColBtn')}
              </button>
            )}
          </div>
        </form>

        <div style={{ marginTop: 18 }}>
          <h4 style={{ margin: '0 0 10px', fontSize: '0.96rem' }}>
            {t('existingColsHeading')} ({columns.length})
          </h4>
          {!columns.length ? (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              {t('noCustomCols')}
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 740 }}>
                <thead>
                  <tr>
                    <th>{t('colColName')}</th>
                    <th>{t('colColType')}</th>
                    <th>{t('colColRule')}</th>
                    <th>{t('colColOptions')}</th>
                    <th>{t('colColActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {columns.map((col) => (
                    <tr key={col.id}>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span>{col.labelGu}</span>
                          <span
                            className={`badge ${
                              col.isBuiltin ? 'badge-warning' : 'badge-admin'
                            }`}
                          >
                            {col.isBuiltin ? t('badgeDefaultCol') : t('badgeCustomCol')}
                          </span>
                        </div>
                        {col.labelEn && col.labelEn !== col.labelGu && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {col.labelEn}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-user">{getTypeLabel(col.type)}</span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            col.required ? 'badge-admin' : 'badge-success'
                          }`}
                        >
                          {col.required ? t('colMandatory') : t('colOptional')}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)', maxWidth: 240 }}>
                        {Array.isArray(col.options) && col.options.length > 0
                          ? col.options.join(', ')
                          : '-'}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => startEditCol(col)}
                          >
                            <Pencil size={14} />
                            {t('editBtn')}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteCol(col)}
                          >
                            <Trash2 size={14} />
                            {t('removeBtn')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create User Section */}
      <div className="panel">
        <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>
          {t('createUserHeading')}
        </h3>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmitUser}>
          <div className="form-grid">
            <div>
              <label className="field-label">{t('userNameLabel')}</label>
              <input
                type="text"
                className="input"
                placeholder={t('userNamePh')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label">{t('userEmailLabel')}</label>
              <input
                type="email"
                className="input"
                placeholder={t('userEmailPh')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label">{t('userPassLabel')}</label>
              <input
                type="password"
                className="input"
                placeholder={t('userPassPh')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label">{t('userRoleLabel')}</label>
              <select
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="user">{t('roleOptionUser')}</option>
                <option value="admin">{t('roleOptionAdmin')}</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <UserPlus size={16} />
              {submitting ? t('creatingUserBtn') : t('createUserBtn')}
            </button>
          </div>
        </form>
      </div>

      {/* Registered Users Table */}
      <div className="panel">
        <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>
          {t('registeredUsersHeading')} ({users.length})
        </h3>
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>{t('loadingUsers')}</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table" style={{ minWidth: 820 }}>
              <thead>
                <tr>
                  <th>{t('userColName')}</th>
                  <th>{t('userColEmail')}</th>
                  <th>{t('userColRole')}</th>
                  <th>{t('userColPerms')}</th>
                  <th>{t('userColChangeRole')}</th>
                  <th>{t('userColPassword')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.uid === currentUserId;
                  const isAdmin = u.role === 'admin';
                  return (
                    <tr key={u.uid}>
                      <td style={{ fontWeight: 600 }}>{u.name || '-'}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-user'}`}>
                          {isAdmin ? <ShieldCheck size={13} /> : <User size={13} />}
                          {isAdmin ? t('roleAdmin') : t('roleUser')}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {isAdmin ? t('adminPermsShort') : t('userPermsShort')}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isSelf}
                          onClick={() => onToggleRole(u.uid, isAdmin ? 'user' : 'admin')}
                          title={isSelf ? t('selfTooltip') : ''}
                        >
                          {isSelf
                            ? t('selfBadge')
                            : isAdmin
                              ? t('makeUserBtn')
                              : t('makeAdminBtn')}
                        </button>
                      </td>
                      <td>
                        {!isAdmin && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setPasswordTarget(u);
                              setPasswordError('');
                            }}
                          >
                            <KeyRound size={14} />
                            {t('changePasswordBtn')}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {passwordTarget && (
        <div className="modal-backdrop" onMouseDown={closePasswordDialog}>
          <div
            className="modal-card"
            style={{ maxWidth: 460 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-user-password-title"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3 className="modal-title" id="reset-user-password-title">
                {t('resetPasswordHeading')}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={closePasswordDialog} aria-label={t('closeBtn')}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleResetPassword}>
              <div className="modal-body">
                <p style={{ marginTop: 0, color: 'var(--text-muted)' }}>
                  {t('resetPasswordFor')} {passwordTarget.name || passwordTarget.email}.
                  {' '}{t('resetPasswordSessionNote')}
                </p>
                <label className="field-label" htmlFor="new-user-password">{t('newPasswordLabel')}</label>
                <input
                  id="new-user-password"
                  type="password"
                  className="input"
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <label className="field-label" htmlFor="confirm-user-password" style={{ marginTop: 12 }}>
                  {t('confirmPasswordLabel')}
                </label>
                <input
                  id="confirm-user-password"
                  type="password"
                  className="input"
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  required
                />
                {passwordError && <div className="alert alert-error" style={{ marginTop: 12 }}>{passwordError}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closePasswordDialog} disabled={passwordSubmitting}>
                  {t('cancelBtn')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={passwordSubmitting}>
                  <KeyRound size={15} />
                  {passwordSubmitting ? t('savingPasswordBtn') : t('savePasswordBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
