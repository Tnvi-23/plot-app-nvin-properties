import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Pressable, StyleSheet, View } from "react-native";
import { ArrowLeft, Tag } from "lucide-react-native";
import { AppEmptyState, AppText } from "@/src/browse/components/ui";
import { colors, radius, spacing } from "@/src/browse/theme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import colorsV1 from "../theme/colors.v1";

export default function OffersScreen() {
  const navigation = useNavigation<any>();
  const goHome = () => navigation.navigate("MainTabs", { screen: "Property" });

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to Home"
          onPress={goHome}
          
        >
          <MaterialCommunityIcons name='keyboard-backspace' size={32} color= {colorsV1.primaryColor}/>
        </Pressable>
        <View >
          <AppText style={{fontSize:20, fontWeight:500}}>Offers</AppText>
          <AppText  muted style={{fontSize:14}}>
            Value picks with special pricing
          </AppText>
        </View>
      </View>
      <View style={styles.content}>
        <View >
          <Tag size={54} color={colors.primary} />
          
        </View>
        <AppEmptyState
          title="No Offers Available"
          message="There are currently no active offers. Please check back later."
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.lg,
    paddingTop: 5,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 58,
    gap: spacing.sm,
    borderBottomColor: colors.border,
  },
 
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  
});
