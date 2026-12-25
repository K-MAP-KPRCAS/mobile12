import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  AppButton,
  AppCard,
  AppInput,
  ScreenHeader,
  StatusBadge,
} from '../components/UI';
import { api } from '../services/api';
import { scheduleMachineReminders } from '../services/notificationService';
import { useAuth } from '../store/AuthContext';
import { Colors, Spacing, Typography } from '../theme/tokens';
import { UserProfile, UserRole, Workshop } from '../types/models';
import { Permissions } from '../utils/helpers';

export const ProfileScreen: React.FC = () => {
  const { user, logout, pendingSyncCount, syncNow, isOnline, refreshProfile } = useAuth();
  const isAdmin = Permissions.canManageWorkshop(user?.role);

  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [wsName, setWsName] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ws, mem] = await Promise.all([api.getWorkshop(), api.listMembers()]);
      setWorkshop(ws);
      setWsName(ws.name);
      setMembers(mem);
    } catch {
      // Offline mode
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSaveProfile = async () => {
    if (!fullName.trim()) return;
    setSaving(true);
    try {
      await api.updateMe({ full_name: fullName.trim() });
      if (isAdmin && wsName.trim()) {
        await api.updateWorkshop({ name: wsName.trim() });
      }
      await refreshProfile();
      await loadData();
      Alert.alert('Saved', 'Profile and workshop settings updated.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleCycleRole = async (member: UserProfile) => {
    if (!isAdmin || member.id === user?.id) return;
    const nextRole: UserRole =
      member.role === 'staff' ? 'technician' : member.role === 'technician' ? 'admin' : 'staff';
    try {
      await api.updateMemberRole(member.id, nextRole, member.is_active);
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not update role.');
    }
  };

  const handleTestReminders = async () => {
    try {
      const machines = await api.listMachines();
      const count = await scheduleMachineReminders(machines);
      Alert.alert('Reminders Scheduled', `Scheduled ${count} local service reminder(s).`);
    } catch {
      Alert.alert('Info', 'Local notifications are supported on physical Android/iOS devices.');
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <ScreenHeader title="Profile & Settings" subtitle={user?.email} />

      <AppCard>
        <View style={styles.rowBetween}>
          <Text style={Typography.h3}>Account Details</Text>
          <StatusBadge label={user?.role || 'staff'} tone="info" />
        </View>
        <View style={{ marginTop: Spacing.md }}>
          <AppInput label="Full Name" value={fullName} onChangeText={setFullName} />
          {isAdmin ? (
            <AppInput label="Workshop Name" value={wsName} onChangeText={setWsName} />
          ) : (
            <Text style={Typography.caption}>Workshop: {workshop?.name || 'Assigned Workshop'}</Text>
          )}
          <AppButton title="Save Changes" onPress={handleSaveProfile} loading={saving} />
        </View>
      </AppCard>

      <AppCard>
        <Text style={[Typography.h3, { marginBottom: Spacing.sm }]}>Sync & Reminders</Text>
        <Text style={[Typography.caption, { marginBottom: Spacing.md }]}>
          Status: {isOnline ? 'Online' : 'Offline'} • Pending Queue: {pendingSyncCount}
        </Text>
        <View style={{ gap: Spacing.sm }}>
          <AppButton
            title={`Sync Now (${pendingSyncCount} pending)`}
            variant="outline"
            icon="sync-outline"
            onPress={() => syncNow().then((r) => Alert.alert('Sync Complete', `Applied ${r.applied}, Conflicts ${r.conflicts}`))}
          />
          <AppButton
            title="Refresh Service Reminders"
            variant="secondary"
            icon="notifications-outline"
            onPress={handleTestReminders}
          />
        </View>
      </AppCard>

      {isAdmin ? (
        <AppCard>
          <Text style={[Typography.h3, { marginBottom: Spacing.sm }]}>
            Technicians & Team ({members.length})
          </Text>
          <Text style={[Typography.caption, { marginBottom: Spacing.sm }]}>
            Tap a member's role badge to cycle role (Admin / Technician / Staff).
          </Text>
          {members.map((m) => (
            <View key={m.id} style={styles.memberRow}>
              <View style={{ flex: 1 }}>
                <Text style={Typography.bodyBold}>{m.full_name}</Text>
                <Text style={Typography.caption}>{m.email}</Text>
              </View>
              <TouchableOpacity onPress={() => handleCycleRole(m)}>
                <StatusBadge label={m.role} tone={m.role === 'admin' ? 'info' : 'neutral'} />
              </TouchableOpacity>
            </View>
          ))}
        </AppCard>
      ) : null}

      <AppButton title="Log Out" variant="danger" icon="log-out-outline" onPress={logout} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  container: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceAlt,
  },
});
