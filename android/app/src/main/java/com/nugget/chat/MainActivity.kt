package com.nugget.chat

import android.Manifest
import android.annotation.SuppressLint
import android.app.Dialog
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Message
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope

/**
 * Main Android entry point hosting Nugget Chat with Native Google Credential Manager
 * (`window.NuggetNativeAuth`), popup OAuth support, and WebRTC voice room permissions.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val BUNDLED_ASSET_ENTRY = "public/index.html"
        private const val LIVE_APP_URL =
            "https://ais-pre-c466edsxlzz73bclgjrg3q-876849636160.asia-east1.run.app"
    }

    private lateinit var webView: WebView
    private lateinit var authManager: AuthManager
    private lateinit var audioBridge: MediaStoreAudioBridge
    private var pendingWebMicRequest: PermissionRequest? = null

    private val micPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val req = pendingWebMicRequest
        pendingWebMicRequest = null
        if (req != null) {
            if (granted) {
                req.grant(req.resources)
            } else {
                req.deny()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        authManager = AuthManager(this)
        webView = WebView(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }
        setContentView(webView)

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_NO_CACHE
            mediaPlaybackRequiresUserGesture = false
            javaScriptCanOpenWindowsAutomatically = true
            setSupportMultipleWindows(true)
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            // Strip '; wv' WebView marker so Google OAuth popups/redirects never trigger disallowed_useragent
            userAgentString = userAgentString
                .replace("; wv)", ")")
                .replace(Regex("Version/\\d+\\.\\d+\\s+"), "")
        }
        webView.clearCache(true)

        // Register Native Google Sign-In Credential Manager bridge (`window.NuggetNativeAuth`)
        authManager.attachToWebView(webView, lifecycleScope)

        // Register Native MediaStore Audio Bridge (`window.AndroidMediaStore` & `window.Android`)
        audioBridge = MediaStoreAudioBridge(this)
        audioBridge.attachToWebView(webView)

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
            }

            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                audioBridge.interceptAudioRequest(request)?.let { return it }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("intent://")) {
                    return try {
                        val intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        val resolveInfo = packageManager.resolveActivity(intent, 0)
                        if (resolveInfo != null) {
                            startActivity(intent)
                            return true
                        }
                        val pkg = intent.`package`
                        if (!pkg.isNullOrBlank()) {
                            try {
                                startActivity(
                                    Intent(
                                        Intent.ACTION_VIEW,
                                        android.net.Uri.parse("market://details?id=$pkg")
                                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                )
                            } catch (_: Exception) {
                                startActivity(
                                    Intent(
                                        Intent.ACTION_VIEW,
                                        android.net.Uri.parse("https://play.google.com/store/apps/details?id=$pkg")
                                    ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                )
                            }
                        }
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
                if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file://")) {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    true
                } catch (_: Exception) {
                    true
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                    if (!wantsAudio) {
                        request.grant(request.resources)
                        return@runOnUiThread
                    }
                    if (
                        ContextCompat.checkSelfPermission(
                            this@MainActivity,
                            Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED
                    ) {
                        request.grant(request.resources)
                    } else {
                        pendingWebMicRequest = request
                        micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                    }
                }
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                val popupDialog = Dialog(this@MainActivity, android.R.style.Theme_Black_NoTitleBar_Fullscreen)
                val popupWebView = WebView(this@MainActivity).apply {
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    settings.javaScriptCanOpenWindowsAutomatically = true
                    settings.setSupportMultipleWindows(true)
                    settings.userAgentString = webView.settings.userAgentString
                    CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                    webViewClient = WebViewClient()
                    webChromeClient = object : WebChromeClient() {
                        override fun onCloseWindow(window: WebView?) {
                            popupDialog.dismiss()
                            destroy()
                        }
                    }
                }
                popupDialog.setContentView(popupWebView)
                popupDialog.setOnDismissListener { popupWebView.destroy() }
                popupDialog.show()
                transport.webView = popupWebView
                resultMsg.sendToTarget()
                return true
            }
        }

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        )

        loadInitialUrl(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val deepLinkRoomId = extractRoomIdFromIntent(intent)
        if (!deepLinkRoomId.isNullOrBlank()) {
            loadInitialUrl(intent)
        }
    }

    private fun hasBundledAssetEntry(): Boolean {
        return try {
            assets.open(BUNDLED_ASSET_ENTRY).use { true }
        } catch (_: Exception) {
            false
        }
    }

    private fun extractRoomIdFromIntent(intent: Intent?): String? {
        val data = intent?.data ?: return null
        val path = data.path.orEmpty()
        val match = Regex("/(?:room|chatroom)/([A-Za-z0-9_-]+)").find(path)
        if (match != null) return match.groupValues[1]
        if (data.scheme == "nuggetparty") {
            return data.lastPathSegment?.takeIf { it.isNotBlank() }
        }
        return data.getQueryParameter("room")
    }

    private fun loadInitialUrl(intent: Intent?) {
        val roomId = extractRoomIdFromIntent(intent)
        if (hasBundledAssetEntry()) {
            val suffix = if (!roomId.isNullOrBlank()) "?room=$roomId" else ""
            webView.loadUrl("file:///android_asset/$BUNDLED_ASSET_ENTRY$suffix")
        } else {
            val suffix = if (!roomId.isNullOrBlank()) "?room=$roomId" else ""
            webView.loadUrl("$LIVE_APP_URL/$suffix")
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::audioBridge.isInitialized) {
            audioBridge.unregisterObserver()
            audioBridge.releasePlayer()
        }
    }
}
