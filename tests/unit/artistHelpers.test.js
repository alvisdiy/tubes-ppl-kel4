
import { describe, expect, it } from 'vitest';
import {
  formatArtistLifespan,
  getArtistInitials,
  getArtistBiography,
} from '../../src/components/artists/artistHelpers';

describe('TC-08: Artist Biography & Helper Sanitization', () => {
  describe('formatArtistLifespan', () => {
    it('formats birth and death years', () => {
      expect(formatArtistLifespan(1881, 1973)).toBe('1881 – 1973');
    });

    it('formats birth year only', () => {
      expect(formatArtistLifespan(1881, null)).toBe('Born 1881');
    });

    it('formats death year only', () => {
      expect(formatArtistLifespan(null, 1973)).toBe('Died 1973');
    });

    it('formats negative years as BCE', () => {
      expect(formatArtistLifespan(-500, -400)).toBe('500 BCE – 400 BCE');
    });

    it('handles missing dates', () => {
      expect(formatArtistLifespan(null, undefined)).toBe('Dates unrecorded');
    });
  });

  describe('getArtistInitials', () => {
    it('returns initials from a two-word name', () => {
      expect(getArtistInitials('Vincent van Gogh')).toBe('VG');
    });

    it('returns first two letters from a one-word name', () => {
      expect(getArtistInitials('Picasso')).toBe('PI');
    });

    it('ignores numbers and symbols', () => {
      expect(getArtistInitials('Andy 123 Warhol!')).toBe('AW');
    });

    it('returns default initials for empty or invalid values', () => {
      expect(getArtistInitials('')).toBe('AR');
      expect(getArtistInitials(null)).toBe('AR');
    });
  });

  describe('getArtistBiography', () => {
    it('returns plain biography text', () => {
      expect(getArtistBiography('A famous painter.')).toBe('A famous painter.');
    });

    it('removes HTML tags from biography', () => {
      expect(getArtistBiography('<p>A famous painter.</p>')).toBe('A famous painter.');
    });

    it('decodes common HTML entities', () => {
      expect(getArtistBiography('<p>Art &amp; culture</p>')).toBe('Art & culture');
    });

    it('returns fallback for empty biography', () => {
      expect(getArtistBiography('')).toBe(
        'Biographical notes are not currently archived for this creator.'
      );
    });

    it('returns fallback for null or undefined biography', () => {
      expect(getArtistBiography(null)).toBe(
        'Biographical notes are not currently archived for this creator.'
      );
      expect(getArtistBiography(undefined)).toBe(
        'Biographical notes are not currently archived for this creator.'
      );
    });
  });
});