import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, AlertCircle, ExternalLink, Search } from 'lucide-react';
import Pagination from '../components/Pagination';

const Doctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/admin/doctors?page=${page}&limit=10&search=${encodeURIComponent(debouncedSearch)}`);
        const data = await response.json();
        setDoctors(data.doctors || []);
        setTotalPages(Math.ceil((data.total || 0) / (data.limit || 10)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctors();
  }, [page, debouncedSearch]);

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.5rem' }}>Doctors Directory</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage and view all registered doctors and vets.</p>
        </div>

        {/* Search Bar */}
        <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search by name, mobile, or UUID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none' }}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile Number</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Joined Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</td></tr>
              ) : doctors.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No doctors found.</td></tr>
              ) : (
                doctors.map(doc => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-secondary), var(--accent-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                          {doc.full_name.charAt(0)}
                        </div>
                        <span style={{ fontWeight: 500 }}>{doc.full_name}</span>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{doc.mobile_number || 'N/A'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        {doc.is_vd && <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--accent-primary)' }}>VD</span>}
                        {doc.is_vp && <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--accent-success)' }}>VP</span>}
                        {doc.is_ait && <span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--accent-warning)' }}>AIT</span>}
                      </div>
                    </td>
                    <td>
                      {doc.reviewed ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-success)' }}>
                          <ShieldCheck size={16} /> Verified
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-warning)' }}>
                          <AlertCircle size={16} /> Unverified
                        </div>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{new Date(doc.created_at).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} onClick={() => navigate(`/doctors/${doc.id}`)}>
                        <ExternalLink size={16} /> View Profile
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
};

export default Doctors;
