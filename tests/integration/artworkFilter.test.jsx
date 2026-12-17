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

const DEPARTMENTS = [
  { id: 'department-14', title: 'Painting and Sculpture of Europe', subtype: 'department' },
  { id: 'department-10', title: 'Arts of Asia', subtype: 'department' },
];

const CATEGORIES = [
  { id: 'PC-10', title: 'Impressionism', subtype: 'category' },
  { id: 'PC-7', title: 'Prints and Drawings', subtype: 'category' },
];

const ALL_ARTWORKS = [
  {
    id: 1,
    title: 'Default Gallery Artwork',
    artist_title: 'Museum Artist',
    date_display: '1900',
    image_id: 'img-1',
  },
];

const EUROPE_ARTWORKS = [
  {
    id: 2,
    title: 'Paris Street; Rainy Day',
    artist_title: 'Gustave Caillebotte',
    date_display: '1877',
    image_id: 'img-2',
  },
];

const IMPRESSIONISM_ARTWORKS = [
  {
    id: 3,
    title: 'Two Sisters (On the Terrace)',
    artist_title: 'Pierre-Auguste Renoir',
    date_display: '1881',
    image_id: 'img-3',
  },
];

const COMBINED_ARTWORKS = [
  {
    id: 4,
    title: 'The Child’s Bath',
    artist_title: 'Mary Cassatt',
    date_display: '1893',
    image_id: 'img-4',
  },
];

function renderArtworkExplorer(initialEntry = '/artworks') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ArtworkExplorer />
    </MemoryRouter>
  );
}

