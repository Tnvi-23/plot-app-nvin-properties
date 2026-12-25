import { useCallback, useState } from "react";
import colorsV1 from "@/src/theme/colors.v1";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Alert } from "../../components/modals/themedAlert";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "../../browse/components/ui";
import { colors, radius, spacing } from "../../browse/theme";
import ScreenHeaderV1 from "../../components/ScreenHeaderV1";
import { deleteEnquiry, listEnquiries } from "../../services/enquiryService";
import {
  formatEnquiryAreaRange,
  formatEnquiryBudgetRange,
} from "../../utils/priceFormatter";
export default function EnquiryListScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listEnquiries());
      setError("");
    } catch (reason) {
      setError(reason?.message || "Unable to load enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const remove = (item) =>
    Alert.alert("Delete enquiry?", "This cannot be undone.", [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteEnquiry(item.id);
          void load();
        },
      },
    ]);
  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate("MainTabs", { screen: "Profile" });
  };
  return (
    <SafeAreaView
      style={styles.screen}
      edges={["top", "bottom", "left", "right"]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header1}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go to Home"
                onBack={goBack}
            >
                <MaterialCommunityIcons name='keyboard-backspace' size={32} color= {colorsV1.primaryColor}/>
            </Pressable>
            <View >
                <AppText style={{fontSize:20, fontWeight:500}}>My Enquiries</AppText>
                <AppText  muted style={{fontSize:14}}>Track your plot requirements.
                </AppText>
            </View>
            <Pressable
              onPress={() => navigation.navigate("CreateEnquiry")}
              style={{backgroundColor:'#7CFF00' , padding:5, borderRadius:8}}
            >
              <AppText style={{color:'black' , fontWeight:500 , padding:0 , paddingRight:2 , paddingLeft: 0 }}>+ Create Enquiry</AppText>
            </Pressable>
              </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error ? (
          <AppText style={styles.error}>{error}</AppText>
        ) : !items.length ? (
          <AppText muted>No enquiries yet.</AppText>
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.card}>
              <AppText variant="title" style={{paddingLeft:4}}>{item.title}</AppText>
              <AppText muted style={{fontSize:15}}>
                <MaterialCommunityIcons name='map-marker' size={18} color='#7CFF00'/>
                {item.preferred_location}
                {item.preferred_city ? ` · ${item.preferred_city}` : ""}
              </AppText>
              <AppText muted style={{fontSize:15}}>
                <MaterialCommunityIcons name='select-all' size={18} color='#7CFF00' />
                {formatEnquiryAreaRange(
                  item.min_area, 
                  item.max_area,
                  item.area_unit,
                )}
              </AppText>
              <AppText muted style={{fontSize:15}}>
                <MaterialCommunityIcons name='currency-inr' size={18} color='#7CFF00'/>
                {formatEnquiryBudgetRange(item.min_budget, item.max_budget)}
              </AppText>
              <AppText variant="caption" muted style={{fontSize:15}}>
                <MaterialCommunityIcons name='clipboard-check-outline' size={18} color='#7CFF00'/>
                {new Date(item.created_at).toLocaleDateString("en-IN")} ·{" "}
                {item.status || "pending"}
              </AppText>
              <View style={styles.row}>
                <Pressable
                  onPress={() =>
                    navigation.navigate("EnquiryDetails", { enquiry: item })
                  }
                > <View style={{borderWidth:0.5, padding:4, paddingRight: 7, paddingLeft: 7,borderRadius:8, borderColor:'#7CFF00'}}>
                  <AppText style={{color:'#7CFF00', fontWeight:500 , }}>View Details</AppText>
                  </View>
                </Pressable>
                <View style={{borderWidth:0.5, padding:4, paddingRight: 7, paddingLeft: 7, borderRadius:8, borderColor:'#7CFF00'}}>
                <Pressable
                  onPress={() =>
                    navigation.navigate("EditEnquiry", { enquiry: item })
                  }
                >
                  <AppText style={styles.link}>Edit</AppText>
                </Pressable>
                </View>
                <View style={{borderWidth:0.5, padding:4, borderRadius:8,paddingRight: 7, paddingLeft: 7, borderColor:'#e02a39'}}>
                <Pressable onPress={() => remove(item)}>
                  <AppText style={styles.delete}>Delete</AppText>
                </Pressable>
                </View>
                </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    padding:6,
    gap: 5,
    paddingBottom: spacing.xxxl,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  header1: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 58,
      gap: spacing.sm,
      borderBottomColor: colors.border,
    },
  add: {
    paddingHorizontal: spacing.md,
    minHeight: 44,
    paddingRight:0,
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  addText: { color: colors.background, fontWeight: "600" , paddingRight:1 },
  card: {
    gap: 3,
    padding: 9,
    marginTop:15,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'white',
  },
  row: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.sm },
  link: { color: colors.primary, fontWeight: "700" },
  delete: { color: colors.error },
  error: { color: colors.error },
});
