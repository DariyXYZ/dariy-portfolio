import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCase } from "@/features/cases";
import { education } from "@/features/profile";
import { tracks, getTrack } from "@/features/tracks";
import { site } from "@/config/site";
import styles from "./cv.module.css";

type PageProps = { params: Promise<{ track: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return tracks.map((t) => ({ track: t.slug }));
}

export const metadata: Metadata = { title: "Резюме", robots: { index: false, follow: false } };

/** Печатная версия резюме ветки: из неё собирается PDF (A4). */
export default async function TrackCv({ params }: PageProps) {
  const track = getTrack((await params).track);
  if (!track) notFound();
  const url = site.url + "/" + track.slug;
  return (
    <div className={styles.page}>
      <style>{`@media print{header,footer,.skip-link{display:none!important}main{padding:0!important}}@page{size:A4;margin:14mm 14mm}`}</style>
      <div className={styles.head}>
        <div>
          <h1 className={styles.name}>{site.name}</h1>
          <p className={styles.role}>
            {track.role} · {track.niche}
          </p>
        </div>
        <p className={styles.contacts}>
          {site.phone} · {site.email}
          <br />
          t.me/dariy_nazarov · Москва, удалённо
          <br />
          Портфолио: <a href={url}>{url.replace("https://", "")}</a>
        </p>
      </div>

      <p className={styles.lead}>{track.lead}</p>

      <h2 className={styles.h2}>Опыт</h2>
      {track.experience.map((item) => (
        <section key={item.company} className={styles.job}>
          <div className={styles.jobHead}>
            <p>
              <b>{item.company}</b> — {item.role}
            </p>
            <p className={styles.period}>{item.period}</p>
          </div>
          <p className={styles.summary}>{item.summary}</p>
          <ul>
            {item.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </section>
      ))}

      <h2 className={styles.h2}>Кейсы</h2>
      <ul className={styles.cases}>
        {track.cases.map((c) => (
          <li key={c.slug}>
            <a href={url + "/work/" + c.slug}>{getCase(c.slug)?.title}</a> — {c.note.replace(/^Смотреть:\s*/, "")}
          </li>
        ))}
      </ul>

      <h2 className={styles.h2}>Навыки</h2>
      {track.skills.map((g) => (
        <p key={g.title} className={styles.skills}>
          <b>{g.title}:</b> {g.items.join(", ")}
        </p>
      ))}

      <h2 className={styles.h2}>Образование</h2>
      {education.map((e) => (
        <p key={e.school} className={styles.skills}>
          <b>{e.school}</b> — {e.degree}, {e.period}
        </p>
      ))}
      <p className={styles.skills}>
        <b>Языки:</b> русский — родной, английский — B2
      </p>
    </div>
  );
}
