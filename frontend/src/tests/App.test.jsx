import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { buildWsBaseUrl, resolveImageUrl } from '../api/client';
import { adminAPI, authAPI, categoriesAPI, itemsAPI, matchesAPI } from '../api/endpoints';
import ItemCard from '../components/ItemCard';
import ItemReportForm from '../components/ItemReportForm';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import StatusBadge from '../components/StatusBadge';
import { AuthProvider } from '../context/AuthContext';
import { NotificationProvider } from '../context/NotificationContext';
import { ToastProvider } from '../context/ToastContext';
import AdminDashboardPage from '../pages/AdminDashboardPage';
import ItemDetailsPage from '../pages/ItemDetailsPage';
import LandingPage from '../pages/LandingPage';
import PossibleMatchesPage from '../pages/PossibleMatchesPage';

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => (
      <div data-testid="recharts-container" style={{ width: 500, height: 300 }}>
        {children}
      </div>
    ),
  };
});

vi.mock('../api/endpoints', () => ({
  authAPI: {
    me: vi.fn().mockRejectedValue(new Error('No token')),
  },
  adminAPI: {
    stats: vi.fn(),
    auditLogs: vi.fn(),
    exportCsvUrl: vi.fn(() => '/api/v1/admin/reports/export'),
  },
  categoriesAPI: {
    list: vi.fn().mockResolvedValue({ data: [{ id: 1, name: 'Bags & Backpacks', slug: 'bags-backpacks' }] }),
    create: vi.fn(),
    remove: vi.fn(),
  },
  itemsAPI: {
    getLost: vi.fn(),
    getFound: vi.fn(),
    createLost: vi.fn(),
    updateLost: vi.fn(),
    uploadLostImage: vi.fn(),
  },
  matchesAPI: {
    list: vi.fn(),
    getWeights: vi.fn(),
    evaluate: vi.fn(),
    updateWeights: vi.fn(),
    recompute: vi.fn(),
  },
  notificationsAPI: {
    list: vi.fn().mockResolvedValue({ data: [] }),
    unreadCount: vi.fn().mockResolvedValue({ data: { unread_count: 0 } }),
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

  it('renders multi-image gallery and Edit Report button for item owner', async () => {
    localStorage.setItem('findback_access_token', 'test-token');
    authAPI.me.mockResolvedValueOnce({
      data: { id: 'user-1', full_name: 'Aisha', role: { name: 'user' } },
    });
    itemsAPI.getLost.mockResolvedValueOnce({
      data: {
        id: 'item-1',
        item_type: 'lost',
        user_id: 'user-1',
        status: 'open',
        item_name: 'Silver Laptop',
        description: '13-inch laptop in sleeve',
        color: 'Silver',
        brand: 'Apple',
        location_name: 'Library',
        item_date: '2026-12-10',
        category: { id: 1, name: 'Electronics' },
        reporter: { full_name: 'Aisha', affiliation: 'Student' },
        primary_image_url: '/uploads/lost_items/one.jpg',
        images: [
          { id: 'img-1', image_url: '/uploads/lost_items/one.jpg', is_primary: true },
          { id: 'img-2', image_url: '/uploads/lost_items/two.jpg', is_primary: false },
        ],
      },
    });

    render(
      <MemoryRouter initialEntries={['/items/lost/item-1']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/items/:type/:id" element={<ItemDetailsPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Silver Laptop' })).toBeInTheDocument();
    expect(screen.getByText('Edit Report')).toBeInTheDocument();
    expect(screen.getByLabelText('View image 1')).toBeInTheDocument();
    expect(screen.getByLabelText('View image 2')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('View image 2'));
    const mainImg = screen.getByAltText('Silver Laptop');
    expect(mainImg.getAttribute('src')).toContain('/uploads/lost_items/two.jpg');
    localStorage.removeItem('findback_access_token');
  });

  it('displays dynamic AI weight labels on PossibleMatchesPage', async () => {
    matchesAPI.list.mockResolvedValueOnce({
      data: [
        {
          id: 'm-1',
          lost_item_id: 'l-1',
          found_item_id: 'f-1',
          match_percentage: 82.5,
          text_score: 0.8,
          image_score: 0.9,
          category_score: 1.0,
          color_score: 1.0,
          location_score: 0.7,
          date_score: 0.9,
          status: 'pending',
          explanation: { summary: 'High visual and text overlap', matching_attributes: ['Color'] },
          lost_item: { item_name: 'Blue Bottle', description: 'Insulated', location_name: 'Gym', item_date: '2026-12-10' },
          found_item: { item_name: 'Blue Flask', description: 'Metal', location_name: 'Gym', item_date: '2026-12-10' },
        },
      ],
    });
    matchesAPI.getWeights.mockResolvedValueOnce({
      data: { text: 0.35, image: 0.25, category: 0.15, color: 0.10, location: 0.10, date: 0.05 },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <PossibleMatchesPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Text (35%)')).toBeInTheDocument();
    expect(screen.getByText('Image (25%)')).toBeInTheDocument();
    expect(screen.getByText('Date (5%)')).toBeInTheDocument();
  });

  it('submits updated fields when ItemReportForm is in edit mode', async () => {
    itemsAPI.updateLost.mockResolvedValueOnce({ data: { id: 'item-99' } });
    const initialItem = {
      id: 'item-99',
      status: 'open',
      category: { id: 1, name: 'Bags & Backpacks' },
      item_name: 'Old Backpack Name',
      description: 'Black backpack with notebooks',
      color: 'Black',
      brand: 'JanSport',
      location_name: 'University Library',
      item_date: '2026-12-10',
      contact_preference: 'in_app',
      distinctive_features: 'Silver pin',
      images: [],
    };

    render(
      <MemoryRouter>
        <ToastProvider>
          <ItemReportForm mode="lost" initialItem={initialItem} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('option', { name: 'Bags & Backpacks' })).toBeInTheDocument();
    const nameInput = screen.getByDisplayValue('Old Backpack Name');
    fireEvent.change(nameInput, { target: { value: 'Updated Backpack Name' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Report Changes/i }));

    await waitFor(() => {
      expect(itemsAPI.updateLost).toHaveBeenCalledWith(
        'item-99',
        expect.objectContaining({ item_name: 'Updated Backpack Name' })
      );
    });
  });

  it('renders redesigned AdminDashboardPage KPIs, AI calibration studio, and confusion matrix', async () => {
    localStorage.setItem('findback_access_token', 'admin-token');
    authAPI.me.mockResolvedValueOnce({
      data: { id: 'admin-1', full_name: 'Dr. Vance', role: { name: 'admin' } },
    });
    adminAPI.stats.mockResolvedValueOnce({
      data: {
        kpis: {
          total_users: 24,
          total_lost_items: 12,
          total_found_items: 10,
          successful_recoveries: 5,
          pending_claims: 2,
          ai_possible_matches: 8,
        },
        category_stats: [{ category_id: 1, name: 'Bags', lost_count: 5, found_count: 4 }],
        monthly_stats: [{ month: '2026-12', lost: 5, found: 4, recovered: 2 }],
      },
    });
    matchesAPI.getWeights.mockResolvedValueOnce({
      data: { text: 0.25, category: 0.15, color: 0.1, image: 0.3, location: 0.1, date: 0.1 },
    });
    matchesAPI.evaluate.mockResolvedValueOnce({
      data: {
        threshold_percent: 45,
        total_pairs: 6,
        tp: 4,
        fp: 0,
        tn: 2,
        fn: 0,
        precision: 1,
        recall: 1,
        f1_score: 1,
        accuracy: 1,
      },
    });
    adminAPI.auditLogs.mockResolvedValueOnce({ data: [] });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <AdminDashboardPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    matchesAPI.updateWeights.mockResolvedValueOnce({
      data: { text: 0.3, category: 0.15, color: 0.1, image: 0.25, location: 0.1, date: 0.1 },
    });
    matchesAPI.evaluate.mockResolvedValueOnce({
      data: {
        threshold_percent: 45,
        total_pairs: 6,
        tp: 4,
        fp: 0,
        tn: 2,
        fn: 0,
        precision: 1,
        recall: 1,
        f1_score: 1,
        accuracy: 1,
      },
    });

    expect(await screen.findByText('Admin Analytics & System Control')).toBeInTheDocument();
    expect(screen.getByText('Custody Recovery Ratio: 50%')).toBeInTheDocument();
    expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    expect(screen.getByText('Confusion Matrix Breakdown')).toBeInTheDocument();
    expect(screen.getByText('Model Calibration Studio')).toBeInTheDocument();
    expect(screen.getByText('No audit events recorded yet')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('text weight slider'), { target: { value: '0.3' } });
    fireEvent.change(screen.getByLabelText('image weight slider'), { target: { value: '0.25' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Weights & Re-Evaluate/i }));

    await waitFor(() => {
      expect(matchesAPI.updateWeights).toHaveBeenCalledWith({
        text: 0.3,
        category: 0.15,
        color: 0.1,
        image: 0.25,
        location: 0.1,
        date: 0.1,
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset Defaults/i }));
    expect(screen.getByLabelText('text weight').value).toBe('0.25');
    localStorage.removeItem('findback_access_token');
  });

  it('renders dark Gentelella sidebar navigation and topbar for authenticated admin', async () => {
    localStorage.setItem('findback_access_token', 'admin-token');
    authAPI.me.mockResolvedValueOnce({
      data: { id: 'admin-1', full_name: 'Dr. Vance', email: 'admin@findback.edu', role: { name: 'admin' } },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <Layout>
                <div>Admin Workspace Content</div>
              </Layout>
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('GENERAL')).toBeInTheDocument();
    expect(screen.getByText('REPORTING')).toBeInTheDocument();
    expect(screen.getByText('ADMINISTRATION')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search lost & found items...')).toBeInTheDocument();
    expect(screen.getByText('Admin Workspace Content')).toBeInTheDocument();
    localStorage.removeItem('findback_access_token');
  });
});
