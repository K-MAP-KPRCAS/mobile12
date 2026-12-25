import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Machine } from '../types/models';
import { daysUntil } from '../utils/helpers';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleMachineReminders(machines: Machine[]): Promise<number> {
  if (Platform.OS === 'web') return 0;
  const granted = await requestNotificationPermissions();
  if (!granted) return 0;

  await Notifications.cancelAllScheduledNotificationsAsync();
  let scheduled = 0;

  for (const m of machines) {
    if (m.status === 'inactive' || !m.next_service_date) continue;
    const diff = daysUntil(m.next_service_date);
    if (diff === null) continue;

    if (diff <= 0) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: diff < 0 ? `Overdue Service: ${m.name}` : `Service Due Today: ${m.name}`,
          body: `${m.code} (${m.location || 'Workshop'}) requires scheduled maintenance.`,
          data: { machineId: m.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 5 + scheduled * 2,
          repeats: false,
        },
      });
      scheduled += 1;
    } else if (diff <= 7) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Upcoming Service: ${m.name}`,
          body: `${m.code} is due for maintenance in ${diff} day(s) on ${m.next_service_date}.`,
          data: { machineId: m.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 10 + scheduled * 2,
          repeats: false,
        },
      });
      scheduled += 1;
    }
  }
  return scheduled;
}
