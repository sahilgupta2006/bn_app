import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, FileText, ExternalLink } from 'lucide-react';
import Pagination from '../components/Pagination';

const VerificationCenter = () => {
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchVerifications = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/pending-verifications?page=${page}&limit=10`);
      const data = await response.json();
      if (response.ok && data && Array.isArray(data.data)) {
        setPendingVerifications(data.data);
        setTotalPages(Math.ceil((data.total || 0) / (data.limit || 10)));
      } else {
        console.error('Failed to fetch:', data);
        setPendingVerifications([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVerifications();
  }, [page]);

  const handleVerify = async (id, type, status) => {
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type, status })
      });
      if (res.ok) {
        // Remove from list
        setPendingVerifications(prev => {
          const updated = prev.filter(v => v.id !== id);
          if (updated.length === 0 && page > 1) {
            setPage(prevPage => prevPage - 1);
          } else if (updated.length === 0) {
            // Re-fetch if we are on page 1 and list is empty
            fetchVerifications();
          }
          return updated;
        });
      } else {
        alert('Failed to update verification status');
      }
    } catch (err) {
      console.error(err);
      alert('Error verifying');
    }
  };

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading...</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.5rem' }}>Verification Center</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Review and approve doctor licenses and qualifications.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Doctor Name</th>
                <th>Doc Type</th>
                <th>Verification Type</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingVerifications.length === 0 ? (
                <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No pending verifications.</td></tr>
              ) : (
                pendingVerifications.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {doc.doctor_name.charAt(0)}
                        </div>
                        <span style={{ fontWeight: 500 }}>{doc.doctor_name}</span>
                      </div>
                    </td>
                    <td><span className="badge" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>{doc.doc_type}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-secondary)' }}>
                        <FileText size={16} />
                        {doc.verification_type}
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{new Date(doc.created_at).toLocaleDateString()}</td>
                    <td><span className="badge badge-pending">Pending</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {doc.doc_url && (
                          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} title="View Document" onClick={() => window.open(doc.doc_url, '_blank')}>
                            <ExternalLink size={16} />
                          </button>
                        )}
                        <button className="btn btn-success" style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} title="Approve" onClick={() => handleVerify(doc.id, doc.verification_type, 'VERIFIED')}>
                          <CheckCircle size={16} />
                        </button>
                        <button className="btn btn-danger" style={{ padding: '0.25rem 0.5rem', fontSize: '0.875rem' }} title="Reject" onClick={() => handleVerify(doc.id, doc.verification_type, 'REJECTED')}>
                          <XCircle size={16} />
                        </button>
                      </div>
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

export default VerificationCenter;
