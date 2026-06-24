"use client";

import { useState, useEffect, useCallback } from "react";
import { Cormorant_Garamond } from "next/font/google";
import { getCart, updateCartItem, removeFromCart, applyCoupon, removeCoupon } from "@/app/api/graphql/Transaction";
import Link from "next/link";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

// ─── Types ────────────────────────────────────────────────────────────────────
type CartItem = {
  key: string;
  quantity: number;
  extraData?: { key: string; value: string }[];
  product: {
    node: {
      id: string;
      name: string;
      slug: string;
      price?: string;
      image?: { sourceUrl: string };
    };
  };
};

type Cart = {
  contents: { nodes: CartItem[] };
  subtotal: string;
  total: string;
  appliedCoupons: { code: string; discountAmount: string }[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (val?: string) => {
  if (!val) return "Rp 0";
  const num = parseFloat(val.replace(/[^0-9.]/g, ""));
  if (isNaN(num)) return val;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(num);
};

// ─── Cart Item Row ────────────────────────────────────────────────────────────
function CartItemRow({
  item,
  onUpdateQty,
  onRemove,
  loading,
}: {
  item: CartItem;
  onUpdateQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  loading: boolean;
}) {
  const product = item.product.node;

  return (
    <div style={styles.itemRow} className="cart-item-row">
      {/* Image */}
      <Link href={`/products/${product.slug}`} style={{ textDecoration: "none", flexShrink: 0 }}>
        <div style={styles.itemImgWrap} className="cart-item-img">
          {product.image?.sourceUrl ? (
            <img src={product.image.sourceUrl} alt={product.name} style={styles.itemImg} />
          ) : (
            <div style={{ width: "100%", height: "100%", background: "#f5f3ef" }} />
          )}
        </div>
      </Link>

      {/* Info */}
      <div style={styles.itemInfo} className="cart-item-info">
        <Link href={`/products/${product.slug}`} style={styles.itemName}>
          {product.name}
        </Link>
        <p style={styles.itemPrice}>{fmt(product.price)}</p>
      </div>

      {/* Qty */}
      <div style={styles.qtyWrap} className="cart-qty-wrap">
        <button
          style={styles.qtyBtn}
          onClick={() => onUpdateQty(item.key, item.quantity - 1)}
          disabled={loading || item.quantity <= 1}
        >
          −
        </button>
        <span style={styles.qtyNum}>{item.quantity}</span>
        <button
          style={styles.qtyBtn}
          onClick={() => onUpdateQty(item.key, item.quantity + 1)}
          disabled={loading}
        >
          +
        </button>
      </div>

      {/* Subtotal */}
      <div style={styles.itemSubtotal} className="cart-item-subtotal">
        {product.price && fmt(String(parseFloat(product.price.replace(/[^0-9.]/g, "")) * item.quantity))}
      </div>

      {/* Remove */}
      <button
        style={styles.removeBtn}
        onClick={() => onRemove(item.key)}
        disabled={loading}
        aria-label="Hapus item"
        className="cart-remove-btn"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  const fetchCart = useCallback(async () => {
    try {
      const data = await getCart();
      setCart(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  const handleUpdateQty = async (key: string, qty: number) => {
    if (qty < 1) return;
    setMutating(true);
    try {
      await updateCartItem(key, qty);
      await fetchCart();
    } catch (e) {
      console.error(e);
    }
    setMutating(false);
  };

  const handleRemove = async (key: string) => {
    setMutating(true);
    try {
      await removeFromCart([key]);
      await fetchCart();
    } catch (e) {
      console.error(e);
    }
    setMutating(false);
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      await applyCoupon(couponCode.trim());
      await fetchCart();
      setCouponCode("");
    } catch (e: any) {
      setCouponError("Kupon tidak valid atau sudah digunakan.");
    }
    setCouponLoading(false);
  };

  const handleRemoveCoupon = async (code: string) => {
    setCouponLoading(true);
    try {
      await removeCoupon(code);
      await fetchCart();
    } catch (e) {
      console.error(e);
    }
    setCouponLoading(false);
  };

  const items = cart?.contents?.nodes || [];

  // ── Loading ──
  if (loading) {
    return (
      <div style={styles.page}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={styles.skeletonRow} />
          ))}
        </div>
      </div>
    );
  }

  // ── Empty ──
  if (items.length === 0) {
    return (
      <div style={styles.page}>
        <div style={styles.empty}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ddd" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
          <p className={cormorant.className} style={styles.emptyTitle}>
            Keranjang Anda kosong
          </p>
          <p style={styles.emptyText}>Temukan produk yang Anda suka dan tambahkan ke keranjang.</p>
          <Link href="/products" style={styles.shopBtn}>Mulai Belanja</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page} className="cart-page">
      <style>{cartResponsiveStyles}</style>
      {/* Header */}
      <div style={styles.pageHeader} className="cart-page-header">
        <h1 className={cormorant.className} style={styles.pageTitle}>
          Keranjang
        </h1>
        <p style={styles.itemCount}>{items.length} item</p>
      </div>

      <div style={styles.layout} className="cart-layout">
        {/* ── Items ── */}
        <div style={styles.itemsCol}>
          {/* Column headers */}
          <div style={styles.tableHeader} className="cart-table-header">
            <span style={{ flex: 1 }}>Produk</span>
            <span style={{ width: 110, textAlign: "center" as const }}>Jumlah</span>
            <span style={{ width: 100, textAlign: "right" as const }}>Subtotal</span>
            <span style={{ width: 32 }} />
          </div>

          <div style={styles.itemList}>
            {items.map((item) => (
              <CartItemRow
                key={item.key}
                item={item}
                onUpdateQty={handleUpdateQty}
                onRemove={handleRemove}
                loading={mutating}
              />
            ))}
          </div>

          {/* Continue shopping */}
          <Link href="/products" style={styles.continueLink}>
            ← Lanjutkan Belanja
          </Link>
        </div>

        {/* ── Summary ── */}
<div style={styles.summaryCol} className="cart-summary-col">
          <p style={styles.summaryTitle}>Ringkasan Pesanan</p>

          <div style={styles.summaryRow}>
            <span style={styles.summaryLabel}>Subtotal</span>
            <span style={styles.summaryValue}>{cart?.subtotal}</span>
          </div>

          {/* Applied coupons */}
          {cart?.appliedCoupons?.map((coupon) => (
            <div key={coupon.code} style={styles.summaryRow}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={styles.couponTag}>{coupon.code}</span>
                <button
                  style={styles.removeCouponBtn}
                  onClick={() => handleRemoveCoupon(coupon.code)}
                  disabled={couponLoading}
                >
                  ✕
                </button>
              </div>
              <span style={{ ...styles.summaryValue, color: "#065f46" }}>
                −{coupon.discountAmount}
              </span>
            </div>
          ))}

          <div style={styles.divider} />

          <div style={{ ...styles.summaryRow, marginBottom: 20 }}>
            <span style={{ ...styles.summaryLabel, fontWeight: 600, color: "#111" }}>Total</span>
            <span style={{ ...styles.summaryValue, fontSize: 18, fontWeight: 600, color: "#111" }}>
              {cart?.total}
            </span>
          </div>

          {/* Coupon input */}
          <div style={styles.couponWrap}>
            <input
              type="text"
              placeholder="Kode kupon"
              value={couponCode}
              onChange={(e) => { setCouponCode(e.target.value); setCouponError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
              style={styles.couponInput}
              onFocus={(e) => { e.currentTarget.style.borderColor = "#111"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "#e0e0e0"; }}
            />
            <button
              style={styles.couponBtn}
              onClick={handleApplyCoupon}
              disabled={couponLoading || !couponCode.trim()}
            >
              {couponLoading ? "..." : "Pakai"}
            </button>
          </div>
          {couponError && <p style={styles.couponError}>{couponError}</p>}

          {/* Checkout button */}
          <Link href="/checkout" style={styles.checkoutBtn}>
            Lanjut ke Checkout
          </Link>

          {/* Trust note */}
          <p style={styles.trustNote}>
            🚚 Gratis ongkir ke seluruh Indonesia
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles: { [key: string]: React.CSSProperties } = {
  page: {
    maxWidth: "1100px",
    margin: "0 auto",
    padding: "100px 32px 80px",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  },
  skeletonRow: {
    height: "80px",
    background: "#f5f5f5",
    borderRadius: "8px",
    animation: "pulse 1.4s ease infinite",
  },
  pageHeader: {
    display: "flex",
    alignItems: "baseline",
    gap: 16,
    marginBottom: 32,
  },
  pageTitle: {
    fontSize: "40px",
    fontWeight: 400,
    color: "#111",
    margin: 0,
    lineHeight: 1,
  },
  itemCount: {
    fontSize: "12px",
    color: "#aaa",
    letterSpacing: "0.08em",
  },
  layout: {
    display: "grid",
    gridTemplateColumns: "1fr 320px",
    gap: "48px",
    alignItems: "flex-start",
  },
  itemsCol: {
    display: "flex",
    flexDirection: "column",
    gap: "0",
  },
  tableHeader: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "0 0 12px",
    borderBottom: "0.5px solid #ebebeb",
    fontSize: "9px",
    fontWeight: 600,
    letterSpacing: "0.14em",
    textTransform: "uppercase" as const,
    color: "#aaa",
    marginBottom: 0,
  },
  itemList: {
    display: "flex",
    flexDirection: "column",
  },
  itemRow: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    padding: "20px 0",
    borderBottom: "0.5px solid #f0f0f0",
  },
  itemImgWrap: {
    width: "80px",
    height: "80px",
    borderRadius: "6px",
    overflow: "hidden",
    background: "#f5f3ef",
    flexShrink: 0,
  },
  itemImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
  itemInfo: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    minWidth: 0,
  },
  itemName: {
    fontSize: "13px",
    fontWeight: 500,
    color: "#111",
    textDecoration: "none",
    letterSpacing: "0.02em",
    lineHeight: 1.5,
  },
  itemPrice: {
    fontSize: "12px",
    color: "#aaa",
  },
  qtyWrap: {
    display: "flex",
    alignItems: "center",
    border: "0.5px solid #e0e0e0",
    borderRadius: "4px",
    overflow: "hidden",
    width: 110,
    flexShrink: 0,
  },
  qtyBtn: {
    width: "32px",
    height: "36px",
    border: "none",
    background: "transparent",
    fontSize: "16px",
    cursor: "pointer",
    color: "#555",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyNum: {
    flex: 1,
    textAlign: "center" as const,
    fontSize: "13px",
    fontWeight: 500,
    color: "#111",
  },
  itemSubtotal: {
    width: 100,
    textAlign: "right" as const,
    fontSize: "13px",
    fontWeight: 500,
    color: "#111",
    flexShrink: 0,
  },
  removeBtn: {
    width: 32,
    height: 32,
    border: "none",
    background: "none",
    cursor: "pointer",
    color: "#bbb",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "4px",
    flexShrink: 0,
    transition: "color 0.15s ease",
  },
  continueLink: {
    display: "inline-block",
    marginTop: "24px",
    fontSize: "12px",
    color: "#888",
    textDecoration: "none",
    letterSpacing: "0.04em",
  },

  // Summary
  summaryCol: {
    background: "#fafafa",
    border: "0.5px solid #ebebeb",
    borderRadius: "8px",
    padding: "24px",
    position: "sticky",
    top: "120px",
  },
  summaryTitle: {
    fontSize: "10px",
    fontWeight: 600,
    letterSpacing: "0.16em",
    textTransform: "uppercase" as const,
    color: "#aaa",
    marginBottom: "20px",
  },
  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },
  summaryLabel: {
    fontSize: "12px",
    color: "#888",
  },
  summaryValue: {
    fontSize: "13px",
    color: "#555",
    fontWeight: 400,
  },
  divider: {
    borderTop: "0.5px solid #ebebeb",
    margin: "16px 0",
  },

  // Coupon
  couponWrap: {
    display: "flex",
    gap: "8px",
    marginBottom: "6px",
  },
  couponInput: {
    flex: 1,
    padding: "9px 12px",
    fontSize: "12px",
    color: "#111",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    background: "#fff",
    borderWidth: "0.5px",
    borderStyle: "solid",
    borderColor: "#e0e0e0",
    borderRadius: "4px",
    outline: "none",
    transition: "border-color 0.15s ease",
  },
  couponBtn: {
    padding: "0 14px",
    background: "#fff",
    borderWidth: "0.5px",
    borderStyle: "solid",
    borderColor: "#e0e0e0",
    borderRadius: "4px",
    fontSize: "11px",
    fontWeight: 600,
    color: "#111",
    cursor: "pointer",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    letterSpacing: "0.06em",
  },
  couponTag: {
    fontSize: "10px",
    fontWeight: 600,
    color: "#065f46",
    background: "#d1fae5",
    padding: "2px 8px",
    borderRadius: "20px",
    letterSpacing: "0.08em",
  },
  removeCouponBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: "11px",
    color: "#aaa",
    padding: "0 2px",
  },
  couponError: {
    fontSize: "11px",
    color: "#dc2626",
    marginBottom: "12px",
  },
  checkoutBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "48px",
    background: "#111",
    color: "#fff",
    textDecoration: "none",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.12em",
    textTransform: "uppercase" as const,
    borderRadius: "4px",
    marginTop: "20px",
    marginBottom: "12px",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    transition: "background 0.2s ease",
    boxSizing: "border-box" as const,
  },
  trustNote: {
    fontSize: "11px",
    color: "#aaa",
    textAlign: "center" as const,
    lineHeight: 1.5,
  },

  // Empty
  empty: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "50vh",
    gap: "12px",
    textAlign: "center" as const,
  },
  emptyTitle: {
    fontSize: "32px",
    fontWeight: 400,
    color: "#111",
    marginTop: "8px",
  },
  emptyText: {
    fontSize: "13px",
    color: "#aaa",
    maxWidth: "320px",
    lineHeight: 1.6,
  },
  shopBtn: {
    display: "inline-block",
    marginTop: "8px",
    padding: "12px 32px",
    background: "#111",
    color: "#fff",
    textDecoration: "none",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.12em",
    textTransform: "uppercase" as const,
    borderRadius: "2px",
  },
};

// Responsive CSS
const cartResponsiveStyles = `
  @media (max-width: 768px) {
    .cart-page { padding: 80px 16px 60px !important; }
    .cart-layout { grid-template-columns: 1fr !important; gap: 32px !important; }
    .cart-table-header { display: none !important; }
    .cart-item-row { flex-wrap: wrap !important; gap: 12px !important; padding: 16px 36px 16px 0 !important; position: relative !important; align-items: flex-start !important; }
    .cart-item-img { width: 64px !important; height: 64px !important; }
    .cart-item-info { flex: 1 !important; min-width: 0 !important; padding-right: 32px !important; }
    .cart-item-info a { font-size: 14px !important; font-weight: 600 !important; }
    .cart-qty-wrap { width: 120px !important; margin-left: 76px !important; }
    .cart-qty-wrap button { width: 40px !important; height: 40px !important; font-size: 18px !important; }
    .cart-qty-wrap span { font-size: 15px !important; }
    .cart-item-subtotal { width: auto !important; text-align: left !important; font-size: 14px !important; font-weight: 600 !important; margin-left: 12px !important; align-self: center !important; }
    .cart-remove-btn { position: absolute !important; top: 16px !important; right: 8px !important; }
    .cart-page-header h1 { font-size: 28px !important; }
    .cart-summary-col { position: static !important; }
  }
`;