import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import Pagination from '../components/Pagination';

const Cattles = () => {
  const [cattles, setCattles] = useState([]);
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
    const fetchCattles = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/admin/cattles?page=${page}&limit=10&search=${encodeURIComponent(debouncedSearch)}`);
        const data = await response.json();
        setCattles(data.cattles || []);
        setTotalPages(Math.ceil((data.total || 0) / (data.limit || 10)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCattles();
  }, [page, debouncedSearch]);

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.5rem' }}>Cattles Directory</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Manage and view all registered cattles.</p>
        </div>
        
        {/* Search Bar */}
        <div style={{ position: 'relative', width: '100%', maxWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search by name, tag ID, owner..."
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
                <th>Tag ID</th>
                <th>Name</th>
                <th>Breed & Type</th>
                <th>Owner</th>
                <th>Joined Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</td></tr>
              ) : cattles.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No cattles found.</td></tr>
              ) : (
                cattles.map(cattle => (
                  <tr key={cattle.id}>
                    <td style={{ fontWeight: 500, color: 'var(--accent-primary)' }}>{cattle.tag_id}</td>
                    <td style={{ fontWeight: 500 }}>{cattle.name || 'Unnamed'}</td>
                    <td>
                      <div>{cattle.breed}</div>
                      <span className="badge" style={{ background: 'var(--bg-secondary)', marginTop: 4 }}>{cattle.type}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{cattle.owner_name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{new Date(cattle.created_at).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} onClick={() => navigate(`/cattles/${cattle.id}`)}>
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

export default Cattles;
