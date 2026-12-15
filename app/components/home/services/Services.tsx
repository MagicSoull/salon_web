"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ContentCategory, ContentTreatment } from "../../../lib/site-content";

const surgeryProcedures: Record<string, string[]> = {
  face: ["Блефаропластика", "Ринопластика", "Отопластика", "Фэйслифтинг", "Коррекция губ", "Нитевой лифтинг"],
  breast: ["Маммопластика", "Липофилинг"],
  body: ["Абдоминопластика", "Брахиопластика", "Липосакция", "Подтяжка бедер"],
  men: ["Интимная пластика для мужчин"],
  combined: ["Маммопластика + Абдоминопластика + Лабиопластика", "Маммопластика + Абдоминопластика", "Маммопластика + Ринопластика", "Маммопластика + Блефаропластика", "Блефаропластика + Липосакция живота и талии + Липофилинг груди"],
  preparation: ["Обследование перед операцией", "Подготовка к операции", "Памятка пациенту перед операцией", "Программа реабилитации после операции"],
};

function TreatmentCard({ category, treatment }: { category: ContentCategory; treatment: ContentTreatment }) {
  const image = treatment.image || category.image;
  const items = category.slug === "plastic-surgery" ? surgeryProcedures[treatment.slug] : undefined;
  const href = "/services/" + category.slug + "/" + treatment.slug;
  const title = category.slug === "plastic-surgery" && treatment.slug === "preparation" ? "Другие услуги" : treatment.title;
  return (
    <article className="service-card" data-treatment={treatment.slug}>
      {image && treatment.slug !== "combined" && <Image className="service-card-image" src={image} alt="" fill
        loading={category.slug === "plastic-surgery" || category.slug === "cosmetology" ? "lazy" : "eager"}
        sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw" />}
      <div className="service-card-shade" aria-hidden="true" />
      <div className="service-card-content">
        <h3><Link href={href}>{title}</Link></h3>
        <ul>
          {(items || [treatment.description || "Подробнее"]).map((item) => (
            <li key={item}><Link href={href}><span>{item}</span><Image src="/offers/card-arrow.svg" alt="" width={24} height={24} /></Link></li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export default function Services({ categories, intro }: { categories: ContentCategory[]; intro: string }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(["plastic-surgery", "cosmetology"]));
  function toggle(slug: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }
  return (
    <section className="services" id="services" aria-labelledby="services-heading">
      <div className="services-inner">
        <div className="services-intro">
          <Link className="services-kicker" href="/services">
            Услуги <Image src="/offers/title-arrow.svg" alt="" width={50} height={50} />
          </Link>
          <h2 id="services-heading">{intro}</h2>
        </div>
        <div className="services-accordion">
          {categories.map((category) => {
            const expanded = open.has(category.slug);
            return (
              <div className="service-group" key={category.slug}>
                <button className="service-group-trigger" type="button" aria-expanded={expanded}
                  aria-controls={"service-panel-" + category.slug} onClick={() => toggle(category.slug)}>
                  <span>{category.title}</span>
                  <Image className={expanded ? "service-group-arrow is-open" : "service-group-arrow"}
                    src="/prices/arrow-down.svg" alt="" width={36} height={36} />
                </button>
                <div className="service-panel" id={"service-panel-" + category.slug} hidden={!expanded}>
                  {expanded && category.treatments.length > 0 && (
                    <div className="service-cards">
                      {category.treatments.map((treatment) => <TreatmentCard key={treatment.slug} category={category} treatment={treatment} />)}
                    </div>
                  )}
                  {category.slug !== "plastic-surgery" && category.slug !== "cosmetology" && (
                    <div className="service-links">
                      <Link href={"/services/" + category.slug}>Все услуги направления <span aria-hidden="true">↗</span></Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
