import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { ProductModal } from "./ProductModal";
import { BagDrawer } from "./BagDrawer";

export function Layout() {
  const { pathname } = useLocation();
  const { closeAllOverlays } = useStore();

  useEffect(() => {
    closeAllOverlays();
  }, [pathname, closeAllOverlays]);

  return (
    <>
      <Header />
      <main id="top" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <ProductModal />
      <BagDrawer />
    </>
  );
}
