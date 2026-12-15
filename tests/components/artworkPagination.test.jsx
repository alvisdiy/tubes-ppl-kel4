import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkExplorer from '../../src/pages/ArtworkExplorer';
import * as artworkService from '../../src/services/artworkService';

vi.mock('../../src/services/artworkService', () => ({
  fetchCategoryTerms: vi.fn(),
  searchArtworks: vi.fn(),
}));

const PAGE_FIXTURES = {
  1: {
    artworks: [
      {
        id: 11,
        title: 'Artwork Page 1 Item A',
        artist_title: 'Artist One',
        date_display: '1880',
        image_id: 'img-11',
      },
      {
        id: 12,
        title: 'Artwork Page 1 Item B',
        artist_title: 'Artist Two',
        date_display: '1881',
        image_id: 'img-12',
      },
    ],
    pagination: { current_page: 1, total_pages: 3, total: 36, limit: 12 },
  },
  2: {
    artworks: [
      {
        id: 21,
        title: 'Artwork Page 2 Item A',
        artist_title: 'Artist Three',
        date_display: '1890',
        image_id: 'img-21',
      },
    ],
    pagination: { current_page: 2, total_pages: 3, total: 36, limit: 12 },
  },
  3: {
    artworks: [
      {
        id: 31,
        title: 'Artwork Page 3 Last Item',
        artist_title: 'Artist Four',
        date_display: '1905',
        image_id: 'img-31',
      },
    ],
    pagination: { current_page: 3, total_pages: 3, total: 36, limit: 12 },
  },
};

function renderArtworkExplorer(initialEntry = '/artworks') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ArtworkExplorer />
    </MemoryRouter>
  );
}

describe('TC-05: Artwork Pagination & Empty Result', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();

    artworkService.fetchCategoryTerms.mockResolvedValue({
      terms: [],
      pagination: { current_page: 1, total_pages: 1, total: 0, limit: 100 },
    });

    artworkService.searchArtworks.mockImplementation(({ page }) => {
      return Promise.resolve(PAGE_FIXTURES[page] || PAGE_FIXTURES[1]);
    });
  });

  it('menampilkan data halaman awal dan menonaktifkan Previous di halaman 1', async () => {
    renderArtworkExplorer();

    expect(
      await screen.findByRole('heading', { name: 'Artwork Page 1 Item A' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Artwork Page 1 Item B' })
    ).toBeInTheDocument();

    expect(artworkService.searchArtworks).toHaveBeenCalledWith({
      query: '',
      departmentId: '',
      categoryId: '',
      page: 1,
      limit: 12,
      signal: expect.any(AbortSignal),
    });

    const nav = screen.getByRole('navigation', { name: /artwork pages/i });
    expect(within(nav).getByRole('button', { name: /previous page/i })).toBeDisabled();
    expect(within(nav).getByRole('button', { name: /next page/i })).toBeEnabled();
    expect(within(nav).getByRole('button', { name: '1' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('mengubah data dan parameter pagination saat klik Next dan Previous', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('heading', { name: 'Artwork Page 1 Item A' });

    const navPage1 = screen.getByRole('navigation', { name: /artwork pages/i });
    await user.click(within(navPage1).getByRole('button', { name: /next page/i }));

    expect(
      await screen.findByRole('heading', { name: 'Artwork Page 2 Item A' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Artwork Page 1 Item A' })
    ).not.toBeInTheDocument();

    expect(artworkService.searchArtworks).toHaveBeenLastCalledWith({
      query: '',
      departmentId: '',
      categoryId: '',
      page: 2,
      limit: 12,
      signal: expect.any(AbortSignal),
    });

    const navPage2 = screen.getByRole('navigation', { name: /artwork pages/i });
    expect(within(navPage2).getByRole('button', { name: '2' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(navPage2).getByRole('button', { name: /previous page/i })).toBeEnabled();
    expect(within(navPage2).getByRole('button', { name: /next page/i })).toBeEnabled();

    // Klik Previous kembali ke halaman 1
    await user.click(within(navPage2).getByRole('button', { name: /previous page/i }));

    expect(
      await screen.findByRole('heading', { name: 'Artwork Page 1 Item A' })
    ).toBeInTheDocument();
    expect(artworkService.searchArtworks).toHaveBeenLastCalledWith({
      query: '',
      departmentId: '',
      categoryId: '',
      page: 1,
      limit: 12,
      signal: expect.any(AbortSignal),
    });
  });

  it('menonaktifkan Next pada halaman terakhir dan mendukung klik nomor halaman langsung', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('heading', { name: 'Artwork Page 1 Item A' });

    const navInitial = screen.getByRole('navigation', { name: /artwork pages/i });
    await user.click(within(navInitial).getByRole('button', { name: '3' }));

    expect(
      await screen.findByRole('heading', { name: 'Artwork Page 3 Last Item' })
    ).toBeInTheDocument();

    expect(artworkService.searchArtworks).toHaveBeenLastCalledWith({
      query: '',
      departmentId: '',
      categoryId: '',
      page: 3,
      limit: 12,
      signal: expect.any(AbortSignal),
    });

    const navPage3 = screen.getByRole('navigation', { name: /artwork pages/i });
    expect(within(navPage3).getByRole('button', { name: '3' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(navPage3).getByRole('button', { name: /previous page/i })).toBeEnabled();
    expect(within(navPage3).getByRole('button', { name: /next page/i })).toBeDisabled();
  });

  it('tidak menampilkan kontrol pagination jika total halaman hanya 1', async () => {
    artworkService.searchArtworks.mockResolvedValueOnce({
      artworks: PAGE_FIXTURES[1].artworks,
      pagination: { current_page: 1, total_pages: 1, total: 2, limit: 12 },
    });

    renderArtworkExplorer();

    await screen.findByRole('heading', { name: 'Artwork Page 1 Item A' });
    expect(
      screen.queryByRole('navigation', { name: /artwork pages/i })
    ).not.toBeInTheDocument();
  });

  it('menampilkan empty result state dan tombol Reset Filters ketika data kosong', async () => {
    const user = userEvent.setup();
    artworkService.searchArtworks
      .mockResolvedValueOnce({
        artworks: [],
        pagination: { current_page: 1, total_pages: 0, total: 0, limit: 12 },
      })
      .mockResolvedValueOnce(PAGE_FIXTURES[1]);

    renderArtworkExplorer('/artworks?q=TidakDitemukan');

    expect(await screen.findByRole('heading', { name: 'No artworks found' })).toBeInTheDocument();
    expect(
      screen.getByText(/no works match your current search or filters/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: /artwork pages/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(
      await screen.findByRole('heading', { name: 'Artwork Page 1 Item A' })
    ).toBeInTheDocument();
  });
});