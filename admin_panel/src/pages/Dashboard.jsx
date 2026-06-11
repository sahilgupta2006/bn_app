import { useState, useEffect } from 'react';
import { Users, Stethoscope, FileText, CheckCircle, Clock } from 'lucide-react';

const DashboardCard = ({ title, value, icon: Icon, colorClass }) => (
  <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h4 style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 500 }}>{title}</h4>
      <div className={colorClass} style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
        <Icon size={20} />
      </div>
    </div>
    <div>
      <h2 style={{ margin: 0, fontSize: '2rem' }}>{value}</h2>
    </div>
  </div>
);

const Dashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await fetch('/api/admin/dashboard');
        if (!response.ok) throw new Error('Failed to fetch metrics');
        const data = await response.json();
        setMetrics(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading dashboard metrics...</div>;
  if (error) return <div style={{ color: 'var(--accent-danger)' }}>Error: {error}</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="text-gradient" style={{ display: 'inline-block', marginBottom: '0.5rem' }}>Platform Overview</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Real-time statistics and system health at a glance.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <DashboardCard 
          title="Total Owners" 
          value={metrics.totalOwners} 
          icon={Users} 
          colorClass="text-gradient"
        />
        <DashboardCard 
          title="Registered Doctors" 
          value={metrics.registeredDoctors} 
          icon={Stethoscope} 
          colorClass="text-gradient"
        />
        <DashboardCard 
          title="Pending Verifications" 
          value={metrics.pendingVerifications} 
          icon={Clock} 
          colorClass="text-gradient"
        />
        <DashboardCard 
          title="Total Consultations" 
          value={metrics.totalConsultations} 
          icon={FileText} 
          colorClass="text-gradient"
        />
      </div>
    </div>
  );
};

export default Dashboard;
