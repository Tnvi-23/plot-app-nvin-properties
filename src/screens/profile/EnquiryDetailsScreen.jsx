
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "../../browse/components/ui";
import { colors, spacing, radius } from "../../browse/theme";
import colorsV1 from "@/src/theme/colors.v1";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  formatEnquiryAreaRange,
  formatEnquiryBudgetRange,
} from "../../utils/priceFormatter";

export default function EnquiryDetailsScreen({ navigation, route }) {
  const item = route.params?.enquiry || {};

  const details = [
    {
      label: "Location",
      value: item.preferred_location,
      icon: "map-marker-outline",
    },
    {
      label: "City",
      value: item.preferred_city,
      icon: "city-variant-outline",
    },
    {
      label: "Area",
      value: formatEnquiryAreaRange(
        item.min_area,
        item.max_area,
        item.area_unit,
      ),
      icon: "texture-box",
    },
    {
      label: "Budget",
      value: formatEnquiryBudgetRange(item.min_budget, item.max_budget),
      icon: "currency-inr",
    },
    {
      label: "Facing",
      value: item.facing,
      icon: "compass-outline",
    },
    {
      label: "Purpose",
      value: item.purpose,
      icon: "clipboard-text-outline",
    },
    {
      label: "Status",
      value: item.status || "Pending",
      icon: "list-status",
    },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => navigation.goBack()}
            
          >
            <MaterialCommunityIcons name='keyboard-backspace' size={32} color= {colorsV1.primaryColor}/>
          </Pressable>

          <AppText variant="title" style={{fontSize:20, fontWeight:500}}>
            Enquiry Details
          </AppText>
        </View>

        {/* Enquiry summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryIcon}>
              <MaterialCommunityIcons
                name="home-city-outline"
                size={27}
                color="#7CFF3D"
              />
            </View>

            <View style={styles.typeBadge}>
              <AppText style={styles.typeText}>PLOT ENQUIRY</AppText>
            </View>
          </View>

          <AppText style={styles.title}>
            {item.title || "Enquiry Details"}
          </AppText>

          <AppText style={styles.subtitle}>
            Your preferred property requirements
          </AppText>
        </View>

        {/* Property details */}
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>Property Requirements</AppText>
        </View>

        <View style={styles.detailsCard}>
          {details.map((detail, index) => (
            <View key={detail.label}>
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <MaterialCommunityIcons
                    name={detail.icon}
                    size={21}
                    color="#7CFF3D"
                  />
                </View>

                <View style={styles.detailContent}>
                  <AppText style={styles.label}>{detail.label}</AppText>
                  <AppText style={styles.value}>
                    {detail.value || "Not specified"}
                  </AppText>
                </View>
              </View>

              {index !== details.length - 1 && (
                <View style={styles.divider} />
              )}
            </View>
          ))}
        </View>

        {/* Additional requirements */}
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>
            Additional Requirements
          </AppText>
        </View>

        <View style={styles.additionalCard}>
          <MaterialCommunityIcons
            name="text-box-outline"
            size={22}
            color="#7CFF3D"
          />

          <AppText style={styles.additionalText}>
            {item.additional_requirements || "No additional requirements specified."}
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#101310",
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 35,
    gap: 18,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 4,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#202620",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  summaryCard: {
    backgroundColor: "#1B211B",
    borderWidth: 1,
    borderColor: "#303A30",
    borderRadius: 18,
    padding: 18,
    gap: 10,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(124,255,61,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  typeBadge: {
    backgroundColor: "rgba(124,255,61,0.10)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
  },
  typeText: {
    color: "#7CFF3D",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },
  subtitle: {
    color: "#9AA39A",
    fontSize: 13,
  },
  sectionHeader: {
    marginTop: 3,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  detailsCard: {
    backgroundColor: "#1B211B",
    borderRadius: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#303A30",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 13,
  },
  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(124,255,61,0.09)",
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: {
    flex: 1,
    gap: 4,
  },
  label: {
    color: "#929B92",
    fontSize: 12,
    fontWeight: "600",
  },
  value: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#303A30",
    marginLeft: 55,
  },
  additionalCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 13,
    backgroundColor: "#1B211B",
    borderRadius: 16,
    padding: 17,
    borderWidth: 1,
    borderColor: "#303A30",
  },
  additionalText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
    lineHeight: 22,
  },
});
