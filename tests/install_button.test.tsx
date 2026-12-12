import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { InstallButton } from '../src/features/install/install_button';
import { useInstallPrompt } from '../src/features/install/use_install_prompt';
import { renderApp } from './test_utils';

const buildPromptEvent = (outcome: 'accepted' | 'dismissed' = 'accepted') => {
  const prompt = vi.fn(async () => undefined);
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome }) });
  return { event, prompt };
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('install prompt hook', () => {
  it('offers nothing before the browser says the app is installable', () => {
    const { result } = renderHook(() => useInstallPrompt());
    expect(result.current.canInstall).toBe(false);
    expect(result.current.needsManualSteps).toBe(false);
  });

  it('keeps the browser prompt for later and asks for it on install', async () => {
    const { result } = renderHook(() => useInstallPrompt());
    const { event, prompt } = buildPromptEvent();
    act(() => {
      window.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(result.current.canInstall).toBe(true);
    await act(async () => {
      await result.current.install();
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(result.current.canInstall).toBe(false);
  });

  it('stops offering the install once the app is installed', () => {
    const { result } = renderHook(() => useInstallPrompt());
    act(() => {
      window.dispatchEvent(buildPromptEvent().event);
    });
    expect(result.current.canInstall).toBe(true);
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(result.current.canInstall).toBe(false);
  });

  it('offers nothing when the app already runs installed', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })));
    const { result } = renderHook(() => useInstallPrompt());
    act(() => {
      window.dispatchEvent(buildPromptEvent().event);
    });
    expect(result.current.canInstall).toBe(false);
  });
});

describe('install button', () => {
  it('is hidden by default', () => {
    render(<InstallButton />);
    expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument();
  });

  it('shows up and opens the browser install dialog', async () => {
    render(<InstallButton />);
    const { event, prompt } = buildPromptEvent();
    act(() => {
      window.dispatchEvent(event);
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Install' }));
    expect(prompt).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Install' })).not.toBeInTheDocument());
  });

  it('explains the manual steps on iPhone and iPad', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    render(<InstallButton />);
    await userEvent.click(screen.getByRole('button', { name: 'Install' }));
    expect(screen.getByRole('status')).toHaveTextContent('Add to Home Screen');
    await userEvent.click(screen.getByRole('button', { name: 'Install' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('appears in the top bar of the app', () => {
    renderApp('/');
    act(() => {
      window.dispatchEvent(buildPromptEvent().event);
    });
    expect(screen.getByRole('button', { name: 'Install' })).toBeInTheDocument();
  });
});
