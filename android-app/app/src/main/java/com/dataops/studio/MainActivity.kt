package com.dataops.studio

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private var pageLoaded = false
    private var pendingTopicId: String? = null
    private var pendingTopicMode: String = "reels"

    private var safeTopPx = 0
    private var safeBottomPx = 0
    private var safeLeftPx = 0
    private var safeRightPx = 0

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        extractTopicIntent(intent)

        rootContainer = FrameLayout(this)
        webView = WebView(this)
        rootContainer.addView(
            webView,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(rootContainer)
        applySystemBarAppearance(isDark = false)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { v, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            val imePadBottom = maxOf(0, ime.bottom - bars.bottom)
            v.setPadding(0, 0, 0, imePadBottom)

            val density = resources.displayMetrics.density
            safeTopPx = (bars.top / density).toInt()
            safeBottomPx = if (ime.bottom > bars.bottom) 0 else (bars.bottom / density).toInt()
            safeLeftPx = (bars.left / density).toInt()
            safeRightPx = (bars.right / density).toInt()
            pushSafeAreaInsetsToWeb()
            insets
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain("appassets.androidplatform.net")
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = false
            displayZoomControls = false
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.overScrollMode = WebView.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")
        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val url = request.url
                if (url.host == "appassets.androidplatform.net") {
                    val path = url.path?.trimStart('/') ?: "index.html"
                    val mapped = if (path.isEmpty() || path == "index.html") {
                        Uri.parse("https://appassets.androidplatform.net/web/index.html")
                    } else if (path.startsWith("web/")) {
                        url
                    } else {
                        Uri.parse("https://appassets.androidplatform.net/web/$path")
                    }
                    return assetLoader.shouldInterceptRequest(mapped)
                }
                return null
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url
                val host = url.host ?: ""
                if (host == "appassets.androidplatform.net") return false
                if (request.isForMainFrame && (url.scheme == "https" || url.scheme == "http")) {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, url)) }
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                pageLoaded = true
                pushSafeAreaInsetsToWeb()
                deliverPendingTopic()
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    """
                    (function(){
                      var fsOv = document.getElementById('diagram-fullscreen-overlay');
                      if (fsOv && fsOv.classList.contains('open')) {
                        var exitBtn = document.getElementById('btn-fs-exit');
                        if (exitBtn) exitBtn.click();
                        return 'handled';
                      }
                      var modal = document.getElementById('modal-backdrop');
                      if (modal && modal.classList.contains('open')) { modal.classList.remove('open'); return 'handled'; }
                      if (document.body.classList.contains('reels-immersive')) {
                        var btn = document.getElementById('btn-reels-fullscreen');
                        if (btn) btn.click();
                        return 'handled';
                      }
                      var activeView = document.querySelector('.view.active');
                      if (activeView && activeView.id !== 'view-arena') {
                        var arenaBtn = document.querySelector('.nav-tab[data-view="arena"]');
                        if (arenaBtn) arenaBtn.click();
                        return 'handled';
                      }
                      return 'exit';
                    })();
                    """.trimIndent()
                ) { res ->
                    if (res != "\"handled\"") {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                        isEnabled = true
                    }
                }
            }
        })

        webView.loadUrl("https://appassets.androidplatform.net/web/index.html")
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        extractTopicIntent(intent)
        if (pageLoaded) {
            deliverPendingTopic()
        }
    }

    private fun extractTopicIntent(intent: Intent?) {
        val topicId = intent?.getStringExtra(EXTRA_TOPIC_ID)
        if (!topicId.isNullOrBlank()) {
            pendingTopicId = topicId
            pendingTopicMode = intent.getStringExtra(EXTRA_TOPIC_MODE) ?: "reels"
        }
    }

    private fun deliverPendingTopic() {
        val id = pendingTopicId ?: return
        val mode = pendingTopicMode
        pendingTopicId = null
        val safeId = id.replace("'", "")
        val safeMode = mode.replace("'", "")
        webView.post {
            webView.evaluateJavascript(
                "window.__DATAOPS_OPEN_TOPIC__ && window.__DATAOPS_OPEN_TOPIC__('$safeId', '$safeMode');",
                null
            )
        }
    }

    private fun pushSafeAreaInsetsToWeb() {
        if (!pageLoaded) return
        val js = """
            (function(){
              var r = document.documentElement.style;
              r.setProperty('--safe-t', '${safeTopPx}px');
              r.setProperty('--safe-b', '${safeBottomPx}px');
              r.setProperty('--safe-l', '${safeLeftPx}px');
              r.setProperty('--safe-r', '${safeRightPx}px');
            })();
        """.trimIndent()
        webView.post { webView.evaluateJavascript(js, null) }
    }

    @Suppress("DEPRECATION")
    private fun applySystemBarAppearance(isDark: Boolean) {
        val bgColor = if (isDark) Color.parseColor("#0A0E13") else Color.parseColor("#F4F6F8")
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        rootContainer.setBackgroundColor(bgColor)
        window.decorView.setBackgroundColor(bgColor)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = !isDark
        controller.isAppearanceLightNavigationBars = !isDark
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun vibrate(ms: Int) {
            val dur = ms.coerceIn(5, 80).toLong()
            runCatching {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val vm = getSystemService(VibratorManager::class.java)
                    vm?.defaultVibrator?.vibrate(
                        VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE)
                    )
                } else {
                    @Suppress("DEPRECATION")
                    val vib = getSystemService(VIBRATOR_SERVICE) as? Vibrator
                    vib?.vibrate(
                        VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE)
                    )
                }
            }
        }

        @JavascriptInterface
        fun setSystemBarTheme(isDark: Boolean) {
            runOnUiThread { applySystemBarAppearance(isDark) }
        }

        @JavascriptInterface
        fun syncStats(statsJson: String) {
            TopicRepository.saveStatsJson(this@MainActivity, statsJson)
            TopicOfTheDayWidgetProvider.refreshAllWidgets(this@MainActivity)
        }

        @JavascriptInterface
        fun onPageReady() {
            runOnUiThread {
                pageLoaded = true
                pushSafeAreaInsetsToWeb()
                deliverPendingTopic()
            }
        }
    }

    companion object {
        const val EXTRA_TOPIC_ID = "extra_topic_id"
        const val EXTRA_TOPIC_MODE = "extra_topic_mode"
    }
}
