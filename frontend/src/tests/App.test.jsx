import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { buildWsBaseUrl, resolveImageUrl } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import ItemCard from '../components/ItemCard';
import ProtectedRoute from '../components/ProtectedRoute';
import LandingPage from '../pages/LandingPage';
import { AuthProvider } from '../context/AuthContext';

vi.mock('../api/endpoints', () => ({
  authAPI: {
    me: vi.fn().mockRejectedValue(new Error('No token')),
  },
}));

describe('FindBack Frontend Components', () => {
  it('renders StatusBadge with normalized text', () => {
    render(<StatusBadge status="under_review" />);
    expect(screen.getByText('under review')).toBeInTheDocument();
  });

  it('renders ItemCard with item details and location', () => {
    const sampleItem = {
      id: '1234',
      item_type: 'lost',
      status: 'open',
      item_name: 'Black backpack',
      description: 'Contains university notebooks',
      color: 'Black',
      location_name: 'University library',
      item_date: '2026-12-01',
      category: { name: 'Bags & Backpacks' },
      primary_image_url: null,
    };
    render(
      <MemoryRouter>
        <ItemCard item={sampleItem} />
      </MemoryRouter>
    );
    expect(screen.getByText('Black backpack')).toBeInTheDocument();
    expect(screen.getByText('University library')).toBeInTheDocument();
    expect(screen.getByText('Bags & Backpacks')).toBeInTheDocument();
  });

  it('renders LandingPage hero and AI preview', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LandingPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Reuniting Campus Items/i)).toBeInTheDocument();
    expect(screen.getByText(/Live AI Matching Preview/i)).toBeInTheDocument();
  });

  it('resolves image URLs and WebSocket URLs for both absolute and relative API paths', () => {
    expect(resolveImageUrl(null)).toBeNull();
    expect(resolveImageUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg');
    expect(resolveImageUrl('/uploads/items/a.jpg')).toBe('http://localhost:8000/uploads/items/a.jpg');

    expect(buildWsBaseUrl('http://localhost:8000/api/v1', '')).toBe('ws://localhost:8000/api/v1');
    expect(buildWsBaseUrl('https://api.findback.edu/api/v1', '')).toBe('wss://api.findback.edu/api/v1');
    expect(buildWsBaseUrl('/api/v1', '')).toMatch(/^ws:\/\/.+\/api\/v1$/);
  });

  it('redirects unauthenticated users in ProtectedRoute to /login', async () => {
    localStorage.removeItem('findback_access_token');
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Sign In Screen</div>} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>Private Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText('Sign In Screen')).toBeInTheDocument();
  });
});
