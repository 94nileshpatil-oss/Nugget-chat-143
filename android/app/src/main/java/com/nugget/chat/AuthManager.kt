package com.nugget.chat

import android.annotation.SuppressLint
import android.content.Context
import android.util.Log
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import org.json.JSONObject

/**
 * Handles Native Google Sign-In authentication using Android Credential Manager
 * and Firebase Authentication — showing all device Google accounts + Add another account.
 */
class AuthManager(private val context: Context) {

    companion object {
        private const val TAG = "AuthManager"
        const val DEFAULT_WEB_CLIENT_ID =
            "756822676543-99nggkr74mdobjfti6lejrf4261d8bm4.apps.googleusercontent.com"
        const val JS_BRIDGE_NAME = "NuggetNativeAuth"
    }

    private val auth: FirebaseAuth? = FirebaseApp.getApps(context)
        .firstOrNull()
        ?.let { FirebaseAuth.getInstance(it) }
    private val credentialManager: CredentialManager = CredentialManager.create(context)

    init {
        if (auth == null) {
            Log.w(TAG, "Native Firebase is not configured; web Firebase authentication remains available")
        }
    }

    val currentUser: FirebaseUser?
        get() = auth?.currentUser

    val isAuthenticated: Boolean
        get() = auth?.currentUser != null

    private fun extractGoogleIdToken(response: GetCredentialResponse): String {
        val credential = response.credential
        if (
            credential is CustomCredential &&
            credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
        ) {
            return GoogleIdTokenCredential.createFrom(credential.data).idToken
        }
        throw Exception("Unsupported credential type received from Credential Manager")
    }

    /**
     * Opens the native Android Google Account Picker via Credential Manager (supporting
     * every Google account on the device + "Add another account") and returns the signed ID token.
     */
    suspend fun signInAndGetIdToken(
        webClientId: String = DEFAULT_WEB_CLIENT_ID
    ): Result<String> {
        return try {
            val resolvedClientId = webClientId.ifBlank { DEFAULT_WEB_CLIENT_ID }

            // Clear cached auto-select state first so user can always choose any Google account
            runCatching {
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            }

            // Primary: Explicit Sign-In with Google sheet (shows all accounts + "Add another account")
            val signInWithGoogleOption = GetSignInWithGoogleOption.Builder(resolvedClientId)
                .build()
            val primaryRequest = GetCredentialRequest.Builder()
                .addCredentialOption(signInWithGoogleOption)
                .build()

            val response: GetCredentialResponse = try {
                credentialManager.getCredential(
                    request = primaryRequest,
                    context = context
                )
            } catch (_: NoCredentialException) {
                // Fallback: Unfiltered Google ID option across all accounts on device
                val googleIdOption = GetGoogleIdOption.Builder()
                    .setFilterByAuthorizedAccounts(false)
                    .setServerClientId(resolvedClientId)
                    .setAutoSelectEnabled(false)
                    .build()
                val fallbackRequest = GetCredentialRequest.Builder()
                    .addCredentialOption(googleIdOption)
                    .build()
                credentialManager.getCredential(
                    request = fallbackRequest,
                    context = context
                )
            }

            Result.success(extractGoogleIdToken(response))
        } catch (e: GetCredentialException) {
            Result.failure(e)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Initiates Native Google Sign-In flow using Credential Manager and exchanges
     * the ID token for a Firebase User credential.
     */
    suspend fun signInWithGoogle(
        webClientId: String = DEFAULT_WEB_CLIENT_ID
    ): Result<FirebaseUser> {
        val firebaseAuth = auth
            ?: return Result.failure(IllegalStateException("Firebase is not configured for native sign-in"))
        return signInAndGetIdToken(webClientId).mapCatching { idToken ->
            val firebaseCredential = GoogleAuthProvider.getCredential(idToken, null)
            val authResult = firebaseAuth.signInWithCredential(firebaseCredential).await()
            authResult.user ?: throw Exception("Firebase user is null after authentication")
        }
    }

    /**
     * Signs out the user from Firebase, clears Credential Manager auto-select state,
     * and removes WebView Google session cookies so the next login always prompts account selection.
     */
    suspend fun signOut() {
        runCatching {
            auth?.signOut()
        }
        runCatching {
            credentialManager.clearCredentialState(ClearCredentialStateRequest())
        }
        runCatching {
            val cookieManager = CookieManager.getInstance()
            cookieManager.removeAllCookies(null)
            cookieManager.flush()
        }
    }

    /**
     * Attaches `window.NuggetNativeAuth` to a WebView so the React SPA can trigger
     * Native Google Sign-In and call `signInWithCredential(auth, GoogleAuthProvider.credential(idToken))`.
     */
    @SuppressLint("JavascriptInterface")
    fun attachToWebView(webView: WebView, scope: CoroutineScope) {
        webView.addJavascriptInterface(
            object {
                @JavascriptInterface
                fun signIn(webClientId: String, requestId: String) {
                    scope.launch(Dispatchers.Main) {
                        val safeReqId = JSONObject.quote(requestId)
                        signInAndGetIdToken(webClientId)
                            .onSuccess { idToken ->
                                auth?.let { firebaseAuth ->
                                    runCatching {
                                        val cred = GoogleAuthProvider.getCredential(idToken, null)
                                        firebaseAuth.signInWithCredential(cred).await()
                                    }
                                }
                                val payload = JSONObject().apply {
                                    put("idToken", idToken)
                                }.toString()
                                webView.evaluateJavascript(
                                    "window.__nuggetNativeAuthCallbacks && window.__nuggetNativeAuthCallbacks[$safeReqId] && window.__nuggetNativeAuthCallbacks[$safeReqId].resolve($payload);",
                                    null
                                )
                            }
                            .onFailure { err ->
                                val errName = err.javaClass.simpleName
                                val errDetail = err.message ?: "Google Sign-In cancelled"
                                val errMsg = JSONObject.quote("$errName: $errDetail")
                                webView.evaluateJavascript(
                                    "window.__nuggetNativeAuthCallbacks && window.__nuggetNativeAuthCallbacks[$safeReqId] && window.__nuggetNativeAuthCallbacks[$safeReqId].reject(new Error($errMsg));",
                                    null
                                )
                            }
                    }
                }

                @JavascriptInterface
                fun signOut() {
                    scope.launch(Dispatchers.Main) {
                        this@AuthManager.signOut()
                    }
                }

                @JavascriptInterface
                fun signOutAsync(requestId: String) {
                    scope.launch(Dispatchers.Main) {
                        val safeReqId = JSONObject.quote(requestId)
                        runCatching {
                            this@AuthManager.signOut()
                        }.onSuccess {
                            webView.evaluateJavascript(
                                "window.__nuggetNativeAuthCallbacks && window.__nuggetNativeAuthCallbacks[$safeReqId] && window.__nuggetNativeAuthCallbacks[$safeReqId].resolve({});",
                                null
                            )
                        }.onFailure { err ->
                            val errMsg = JSONObject.quote(err.message ?: "Native signOut failed")
                            webView.evaluateJavascript(
                                "window.__nuggetNativeAuthCallbacks && window.__nuggetNativeAuthCallbacks[$safeReqId] && window.__nuggetNativeAuthCallbacks[$safeReqId].reject(new Error($errMsg));",
                                null
                            )
                        }
                    }
                }
            },
            JS_BRIDGE_NAME
        )
    }
}
