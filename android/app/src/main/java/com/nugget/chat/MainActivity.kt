package com.nugget.chat

import android.Manifest
import android.annotation.SuppressLint
import android.app.Dialog
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Message
import android.util.Log
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.ConsoleMessage
import android.webkit.MimeTypeMap
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import java.io.FileNotFoundException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel

/**
 * Main Android entry point hosting Nugget Chat with Native Google Credential Manager
 * (`window.NuggetNativeAuth`), popup OAuth support, and WebRTC voice room permissions.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "WebViewSmoke"
    }

    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var authManager: AuthManager
    private lateinit var audioBridge: MediaStoreAudioBridge
    private var pendingWebMicRequest: PermissionRequest? = null
    private val authScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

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
        // ES modules fail under file:// origins; serve the bundled SPA from a secure local origin.
        assetLoader = WebViewAssetLoader.Builder()
            .setDomain("localhost")
            .addPathHandler(
                "/",
                WebViewAssetLoader.PathHandler { path -> serveBundledAsset(path) }
            )
            .build()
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
        authManager.attachToWebView(webView, authScope)

        // Register Native MediaStore Audio Bridge (`window.AndroidMediaStore` & `window.Android`)
        audioBridge = MediaStoreAudioBridge(this)
        audioBridge.attachToWebView(webView)

        webView.webViewClient = object : WebViewClient() {
            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true || request?.url?.host == "localhost") {
                    Log.e(
                        TAG,
                        "Web resource failed: ${request?.url} (${error?.errorCode}: ${error?.description})"
                    )
                }
                super.onReceivedError(view, request, error)
            }

            override fun onPageStarted(
                view: WebView?,
                url: String?,
                favicon: android.graphics.Bitmap?
            ) {
                Log.i(TAG, "Page started: $url")
                super.onPageStarted(view, url, favicon)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                Log.i(TAG, "Page finished: $url")
                super.onPageFinished(view, url)
            }

            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                if (request?.url?.host == "localhost") {
                    Log.d(TAG, "Intercepting web resource: ${request.url}")
                }
                request?.let { assetLoader.shouldInterceptRequest(it.url) }?.let { return it }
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
            override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                val message = "${consoleMessage.message()} at ${consoleMessage.sourceId()}:${consoleMessage.lineNumber()}"
                if (consoleMessage.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    Log.e(TAG, message)
                } else {
                    Log.d(TAG, message)
                }
                return true
            }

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

    private fun serveBundledAsset(path: String): WebResourceResponse {
        val assetPath = path.ifEmpty { "index.html" }
        Log.d(TAG, "Serving bundled asset: $assetPath")
        if (assetPath.split('/').any { it == ".." }) {
            return WebResourceResponse(
                "text/plain",
                "UTF-8",
                403,
                "Forbidden",
                emptyMap(),
                ByteArrayInputStream(ByteArray(0))
            )
        }

        return try {
            val extension = assetPath.substringAfterLast('.', "").lowercase()
            val mimeType = when (extension) {
                "js", "mjs" -> "text/javascript"
                "css" -> "text/css"
                "json", "map" -> "application/json"
                "html" -> "text/html"
                "svg" -> "image/svg+xml"
                else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension)
                    ?: "application/octet-stream"
            }
            WebResourceResponse(mimeType, null, assets.open("public/$assetPath"))
        } catch (error: FileNotFoundException) {
            Log.e(TAG, "Bundled asset not found: $assetPath", error)
            WebResourceResponse(
                "text/plain",
                "UTF-8",
                404,
                "Not Found",
                emptyMap(),
                ByteArrayInputStream(ByteArray(0))
            )
        }
    }

    private fun loadInitialUrl(intent: Intent?) {
        val roomId = extractRoomIdFromIntent(intent)
        val suffix = if (!roomId.isNullOrBlank()) "?room=$roomId" else ""
        webView.loadUrl("https://localhost/index.html$suffix")
        webView.postDelayed({
            webView.evaluateJavascript(
                "document.getElementById('root')?.children.length ?? 0"
            ) { result ->
                Log.i(TAG, "React root child count=$result url=${webView.url}")
            }
        }, 30_000)
    }

    override fun onDestroy() {
        authScope.cancel()
        super.onDestroy()
        if (::audioBridge.isInitialized) {
            audioBridge.unregisterObserver()
            audioBridge.releasePlayer()
        }
    }
}
