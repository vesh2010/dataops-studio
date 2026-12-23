package com.dataops.studio

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

data class WidgetStage(
    val layer: String,
    val name: String,
    val tech: String
)

data class WidgetTopic(
    val id: String,
    val num: Int,
    val track: String,
    val title: String,
    val tagline: String,
    val spotlight: String,
    val rule: String,
    val stages: List<WidgetStage>
)

data class WidgetStats(
    val streakDays: Int = 0,
    val dailyDone: Int = 0,
    val dailyGoal: Int = 5,
    val xp: Int = 0,
    val learnedCount: Int = 0,
    val solvedCount: Int = 0,
    val totalQuestions: Int = 500,
    val coursesDone: Int = 0,
    val totalCourses: Int = 200
)

object TopicRepository {
    private const val PREFS_NAME = "dataops_widget_prefs"
    private const val KEY_DAY_EPOCH = "day_epoch"
    private const val KEY_OFFSET = "topic_offset"
    private const val KEY_STATS_JSON = "stats_json"

    @Volatile
    private var cachedTopics: List<WidgetTopic>? = null

    fun loadTopics(context: Context): List<WidgetTopic> {
        cachedTopics?.let { return it }
        val parsed = runCatching {
            val raw = context.resources.openRawResource(R.raw.widget_topics)
                .bufferedReader()
                .use { it.readText() }
            val arr = JSONArray(raw)
            buildList(arr.length()) {
                for (i in 0 until arr.length()) {
                    val obj = arr.getJSONObject(i)
                    val stArr = obj.optJSONArray("stages") ?: JSONArray()
                    val stages = buildList(stArr.length()) {
                        for (j in 0 until stArr.length()) {
                            val s = stArr.getJSONObject(j)
                            add(
                                WidgetStage(
                                    layer = s.optString("layer", "Stage"),
                                    name = s.optString("name", ""),
                                    tech = s.optString("tech", "")
                                )
                            )
                        }
                    }
                    add(
                        WidgetTopic(
                            id = obj.optString("id", "pl-001"),
                            num = obj.optInt("num", i + 1),
                            track = obj.optString("track", "de"),
                            title = obj.optString("title", "Architecture Topic"),
                            tagline = obj.optString("tagline", ""),
                            spotlight = obj.optString("spotlight", ""),
                            rule = obj.optString("rule", ""),
                            stages = stages
                        )
                    )
                }
            }
        }.getOrElse { emptyList() }
        if (parsed.isNotEmpty()) {
            cachedTopics = parsed
        }
        return parsed
    }

    fun getCurrentTopic(context: Context): WidgetTopic? {
        val topics = loadTopics(context)
        if (topics.isEmpty()) return null
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val today = LocalDate.now().toEpochDay()
        val storedDay = prefs.getLong(KEY_DAY_EPOCH, -1L)
        val offset = if (storedDay == today) {
            prefs.getInt(KEY_OFFSET, 0)
        } else {
            prefs.edit().putLong(KEY_DAY_EPOCH, today).putInt(KEY_OFFSET, 0).apply()
            0
        }
        val baseIdx = ((today % topics.size) + topics.size).toInt() % topics.size
        val finalIdx = (baseIdx + offset).mod(topics.size)
        return topics[finalIdx]
    }

    fun advanceNextTopic(context: Context): WidgetTopic? {
        val topics = loadTopics(context)
        if (topics.isEmpty()) return null
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val today = LocalDate.now().toEpochDay()
        val storedDay = prefs.getLong(KEY_DAY_EPOCH, -1L)
        val curOffset = if (storedDay == today) prefs.getInt(KEY_OFFSET, 0) else 0
        val nextOffset = (curOffset + 1).mod(topics.size)
        prefs.edit()
            .putLong(KEY_DAY_EPOCH, today)
            .putInt(KEY_OFFSET, nextOffset)
            .apply()
        return getCurrentTopic(context)
    }

    fun saveStatsJson(context: Context, json: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_STATS_JSON, json)
            .apply()
    }

    fun loadStats(context: Context): WidgetStats {
        val raw = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_STATS_JSON, null) ?: return WidgetStats()
        return runCatching {
            val o = JSONObject(raw)
            WidgetStats(
                streakDays = o.optInt("streakDays", 0),
                dailyDone = o.optInt("dailyDone", 0),
                dailyGoal = o.optInt("dailyGoal", 5),
                xp = o.optInt("xp", 0),
                learnedCount = o.optInt("learnedCount", 0),
                solvedCount = o.optInt("solvedCount", 0),
                totalQuestions = o.optInt("totalQuestions", 500),
                coursesDone = o.optInt("coursesDone", 0),
                totalCourses = o.optInt("totalCourses", 200)
            )
        }.getOrElse { WidgetStats() }
    }
}
