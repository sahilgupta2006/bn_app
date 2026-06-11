import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Activity, Stethoscope, Pill } from 'lucide-react';

const AppointmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppointment = async () => {
      try {
        const res = await fetch(`/api/admin/appointments/${id}`);
        if (!res.ok) throw new Error('Not found');
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAppointment();
  }, [id]);

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading appointment details...</div>;
  if (!data || !data.appointment) return <div style={{ color: 'var(--accent-danger)' }}>Appointment not found.</div>;

  const { appointment, cattles, logs } = data;

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '2rem' }}>
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate(-1)} style={{ padding: '0.5rem' }}>
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.25rem' }}>Appointment Details</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={14} color="var(--accent-primary)" /> {new Date(appointment.created_at).toLocaleString()}
            | Status: <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{appointment.status}</span>
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Doctor Card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {appointment.doctor_photo ? (
            <img src={appointment.doctor_photo} alt="Doctor" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(appointment.doctor_name)}&background=random`; }} />
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-secondary), var(--accent-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem' }}>
              {appointment.doctor_name.charAt(0)}
            </div>
          )}
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Treated By (Doctor)</div>
            <div style={{ fontWeight: 600, fontSize: '1.125rem' }}>{appointment.doctor_name}</div>
            <button className="btn btn-outline" style={{ marginTop: '0.5rem', padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate(`/doctors/${appointment.doctor_id}`)}>View Profile</button>
          </div>
        </div>

        {/* Owner Card */}
        <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {appointment.owner_photo ? (
            <img src={appointment.owner_photo} alt="Owner" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(appointment.owner_name)}&background=random`; }} />
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-success), var(--accent-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '1.5rem' }}>
              {appointment.owner_name.charAt(0)}
            </div>
          )}
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Booked By (Owner)</div>
            <div style={{ fontWeight: 600, fontSize: '1.125rem' }}>{appointment.owner_name}</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><MapPin size={12}/> {appointment.owner_address}</div>
            <button className="btn btn-outline" style={{ marginTop: '0.5rem', padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate(`/owners/${appointment.owner_id}`)}>View Profile</button>
          </div>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Service Breakdown</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', color: 'var(--text-secondary)' }}>
          <div><strong>Base Fee:</strong> ₹{appointment.base_fee}</div>
          <div><strong>Transportation:</strong> ₹{appointment.transportation_fee}</div>
          <div><strong>Service Charge:</strong> ₹{appointment.service_charge}</div>
          <div style={{ color: 'var(--accent-primary)', fontWeight: 600 }}><strong>Total Final Fees:</strong> ₹{appointment.final_fees || '-'}</div>
        </div>
        {appointment.user_notes && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
            <strong>Owner Notes:</strong> {appointment.user_notes}
          </div>
        )}
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Cattles Included ({cattles.length})</h3>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {cattles.map(c => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'var(--bg-secondary)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', minWidth: '200px' }}>
              {c.photo ? (
                <img src={c.photo} alt={c.name} style={{ width: 40, height: 40, borderRadius: '4px', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/40x40/2a2a35/FFFFFF?text=Cow'; }} />
              ) : (
                <div style={{ width: 40, height: 40, borderRadius: '4px', background: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🐮</div>
              )}
              <div>
                <div style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>{c.tag_id}</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{c.name || 'Unnamed'} • {c.type}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {logs.medical.length > 0 && (
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Stethoscope size={20} color="var(--accent-secondary)"/> Medical Treatment Logs</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Cattle Name</th><th>Diagnosis</th><th>Treatment</th><th>Prescription</th></tr></thead>
              <tbody>
                {logs.medical.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 500 }}>{m.cattle_name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.diagnosis || '-'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.treatment_type || 'General'}</td>
                    <td>{m.prescription_url ? <a href={m.prescription_url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>View File</a> : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {logs.vaccination.length > 0 && (
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Pill size={20} color="var(--accent-success)"/> Vaccination Logs</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Cattle Name</th><th>Vaccine</th><th>Dosage</th><th>Next Due Date</th></tr></thead>
              <tbody>
                {logs.vaccination.map(v => (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 500 }}>{v.cattle_name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{v.vaccine_name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{v.dosage || '-'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{v.next_due_date ? new Date(v.next_due_date).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {logs.pregnancy.length > 0 && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Activity size={20} color="var(--accent-warning)"/> Pregnancy/AI Logs</h3>
          <div className="table-container">
            <table>
              <thead><tr><th>Cattle Name</th><th>AI Type</th><th>Semen ID</th><th>PD Date</th></tr></thead>
              <tbody>
                {logs.pregnancy.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.cattle_name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.ai_type || '-'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.semen_id || '-'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{p.pd_date ? new Date(p.pd_date).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default AppointmentDetails;
