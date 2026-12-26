package com.nugget.chat

import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer

/**
 * Instant ExoPlayer wrapper for chatroom music:
 * Plays any selected MediaStore content:// URI or audio URL immediately
 * without waiting for full playlist loading or whole-file decode.
 */
class NativeExoAudioPlayer(
    private val context: Context
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private var player: ExoPlayer? = null
    private var attachedWebView: WebView? = null
    private var currentTrackId: String = ""
    private var currentVolume: Float = 0.8f
    private var isLoopEnabled: Boolean = false

    private val progressRunnable = object : Runnable {
        override fun run() {
            val exo = player ?: return
            if (exo.isPlaying) {
                emitState(ended = false)
                mainHandler.postDelayed(this, 400L)
            }
        }
    }

    fun attachWebView(webView: WebView) {
        attachedWebView = webView
    }

    private fun ensurePlayer(): ExoPlayer {
        player?.let { return it }
        val attrs = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val exo = ExoPlayer.Builder(context.applicationContext)
            .setAudioAttributes(attrs, true)
            .setHandleAudioBecomingNoisy(true)
            .build()

        exo.repeatMode = if (isLoopEnabled) Player.REPEAT_MODE_ONE else Player.REPEAT_MODE_OFF
        exo.volume = currentVolume
        exo.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) {
                when (playbackState) {
                    Player.STATE_READY -> emitState(ended = false)
                    Player.STATE_ENDED -> {
                        mainHandler.removeCallbacks(progressRunnable)
                        emitState(ended = true)
                    }
                    else -> Unit
                }
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                mainHandler.removeCallbacks(progressRunnable)
                emitState(ended = false)
                if (isPlaying) {
                    mainHandler.postDelayed(progressRunnable, 400L)
                }
            }
        })
        player = exo
        return exo
    }

    fun play(trackId: String, mediaUri: String, loop: Boolean, volume: Float) {
        mainHandler.post {
            try {
                currentTrackId = trackId
                isLoopEnabled = loop
                currentVolume = volume.coerceIn(0f, 1f)

                val exo = ensurePlayer()
                exo.repeatMode = if (loop) Player.REPEAT_MODE_ONE else Player.REPEAT_MODE_OFF
                exo.volume = currentVolume

                val parsedUri = Uri.parse(mediaUri)
                exo.setMediaItem(MediaItem.fromUri(parsedUri))
                exo.prepare()
                exo.playWhenReady = true
                emitState(ended = false)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    fun pause() {
        mainHandler.post {
            player?.pause()
            emitState(ended = false)
        }
    }

    fun resume() {
        mainHandler.post {
            player?.play()
            emitState(ended = false)
        }
    }

    fun stop() {
        mainHandler.post {
            mainHandler.removeCallbacks(progressRunnable)
            player?.let { exo ->
                exo.stop()
                exo.clearMediaItems()
            }
            emitState(ended = false, forceStopped = true)
        }
    }

    fun seekTo(positionMs: Long) {
        mainHandler.post {
            player?.let { exo ->
                val safePos = positionMs.coerceAtLeast(0L)
                exo.seekTo(safePos)
                emitState(ended = false)
            }
        }
    }

    fun setVolume(volume: Float) {
        mainHandler.post {
            currentVolume = volume.coerceIn(0f, 1f)
            player?.volume = currentVolume
        }
    }

    fun setLoop(loop: Boolean) {
        mainHandler.post {
            isLoopEnabled = loop
            player?.repeatMode = if (loop) Player.REPEAT_MODE_ONE else Player.REPEAT_MODE_OFF
        }
    }

    private fun emitState(ended: Boolean, forceStopped: Boolean = false) {
        val exo = player
        val isPlaying = !forceStopped && (exo?.isPlaying == true)
        val posSec = if (forceStopped || exo == null) 0.0 else (exo.currentPosition.coerceAtLeast(0L) / 1000.0)
        val rawDur = exo?.duration ?: C.TIME_UNSET
        val durSec = if (rawDur != C.TIME_UNSET && rawDur > 0L) rawDur / 1000.0 else 0.0
        val escapedTrackId = currentTrackId.replace("\\", "\\\\").replace("'", "\\'")
        val js =
            "try { window.dispatchEvent(new CustomEvent('android-exoplayer-state', { detail: { trackId: '$escapedTrackId', isPlaying: $isPlaying, positionSec: $posSec, durationSec: $durSec, ended: $ended } })); } catch(e){}"
        attachedWebView?.evaluateJavascript(js, null)
    }

    fun release() {
        mainHandler.post {
            mainHandler.removeCallbacks(progressRunnable)
            player?.release()
            player = null
        }
    }
}
