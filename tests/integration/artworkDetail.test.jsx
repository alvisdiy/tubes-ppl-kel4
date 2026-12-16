import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkDetail from '../../src/pages/ArtworkDetail';
import apiClient from '../../src/services/api';
import {
  ARTWORK_DETAIL_FIELDS,
  fetchArtworkById,
} from '../../src/services/artworkService';

const FULL_ARTWORK_RESPONSE = {
  id: 27992,
  title: 'A Sunday on La Grande Jatte — 1884',
  artist_id: 40810,
  artist_title: 'Georges Seurat',
  artist_display: 'Georges Seurat\nFrench, 1859–1891',
  date_display: '1884–86',
  medium_display: 'Oil on canvas',
  dimensions: '207.5 × 308.1 cm (81 3/4 × 121 1/4 in.)',
  department_title: 'Painting and Sculpture of Europe',
  department_id: 'PC-10',
  category_titles: ['Painting and Sculpture of Europe', 'Essentials'],
  category_ids: ['PC-10', 'PC-831'],
  classification_title: 'oil on canvas',
  style_title: 'Post-Impressionism',
  place_of_origin: 'France',
  credit_line: 'Helen Birch Bartlett Memorial Collection',
  description: '<p>Georges Seurat depicted Parisians relaxing on an island in the Seine.</p>',
  short_description: 'Pointillist masterpiece depicting leisure along the Seine.',
  is_public_domain: true,
  image_id: '2d484387-2509-5e8e-2c43-22f9981972eb',
  thumbnail: {
    lqip: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    width: 3000,
    height: 2000,
    alt_text: 'A Sunday on La Grande Jatte',
  },
};

function renderArtworkDetailPage(artworkId) {
  return render(
    <MemoryRouter initialEntries={[`/artworks/${artworkId}`]}>
      <Routes>
        <Route path="/artworks/:id" element={<ArtworkDetail />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('TC-09: Artwork Detail API Response Validation', () => {
  let getSpy;

  beforeEach(() => {
    window.scrollTo = vi.fn();
    getSpy = vi.spyOn(apiClient, 'get');
  });

  it('meminta detail artwork ke endpoint /artworks/{id} dengan parameter fields dan signal yang benar', async () => {
    const controller = new AbortController();

    getSpy.mockResolvedValueOnce({
      status: 200,
      data: {
        data: FULL_ARTWORK_RESPONSE,
      },
    });

    const result = await fetchArtworkById(27992, { signal: controller.signal });

    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(getSpy).toHaveBeenCalledWith('/artworks/27992', {
      params: {
        fields: ARTWORK_DETAIL_FIELDS,
      },
      signal: controller.signal,
    });
    expect(result).toEqual(FULL_ARTWORK_RESPONSE);
  });

  it('memvalidasi struktur response sukses HTTP 200 sesuai field yang digunakan UI', async () => {
    getSpy.mockImplementation((url) => {
      if (url === '/artworks/27993') {
        return Promise.resolve({
          status: 200,
          data: {
            data: {
              ...FULL_ARTWORK_RESPONSE,
              id: 27993,
            },
          },
        });
      }
      return Promise.resolve({
        status: 200,
        data: { data: [] },
      });
    });

    const result = await fetchArtworkById('27993');

    expect(result).toMatchObject({
      id: 27993,
      title: expect.any(String),
      artist_title: expect.any(String),
      artist_display: expect.any(String),
      date_display: expect.any(String),
      medium_display: expect.any(String),
      dimensions: expect.any(String),
      department_title: expect.any(String),
      department_id: expect.any(String),
      category_titles: expect.any(Array),
      classification_title: expect.any(String),
      place_of_origin: expect.any(String),
      credit_line: expect.any(String),
      description: expect.any(String),
      image_id: expect.any(String),
    });

    renderArtworkDetailPage('27993');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'A Sunday on La Grande Jatte — 1884',
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Oil on canvas/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Helen Birch Bartlett Memorial Collection/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Georges Seurat depicted Parisians relaxing on an island in the Seine\./i
      )
    ).toBeInTheDocument();
  });

  it('menangani response HTTP 404 dengan error normalization yang sesuai', async () => {
    const notFoundError = {
      response: {
        status: 404,
        data: {
          status: 404,
          error: 'Not Found',
          detail: 'Resource not found',
        },
      },
    };
    getSpy.mockRejectedValueOnce(notFoundError);

    await expect(fetchArtworkById('999404')).rejects.toThrow(
      'The requested record could not be found in the archive.'
    );
  });

  it('menangani response HTTP 5xx dengan detail maupun tanpa detail melalui error normalization', async () => {
    getSpy.mockRejectedValueOnce({
      response: {
        status: 500,
        data: {
          detail: 'Internal museum archive error',
        },
      },
    });

    await expect(fetchArtworkById('999500')).rejects.toThrow(
      'Internal museum archive error'
    );

    getSpy.mockRejectedValueOnce({
      response: {
        status: 503,
        data: {},
      },
    });

    await expect(fetchArtworkById('999503')).rejects.toThrow(
      'Archive request failed with status 503.'
    );
  });

  it('menangani network error (tanpa response) dan request yang dibatalkan (CanceledError)', async () => {
    getSpy.mockRejectedValueOnce({
      request: {},
    });

    await expect(fetchArtworkById('999001')).rejects.toThrow(
      'Unable to reach the Art Institute of Chicago API. Please check your connection.'
    );

    const cancelError = Object.assign(new Error('canceled'), {
      name: 'CanceledError',
    });
    getSpy.mockRejectedValueOnce(cancelError);

    await expect(fetchArtworkById('999002')).rejects.toBe(cancelError);
  });

  it('menangani response tidak lengkap saat payload data bernilai null atau undefined', async () => {
    getSpy.mockResolvedValueOnce({
      status: 200,
      data: {
        data: null,
      },
    });

    const nullResult = await fetchArtworkById('888001');
    expect(nullResult).toBeNull();

    getSpy.mockResolvedValueOnce({
      status: 200,
      data: {},
    });

    const missingDataResult = await fetchArtworkById('888002');
    expect(missingDataResult).toBeUndefined();

    // Saat UI menerima data null dari service, ArtworkDetail menampilkan state not-found
    renderArtworkDetailPage('888001');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Artwork Not Found' })
    ).toBeInTheDocument();
  });

  it('menangani response tidak lengkap dengan field opsional yang hilang tanpa error di service maupun UI', async () => {
    getSpy.mockResolvedValueOnce({
      status: 200,
      data: {
        data: {
          id: 888003,
          title: null,
          artist_title: null,
          artist_display: null,
          description: null,
          short_description: null,
          image_id: null,
          department_id: null,
          category_titles: null,
        },
      },
    });

    renderArtworkDetailPage('888003');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Untitled Work' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Curatorial description is not currently archived for this artwork.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Archival image unavailable')).toBeInTheDocument();

    // Tidak memanggil /artworks/search untuk related artworks karena department_id kosong
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(1);
    });
  });
});
