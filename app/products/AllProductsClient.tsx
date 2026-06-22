"use client";

import { useState, useMemo, useEffect } from "react";
import { Roboto } from "next/font/google";
import ProductCard from "@/components/ProductCard";
import Breadcrumb from "@/components/Breadcrumbs";

const sliderCSS = `
  input[type='range'].price-slider {
    -webkit-appearance: none;
    appearance: none;
    pointer-events: none;
    background: transparent;
    width: 100%;
    height: 100%;
    position: absolute;
    top: 0;
    left: 0;
    margin: 0;
  }
  input[type='range'].price-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #111;
    cursor: pointer;
    pointer-events: all;
    border: none;
    position: relative;
    z-index: 2;
  }
  input[type='range'].price-slider::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #111;
    cursor: pointer;
    pointer-events: all;
    border: none;
  }
  input[type='range'].price-slider::-ms-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #111;
    cursor: pointer;
    pointer-events: all;
  }
  input[type='range'].price-slider::-webkit-slider-runnable-track {
    background: transparent;
    border: none;
  }
  input[type='range'].price-slider::-moz-range-track {
    background: transparent;
    border: none;
  }
`;

const responsiveStyles = `
  @media (max-width: 768px) {
    .products-page { padding: 20px 16px !important; }
    .products-page h1 { font-size: 22px !important; margin-bottom: 20px !important; }
    .mobile-filter-btn { display: flex !important; }
    .sidebar-desktop {
      display: none !important;
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      bottom: 0 !important;
      width: 280px !important;
      z-index: 2000 !important;
      background: #fff !important;
      padding: 24px 20px !important;
      box-shadow: 4px 0 24px rgba(0,0,0,0.12) !important;
      overflow-y: auto !important;
    }
    .sidebar-mobile-open { display: block !important; }
    .sidebar-close-btn { display: flex !important; }
    .products-body { flex-direction: column !important; gap: 0 !important; }
    .sort-select { font-size: 10px !important; padding: 4px 24px 4px 8px !important; }
    .products-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 12px !important; }
  }
`;

const roboto = Roboto({
  subsets: ["latin"],
  weight: "600",
});

type Product = {
  id?: string;
  name: string;
  slug: string;
  price?: string;
  regularPrice?: string;
  salePrice?: string;
  onSale?: boolean;
  stockStatus?: string;
  image?: string;
  category?: string;
};

type Props = {
  products: Product[];
  search?: string;
};

const SORT_OPTIONS = [
  { value: "default",    label: "Default" },
  { value: "price-asc",  label: "Harga: Terendah" },
  { value: "price-desc", label: "Harga: Tertinggi" },
  { value: "name-asc",   label: "Nama: A–Z" },
  { value: "name-desc",  label: "Nama: Z–A" },
];

const parsePrice = (val?: string) => {
  if (!val) return 0;
  return parseFloat(val.replace(/[^0-9.]/g, "")) || 0;
};

const fmtPrice = (val: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val);

