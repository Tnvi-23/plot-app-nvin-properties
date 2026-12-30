import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/src/browse/theme';

export function SkeletonPropertyCard() {
  const [shimmer] = useState(() => new Animated.Value(-1));
  useEffect(() => {
    const animation = Animated.loop(Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }));
    animation.start();
    return () => animation.stop();
  }, [shimmer]);
  const translateX = shimmer.interpolate({ inputRange: [-1, 1], outputRange: [-260, 260] });
  return <View style={styles.card} accessibilityRole="progressbar">
    <View style={styles.lineWide} /><View style={styles.lineMedium} /><View style={styles.lineShort} />
    <View style={styles.footer}><View style={styles.button} /><View style={styles.price} /></View>
    <Animated.View pointerEvents="none" style={[styles.shimmer, { transform: [{ translateX }] }]} />
  </View>;
}

export function SkeletonPropertyList({ count = 3 }: { count?: number }) {
  return <View style={styles.list}>{Array.from({ length: count }, (_, index) => <SkeletonPropertyCard key={index} />)}</View>;
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingHorizontal: spacing.lg, width: '100%' },
  card: { height: 150, overflow: 'hidden', padding: spacing.md, gap: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  lineWide: { width: '68%', height: 15, borderRadius: 6, backgroundColor: colors.elevated },
  lineMedium: { width: '92%', height: 11, borderRadius: 6, backgroundColor: colors.elevated },
  lineShort: { width: '45%', height: 11, borderRadius: 6, backgroundColor: colors.elevated },
  footer: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  button: { width: 104, height: 30, borderRadius: 8, backgroundColor: colors.elevated },
  price: { width: 82, height: 25, borderRadius: 6, backgroundColor: colors.elevated },
  shimmer: { position: 'absolute', top: 0, bottom: 0, width: 90, opacity: 0.18, backgroundColor: '#A0A0A0' },
});
