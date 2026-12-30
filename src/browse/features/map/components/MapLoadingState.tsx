import { ActivityIndicator, StyleSheet, View } from "react-native";
import { MapPinned } from "lucide-react-native";
import { AppText } from "@/src/browse/components/ui";
import { colors, spacing } from "@/src/browse/theme";

export function MapLoadingState() {
  return (
    <View accessibilityRole="progressbar" style={styles.container}>
      <View style={styles.placeholder}>
        <View style={styles.iconCircle}>
          <MapPinned size={30} color={colors.primary} />
        </View>
        <AppText style={styles.title}>Loading properties</AppText>
        <AppText muted style={styles.label}>Preparing properties on the map…</AppText>
        <ActivityIndicator
          accessibilityLabel="Loading properties"
          size="small"
          color={colors.primary}
          style={styles.spinner}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  placeholder: {
    alignItems: "center",
    gap: spacing.xs,
    width: 278,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: 22,
    backgroundColor: "rgba(16,19,16,0.96)",
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  label: {
    textAlign: "center",
    fontSize: 13,
  },
  spinner: {
    marginTop: spacing.sm,
  },
});
