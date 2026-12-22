export interface NewsItem {
  id: string;
  title: string;
  message: string;
  /** ISO datum, npr. 2026-10-03 */
  date: string;
  /** Naziv slike iz public/photos bez nastavka, ili prazno */
  image: string;
}
