package com.nugget.chat

import android.Manifest
import android.content.ContentResolver
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.database.Cursor
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.provider.Settings
import android.util.Size
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.util.Locale
import java.util.concurrent.Executors

/**
 * Native Android MediaStore Audio Bridge:
 * 1. Scans Phone Storage -> MediaStore.Audio.Media.EXTERNAL_CONTENT_URI for all MP3s & music tracks.
 * 2. Registers ContentObserver to auto-detect newly added/deleted MP3s in real-time.
 * 3. Intercepts https://nugget-mediastore.local/__mediastore_audio/<id> in WebViewClient so
 *    Web Audio API (fetch + decodeAudioData) and <audio> can stream Phone Storage MP3s with zero CORS blocks.
 */
class MediaStoreAudioBridge(
    private val activity: ComponentActivity
) {
    companion object {
        const val MEDIASTORE_HOST = "nugget-mediastore.local"
        const val MEDIASTORE_PATH_PREFIX = "/__mediastore_audio/"
        const val MEDIASTORE_FILE_PREFIX = "/__mediastore_file"
        const val MEDIASTORE_ALBUMART_PREFIX = "/__mediastore_albumart/"
        const val MEDIASTORE_SONG_COVER_PREFIX = "/__mediastore_cover/"
        private const val PREFS_NAME = "nugget_mediastore_prefs"
        private const val KEY_MEDIASTORE_VERSION = "mediastore_version"
        private val SUPPORTED_AUDIO_EXTENSIONS = setOf("mp3", "m4a", "aac", "wav", "flac", "ogg", "opus")
    }

    private var permissionLauncher: ActivityResultLauncher<String>? = null
    private var pendingPermissionCallback: ((Boolean) -> Unit)? = null
    private var attachedWebView: WebView? = null
    private var audioContentObserver: ContentObserver? = null
    private val songDao by lazy { SongCacheDatabase.getInstance(activity).songDao() }
    private val mediaPrefs by lazy {
        activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }
    private val bgExecutor = Executors.newSingleThreadExecutor()
    private val exoPlayer = NativeExoAudioPlayer(activity)
    @Volatile
    private var isSyncingInBackground = false

    init {
        permissionLauncher = activity.registerForActivityResult(
            ActivityResultContracts.RequestPermission()
        ) { granted ->
            val cb = pendingPermissionCallback
            pendingPermissionCallback = null
            cb?.invoke(granted)
            notifyPermissionResult(granted)
            if (granted) {
                notifyMediaStoreChanged()
            }
        }
    }

    private fun getRequiredAudioPermission(): String {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            Manifest.permission.READ_MEDIA_AUDIO
        } else {
            Manifest.permission.READ_EXTERNAL_STORAGE
        }
    }

    @JavascriptInterface
    fun hasAudioPermission(): Boolean {
        val perm = getRequiredAudioPermission()
        return ContextCompat.checkSelfPermission(activity, perm) == PackageManager.PERMISSION_GRANTED
    }

    @JavascriptInterface
    fun requestAudioPermission(): Boolean {
        if (hasAudioPermission()) return true
        val perm = getRequiredAudioPermission()
        activity.runOnUiThread {
            permissionLauncher?.launch(perm)
        }
        return false
    }

    @JavascriptInterface
    fun requestReadMediaAudioPermission(): Boolean {
        return requestAudioPermission()
    }

    @JavascriptInterface
    fun shouldShowPermissionRationale(): Boolean {
        val perm = getRequiredAudioPermission()
        return ActivityCompat.shouldShowRequestPermissionRationale(activity, perm)
    }

    @JavascriptInterface
    fun openAppSettings() {
        activity.runOnUiThread {
            try {
                val intent = Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.fromParts("package", activity.packageName, null)
                ).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                activity.startActivity(intent)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
    }

    @JavascriptInterface
    fun openLarkPlayer(): Boolean {
        activity.runOnUiThread {
            try {
                val pkg = "com.lark.player"
                val launchIntent = activity.packageManager.getLaunchIntentForPackage(pkg)
                if (launchIntent != null) {
                    launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    activity.startActivity(launchIntent)
                } else {
                    try {
                        val marketIntent = Intent(
                            Intent.ACTION_VIEW,
                            Uri.parse("market://details?id=$pkg")
                        ).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        activity.startActivity(marketIntent)
                    } catch (_: Exception) {
                        val webIntent = Intent(
                            Intent.ACTION_VIEW,
                            Uri.parse("https://play.google.com/store/apps/details?id=$pkg")
                        ).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        activity.startActivity(webIntent)
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
        return true
    }

    fun registerObserver() {
        if (audioContentObserver != null) return
        try {
            audioContentObserver = object : ContentObserver(Handler(Looper.getMainLooper())) {
                override fun onChange(selfChange: Boolean) {
                    super.onChange(selfChange)
                    notifyMediaStoreChanged()
                }
            }
            activity.contentResolver.registerContentObserver(
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                true,
                audioContentObserver!!
            )
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    fun unregisterObserver() {
        try {
            audioContentObserver?.let {
                activity.contentResolver.unregisterContentObserver(it)
                audioContentObserver = null
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun notifyPermissionResult(granted: Boolean) {
        activity.runOnUiThread {
            attachedWebView?.evaluateJavascript(
                "try { window.dispatchEvent(new CustomEvent('android-audio-permission-result', { detail: { granted: $granted } })); } catch(e){}",
                null
            )
        }
    }

    fun notifyMediaStoreChanged() {
        activity.runOnUiThread {
            attachedWebView?.evaluateJavascript(
                "try { window.onAndroidMediaStoreChanged && window.onAndroidMediaStoreChanged(); window.dispatchEvent(new CustomEvent('android-mediastore-change')); } catch(e){}",
                null
            )
        }
    }

    private fun entityToJson(entity: CachedSongEntity): JSONObject {
        return JSONObject().apply {
            put("id", "android-${entity.id}")
            put("title", entity.title)
            put("artist", entity.artist)
            put("data", entity.data)
            put("path", entity.path)
            put("uri", entity.uri)
            put("url", entity.url)
            put("isMp3", entity.isMp3)
            put("dateAdded", entity.dateAdded)
            put("isMusic", entity.isMusic)
        }
    }

    /**
     * 0.1 sec me: Purani Cached List dikh jaye (Room DB se)
     */
    @JavascriptInterface
    fun getCachedSongs(page: Int, limit: Int): String {
        val safePage = if (page <= 0) 1 else page
        val safeLimit = if (limit <= 0) 50 else limit.coerceAtMost(200)
        val safeOffset = (safePage - 1) * safeLimit
        val jsonArray = JSONArray()
        return try {
            val total = songDao.getCount()
            val cached = songDao.getSongsPaged(safeLimit, safeOffset)
            for (entity in cached) {
                jsonArray.put(entityToJson(entity))
            }
            val hasMore = (safeOffset + cached.size) < total
            JSONObject().apply {
                put("songs", jsonArray)
                put("total", total)
                put("hasMore", hasMore)
                put("fromCache", true)
            }.toString()
        } catch (e: Exception) {
            e.printStackTrace()
            JSONObject().apply {
                put("songs", jsonArray)
                put("total", 0)
                put("hasMore", false)
                put("fromCache", true)
            }.toString()
        }
    }

    private fun getMediaStoreVersionString(): String {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                MediaStore.getVersion(activity)
            } else {
                "legacy-${songDao.getCount()}"
            }
        } catch (_: Exception) {
            ""
        }
    }

    /**
     * Agar MediaStore version same hai, to naya scan karna hi nahi hai
     */
    @JavascriptInterface
    fun getVersion(): String {
        val version = getMediaStoreVersionString()
        return JSONObject().apply {
            put("version", version)
        }.toString()
    }

    /**
     * SQLite LIMIT + OFFSET paging directly on MediaStore (no Cover queried here)
     */
    @JavascriptInterface
    fun getSongsPaged(limit: Int, offset: Int): String {
        val safeLimit = if (limit <= 0) 50 else limit.coerceAtMost(200)
        val safeOffset = if (offset < 0) 0 else offset
        val songs = JSONArray()
        if (!hasAudioPermission()) {
            return JSONObject().apply {
                put("songs", songs)
                put("hasMore", false)
            }.toString()
        }

        val cacheBatch = ArrayList<CachedSongEntity>()
        try {
            val cr = activity.contentResolver
            val audioUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
            } else {
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
            }
            // Sirf zaroori cheez maang rahe hain - Cover yaha nahi maang rahe
            val projection = arrayOf(
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.DATA,
                MediaStore.Audio.Media.ALBUM_ID,
                MediaStore.Audio.Media.DATE_ADDED
            )
            val selection =
                "${MediaStore.Audio.Media.DURATION} > 10000 AND ${MediaStore.Audio.Media.IS_MUSIC} != 0"

            val cursor: Cursor? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try {
                    val queryArgs = Bundle().apply {
                        putString(ContentResolver.QUERY_ARG_SQL_SELECTION, selection)
                        putStringArray(
                            ContentResolver.QUERY_ARG_SORT_COLUMNS,
                            arrayOf(MediaStore.Audio.Media.TITLE)
                        )
                        putInt(
                            ContentResolver.QUERY_ARG_SORT_DIRECTION,
                            ContentResolver.QUERY_SORT_DIRECTION_ASCENDING
                        )
                        putInt(ContentResolver.QUERY_ARG_LIMIT, safeLimit)
                        putInt(ContentResolver.QUERY_ARG_OFFSET, safeOffset)
                    }
                    cr.query(audioUri, projection, queryArgs, null)
                } catch (_: Exception) {
                    null
                }
            } else {
                try {
                    cr.query(
                        audioUri,
                        projection,
                        selection,
                        null,
                        "${MediaStore.Audio.Media.TITLE} ASC LIMIT $safeLimit OFFSET $safeOffset"
                    )
                } catch (_: Exception) {
                    null
                }
            }

            cursor?.use { c ->
                while (c.moveToNext()) {
                    val idStr = c.getString(0) ?: continue
                    val idLong = idStr.toLongOrNull() ?: continue
                    if (idLong <= 0L) continue
                    val title = c.getString(1).orEmpty().ifBlank { "Track $idLong" }
                    val artist = c.getString(2).orEmpty()
                    val path = c.getString(3).orEmpty()
                    val albumId = c.getString(4).orEmpty()
                    val dateAdded = if (c.columnCount > 5 && !c.isNull(5)) c.getLong(5) else 0L

                    val contentUri = ContentUris.withAppendedId(audioUri, idLong).toString()
                    val webViewStreamUrl = "https://$MEDIASTORE_HOST$MEDIASTORE_PATH_PREFIX$idLong"
                    val isMp3File = path.lowercase(Locale.ROOT).endsWith(".mp3")

                    val s = JSONObject().apply {
                        put("id", "android-$idLong")
                        put("title", title)
                        put("artist", artist)
                        put("data", path)
                        put("path", path)
                        put("albumId", albumId)
                        put("uri", contentUri)
                        put("url", webViewStreamUrl)
                        put("isMp3", isMp3File)
                        put("dateAdded", dateAdded)
                        put("isMusic", 1)
                    }
                    songs.put(s)
                    cacheBatch.add(
                        CachedSongEntity(
                            id = idLong,
                            title = title,
                            artist = artist,
                            path = path,
                            data = path,
                            uri = contentUri,
                            url = webViewStreamUrl,
                            isMp3 = isMp3File,
                            dateAdded = dateAdded,
                            isMusic = 1
                        )
                    )
                }
            }
            if (cacheBatch.isNotEmpty()) {
                bgExecutor.execute {
                    try {
                        songDao.upsertAll(cacheBatch)
                    } catch (_: Exception) {}
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }

        return JSONObject().apply {
            put("songs", songs)
            put("hasMore", songs.length() == safeLimit)
            put("version", getMediaStoreVersionString())
        }.toString()
    }

    /**
     * Peeche se: MediaStore version check -> agar version same hai to scan skip, nahi to Room DB me add + notify UI
     */
    @JavascriptInterface
    fun syncMediaStoreInBackground() {
        if (!hasAudioPermission() || isSyncingInBackground) return
        isSyncingInBackground = true
        bgExecutor.execute {
            try {
                val currentVersion = getMediaStoreVersionString()
                val savedVersion = mediaPrefs.getString(KEY_MEDIASTORE_VERSION, null)
                if (currentVersion.isNotBlank() &&
                    savedVersion == currentVersion &&
                    songDao.getCount() > 0
                ) {
                    // Agar version same hai, to naya scan karna hi nahi hai
                    return@execute
                }

                val mediaStoreSongs = readAllMediaStoreSongsLean()
                val existingIds = songDao.getAllIds().toHashSet()
                val newEntities = ArrayList<CachedSongEntity>()
                val currentMediaIds = HashSet<Long>(mediaStoreSongs.size)

                for (entity in mediaStoreSongs) {
                    currentMediaIds.add(entity.id)
                    if (!existingIds.contains(entity.id)) {
                        newEntities.add(entity)
                    }
                }

                val deletedIds = existingIds.filter { !currentMediaIds.contains(it) }
                if (newEntities.isNotEmpty()) {
                    songDao.upsertAll(newEntities)
                }
                if (deletedIds.isNotEmpty()) {
                    songDao.deleteByIds(deletedIds)
                }
                if (currentVersion.isNotBlank()) {
                    mediaPrefs.edit().putString(KEY_MEDIASTORE_VERSION, currentVersion).apply()
                }

                if (newEntities.isNotEmpty() || deletedIds.isNotEmpty()) {
                    val addedCount = newEntities.size
                    val removedCount = deletedIds.size
                    activity.runOnUiThread {
                        attachedWebView?.evaluateJavascript(
                            "try { window.dispatchEvent(new CustomEvent('android-mediastore-sync', { detail: { addedCount: $addedCount, removedCount: $removedCount } })); window.onAndroidMediaStoreChanged && window.onAndroidMediaStoreChanged(); } catch(e){}",
                            null
                        )
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            } finally {
                isSyncingInBackground = false
            }
        }
    }

    /**
     * Scroll kare to: 50-50 gaane aate jayein (Room DB first, else SQLite LIMIT+OFFSET MediaStore)
     */
    @JavascriptInterface
    fun getSongs(page: Int, limit: Int): String {
        val safePage = if (page <= 0) 1 else page
        val safeLimit = if (limit <= 0) 50 else limit.coerceAtMost(200)
        val safeOffset = (safePage - 1) * safeLimit
        try {
            val cachedTotal = songDao.getCount()
            if (cachedTotal > 0) {
                if (safePage == 1) {
                    syncMediaStoreInBackground()
                }
                return getCachedSongs(safePage, safeLimit)
            }
        } catch (_: Exception) {}

        val pagedResult = getSongsPaged(safeLimit, safeOffset)
        try {
            val obj = JSONObject(pagedResult)
            val arr = obj.optJSONArray("songs")
            if (arr != null && arr.length() > 0) {
                if (safePage == 1) {
                    syncMediaStoreInBackground()
                }
                return pagedResult
            }
        } catch (_: Exception) {}

        val fresh = queryMusicFilesPaged(mp3Only = false, limit = safeLimit, offset = safeOffset, wrapObject = true)
        if (safePage == 1) {
            syncMediaStoreInBackground()
        }
        return fresh
    }

    @JavascriptInterface
    fun querySongsPage(limit: Int, offset: Int): String {
        val safeLimit = if (limit <= 0) 50 else limit.coerceAtMost(200)
        val safeOffset = if (offset < 0) 0 else offset
        try {
            if (songDao.getCount() > 0) {
                val safePage = (safeOffset / safeLimit) + 1
                return getCachedSongs(safePage, safeLimit)
            }
        } catch (_: Exception) {}
        return getSongsPaged(safeLimit, safeOffset)
    }

    @JavascriptInterface
    fun queryAllSongs(paramsJson: String?): String {
        var limit = 50
        var offset = 0
        if (!paramsJson.isNullOrBlank()) {
            try {
                val obj = JSONObject(paramsJson)
                if (obj.has("limit")) {
                    limit = obj.optInt("limit", 50).coerceIn(1, 500)
                }
                if (obj.has("offset")) {
                    offset = obj.optInt("offset", 0).coerceAtLeast(0)
                }
            } catch (_: Exception) {}
        }
        return queryMusicFilesPaged(mp3Only = false, limit = limit, offset = offset, wrapObject = false)
    }

    @JavascriptInterface
    fun queryAllMp3Songs(): String {
        return queryMusicFilesPaged(mp3Only = true, limit = 50, offset = 0, wrapObject = false)
    }

    @JavascriptInterface
    fun getMusicFiles(): String {
        return queryMusicFilesPaged(mp3Only = false, limit = 50, offset = 0, wrapObject = false)
    }

    @JavascriptInterface
    fun queryMusicFiles(): String {
        return queryMusicFilesPaged(mp3Only = false, limit = 50, offset = 0, wrapObject = false)
    }

    // Gaana dabate hi: ExoPlayer turant bajaye, poori list wait na kare
    @JavascriptInterface
    fun isExoPlayerAvailable(): Boolean = true

    @JavascriptInterface
    fun exoPlay(uriOrUrl: String, trackId: String?, loop: Boolean, volume: Float): Boolean {
        if (uriOrUrl.isBlank()) return false
        val resolvedUri = if (uriOrUrl.contains(MEDIASTORE_PATH_PREFIX)) {
            val rawId = uriOrUrl.substringAfter(MEDIASTORE_PATH_PREFIX).substringBefore("/").substringBefore("?").trim()
            val mediaId = rawId.toLongOrNull()
            if (mediaId != null && mediaId > 0L) {
                val baseUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
                } else {
                    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
                }
                ContentUris.withAppendedId(baseUri, mediaId).toString()
            } else {
                uriOrUrl
            }
        } else {
            uriOrUrl
        }
        exoPlayer.play(trackId.orEmpty(), resolvedUri, loop, volume)
        return true
    }

    @JavascriptInterface
    fun exoPause() {
        exoPlayer.pause()
    }

    @JavascriptInterface
    fun exoResume() {
        exoPlayer.resume()
    }

    @JavascriptInterface
    fun exoStop() {
        exoPlayer.stop()
    }

    @JavascriptInterface
    fun exoSeekTo(positionMs: Long) {
        exoPlayer.seekTo(positionMs)
    }

    @JavascriptInterface
    fun exoSetVolume(volume: Float) {
        exoPlayer.setVolume(volume)
    }

    @JavascriptInterface
    fun exoSetLoop(loop: Boolean) {
        exoPlayer.setLoop(loop)
    }

    private fun readAllMediaStoreSongsLean(): List<CachedSongEntity> {
        val list = ArrayList<CachedSongEntity>()
        if (!hasAudioPermission()) return list
        try {
            val uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
            } else {
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
            }
            val projection = arrayOf(
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.DATA,
                MediaStore.Audio.Media.DISPLAY_NAME,
                MediaStore.Audio.Media.DATE_ADDED,
                MediaStore.Audio.Media.IS_MUSIC
            )
            val sortOrder = "${MediaStore.Audio.Media.DATE_ADDED} DESC"
            val selection =
                "(${MediaStore.Audio.Media.IS_MUSIC} != 0 OR ${MediaStore.Audio.Media.MIME_TYPE} LIKE 'audio/%' OR LOWER(${MediaStore.Audio.Media.DISPLAY_NAME}) LIKE '%.mp3' OR LOWER(${MediaStore.Audio.Media.DISPLAY_NAME}) LIKE '%.m4a')"

            activity.contentResolver.query(uri, projection, selection, null, sortOrder)?.use { it ->
                val idCol = it.getColumnIndex(MediaStore.Audio.Media._ID)
                val titleCol = it.getColumnIndex(MediaStore.Audio.Media.TITLE)
                val artistCol = it.getColumnIndex(MediaStore.Audio.Media.ARTIST)
                val dataCol = it.getColumnIndex(MediaStore.Audio.Media.DATA)
                val displayNameCol = it.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME)
                val dateAddedCol = it.getColumnIndex(MediaStore.Audio.Media.DATE_ADDED)
                val isMusicCol = it.getColumnIndex(MediaStore.Audio.Media.IS_MUSIC)

                while (it.moveToNext()) {
                    val id = if (idCol >= 0) it.getLong(idCol) else 0L
                    if (id <= 0L) continue
                    val rawTitle = if (titleCol >= 0) it.getString(titleCol).orEmpty() else ""
                    val displayName = if (displayNameCol >= 0) it.getString(displayNameCol).orEmpty() else ""
                    val artist = if (artistCol >= 0) it.getString(artistCol).orEmpty() else ""
                    val data = if (dataCol >= 0) it.getString(dataCol).orEmpty() else ""
                    val dateAdded = if (dateAddedCol >= 0) it.getLong(dateAddedCol) else 0L
                    val isMusic = if (isMusicCol >= 0) it.getInt(isMusicCol) else 1

                    val lowerName = displayName.lowercase(Locale.ROOT)
                    val lowerPath = data.lowercase(Locale.ROOT)
                    if (lowerPath.contains("/ringtones/") ||
                        lowerPath.contains("/notifications/") ||
                        lowerPath.contains("/alarms/") ||
                        lowerPath.contains("/ui/")
                    ) continue

                    val isMp3File = lowerName.endsWith(".mp3") || lowerPath.endsWith(".mp3")
                    val resolvedPath = data.ifBlank { "/storage/emulated/0/Music/$displayName" }
                    val resolvedTitle = rawTitle.ifBlank {
                        displayName.replace(Regex("\\.[^/.]+$"), "").ifBlank { "Track $id" }
                    }
                    val contentUri = ContentUris.withAppendedId(uri, id).toString()
                    val webViewStreamUrl = "https://$MEDIASTORE_HOST$MEDIASTORE_PATH_PREFIX$id"

                    list.add(
                        CachedSongEntity(
                            id = id,
                            title = resolvedTitle,
                            artist = artist,
                            path = resolvedPath,
                            data = data,
                            uri = contentUri,
                            url = webViewStreamUrl,
                            isMp3 = isMp3File,
                            dateAdded = dateAdded,
                            isMusic = if (isMusic != 0 || isMp3File) 1 else 0
                        )
                    )
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
        return list
    }

    private fun queryMusicFilesPaged(
        mp3Only: Boolean,
        limit: Int,
        offset: Int,
        wrapObject: Boolean
    ): String {
        val jsonArray = JSONArray()
        var totalCount = 0
        var hasMore = false
        if (!hasAudioPermission()) {
            return if (wrapObject) {
                JSONObject().apply {
                    put("songs", jsonArray)
                    put("total", 0)
                    put("hasMore", false)
                }.toString()
            } else {
                jsonArray.toString()
            }
        }
        try {
            val uri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
            } else {
                MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
            }
            // Sirf zaroori cheez maang rahe hain - Cover aur Duration yaha nahi maang rahe
            val projection = arrayOf(
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.DATA,
                MediaStore.Audio.Media.DISPLAY_NAME,
                MediaStore.Audio.Media.DATE_ADDED,
                MediaStore.Audio.Media.IS_MUSIC
            )

            val primarySelection = if (mp3Only) {
                "(${MediaStore.Audio.Media.MIME_TYPE} IN ('audio/mpeg', 'audio/mp3', 'audio/x-mpeg') OR LOWER(${MediaStore.Audio.Media.DISPLAY_NAME}) LIKE '%.mp3')"
            } else {
                "(${MediaStore.Audio.Media.IS_MUSIC} != 0 AND (${MediaStore.Audio.Media.DURATION} > 10000 OR ${MediaStore.Audio.Media.DURATION} IS NULL))"
            }

            var usedSqlLimitOffset = false
            fun runCursor(selectionExpr: String?): android.database.Cursor? {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    try {
                        val queryArgs = Bundle().apply {
                            putInt(ContentResolver.QUERY_ARG_LIMIT, limit)
                            putInt(ContentResolver.QUERY_ARG_OFFSET, offset)
                            if (!selectionExpr.isNullOrBlank()) {
                                putString(ContentResolver.QUERY_ARG_SQL_SELECTION, selectionExpr)
                            }
                            putStringArray(
                                ContentResolver.QUERY_ARG_SORT_COLUMNS,
                                arrayOf(MediaStore.Audio.Media.DATE_ADDED)
                            )
                            putInt(
                                ContentResolver.QUERY_ARG_SORT_DIRECTION,
                                ContentResolver.QUERY_SORT_DIRECTION_DESCENDING
                            )
                        }
                        val c = activity.contentResolver.query(uri, projection, queryArgs, null)
                        if (c != null) {
                            usedSqlLimitOffset = true
                            return c
                        }
                    } catch (_: Exception) {
                        usedSqlLimitOffset = false
                    }
                }
                return try {
                    usedSqlLimitOffset = true
                    activity.contentResolver.query(
                        uri,
                        projection,
                        selectionExpr,
                        null,
                        "${MediaStore.Audio.Media.DATE_ADDED} DESC LIMIT $limit OFFSET $offset"
                    )
                } catch (_: Exception) {
                    usedSqlLimitOffset = false
                    try {
                        activity.contentResolver.query(
                            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                            projection,
                            selectionExpr,
                            null,
                            null
                        )
                    } catch (_: Exception) {
                        null
                    }
                }
            }

            var cursor = runCursor(primarySelection)
            if (cursor == null || (cursor.count == 0 && offset == 0)) {
                cursor?.close()
                cursor = runCursor("${MediaStore.Audio.Media.IS_MUSIC} != 0")
            }
            if (cursor == null || (cursor.count == 0 && offset == 0)) {
                cursor?.close()
                cursor = runCursor(null)
            }

            val seenPaths = HashSet<String>()
            val cacheBatch = ArrayList<CachedSongEntity>()

            cursor?.use {
                totalCount = it.count
                val idCol = it.getColumnIndex(MediaStore.Audio.Media._ID)
                val titleCol = it.getColumnIndex(MediaStore.Audio.Media.TITLE)
                val artistCol = it.getColumnIndex(MediaStore.Audio.Media.ARTIST)
                val dataCol = it.getColumnIndex(MediaStore.Audio.Media.DATA)
                val displayNameCol = it.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME)
                val dateAddedCol = it.getColumnIndex(MediaStore.Audio.Media.DATE_ADDED)
                val isMusicCol = it.getColumnIndex(MediaStore.Audio.Media.IS_MUSIC)

                if (!usedSqlLimitOffset && offset > 0) {
                    if (!it.moveToPosition(offset - 1)) {
                        return if (wrapObject) {
                            JSONObject().apply {
                                put("songs", jsonArray)
                                put("total", totalCount)
                                put("hasMore", false)
                            }.toString()
                        } else {
                            jsonArray.toString()
                        }
                    }
                }

                while (it.moveToNext()) {
                    if (!usedSqlLimitOffset && jsonArray.length() >= limit) {
                        hasMore = true
                        break
                    }

                    val id = if (idCol >= 0) it.getLong(idCol) else 0L
                    if (id <= 0L) continue

                    val rawTitle = if (titleCol >= 0) it.getString(titleCol).orEmpty() else ""
                    val displayName = if (displayNameCol >= 0) it.getString(displayNameCol).orEmpty() else ""
                    val artist = if (artistCol >= 0) it.getString(artistCol).orEmpty() else ""
                    val data = if (dataCol >= 0) it.getString(dataCol).orEmpty() else ""
                    val dateAdded = if (dateAddedCol >= 0) it.getLong(dateAddedCol) else 0L
                    val isMusic = if (isMusicCol >= 0) it.getInt(isMusicCol) else 1

                    val lowerName = displayName.lowercase(Locale.ROOT)
                    val lowerPath = data.lowercase(Locale.ROOT)
                    val isMp3File = lowerName.endsWith(".mp3") || lowerPath.endsWith(".mp3")

                    if (mp3Only && !isMp3File) continue

                    // Skip obvious system ringtone/alarm/notification folders
                    val isSystemAudioFolder = lowerPath.contains("/ringtones/") ||
                        lowerPath.contains("/notifications/") ||
                        lowerPath.contains("/alarms/") ||
                        lowerPath.contains("/ui/")
                    if (isSystemAudioFolder) continue

                    val resolvedPath = data.ifBlank { "/storage/emulated/0/Music/$displayName" }
                    if (data.isNotBlank()) {
                        seenPaths.add(data)
                    }

                    val resolvedTitle = rawTitle.ifBlank {
                        displayName.replace(Regex("\\.[^/.]+$"), "").ifBlank { "Track $id" }
                    }

                    // Content URI for reference + WebView-safe HTTPS URL intercepted by shouldInterceptRequest
                    val contentUri = ContentUris.withAppendedId(uri, id).toString()
                    val webViewStreamUrl = "https://$MEDIASTORE_HOST$MEDIASTORE_PATH_PREFIX$id"

                    val trackObj = JSONObject().apply {
                        put("id", "android-$id")
                        put("title", resolvedTitle)
                        put("artist", artist)
                        put("data", data)
                        put("path", resolvedPath)
                        put("uri", contentUri)
                        put("url", webViewStreamUrl)
                        put("isMp3", isMp3File)
                        put("dateAdded", dateAdded)
                        put("isMusic", if (isMusic != 0 || isMp3File) 1 else 0)
                    }
                    jsonArray.put(trackObj)
                    cacheBatch.add(
                        CachedSongEntity(
                            id = id,
                            title = resolvedTitle,
                            artist = artist,
                            path = resolvedPath,
                            data = data,
                            uri = contentUri,
                            url = webViewStreamUrl,
                            isMp3 = isMp3File,
                            dateAdded = dateAdded,
                            isMusic = if (isMusic != 0 || isMp3File) 1 else 0
                        )
                    )
                }
                if (usedSqlLimitOffset && jsonArray.length() >= limit) {
                    hasMore = true
                }
            }
            if (!mp3Only && cacheBatch.isNotEmpty()) {
                bgExecutor.execute {
                    try {
                        songDao.upsertAll(cacheBatch)
                    } catch (_: Exception) {}
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
        return if (wrapObject) {
            JSONObject().apply {
                put("songs", jsonArray)
                put("total", totalCount)
                put("hasMore", hasMore)
            }.toString()
        } else {
            jsonArray.toString()
        }
    }

    private fun scanStorageFoldersRecursively(
        dir: File,
        depth: Int,
        mp3Only: Boolean,
        seenPaths: MutableSet<String>,
        outArray: JSONArray
    ) {
        if (depth > 5) return
        val name = dir.name.lowercase(Locale.ROOT)
        if (name.startsWith(".") || name == "android" || name == "ringtones" ||
            name == "notifications" || name == "alarms" || name == "ui"
        ) {
            return
        }
        val children = dir.listFiles() ?: return
        for (child in children) {
            if (child.isDirectory) {
                scanStorageFoldersRecursively(child, depth + 1, mp3Only, seenPaths, outArray)
            } else if (child.isFile) {
                val ext = child.extension.lowercase(Locale.ROOT)
                if (ext !in SUPPORTED_AUDIO_EXTENSIONS) continue
                val isMp3 = ext == "mp3"
                if (mp3Only && !isMp3) continue
                val absPath = child.absolutePath
                if (!seenPaths.add(absPath)) continue
                if (child.length() < 16 * 1024L) continue // skip tiny <16KB clips

                val encodedPath = Uri.encode(absPath)
                val streamUrl = "https://$MEDIASTORE_HOST$MEDIASTORE_FILE_PREFIX?path=$encodedPath"
                val trackObj = JSONObject().apply {
                    put("id", "file-${absPath.hashCode()}")
                    put("title", child.nameWithoutExtension)
                    put("artist", "Unknown Artist")
                    put("album", dir.name.ifBlank { "Music" })
                    put("data", absPath)
                    put("path", absPath)
                    put("uri", Uri.fromFile(child).toString())
                    put("url", streamUrl)
                    put("mimeType", if (isMp3) "audio/mpeg" else "audio/$ext")
                    put("isMp3", isMp3)
                    put("size", child.length())
                    put("duration", 0L)
                    put("dateAdded", child.lastModified() / 1000L)
                    put("isMusic", 1)
                }
                outArray.put(trackObj)
            }
        }
    }

    /**
     * Intercepts https://nugget-mediastore.local/__mediastore_audio/<id>
     * and https://nugget-mediastore.local/__mediastore_file?path=...
     * inside WebViewClient so fetch() and <audio> stream Phone Storage MP3s directly.
     */
    fun interceptAudioRequest(request: WebResourceRequest?): WebResourceResponse? {
        val reqUrl: Uri = request?.url ?: return null
        val path = reqUrl.path ?: return null
        val isMediaStoreHost = reqUrl.host.equals(MEDIASTORE_HOST, ignoreCase = true)
        val isAudioEndpoint = path.startsWith(MEDIASTORE_PATH_PREFIX)
        val isFileEndpoint = path.startsWith(MEDIASTORE_FILE_PREFIX)
        val isAlbumArtEndpoint = path.startsWith(MEDIASTORE_ALBUMART_PREFIX)
        val isSongCoverEndpoint = path.startsWith(MEDIASTORE_SONG_COVER_PREFIX)
        if (!isMediaStoreHost && !isAudioEndpoint && !isFileEndpoint && !isAlbumArtEndpoint && !isSongCoverEndpoint) {
            return null
        }

        val corsHeaders = hashMapOf(
            "Access-Control-Allow-Origin" to "*",
            "Access-Control-Allow-Methods" to "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers" to "Range, Content-Type, Accept",
            "Accept-Ranges" to "bytes",
            "Cache-Control" to if (isAlbumArtEndpoint || isSongCoverEndpoint) "public, max-age=86400" else "no-store"
        )

        if (request.method.equals("OPTIONS", ignoreCase = true)) {
            return WebResourceResponse(
                "text/plain",
                "utf-8",
                204,
                "No Content",
                corsHeaders,
                ByteArrayInputStream(ByteArray(0))
            )
        }

        // Cover tab load karo jab gaana screen pe dikhe (lazy per-song lookup)
        if (isSongCoverEndpoint) {
            val rawSongId = path.substringAfter(MEDIASTORE_SONG_COVER_PREFIX).substringBefore("/").trim()
            val songId = rawSongId.toLongOrNull() ?: return null
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                try {
                    val audioBaseUri = MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
                    val songUri = ContentUris.withAppendedId(audioBaseUri, songId)
                    val bitmap = activity.contentResolver.loadThumbnail(songUri, Size(128, 128), null)
                    val baos = ByteArrayOutputStream()
                    bitmap.compress(Bitmap.CompressFormat.JPEG, 78, baos)
                    bitmap.recycle()
                    val bytes = baos.toByteArray()
                    corsHeaders["Content-Length"] = bytes.size.toString()
                    return WebResourceResponse(
                        "image/jpeg",
                        null,
                        200,
                        "OK",
                        corsHeaders,
                        ByteArrayInputStream(bytes)
                    )
                } catch (_: Exception) {
                    // Fallback below via single-row ALBUM_ID lookup
                }
            }
            var resolvedAlbumId = 0L
            try {
                val baseUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
                } else {
                    MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
                }
                activity.contentResolver.query(
                    baseUri,
                    arrayOf(MediaStore.Audio.Media.ALBUM_ID),
                    "${MediaStore.Audio.Media._ID} = ?",
                    arrayOf(songId.toString()),
                    null
                )?.use { c ->
                    if (c.moveToFirst()) {
                        resolvedAlbumId = c.getLong(0)
                    }
                }
            } catch (_: Exception) {}

            if (resolvedAlbumId > 0L) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    try {
                        val albumUri = ContentUris.withAppendedId(
                            MediaStore.Audio.Albums.EXTERNAL_CONTENT_URI,
                            resolvedAlbumId
                        )
                        val bitmap = activity.contentResolver.loadThumbnail(albumUri, Size(128, 128), null)
                        val baos = ByteArrayOutputStream()
                        bitmap.compress(Bitmap.CompressFormat.JPEG, 78, baos)
                        bitmap.recycle()
                        val bytes = baos.toByteArray()
                        corsHeaders["Content-Length"] = bytes.size.toString()
                        return WebResourceResponse(
                            "image/jpeg",
                            null,
                            200,
                            "OK",
                            corsHeaders,
                            ByteArrayInputStream(bytes)
                        )
                    } catch (_: Exception) {}
                }
                try {
                    val legacyArtUri = Uri.parse("content://media/external/audio/albumart/$resolvedAlbumId")
                    val artStream = activity.contentResolver.openInputStream(legacyArtUri)
                    if (artStream != null) {
                        return WebResourceResponse("image/jpeg", null, 200, "OK", corsHeaders, artStream)
                    }
                } catch (_: Exception) {}
            }

            return WebResourceResponse(
                "text/plain",
                "utf-8",
                404,
                "Not Found",
                corsHeaders,
                ByteArrayInputStream(ByteArray(0))
            )
        }

        if (isAlbumArtEndpoint) {
            val rawAlbumId = path.substringAfter(MEDIASTORE_ALBUMART_PREFIX).substringBefore("/").trim()
            val albumId = rawAlbumId.toLongOrNull() ?: return null
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                try {
                    val albumUri = ContentUris.withAppendedId(
                        MediaStore.Audio.Albums.EXTERNAL_CONTENT_URI,
                        albumId
                    )
                    val bitmap = activity.contentResolver.loadThumbnail(albumUri, Size(128, 128), null)
                    val baos = ByteArrayOutputStream()
                    bitmap.compress(Bitmap.CompressFormat.JPEG, 78, baos)
                    bitmap.recycle()
                    val bytes = baos.toByteArray()
                    corsHeaders["Content-Length"] = bytes.size.toString()
                    return WebResourceResponse(
                        "image/jpeg",
                        null,
                        200,
                        "OK",
                        corsHeaders,
                        ByteArrayInputStream(bytes)
                    )
                } catch (_: Exception) {
                    // Fallback below to legacy albumart content URI
                }
            }
            return try {
                val legacyArtUri = Uri.parse("content://media/external/audio/albumart/$albumId")
                val artStream = activity.contentResolver.openInputStream(legacyArtUri)
                if (artStream != null) {
                    WebResourceResponse(
                        "image/jpeg",
                        null,
                        200,
                        "OK",
                        corsHeaders,
                        artStream
                    )
                } else {
                    WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        404,
                        "Not Found",
                        corsHeaders,
                        ByteArrayInputStream(ByteArray(0))
                    )
                }
            } catch (_: Exception) {
                WebResourceResponse(
                    "text/plain",
                    "utf-8",
                    404,
                    "Not Found",
                    corsHeaders,
                    ByteArrayInputStream(ByteArray(0))
                )
            }
        }

        if (isFileEndpoint) {
            val filePath = reqUrl.getQueryParameter("path") ?: return null
            val targetFile = File(filePath)
            val ext = targetFile.extension.lowercase(Locale.ROOT)
            if (!targetFile.exists() || !targetFile.isFile || ext !in SUPPORTED_AUDIO_EXTENSIONS) {
                return null
            }
            return try {
                corsHeaders["Content-Length"] = targetFile.length().toString()
                val mimeType = if (ext == "mp3") "audio/mpeg" else "audio/$ext"
                WebResourceResponse(
                    mimeType,
                    null,
                    200,
                    "OK",
                    corsHeaders,
                    FileInputStream(targetFile)
                )
            } catch (e: Exception) {
                e.printStackTrace()
                null
            }
        }

        val rawId = path.substringAfter(MEDIASTORE_PATH_PREFIX).substringBefore("/").trim()
        val mediaId = rawId.toLongOrNull() ?: return null
        val baseUri = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL)
        } else {
            MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        }
        val contentUri = ContentUris.withAppendedId(baseUri, mediaId)

        return try {
            val mimeType = activity.contentResolver.getType(contentUri) ?: "audio/mpeg"
            try {
                activity.contentResolver.openAssetFileDescriptor(contentUri, "r")?.use { afd ->
                    if (afd.length > 0) {
                        corsHeaders["Content-Length"] = afd.length.toString()
                    }
                }
            } catch (_: Exception) {}
            val inputStream = activity.contentResolver.openInputStream(contentUri) ?: return null
            WebResourceResponse(
                mimeType,
                null,
                200,
                "OK",
                corsHeaders,
                inputStream
            )
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    fun attachToWebView(webView: WebView) {
        this.attachedWebView = webView
        exoPlayer.attachWebView(webView)
        webView.addJavascriptInterface(this, "AndroidMediaStore")
        webView.addJavascriptInterface(this, "Android")
        registerObserver()
    }

    fun releasePlayer() {
        exoPlayer.release()
    }
}
