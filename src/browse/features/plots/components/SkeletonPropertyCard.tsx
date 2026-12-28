import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { colors, radius, spacing } from "@/src/browse/theme";

export function SkeletonPropertyCard() {
  
  return (
    <View style={styles.card} accessibilityRole="progressbar">
      <View style={styles.footer}>
        <View style={styles.button} />
        <View style={styles.price} />
      </View>
    </View>
  );
}

export function SkeletonPropertyList({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonPropertyCard key={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingHorizontal: spacing.lg },
  card: {
    height: 150,
    overflow: "hidden",
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  
  footer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  button: {
    width: 104,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.elevated,
  },
  price: {
    width: 82,
    height: 25,
    borderRadius: 6,
    backgroundColor: colors.elevated,
  },
});
