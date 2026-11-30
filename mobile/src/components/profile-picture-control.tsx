import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { showAlert } from '@/components/show-alert';
import { uploadProfilePicture } from '@/data/profile-picture-repository';
import { useAuth } from '@/hooks/use-auth';
import { useTranslation } from '@/hooks/use-translation';

export function ProfilePictureControl({ size = 56, showLabel = true, fallbackText = '' }: { size?: number; showLabel?: boolean; fallbackText?: string }) {
  const auth = useAuth();
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const signedIn = Boolean(auth.user && !auth.isAnonymous && auth.user.email_confirmed_at);
  const photoPath = typeof auth.user?.user_metadata?.profile_photo_path === 'string'
    ? auth.user.user_metadata.profile_photo_path
    : null;
  const photoUrl = photoPath
    ? `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/profile-photos/${photoPath}`
    : null;

  async function choosePhoto() {
    if (!signedIn || uploading) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert(t('profilePhotoPermissionTitle'), t('profilePhotoPermissionMessage'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setUploading(true);
    try {
      await uploadProfilePicture({ uri: asset.uri, mimeType: asset.mimeType, filename: asset.fileName });
    } catch (error) {
      console.warn('[MUKJI] Profile picture upload failed:', error);
      const message = error instanceof Error ? error.message : t('pleaseTryAgain');
      showAlert(t('profilePhotoUpdateFailed'), message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => void choosePhoto()}
        disabled={!signedIn || uploading}
        accessibilityRole={signedIn ? 'button' : undefined}
        accessibilityLabel={photoUrl ? t('changeProfilePicture') : t('addProfilePicture')}
        style={({ pressed }) => [styles.avatar, { width: size, height: size, borderRadius: size * 0.32 }, pressed && signedIn && styles.pressed]}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={{ width: size, height: size, borderRadius: size * 0.32 }} />
        ) : fallbackText ? (
          <Text style={{ color: '#D2502F', fontSize: size * 0.43, fontWeight: '700' }}>{fallbackText.slice(0, 1).toUpperCase()}</Text>
        ) : (
          <Ionicons name="person" size={size * 0.43} color="#D2502F" />
        )}
        {uploading ? <View style={styles.loading}><ActivityIndicator color="#fff" /></View> : null}
        {signedIn ? (
          <View style={styles.cameraBadge}><Ionicons name="camera" size={12} color="#fff" /></View>
        ) : null}
      </Pressable>
      {showLabel && signedIn ? (
        <Pressable onPress={() => void choosePhoto()} disabled={uploading} accessibilityRole="button">
          <Text style={styles.actionText}>{photoUrl ? t('changeProfilePicture') : t('addProfilePicture')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: 7 },
  avatar: { backgroundColor: '#FCEDE6', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pressed: { opacity: 0.75 },
  cameraBadge: { position: 'absolute', right: -1, bottom: -1, width: 22, height: 22, borderRadius: 11, backgroundColor: '#D2502F', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  loading: { ...StyleSheet.absoluteFill, backgroundColor: '#0007', alignItems: 'center', justifyContent: 'center' },
  actionText: { color: '#D2502F', fontSize: 12, fontWeight: '700' },
});
