import { describe, expect, it } from 'vitest';
import {
  getArtworkDetailUrl,
  getArtworkThumbnailUrl,
  getIIIFImageUrl,
} from '../../src/utils/imageHelper';

describe('TC-10: IIIF Image URL Validation', () => {
  const sampleImageId = '2d484387-2509-5e8e-2c43-22f9981972eb';

  it('menghasilkan URL thumbnail IIIF berukuran 400px untuk image ID valid', () => {
    expect(getArtworkThumbnailUrl(sampleImageId)).toBe(
      `/api/iiif/${sampleImageId}/full/400,/0/default.jpg`
    );
  });

  it('menghasilkan URL detail IIIF berukuran 843px untuk image ID valid', () => {
    expect(getArtworkDetailUrl(sampleImageId)).toBe(
      `/api/iiif/${sampleImageId}/full/843,/0/default.jpg`
    );
  });

  it('menghasilkan URL IIIF dengan lebar default 400px dan lebar kustom pada getIIIFImageUrl', () => {
    expect(getIIIFImageUrl(sampleImageId)).toBe(
      `/api/iiif/${sampleImageId}/full/400,/0/default.jpg`
    );
    expect(getIIIFImageUrl(sampleImageId, 1200)).toBe(
      `/api/iiif/${sampleImageId}/full/1200,/0/default.jpg`
    );
  });

  it.each([null, undefined, ''])(
    'mengembalikan null ketika image ID bernilai %s',
    (invalidId) => {
      expect(getIIIFImageUrl(invalidId)).toBeNull();
      expect(getArtworkThumbnailUrl(invalidId)).toBeNull();
      expect(getArtworkDetailUrl(invalidId)).toBeNull();
    }
  );
});
