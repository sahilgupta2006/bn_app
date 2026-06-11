import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Calendar, Activity, Copy, User, Droplets, Utensils } from 'lucide-react';
import Pagination from '../components/Pagination';

const CattleProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Data States
  const [profileData, setProfileData] = useState(null);
  const [feedingLogs, setFeedingLogs] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [milkingLogs, setMilkingLogs] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [appointments, setAppointments] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`/api/admin/cattles/${id}`);
      const data = await res.json();
      setProfileData(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFeeding = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/cattles/${id}/feeding_logs?page=${page}&limit=10`);
      const data = await res.json();
      setFeedingLogs(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMilking = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/cattles/${id}/milking_logs?page=${page}&limit=10`);
      const data = await res.json();
      setMilkingLogs(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAppointments = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/cattles/${id}/appointments?page=${page}&limit=10`);
      const data = await res.json();
      setAppointments(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchProfile(), fetchFeeding(1), fetchMilking(1), fetchAppointments(1)]).then(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading cattle profile...</div>;
  if (!profileData || !profileData.profile) return <div style={{ color: 'var(--accent-danger)' }}>Cattle not found.</div>;

  const { profile } = profileData;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate('/cattles')} style={{ padding: '0.5rem' }}>
          <ArrowLeft size={20} />
        </button>
        {profile.photo ? (
          <img src={profile.photo} alt="Cattle" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name || 'Cattle')}&background=random`; }} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-warning), var(--accent-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem' }}>
            {profile.name ? profile.name.charAt(0) : 'C'}
          </div>
        )}
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.25rem' }}>{profile.name || 'Unnamed Cattle'}</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--accent-primary)', fontWeight: 500 }}>Tag: {profile.tag_id}</span> | {profile.breed} | {profile.type}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.75rem', background: 'var(--bg-secondary)', padding: '0.125rem 0.375rem', borderRadius: '4px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>UUID: {profile.id}</span>
            <button className="btn btn-icon" style={{ padding: 2 }} onClick={() => navigator.clipboard.writeText(profile.id)} title="Copy UUID"><Copy size={12} color="var(--text-muted)"/></button>
          </div>
        </div>
        <div style={{ marginLeft: 'auto' }}>
           <button className="btn btn-outline" onClick={() => navigate(`/owners/${profile.owner_uuid}`)}>
             <User size={16} /> View Owner
           </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', overflowX: 'auto', paddingBottom: '0.25rem' }}>
        <button className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0', whiteSpace: 'nowrap' }} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`nav-link ${activeTab === 'feeding' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0', whiteSpace: 'nowrap' }} onClick={() => setActiveTab('feeding')}>Feeding Logs ({feedingLogs.total})</button>
        <button className={`nav-link ${activeTab === 'milking' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0', whiteSpace: 'nowrap' }} onClick={() => setActiveTab('milking')}>Milking Logs ({milkingLogs.total})</button>
        <button className={`nav-link ${activeTab === 'appointments' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0', whiteSpace: 'nowrap' }} onClick={() => setActiveTab('appointments')}>Appointments ({appointments.total})</button>
      </div>

      {activeTab === 'overview' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Info size={20} color="var(--accent-primary)"/> Core Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', color: 'var(--text-secondary)' }}>
            <div><strong>Tag ID:</strong> <span style={{ color: 'var(--accent-primary)' }}>{profile.tag_id}</span></div>
            <div><strong>Breed:</strong> {profile.breed}</div>
            <div><strong>Type:</strong> {profile.type}</div>
            <div><strong>Sex:</strong> {profile.sex}</div>
            <div><strong>DOB:</strong> {new Date(profile.dob).toLocaleDateString()}</div>
            <div><strong>In Milk:</strong> {profile.in_milk ? <span style={{ color: 'var(--accent-success)' }}>Yes</span> : 'No'}</div>
          </div>

          <h3 style={{ marginTop: '2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><User size={20} color="var(--accent-secondary)"/> Owner Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', color: 'var(--text-secondary)' }}>
            <div><strong>Name:</strong> {profile.owner_name}</div>
            <div><strong>Mobile:</strong> {profile.owner_mobile || 'N/A'}</div>
          </div>
        </div>
      )}

      {activeTab === 'feeding' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Utensils size={20} color="var(--accent-warning)"/> Feeding History</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Date</th><th>Slot</th><th>Category</th><th>Quantity (g)</th></tr></thead>
              <tbody>
                {feedingLogs.data.length === 0 ? (
                  <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No feeding logs found.</td></tr>
                ) : (
                  feedingLogs.data.map(f => (
                    <tr key={f.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{new Date(f.log_date).toLocaleDateString()}</td>
                      <td><span className="badge" style={{ background: 'var(--bg-secondary)' }}>{f.time_of_day}</span></td>
                      <td style={{ fontWeight: 500 }}>{f.category_name}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{f.quantity_g} g</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {feedingLogs.total > feedingLogs.limit && <Pagination currentPage={feedingLogs.page} totalPages={Math.ceil(feedingLogs.total / feedingLogs.limit)} onPageChange={fetchFeeding} />}
          </div>
        </div>
      )}

      {activeTab === 'milking' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Droplets size={20} color="#3b82f6"/> Milking History</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Date</th><th>Slot</th><th>Quantity (ml)</th></tr></thead>
              <tbody>
                {milkingLogs.data.length === 0 ? (
                  <tr><td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No milking logs found.</td></tr>
                ) : (
                  milkingLogs.data.map(m => (
                    <tr key={m.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{new Date(m.log_date).toLocaleDateString()}</td>
                      <td><span className="badge" style={{ background: 'var(--bg-secondary)' }}>{m.time_of_day}</span></td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{m.quantity_ml} ml</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {milkingLogs.total > milkingLogs.limit && <Pagination currentPage={milkingLogs.page} totalPages={Math.ceil(milkingLogs.total / milkingLogs.limit)} onPageChange={fetchMilking} />}
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Activity size={20} color="var(--accent-success)"/> Medical Appointments</h3>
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
            {appointments.total > appointments.limit && <Pagination currentPage={appointments.page} totalPages={Math.ceil(appointments.total / appointments.limit)} onPageChange={fetchAppointments} />}
          </div>
        </div>
      )}

    </div>
  );
};

export default CattleProfile;
