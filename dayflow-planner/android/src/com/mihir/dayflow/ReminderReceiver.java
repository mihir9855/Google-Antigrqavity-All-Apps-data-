package com.mihir.dayflow;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class ReminderReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "dayflow_reminders";
    public static final String EXTRA_ID = "notif_id";
    public static final String EXTRA_TITLE = "notif_title";
    public static final String EXTRA_BODY = "notif_body";
    public static final String EXTRA_REPEAT_DAILY = "repeat_daily";

    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            int id = intent.getIntExtra(EXTRA_ID, 1001);
            String title = intent.getStringExtra(EXTRA_TITLE);
            String body = intent.getStringExtra(EXTRA_BODY);
            boolean repeatDaily = intent.getBooleanExtra(EXTRA_REPEAT_DAILY, false);

            if (title == null || title.trim().isEmpty()) title = "Dayflow";
            if (body == null || body.trim().isEmpty()) body = "Check your plan for today.";

            showNow(context, id, title, body);

            if (repeatDaily) {
                long nextMs = System.currentTimeMillis() + 24L * 60L * 60L * 1000L;
                scheduleAt(context, id, title, body, nextMs, true);
            }
        } catch (Throwable ignored) {}
    }

    public static void ensureChannel(Context context) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm == null) return;
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Dayflow Reminders",
                    NotificationManager.IMPORTANCE_HIGH
                );
                ch.setDescription("Morning plan, evening check-in, task alerts, and focus timer alerts");
                ch.enableVibration(true);
                ch.setShowBadge(true);
                nm.createNotificationChannel(ch);
            }
        } catch (Throwable ignored) {}
    }

    public static void showNow(Context context, int id, String title, String body) {
        try {
            ensureChannel(context);
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                piFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent contentPi = PendingIntent.getActivity(context, id, openIntent, piFlags);

            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                b = new Notification.Builder(context, CHANNEL_ID);
            } else {
                b = new Notification.Builder(context);
                b.setPriority(Notification.PRIORITY_HIGH);
                b.setDefaults(Notification.DEFAULT_ALL);
            }

            b.setSmallIcon(R.mipmap.ic_launcher)
             .setContentTitle(title != null && !title.isEmpty() ? title : "Dayflow")
             .setContentText(body != null ? body : "")
             .setStyle(new Notification.BigTextStyle().bigText(body != null ? body : ""))
             .setAutoCancel(true)
             .setContentIntent(contentPi);

            nm.notify(id, b.build());
        } catch (Throwable ignored) {}
    }

    public static void scheduleAt(Context context, int id, String title, String body, long triggerAtMs, boolean repeatDaily) {
        try {
            ensureChannel(context);
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            Intent i = new Intent(context, ReminderReceiver.class);
            i.putExtra(EXTRA_ID, id);
            i.putExtra(EXTRA_TITLE, title);
            i.putExtra(EXTRA_BODY, body);
            i.putExtra(EXTRA_REPEAT_DAILY, repeatDaily);

            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                piFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(context, id, i, piFlags);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            }
        } catch (Throwable ignored) {}
    }

    public static void cancel(Context context, int id) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(context, ReminderReceiver.class);
            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                piFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(context, id, i, piFlags);
            am.cancel(pi);
        } catch (Throwable ignored) {}
    }
}
