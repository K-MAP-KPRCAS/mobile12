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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton, AppCard, AppInput } from '../components/UI';
import { useAuth } from '../store/AuthContext';
import { Colors, Radii, Spacing, Typography } from '../theme/tokens';
import { UserRole } from '../types/models';

type Props = NativeStackScreenProps<any, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [workshopName, setWorkshopName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Full name, valid email, and password (min 6 chars) are required.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        workshop_name: workshopName.trim() || undefined,
        phone: phone.trim() || undefined,
        role,
      });
    } catch (err: any) {
      setError(err?.message || 'Registration failed.');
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
        <AppCard>
          <Text style={[Typography.h1, { marginBottom: Spacing.xs }]}>Create Account</Text>
          <Text style={[Typography.caption, { marginBottom: Spacing.lg }]}>
            Register your workshop or join as a technician/staff member
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <AppInput label="Full Name" value={fullName} onChangeText={setFullName} placeholder="Jane Doe" />
          <AppInput label="Workshop Name (for Admins)" value={workshopName} onChangeText={setWorkshopName} placeholder="Apex Fabrication" />
          <AppInput label="Email" value={email} onChangeText={setEmail} placeholder="jane@workshop.com" autoCapitalize="none" keyboardType="email-address" />
          <AppInput label="Phone (optional)" value={phone} onChangeText={setPhone} placeholder="+1-555-0140" keyboardType="phone-pad" />
          <AppInput label="Password" value={password} onChangeText={setPassword} placeholder="Min 6 characters" secureTextEntry />

          <Text style={[Typography.label, { marginBottom: Spacing.xs }]}>Role</Text>
          <View style={styles.roleRow}>
            {(['admin', 'technician', 'staff'] as UserRole[]).map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => setRole(r)}
                style={[styles.roleChip, role === r && styles.roleChipActive]}
              >
                <Text style={[styles.roleText, role === r && styles.roleTextActive]}>
                  {r.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <AppButton title="Register" onPress={handleRegister} loading={loading} />

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backRow}>
            <Text style={Typography.caption}>
              Already registered? <Text style={styles.linkText}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </AppCard>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: Spacing.lg },
  errorBox: {
    backgroundColor: Colors.dangerBg,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.md,
  },
  errorText: { color: Colors.danger, fontSize: 13, fontWeight: '600' },
  roleRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg },
  roleChip: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  roleChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  roleText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  roleTextActive: { color: Colors.white },
  backRow: { marginTop: Spacing.lg, alignItems: 'center' },
  linkText: { color: Colors.primary, fontWeight: '700' },
});
