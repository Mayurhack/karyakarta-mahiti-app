export const CUSTOM_COLUMN_TYPES = [
  'text',
  'number',
  'date',
  'textarea',
  'dropdown',
  'radio',
  'checkbox'
];

export const TYPES_WITH_OPTIONS = ['dropdown', 'radio', 'checkbox'];

export function validateAndNormalizeColumn(body = {}) {
  const errors = {};
  const labelGu = typeof body.labelGu === 'string' ? body.labelGu.trim() : '';
  const labelEn = typeof body.labelEn === 'string' ? body.labelEn.trim() : '';
  const type = typeof body.type === 'string' ? body.type.trim().toLowerCase() : 'text';
  const required = Boolean(body.required);

  let options = [];
  if (Array.isArray(body.options)) {
    options = body.options
      .map((o) => (typeof o === 'string' ? o.trim() : ''))
      .filter(Boolean);
  } else if (typeof body.options === 'string') {
    options = body.options
      .split(/[\n,]/)
      .map((o) => o.trim())
      .filter(Boolean);
  }
  options = Array.from(new Set(options));

  if (!labelGu && !labelEn) {
    errors.labelGu = 'કોલમનું નામ (ગુજરાતી અથવા અંગ્રેજી) લખવું ફરજિયાત છે.';
  }

  if (!CUSTOM_COLUMN_TYPES.includes(type)) {
    errors.type = 'માન્ય ઇનપુટ પ્રકાર પસંદ કરો.';
  }

  if (TYPES_WITH_OPTIONS.includes(type) && options.length === 0) {
    errors.options = 'Dropdown / Radio / Checkbox માટે ઓછામાં ઓછો એક વિકલ્પ ઉમેરો.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      labelGu: labelGu || labelEn,
      labelEn: labelEn || labelGu,
      type,
      required,
      options: TYPES_WITH_OPTIONS.includes(type) ? options : []
    }
  };
}
