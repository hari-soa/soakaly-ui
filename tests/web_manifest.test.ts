import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));

describe('web manifest', () => {
  it('describes an installable standalone app', () => {
    expect(manifest.name).toBe('Soakaly');
    expect(manifest.short_name).toBe('Soakaly');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
  });

  it('uses the light notebook colors', () => {
    expect(manifest.theme_color).toBe('#f7f1e5');
    expect(manifest.background_color).toBe('#f7f1e5');
  });

  it('declares 192, 512 and maskable icons that exist on disk', () => {
    const sizes = manifest.icons.map((icon: { sizes: string; purpose: string }) => `${icon.sizes}:${icon.purpose}`);
    expect(sizes).toEqual(expect.arrayContaining(['192x192:any', '512x512:any', '512x512:maskable']));
    manifest.icons.forEach((icon: { src: string }) => expect(existsSync(`public${icon.src}`)).toBe(true));
  });

  it('points its shortcuts at existing routes', () => {
    expect(manifest.shortcuts.map((shortcut: { url: string }) => shortcut.url)).toEqual(['/recipes/new', '/recipes/import']);
  });

  it('is linked from the page together with the touch icon', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('rel="apple-touch-icon"');
  });
});
