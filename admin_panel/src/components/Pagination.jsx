import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = ({ page, total, limit, onPageChange }) => {
  const totalPages = Math.ceil(total / limit);

  if (totalPages <= 1) return null;

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
      <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
        Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} entries
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button 
          className="btn btn-outline" 
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          style={{ padding: '0.25rem 0.5rem' }}
        >
          <ChevronLeft size={16} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 0.5rem', fontWeight: 500 }}>
          {page} / {totalPages}
        </div>
        <button 
          className="btn btn-outline" 
          disabled={page === totalPages}
          onClick={() => onPageChange(page + 1)}
          style={{ padding: '0.25rem 0.5rem' }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
