
import { memo, useEffect, useState } from "react";
import { Pressable, StyleSheet, View, Text } from "react-native";
import {
  ArrowRight,
  Compass,
  Heart,
  HeartIcon,
  MapPin,
  Route,
  Ruler,
  Info,
} from "lucide-react-native";

import { AppText } from "@/src/browse/components/ui";
import type { Plot } from "@/src/browse/features/map/types";
import { colors, radius, spacing } from "@/src/browse/theme";
import { formatINR, formatRatePerSqft } from "../utils/formatters";

import {
  isFavouriteProperty,
  toggleFavouriteProperty,
} from "@/src/services/favouritePropertyStore";

import { Alert } from "@/src/components/modals/themedAlert";

interface PlotCardProps {
  plot: Plot;
  onPress: (id: string) => void;
  onSavedChange?: (saved: boolean) => void;
  onPressDetails?: () => void;
  mapVariant?: boolean;
  maxCardHeight?: number;
}

type ExtendedPlot = Plot & {
  total_area?: number;
  rate_per_sqft?: number;
  total_amount?: number;
  discount?: boolean;
};

export const PlotCard = memo(function PlotCard({
  plot,
  onPress,
  onSavedChange,
  onPressDetails,
  maxCardHeight,
}: PlotCardProps) {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const property = plot as ExtendedPlot;

  // Pricing
  const areaSqft = Number(
    property.total_area ?? plot.areaSqft
  );

  const ratePerSqft = Number(
    property.rate_per_sqft ?? plot.ratePerSqft
  );

  // Original price before discount
  const originalPrice = areaSqft * ratePerSqft;

  // Final selling price
  const price = Number(
    property.total_amount ??
    plot.finalAmount ??
    originalPrice
  );

  const priceLabel = formatINR(price);

  // Discount calculation
  const hasDiscount =
    property.discount === true &&
    Number.isFinite(originalPrice) &&
    Number.isFinite(price) &&
    originalPrice > 0 &&
    price >= 0 &&
    originalPrice > price;

  const discountPercentage = hasDiscount
    ? Math.round(
        ((originalPrice - price) / originalPrice) * 100
      )
    : 0;

  // Favourite
  useEffect(() => {
    let active = true;

    void isFavouriteProperty(plot)
      .then((value) => {
        if (active) setSaved(value);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [plot]);

  const performToggleSaved = async () => {
    if (saving) return;

    setSaving(true);

    try {
      const next = await toggleFavouriteProperty(plot);
      setSaved(next);
      onSavedChange?.(next);
    } catch (error) {
      Alert.alert(
        "Unable to update saved properties",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleSaved = () => {
    if (saving) return;

    if (!saved) {
      void performToggleSaved();
      return;
    }

    Alert.alert(
      "Are you sure?",
      "Are you sure you want to unsave this property?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          onPress: () => void performToggleSaved(),
        },
      ]
    );
  };

  // Area
  const area =
    Number.isFinite(areaSqft) && areaSqft > 0
      ? `${areaSqft.toLocaleString("en-IN")} sqft`
      : "Area unavailable";

  // Address
  const address =
    [plot.address, plot.town].filter(Boolean).join(", ") ||
    "Address unavailable";

  // Facing
  const facing = plot.facing?.length
    ? plot.facing
        .map((value) => value.split(":")[0].trim())
        .filter(Boolean)
        .join(", ")
    : "Not provided";

  // Road details
  const roadDetails =
    plot.facing
      ?.map((value) => value.split(":").slice(1).join(":").trim())
      .filter(Boolean) || [];

  const roadValues = plot.facing_details?.trim()
    ? [plot.facing_details.trim()]
    : plot.roadWidths?.length
      ? plot.roadWidths
      : roadDetails;

  const roads = roadValues.length
    ? roadValues
        .map((value) =>
          /\bft\b/i.test(value) ? value : `${value} ft`
        )
        .join(", ")
    : "Not provided";

  // Feature chips
  const chips = [
    ...(facing !== "Not provided"
      ? facing.split(",").map((value) => ({
          label: `${value.trim()} Facing`,
          icon: "compass" as const,
        }))
      : []),

    ...(roads !== "Not provided"
      ? [
          {
            label: `${roads} Road`,
            icon: "road" as const,
          },
        ]
      : []),
  ];

  return (
    <View style={[styles.card, maxCardHeight != null ? { maxHeight: maxCardHeight } : undefined]}>

      {/* Favourite */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          saved
            ? "Remove property from saved properties"
            : "Save property"
        }
        onPress={toggleSaved}
        disabled={saving}
        style={styles.bookmarkButton}
        hitSlop={8}
      >
        {saved ? (
          <HeartIcon
            size={21}
            color="orange"
            fill="orange"
          />
        ) : (
          <Heart size={21} color='orange' />
        )}
      </Pressable>

      {/* Dimensions and Area */}
      <View style={styles.headerRow}>
        <Text style={styles.dimensions} numberOfLines={1}>
          {plot.length}
          <Text style={styles.styledText}>ft</Text>
          {" × "}
          {plot.width}
          <Text style={styles.styledText}>ft</Text>
        </Text>

        <View style={styles.areaChip}>
          <Ruler size={13} color="#FFB02E" />
          <Text style={styles.areaText}>{area}</Text>
        </View>
      </View>

      {/* Address */}
      <View style={styles.detailRow}>
        <MapPin size={15} color={colors.primary} />

        <AppText style={styles.detailText} numberOfLines={2}>
          Address: {address}
        </AppText>
      </View>

      
      {/* Feature Chips */}
      {chips.length > 0 && (
        <View style={styles.chipsContainer}>
          {chips.map((chip, index) => (
            <View
              key={`${chip.label}-${index}`}
              style={styles.featureChip}
            >
              {chip.icon === "compass" && (
                <Compass size={12} color="#9CFF35" />
              )}

              {chip.icon === "road" && (
                <Route size={12} color="#9CFF35" />
              )}

              <Text style={styles.featureChipText}>
                {chip.label}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Price and View Details */}
      <View style={styles.bottomRow}>
        <View style={styles.priceBlock}>

          <View style={styles.discountPriceRow}>
            <Text style={styles.price}>
              {priceLabel}
            </Text>

            {hasDiscount && (
              <>
                <Text style={styles.originalPrice}>
                  {formatINR(originalPrice)}
                </Text>

                <View style={styles.discountBadge}>
                  <Text style={styles.discountText}>
                    {discountPercentage}% OFF
                  </Text>
                </View>
              </>
            )}
          </View>

          <Text style={styles.rate}>
            {formatRatePerSqft(ratePerSqft)}
          </Text>

        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View property details"
          onPress={onPressDetails || (() => onPress(plot.id))}
          style={styles.viewButton}
        >
          

          <AppText style={styles.viewButtonText}>
            View Details
          </AppText>

          <ArrowRight size={14} color="#f9efef" />
        </Pressable>
      </View>

    </View>
  );
});

const styles = StyleSheet.create({

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: "#555555",
    padding: spacing.md,
    gap: spacing.sm,
    position: "relative",
  },

  // Favourite
  bookmarkButton: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    zIndex: 2,
    padding: spacing.xs,
  },

  // Dimensions
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    paddingRight: 28,
  },

  dimensions: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
    flexShrink: 0,
  },

  styledText: {
    color: "#FFB02E",
    fontStyle: "italic",
    fontWeight: "900",
    fontSize: 11,
  },

  // Area chip
  areaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 165, 0, 0.12)",
    borderColor: "rgba(255, 165, 0, 0.30)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },

  areaText: {
    color: "#FFB02E",
    fontSize: 11,
    fontWeight: "700",
  },

  // Property details
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  detailText: {
    color: colors.text,
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 18,
  },

  separator: {
    color: colors.muted,
    fontSize: 12,
    marginHorizontal: 2,
  },

  // Feature chips
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 7,
    marginTop: 2,
    marginBottom: 3,
  },

  featureChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(156, 255, 53, 0.10)",
    borderColor: "rgba(156, 255, 53, 0.35)",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },

  featureChipText: {
    color: "#E8F8D9",
    fontSize: 10,
    fontWeight: "600",
  },

  // Pricing
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginTop: 3,
  },

  priceBlock: {
    flex: 1,
    minWidth: 0,
  },

  discountPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
  },

  price: {
    color: "#9CFF00",
    fontWeight: "900",
    fontSize: 17,
  },

  originalPrice: {
    color: "#929292",
    fontSize: 10,
    textDecorationLine: "line-through",
    fontWeight: "500",
  },

  discountBadge: {
    backgroundColor: "#E84D55",
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
  },

  discountText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },

  rate: {
    color: "#A0A0A0",
    fontSize: 11,
    marginTop: 3,
  },

  // View Details button
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 9,
    borderColor:'#f4f1f1',
    borderWidth:1
    //backgroundColor: "#9CFF00",
  },

  viewButtonText: {
    color: "#f4f1f1",
    fontWeight: "800",
    fontSize: 12,
    borderColor:'#f4f1f1'
  },

});
