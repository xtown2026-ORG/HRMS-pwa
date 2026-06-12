import React, { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';
import { useTheme } from '../hooks/useTheme.jsx';

const ThemeSwitcher = () => {
  const { theme, setTheme, themes, customTheme, setCustomTheme } = useTheme();
  const [customColor, setCustomColor] = useState(customTheme.primary);

  useEffect(() => {
    setCustomColor(customTheme.primary);
  }, [customTheme.primary]);

  return (
    <div className="relative space-y-2">
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[rgb(var(--color-card))] border border-black/5 shadow-sm">
        <Palette className="w-4 h-4 text-[rgb(var(--color-muted))]" />
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          className="bg-transparent text-sm font-semibold text-[rgb(var(--color-text))] outline-none"
        >
          {themes.map((t) => (
            <option key={t.value} value={t.value} className="text-slate-900">
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {theme === 'custom' && (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-gray-200 bg-white px-3 py-2 shadow-sm">
          <input
            type="color"
            value={customColor}
            onChange={(e) => {
              const nextColor = e.target.value;
              setCustomColor(nextColor);
              setCustomTheme({ primary: nextColor });
              setTheme('custom');
            }}
            className="h-9 w-12 rounded-lg border border-gray-200 bg-white p-1"
            aria-label="Custom theme color"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-700">Custom accent</p>
            <p className="text-[11px] text-gray-500 truncate">{customColor}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeSwitcher;
