import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from '../src/app/app';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe('app shell', () => {
  it('shows the home page with the main navigation', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Every recipe you love');
    expect(screen.getAllByRole('link', { name: /recipes/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('navigation', { name: 'Main tabs' })).toBeInTheDocument();
    screen.getAllByRole('link', { name: 'New recipe' }).forEach((link) => expect(link).toHaveAttribute('href', '/recipes/new'));
  });

  it('links every tab to its route', () => {
    renderAt('/');
    const tabs = screen.getByRole('navigation', { name: 'Main tabs' });
    const hrefs = Array.from(tabs.querySelectorAll('a')).map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(['/', '/search', '/recipes/new', '/shared', '/settings']);
  });

  it('shows the not found page for unknown routes', () => {
    renderAt('/nowhere');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('not in the notebook');
  });
});
