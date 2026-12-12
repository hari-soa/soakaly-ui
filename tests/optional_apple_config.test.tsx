import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppleSignIn } from '../src/features/auth/apple_sign_in';
import { APPLE_CLIENT_ID, APPLE_REDIRECT_URI } from '../src/config/env';

const NOTE = 'Apple sign in is not configured yet.';

describe('optional Apple configuration', () => {
  it('defaults both Apple variables to empty strings when they are not set', () => {
    expect(APPLE_CLIENT_ID).toBe('');
    expect(APPLE_REDIRECT_URI).toBe('');
  });

  it('renders a note instead of failing when nothing is configured', () => {
    render(<AppleSignIn onToken={vi.fn()} onFailure={vi.fn()} />);
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });

  it('renders the note when only the client id is set', () => {
    render(<AppleSignIn onToken={vi.fn()} onFailure={vi.fn()} clientId="service.id" />);
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });

  it('renders the note when only the redirect url is set', () => {
    render(<AppleSignIn onToken={vi.fn()} onFailure={vi.fn()} redirectUri="https://app.test/callback" />);
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });

  it('renders the button once both values are set', () => {
    render(<AppleSignIn onToken={vi.fn()} onFailure={vi.fn()} clientId="service.id" redirectUri="https://app.test/callback" />);
    expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
