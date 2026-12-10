import { useEffect, useState } from 'react';
import Sidebar from '../components/layout/Sidebar';
import TopNav from '../components/layout/TopNav';
import { useDarkMode } from '../hooks/useDarkMode';

const PHONE = '(max-width: 767px)';

export default function DashboardLayout({ children, activeNav, setActiveNav, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useDarkMode();
  const [mobile, setMobile] = useState(() => window.matchMedia(PHONE).matches);
  const [menuOpen, setMenuOpen] = useState(false);

  // On a phone the sidebar becomes a slide-in drawer instead of a fixed column.
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const update = () => { setMobile(mq.matches); if (!mq.matches) setMenuOpen(false); };
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const sidebarWidth = mobile ? 0 : collapsed ? 64 : 232;

  return (
    <div style={{ minHeight: '100vh', background: dark ? '#0F1117' : '#F6F2E9' }}>
      <Sidebar
        collapsed={mobile ? false : collapsed}
        setCollapsed={setCollapsed}
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        onLogout={onLogout}
        mobile={mobile}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      {mobile && menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,27,21,0.45)', zIndex: 35 }}
        />
      )}

      <div style={{ marginLeft: sidebarWidth, display: 'flex', flexDirection: 'column', minHeight: '100vh', minWidth: 0, transition: 'margin-left 0.3s ease' }}>
        <TopNav dark={dark} setDark={setDark} onLogout={onLogout} mobile={mobile} onMenu={() => setMenuOpen(true)} />

        <main style={{ flex: 1, padding: mobile ? '16px 14px' : '24px 28px', maxWidth: 1600, width: '100%', minWidth: 0 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
