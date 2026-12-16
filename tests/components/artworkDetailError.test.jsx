import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkDetail from '../../src/pages/ArtworkDetail';
import * as artworkService from '../../src/services/artworkService';

vi.mock('../../src/services/artworkService', () => ({
  fetchArtworkById: vi.fn(),
  fetchRelatedArtworks: vi.fn(),
}));

const VALID_ARTWORK = {
  id: 27992,
  title: 'A Sunday on La Grande Jatte — 1884',
  artist_title: 'Georges Seurat',
  artist_display: 'Georges Seurat\nFrench, 1859–1891',
  date_display: '1884–86',
  medium_display: 'Oil on canvas',
  department_title: 'Painting and Sculpture of Europe',
  department_id: 'PC-10',
  image_id: '2d484387-2509-5e8e-2c43-22f9981972eb',
};

function renderArtworkDetail(artworkId = 'invalid-id') {
  return render(
    <MemoryRouter initialEntries={[`/artworks/${artworkId}`]}>
      <Routes>
        <Route path="/artworks/:id" element={<ArtworkDetail />} />
        <Route
          path="/artworks"
          element={<h1>Artwork Explorer Page</h1>}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('TC-11: Invalid Artwork ID & Detail Error State', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    artworkService.fetchRelatedArtworks.mockResolvedValue([]);
  });

  it('menampilkan state Artwork Not Found ketika ID tidak valid atau API mengembalikan 404', async () => {
    artworkService.fetchArtworkById.mockRejectedValueOnce(
      new Error('The requested record could not be found in the archive.')
    );

    renderArtworkDetail('not-a-valid-id');

    const alert = await screen.findByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Artwork Not Found' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('The requested record could not be found in the archive.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Return to Exhibition' })
    ).toHaveAttribute('href', '/artworks');
  });

  it('menampilkan state Unable to Load Artwork ketika API gagal (5xx/network) dan mendukung Try Again', async () => {
    const user = userEvent.setup();

    artworkService.fetchArtworkById
      .mockRejectedValueOnce(new Error('Archive request failed with status 500.'))
      .mockResolvedValueOnce(VALID_ARTWORK);

    renderArtworkDetail('27992');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Unable to Load Artwork' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Archive request failed with status 500.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /try again/i }));

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'A Sunday on La Grande Jatte — 1884',
      })
    ).toBeInTheDocument();
    expect(artworkService.fetchArtworkById).toHaveBeenCalledTimes(2);
  });

  it('menampilkan fallback gambar ketika image_id tidak tersedia (null) tanpa merusak metadata artwork', async () => {
    artworkService.fetchArtworkById.mockResolvedValueOnce({
      ...VALID_ARTWORK,
      image_id: null,
    });

    renderArtworkDetail('27992');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'A Sunday on La Grande Jatte — 1884',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'A Sunday on La Grande Jatte — 1884 archival image unavailable',
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Archival image unavailable')).toBeInTheDocument();
    expect(
      screen.getByText('This work has no digitized image in the archive')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /view .* in fullscreen/i })
    ).not.toBeInTheDocument();
  });

  it('menampilkan fallback gambar ketika elemen <img> gagal dimuat (onError)', async () => {
    artworkService.fetchArtworkById.mockResolvedValueOnce(VALID_ARTWORK);

    renderArtworkDetail('27992');

    const img = await screen.findByRole('img', {
      name: 'A Sunday on La Grande Jatte — 1884 by Georges Seurat',
    });
    expect(img).toHaveAttribute(
      'src',
      '/api/iiif/2d484387-2509-5e8e-2c43-22f9981972eb/full/843,/0/default.jpg'
    );

    fireEvent.error(img);

    expect(
      await screen.findByText('Archival image unavailable')
    ).toBeInTheDocument();
  });

  it('mendukung navigasi kembali ke halaman exhibition dari link Back to Exhibition dan Return to Exhibition', async () => {
    const user = userEvent.setup();
    artworkService.fetchArtworkById.mockRejectedValueOnce(
      new Error('The requested record could not be found in the archive.')
    );

    renderArtworkDetail('99999999');

    await screen.findByRole('heading', { level: 1, name: 'Artwork Not Found' });

    const backLink = screen.getByRole('link', { name: /back to exhibition/i });
    expect(backLink).toHaveAttribute('href', '/artworks');

    await user.click(screen.getByRole('link', { name: 'Return to Exhibition' }));

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Artwork Explorer Page',
      })
    ).toBeInTheDocument();
  });
});
