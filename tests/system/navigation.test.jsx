import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/App';
import * as artworkService from '../../src/services/artworkService';
import * as artistService from '../../src/services/artistService';

vi.mock('../../src/services/artworkService', () => ({
  fetchArtworks: vi.fn(),
  searchArtworks: vi.fn(),
  fetchCategoryTerms: vi.fn(),
  fetchArtworkById: vi.fn(),
  fetchRelatedArtworks: vi.fn(),
}));

vi.mock('../../src/services/artistService', () => ({
  searchArtists: vi.fn(),
  fetchArtistById: vi.fn(),
  fetchArtworksByArtist: vi.fn(),
}));

describe('TC-02: Main Navigation & Routing', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    window.history.pushState({}, '', '/');

    artworkService.fetchArtworks.mockResolvedValue({
      artworks: [],
      pagination: { total: 0, total_pages: 1, current_page: 1 },
    });
    artworkService.searchArtworks.mockResolvedValue({
      artworks: [],
      pagination: { total: 0, total_pages: 1, current_page: 1 },
    });
    artworkService.fetchCategoryTerms.mockResolvedValue({ terms: [] });
    artworkService.fetchArtworkById.mockResolvedValue({
      id: 123,
      title: 'Sunflowers in Provence',
      artist_title: 'Vincent van Gogh',
      date_display: '1888',
      image_id: 'img-123',
      department_title: 'Painting and Sculpture of Europe',
    });
    artworkService.fetchRelatedArtworks.mockResolvedValue([]);

    artistService.searchArtists.mockResolvedValue({
      artists: [],
      pagination: { total: 0, total_pages: 1, current_page: 1 },
    });
  });

  it('renders Homepage on root route "/"', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /discover\s*art collection/i })
    ).toBeInTheDocument();
  });

  it('renders Artwork Explorer on "/artworks"', async () => {
    window.history.pushState({}, '', '/artworks');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /^artworks$/i })
    ).toBeInTheDocument();
  });

  it('renders Artist Explorer on "/artists"', async () => {
    window.history.pushState({}, '', '/artists');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /meet the artists/i })
    ).toBeInTheDocument();
  });

  it('renders Artwork Detail on "/artworks/123"', async () => {
    window.history.pushState({}, '', '/artworks/123');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /sunflowers in provence/i })
    ).toBeInTheDocument();
    expect(artworkService.fetchArtworkById).toHaveBeenCalledWith(
      '123',
      expect.objectContaining({ signal: expect.any(Object) })
    );
  });

  it('renders NotFound page on unknown route "/route-tidak-ada"', async () => {
    window.history.pushState({}, '', '/route-tidak-ada');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /gallery room not found/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/404 · uncatalogued route/i)).toBeInTheDocument();
  });

  it('navigates from Homepage to Artwork Explorer via Navbar link', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /discover\s*art collection/i })
    ).toBeInTheDocument();

    const artworksLinks = screen.getAllByRole('link', { name: /^artworks$/i });
    await user.click(artworksLinks[0]);

    expect(
      await screen.findByRole('heading', { name: /^artworks$/i })
    ).toBeInTheDocument();
  });
});
