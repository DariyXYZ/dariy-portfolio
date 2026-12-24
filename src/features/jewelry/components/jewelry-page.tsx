import Image from "next/image";
import { site } from "@/config/site";
import { typo } from "@/lib/typo";
import { clients, pieces } from "../data";
import { ViewerStage } from "./viewer-stage";
import styles from "./jewelry.module.css";

const details = [
  { src: "/jewelry/detail-stone.webp", alt: "Камень кулона в крапанах крупным планом", text: "Посадка камня и крапаны" },
  { src: "/jewelry/detail-back.webp", alt: "Пуссета со стороны застёжки", text: "Застёжка пуссеты" },
  { src: "/jewelry/detail-zebra.webp", alt: "Печатка с полосами проверки поверхности", text: "Проверка поверхности зеброй" },
];

export function JewelryPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.top}>
          <h1>
            {site.name}
            <span>{typo("3D-модели украшений")}</span>
          </h1>
          <a href={site.telegram} target="_blank" rel="noreferrer">
            Написать
          </a>
        </div>
        <ViewerStage />
      </section>

      <section className={styles.clients} aria-labelledby="clients">
        <h2 id="clients">С кем работал и что в работе</h2>
        <ul>
          {clients.map((client) => (
            <li key={client.id}>
              <div className={styles.client}>
                <h3>{client.name}</h3>
                <p>{client.role}</p>
                <p>{typo(client.work)}</p>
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
                      {p.name}
                    </a>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.details} aria-label="Детали моделей">
        {details.map((d) => (
          <figure key={d.src}>
            <Image src={d.src} alt={d.alt} width={1000} height={1250} />
            <figcaption>{d.text}</figcaption>
          </figure>
        ))}
      </section>

      <section className={styles.make} aria-labelledby="make">
        <h2 id="make">Производство</h2>
        <div>
          <Image src="/jewelry/signet-sizes.webp" alt="Шесть печаток от меньшего размера к большему" width={2000} height={480} />
          <div className={styles.ways}>
            <p>{typo("Моделирую в Rhino. Отдаю .3dm и .stl, при необходимости весь размерный ряд.")}</p>
            <p>{typo("Есть производство: подключусь к вашим мастерам и подготовлю модель под их требования.")}</p>
            <p>{typo("Нет производства: подключу своё, от эскиза до готового изделия.")}</p>
          </div>
        </div>
      </section>

      <section className={styles.contact} aria-label="Контакты">
        <a href={site.telegram} target="_blank" rel="noreferrer">
          Telegram
        </a>
        <a href={"mailto:" + site.email}>{site.email}</a>
      </section>
    </div>
  );
}
