// oyun/araclar/surum.mjs tür bildirimi (testler TypeScript'ten içe aktarır).
export interface Yenilikler {
  tr: string[];
  en: string[];
}
export function karsilastir(a: string, b: string): number;
export function argumanlariAyristir(argv: string[]): { yeni: string; yenilikler: Yenilikler };
export function surumYukselt(s: { kok: string; yeni: string; yenilikler: Yenilikler; tarih?: string }): {
  eski: string;
  yeni: string;
  tarih: string;
  yazilan: string[];
};
