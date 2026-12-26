package com.mihir.dayflow;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class DayflowWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = "dayflow_widget_prefs";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            updateOne(context, appWidgetManager, id);
        }
    }

    public static void refreshAll(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, DayflowWidgetProvider.class));
        for (int id : ids) updateOne(context, mgr, id);
    }

    private static void updateOne(Context context, AppWidgetManager mgr, int widgetId) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int done = p.getInt("done", 0);
        int total = p.getInt("total", 0);
        int streak = p.getInt("streak", 0);
        String next = p.getString("next", "Open Dayflow to plan today");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.dayflow_widget);
        views.setTextViewText(R.id.widget_streak, streak + "d streak");
        views.setTextViewText(R.id.widget_next, next);
        views.setTextViewText(R.id.widget_progress, total > 0 ? (done + " / " + total + " habits done") : "Tap to start today");

        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, pi);
        views.setOnClickPendingIntent(R.id.widget_open_btn, pi);

        mgr.updateAppWidget(widgetId, views);
    }
}
