import { describe, it, expect } from 'vitest';
import surum from '../../oyun/public/surum.json';

describe('iskelet', () => {
  it('surum.json geçerli', () => {
    expect(surum.surum).toMatch(/^\d+\.\d+\.\d+$/);
    expect(surum.yenilikler.tr.length).toBeGreaterThan(0);
  });
});
