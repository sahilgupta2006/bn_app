import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, CheckCircle, AlertCircle, Phone, Edit, Trash2, ShieldOff, Copy } from 'lucide-react';
import Pagination from '../components/Pagination';

const DoctorProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Data States
  const [profileData, setProfileData] = useState(null);
  const [appointments, setAppointments] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [treatments, setTreatments] = useState({ data: [], total: 0, page: 1, limit: 10 });
  const [loading, setLoading] = useState(true);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  const fetchProfile = async () => {
    try {
      const res = await fetch(`/api/admin/doctors/${id}`);
      const data = await res.json();
      setProfileData(data);
      setEditForm(data.profile);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAppointments = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/doctors/${id}/appointments?page=${page}&limit=10`);
      const data = await res.json();
      setAppointments(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTreatments = async (page = 1) => {
    try {
      const res = await fetch(`/api/admin/doctors/${id}/treatments?page=${page}&limit=10`);
      const data = await res.json();
      setTreatments(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchProfile(), fetchAppointments(1), fetchTreatments(1)]).then(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this doctor? This cannot be undone.')) {
      try {
        await fetch(`/api/admin/doctors/${id}`, { method: 'DELETE' });
        navigate('/doctors');
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleUnverify = async () => {
    if (confirm('Are you sure you want to revoke verification for this doctor?')) {
      try {
        await fetch(`/api/admin/doctors/${id}/unverify`, { method: 'PUT' });
        fetchProfile();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await fetch(`/api/admin/doctors/${id}`, {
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

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading doctor profile...</div>;
  if (!profileData || !profileData.profile) return <div style={{ color: 'var(--accent-danger)' }}>Doctor not found.</div>;

  const { profile, licenses, qualifications, ratings } = profileData;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate('/doctors')} style={{ padding: '0.5rem' }}>
          <ArrowLeft size={20} />
        </button>
        {profile.profile_photo ? (
          <img src={profile.profile_photo} alt="Doctor" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name)}&background=random`; }} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-secondary), var(--accent-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem' }}>
            {profile.full_name.charAt(0)}
          </div>
        )}
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.25rem' }}>{profile.full_name}</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {profile.reviewed ? <><CheckCircle size={16} color="var(--accent-success)" /> Verified</> : <><AlertCircle size={16} color="var(--accent-warning)" /> Unverified</>}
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

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
        <button className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`nav-link ${activeTab === 'appointments' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }} onClick={() => setActiveTab('appointments')}>Appointments ({appointments.total})</button>
        <button className={`nav-link ${activeTab === 'treatments' ? 'active' : ''}`} style={{ marginBottom: 0, borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }} onClick={() => setActiveTab('treatments')}>Treatment Logs ({treatments.total})</button>
      </div>

      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            {isEditing ? (
              <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3>Edit Profile</h3>
                <input type="text" value={editForm.full_name} onChange={e => setEditForm({...editForm, full_name: e.target.value})} placeholder="Full Name" style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}/>
                <input type="email" value={editForm.email || ''} onChange={e => setEditForm({...editForm, email: e.target.value})} placeholder="Email" style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}/>
                <input type="text" value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} placeholder="Address" style={{ padding: '0.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px' }}/>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <label><input type="checkbox" checked={editForm.is_vd} onChange={e => setEditForm({...editForm, is_vd: e.target.checked})} /> VD</label>
                  <label><input type="checkbox" checked={editForm.is_vp} onChange={e => setEditForm({...editForm, is_vp: e.target.checked})} /> VP</label>
                  <label><input type="checkbox" checked={editForm.is_ait} onChange={e => setEditForm({...editForm, is_ait: e.target.checked})} /> AIT</label>
                </div>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </form>
            ) : (
              <>
                <h3 style={{ marginBottom: '1rem' }}>Profile Details</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', color: 'var(--text-secondary)' }}>
                  <div><strong>Role:</strong> {profile.is_vd ? 'Veterinary Doctor' : profile.is_vp ? 'Veterinary Professional' : 'AI Tech'}</div>
                  <div><strong>Rating:</strong> {profile.rating > 0 ? `⭐ ${profile.rating} (${profile.rating_count} reviews)` : 'No ratings'}</div>
                  <div><strong>Address:</strong> {profile.address}</div>
                  <div><strong>DOB:</strong> {new Date(profile.dob).toLocaleDateString()}</div>
                </div>

                {profile.reviewed && (
                  <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)' }}>
                    <h4 style={{ color: 'var(--accent-danger)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><ShieldOff size={16}/> Revoke Verification</h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>This will mark the doctor as unverified and hide them from the mobile app map.</p>
                    <button className="btn btn-danger" onClick={handleUnverify}>Unverify Doctor</button>
                  </div>
                )}
              </>
            )}

            <h3 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Reviews</h3>
            {ratings.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No reviews yet.</p> : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {ratings.slice(0, 5).map(r => (
                  <li key={r.id} style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--accent-warning)', fontWeight: 500 }}>{'⭐'.repeat(r.rating)}</span>
                      <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleDateString()}</span>
                    </div>
                    <p style={{ margin: '0.5rem 0 0', color: 'var(--text-primary)' }}>{r.comment || 'No comment provided.'}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Uploaded Documents</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {licenses.map(l => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <FileText size={20} color="var(--accent-primary)" />
                    <div>
                      <div style={{ fontWeight: 500 }}>License: {l.type}</div>
                      <div style={{ fontSize: '0.875rem', color: l.verification_status === 'VERIFIED' ? 'var(--accent-success)' : 'var(--accent-warning)' }}>Status: {l.verification_status}</div>
                    </div>
                  </div>
                  {l.license_photo && <button className="btn btn-outline" onClick={() => window.open(l.license_photo, '_blank')}>View</button>}
                </div>
              ))}
              {qualifications.map(q => (
                <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <FileText size={20} color="var(--accent-secondary)" />
                    <div>
                      <div style={{ fontWeight: 500 }}>Degree: {q.degree_qualification}</div>
                      <div style={{ fontSize: '0.875rem', color: q.verification_status === 'VERIFIED' ? 'var(--accent-success)' : 'var(--accent-warning)' }}>Status: {q.verification_status}</div>
                    </div>
                  </div>
                  {q.proof_document && <button className="btn btn-outline" onClick={() => window.open(q.proof_document, '_blank')}>View</button>}
                </div>
              ))}
              {licenses.length === 0 && qualifications.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No documents uploaded.</p>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Appointments History</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Date</th><th>Owner Name</th><th>Status</th><th>Final Time</th><th>Action</th></tr></thead>
              <tbody>
                {appointments.data.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No appointments found.</td></tr>
                ) : (
                  appointments.data.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{new Date(a.created_at).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 500 }}>{a.owner_name}</td>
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

      {activeTab === 'treatments' && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Treatment Logs</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Date</th><th>Cattle</th><th>Treatment Type</th><th>Diagnosis</th><th>Prescription</th></tr></thead>
              <tbody>
                {treatments.data.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No treatment logs found.</td></tr>
                ) : (
                  treatments.data.map(m => (
                    <tr key={m.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{new Date(m.consultation_date).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 500 }}>{m.cattle_name} ({m.tag_id})</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{m.treatment_type || 'General'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{m.diagnosis || '-'}</td>
                      <td>{m.prescription_url ? <a href={m.prescription_url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>View File</a> : '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <Pagination page={treatments.page} limit={treatments.limit} total={treatments.total} onPageChange={fetchTreatments} />
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorProfile;
