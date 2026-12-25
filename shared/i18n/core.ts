export type Lang = 'tr' | 'en' | 'es';
export const LANGS: Lang[] = ['tr', 'en', 'es'];
export type Text = Record<Lang, string>;
/** Üç dil de zorunlu: biri eksikse proje derlenmez. */
export const L = (tr: string, en: string, es: string): Text => ({ tr, en, es });
export type Line = { who: string; text: Text };
export const D = (who: string, tr: string, en: string, es: string): Line => ({ who, text: { tr, en, es } });
