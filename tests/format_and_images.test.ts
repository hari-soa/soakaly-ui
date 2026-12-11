import { describe, expect, it } from 'vitest';
import { formatDuration, formatHost, formatServings } from '../src/features/recipes/format_recipe';
import { dataUrlToBlob, fitWithin } from '../src/features/recipes/image_tools';

describe('format helpers', () => {
  it('formats durations', () => {
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(25)).toBe('25 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(95)).toBe('1 h 35');
    expect(formatDuration(125)).toBe('2 h 05');
  });

  it('formats servings', () => {
    expect(formatServings(null)).toBeNull();
    expect(formatServings(1)).toBe('1 serving');
    expect(formatServings(4)).toBe('4 servings');
  });

  it('shows the host of a link', () => {
    expect(formatHost('https://www.example.test/a/b?c=1')).toBe('example.test');
    expect(formatHost('not a url')).toBe('not a url');
  });
});

describe('image tools', () => {
  it('keeps small images and shrinks large ones with their ratio', () => {
    expect(fitWithin({ width: 800, height: 600 }, 1200)).toEqual({ width: 800, height: 600 });
    expect(fitWithin({ width: 4000, height: 3000 }, 1000)).toEqual({ width: 1000, height: 750 });
    expect(fitWithin({ width: 3000, height: 6000 }, 1200)).toEqual({ width: 600, height: 1200 });
    expect(fitWithin({ width: 10000, height: 1 }, 100)).toEqual({ width: 100, height: 1 });
  });

  it('turns a data url back into a blob', async () => {
    const blob = dataUrlToBlob(`data:image/png;base64,${btoa('hello')}`);
    expect(blob.type).toBe('image/png');
    expect(await blob.text()).toBe('hello');
  });
});
