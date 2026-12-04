import { useTheme } from '../context/ThemeContext';
import BrandMark from '../components/common/BrandMark';

const modes = [
  { value: 'light', label: 'Light', icon: 'bi-sun' },
  { value: 'dark', label: 'Dark', icon: 'bi-moon-stars' },
  { value: 'system', label: 'System', icon: 'bi-display' },
];

export default function AppearanceSettings() {
  const { mode, accent, customAccent, presets, update, reset, syncStatus } = useTheme();
  return (
    <div className="appearance-page">
      <div className="page-header mb-4">
        <div><span className="section-eyebrow">PREFERENCES</span><h1 className="h3 mb-1">Appearance</h1><p className="text-muted mb-0">Make RouteFlow comfortable to use across every workspace.</p></div>
        <button className="btn btn-outline-secondary" onClick={reset}><i className="bi bi-arrow-counterclockwise me-2" />Reset defaults</button>
      </div>
      <section className="rf-card appearance-section">
        <div><h2 className="h5 mb-1">Color mode</h2><p className="text-muted mb-0">System follows your device setting and updates automatically.</p></div>
        <div className="appearance-mode-list" role="group" aria-label="Color mode">
          {modes.map((item) => <button key={item.value} className={`appearance-mode${mode === item.value ? ' selected' : ''}`} aria-pressed={mode === item.value} onClick={() => update({ mode: item.value })}><i className={`bi ${item.icon}`} /><span>{item.label}</span></button>)}
        </div>
      </section>
      <section className="rf-card appearance-section">
        <div><h2 className="h5 mb-1">Accent color</h2><p className="text-muted mb-0">Used for primary actions, active navigation and highlights.</p></div>
        <div className="appearance-colors" role="group" aria-label="Accent color">
          {Object.entries(presets).map(([key, item]) => <button key={key} className={`appearance-swatch${accent === key ? ' selected' : ''}`} style={{ '--swatch': item.value }} aria-label={item.label} aria-pressed={accent === key} onClick={() => update({ accent: key })}><span />{item.label}</button>)}
          <label className={`appearance-swatch custom${accent === 'custom' ? ' selected' : ''}`}><input type="color" value={customAccent} aria-label="Choose custom accent color" onChange={(event) => update({ accent: 'custom', customAccent: event.target.value })} /><span className="appearance-custom-dot" style={{ backgroundColor: customAccent }} />Custom</label>
        </div>
      </section>
      <section className="rf-card appearance-preview-card">
        <div className="appearance-preview-heading"><div><h2 className="h5 mb-1">Live preview</h2><p className="text-muted mb-0">Changes are applied throughout the app and saved on this device.</p></div><span className="appearance-preview-tag">{mode === 'system' ? 'System' : mode} · {accent === 'custom' ? 'Custom' : presets[accent]?.label}</span></div>
        <div className="appearance-preview">
          <div className="appearance-preview-bar"><span className="appearance-preview-brand"><BrandMark size={24} /> RouteFlow</span><span className="appearance-preview-avatar">RF</span></div>
          <div className="appearance-preview-content"><div><span className="appearance-preview-kicker">SHIPMENT OVERVIEW</span><h3>Shipment in transit</h3><p>RF-90412-IL · Chicago to Dallas</p></div><div className="appearance-preview-actions"><span className="appearance-status"><i /> On schedule</span><button className="btn btn-primary">View tracking</button></div></div>
          <div className="appearance-preview-progress"><span /></div>
        </div>
      </section>
      <p className={`appearance-note${syncStatus === 'error' ? ' text-danger' : ''}`} role="status" aria-live="polite">
        <i className={`bi ${syncStatus === 'error' ? 'bi-exclamation-circle' : 'bi-shield-check'} me-2`} />
        {syncStatus === 'saving' && 'Saving your appearance preference…'}
        {syncStatus === 'saved' && 'Appearance preferences are saved for this account and device. No authentication data is stored with them.'}
        {syncStatus === 'error' && 'Your preference is available on this device, but could not be saved to your account.'}
      </p>
    </div>
  );
}
