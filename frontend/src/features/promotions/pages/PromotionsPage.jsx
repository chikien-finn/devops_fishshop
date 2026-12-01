import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Ticket,
  Copy,
  Check,
  Clock,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Gift,
  Fish,
  Layers,
} from 'lucide-react';
import productService, { isRequestCanceled } from '../../products/services/productService.js';
import { orderService } from '../../orders/services/orderService.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { useCart } from '../../cart/hooks/useCart.jsx';
import { COLORS, SHADOWS, promotionsStyles as styles } from '../../../styles/index.js';

const STATIC_VOUCHERS = [
  {
    code: 'AQUACHAO',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 150000,
    maxDiscount: 50000,
    usageLimit: 500,
    usedCount: 42,
    desc: 'Giảm 10% tối đa 50.000đ cho đơn cá cảnh đầu tiên từ 150k',
    tag: 'Khách hàng mới',
    tagColor: COLORS.primary,
  },
  {
    code: 'FREESHIPDN',
    discountType: 'fixed',
    discountValue: 30000,
    minOrderAmount: 200000,
    maxDiscount: 30000,
    usageLimit: 1000,
    usedCount: 185,
    desc: 'Miễn phí giao hàng hỏa tốc 1 - 2h tại nội thành Đà Nẵng',
    tag: 'Freeship hỏa tốc',
    tagColor: COLORS.success,
  },
  {
    code: 'VIPTHUYSINH',
    discountType: 'fixed',
    discountValue: 50000,
    minOrderAmount: 500000,
    maxDiscount: 50000,
    usageLimit: 300,
    usedCount: 88,
    desc: 'Giảm ngay 50.000đ cho đơn hàng phụ kiện hồ kính từ 500k',
    tag: 'Hồ & Thiết bị',
    tagColor: COLORS.warning,
  },
  {
    code: 'AQUAPRO',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 1000000,
    maxDiscount: 200000,
    usageLimit: 200,
    usedCount: 37,
    desc: 'Giảm 15% tối đa 200.000đ cho đơn sỉ/lẻ cá cảnh cao cấp từ 1 triệu',
    tag: 'VIP Member',
    tagColor: COLORS.purple,
  },
];

const PROMO_COMBOS = [
  {
    id: 'combo-1',
    name: 'Combo Hồ Kính Để Bàn Khởi Nghiệp (Tặng 5 Cá Neon)',
    image: 'https://images.unsplash.com/photo-1546026423-cc4642628d2b?w=600&auto=format&fit=crop&q=80',
    originalPrice: 420000,
    salePrice: 299000,
    discountBadge: 'Tiết kiệm 121K',
    items: [
      'Bể Kính Siêu Trong Ultra Clear 30x20x20cm (5 Ly vát cạnh)',
      'Lọc Thác Treo Mini Sobo WP-303H tích hợp hút váng',
      'Đèn Kẹp Bàn Thủy Sinh WRGB 15W siêu sáng',
      'Tặng kèm: 5 chú cá Neon Bụng Đỏ khỏe mạnh',
    ],
  },
  {
    id: 'combo-2',
    name: 'Combo Đàn Cá Neon & Dọn Bể Thần Tốc (Tặng Cám Dinh Dưỡng)',
    image: 'https://images.unsplash.com/photo-1520302630591-fd1c66edc19d?w=600&auto=format&fit=crop&q=80',
    originalPrice: 260000,
    salePrice: 185000,
    discountBadge: 'Tiết kiệm 75K',
    items: [
      '10 chú Cá Neon Bạc & Neon Hoàng Đế bơi đàn rực rỡ',
      '2 chú Cá Chuột Vệ Sinh Hồ dọn thức ăn thừa',
      '1 Hũ Cám Hạt Nổi Cao Cấp Hikari tăng màu',
      'Đóng túi oxy 3 lớp an toàn giao nhanh Đà Nẵng',
    ],
  },
  {
    id: 'combo-3',
    name: 'Combo Hồ Biotop Thác Nước & Khí CO2 Chuyên Sâu',
    image: 'https://images.unsplash.com/photo-1524704654690-b56c05c78a00?w=600&auto=format&fit=crop&q=80',
    originalPrice: 850000,
    salePrice: 650000,
    discountBadge: 'Tiết kiệm 200K',
    items: [
      'Bể Kính Đúc Uốn Cạnh Bo Tròn Liền Khối 40x25x25cm (8 Ly)',
      'Lọc Thùng Ngoài SunSun HW-603B êm ái tuần hoàn',
      'Bình Khí CO2 Nhôm Đúc 1L van điện Mufan',
      'Tặng kèm: Phân nền thủy sinh Gex Soil Nhật Bản (Túi 2kg)',
    ],
  },
];

