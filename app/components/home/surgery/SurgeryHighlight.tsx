import Image from "next/image";
import Link from "next/link";
import { getHomePage, mediaUrl } from "../../../lib/site-content";

export default function SurgeryHighlight({ content }: { content: Awaited<ReturnType<typeof getHomePage>> }) {
  const facts = content.facts ?? [];
  return (
    <section className="surgery-highlight" aria-labelledby="surgery-heading">
      <div className="surgery-highlight-inner">
        <div className="surgery-highlight-intro">
          <Link className="surgery-highlight-label" href="/about">
            О клинике <Image src="/offers/title-arrow.svg" alt="" width={50} height={50} />
          </Link>
          <h2 id="surgery-heading">{content.surgeryTitle?.replace(/\s+/g, " ")}</h2>
        </div>

        <div className="surgery-highlight-grid">
          <div className="surgery-photo">
            <Image
              src={mediaUrl(content.surgeryImage)}
              alt="Операционная клиники Арт-Медика"
              fill
              sizes="(max-width: 720px) 100vw, 42vw"
            />
          </div>

          <div className="surgery-content">
            <div className="surgery-description">
              <p>{content.surgeryDescription}</p>
              <p>{content.equipmentDescription}</p>
            </div>

            <div className="surgery-facts" aria-label="Показатели клиники">
              {facts.map((fact) => (
                <article className="surgery-fact" key={fact.value}>
                  <strong>{fact.value}</strong>
                  <p>{fact.label}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
