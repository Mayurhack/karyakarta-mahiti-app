import React from 'react';
import { Pencil, Trash2, Phone, MapPin } from 'lucide-react';
import { formatGujaratiDate } from '../constants/gujarati.js';
import { getTranslator, getOptionLabel } from '../constants/i18n.js';

function renderCellValue(col, member, lang) {
  const raw = col.isBuiltin ? member[col.id] : member.customFields?.[col.id];

  if (Array.isArray(raw)) {
    return raw.length ? raw.join(', ') : '-';
  }

  const val = raw == null ? '' : String(raw);
  if (!val) return '-';

  if (col.id === 'name') {
    return <span style={{ fontWeight: 600 }}>{val}</span>;
  }

  if (col.id === 'phone') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
        <Phone size={13} color="#6b7280" />
        {val}
      </span>
    );
  }

  if (col.id === 'address') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 5, minWidth: 160 }}>
        <MapPin size={13} color="#6b7280" style={{ marginTop: 3, flexShrink: 0 }} />
        <span>{val}</span>
      </span>
    );
  }

  if (col.id === 'vargShikshit') {
    return (
      <span className="badge badge-user">
        {getOptionLabel(val, lang, 'varg')}
      </span>
    );
  }

  if (col.id === 'ganvesh') {
    return (
      <span
        className={`badge ${val === 'પૂર્ણ' ? 'badge-success' : 'badge-warning'}`}
      >
        {getOptionLabel(val, lang, 'ganvesh')}
      </span>
    );
  }

  if (col.id === 'bloodGroup') {
    return (
      <span className="badge badge-blood">
        {getOptionLabel(val, lang, 'blood')}
      </span>
    );
  }

  if (col.type === 'date') {
    return <span style={{ whiteSpace: 'nowrap' }}>{formatGujaratiDate(val)}</span>;
  }

  return val;
}

export default function MemberTable({
  lang,
  members,
  columns = [],
  isAdmin,
  canEdit = true,
  onEdit,
  onDeleteRequest,
  loading
}) {
  const t = getTranslator(lang);

  if (loading) {
    return <div className="empty-state">{t('loadingMembers')}</div>;
  }

  if (!members.length) {
    return (
      <div className="empty-state">
        <p style={{ margin: '0 0 6px', fontWeight: 600, fontSize: '1rem' }}>
          {t('emptyTitle')}
        </p>
        <p style={{ margin: 0, fontSize: '0.88rem' }}>
          {isAdmin ? t('emptyAdminHint') : t('emptyUserHint')}
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>{t('colIndex')}</th>
            {columns.map((col) => (
              <th key={col.id}>
                {lang === 'en' ? col.labelEn || col.labelGu : col.labelGu}
              </th>
            ))}
            {canEdit && <th>{t('colActions')}</th>}
          </tr>
        </thead>
        <tbody>
          {members.map((m, idx) => (
            <tr key={m.id}>
              <td>{idx + 1}</td>
              {columns.map((col) => (
                <td key={col.id} style={{ minWidth: col.id === 'name' ? 140 : 110 }}>
                  {renderCellValue(col, m, lang)}
                </td>
              ))}
              {canEdit && <td>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEdit(m)}
                    title={t('editTooltip')}
                  >
                    <Pencil size={14} />
                    {t('editBtn')}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onDeleteRequest(m)}
                      title={t('deleteTooltip')}
                    >
                      <Trash2 size={14} />
                      {t('deleteBtn')}
                    </button>
                  )}
                </div>
              </td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
