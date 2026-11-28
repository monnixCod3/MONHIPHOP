import { COVER } from '../config';
import { daysUntil } from './format';

// Delivery checks. `errors` block submission; `warnings` are advice.
export function validateRelease(r) {
  const errors = [];
  const warnings = [];

  if (!r.title?.trim()) errors.push('Release title is required.');
  if (!r.genre) errors.push('Choose a genre.');

  // artwork
  if (!r.coverUrl) errors.push('Upload cover art.');
  else if (r.coverW && r.coverH) {
    if (r.coverW !== r.coverH) errors.push(`Cover art must be square (yours is ${r.coverW}×${r.coverH}).`);
    else if (r.coverW < COVER.minimum) errors.push(`Cover art must be at least ${COVER.minimum}×${COVER.minimum} px (yours is ${r.coverW}).`);
    else if (r.coverW < COVER.recommended) warnings.push(`${COVER.recommended}×${COVER.recommended} px is recommended; Apple Music may reject smaller art.`);
  }

  // tracks
  if (!r.tracks?.length) errors.push('Add at least one track.');
  r.tracks?.forEach((t, i) => {
    const n = `Track ${i + 1}`;
    if (!t.title?.trim()) errors.push(`${n}: title is required.`);
    if (!t.audioName) errors.push(`${n}: upload an audio file.`);
    else if (!/\.(wav|flac)$/i.test(t.audioName)) warnings.push(`${n}: WAV or FLAC (lossless) is recommended.`);
  });
  if (r.type === 'Single' && r.tracks?.length > 3) warnings.push('A Single usually has up to 3 tracks. Consider EP.');
  if (r.type === 'EP' && r.tracks?.length > 6) warnings.push('An EP usually has up to 6 tracks. Consider Album.');

  // rights
  const sum = (r.splits || []).reduce((s, x) => s + (Number(x.percent) || 0), 0);
  if (!r.splits?.length) errors.push('Add at least one royalty split.');
  else if (Math.round(sum * 100) !== 10000) errors.push(`Royalty splits must total 100% (currently ${sum}%).`);
  r.splits?.forEach((s, i) => {
    if (!s.name?.trim()) errors.push(`Split ${i + 1}: enter a name.`);
  });
  if (!r.pOwner?.trim()) errors.push('Enter the ℗ (sound recording) owner.');
  if (!r.rightsConfirmed) errors.push('Confirm that you own or control all rights.');

  // stores + date
  if (!r.stores?.length) errors.push('Select at least one store.');
  if (!r.releaseDate) errors.push('Choose a release date.');
  else {
    const d = daysUntil(r.releaseDate);
    if (d < 0) warnings.push('Release date is in the past; stores will publish it as soon as approved.');
    else if (d < 7) warnings.push('Less than 7 days away. Stores recommend 7+ days for playlist pitching and delivery.');
  }

  return { errors, warnings, ok: errors.length === 0 };
}
