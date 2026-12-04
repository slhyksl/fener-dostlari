// Fener Dostları — giriş noktası (Ajan 17). İlk açılışta kayıt/izin/reklam yok:
// kayıt sessizce yüklenir ve oyun doğrudan Dünya 1 Seviye 1'i (ya da kalınan seviyeyi) açar.

import './arayuz/stil.css';
import dunya1 from '../../tasarim/seviyeler/dunya-1.json';
import { aktifDil, dilSec } from './dil/dil.ts';
import { kayitBaslat } from './kayit/index.ts';
import { sesAyarlariniUygula, sesKur } from './ses/index.ts';
import { OyunKaydi } from './arayuz/kayitKoprusu.ts';
import { Uygulama, type DunyaPaketi } from './arayuz/uygulama.ts';

async function baslat(): Promise<void> {
  const kap = document.getElementById('uygulama');
  if (!kap) return;
  const { yonetici, sonuc } = await kayitBaslat();
  // Ses: ilk dokunuşta açılır (tarayıcı kuralı); düzeyler kayıttan.
  sesKur();
  sesAyarlariniUygula(yonetici.kayit.ayarlar);
  const dil = yonetici.kayit.ayarlar.dil;
  if (dil) dilSec(dil);
  document.documentElement.lang = aktifDil();
  const paket = dunya1 as unknown as DunyaPaketi;
  const uygulama = new Uygulama(kap, paket, new OyunKaydi(yonetici));
  uygulama.baslat(sonuc.kaynak === 'yedek' || sonuc.bozukAnahtar !== null);
}

void baslat();
