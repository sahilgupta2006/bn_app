import { Outlet, NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CheckCircle, Users, Stethoscope, Settings, UserCog, Settings as SettingsIcon, LogOut, List } from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

const Layout = () => {
  const location = useLocation();
  const { logout, adminProfile } = useContext(AuthContext);
  const navigate = useNavigate();

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))' }}></div>
          <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Admin Panel</h2>
        </div>

        <nav style={{ flex: 1 }}>
          <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={20} />
            Dashboard
          </NavLink>
          
          <NavLink to="/verification" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <CheckCircle size={20} />
            Verification Center
          </NavLink>

          <NavLink to="/owners" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Users size={20} />
            Cattle Owners
          </NavLink>

          <Link to="/doctors" className={`nav-link ${location.pathname.startsWith('/doctors') ? 'active' : ''}`}>
            <UserCog size={20} />
            Doctors
          </Link>

          <Link to="/cattles" className={`nav-link ${location.pathname.startsWith('/cattles') ? 'active' : ''}`}>
            <List size={20} />
            Cattles
          </Link>

          <Link to="/settings" className={`nav-link ${location.pathname === '/settings' ? 'active' : ''}`}>
            <SettingsIcon size={20} />
            Settings
          </Link>
        </nav>

        <div style={{ marginTop: 'auto' }}>
          <button 
            className="nav-link" 
            style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--accent-danger)' }}
            onClick={logout}
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header className="header">
          <div>
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>Welcome back, {adminProfile?.full_name?.split(' ')[0] || 'Admin'}!</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div 
              style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
              onClick={() => navigate('/profile')}
              title="View Profile"
            >
              {adminProfile?.full_name ? adminProfile.full_name.charAt(0).toUpperCase() : 'A'}
            </div>
          </div>
        </header>

        <div className="content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
