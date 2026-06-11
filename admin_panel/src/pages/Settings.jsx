import { useContext } from 'react';
import { SettingsContext } from '../contexts/SettingsContext';
import { Sun, Moon, Type, Monitor, ZoomIn } from 'lucide-react';

const Settings = () => {
  const { theme, setTheme, fontFamily, setFontFamily, fontSize, setFontSize, zoom, setZoom } = useContext(SettingsContext);

  const fonts = [
    { label: 'Inter (Sans-serif)', value: "'Inter', sans-serif" },
    { label: 'Roboto (Sans-serif)', value: "'Roboto', sans-serif" },
    { label: 'Lora (Serif)', value: "'Lora', serif" },
    { label: 'System Default', value: "system-ui, -apple-system, sans-serif" }
  ];

  const sizes = [
    { label: 'Small (14px)', value: '14px' },
    { label: 'Medium (16px)', value: '16px' },
    { label: 'Large (18px)', value: '18px' },
    { label: 'Extra Large (20px)', value: '20px' }
  ];

  return (
    <div className="animate-fade-in">
      <h1 className="text-gradient" style={{ marginBottom: '2rem' }}>Global Settings</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Appearance Settings */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Monitor size={20} color="var(--accent-primary)" /> Appearance</h3>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Theme Mode</label>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setTheme('dark')}
              >
                <Moon size={18} /> Dark Mode
              </button>
              <button 
                className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setTheme('light')}
              >
                <Sun size={18} /> Light Mode
              </button>
            </div>
          </div>
        </div>

        {/* Typography Settings */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Type size={20} color="var(--accent-secondary)" /> Typography</h3>
          
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Font Family</label>
            <select 
              value={fontFamily} 
              onChange={(e) => setFontFamily(e.target.value)}
              style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', outline: 'none' }}
            >
              {fonts.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Base Font Size</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {sizes.map(s => (
                <button 
                  key={s.value}
                  className={`btn ${fontSize === s.value ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '0.5rem', fontSize: '0.875rem' }}
                  onClick={() => setFontSize(s.value)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Accessibility & Zoom */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><ZoomIn size={20} color="var(--accent-success)" /> Accessibility</h3>
          
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontWeight: 500 }}>
              <span>Screen Zoom Level</span>
              <span style={{ color: 'var(--accent-primary)' }}>{Math.round(zoom * 100)}%</span>
            </label>
            <input 
              type="range" 
              min="0.8" 
              max="1.5" 
              step="0.1" 
              value={zoom} 
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              style={{ width: '100%', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>80%</span>
              <span>100%</span>
              <span>150%</span>
            </div>
            <button 
              className="btn btn-outline" 
              style={{ marginTop: '1rem', width: '100%' }}
              onClick={() => setZoom(1)}
            >
              Reset to 100%
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