export default function PromotionsPage() {
  const [coupons, setCoupons] = useState(STATIC_VOUCHERS);
  const [saleProducts, setSaleProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 35, seconds: 20 });
  const { addToCart } = useCart();

  // Countdown timer to midnight
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 23, minutes: 59, seconds: 59 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch active coupons from backend
  useEffect(() => {
    orderService
      .getActiveCoupons()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const merged = data.map((c) => {
            const found = STATIC_VOUCHERS.find((sv) => sv.code === c.code);
            return {
              ...c,
              desc:
                found?.desc ||
                (c.discountType === 'percentage'
                  ? `Giảm ${c.discountValue}% cho đơn từ ${formatCurrency(c.minOrderAmount)}`
                  : `Giảm ${formatCurrency(c.discountValue)} cho đơn từ ${formatCurrency(c.minOrderAmount)}`),
              tag:
                found?.tag ||
                (c.discountType === 'percentage'
                  ? `Giảm ${c.discountValue}%`
                  : `Giảm ${formatCurrency(c.discountValue)}`),
              tagColor: found?.tagColor || COLORS.primary,
            };
          });
          setCoupons(merged);
        }
      })
      .catch(() => {
        // Keep static fallback
      });
  }, []);

  // Fetch flash sale products
  useEffect(() => {
    const controller = new AbortController();
    setLoadingProducts(true);

    productService
      .getProducts({ sale: 'true', limit: 8, sort: 'newest' }, { signal: controller.signal })
      .then((res) => {
        setSaleProducts(res.items || []);
        setLoadingProducts(false);
      })
      .catch((err) => {
        if (isRequestCanceled(err)) return;
        setLoadingProducts(false);
      });

    return () => controller.abort();
  }, []);

  const handleCopyCode = async (code) => {
    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = code;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    try {
      localStorage.setItem('aquacraft_copied_coupon', code);
    } catch {
      // Ignore storage errors
    }

    setCopiedCode(code);
    setToastMessage(`Đã sao chép mã "${code}"! Áp dụng tại Giỏ hàng.`);
    setTimeout(() => setCopiedCode(null), 2500);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAddComboToCart = (combo) => {
    const dummyProduct = {
      _id: combo.id,
      name: combo.name,
      price: combo.salePrice,
      images: [combo.image],
      stock: 50,
    };
    addToCart(dummyProduct, 1);
    setToastMessage(`Đã thêm "${combo.name}" vào giỏ hàng!`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleAddProductToCart = (p) => {
    addToCart(p, 1);
    setToastMessage(`Đã thêm "${p.name}" vào giỏ hàng!`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  return (
    <div style={styles.page}>
      {/* Toast Alert */}
      {toastMessage && (
        <div style={styles.toast}>
          <Sparkles size={16} color={COLORS.primaryLight} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. HERO BANNER & FLASH SALE COUNTDOWN */}
      <section style={styles.heroSection}>
        <div style={styles.heroDecoCircle} />

        <div style={styles.heroInner}>
          <div style={styles.heroBadge}>
            <Flame size={14} color={COLORS.warningBright} />
            <span>Đại Tiệc Ưu Đãi AquaCraft Đà Nẵng</span>
          </div>

          <h1 style={styles.heroTitle}>
            Tuần Lễ Vàng Cá Cảnh & Thủy Sinh — Giảm Đến 50%
          </h1>

          <p style={styles.heroDesc}>
            Săn deal cá cảnh thuần dưỡng, tép thủy sinh, hồ kính siêu trong và phụ kiện chính hãng với mức giá hấp dẫn nhất. Hỗ trợ giao hỏa tốc 1 - 2 giờ tại Đà Nẵng, bảo hành cá sống 100%.
          </p>

          <div style={styles.heroControls}>
            <div style={styles.countdownBox}>
              <Clock size={16} color={COLORS.primaryLight} />
              <span style={styles.countdownLabel}>Flash Sale kết thúc sau:</span>
              <div style={styles.countdownDigits}>
                <span style={styles.countdownUnit}>{String(timeLeft.hours).padStart(2, '0')}</span>
                <span>:</span>
                <span style={styles.countdownUnit}>{String(timeLeft.minutes).padStart(2, '0')}</span>
                <span>:</span>
                <span style={styles.countdownUnit}>{String(timeLeft.seconds).padStart(2, '0')}</span>
              </div>
            </div>

            <a
              href="#voucher-hub"
              style={styles.heroPrimaryBtn}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <Ticket size={16} />
              <span>Thu thập mã giảm giá</span>
            </a>

            <a href="#flash-sale" style={styles.heroSecondaryBtn}>
              <span>Xem cá sale sốc</span>
              <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </section>

      {/* 2. KHO MÃ GIẢM GIÁ (VOUCHER HUB) */}
      <section id="voucher-hub" style={styles.voucherSection}>
        <div style={styles.sectionHeaderRow}>
          <div>
            <h2 style={styles.sectionTitle}>
              <Ticket size={22} color={COLORS.primary} />
              <span>Kho Mã Giảm Giá Hôm Nay</span>
            </h2>
            <p style={styles.sectionSubtitle}>
              Sao chép mã voucher và dán tại bước thanh toán Giỏ hàng để nhận chiết khấu trực tiếp.
            </p>
          </div>
        </div>

        <div style={styles.voucherGrid}>
          {coupons.map((coupon) => {
            const isCopied = copiedCode === coupon.code;
            const percentUsed = coupon.usageLimit
              ? Math.min(100, Math.round((coupon.usedCount / coupon.usageLimit) * 100))
              : 50;

            return (
              <div
                key={coupon.code}
                style={styles.voucherCard}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = COLORS.primary;
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = COLORS.borderStrong;
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div>
                  <div style={styles.voucherTopRow}>
                    <span style={styles.voucherTag(coupon.tagColor)}>
                      {coupon.tag || 'Mã ưu đãi'}
                    </span>
                    <span style={styles.voucherRemaining}>
                      {coupon.usageLimit ? `Còn ${coupon.usageLimit - coupon.usedCount} lượt` : 'Đang áp dụng'}
                    </span>
                  </div>

                  <div style={styles.voucherDiscountRow}>
                    <span style={styles.voucherDiscountText}>
                      {coupon.discountType === 'percentage'
                        ? `GIẢM ${coupon.discountValue}%`
                        : `GIẢM ${formatCurrency(coupon.discountValue)}`}
                    </span>
                  </div>

                  <p style={styles.voucherDesc}>{coupon.desc}</p>
                </div>

                <div>
                  <div style={styles.progressWrap}>
                    <div style={styles.progressMeta}>
                      <span>Đã dùng: {percentUsed}%</span>
                      <span>HSD: 31/12/2026</span>
                    </div>
                    <div style={styles.progressTrack}>
                      <div style={styles.progressFill(percentUsed)} />
                    </div>
                  </div>

                  <div style={styles.codeRow}>
                    <div style={styles.codeBox}>{coupon.code}</div>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(coupon.code)}
                      style={styles.copyBtn(isCopied)}
                    >
                      {isCopied ? <Check size={14} /> : <Copy size={14} />}
                      <span>{isCopied ? 'Đã lưu' : 'Sao chép'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. CÁC GÓI COMBO TIẾT KIỆM (COMBO DEALS) */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <Layers size={22} color={COLORS.primary} />
            <span>Gói Combo Thủy Sinh Tiết Kiệm (Trọn Gói)</span>
          </h2>
          <p style={styles.sectionSubtitle}>
            Setup hồ cá đầy đủ thiết bị và sinh vật cảnh với chi phí tối ưu nhất, nhận hàng là chơi ngay.
          </p>
        </div>

        <div style={styles.comboGrid}>
          {PROMO_COMBOS.map((combo) => (
            <div
              key={combo.id}
              style={styles.comboCard}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-3px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              <div style={styles.comboImageWrap}>
                <img
                  src={combo.image}
                  alt={combo.name}
                  loading="lazy"
                  style={styles.coverImage}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/fish_neon.jpg';
                  }}
                />
                <span style={styles.comboBadge}>{combo.discountBadge}</span>
              </div>

              <div style={styles.comboBody}>
                <div>
                  <h3 style={styles.comboTitle}>{combo.name}</h3>

                  <ul style={styles.comboList}>
                    {combo.items.map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ul>
                </div>

                <div style={styles.comboFooter}>
                  <div>
                    <span style={styles.comboOldPrice}>
                      {formatCurrency(combo.originalPrice)}
                    </span>
                    <span style={styles.comboSalePrice}>
                      {formatCurrency(combo.salePrice)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddComboToCart(combo)}
                    style={styles.comboBuyBtn}
                  >
                    <ShoppingBag size={14} />
                    <span>Mua combo</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. DANH SÁCH CÁ CẢNH & PHỤ KIỆN FLASH SALE */}
      <section id="flash-sale" style={styles.section}>
        <div style={styles.sectionHeaderRow}>
          <div>
            <h2 style={styles.sectionTitle}>
              <Flame size={22} color={COLORS.danger} />
              <span>Sản Phẩm Đang Flash Sale Hôm Nay</span>
            </h2>
            <p style={styles.sectionSubtitle}>
              Giá sốc giới hạn số lượng trong ngày, bảo hành cá sống 100% khi mở thùng tại Đà Nẵng.
            </p>
          </div>

          <Link to="/products?sale=true" style={styles.viewAllLink}>
            <span>Xem tất cả sản phẩm sale</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {loadingProducts ? (
          <div style={styles.loadingBox}>
            <Fish size={36} color={COLORS.primary} style={styles.loadingIcon} />
            Đang tải sản phẩm khuyến mãi...
          </div>
        ) : saleProducts.length === 0 ? (
          <div style={styles.emptyBox}>
            Hiện chưa có thêm sản phẩm flash sale nào trong danh mục.
          </div>
        ) : (
          <div style={styles.saleGrid}>
            {saleProducts.map((p) => {
              const oldPrice = p.oldPrice ? Number(p.oldPrice) : null;
              const hasOld = oldPrice && oldPrice > p.price;

              return (
                <div
                  key={p._id}
                  style={styles.saleCard}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = SHADOWS.elevated;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(15, 23, 42, 0.03)';
                  }}
                >
                  <Link to={`/products/${p.slug || p._id}`} style={styles.saleImageLink}>
                    <img
                      src={p.images?.[0] || '/fish_neon.jpg'}
                      alt={p.name}
                      loading="lazy"
                      style={styles.coverImage}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/fish_neon.jpg';
                      }}
                    />

                    {p.discount && (
                      <span style={styles.saleDiscountBadge}>{p.discount}</span>
                    )}
                  </Link>

                  <div style={styles.saleBody}>
                    <div>
                      <h4 style={styles.saleTitle}>
                        <Link to={`/products/${p.slug || p._id}`} style={styles.saleTitleLink}>
                          {p.name}
                        </Link>
                      </h4>
                    </div>

                    <div style={styles.saleFooter}>
                      <div style={styles.salePriceRow}>
                        <span style={styles.salePrice}>{formatCurrency(p.price)}</span>
                        {hasOld && (
                          <span style={styles.saleOldPrice}>{formatCurrency(oldPrice)}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddProductToCart(p)}
                        style={styles.saleBuyBtn}
                      >
                        <ShoppingBag size={13} />
                        <span>Chọn mua</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. CHÍNH SÁCH ĐẶC QUYỀN AQUACRAFT */}
      <section style={styles.perksSection}>
        <div style={styles.perksHeader}>
          <h3 style={styles.perksTitle}>Đặc Quyền Mua Sắm Tại AquaCraft Đà Nẵng</h3>
          <p style={styles.perksSubtitle}>
            Chúng tôi cam kết chất lượng sinh vật cảnh và dịch vụ chăm sóc tốt nhất cho hồ cá của bạn
          </p>
        </div>

        <div style={styles.perksGrid}>
          <div style={styles.perkItem}>
            <div style={styles.perkIconBox(COLORS.primaryRing, COLORS.primary)}>
              <Truck size={20} />
            </div>
            <div>
              <h4 style={styles.perkTitle}>Giao Hỏa Tốc 1 - 2H</h4>
              <p style={styles.perkDesc}>
                Đóng oxy 3 lớp, giữ nhiệt an toàn đến tận tay tại nội thành Đà Nẵng.
              </p>
            </div>
          </div>

          <div style={styles.perkItem}>
            <div style={styles.perkIconBox(COLORS.successSoft, COLORS.success)}>
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 style={styles.perkTitle}>Bảo Hành Cá Sống 100%</h4>
              <p style={styles.perkDesc}>
                Quay video khi khui thùng, hoàn tiền hoặc đổi bù cá mới ngay lập tức nếu có rủi ro.
              </p>
            </div>
          </div>

          <div style={styles.perkItem}>
            <div style={styles.perkIconBox(COLORS.warningSoft, COLORS.warning)}>
              <RotateCcw size={20} />
            </div>
            <div>
              <h4 style={styles.perkTitle}>Đổi Trả Phụ Kiện 7 Ngày</h4>
              <p style={styles.perkDesc}>
                Lỗi 1 đổi 1 trong 7 ngày đối với máy lọc, máy sủi oxy và đèn thủy sinh.
              </p>
            </div>
          </div>

          <div style={styles.perkItem}>
            <div style={styles.perkIconBox(COLORS.purpleSoft, COLORS.purple)}>
              <Gift size={20} />
            </div>
            <div>
              <h4 style={styles.perkTitle}>Tích Điểm VIP Member</h4>
              <p style={styles.perkDesc}>
                Tích lũy 5% cho mỗi đơn hàng để đổi voucher giảm giá vào các đợt mua tiếp theo.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
