import { useCallback, type ReactElement } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { Search, House } from "lucide-react-native";

import { SkeletonPropertyList } from "@/src/browse/features/plots/components/SkeletonPropertyCard";
import { AppText } from "@/src/browse/components/ui";
import type { Plot } from "@/src/browse/features/map/types";
import { colors, radius, spacing } from "@/src/browse/theme";

import { PlotCard } from "./PlotCard";
import { ShetiCard } from "./ShetiCard";

interface PropertyListProps {
  plots: readonly Plot[];
  onPressPlot: (id: string) => void;
  headerHeight: number;
  footer?: ReactElement;
  emptyTitle?: string;
  emptyMessage?: string;
  searchQuery?: string;
  onClearSearch?: () => void;
  loading?: boolean;
}

export function PropertyList({
  plots,
  onPressPlot,
  headerHeight,
  footer,
  emptyTitle = "No properties found.",
  emptyMessage,
  searchQuery = "",
  onClearSearch,
  loading = false,
}: PropertyListProps) {
  const renderItem = useCallback(
    ({ item }: { item: Plot }) => {
      if (item.propertyType === "agriculturalLand") {
        return (
          <ShetiCard
            plot={item}
            onPress={onPressPlot}
          />
        );
      }

      return (
        <PlotCard
          plot={item}
          onPress={onPressPlot}
        />
      );
    },
    [onPressPlot],
  );

  return (
    <FlatList
      data={plots}
      renderItem={renderItem}
      keyExtractor={(plot) => plot.id}
      contentContainerStyle={[
        styles.list,
        { paddingTop: headerHeight + spacing.xxl },
      ]}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      updateCellsBatchingPeriod={40}
      removeClippedSubviews
      ListFooterComponent={footer}
      ListEmptyComponent={
        loading ? (
          <SkeletonPropertyList />
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyIllustration}>
              <Search size={26} color={colors.primary} />
              <House size={20} color={colors.primary} />
            </View>

            <AppText variant="title" style={styles.emptyTitle}>
              {emptyTitle}
            </AppText>

            {searchQuery ? (
              <AppText style={styles.searchChip}>
                “{searchQuery}”
              </AppText>
            ) : null}

            {emptyMessage ? (
              <AppText muted style={styles.emptyMessage}>
                {emptyMessage}
              </AppText>
            ) : null}

            {searchQuery && onClearSearch ? (
              <Pressable
                onPress={onClearSearch}
                style={styles.clearSearchButton}
                accessibilityRole="button"
              >
                <AppText style={styles.clearSearchText}>
                  Clear Search
                </AppText>
              </Pressable>
            ) : null}
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl * 3,
    gap: spacing.md,
  },
  emptyState: {
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    marginTop: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyIllustration: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    padding: spacing.md,
    borderRadius: 30,
    backgroundColor: colors.elevated,
  },
  emptyTitle: {
    color: colors.text,
    textAlign: "center",
  },
  emptyMessage: {
    maxWidth: 290,
    textAlign: "center",
    lineHeight: 20,
  },
  searchChip: {
    color: colors.primary,
    backgroundColor: colors.elevated,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    maxWidth: "100%",
  },
  clearSearchButton: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  clearSearchText: {
    color: colors.background,
    fontWeight: "700",
  },
});