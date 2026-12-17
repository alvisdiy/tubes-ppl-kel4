
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtistExplorer from '../../src/pages/ArtistExplorer';
import { apiGet } from '../../src/services/api';
import { ARTIST_FIELDS } from '../../src/services/artistService';

vi.mock('../../src/services/api', () => ({
  apiGet: vi.fn(),
}));

const DEFAULT_ARTISTS = [
  {
    id: 101,
    title: 'Vincent van Gogh',
    is_artist: true,
    birth_date: '1853',
    death_date: '1890',
    description: 'Dutch painter.',
  },
];

const MONET_ARTISTS = [
  {
    id: 202,
    title: 'Claude Monet',
    is_artist: true,
    birth_date: '1840',
    death_date: '1926',
    description: 'French impressionist painter.',
  },
];

function renderArtistExplorer(initialEntry = '/artists') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ArtistExplorer />
    </MemoryRouter>
  );
}

function mockArtistApi() {
  apiGet.mockImplementation((url, params) => {
    if (url === '/agents/search') {
      if (params?.q === 'Monet') {
        return Promise.resolve({
          data: MONET_ARTISTS,
          pagination: {
            current_page: 1,
            total_pages: 1,
            total: 1,
            limit: 12,
          },
        });
      }

      if (params?.q === 'Starry Night') {
        return Promise.resolve({
          data: [
            {
              id: 303,
              title: 'Leonardo da Vinci',
              is_artist: true,
              birth_date: '1452',
              death_date: '1519',
              description: 'Italian Renaissance artist.',
            },
          ],
          pagination: {
            current_page: 1,
            total_pages: 1,
            total: 1,
            limit: 12,
          },
        });
      }

      if (params?.q === 'NotFoundArtist') {
        return Promise.resolve({
          data: [],
          pagination: {
            current_page: 1,
            total_pages: 1,
            total: 0,
            limit: 12,
          },
        });
      }

      return Promise.resolve({
        data: DEFAULT_ARTISTS,
        pagination: {
          current_page: 1,
          total_pages: 1,
          total: 1,
          limit: 12,
        },
      });
    }

    if (url === '/artworks/search') {
      return Promise.resolve({
        data: [],
        pagination: {
          current_page: 1,
          total_pages: 1,
          total: 0,
          limit: 1,
        },
      });
    }

    return Promise.resolve({
      data: [],
      pagination: {
        current_page: 1,
        total_pages: 1,
        total: 0,
        limit: 12,
      },
    });
  });
}

describe('TC-06: Artist Search Validation', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
    mockArtistApi();
  });

  it('mencari artis dengan keyword valid dan mengirim parameter API yang benar', async () => {
    const user = userEvent.setup();
    renderArtistExplorer();

    expect(
      await screen.findByRole('heading', { name: 'Vincent van Gogh' })
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText(
      /search artists by name or historical period/i
    );

    const submitButton = within(screen.getByRole('search')).getByRole(
      'button',
      { name: /^search$/i }
    );

    await user.type(searchInput, 'Monet');
    await user.click(submitButton);

    expect(
      await screen.findByRole('heading', { name: 'Claude Monet' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenCalledWith(
      '/agents/search',
      {
        'query[term][is_artist]': true,
        page: 1,
        limit: 12,
        fields: ARTIST_FIELDS,
        q: 'Monet',
      },
      expect.any(AbortSignal)
    );
  });

  it('menghapus spasi di awal dan akhir keyword sebelum dikirim ke API', async () => {
    const user = userEvent.setup();
    renderArtistExplorer();

    await screen.findByRole('heading', { name: 'Vincent van Gogh' });

    const searchInput = screen.getByLabelText(
      /search artists by name or historical period/i
    );

    const submitButton = within(screen.getByRole('search')).getByRole(
      'button',
      { name: /^search$/i }
    );

    await user.type(searchInput, '  Starry Night  ');
    await user.click(submitButton);

    expect(
      await screen.findByRole('heading', { name: 'Leonardo da Vinci' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenCalledWith(
      '/agents/search',
      expect.objectContaining({
        'query[term][is_artist]': true,
        q: 'Starry Night',
      }),
      expect.any(AbortSignal)
    );
  });

  it('tidak mengirim parameter q ketika keyword kosong atau hanya whitespace', async () => {
    const user = userEvent.setup();
    renderArtistExplorer();

    await screen.findByRole('heading', { name: 'Vincent van Gogh' });

    const searchInput = screen.getByLabelText(
      /search artists by name or historical period/i
    );

    const submitButton = within(screen.getByRole('search')).getByRole(
      'button',
      { name: /^search$/i }
    );

    await user.type(searchInput, '   ');
    await user.click(submitButton);

    await waitFor(() => {
      const artistCalls = apiGet.mock.calls.filter(
        ([url]) => url === '/agents/search'
      );

      expect(artistCalls.length).toBeGreaterThan(0);
      expect(
        artistCalls.every(([, params]) => !('q' in params))
      ).toBe(true);
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('menampilkan empty state ketika artis tidak ditemukan', async () => {
    const user = userEvent.setup();
    renderArtistExplorer();

    await screen.findByRole('heading', { name: 'Vincent van Gogh' });

    const searchInput = screen.getByLabelText(
      /search artists by name or historical period/i
    );

    const submitButton = within(screen.getByRole('search')).getByRole(
      'button',
      { name: /^search$/i }
    );

    await user.type(searchInput, 'NotFoundArtist');
    await user.click(submitButton);

    expect(
      await screen.findByRole('heading', { name: 'No artists found' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Reset Search' })
    ).toBeInTheDocument();
  });

  it('menampilkan error state ketika API gagal dan berhasil mencoba ulang', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    apiGet.mockImplementation((url) => {
      if (url === '/agents/search' && shouldFail) {
        shouldFail = false;
        return Promise.reject(new Error('Artist API unavailable'));
      }

      if (url === '/artworks/search') {
        return Promise.resolve({
          data: [],
          pagination: {
            current_page: 1,
            total_pages: 1,
            total: 0,
            limit: 1,
          },
        });
      }

      return Promise.resolve({
        data: DEFAULT_ARTISTS,
        pagination: {
          current_page: 1,
          total_pages: 1,
          total: 1,
          limit: 12,
        },
      });
    });

    renderArtistExplorer();

    const alert = await screen.findByRole('alert');

    expect(
      within(alert).getByRole('heading', {
        name: 'The artist archive could not be loaded',
      })
    ).toBeInTheDocument();

    expect(
      within(alert).getByText('Artist API unavailable')
    ).toBeInTheDocument();

    await user.click(
      within(alert).getByRole('button', { name: /try again/i })
    );

    expect(
      await screen.findByRole('heading', { name: 'Vincent van Gogh' })
    ).toBeInTheDocument();
  });
});