import React, { useEffect, useState } from 'react';
import { X, Save } from 'lucide-react';
import { getTranslator, getOptionLabel } from '../constants/i18n.js';

function getColLabel(col, lang) {
  return lang === 'en' ? col.labelEn || col.labelGu : col.labelGu || col.labelEn;
}

function getOptionCategory(colId) {
  if (colId === 'vargShikshit') return 'varg';
  if (colId === 'ganvesh') return 'ganvesh';
  if (colId === 'bloodGroup') return 'blood';
  return null;
}

export default function MemberFormModal({
  lang,
  isOpen,
  initialData,
  columns = [],
  onClose,
  onSave,
  saving
}) {
  const t = getTranslator(lang);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const isEditMode = Boolean(initialData?.id);

  useEffect(() => {
    if (isOpen) {
      const next = {};
      const existingCustom = initialData?.customFields || {};

      for (const col of columns) {
        const raw = col.isBuiltin ? initialData?.[col.id] : existingCustom[col.id];
        if (col.type === 'checkbox') {
          next[col.id] = Array.isArray(raw) ? raw : [];
        } else if (raw != null && raw !== '') {
          next[col.id] = String(raw);
        } else if (
          !initialData &&
          col.isBuiltin &&
          col.type === 'dropdown' &&
          Array.isArray(col.options) &&
          col.options.length > 0
        ) {
          if (col.id === 'ganvesh') next[col.id] = col.options[1] || col.options[0];
          else if (col.id === 'bloodGroup') next[col.id] = 'માહિતી નથી';
          else next[col.id] = col.options[0];
        } else {
          next[col.id] = '';
        }
      }

      setValues(next);
      setErrors({});
      setSubmitError('');
    }
  }, [isOpen, initialData, columns]);

  if (!isOpen) return null;

  const updateValue = (col, val) => {
    setValues((prev) => ({ ...prev, [col.id]: val }));
    const errKey = col.isBuiltin ? col.id : `custom_${col.id}`;
    if (errors[errKey]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[errKey];
        return copy;
      });
    }
  };

  const toggleCheckboxOption = (col, option) => {
    const current = Array.isArray(values[col.id]) ? values[col.id] : [];
    const next = current.includes(option)
      ? current.filter((o) => o !== option)
      : [...current, option];
    updateValue(col, next);
  };

  const validateClient = () => {
    const nextErrors = {};
    for (const col of columns) {
      const errKey = col.isBuiltin ? col.id : `custom_${col.id}`;
      const val = values[col.id];

      if (col.type === 'checkbox') {
        if (col.required && (!Array.isArray(val) || val.length === 0)) {
          nextErrors[errKey] = `${getColLabel(col, lang)} ${t('customRequiredSuffix')}`;
        }
        continue;
      }

      const str = val == null ? '' : String(val).trim();
      if (col.required && !str) {
        nextErrors[errKey] = `${getColLabel(col, lang)} ${t('customRequiredSuffix')}`;
        continue;
      }

      if (str && col.id === 'phone') {
        const digits = str.replace(/[\s\-+()]/g, '');
        if (!/^\d{10,13}$/.test(digits)) {
          nextErrors[errKey] = t('valPhoneInvalid');
        }
      }
    }
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    const payload = { customFields: {} };
    for (const col of columns) {
      if (col.isBuiltin) {
        payload[col.id] = values[col.id];
      } else {
        payload.customFields[col.id] = values[col.id];
      }
    }

    try {
      await onSave(payload, initialData?.id || null);
    } catch (err) {
      if (err.fields) {
        setErrors(err.fields);
      }
      setSubmitError(err.message || t('errSaveMember'));
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">
            {isEditMode ? t('modalEditTitle') : t('modalAddTitle')}
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label={t('closeLabel')}
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        >
          <div className="modal-body">
            {submitError && <div className="alert alert-error">{submitError}</div>}

            <div className="form-grid">
              {columns.map((col) => {
                const errKey = col.isBuiltin ? col.id : `custom_${col.id}`;
                const val = values[col.id];
                const labelText = `${getColLabel(col, lang)}${col.required ? ' *' : ''}`;
                const cat = getOptionCategory(col.id);
                const isWide =
                  col.type === 'textarea' ||
                  col.type === 'radio' ||
                  col.type === 'checkbox';

                return (
                  <div key={col.id} className={isWide ? 'form-full' : ''}>
                    <label className="field-label">{labelText}</label>

                    {col.type === 'textarea' && (
                      <textarea
                        rows={2}
                        className={`textarea ${errors[errKey] ? 'input-error' : ''}`}
                        value={val || ''}
                        onChange={(e) => updateValue(col, e.target.value)}
                      />
                    )}

                    {(col.type === 'text' ||
                      col.type === 'number' ||
                      col.type === 'date') && (
                      <input
                        type={col.id === 'phone' ? 'tel' : col.type}
                        className={`input ${errors[errKey] ? 'input-error' : ''}`}
                        value={val || ''}
                        onChange={(e) => updateValue(col, e.target.value)}
                      />
                    )}

                    {col.type === 'dropdown' && (
                      <select
                        className={`select ${errors[errKey] ? 'input-error' : ''}`}
                        value={val || ''}
                        onChange={(e) => updateValue(col, e.target.value)}
                      >
                        <option value="">{t('selectOptionPlaceholder')}</option>
                        {(col.options || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {cat ? getOptionLabel(opt, lang, cat) : opt}
                          </option>
                        ))}
                      </select>
                    )}

                    {col.type === 'radio' && (
                      <div className="choice-group">
                        {(col.options || []).map((opt) => (
                          <label key={opt} className="choice-pill">
                            <input
                              type="radio"
                              name={`field_radio_${col.id}`}
                              value={opt}
                              checked={val === opt}
                              onChange={() => updateValue(col, opt)}
                            />
                            <span>{cat ? getOptionLabel(opt, lang, cat) : opt}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {col.type === 'checkbox' && (
                      <div className="choice-group">
                        {(col.options || []).map((opt) => {
                          const checked = Array.isArray(val) && val.includes(opt);
                          return (
                            <label key={opt} className="choice-pill">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCheckboxOption(col, opt)}
                              />
                              <span>{cat ? getOptionLabel(opt, lang, cat) : opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {errors[errKey] && (
                      <p className="field-error">{errors[errKey]}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              {t('cancelBtn')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving
                ? t('savingBtn')
                : isEditMode
                  ? t('updateBtn')
                  : t('saveBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
