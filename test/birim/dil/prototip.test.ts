// İnceleme bulgusu B7: t() yalnızca sözlüğün kendi anahtarlarını görür.
import { describe, it, expect } from 'vitest';
import { t, dilSec } from '../../../oyun/src/dil/dil.ts';

describe('B7: prototip anahtarları', () => {
  it.each(['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf'])('%s anahtarın kendisine düşer', (k) => {
    for (const kod of ['tr', 'en']) {
      dilSec(kod);
      expect(t(k)).toBe(k);
      expect(t(k, { sayi: 2 })).toBe(k);
    }
  });
});
