"use client";

import Image from "next/image";
import { useState } from "react";
import Carousel from "../../components/shared/carousel/Carousel";
import type { ContentResult } from "../../lib/site-content";

export default function ResultsGallery({ results }: { results: ContentResult[] }) {
  const categories = ["Все", ...new Set(results.map((item) => item.category))];
  const [selected, setSelected] = useState("Все");
  const filtered = selected === "Все" ? results : results.filter((result) => result.category === selected);
  return <div className="about-gallery">
    <div className="about-gallery-tabs" role="group" aria-label="Фильтр результатов">
      {categories.map((category) => <button type="button" key={category} className={selected === category ? "active" : ""} onClick={() => setSelected(category)} aria-pressed={selected === category}>{category}</button>)}
    </div>
    {filtered.length ? <Carousel className="about-gallery-grid" controlsClassName="about-gallery-controls" resetKey={selected}>
      {filtered.map((result) => <div className="about-gallery-image" key={result.image + "-" + result.title}>
        <Image src={result.image} alt={result.alt} fill sizes="(max-width: 720px) 80vw, 33vw" />
      </div>)}
    </Carousel> : <p className="about-gallery-empty">Примеры работ по этому направлению скоро появятся.</p>}
  </div>;
}
