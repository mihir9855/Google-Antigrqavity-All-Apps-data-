import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { BabyProfile, LogEntry } from '../types';
import { formatDurationShort, formatMinutesShort, formatVolume } from './format';
import { getEffectiveReminderHours, getPersonalizedFormulaSuggestion } from './formulaGuide';

const CHANNEL_ID = 'milkbloom-alerts';
const FEED_REMINDER_NOTIFICATION_ID = 1001;
let channelReady = false;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') return false;
      }
      if (!channelReady) {
        await LocalNotifications.createChannel({
          id: CHANNEL_ID,
          name: 'MilkBloom Alerts & Reminders',
          description: 'Feeding reminders, partner activity, and low diaper/milk powder alerts',
          importance: 4, // HIGH — visible in Android Notification Center & heads-up
          visibility: 1,
          vibration: true,
        });
        channelReady = true;
      }
      return true;
    } catch {
      return false;
    }
  }

  if (typeof Notification !== 'undefined') {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      const result = await Notification.requestPermission();
      return result === 'granted';
    }
  }
  return false;
}

export async function getNotificationPermissionState(): Promise<'granted' | 'denied' | 'prompt'> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') return 'granted';
      if (perm.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'prompt';
    }
  }
  if (typeof Notification !== 'undefined') {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
  }
  return 'prompt';
}

export async function postSystemNotification(
  title: string,
  body: string,
  numericId?: number
): Promise<void> {
  const id = numericId ?? (Math.floor(Date.now() % 1000000) + 2000);

  if (Capacitor.isNativePlatform()) {
    const granted = await ensureNotificationPermission();
    if (!granted) return;
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id,
            title,
            body,
            channelId: CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 250) },
          },
        ],
      });
    } catch {
      // Ignore scheduling errors safely
    }
    return;
  }

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore desktop notification errors
    }
  }
}

export async function scheduleNextFeedReminder(
  lastFeedIso: string | null,
  profile: BabyProfile
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: FEED_REMINDER_NOTIFICATION_ID }],
    });
  } catch {
    // Ignore cancel errors
  }

  if (!lastFeedIso) return;
  const intervalHours = getEffectiveReminderHours(profile);
  const fireAtMs = new Date(lastFeedIso).getTime() + intervalHours * 3600 * 1000;
  if (!Number.isFinite(fireAtMs) || fireAtMs <= Date.now() + 30_000) return;

  const granted = await ensureNotificationPermission();
  if (!granted) return;

  const babyName = profile.name.trim() || 'Baby';
  const suggestion = getPersonalizedFormulaSuggestion(profile);
  const volText =
    profile.unit === 'oz' ? `${suggestion.suggestedOz} oz` : `${suggestion.suggestedMl} ml`;

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: FEED_REMINDER_NOTIFICATION_ID,
          title: `Time to feed ${babyName}`,
          body: `${intervalHours}h since last feed • Suggested: ${volText} (${suggestion.suggestedScoops} scoops) or nursing`,
          channelId: CHANNEL_ID,
          schedule: { at: new Date(fireAtMs), allowWhileIdle: true },
        },
      ],
    });
  } catch {
    // Ignore scheduling errors cleanly
  }
}

export function formatEntryNotificationText(
  entry: LogEntry,
  profile: BabyProfile
): { title: string; body: string } {
  const actor = entry.createdBy?.trim() || 'Partner';
  switch (entry.type) {
    case 'nursing': {
      const total = entry.leftSeconds + entry.rightSeconds;
      return {
        title: `${actor} logged Nursing`,
        body: `${formatDurationShort(total)} (ended ${entry.lastSide === 'left' ? 'Left' : 'Right'})`,
      };
    }
    case 'bottle':
      return {
        title: `${actor} logged Bottle`,
        body:
          entry.milkType === 'breast_milk'
            ? `${formatVolume(entry.amountMl, profile.unit)} Breast milk`
            : `${formatVolume(entry.amountMl, profile.unit)} Formula${entry.scoops ? ` (${entry.scoops} scoops)` : ''}`,
      };
    case 'diaper':
      return {
        title: `${actor} logged Diaper`,
        body:
          entry.diaperType === 'both'
            ? 'Wet + Dirty'
            : entry.diaperType === 'wet'
              ? 'Wet'
              : 'Dirty',
      };
    case 'sleep':
      return {
        title: `${actor} logged Sleep`,
        body: `${formatMinutesShort(entry.durationMinutes)} nap/sleep`,
      };
  }
}

const VACCINE_REMINDER_NOTIFICATION_ID = 1002;

export async function scheduleNextVaccinationReminder(
  babyName: string,
  milestoneLabel: string,
  vaccines: string[],
  dueDateYmd: string | null
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  try {
    await LocalNotifications.cancel({
      notifications: [{ id: VACCINE_REMINDER_NOTIFICATION_ID }],
    });
    if (!dueDateYmd) return;

    const parts = dueDateYmd.split('-').map(Number);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return;

    // Schedule at 9:00 AM on the vaccination due date
    const triggerAt = new Date(parts[0], parts[1] - 1, parts[2], 9, 0, 0, 0);
    if (triggerAt.getTime() <= Date.now()) return;

    const childLabel = babyName.trim() || 'Baby';
    const preview = vaccines.slice(0, 3).join(', ') + (vaccines.length > 3 ? '…' : '');
    await LocalNotifications.schedule({
      notifications: [
        {
          id: VACCINE_REMINDER_NOTIFICATION_ID,
          title: `Vaccination Due Today (${milestoneLabel})`,
          body: `${childLabel}: ${preview}`,
          channelId: CHANNEL_ID,
          schedule: { at: triggerAt },
        },
      ],
    });
  } catch {
    // Ignore scheduling errors safely
  }
}
