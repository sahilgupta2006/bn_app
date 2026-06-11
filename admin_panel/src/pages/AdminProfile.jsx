import { useState, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { User, Mail, Calendar, MapPin, Edit2, Clock, ShieldCheck } from 'lucide-react';

const AdminProfile = () => {
  const { adminProfile, fetchProfile } = useContext(AuthContext);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});

  const handleEditToggle = () => {
    if (!isEditing && adminProfile) {
      setFormData({
        full_name: adminProfile.full_name || '',
        dob: adminProfile.dob ? adminProfile.dob.split('T')[0] : '',
        sex: adminProfile.sex || '',
        address: adminProfile.address || ''
      });
    }
    setIsEditing(!isEditing);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        setIsEditing(false);
        fetchProfile(); // Refresh the data globally
      }
    } catch (err) {
      console.error(err);
    }
  };

  const calculateAge = (dobString) => {
    if (!dobString) return 'N/A';
    const dob = new Date(dobString);
    const diff_ms = Date.now() - dob.getTime();
    const age_dt = new Date(diff_ms); 
    return Math.abs(age_dt.getUTCFullYear() - 1970);
  };

  if (!adminProfile) return <div style={{ color: 'var(--text-muted)' }}>Loading profile...</div>;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="text-gradient" style={{ margin: 0 }}>My Profile</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 0' }}>Manage your personal details and view activity logs.</p>
        </div>
        <button className="btn btn-outline" onClick={handleEditToggle}>
          <Edit2 size={16} /> {isEditing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Core Profile Card */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gridRow: 'span 2' }}>
          <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '1rem', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}>
            {adminProfile.full_name ? adminProfile.full_name.charAt(0).toUpperCase() : 'A'}
          </div>
          <h2 style={{ margin: '0 0 0.5rem' }}>{adminProfile.full_name || 'Admin'}</h2>
          <p style={{ color: 'var(--accent-success)', display: 'flex', alignItems: 'center', gap: '0.25rem', margin: '0 0 1rem', fontSize: '0.875rem' }}><ShieldCheck size={16}/> Super Administrator</p>
          
          <div style={{ width: '100%', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'left', marginTop: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <Mail size={16} color="var(--text-muted)"/>
              <span style={{ color: 'var(--text-primary)' }}>{adminProfile.email}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <Calendar size={16} color="var(--text-muted)"/>
              <span style={{ color: 'var(--text-primary)' }}>Joined: {new Date(adminProfile.created_at).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <MapPin size={16} color="var(--text-muted)"/>
              <span style={{ color: 'var(--text-primary)' }}>{adminProfile.address || 'No address provided'}</span>
            </div>
          </div>
        </div>

        {/* Details Card */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ margin: '0 0 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={20} color="var(--accent-primary)"/> Personal Details</h3>
          
          {isEditing ? (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Full Name</label>
                <input type="text" value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }} required/>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Date of Birth</label>
                <input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }} required/>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Sex</label>
                <select value={formData.sex} onChange={e => setFormData({...formData, sex: e.target.value})} style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}>
                  <option value="">Select...</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Address</label>
                <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }} required/>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem' }}>Save Changes</button>
            </form>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Age</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 500 }}>{calculateAge(adminProfile.dob)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Sex</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 500 }}>{adminProfile.sex || 'N/A'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Date of Birth</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 500 }}>{adminProfile.dob ? new Date(adminProfile.dob).toLocaleDateString() : 'N/A'}</div>
              </div>
            </div>
          )}
        </div>

        {/* Activity Logs Card */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ margin: '0 0 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Clock size={20} color="var(--accent-warning)"/> System Activity</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Last Login</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{adminProfile.last_login ? new Date(adminProfile.last_login).toLocaleString() : 'N/A'}</div>
              </div>
              <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-success)' }}>Success</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Last Logout</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{adminProfile.last_logout ? new Date(adminProfile.last_logout).toLocaleString() : 'N/A'}</div>
              </div>
              <span className="badge" style={{ background: 'rgba(100, 116, 139, 0.1)', color: 'var(--text-secondary)' }}>Logged out</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminProfile;
