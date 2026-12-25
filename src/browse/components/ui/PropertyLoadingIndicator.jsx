import { ActivityIndicator, View } from 'react-native';
import { colors } from '../../theme';

export function PropertyLoadingIndicator({ accessibilityLabel = 'Loading properties' }) {
  return <View accessibilityLabel={accessibilityLabel} accessibilityRole="progressbar" style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, borderWidth: 2, borderColor: colors.primary }}><ActivityIndicator size="small" color={colors.primary} /></View>;
}
