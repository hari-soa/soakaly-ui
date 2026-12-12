import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from './test_utils';

const renderAt = (path: string) => renderApp(path);

describe('app shell', () => {
  it('shows the home page with the main navigation', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('My recipes');
    expect(screen.getAllByRole('link', { name: /recipes/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('navigation', { name: 'Main tabs' })).toBeInTheDocument();
    screen.getAllByRole('link', { name: 'New recipe' }).forEach((link) => expect(link).toHaveAttribute('href', '/recipes/new'));
  });

  it('shows the Soakaly logo in the top bar', () => {
    const { container } = renderAt('/');
    const logo = container.querySelector('header img');
    expect(logo).toHaveAttribute('src', '/icons/logo.png');
    expect(screen.getByRole('link', { name: 'Soakaly home' })).toBeInTheDocument();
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
