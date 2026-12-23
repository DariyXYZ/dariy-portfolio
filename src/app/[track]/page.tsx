import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { Section, SectionHead } from "@/components/ui/section";
import { Reveal } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button";
import { CaseCard, getCase } from "@/features/cases";
import { education } from "@/features/profile";
import { tracks, getTrack } from "@/features/tracks";
import { site, asset } from "@/config/site";
import { typo } from "@/lib/typo";
import about from "../about/about.module.css";
import styles from "./track.module.css";

type PageProps = { params: Promise<{ track: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return tracks.map((t) => ({ track: t.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const track = getTrack((await params).track);
  if (!track) return {};
  return {
    title: track.role + " · " + track.niche,
    description: track.lead,
    /** Ветки — под конкретные отклики, в поиск их не отдаём. */
    robots: { index: false, follow: false },
  };
}

export default async function TrackPage({ params }: PageProps) {
  const track = getTrack((await params).track);
  if (!track) notFound();
  const base = "/" + track.slug;
  const cases = track.cases
    .map((c) => ({ ...c, item: getCase(c.slug) }))
    .filter((c) => c.item && c.item.status === "published");
  const caseTitle = (slug?: string) => (slug ? getCase(slug)?.title : undefined);

  return (
    <>
      <section className={about.hero}>
        <Container>
          <Reveal>
            <div className={about.heroGrid}>
              <div className={about.heroText}>
                <p className="label">
                  {track.role} · {track.niche}
                </p>
                <h1 className={about.title}>
                  {track.headline} <span className="dim">{track.headlineDim}</span>
                </h1>
                <p className={about.lead}>{track.lead}</p>
                <dl className={about.facts}>
                  {track.quickFacts.map((fact) => (
                    <div key={fact.term} className={about.factRow}>
                      <dt className={about.factTerm}>{fact.term}</dt>
                      <dd className={about.factValue}>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className={about.actions}>
                  <ButtonLink href={track.resumeFile} variant="primary" size="lg" download>
                    Скачать резюме PDF
                  </ButtonLink>
                  <ButtonLink href={site.telegram} variant="secondary" size="lg" external>
                    Telegram
                  </ButtonLink>
                </div>
              </div>
              <figure className={about.portraitFrame}>
                <Image
                  src={asset("/about/portrait.webp")}
                  alt="Портрет Дария Назарова"
                  width={1400}
                  height={1400}
                  priority
                  sizes="(max-width: 900px) 80vw, 460px"
                  className={about.portrait}
                />
              </figure>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ---------- Требования → доказательства ---------- */}
      <Section>
        <Container>
          <Reveal>
            <SectionHead kicker="Соответствие" title={typo("Что просят в вакансиях и чем это подтверждаю")} />
          </Reveal>
          <div className={styles.fit}>
            {track.fit.map((row, i) => (
              <Reveal key={row.need} delay={i * 40}>
                <div className={styles.fitRow}>
                  <p className={styles.need}>{row.need}</p>
                  <div>
                    <p className={styles.proof}>{row.proof}</p>
                    {row.caseSlug ? (
                      <Link className={styles.proofLink} href={base + "/work/" + row.caseSlug}>
                        Кейс: {caseTitle(row.caseSlug)} →
                      </Link>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ---------- Кейсы ветки ---------- */}
      <Section id="cases">
        <Container>
          <Reveal>
            <SectionHead kicker="Кейсы" title={typo("Где смотреть тексты и сценарии")} />
          </Reveal>
          <div className={styles.cases}>
            {cases.map((c, i) => (
              <Reveal key={c.slug} delay={i * 60}>
                <div className={styles.caseItem}>
                  <CaseCard item={c.item!} index={i} href={base + "/work/" + c.slug} />
                  <p className={styles.caseNote}>{c.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ---------- Опыт ---------- */}
      <Section>
        <Container>
          <Reveal>
            <SectionHead kicker="Опыт" title={typo("Где и что я делал")} />
          </Reveal>
          <div className={about.list}>
            {track.experience.map((item, i) => (
              <Reveal key={item.company} delay={i * 60}>
                <article className={about.item}>
                  <div className={about.itemAside}>
                    <p className={about.period}>{item.period}</p>
                    <p className={about.place}>{item.place}</p>
                  </div>
                  <div>
                    <h3 className={about.company}>{item.company}</h3>
                    <p className={about.role}>{item.role}</p>
                    <p className={about.summary}>{item.summary}</p>
                    <ul className={about.highlights}>
                      {item.highlights.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </Section>

      {/* ---------- Навыки и образование ---------- */}
      <Section>
        <Container>
          <Reveal>
            <SectionHead kicker="Компетенции" title="Навыки и инструменты" />
          </Reveal>
          <div className={about.skills}>
            {track.skills.map((group, i) => (
              <Reveal key={group.title} delay={i * 70}>
                <div className={about.skillGroup}>
                  <h3 className={about.skillTitle}>{group.title}</h3>
                  <ul className={about.chips}>
                    {group.items.map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
          <div className={about.list} style={{ marginTop: "var(--s-8)" }}>
            {education.map((item) => (
              <article key={item.school} className={about.item}>
                <div className={about.itemAside}>
                  <p className={about.period}>{item.period}</p>
                </div>
                <div>
                  <h3 className={about.company}>{item.school}</h3>
                  <p className={about.role}>{item.degree}</p>
                </div>
              </article>
            ))}
          </div>
          <div className={about.langs}>
            <p className="label">Языки</p>
            <p className={about.langsText}>{typo("Русский: родной · Английский: B2, Upper-Intermediate")}</p>
          </div>
        </Container>
      </Section>
    </>
  );
}
