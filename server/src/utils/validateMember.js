import { DEFAULT_COLUMNS } from '../constants/memberOptions.js';

const VARG_ALIAS_MAP = {
  'koi varg nathi thayo': 'કોઈ વર્ગ નથી થયો',
  'prarambhik varg': 'પ્રારંભિક વર્ગ',
  'prathmik varg': 'પ્રાથમિક વર્ગ',
  'sangh shiksha varg': 'સંઘ શિક્ષા વર્ગ',
  'k.v.v.-1': 'ક.વ.વ.-૧',
  'ક.વ.વ.-1': 'ક.વ.વ.-૧',
  'k.v.v.-2': 'ક.વ.વ.-૨',
  'ક.વ.વ.-2': 'ક.વ.વ.-૨'
};

const GANVESH_ALIAS_MAP = {
  purna: 'પૂર્ણ',
  apurna: 'અપૂર્ણ'
};

const BUILTIN_IDS = new Set(DEFAULT_COLUMNS.map((c) => c.id));

function normalizeBuiltinValue(colId, rawVal) {
  const str = rawVal == null ? '' : String(rawVal).trim();
  if (!str) return '';
  if (colId === 'vargShikshit') {
    return VARG_ALIAS_MAP[str.toLowerCase()] || str;
  }
  if (colId === 'ganvesh') {
    return GANVESH_ALIAS_MAP[str.toLowerCase()] || str;
  }
  return str;
}

export function validateAndNormalizeMember(body = {}, activeColumns = DEFAULT_COLUMNS) {
  const errors = {};
  const data = {
    customFields: {}
  };

  const rawCustom =
    body.customFields && typeof body.customFields === 'object'
      ? body.customFields
      : {};

  for (const col of activeColumns) {
    const isBuiltin = Boolean(col.isBuiltin) || BUILTIN_IDS.has(col.id);
    const rawSource = isBuiltin ? body[col.id] ?? rawCustom[col.id] : rawCustom[col.id];
    const errKey = isBuiltin ? col.id : `custom_${col.id}`;

    if (col.type === 'checkbox') {
      const selected = Array.isArray(rawSource)
        ? rawSource.map((v) => String(v).trim()).filter(Boolean)
        : [];
      const validSelected =
        Array.isArray(col.options) && col.options.length > 0
          ? selected.filter((v) => col.options.includes(v))
          : selected;
      if (col.required && validSelected.length === 0) {
        errors[errKey] = `${col.labelGu} ફરજિયાત છે.`;
      }
      if (isBuiltin) {
        data[col.id] = validSelected;
      } else {
        data.customFields[col.id] = validSelected;
      }
      continue;
    }

    const val = isBuiltin
      ? normalizeBuiltinValue(col.id, rawSource)
      : rawSource == null
        ? ''
        : String(rawSource).trim();

    if (col.required && !val) {
      errors[errKey] = `${col.labelGu} ફરજિયાત છે.`;
    } else if (val) {
      if (col.id === 'phone') {
        const phoneDigits = val.replace(/[\s\-+()]/g, '');
        if (!/^\d{10,13}$/.test(phoneDigits)) {
          errors[errKey] = 'માન્ય ૧૦ અંકનો ફોન નંબર દાખલ કરો.';
        }
      }
      if (
        (col.type === 'dropdown' || col.type === 'radio') &&
        Array.isArray(col.options) &&
        col.options.length > 0 &&
        !col.options.includes(val)
      ) {
        errors[errKey] = `${col.labelGu} માટે માન્ય વિકલ્પ પસંદ કરો.`;
      }
      if (col.type === 'number' && Number.isNaN(Number(val))) {
        errors[errKey] = `${col.labelGu} માન્ય નંબર હોવો જોઈએ.`;
      }
      if (col.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        errors[errKey] = `${col.labelGu} YYYY-MM-DD ફોર્મેટમાં હોવી જોઈએ.`;
      }
    }

    if (isBuiltin) {
      data[col.id] = val;
    } else {
      data.customFields[col.id] = val;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data
  };
}
