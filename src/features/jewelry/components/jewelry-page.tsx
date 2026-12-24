"use client";

import Image from "next/image";
import { site } from "@/config/site";
import { castingCase, castings, copy, decimal, details, ringSizes, say, ways } from "../copy";
import { clients, pieces } from "../data";
import type { Lang } from "../types";
import { useLang } from "../use-lang";
import { ViewerStage } from "./viewer-stage";
import styles from "./jewelry.module.css";

const langs: { id: Lang; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "ru", label: "RU", name: "Русский" },
];

export function JewelryPage({ models }: { models: Record<string, string> }) {
  const [lang, setLang] = useLang();

  return (
    <div className={styles.page} lang={lang}>
      <section className={styles.hero}>
        <div className={styles.top}>
          <h1>
            {say(copy.author, lang)}
            <span>{say(copy.title, lang)}</span>
          </h1>
          <div className={styles.menu}>
            <div className={styles.langs} role="group" aria-label={say(copy.language, lang)}>
              {langs.map(({ id, label, name }) => (
                <button key={id} type="button" lang={id} aria-label={name} aria-pressed={id === lang} onClick={() => setLang(id)}>
                  {label}
                </button>
              ))}
            </div>
            <a href={site.telegram} target="_blank" rel="noreferrer">
              {say(copy.contact, lang)}
            </a>
          </div>
        </div>
        <ViewerStage lang={lang} models={models} />
      </section>

      <section className={styles.clients} aria-labelledby="clients">
        <h2 id="clients">{say(copy.clients, lang)}</h2>
        <ul>
          {clients.map((client) => (
            <li key={client.id}>
              <div className={styles.client}>
                <h3>{client.name}</h3>
                <p>{say(client.role, lang)}</p>
                <p>{say(client.work, lang)}</p>
                {client.href && (
                  <a href={client.href} target="_blank" rel="noreferrer">
                    {client.linkLabel}
                  </a>
                )}
              </div>
              <div className={styles.thumbs}>
                {pieces
                  .filter((p) => p.client === client.id)
                  .map((p) => (
                    <a key={p.id} href={"#" + p.id}>
                      <Image src={`/jewelry/thumbs/${p.id}.webp`} alt="" width={480} height={480} />
                      <span>{say(p.name, lang)}</span>
                    </a>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.details} aria-label={say(copy.details, lang)}>
        {details.map(({ src, text }) => (
          <figure key={src}>
            <Image src={src} alt="" width={1000} height={1250} />
            <figcaption>{say(text, lang)}</figcaption>
          </figure>
        ))}
      </section>

      <section className={styles.casting} aria-labelledby="casting">
        <div className={styles.about}>
          <h2 id="casting">{say(copy.casting, lang)}</h2>
          <p>{say(copy.castingText, lang)}</p>
          <a href={castingCase} target="_blank" rel="noreferrer">
            {say(copy.castingLink, lang)}
          </a>
        </div>
        <div className={styles.maps}>
          {castings.map(({ src, text }) => (
            <figure key={src}>
              <Image src={src} alt="" width={1200} height={750} />
              <figcaption>{say(text, lang)}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={styles.make} aria-labelledby="make">
        <h2 id="make">{say(copy.production, lang)}</h2>
        <div>
          <figure className={styles.sizes}>
            <Image src="/jewelry/signet-sizes.webp" alt={say(copy.sizes, lang)} width={2400} height={460} />
            <figcaption>
              {ringSizes.map(([size, diameter]) => (
                <span key={size}>
                  {size}
                  <small>⌀ {decimal(diameter, lang)}</small>
                </span>
              ))}
            </figcaption>
          </figure>
          <div className={styles.ways}>
            {ways.map((way) => (
              <p key={way.en}>{say(way, lang)}</p>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.contact} aria-label={say(copy.contact, lang)}>
        <a href={site.telegram} target="_blank" rel="noreferrer">
          Telegram
        </a>
        <a href={"mailto:" + site.email}>{site.email}</a>
      </section>
    </div>
  );
}