describe('TC-04: Artwork Department & Category Filter', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();

    apiGet.mockImplementation((url, params) => {
      if (url === '/category-terms/search') {
        const subtype = params?.['query[term][subtype]'];
        return Promise.resolve({
          data: subtype === 'department' ? DEPARTMENTS : CATEGORIES,
          pagination: { current_page: 1, total_pages: 1, total: 2, limit: 100 },
        });
      }

      if (url === '/artworks/search') {
        const dept = params?.['query[term][department_id]'];
        const cat = params?.['query[term][category_ids]'];

        if (dept === 'department-14' && cat === 'PC-10') {
          return Promise.resolve({
            data: COMBINED_ARTWORKS,
            pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
          });
        }
        if (dept === 'department-14') {
          return Promise.resolve({
            data: EUROPE_ARTWORKS,
            pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
          });
        }
        if (cat === 'PC-10') {
          return Promise.resolve({
            data: IMPRESSIONISM_ARTWORKS,
            pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
          });
        }
        if (dept === 'department-10' && cat === 'PC-7') {
          return Promise.resolve({
            data: [],
            pagination: { current_page: 1, total_pages: 0, total: 0, limit: 12 },
          });
        }
      }

      return Promise.resolve({
        data: ALL_ARTWORKS,
        pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
      });
    });
  });

  it('memilih filter department dan memverifikasi parameter request ke API', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('option', { name: 'Painting and Sculpture of Europe' });
    await screen.findByRole('heading', { name: 'Default Gallery Artwork' });

    await user.selectOptions(screen.getByLabelText(/^department$/i), 'department-14');

    expect(
      await screen.findByRole('heading', { name: 'Paris Street; Rainy Day' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenCalledWith(
      '/artworks/search',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
        'query[term][department_id]': 'department-14',
      },
      expect.any(AbortSignal)
    );

    expect(
      screen.getByRole('button', { name: 'Painting and Sculpture of Europe' })
    ).toBeInTheDocument();
  });

  it('memilih filter category dan memverifikasi parameter request ke API', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('option', { name: 'Impressionism' });
    await screen.findByRole('heading', { name: 'Default Gallery Artwork' });

    await user.selectOptions(screen.getByLabelText(/^category$/i), 'PC-10');

    expect(
      await screen.findByRole('heading', { name: 'Two Sisters (On the Terrace)' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenCalledWith(
      '/artworks/search',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
        'query[term][category_ids]': 'PC-10',
      },
      expect.any(AbortSignal)
    );

    expect(screen.getByRole('button', { name: 'Impressionism' })).toBeInTheDocument();
  });

  it('menguji kombinasi filter 1 department dan 1 category sesuai dukungan UI dan service', async () => {
    // Batasan aktual: FilterPanel memakai <select> tunggal (maksimal 1 department + 1 category)
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('option', { name: 'Painting and Sculpture of Europe' });
    await screen.findByRole('option', { name: 'Impressionism' });

    await user.selectOptions(screen.getByLabelText(/^department$/i), 'department-14');
    await screen.findByRole('heading', { name: 'Paris Street; Rainy Day' });

    await user.selectOptions(screen.getByLabelText(/^category$/i), 'PC-10');
    expect(
      await screen.findByRole('heading', { name: 'The Child’s Bath' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenLastCalledWith(
      '/artworks/search',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
        'query[term][department_id]': 'department-14',
        'query[term][category_ids]': 'PC-10',
      },
      expect.any(AbortSignal)
    );
  });

  it('menghapus filter satuan lewat chip dan mereset semua filter ke kondisi awal', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer('/artworks?department=department-14&category=PC-10');

    await screen.findByRole('heading', { name: 'The Child’s Bath' });
    await screen.findByRole('button', { name: 'Painting and Sculpture of Europe' });

    // Hapus filter department saja lewat chip: category tetap aktif
    await user.click(
      screen.getByRole('button', { name: 'Painting and Sculpture of Europe' })
    );

    expect(
      await screen.findByRole('heading', { name: 'Two Sisters (On the Terrace)' })
    ).toBeInTheDocument();

    expect(apiGet).toHaveBeenLastCalledWith(
      '/artworks/search',
      {
        page: 1,
        limit: 12,
        fields: ARTWORK_CARD_FIELDS,
        'query[term][category_ids]': 'PC-10',
      },
      expect.any(AbortSignal)
    );

    // Klik 'Reset filters' di FilterPanel: kembali ke fallback GET /artworks tanpa filter
    await user.click(screen.getByRole('button', { name: 'Reset filters' }));

    expect(
      await screen.findByRole('heading', { name: 'Default Gallery Artwork' })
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

    expect(screen.getByLabelText(/^department$/i)).toHaveValue('');
    expect(screen.getByLabelText(/^category$/i)).toHaveValue('');
  });

  it('menampilkan empty state dan dapat direset saat filter tidak menghasilkan karya', async () => {
    const user = userEvent.setup();
    renderArtworkExplorer();

    await screen.findByRole('option', { name: 'Arts of Asia' });
    await screen.findByRole('option', { name: 'Prints and Drawings' });

    await user.selectOptions(screen.getByLabelText(/^department$/i), 'department-10');
    await user.selectOptions(screen.getByLabelText(/^category$/i), 'PC-7');

    expect(await screen.findByRole('heading', { name: 'No artworks found' })).toBeInTheDocument();

    // Gunakan teks persis 'Reset Filters' milik EmptyState
    await user.click(screen.getByRole('button', { name: 'Reset Filters' }));

    expect(
      await screen.findByRole('heading', { name: 'Default Gallery Artwork' })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByLabelText(/^department$/i)).toHaveValue('');
      expect(screen.getByLabelText(/^category$/i)).toHaveValue('');
    });
  });

  it('menampilkan error state ketika request dengan filter gagal', async () => {
    const user = userEvent.setup();

    apiGet.mockImplementation((url, params) => {
      if (url === '/category-terms/search') {
        const subtype = params?.['query[term][subtype]'];
        return Promise.resolve({
          data: subtype === 'department' ? DEPARTMENTS : CATEGORIES,
          pagination: { current_page: 1, total_pages: 1, total: 2, limit: 100 },
        });
      }
      if (url === '/artworks/search') {
        return Promise.reject(new Error('Archive request failed with status 500.'));
      }
      return Promise.resolve({
        data: ALL_ARTWORKS,
        pagination: { current_page: 1, total_pages: 1, total: 1, limit: 12 },
      });
    });

    renderArtworkExplorer();

    await screen.findByRole('option', { name: 'Painting and Sculpture of Europe' });
    await user.selectOptions(screen.getByLabelText(/^department$/i), 'department-14');

    const alert = await screen.findByRole('alert');
    expect(
      within(alert).getByText('Archive request failed with status 500.')
    ).toBeInTheDocument();
  });
});