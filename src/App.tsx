import { StoreProvider } from "./context/StoreContext";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Catalog } from "./components/Catalog";
import { CompareSlider } from "./components/CompareSlider";
import { OurStory } from "./components/OurStory";
import { Footer } from "./components/Footer";
import { ProductModal } from "./components/ProductModal";
import { BagDrawer } from "./components/BagDrawer";
import { AccountModal } from "./components/AccountModal";

export function App() {
  return (
    <StoreProvider>
      <Header />
      <main id="top" className="flex-1">
        <Hero />
        <Catalog />
        <CompareSlider />
        <OurStory />
      </main>
      <Footer />
      <ProductModal />
      <BagDrawer />
      <AccountModal />
    </StoreProvider>
  );
}

export default App;
