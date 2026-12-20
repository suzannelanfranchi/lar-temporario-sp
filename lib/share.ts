import { Linking } from 'react-native';

export const compartilharWhatsApp = (texto: string) =>
  Linking.openURL(`https://wa.me/?text=${encodeURIComponent(texto)}`);
