import { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useCategories } from "../context/CategoriesContext";
import FoodCard from "../components/FoodCard";
import ScrollRail from "../components/ScrollRail";
import { useProducts, groupAddons } from "../context/ProductsContext";
import { IcDonut, IcTub, IcBread, IcCakeSlice, IcCup, IcBowl, IcSet, IcPaperBag, IcTag, IcChevronDown } from "../components/Icons";
import { IcChevron } from "../components/DeliveryButtons";
import { productImageUrl } from "../lib/assetUrl";
import { ORDER_NOW_URL } from "../lib/orderNow";
import { useSeo, SITE_URL } from "../lib/seo";
import { usePageContent } from "../context/PageContentContext";

// Category names are stored in capitals ("COFFEE & DRINK"); show them in
// title case ("Coffee & Drink") so the nav reads as words, not a shout.
// Names typed in mixed case are left exactly as entered.
const displayLabel = (s = "") =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s&/-])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase()) : s;

// Fallback for the "Make It A Set" mini-banner until admin (Menu > Set tab)
// saves a page_content row for "menu" — reused from there so this page never
// shows blank text/image before or without one.
const DEFAULT_SET_BANNER_TEXT = "Enjoy our great-value set menu!";
const DEFAULT_SET_BANNER_IMAGE = "/assets/images/sandwich-set.jpg";

const CATEGORY_ICONS = {
  bagels: IcDonut,
  "cream-cheese": IcTub,
  "salt-bread": IcBread,
  dessert: IcCakeSlice,
  coffee: IcCup,
  side: IcBowl,
  set: IcSet,
};

function formatAddonPrice(price) {
  return price === 0 ? "Free" : `$${price.toFixed(2)}`;
}

// A single-option group (e.g. "Extra Shot") is usually created without
// bothering to name its lone option too — the group title already says
// it all. Only surface option names when at least one is actually filled
// in; an all-blank tier renders as just the group title, no empty "()" .
function tierNames(tier) {
  const names = tier.names.map((n) => (n || "").trim()).filter(Boolean);
  return names.length > 0 ? names.join(" · ") : null;
}

// Options sharing the same price read as one line ("Vanilla · Caramel ·
// Hazelnut" all at $0.80) instead of a separate row each — groups options
// by price, keeping the price each tier first appears at (already
// sort_order-ordered coming in from groupAddons).
function bucketAddonsByPrice(options) {
  const tiers = [];
  const byPrice = new Map();
  for (const o of options) {
    let tier = byPrice.get(o.price);
    if (!tier) {
      tier = { price: o.price, names: [] };
      byPrice.set(o.price, tier);
      tiers.push(tier);
    }
    tier.names.push(o.name);
  }
  return tiers;
}

function OrderNowButton({ className = "delivery-btn delivery-btn-direct" }) {
  return (
    <a href={ORDER_NOW_URL} target="_blank" rel="noopener noreferrer" className={className}>
      <IcPaperBag />
      <span>Order Now</span>
      <IcChevron />
    </a>
  );
}

