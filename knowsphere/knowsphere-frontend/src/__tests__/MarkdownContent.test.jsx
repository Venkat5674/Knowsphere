import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import MarkdownContent from '../components/MarkdownContent.jsx';

describe('MarkdownContent', () => {
  it('renders headings, normalized bullet lists, tables, inline code, and fenced code blocks', () => {
    const sample = [
      '## Key Findings',
      'Use `JWT_SECRET` for signing tokens.',
      '• First item',
      '• Second item',
      '',
      '| Metric | Value |',
      '| --- | --- |',
      '| Latency | 120ms |',
      '',
      '```json',
      '{"status":"ok"}',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownContent content={sample} />);

    expect(screen.getByText('Key Findings')).toBeInTheDocument();
    expect(screen.getByText('First item')).toBeInTheDocument();
    expect(screen.getByText('Second item')).toBeInTheDocument();

    // Inline code must not be wrapped in a <pre> block
    const inlineCode = screen.getByText('JWT_SECRET');
    expect(inlineCode.tagName).toBe('CODE');
    expect(inlineCode.closest('pre')).toBeNull();

    // Table renders properly
    expect(container.querySelector('table')).not.toBeNull();
    expect(screen.getByText('Latency')).toBeInTheDocument();
    expect(screen.getByText('120ms')).toBeInTheDocument();

    // Fenced code block renders with language label and copy button
    expect(screen.getByText('json')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /copy/i })).toBeInTheDocument();
    expect(container.querySelector('pre code')?.textContent).toContain('{"status":"ok"}');
  });
});
