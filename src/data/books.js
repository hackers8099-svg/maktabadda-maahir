// The books live in books.json — edit that file to add, change or remove books.
//
// Fields of one book:
//   id          unique number
//   cat         quran | sirah | dua | fiqh | lang | kids
//   price       in US dollars, e.g. 4.99
//   pages, rating (0–5), author
//   title       { ar, en, so }
//   description { ar, en, so }
//   cover       image file name in public/covers/, e.g. "tajwid.jpg" ("" = drawn cover)
//   file        the book file in public/books/, e.g. "tajwid.pdf" (for reading later)
//   colors      { c1, c2, ink } — colours of the drawn cover and of the book's spine
import raw from './books.json';

const asset = (folder, name) => (name ? `${import.meta.env.BASE_URL}${folder}/${name}` : '');

export const BOOKS = raw.map((b) => ({
  id: b.id,
  cat: b.cat,
  price: Number(b.price),
  pages: b.pages,
  rating: b.rating ?? 5,
  a: b.author,
  t: b.title,
  d: b.description,
  cover: asset('covers', b.cover),
  file: asset('books', b.file),
  c1: b.colors?.c1 || '#ff8a00',
  c2: b.colors?.c2 || '#5e2a0d',
  ink: b.colors?.ink || '#fff4e2',
}));

export const money = (n) => '$' + n.toFixed(2);
