import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton, AppCard, AppInput } from '../components/UI';
import { useAuth } from '../store/AuthContext';
import { Colors, Radii, Spacing, Typography } from '../theme/tokens';

type Props = NativeStackScreenProps<any, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e = email, p = password) => {
    if (!e.trim() || !p) {
      setError('Please enter your email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await login(e.trim(), p);
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in. Check credentials and server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandBox}>
          <View style={styles.iconCircle}>
            <Ionicons name="construct" size={34} color={Colors.white} />
          </View>
          <Text style={styles.brandTitle}>Workshop Maintenance</Text>
          <Text style={styles.brandSub}>
            Machine servicing, reminders & breakdown tracker
          </Text>
        </View>

        <AppCard>
          <Text style={[Typography.h2, { marginBottom: Spacing.md }]}>Sign In</Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <AppInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="admin@workshop.local"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <AppInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />

          <AppButton title="Sign In" onPress={() => handleLogin()} loading={loading} />

          <TouchableOpacity
            onPress={() => navigation.navigate('Register')}
            style={styles.linkRow}
          >
            <Text style={Typography.caption}>
              New workshop? <Text style={styles.linkText}>Create an account</Text>
            </Text>
          </TouchableOpacity>
        </AppCard>

        <AppCard style={{ backgroundColor: Colors.surfaceAlt }}>
          <Text style={[Typography.label, { marginBottom: Spacing.sm }]}>
            QUICK DEMO ACCESS
          </Text>
          <View style={styles.demoRow}>
            <TouchableOpacity
              style={styles.demoChip}
              onPress={() => handleLogin('admin@workshop.local', 'admin123')}
            >
              <Text style={styles.demoChipText}>Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoChip}
              onPress={() => handleLogin('tech@workshop.local', 'tech123')}
            >
              <Text style={styles.demoChipText}>Technician</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoChip}
              onPress={() => handleLogin('staff@workshop.local', 'staff123')}
            >
              <Text style={styles.demoChipText}>Staff</Text>
            </TouchableOpacity>
          </View>
        </AppCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: Spacing.lg },
  brandBox: { alignItems: 'center', marginBottom: Spacing.xl },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  brandTitle: { fontSize: 24, fontWeight: '800', color: Colors.primary },
  brandSub: { ...Typography.caption, marginTop: 4, textAlign: 'center' },
  errorBox: {
    backgroundColor: Colors.dangerBg,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.md,
  },
  errorText: { color: Colors.danger, fontSize: 13, fontWeight: '600' },
  linkRow: { marginTop: Spacing.lg, alignItems: 'center' },
  linkText: { color: Colors.primary, fontWeight: '700' },
  demoRow: { flexDirection: 'row', gap: Spacing.sm },
  demoChip: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  demoChipText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
});