export default function AllProductsClient({ products, search }: Props) {
  const [saleFilter, setSaleFilter] = useState<"all" | "on-sale" | "not-sale">("all");
  const [sort, setSort] = useState("default");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // price range
  const allPrices = useMemo(() => products.map((p) => parsePrice(p.price)).filter((v) => v > 0), [products]);
  const minPrice = useMemo(() => allPrices.length ? Math.min(...allPrices) : 0, [allPrices]);
  const maxPrice = useMemo(() => allPrices.length ? Math.max(...allPrices) : 0, [allPrices]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 0]);
  const [priceReady, setPriceReady] = useState(false);

  // Reset price range when products change (e.g., new search results)
  useEffect(() => {
    setPriceReady(false);
    setPriceRange([0, 0]);
  }, [search]);

  useEffect(() => {
    if (!priceReady && allPrices.length > 0) {
      setPriceRange([minPrice, maxPrice]);
      setPriceReady(true);
    }
  }, [minPrice, maxPrice, allPrices.length, priceReady]);

  const filtered = useMemo(() => {
    let list = [...products];

    // filter sale
    if (saleFilter === "on-sale") list = list.filter((p) => p.onSale);
    if (saleFilter === "not-sale") list = list.filter((p) => !p.onSale);

    // filter price
    if (priceReady) {
      list = list.filter((p) => {
        const price = parsePrice(p.price);
        return price >= priceRange[0] && price <= priceRange[1];
      });
    }

    // sort
    switch (sort) {
      case "price-asc":  list.sort((a, b) => parsePrice(a.price) - parsePrice(b.price)); break;
      case "price-desc": list.sort((a, b) => parsePrice(b.price) - parsePrice(a.price)); break;
      case "name-asc":   list.sort((a, b) => a.name.localeCompare(b.name)); break;
      case "name-desc":  list.sort((a, b) => b.name.localeCompare(a.name)); break;
    }

    return list;
  }, [products, sort, saleFilter, priceRange, priceReady]);

  return (
    <div style={styles.page} className="products-page">
      <style>{sliderCSS}</style>
      <style>{responsiveStyles}</style>

      {/* Breadcrumb */}
      <div style={styles.breadcrumbWrap}>
        <Breadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            search ? { label: `Hasil Pencarian: '${search}'` } : { label: "All Products" },
          ]}
        />
      </div>

      {/* Title */}
      <h1 style={styles.title} className={roboto.className}>
        {search ? `Hasil Pencarian untuk: '${search}'` : "All Products"}
      </h1>

      {/* Mobile filter toggle */}
      <button style={styles.mobileFilterBtn} className="mobile-filter-btn" onClick={() => setSidebarOpen((o) => !o)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="20" y2="12" /><line x1="12" y1="18" x2="20" y2="18" />
        </svg>
        Filter & Urutkan
      </button>

      {/* Body: sidebar + grid */}
      <div style={styles.body} className="products-body">

        {/* Sidebar */}
        <aside style={{ ...styles.sidebar, display: sidebarOpen ? "block" : undefined }} className={`sidebar-desktop ${sidebarOpen ? "sidebar-mobile-open" : ""}`}>
          <div style={styles.sidebarHeader}>
            <p style={styles.sidebarTitle}>Filter</p>
            <button style={styles.sidebarClose} className="sidebar-close-btn" onClick={() => setSidebarOpen(false)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Price range */}
          {priceReady && (
            <div style={styles.filterGroup}>
              <p style={styles.filterLabel}>Harga</p>
              <div style={styles.priceLabels}>
                <span style={styles.priceLabel}>{fmtPrice(priceRange[0])}</span>
                <span style={styles.priceLabel}>{fmtPrice(priceRange[1])}</span>
              </div>
              <div style={styles.sliderContainer}>
                {/* Gray track background */}
                <div style={styles.sliderTrack} />
                {/* Black fill between thumbs */}
                <div style={{
                  ...styles.sliderFill,
                  left: `${((priceRange[0] - minPrice) / (maxPrice - minPrice)) * 100}%`,
                  width: `${((priceRange[1] - priceRange[0]) / (maxPrice - minPrice)) * 100}%`,
                }} />
                {/* Min thumb input */}
                <input
                  type="range"
                  className="price-slider"
                  min={minPrice}
                  max={maxPrice}
                  step={1}
                  value={priceRange[0]}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val <= priceRange[1]) setPriceRange([val, priceRange[1]]);
                  }}
                />
                {/* Max thumb input */}
                <input
                  type="range"
                  className="price-slider"
                  min={minPrice}
                  max={maxPrice}
                  step={1}
                  value={priceRange[1]}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val >= priceRange[0]) setPriceRange([priceRange[0], val]);
                  }}
                />
              </div>
            </div>
          )}

          <div style={styles.filterGroup}>
            <p style={styles.filterLabel}>Status</p>
            <div style={styles.filterList}>
              {[
                { value: "all",      label: "Semua" },
                { value: "on-sale",  label: "On Sale" },
                { value: "not-sale", label: "Tidak Sale" },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  style={{ ...styles.filterItem, ...(saleFilter === value ? styles.filterItemActive : {}) }}
                  onClick={() => setSaleFilter(value as "all" | "on-sale" | "not-sale")}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main */}
        <div style={styles.main}>

          {/* Toolbar */}
          <div style={styles.toolbar}>
            <p style={styles.resultCount}>
              {filtered.length} produk
            </p>
            <div style={styles.sortWrap}>
              <label style={styles.sortLabel}>Sort by:</label>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                style={styles.sortSelect}
                className="sort-select"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {filtered.length === 0 ? (
            <div style={styles.empty}>
              <p style={styles.emptyText}>Tidak ada produk ditemukan.</p>
              <button style={styles.emptyReset} onClick={() => { setSaleFilter("all"); setSort("default"); setPriceRange([minPrice, maxPrice]); }}>
                Reset filter
              </button>
            </div>
          ) : (
            <div style={styles.grid} className="products-grid">
              {filtered.map((p, i) => (
                <div key={p.id || i} style={{ width: "100%" }}>
                  <ProductCard
                    name={p.name}
                    slug={p.slug}
                    price={p.price}
                    regularPrice={p.regularPrice}
                    salePrice={p.salePrice}
                    onSale={p.onSale}
                    stockStatus={p.stockStatus}
                    image={p.image}
                    category={p.category}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles: { [key: string]: React.CSSProperties } = {
  page: {
    width: "100%",
    maxWidth: "1300px",
    margin: "0 auto",
    padding: "32px 80px",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    backgroundColor: "#fff",
  },
  breadcrumbWrap: {
    marginBottom: "24px",
  },
  title: {
    fontSize: "32px",
    fontWeight: 400,
    color: "#111",
    margin: "0 0 32px",
    lineHeight: 1.15,
  },

  // Body
  body: {
    display: "flex",
    gap: "40px",
    alignItems: "flex-start",
  },

  // Sidebar
  sidebar: {
    width: "200px",
    flexShrink: 0,
    position: "sticky",
    top: "32px",
  },
  sidebarTitle: {
    fontSize: "10px",
    fontWeight: 600,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#111",
    marginBottom: "20px",
  },
  filterGroup: {
    marginBottom: "24px",
  },
  filterLabel: {
    fontSize: "9px",
    fontWeight: 600,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    color: "#aaa",
    marginBottom: "10px",
  },
  filterList: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  filterItem: {
    textAlign: "left",
    padding: "7px 10px",
    fontSize: "12px",
    color: "#555",
    background: "transparent",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    transition: "background 0.15s ease, color 0.15s ease",
  },
  filterItemActive: {
    background: "#111",
    color: "#fff",
  },

  // Main
  main: {
    flex: 1,
    minWidth: 0,
  },
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "24px",
    paddingBottom: "16px",
    borderBottom: "0.5px solid #ebebeb",
  },
  resultCount: {
    fontSize: "12px",
    color: "#aaa",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  },
  sortWrap: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  sortLabel: {
    fontSize: "11px",
    color: "#aaa",
    letterSpacing: "0.06em",
  },
  sortSelect: {
    fontSize: "11px",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
    color: "#111",
    background: "transparent",
    border: "0.5px solid #e0e0e0",
    borderRadius: "4px",
    padding: "6px 10px",
    cursor: "pointer",
    outline: "none",
    appearance: "none" as const,
    WebkitAppearance: "none" as const,
    paddingRight: "28px",
    backgroundImage: `url("data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1L5 5L9 1' stroke='%23999' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 10px center",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
    gap: "24px",
  },

  // Price slider
  priceLabels: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "10px",
  },
  priceLabel: {
    fontSize: "11px",
    color: "#555",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  },
  sliderContainer: {
    position: "relative",
    height: "36px",
    marginLeft: "9px",
    marginRight: "9px",
  },
  sliderTrack: {
    position: "absolute",
    top: "50%",
    left: 0,
    width: "100%",
    height: "3px",
    background: "#e0e0e0",
    borderRadius: "2px",
    transform: "translateY(-50%)",
    pointerEvents: "none",
  },
  sliderFill: {
    position: "absolute",
    top: "50%",
    height: "3px",
    background: "#111",
    borderRadius: "2px",
    transform: "translateY(-50%)",
    pointerEvents: "none",
    zIndex: 1,
  },

  // Empty state
  empty: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "40vh",
    gap: "16px",
  },
  emptyText: {
    fontSize: "14px",
    color: "#999",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  },
  emptyReset: {
    fontSize: "11px",
    fontWeight: 600,
    color: "#111",
    background: "transparent",
    border: "0.5px solid #111",
    borderRadius: "20px",
    padding: "8px 20px",
    cursor: "pointer",
    letterSpacing: "0.08em",
    fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  },
};
