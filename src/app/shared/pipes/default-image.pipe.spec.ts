import { describe, it, expect } from 'vitest';
import { DefaultImagePipe } from './default-image.pipe';

describe('DefaultImagePipe', () => {
  const pipe = new DefaultImagePipe();

  it('returns the image when provided', () => {
    expect(pipe.transform('https://example.com/a.png')).toBe('https://example.com/a.png');
  });

  it.each([null, undefined, ''])('falls back to the default avatar for %p', value => {
    expect(pipe.transform(value)).toBe('/assets/default-avatar.svg');
  });
});
