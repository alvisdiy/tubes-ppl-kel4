import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Home from '../../src/pages/Home';
import * as artworkService from '../../src/services/artworkService';

vi.mock('../../src/services/artworkService', () => ({
  fetchArtworks: vi.fn(),
  searchArtworks: vi.fn(),
  fetchCategoryTerms: vi.fn(),
}));

const MOCK_FEATURED_ARTWORKS = [
  {
    id: 101,
    title: 'A Sunday on La Grande Jatte',
    artist_display: 'Georges Seurat',
    date_display: '1884/86',
    image_id: 'img-101',
    short_description: '<p>A landmark pointillist painting.</p>',
    thumbnail: { width: 800, height: 530 },
  },
  {
    id: 102,
    title: 'Nighthawks',
    artist_display: 'Edward Hopper',
    date_display: '1942',
    image_id: 'img-102',
    short_description: null,
    thumbnail: { width: 800, height: 430 },
  },
];

const MOCK_SPOTLIGHT_ARTWORK = {
  id: 201,
  title: 'Water Lilies',
  artist_display: 'Claude Monet',
  date_display: '1906',
  image_id: 'img-201',
  short_description: '<p>Impressionist study of light on water.</p>',
  thumbnail: { width: 800, height: 750 },
};

describe('TC-01: Homepage Rendering & Featured Artwork', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  it('renders hero heading, primary CTA, and featured artworks on API success', async () => {
    artworkService.fetchArtworks.mockResolvedValue({
      artworks: MOCK_FEATURED_ARTWORKS,
      pagination: { total: 120 },
    });
    artworkService.searchArtworks.mockResolvedValue({
      artworks: [MOCK_SPOTLIGHT_ARTWORK],
      pagination: { total: 1 },
    });
    artworkService.fetchCategoryTerms.mockResolvedValue({
      terms: [{ id: 'PC-1', title: 'Painting and Sculpture of Europe' }],
    });

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /discover\s*art collection/i })
    ).toBeInTheDocument();

    const exploreCta = screen.getByRole('link', { name: /explore artworks/i });
    expect(exploreCta).toBeInTheDocument();
    expect(exploreCta).toHaveAttribute('href', '/artworks');

    expect(
      await screen.findByText('A Sunday on La Grande Jatte')
    ).toBeInTheDocument();
    expect(screen.getByText('Nighthawks')).toBeInTheDocument();
    expect(screen.getByText('120 archived works')).toBeInTheDocument();

    expect(artworkService.fetchArtworks).toHaveBeenCalledTimes(1);
    expect(artworkService.fetchCategoryTerms).toHaveBeenCalledTimes(2);
  });

  it('renders error fallback state gracefully when featured artworks fail to load', async () => {
    artworkService.fetchArtworks.mockRejectedValue(
      new Error('Archive service unavailable')
    );
    artworkService.searchArtworks.mockRejectedValue(
      new Error('Spotlight service unavailable')
    );
    artworkService.fetchCategoryTerms.mockRejectedValue(
      new Error('Wings service unavailable')
    );

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /unable to load featured gallery/i })
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText('Archive service unavailable')
    ).toBeInTheDocument();
  });
});
