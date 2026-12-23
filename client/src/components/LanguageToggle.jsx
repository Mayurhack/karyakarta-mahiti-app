import React from 'react';
import { Languages } from 'lucide-react';

export default function LanguageToggle({ lang, onChange }) {
  return (
    <div
      className="lang-toggle"
      role="group"
      aria-label="Language switcher"
    >
      <Languages size={14} color="var(--text-muted)" style={{ marginLeft: 4 }} />
      <button
        type="button"
        className={`lang-btn ${lang === 'gu' ? 'active' : ''}`}
        onClick={() => onChange('gu')}
      >
        ગુજરાતી
      </button>
      <button
        type="button"
        className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
        onClick={() => onChange('en')}
      >
        English
      </button>
    </div>
  );
}
