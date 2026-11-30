import { File } from 'expo-file-system';

import { supabase } from '@/data/supabase';

const PROFILE_PHOTO_BUCKET = 'profile-photos';
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function photoDetails(mimeType?: string | null, filename?: string | null) {
  const lowerName = filename?.toLowerCase() ?? '';
  const inferred = mimeType || (lowerName.endsWith('.png') ? 'image/png' : lowerName.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(inferred)) {
    throw new Error('Choose a JPG, PNG or WebP image.');
  }
  return { mimeType: inferred, extension: inferred === 'image/jpeg' ? 'jpg' : inferred.split('/')[1] };
}

export async function uploadProfilePicture(input: {
  uri: string;
  mimeType?: string | null;
  filename?: string | null;
}): Promise<string> {
  const sb = client();
  const { data: authData, error: authError } = await sb.auth.getUser();
  if (authError) throw authError;
  const user = authData.user;
  if (!user || user.is_anonymous || !user.email_confirmed_at) {
    throw new Error('Sign in with a verified account to add a profile picture.');
  }

  const { mimeType, extension } = photoDetails(input.mimeType, input.filename);
  let body: ArrayBuffer;
  try {
    // ImagePicker returns a local file URI. React Native's global fetch does
    // not reliably read file:// or content:// URIs; Expo FileSystem does.
    body = await new File(input.uri).arrayBuffer();
  } catch {
    throw new Error('Could not read the selected image. Please choose the photo again.');
  }
  if (body.byteLength > MAX_PHOTO_BYTES) throw new Error('Choose an image smaller than 5 MB.');

  const path = `${user.id}/${Date.now()}.${extension}`;
  const { error: uploadError } = await sb.storage.from(PROFILE_PHOTO_BUCKET).upload(path, body, {
    contentType: mimeType,
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const previousPath = typeof user.user_metadata?.profile_photo_path === 'string'
    ? user.user_metadata.profile_photo_path
    : null;
  const { error: updateError } = await sb.auth.updateUser({ data: { profile_photo_path: path } });
  if (updateError) {
    const { error: cleanupError } = await sb.storage.from(PROFILE_PHOTO_BUCKET).remove([path]);
    if (cleanupError) console.warn('[MUKJI] Could not clean up an unreferenced profile photo:', cleanupError.message);
    throw updateError;
  }

  if (previousPath && previousPath !== path && previousPath.startsWith(`${user.id}/`)) {
    const { error: removeError } = await sb.storage.from(PROFILE_PHOTO_BUCKET).remove([previousPath]);
    if (removeError) console.warn('[MUKJI] Could not remove the replaced profile photo:', removeError.message);
  }

  return sb.storage.from(PROFILE_PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}
