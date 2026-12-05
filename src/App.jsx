import { useState, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import MobileDrawer from "./components/MobileDrawer";
import ScrollTopButton from "./components/ScrollTopButton";
import Home from "./pages/Home";
import About from "./pages/About";
import Menu from "./pages/Menu";
import Pickup from "./pages/Pickup";
import Visit from "./pages/Visit";
import Contact from "./pages/Contact";
import OrderDisplay from "./pages/OrderDisplay";
import Admin from "./pages/Admin";
import { usePageContent } from "./context/PageContentContext";
import { useSiteSettings } from "./context/SiteSettingsContext";

const STANDALONE_ROUTES = ["/order-display", "/admin"];

export default function App() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const isStandalone = STANDALONE_ROUTES.includes(location.pathname);
  const { loading: pagesLoading } = usePageContent();
  const { loading: settingsLoading } = useSiteSettings();
  const contentReady = isStandalone || (!pagesLoading && !settingsLoading);

  // Fade out the boot screen from index.html once the page has its real
  // content (pages render nothing and the footer is blank until then).
  useEffect(() => {
    if (!contentReady) return;
    const boot = document.getElementById("boot");
    if (!boot) return;
    boot.classList.add("boot-done");
    const t = setTimeout(() => boot.remove(), 500);
    return () => clearTimeout(t);
  }, [contentReady]);

  // scroll to top + close overlays on route change; toggle body class for menu page
  useEffect(() => {
    window.scrollTo(0, 0);
    setNavOpen(false);
    document.body.classList.toggle("menu-page", location.pathname === "/menu");
  }, [location.pathname]);

  // Block the right-click menu on the public site (admin and the order
  // display keep it). Text fields are left alone so customers can still
  // paste into the pickup/contact forms.
  useEffect(() => {
    if (isStandalone) return;
    function handleContextMenu(e) {
      if (e.target.closest("input, textarea")) return;
      e.preventDefault();
    }
    document.addEventListener("contextmenu", handleContextMenu);
    return () => document.removeEventListener("contextmenu", handleContextMenu);
  }, [isStandalone]);

  if (isStandalone) {
    return (
      <Routes>
        <Route path="/order-display" element={<OrderDisplay />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    );
  }

  return (
    <>
      <Header onOpenMobileNav={() => setNavOpen(true)} />
      <MobileDrawer open={navOpen} onClose={() => setNavOpen(false)} />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/pickup" element={<Pickup />} />
          <Route path="/visit" element={<Visit />} />
          <Route path="/contact" element={<Contact />} />
        </Routes>
      </main>
      <Footer />
      <ScrollTopButton />
    </>
  );
}
