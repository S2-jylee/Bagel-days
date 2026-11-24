import { UberEatsButton, DoorDashButton } from "../components/DeliveryButtons";
import HeroCarousel from "../components/HeroCarousel";
import { IcHandCoins, IcCan, IcCoffeeCup, IcPaperBag, IcMapPinThin, IcMotorbike } from "../components/Icons";
import { usePageContent } from "../context/PageContentContext";
import { useSiteSettings } from "../context/SiteSettingsContext";
import { mapsViewUrl } from "../lib/siteSettings";
import { useSeo } from "../lib/seo";

const DEFAULT_CONTENT = {
  title: "Pickup Order",
  tagline: "Fresh bagels, ready when you are.",
  description: "Order your favourite bagels and drinks for pickup or delivery. Freshly made, carefully packed, ready for you.",
  images: ["/assets/images/hero-main.jpg"],
};

const HIGHLIGHTS = [
  { ic: IcHandCoins, title: "Freshly Made", desc: "Every morning, in small batches." },
  { ic: IcCan, title: "House-Made Cream Cheese", desc: "Prepared fresh, several flavours." },
  { ic: IcCoffeeCup, title: "Campos Specialty Coffee", desc: "Brewed to order, every time." },
  { ic: IcPaperBag, title: "Ready for Takeaway", desc: "Carefully packed, ready to go." },
];

export default function Pickup() {
  useSeo({
    title: "Bagel Days | Order Online — Pickup & Delivery, Fortitude Valley",
    description: "Order Bagel Days for pickup, or get delivery via Uber Eats and DoorDash. Freshly made bagels, house-made cream cheese, and Campos Specialty Coffee, ready when you are.",
    path: "/pickup",
  });

  const { pages, loading: pagesLoading } = usePageContent();
  const { settings } = useSiteSettings();
  const content = pages.pickup || DEFAULT_CONTENT;

  // Avoid flashing DEFAULT_CONTENT's bundled placeholder photo before the
  // real Supabase row arrives — see Home.jsx for the same pattern.
  if (pagesLoading) return null;

  return (
    <>
      <section className="hero home-hero hero-photo-fit">
        <div className="wrap hero-fit-wrap">
          <HeroCarousel images={content.images} imgClassName="hero-fit-img" imgStyle={{ maxWidth: "min(100%, 1470px)" }} />
          <div className="hero-content">
            <h1>{content.title}</h1>
            <p className="script" style={{ fontSize: "1.15rem", marginTop: 8 }}>{content.tagline}</p>
            <p className="lede hero-overlay-sub">{content.description}</p>
            <span className="sr-only">Bagel and coffee ready for order</span>
          </div>
        </div>
      </section>

      <div className="hero-fit-subtext wrap">
        <p className="lede">{content.description}</p>
      </div>

      <section className="pickup-order-section">
        <div className="wrap">
          <div className="section-head center">
            <h2>Choose Your Way to Order</h2>
          </div>
          <div className="delivery-buttons">
            <UberEatsButton icon={IcPaperBag} />
            <DoorDashButton icon={IcMotorbike} />
          </div>

          <div className="pickup-highlights">
            {HIGHLIGHTS.map(({ ic: Ic, title, desc }) => (
              <div className="pickup-highlight" key={title}>
                <div className="ic"><Ic /></div>
                <h4>{title}</h4>
                <p>{desc}</p>
              </div>
            ))}
          </div>

          <div className="mini-find">
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div className="ic" style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--paper)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--maroon)" }}>
                <IcMapPinThin />
              </div>
              <div>
                <h4 style={{ color: "var(--ink)", fontSize: "1rem" }}>Need to find us?</h4>
                <p style={{ fontSize: ".9rem" }}>{settings.addressLine1}, {settings.addressLine2}</p>
              </div>
            </div>
            <a href={mapsViewUrl(settings)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">View on Google Maps</a>
          </div>
        </div>
      </section>
    </>
  );
}
