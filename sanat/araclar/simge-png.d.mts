// sanat/araclar/simge-png.mjs tür bildirimi (testler TypeScript'ten içe aktarır).
/** Maskable simgede içeriğin küçültme oranı. */
export declare const MASKABLE_OLCEK: number;
/** Yüklü Chrome/Edge yolunu bulur; bulamazsa `undefined`. */
export declare function tarayiciBul(): string | undefined;
/** Kaynak SVG'den maskable simge SVG'si üretir. */
export declare function maskableYap(svg: string): string;
/** Kaynak SVG'den Apple dokunma simgesi SVG'si üretir. */
export declare function appleYap(svg: string): string;
/** PNG başlığından en/boy okur; PNG değilse hata atar. */
export declare function pngBoyutu(dosya: string): { en: number; boy: number };
