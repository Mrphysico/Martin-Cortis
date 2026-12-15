import { useEffect } from "react";
import { Hero } from "../components/Hero";
import { Catalog } from "../components/Catalog";
import { CompareSlider } from "../components/CompareSlider";
import { OurStory } from "../components/OurStory";

export function HomePage() {
  useEffect(() => {
    document.title = "MARTIN CORTIS — Engineered Cargos & Utility Trousers";
  }, []);

  return (
    <>
      <Hero />
      <Catalog />
      <CompareSlider />
      <OurStory />
    </>
  );
}