export default function Menu() {
  const { categories, loading: categoriesLoading } = useCategories();
  const { pages: pageContent } = usePageContent();
  const setBannerText = pageContent.menu?.description || DEFAULT_SET_BANNER_TEXT;
  const setBannerImage = pageContent.menu?.images?.[0] || DEFAULT_SET_BANNER_IMAGE;

  // Category/subcategory names only — actual prices load async from Supabase
  // (see ProductsContext), so a full item-by-item Menu schema isn't reliable here.
  const menuJsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Menu",
      name: "Bagel Days Menu",
      url: `${SITE_URL}menu`,
      hasMenuSection: categories.map((cat) => ({
        "@type": "MenuSection",
        name: cat.label,
        hasMenuSection: cat.subcategories?.map((sub) => ({ "@type": "MenuSection", name: sub.label })),
      })),
    }),
    [categories]
  );

  useSeo({
    title: "Bagel Days | Menu & Order — Bagels, Cream Cheese, Coffee",
    description: "Browse our full menu of hand-boiled bagels, house-made cream cheese, salt bread, desserts, and Campos Specialty Coffee. Order online for pickup in Fortitude Valley, Brisbane.",
    path: "/menu",
    jsonLd: menuJsonLd,
  });

  const [activeCat, setActiveCat] = useState(categories[0].id);
  const [activeSubcat, setActiveSubcat] = useState(categories[0].subcategories?.[0]?.id ?? null);
  const [addonsOpen, setAddonsOpen] = useState(true);
  const { products, addons } = useProducts();

  // Same fix as admin's MenuManager: activeCat/activeSubcat above
  // initialize from DEFAULT_CATEGORIES (a static placeholder shown only
  // until the real, admin-sorted list loads from Supabase), so they could
  // lock onto that placeholder's first category (Bagels) forever instead
  // of whichever one is actually first in the real sort order (e.g. Set,
  // once moved to the top). Sync once, the first time real data arrives.
  // The open category (and sub-category) also lives in the URL
  // (/menu?category=set&sub=...), so a link can open a given category and
  // coming Back to the menu returns to the one that was open.
  const [searchParams, setSearchParams] = useSearchParams();
  const didSyncInitialCategory = useRef(false);
  useEffect(() => {
    if (categoriesLoading || didSyncInitialCategory.current) return;
    didSyncInitialCategory.current = true;
    const wanted = categories.find((c) => c.id === searchParams.get("category"));
    const cat = wanted ?? categories[0];
    const wantedSub = wanted && cat.subcategories?.find((s) => s.id === searchParams.get("sub"));
    setActiveCat(cat.id);
    setActiveSubcat(wantedSub?.id ?? cat.subcategories?.[0]?.id ?? null);
  }, [categoriesLoading, categories, searchParams]);

  // Switching category or sub-category from far down the page (the nav is
  // pinned, so it's always in reach) would otherwise leave the reader at the
  // same scroll depth in a different, often shorter list: below its products,
  // looking at the Set banner or the footer. Bring the new list's top up
  // under the pinned bar instead — only ever upward, never pulling someone
  // who's still above the list down to it.
  const productsRef = useRef(null);
  const pendingScroll = useRef(false);
  useEffect(() => {
    if (!pendingScroll.current) return;
    pendingScroll.current = false;
    const el = productsRef.current;
    if (!el) return;
    const sticky = el.querySelector(".menu-category-sticky");
    const stickTop = sticky ? parseFloat(getComputedStyle(sticky).top) || 0 : 0;
    const target = el.getBoundingClientRect().top + window.scrollY - stickTop;
    if (window.scrollY > target + 1) window.scrollTo({ top: target, behavior: "auto" });
  }, [activeCat, activeSubcat]);

  function showInUrl(catId, subId) {
    const next = { category: catId };
    if (subId) next.sub = subId;
    setSearchParams(next, { replace: true });
  }

  const activeCategory = categories.find((c) => c.id === activeCat) ?? categories[0];
  const activeSubcategory = activeCategory.subcategories?.find((s) => s.id === activeSubcat) ?? null;
  // Split into a "Best Menu" row (staff-picked per category in Admin, capped
  // at 6) and everything else — kept as two separate id lists so they render
  // as two visually distinct sections instead of one grid. Best Menu is
  // shared across the whole category regardless of which subcategory tab is
  // open (it's not itself filtered by subcategory) — only the regular list
  // below it changes per tab.
  const { bestIds, regularIds } = useMemo(() => {
    const inCategory = Object.values(products).filter((p) => p.isActive !== false && p.categoryId === activeCat);
    const best = inCategory
      .filter((p) => p.isCategoryBest)
      .sort((a, b) => (a.categoryBestOrder ?? 0) - (b.categoryBestOrder ?? 0))
      .map((p) => p.id);
    // A product with no subcategory set always shows, regardless of which
    // subcategory tab is active — otherwise it's invisible on every tab
    // except "no filter", which isn't reachable once a category has any
    // subcategories (the first one is always selected by default). Best
    // Menu items are NOT excluded here — All Items is meant to show every
    // product in the category regardless of its Best Menu status, so a
    // best-marked item appears in both sections rather than vanishing
    // from the regular list once it's promoted.
    const regular = inCategory
      .filter((p) => !activeSubcategory || !p.subcategoryId || p.subcategoryId === activeSubcat)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((p) => p.id);
    return { bestIds: best, regularIds: regular };
  }, [products, activeCat, activeSubcat, activeSubcategory]);
  // Scoped to whichever category tab is active, same as the product grid —
  // otherwise every add-on group ever created (milk changes, coffee syrups,
  // etc.) piles up in one long list regardless of what's being browsed.
  // Grouped ("Milk Change" -> Oat/Soy/Almond/...) rather than flat, since an
  // add-on pool item is now an option within a named group, not a standalone
  // item — see ProductsContext's groupAddons.
  const addonGroups = useMemo(
    () => groupAddons(Object.values(addons).filter((a) => a.categoryId === activeCat)),
    [addons, activeCat]
  );

  function selectCategory(cat) {
    const subId = cat.subcategories?.[0]?.id ?? null;
    pendingScroll.current = true;
    setActiveCat(cat.id);
    setActiveSubcat(subId);
    showInUrl(cat.id, subId);
  }

  function selectSubcategory(subId) {
    pendingScroll.current = true;
    setActiveSubcat(subId);
    showInUrl(activeCat, subId);
  }

  function goToSetCategory() {
    const setCategory = categories.find((c) => c.id === "set");
    if (setCategory) selectCategory(setCategory);
  }

  return (
    <section className="menu-page-section">
      <div className="wrap">
        <div className="section-head center">
          <h1 style={{ fontSize: "clamp(2.2rem,4vw,3.2rem)" }}>Menu &amp; Order</h1>
          <p style={{ maxWidth: "56ch", color: "var(--body)", margin: "8px auto 0" }}>
            Freshly baked every morning using quality ingredients and our signature slow fermentation process.
            Browse the menu below, then place your order online.
          </p>
          <div className="menu-order-now-row">
            <OrderNowButton />
          </div>
        </div>

        <div className="menu-order-layout">
          <ScrollRail as="nav" className="menu-cat-rail" scrollerClassName="menu-maincats" label="categories" aria-label="Menu categories">
            <h2 className="menu-maincats-label">Menu</h2>
            {categories.map((cat) => {
              const Ic = CATEGORY_ICONS[cat.id] || IcTag;
              return (
                <button
                  key={cat.id}
                  className={activeCat === cat.id ? "active" : ""}
                  onClick={() => selectCategory(cat)}
                >
                  {cat.iconUrl ? <img src={cat.iconUrl} alt="" className="menu-maincats-icon" /> : <Ic />}
                  <span>{displayLabel(cat.label)}</span>
                </button>
              );
            })}
          </ScrollRail>

          <div className="menu-products" ref={productsRef}>
            <div className="menu-category active">
              {/* Sticks below the site header while scrolling, so the category
                  name + subcat pills stay visible instead of scrolling out of
                  view before the product grid below it does. The Best section
                  is deliberately outside this wrapper — it should scroll away
                  like normal content, not pin to the top with the header. */}
              <div className="menu-category-sticky">
                <h2>{displayLabel(activeCategory.label)}</h2>

                {activeCategory.subcategories.length > 0 && (
                  <ScrollRail className="menu-subcat-rail" scrollerClassName="menu-subcat-pills" label="sub-categories">
                    {activeCategory.subcategories.map((sub) => (
                      <button
                        key={sub.id}
                        className={activeSubcat === sub.id ? "active" : ""}
                        onClick={() => selectSubcategory(sub.id)}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </ScrollRail>
                )}
              </div>

              {bestIds.length > 0 && (
                <div className="menu-best-section">
                  <div className="card-grid menu-best-grid">
                    {bestIds.map((id) => (
                      <FoodCard key={id} id={id} />
                    ))}
                  </div>
                </div>
              )}

              {bestIds.length > 0 && <hr className="menu-section-divider" />}

              <div className="menu-promo-row">
                <div className="card-grid">
                  {regularIds.map((id) => (
                    <FoodCard key={id} id={id} />
                  ))}
                </div>

                <div className="menu-promo-col">
                  <div
                    className="set-banner-mini"
                    role="button"
                    tabIndex={0}
                    onClick={goToSetCategory}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), goToSetCategory())}
                  >
                    <div className="set-banner-mini-head">
                      <h4>Make It A Set</h4>
                    </div>
                    <div className="set-banner-mini-body">
                      <p>{setBannerText}</p>
                      <img src={productImageUrl(setBannerImage)} alt="Bagel set" className="set-banner-mini-img" />
                    </div>
                  </div>

                  {addonGroups.length > 0 && (
                    <div className="addons-panel">
                      <button
                        type="button"
                        className="addons-panel-head"
                        onClick={() => setAddonsOpen((v) => !v)}
                        aria-expanded={addonsOpen}
                      >
                        <h4>Add-ons</h4>
                        <span className={`addons-panel-chevron${addonsOpen ? "" : " collapsed"}`}>
                          <IcChevronDown />
                        </span>
                      </button>
                      {addonsOpen && (
                        <div className="addons-panel-body">
                          {addonGroups.map((g) => {
                            const tiers = bucketAddonsByPrice(g.options);
                            const firstNames = tierNames(tiers[0]);
                            return (
                              <div className="addons-panel-group" key={g.groupId}>
                                <div className="addons-panel-row">
                                  <span className="addons-panel-title">{g.title}</span>
                                  {/* No named options at all (e.g. "Extra Shot") — the price
                                      has nowhere else to go, so it stays on the title row. */}
                                  {!firstNames && <span className="p">{formatAddonPrice(tiers[0].price)}</span>}
                                </div>
                                {firstNames && (
                                  <div className="addons-panel-row">
                                    <span className="addons-panel-tier-names">{firstNames}</span>
                                    <span className="p">{formatAddonPrice(tiers[0].price)}</span>
                                  </div>
                                )}
                                {tiers.slice(1).map((tier) => (
                                  <div className="addons-panel-row" key={tier.price}>
                                    <span className="addons-panel-tier-names">{tierNames(tier) ?? g.title}</span>
                                    <span className="p">{formatAddonPrice(tier.price)}</span>
                                  </div>
                                ))}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
