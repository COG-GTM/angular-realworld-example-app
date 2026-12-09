import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  let pipe: MarkdownPipe;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [MarkdownPipe] });
    pipe = TestBed.inject(MarkdownPipe);
  });

  it('renders markdown to HTML', async () => {
    const html = await pipe.transform('# Title\n\nSome **bold** text');
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('sanitizes unsafe HTML', async () => {
    const html = await pipe.transform('<img src="x" onerror="alert(1)"><script>alert(1)</script>');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('<script>');
  });

  it('returns an empty string for empty content', async () => {
    expect(await pipe.transform('')).toBe('');
  });
});
