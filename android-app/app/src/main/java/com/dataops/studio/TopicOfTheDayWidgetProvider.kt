package com.dataops.studio

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews

class TopicOfTheDayWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (id in appWidgetIds) {
            updateWidget(context, appWidgetManager, id)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_NEXT_TOPIC) {
            TopicRepository.advanceNextTopic(context)
            refreshAllWidgets(context)
        }
    }

    companion object {
        const val ACTION_NEXT_TOPIC = "com.dataops.studio.ACTION_NEXT_TOPIC"

        fun refreshAllWidgets(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(
                ComponentName(context, TopicOfTheDayWidgetProvider::class.java)
            )
            for (id in ids) {
                updateWidget(context, mgr, id)
            }
        }

        private fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_topic_daily)
            val topic = TopicRepository.getCurrentTopic(context)
            val stats = TopicRepository.loadStats(context)

            if (topic != null) {
                val isDevOps = topic.track == "devops"
                val numTag = if (isDevOps) "DEVOPS D#${topic.num - 100}" else "DATA ENG #${topic.num}"
                views.setTextViewText(R.id.widget_track_badge, numTag)
                views.setInt(
                    R.id.widget_track_badge,
                    "setBackgroundResource",
                    if (isDevOps) R.drawable.pill_devops else R.drawable.pill_de
                )
                views.setTextViewText(
                    R.id.widget_streak_badge,
                    "\uD83D\uDD25 ${stats.streakDays}d · ${stats.dailyDone}/${stats.dailyGoal}"
                )
                views.setTextViewText(R.id.widget_title, topic.title)
                val summary = if (topic.rule.isNotBlank()) topic.rule else topic.tagline
                views.setTextViewText(R.id.widget_summary, summary)

                val s0 = topic.stages.getOrNull(0)
                val s1 = topic.stages.getOrNull(topic.stages.size / 2)
                val s2 = topic.stages.lastOrNull()

                if (s0 != null) {
                    views.setTextViewText(R.id.widget_stage_1, "${s0.layer}: ${s0.tech}")
                    views.setViewVisibility(R.id.widget_stage_1, View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_stage_1, View.GONE)
                }
                if (s1 != null && s1 !== s0) {
                    views.setTextViewText(R.id.widget_stage_2, "${s1.layer}: ${s1.tech}")
                    views.setViewVisibility(R.id.widget_stage_2, View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_stage_2, View.GONE)
                }
                if (s2 != null && s2 !== s1) {
                    views.setTextViewText(R.id.widget_stage_3, "${s2.layer}: ${s2.tech}")
                    views.setViewVisibility(R.id.widget_stage_3, View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_stage_3, View.GONE)
                }

                views.setTextViewText(
                    R.id.widget_footer,
                    "${stats.solvedCount}/${stats.totalQuestions} Labs · ${stats.learnedCount}/${stats.totalCourses} Mastered · Tap to Swipe"
                )

                val openIntent = Intent(context, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                    putExtra(MainActivity.EXTRA_TOPIC_ID, topic.id)
                    putExtra(MainActivity.EXTRA_TOPIC_MODE, "reels")
                }
                val openPi = PendingIntent.getActivity(
                    context,
                    topic.id.hashCode(),
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.widget_root, openPi)

                val nextIntent = Intent(context, TopicOfTheDayWidgetProvider::class.java).apply {
                    action = ACTION_NEXT_TOPIC
                }
                val nextPi = PendingIntent.getBroadcast(
                    context,
                    2026,
                    nextIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                views.setOnClickPendingIntent(R.id.widget_btn_next, nextPi)
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
