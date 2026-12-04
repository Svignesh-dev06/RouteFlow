import { useTheme } from '../../context/ThemeContext';

export default function ThemeToggle() {
  const { mode, update } = useTheme();
  const isDark = mode === 'dark';

  return (
    <button
      type="button"
      className="btn btn-outline-secondary btn-sm theme-toggle"
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      onClick={() => update({ mode: isDark ? 'light' : 'dark' })}
    >
      <i className={`bi ${isDark ? 'bi-sun' : 'bi-moon'}`} aria-hidden="true" />
    </button>
  );
}
