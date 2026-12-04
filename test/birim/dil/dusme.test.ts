import { describe, it, expect, vi } from 'vitest';

// tr sözlüğünde bir anahtar eksikmiş gibi davran: en'e düşmeli.
vi.mock('../../../oyun/src/dil/tr.json', async (asil) => {
  const m = (await asil()) as { default: Record<string, unknown> };
  const kopya = { ...m.default };
  delete kopya['oyun.ileriAl'];
  return { default: kopya };
});

const { t, dilSec } = await import('../../../oyun/src/dil/dil.ts');

describe('eksik anahtarda düşme', () => {
  it('tr\'de eksik anahtar en metnine düşer', () => {
    dilSec('tr');
    expect(t('oyun.geriAl')).toBe('Geri al');
    expect(t('oyun.ileriAl')).toBe('Redo');
  });
});
