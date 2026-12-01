import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Phone,
  User,
  ShoppingBag,
  Search,
  ChevronDown,
  Flame,
  ShieldCheck,
  LogOut,
  MapPin,
  Mail,
  Check,
} from 'lucide-react';
import { useAuth } from '../../features/auth/hooks/useAuth.jsx';
import { useCart } from '../../features/cart/hooks/useCart.jsx';
import { FISH_SUBCATEGORIES } from '../../features/products/utils/productMapper.js';
import productService, { isRequestCanceled } from '../../features/products/services/productService.js';
import { formatCurrency } from '../../utils/formatters.js';
import Logo from '../common/Logo.jsx';
import FloatingActions from '../common/FloatingActions.jsx';
import { COLORS, mainLayoutStyles as styles } from '../../styles/index.js';

export default function MainLayout() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const closeDropdownTimer = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!searchTerm.trim() || searchTerm.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearchLoading(true);
      productService
        .getProducts({ search: searchTerm.trim(), limit: 5 }, { signal: controller.signal })
        .then((res) => {
          setSuggestions(res.items || []);
          setShowSuggestions(true);
        })
        .catch((err) => {
          if (!isRequestCanceled(err)) {
            setSuggestions([]);
          }
        })
        .finally(() => setSearchLoading(false));
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchTerm]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (item) => {
    setShowSuggestions(false);
    setSearchTerm('');
    navigate(`/products/${item.slug || item._id}`);
  };

  useEffect(() => {
    return () => {
      if (closeDropdownTimer.current) {
        clearTimeout(closeDropdownTimer.current);
      }
    };
  }, []);

  const openDropdown = () => {
    if (closeDropdownTimer.current) {
      clearTimeout(closeDropdownTimer.current);
      closeDropdownTimer.current = null;
    }
    setDropdownOpen(true);
  };

  const closeDropdownDelayed = () => {
    if (closeDropdownTimer.current) {
      clearTimeout(closeDropdownTimer.current);
    }
    closeDropdownTimer.current = setTimeout(() => {
      setDropdownOpen(false);
    }, 150);
  };

  const closeDropdownNow = () => {
    if (closeDropdownTimer.current) {
      clearTimeout(closeDropdownTimer.current);
      closeDropdownTimer.current = null;
    }
    setDropdownOpen(false);
  };

  const productCategoriesMenu = [
    ...FISH_SUBCATEGORIES.filter((c) => c.value !== 'ca-canh').map((c) => ({
      name: c.menuLabel,
      link: c.route || `/products?subCategory=${c.value}`,
    })),
    { name: 'Thức Ăn Cá', link: '/products?category=food' },
  ];

  const handleSearch = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setShowSuggestions(false);
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate('/products');
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div style={styles.wrapper}>
      {/* 1. TOP HEADER */}
      <header style={styles.header}>
        <div style={styles.headerContainer}>
          {/* Logo */}
          <div style={styles.logoWrap}>
            <Logo size={42} showText={true} textColor={COLORS.primary} />
          </div>

          {/* Search Bar */}
          <div ref={searchContainerRef} style={styles.searchContainer}>
            <form onSubmit={handleSearch} style={styles.searchForm}>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                placeholder="Tìm cá cảnh, phụ kiện, thức ăn..."
                style={styles.searchInput}
                onFocusCapture={(e) => {
                  e.target.style.borderColor = COLORS.primary;
                  e.target.style.backgroundColor = COLORS.cardBg;
                }}
                onBlurCapture={(e) => {
                  e.target.style.borderColor = COLORS.border;
                  e.target.style.backgroundColor = COLORS.pageBg;
                }}
              />
              <button type="submit" title="Tìm kiếm" style={styles.searchSubmitBtn}>
                <Search size={16} />
              </button>
            </form>

            {/* Live Search Suggestions Dropdown */}
            {showSuggestions && (
              <div style={styles.suggestionsDropdown}>
                {searchLoading && suggestions.length === 0 ? (
                  <div style={styles.suggestionsEmpty}>Đang tìm kiếm...</div>
                ) : suggestions.length === 0 ? (
                  <div style={styles.suggestionsEmpty}>
                    Không tìm thấy sản phẩm nào khớp với &quot;{searchTerm}&quot;
                  </div>
                ) : (
                  <>
                    <div style={styles.suggestionsCount}>Gợi ý ({suggestions.length})</div>
                    {suggestions.map((item) => (
                      <div
                        key={item._id}
                        onClick={() => handleSelectSuggestion(item)}
                        style={styles.suggestionItem}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = COLORS.pageBg)}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <img
                          src={item.image || 'https://placehold.co/40x40?text=Fish'}
                          alt={item.name}
                          style={styles.suggestionThumb}
                          onError={(e) => {
                            e.currentTarget.src = 'https://placehold.co/40x40?text=Fish';
                          }}
                        />
                        <div style={styles.suggestionInfo}>
                          <p style={styles.suggestionName}>{item.name}</p>
                          <span style={styles.suggestionPrice}>{formatCurrency(item.price)}</span>
                        </div>
                      </div>
                    ))}
                    <div
                      onClick={handleSearch}
                      style={styles.suggestionsViewAll}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = COLORS.subtleBg)}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = COLORS.pageBg)}
                    >
                      Xem tất cả kết quả cho &quot;{searchTerm}&quot; →
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right Action Items */}
          <div style={styles.rightActions}>
            {/* Hotline */}
            <a href="tel:0332127582" style={styles.hotlineLink}>
              <Phone size={15} color={COLORS.primary} />
              <div>
                <span style={styles.hotlineLabel}>Tư vấn 24/7</span>
                <span style={styles.hotlineNumber}>0332 127 582</span>
              </div>
            </a>

            {/* Cart Button */}
            <Link
              to="/cart"
              style={styles.cartBtn}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = COLORS.borderStrong;
                e.currentTarget.style.backgroundColor = COLORS.pageBg;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = COLORS.border;
                e.currentTarget.style.backgroundColor = COLORS.cardBg;
              }}
            >
              <ShoppingBag size={16} color={COLORS.primary} />
              <span>Giỏ hàng</span>
              <span style={styles.cartBadge(totalItems > 0)}>{totalItems}</span>
            </Link>

            {/* Admin Badge */}
            {isAdmin && (
              <Link to="/admin" style={styles.adminBadge}>
                <ShieldCheck size={14} />
                <span>Admin</span>
              </Link>
            )}

            {/* Account */}
            {isAuthenticated ? (
              <div style={styles.accountRow}>
                <Link
                  to={user?._id ? `/profile/${user._id}` : '/profile'}
                  style={styles.accountAvatar}
                  title="Hồ sơ tài khoản"
                >
                  <User size={16} />
                </Link>
                <div style={styles.accountInfo}>
                  <Link
                    to={user?._id ? `/profile/${user._id}` : '/profile'}
                    style={styles.accountNameLink}
                  >
                    {user?.name || 'Tài khoản'}
                  </Link>
                  <button
                    onClick={logout}
                    style={styles.logoutBtn}
                    onMouseEnter={(e) => (e.currentTarget.style.color = COLORS.danger)}
                    onMouseLeave={(e) => (e.currentTarget.style.color = COLORS.textLight)}
                  >
                    <LogOut size={10} /> Đăng xuất
                  </button>
                </div>
              </div>
            ) : (
              <div style={styles.accountRow}>
                <Link
                  to="/login"
                  style={styles.loginBtn}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = COLORS.primary;
                    e.currentTarget.style.color = COLORS.primary;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = COLORS.border;
                    e.currentTarget.style.color = COLORS.textSecondary;
                  }}
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  style={styles.registerBtn}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = COLORS.primaryDark)}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = COLORS.primary)}
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. NAVIGATION BAR */}
      <nav style={styles.nav}>
        <div style={styles.navContainer}>
          <Link to="/" style={styles.navLink(isActive('/'))}>
            Trang chủ
          </Link>

          {/* Danh Sách Sản Phẩm with Dropdown */}
          <div
            style={styles.dropdownTriggerWrap}
            onMouseEnter={openDropdown}
            onMouseLeave={closeDropdownDelayed}
          >
            <Link to="/products" style={styles.navLink(isActive('/products'), true)}>
              <span>Danh mục sản phẩm</span>
              <ChevronDown size={14} />
            </Link>

            {dropdownOpen && (
              <div style={styles.dropdownOuter}>
                <div style={styles.dropdownInner}>
                  {productCategoriesMenu.map((item, idx) => (
                    <Link
                      key={idx}
                      to={item.link}
                      onClick={closeDropdownNow}
                      style={styles.dropdownItem}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = COLORS.pageBg;
                        e.currentTarget.style.color = COLORS.primary;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = COLORS.textSecondary;
                      }}
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link to="/promotions" style={styles.navLink(isActive('/promotions'), true)}>
            <Flame size={14} color={COLORS.primary} />
            <span>Ưu đãi & Khuyến mãi</span>
          </Link>

          <Link to="/tank-models" style={styles.navLink(isActive('/tank-models'))}>
            Mẫu hồ cá
          </Link>

          <Link to="/knowledge" style={styles.navLink(isActive('/knowledge'))}>
            Kinh nghiệm nuôi
          </Link>

          <Link to="/about" style={styles.navLink(isActive('/about'))}>
            Giới thiệu
          </Link>
        </div>
      </nav>

      {/* 3. MAIN CONTENT */}
      <main style={styles.mainContent}>
        <Outlet />
      </main>

      {/* 4. FOOTER */}
      <footer style={styles.footer}>
        <div style={styles.footerGrid}>
          <div>
            <div style={styles.footerBrandRow}>
              <img src="/logo.png" alt="AquaCraft" style={styles.footerLogo} />
              <div>
                <span style={styles.footerBrandText}>AquaCraft</span>
              </div>
            </div>
            <p style={styles.footerDesc}>
              Trang trại sinh vật cảnh và cung cấp các dòng cá thủy sinh thuần chủng, phụ kiện hồ cá đạt tiêu chuẩn tuyển chọn.
            </p>
          </div>

          <div>
            <h4 style={styles.footerHeading}>Thông tin liên hệ</h4>
            <div style={styles.footerContactList}>
              <div style={styles.footerContactRowTop}>
                <MapPin size={15} color={COLORS.primaryLight} style={{ marginTop: '2px', flexShrink: 0 }} />
                <span>TP. Đà Nẵng (Giao hỏa tốc nội thành & 48h toàn quốc)</span>
              </div>
              <div style={styles.footerContactRow}>
                <Phone size={15} color={COLORS.primaryLight} style={{ flexShrink: 0 }} />
                <span>Hotline: 0332 127 582 (Zalo 24/7)</span>
              </div>
              <div style={styles.footerContactRow}>
                <Mail size={15} color={COLORS.primaryLight} style={{ flexShrink: 0 }} />
                <span>Email: support@aquacraft.vn</span>
              </div>
            </div>
          </div>

          <div>
            <h4 style={styles.footerHeading}>Chính sách bán hàng</h4>
            <ul style={styles.footerPolicyList}>
              <li style={styles.footerContactRow}>
                <Check size={14} color={COLORS.primaryLight} style={{ flexShrink: 0 }} />
                <span>Đóng bao oxy 48h giao tận nhà toàn quốc</span>
              </li>
              <li style={styles.footerContactRow}>
                <Check size={14} color={COLORS.primaryLight} style={{ flexShrink: 0 }} />
                <span>Cam kết cá khỏe mạnh 100% khi nhận hàng</span>
              </li>
              <li style={styles.footerContactRow}>
                <Check size={14} color={COLORS.primaryLight} style={{ flexShrink: 0 }} />
                <span>Bảo hành 1 đổi 1 nếu có rủi ro vận chuyển</span>
              </li>
              <li style={styles.footerContactRow}>
                <Check size={14} color={COLORS.primaryLight} style={{ flexShrink: 0 }} />
                <span>Hướng dẫn kỹ thuật dưỡng nước và thuần cá</span>
              </li>
            </ul>
          </div>
        </div>

        <div style={styles.footerBottom}>
          &copy; {new Date().getFullYear()} AquaCraft. Tất cả quyền được bảo lưu.
        </div>
      </footer>

      {/* Floating Action Buttons */}
      <FloatingActions />
    </div>
  );
}
