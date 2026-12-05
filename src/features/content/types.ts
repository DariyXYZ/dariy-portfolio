/** Раздел мульти-портфолио: своя ссылка под тип подработки. */
export type ContentNiche = {
  slug: string;
  /** Короткое имя для чипа. */
  label: string;
  title: string;
};

export type FeedRatio = "9:16" | "3:4" | "4:5" | "1:1" | "4:3" | "16:9";

/** Карточка ленты: лицо — картинка кейса, оборот — короткое описание. */
export type FeedCase = {
  id: string;
  niche: string;
  /** Вымышленный бренд. */
  brand: string;
  title: string;
  back: string;
  format: string;
  ratio: FeedRatio;
  /** Цвет заглушки, пока нет картинки. */
  tone: string;
};
