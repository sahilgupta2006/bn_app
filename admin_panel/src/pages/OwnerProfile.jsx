import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, MapPin, Phone, Edit, Trash2, Copy } from 'lucide-react';
import Pagination from '../components/Pagination';

const OwnerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('cattles');
  
  // Data States
  const [profileData, setProfileData] = useState(null);
  const [cattles, setCattles] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [appointments, setAppointments] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [loading, setLoading] = useState(true);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  const fetchProfile = async () => {
    try {
      const res = await fetch(`/api/admin/owners/${id}`);
      const data = await res.json();
      setProfileData(data);
      setEditForm(data.profile);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCattles = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/owners/${id}/cattles?page=${page}&limit=10`);
      const data = await res.json();
      setCattles(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAppointments = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/owners/${id}/appointments?page=${page}&limit=10`);
      const data = await res.json();
      setAppointments(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchProfile(), fetchCattles(1), fetchAppointments(1)]).then(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this owner? This cannot be undone.')) {
      try {
        await fetch(`/api/admin/owners/${id}`, { method: 'DELETE' });
        navigate('/owners');
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await fetch(`/api/admin/owners/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      setIsEditing(false);
      fetchProfile();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading owner profile...</div>;
  if (!profileData || !profileData.profile) return <div style={{ color: 'var(--accent-danger)' }}>Owner not found.</div>;

  const { profile } = profileData;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate('/owners')} style={{ padding: '0.5rem' }}>
          <ArrowLeft size={20} />
        </button>
        {profile.profile_photo ? (
          <img src={profile.profile_photo} alt="Owner" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name)}&background=random`; }} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-success), var(--accent-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem' }}>
            {profile.full_name.charAt(0)}
          </div>
        )}
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.25rem' }}>{profile.full_name}</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapPin size={14} color="var(--accent-primary)" /> {profile.address}
            | <Phone size={14} /> {profile.mobile_number || 'N/A'} | {profile.email || 'No Email'}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.75rem', background: 'var(--bg-secondary)', padding: '0.125rem 0.375rem', borderRadius: '4px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>UUID: {profile.id}</span>
            <button className="btn btn-icon" style={{ padding: 2 }} onClick={() => navigator.clipboard.writeText(profile.id)} title="Copy UUID"><Copy size={12} color="var(--text-muted)"/></button>
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-outline" onClick={() => setIsEditing(!isEditing)}><Edit size={16}/> Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}><Trash2 size={16}/> Delete</button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={20} color="var(--accent-primary)"/> Core Details</h3>
        {isEditing ? (
          <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input type="text" value={editForm.full_name} onChange={e => setEditForm({...editForm, full_name: e.target.value})} placeholder="Full Name" style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}/>
            <input type="email" value={editForm.email || ''} onChange={e => setEditForm({...editForm, email: e.target.value})} placeholder="Email" style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}/>
            <input type="text" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} placeholder="Address" style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}/>
            <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Save Changes</button>
          </form>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', color: 'var(--text-secondary)' }}>
            <div><strong>Total Cattles Registered:</strong> {profile.total_cattles}</div>
            <div><strong>Currently in Milk:</strong> {profile.in_milk}</div>
            <div><strong>Aadhar Number:</strong> {profile.aadhar}</div>
            <div><strong>DOB:</strong> {new Date(profile.dob).toLocaleDateString()}</div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
        <button className={`nav-link ${activeTab === 'cattles' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }} onClick={() => setActiveTab('cattles')}>Registered Cattles ({cattles.total})</button>
        <button className={`nav-link ${activeTab === 'appointments' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }} onClick={() => setActiveTab('appointments')}>Appointments ({appointments.total})</button>
      </div>

      {activeTab === 'cattles' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Cattle Roster</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Tag ID</th><th>Name</th><th>Breed</th><th>Type</th><th>In Milk</th></tr></thead>
              <tbody>
                {cattles.data.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No cattles found.</td></tr>
                ) : (
                  cattles.data.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 500, color: 'var(--accent-primary)' }}>{c.tag_id}</td>
                      <td>{c.name || 'Unnamed'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{c.breed}</td>
                      <td><span className="badge" style={{ background: 'var(--bg-secondary)' }}>{c.type}</span></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{c.in_milk ? 'Yes' : 'No'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination page={cattles.page} limit={cattles.limit} total={cattles.total} onPageChange={fetchCattles} />
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Appointments History</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Date</th><th>Doctor Name</th><th>Status</th><th>Final Time</th><th>Action</th></tr></thead>
              <tbody>
                {appointments.data.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No appointments found.</td></tr>
                ) : (
                  appointments.data.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{new Date(a.created_at).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 500 }}>{a.doctor_name}</td>
                      <td><span className="badge" style={{ background: 'var(--bg-secondary)' }}>{a.status}</span></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{a.final_time ? new Date(a.final_time).toLocaleString() : '-'}</td>
                      <td><button className="btn btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} onClick={() => navigate(`/appointments/${a.id}`)}>View</button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination page={appointments.page} limit={appointments.limit} total={appointments.total} onPageChange={fetchAppointments} />
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerProfile;
