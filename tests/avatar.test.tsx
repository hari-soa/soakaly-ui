import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from '../src/components/profiles/avatar';

describe('Avatar', () => {
  it('shows the photo when there is one', () => {
    render(<Avatar name="Marie" imageUrl="https://media.test/a.jpg" />);
    expect(screen.getByRole('img', { name: 'Photo of Marie' })).toHaveAttribute('src', 'https://media.test/a.jpg');
  });

  it('falls back to the default silhouette', () => {
    render(<Avatar name="Marie" imageUrl={null} />);
    expect(screen.getByRole('img', { name: 'Marie has no photo yet' })).toBeInTheDocument();
  });
});
