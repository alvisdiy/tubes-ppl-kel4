
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ArtistProfileDrawer from '../../src/components/artists/ArtistProfileDrawer';
import {
  fetchArtistById,
  fetchArtworksByArtist,
} from '../../src/services/artistService';

vi.mock('../../src/services/artistService', () => ({
  fetchArtistById: vi.fn(),
  fetchArtworksByArtist: vi.fn(),
}));

const MOCK_ARTIST = {
  id: 40810,
  title: 'Georges Seurat',
  is_artist: true,
  birth_date: 1859,
  death_date: 1891,
  description: '<p>French Post-Impressionist painter.</p>',
};

const MOCK_ARTWORKS = [
  {
    id: 27992,
    title: 'A Sunday on La Grande Jatte',
    artist_title: 'Georges Seurat',
    image_id: null,
    date_display: '1884–1886',
  },
  {
    id: 27993,
    title: 'Bathers at Asnières',
    artist_title: 'Georges Seurat',
    image_id: null,
    date_display: '1884',
  },
];

function renderArtistProfile(artistId = 40810) {
  return render(
    <MemoryRouter>
      <ArtistProfileDrawer
        artistId={artistId}
        onClose={vi.fn()}
      />
    </MemoryRouter>
  );
}

describe('TC-07: Artist Profile & Associated Artworks', () => {
  beforeEach(() => {
    fetchArtistById.mockResolvedValue(MOCK_ARTIST);

    fetchArtworksByArtist.mockResolvedValue({
      artworks: MOCK_ARTWORKS,
      pagination: {
        current_page: 1,
        total_pages: 1,
        total: 2,
        limit: 8,
      },
    });
  });

  it('menampilkan informasi profil seniman dengan benar', async () => {
    renderArtistProfile();

    expect(
      await screen.findByRole('heading', {
        name: 'Georges Seurat',
      })
    ).toBeInTheDocument();

    expect(screen.getByText('1859')).toBeInTheDocument();
    expect(screen.getByText('1891')).toBeInTheDocument();

    expect(
      screen.getByText('French Post-Impressionist painter.')
    ).toBeInTheDocument();
  });

  it('menampilkan daftar karya yang terkait dengan seniman', async () => {
    renderArtistProfile();

    expect(
      await screen.findByRole('heading', {
        name: 'Associated Artworks',
      })
    ).toBeInTheDocument();

    expect(
      await screen.findByRole('link', {
        name: 'View A Sunday on La Grande Jatte by Georges Seurat',
      })
    ).toHaveAttribute('href', '/artworks/27992');

    expect(
      screen.getByRole('link', {
        name: 'View Bathers at Asnières by Georges Seurat',
      })
    ).toHaveAttribute('href', '/artworks/27993');

    expect(fetchArtworksByArtist).toHaveBeenCalledWith(
      40810,
      expect.objectContaining({
        page: 1,
        limit: 8,
      })
    );
  });

  it('menampilkan pesan ketika seniman tidak memiliki karya', async () => {
    fetchArtworksByArtist.mockResolvedValue({
      artworks: [],
      pagination: {
        current_page: 1,
        total_pages: 1,
        total: 0,
        limit: 8,
      },
    });

    renderArtistProfile();

    expect(
      await screen.findByText('No catalogued artworks linked')
    ).toBeInTheDocument();

    expect(
  screen.getByText(
    /The Art Institute of Chicago API does not list digitized works linked directly to this creator record/i
  )
).toBeInTheDocument();
  });
});