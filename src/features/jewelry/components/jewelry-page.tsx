"use client";

import Image from "next/image";
import { useState } from "react";
import { site } from "@/config/site";
import { castingCase, castings, copy, decimal, ringSizes, say, ways } from "../copy";
import { clients } from "../data";
import type { Lang } from "../types";
import { useEdit } from "../use-draft";
import { useLang } from "../use-lang";
import { OrderEditor } from "./order-editor";
import { Showcase } from "./showcase";
import styles from "./jewelry.module.css";

const langs: { id: Lang; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "ru", label: "RU", name: "Русский" },
];

/** light — с каким светом открывается страница: /jewelry/ и /jewelry/b/ ночные, /jewelry/w/ дневная. Кнопка меняет его до перезагрузки. */
export function JewelryPage({ models, light = "night" }: { models: Record<string, string>; light?: "night" | "day" }) {
  const [lang, setLang] = useLang();
  const [night, setNight] = useState(light === "night");
  const edit = useEdit();

  return (
    <div className={styles.page} lang={lang} data-night={night || undefined}>
      <div className={styles.top}>
        <h1>
          {say(copy.author, lang)}
          <span>{say(copy.title, lang)}</span>
        </h1>
        <div className={styles.menu}>
          <div className={styles.light} role="group" aria-label={say(copy.light, lang)}>
            <button type="button" aria-pressed={!night} onClick={() => setNight(false)}>
              {say(copy.day, lang)}
            </button>
            <span aria-hidden="true">/</span>
            <button type="button" aria-pressed={night} onClick={() => setNight(true)}>
              {say(copy.night, lang)}
            </button>
          </div>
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

      {edit ? (
        <section className={styles.feed} aria-label={say(copy.pieces, lang)}>
          <OrderEditor lang={lang} />
        </section>
      ) : (
        <Showcase lang={lang} night={night} models={models} />
      )}

      <section className={styles.clients} aria-labelledby="clients">
        <h2 id="clients">{say(copy.clients, lang)}</h2>
        <ul>
          {clients.map((client) => (
            <li key={client.id}>
              <h3>{client.name}</h3>
              {client.role && <p>{say(client.role, lang)}</p>}
              <p>{say(client.work, lang)}</p>
              {client.href && (
                <a href={client.href} target="_blank" rel="noreferrer">
                  {client.linkLabel}
                </a>
              )}
            </li>
          ))}
        </ul>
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
