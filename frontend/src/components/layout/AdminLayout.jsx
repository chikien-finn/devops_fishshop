import { Outlet, NavLink, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  ArrowLeft,
  Fish,
  LogOut,
  MessageSquare,
  Ticket,
  BadgePercent,
} from 'lucide-react';
import { useAuth } from '../../features/auth/hooks/useAuth.jsx';
import { adminLayoutStyles as styles } from '../../styles/index.js';

export default function AdminLayout() {
  const { isAuthenticated, isAdmin, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const getPageTitle = () => {
    if (location.pathname === '/admin') return 'Bảng điều khiển tổng quan (Dashboard)';
    if (location.pathname.startsWith('/admin/orders')) return 'Duyệt & Quản lý đơn hàng';
    if (location.pathname.startsWith('/admin/discounts')) return 'Quản lý Giảm Giá & Flash Sale Cá';
    if (location.pathname.startsWith('/admin/products')) return 'Quản lý cá cảnh & thủy sinh';
    if (location.pathname.startsWith('/admin/coupons') || location.pathname.startsWith('/admin/vouchers')) return 'Quản lý mã giảm giá (Voucher)';
    if (location.pathname.startsWith('/admin/users')) return 'Quản lý khách hàng & người dùng';
    if (location.pathname.startsWith('/admin/reviews')) return 'Quản lý đánh giá & bình luận';
    return 'Quản trị hệ thống';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItemStyle = ({ isActive }) => styles.navItem(isActive);

  return (
    <div style={styles.wrapper}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        {/* Brand */}
        <Link to="/admin" style={styles.brandLink}>
          <img
            src="/logo.png"
            alt="AquaCraft Logo"
            style={styles.brandLogo}
          />
          <div>
            <div style={styles.brandTitle}>AquaCraft</div>
            <div style={styles.brandSubtitle}>Hệ thống Quản Trị</div>
          </div>
        </Link>

        {/* Navigation */}
        <nav style={styles.nav}>
          <div style={styles.navSectionTitle}>Quản trị cửa hàng</div>

          <NavLink to="/admin" end style={navItemStyle}>
            <LayoutDashboard size={18} />
            <span>Tổng quan (Dashboard)</span>
          </NavLink>

          <NavLink to="/admin/orders" style={navItemStyle}>
            <ShoppingCart size={18} />
            <span>Duyệt đơn hàng</span>
          </NavLink>

          <NavLink to="/admin/coupons" style={navItemStyle}>
            <Ticket size={18} />
            <span>Mã giảm giá (Voucher)</span>
          </NavLink>

          <NavLink to="/admin/products" style={navItemStyle}>
            <Fish size={18} />
            <span>Quản lý Cá &amp; Thủy sinh</span>
          </NavLink>

          <NavLink to="/admin/discounts" style={navItemStyle}>
            <BadgePercent size={18} />
            <span>Giảm giá cá (-17%...)</span>
          </NavLink>

          <NavLink to="/admin/users" style={navItemStyle}>
            <Users size={18} />
            <span>Khách hàng & User</span>
          </NavLink>

          <NavLink to="/admin/reviews" style={navItemStyle}>
            <MessageSquare size={18} />
            <span>Đánh giá &amp; Bình luận</span>
          </NavLink>
        </nav>

        {/* Sidebar Footer */}
        <div style={styles.sidebarFooter}>
          <Link to="/" style={styles.backToShopLink}>
            <ArrowLeft size={15} />
            <span>Xem giao diện bán hàng</span>
          </Link>
        </div>
      </aside>

      {/* Main Body */}
      <div style={styles.mainBody}>
        {/* Topbar */}
        <header style={styles.topbar}>
          <div style={styles.breadcrumb}>
            <span>Admin</span>
            <span>/</span>
            <span style={styles.breadcrumbCurrent}>{getPageTitle()}</span>
          </div>

          <div style={styles.topbarActions}>
            <div style={styles.logoutGroup}>
              <button onClick={handleLogout} title="Đăng xuất" style={styles.logoutBtn}>
                <LogOut size={14} />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main style={styles.contentMain}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
