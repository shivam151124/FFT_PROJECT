import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../stores/authStore';

describe('app', () => {
  it('opens on the landing page with the join form', async () => {
    render(<App />);
    await waitFor(() => expect(useAuthStore.getState().authInitialized).toBe(true));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/lost in class/i);
    expect(screen.getByLabelText(/session code/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /join session/i })).toBeInTheDocument();
  });
});
