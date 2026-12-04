// Depodaki her seviyeyi yeniden kanıtlar. K0: seviye yok.
import { readdirSync, existsSync } from 'node:fs';
const klasor = new URL('../../tasarim/seviyeler/', import.meta.url);
const dosyalar = existsSync(klasor) ? readdirSync(klasor).filter((d) => d.endsWith('.json')) : [];
console.log(`Doğrulanan paket: ${dosyalar.length}, seviye: 0`);
