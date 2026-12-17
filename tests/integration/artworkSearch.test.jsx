import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkExplorer from '../../src/pages/ArtworkExplorer';
import { apiGet } from '../../src/services/api';
import { ARTWORK_CARD_FIELDS } from '../../src/services/artworkService';

vi.mock('../../src/services/api', () => ({
  apiGet: vi.fn(),
}));

const DEFAULT_ARTWORKS = [
  {
    id: 101,
    title: 'A Sunday on La Grande Jatte',
    artist_title: 'Georges Seurat',
    date_display: '1884–1886',
    image_id: 'img-101',
  },
];

const MONET_ARTWORKS = [
  {
    id: 202,
    title: 'Water Lilies',
    artist_title: 'Claude Monet',
    date_display: '1906',
    image_id: 'img-202',
  },
];

function renderArtworkExplorer(initialEntry = '/artworks') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ArtworkExplorer />
    </MemoryRouter>
  );
}

describe('TC-03: Artwork Search Validation', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();

    apiGet.mockImplementation((url, params) => {
      if (url === '/category-terms/search') {
        return Promise.resolve({
          data: [],
          pagination: { current_page: 1, total_pages: 1, total: 0, limit: 100 },
        });
      }

      if (url === '/artworks/search') {
        if (params?.q === 'Monet') {
          return Promise.resolve({
            data: MONET_ARTWORKS,
            pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
          });
        }
        if (params?.q === 'Starry Night') {
          return Promise.resolve({
            data: [
              {
                id: 303,
                title: 'The Bedroom',
                artist_title: 'Vincent van Gogh',
                date_display: '1889',
                image_id: 'img-303',
              },
            ],
            pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
          });
        }
        return Promise.resolve({
          data: [],
          pagination: { current_page: 1, total_pages: 0, total: 0, limit: 12 },
        });
      }

      return Promise.resolve({
        data: DEFAULT_ARTWORKS,
        pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
      });
    });
  });

  it('memicu pencarian dengan keyword valid dan mengirim parameter yang benar ke API', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    expect(
      await screen.findByRole('heading', { name: 'A Sunday on La Grande Jatte' })
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText(
      /search artworks by title, artist, or subject/i
    );
    const submitButton = within(screen.getByRole('search')).getByRole('button', {
      name: /^search$/i,
    });

    await user.type(searchInput, 'Monet');
    await user.click(submitButton);

    expect(await screen.findByRole('heading', { name: 'Water Lilies' })).toBeInTheDocument();

    expect(apiGet).toHaveBeenCalledWith(
      '/artworks/search',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
        q: 'Monet',
      },
      expect.any(AbortSignal)
    );
  });

  it('menghapus spasi di awal dan akhir input (trim) sebelum dikirim ke service/API', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('heading', { name: 'A Sunday on La Grande Jatte' });

    const searchInput = screen.getByLabelText(
      /search artworks by title, artist, or subject/i
    );
    const submitButton = within(screen.getByRole('search')).getByRole('button', {
      name: /^search$/i,
    });

    await user.type(searchInput, '  Starry Night  ');
    await user.click(submitButton);

    expect(await screen.findByRole('heading', { name: 'The Bedroom' })).toBeInTheDocument();

    expect(apiGet).toHaveBeenCalledWith(
      '/artworks/search',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
        q: 'Starry Night',
      },
      expect.any(AbortSignal)
    );
  });

  it('menangani input kosong atau hanya whitespace sesuai perilaku aktual tanpa validasi error buatan', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('heading', { name: 'A Sunday on La Grande Jatte' });

    const searchCallsBefore = apiGet.mock.calls.filter(
      ([url]) => url === '/artworks' || url === '/artworks/search'
    ).length;

    const searchInput = screen.getByLabelText(
      /search artworks by title, artist, or subject/i
    );
    const submitButton = within(screen.getByRole('search')).getByRole('button', {
      name: /^search$/i,
    });

    // Kondisi awal kosong: submit whitespace tidak memicu /artworks/search dan tidak memunculkan error validasi
    await user.type(searchInput, '   ');
    await user.click(submitButton);

    const searchCallsAfter = apiGet.mock.calls.filter(
      ([url]) => url === '/artworks' || url === '/artworks/search'
    ).length;

    expect(searchCallsAfter).toBe(searchCallsBefore);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('kembali memanggil /artworks saat query aktif dibersihkan dengan spasi atau Clear search', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer('/artworks?q=Monet');

    expect(await screen.findByRole('heading', { name: 'Water Lilies' })).toBeInTheDocument();

    const searchInput = screen.getByLabelText(
      /search artworks by title, artist, or subject/i
    );
    const submitButton = within(screen.getByRole('search')).getByRole('button', {
      name: /^search$/i,
    });

    await user.clear(searchInput);
    await user.type(searchInput, '   ');
    await user.click(submitButton);

    expect(
      await screen.findByRole('heading', { name: 'A Sunday on La Grande Jatte' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenLastCalledWith(
      '/artworks',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
      },
      expect.any(AbortSignal)
    );
  });

  it('menampilkan empty state saat hasil pencarian kosong', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('heading', { name: 'A Sunday on La Grande Jatte' });

    const searchInput = screen.getByLabelText(
      /search artworks by title, artist, or subject/i
    );
    const submitButton = within(screen.getByRole('search')).getByRole('button', {
      name: /^search$/i,
    });

    await user.type(searchInput, 'KaryaTidakDitemukan');
    await user.click(submitButton);

    expect(await screen.findByRole('heading', { name: 'No artworks found' })).toBeInTheDocument();
    expect(
      screen.getByText(/no works match your current search or filters/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset Filters' })).toBeInTheDocument();
  });

  it('menampilkan error state saat service/API gagal dan dapat dicoba ulang lewat Try Again', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    apiGet.mockImplementation((url) => {
      if (url === '/category-terms/search') {
        return Promise.resolve({
          data: [],
          pagination: { current_page: 1, total_pages: 1, total: 0, limit: 100 },
        });
      }

      if (shouldFail) {
        shouldFail = false;
        return Promise.reject(
          new Error('Unable to reach the Art Institute of Chicago API. Please check your connection.')
        );
      }

      return Promise.resolve({
        data: DEFAULT_ARTWORKS,
        pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
      });
    });

    renderArtworkExplorer();

    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByRole('heading', { name: 'The collection could not be loaded' })
    ).toBeInTheDocument();
    expect(
      within(alert).getByText(/unable to reach the art institute of chicago api/i)
    ).toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'A Sunday on La Grande Jatte' })
      ).toBeInTheDocument();
    });
  });
});
