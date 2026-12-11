import { describe, expect, it } from 'vitest';
import { classifyFile, MAX_IMPORT_FILE_BYTES, needsResize, validateImportFile } from '../src/features/ai/file_rules';

describe('import file rules', () => {
  it.each([
    [{ type: 'image/png', name: 'a.png' }, 'image'],
    [{ type: 'video/mp4', name: 'a.mp4' }, 'video'],
    [{ type: 'text/plain', name: 'a.txt' }, 'text'],
    [{ type: '', name: 'recipe.MD' }, 'text'],
    [{ type: 'application/pdf', name: 'a.pdf' }, null],
  ])('classifies %o', (file, kind) => {
    expect(classifyFile(file)).toBe(kind);
  });

  it('accepts supported files and refuses the others', () => {
    expect(validateImportFile({ type: 'image/png', name: 'a.png', size: 1000 })).toBeNull();
    expect(validateImportFile({ type: 'application/pdf', name: 'a.pdf', size: 1000 })).toMatch(/picture, a video or a text/);
    expect(validateImportFile({ type: 'video/mp4', name: 'a.mp4', size: MAX_IMPORT_FILE_BYTES + 1 })).toMatch(/30 MB/);
  });

  it('only resizes big images', () => {
    expect(needsResize({ type: 'image/jpeg', size: 6 * 1024 * 1024 })).toBe(true);
    expect(needsResize({ type: 'image/jpeg', size: 1024 })).toBe(false);
    expect(needsResize({ type: 'video/mp4', size: 60 * 1024 * 1024 })).toBe(false);
  });
});
