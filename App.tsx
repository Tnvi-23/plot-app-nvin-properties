import {
  createNavigationContainerRef,
  DarkTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { View } from "react-native";
import AppNavigator from "./src/navigation/appnavigator";
import ProfileCompletionPrompt from "./src/components/ProfileCompletionPrompt";
import { ThemedAlertHost } from "./src/components/modals/themedAlert";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { supabase } from "./src/lib/supabase";
import ConnectivityGate from "./src/components/ConnectivityGate";
import { syncPublicProperties } from "./src/services/propertySyncService";

const navigationRef = createNavigationContainerRef();
export default function App() {
  const navigationTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: "#101310",
      card: "#101310",
    },
  };

  useEffect(() => {
    void syncPublicProperties().catch(error => {
      console.warn('[Properties] Startup sync unavailable:', error?.message || error);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error)
        console.error("[Auth] Session restoration failed:", {
          code: error.code,
          message: error.message,
        });
      else
        console.info("[Auth] Session restored on launch:", {
          available: !!data.session,
          userId: data.session?.user?.id || null,
        });
    });
    if (Platform.OS === "web") return;
    if (AppState.currentState === "active") supabase.auth.startAutoRefresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        supabase.auth.startAutoRefresh();
        void syncPublicProperties().catch(error => {
          console.warn('[Properties] Foreground sync unavailable:', error?.message || error);
        });
      }
      else supabase.auth.stopAutoRefresh();
    });
    return () => {
      subscription.remove();
      supabase.auth.stopAutoRefresh();
    };
  }, []);
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: "#101310" }}>
      <ConnectivityGate>
        <View style={{ flex: 1, backgroundColor: "#101310" }}>
          <NavigationContainer ref={navigationRef} theme={navigationTheme}>
            <AppNavigator />
            <ProfileCompletionPrompt navigationRef={navigationRef} />
          </NavigationContainer>
        </View>
        <ThemedAlertHost />
      </ConnectivityGate>
    </SafeAreaProvider>
  );
}
