import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Bookmark, LogIn, UserRound } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { AppText } from '../browse/components/ui';
import { colors, spacing } from '../browse/theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function GuestAccessScreen({ navigation, kind }) {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => active && setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  if (session === undefined) return <View style={styles.screen} />;
  if (session) return null;

  const profile = kind === 'profile';
  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        {profile ? (
  <UserRound size={58} color={colors.primary} />
) : (
  <MaterialCommunityIcons
    name="heart-outline"
    size={58}
    color={colors.primary}
  />
)}
        <AppText variant="title" style={styles.title}>
          {profile ? 'Welcome to ProxFinder' : 'Save Your Favourite Properties'}
        </AppText>
        <AppText muted style={styles.message}>
          {profile
            ? 'Log in to manage your profile, update your personal information, and access your account settings.'
            : 'Log in to bookmark properties, access your saved listings, and view them anytime.'}
        </AppText>
        <Pressable style={styles.primaryButton} onPress={() => navigation.navigate('SignIn')}>
          <LogIn size={18} color={colors.background} />
          <AppText style={styles.primaryText}>Log In</AppText>
        </Pressable>
        {!profile && <AppText muted variant="caption" style={styles.supporting}>Your favourite properties will be available whenever you log in.</AppText>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: spacing.xl },
  card: { alignItems: 'center', gap: spacing.lg, padding: spacing.xl, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  title: { textAlign: 'center' },
  message: { textAlign: 'center', lineHeight: 22 },
  primaryButton: { minHeight: 52, width: '100%', borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: spacing.sm },
  primaryText: { color: colors.background, fontWeight: '800' },
  supporting: { textAlign: 'center' },
});
