package com.nugget.chat

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase

@Entity(tableName = "cached_songs")
data class CachedSongEntity(
    @androidx.room.PrimaryKey val id: Long,
    val title: String,
    val artist: String,
    val path: String,
    val data: String,
    val uri: String,
    val url: String,
    val isMp3: Boolean,
    val dateAdded: Long,
    val isMusic: Int
)

@Dao
interface CachedSongDao {
    @Query("SELECT * FROM cached_songs ORDER BY dateAdded DESC LIMIT :limit OFFSET :offset")
    fun getSongsPaged(limit: Int, offset: Int): List<CachedSongEntity>

    @Query("SELECT COUNT(*) FROM cached_songs")
    fun getCount(): Int

    @Query("SELECT id FROM cached_songs")
    fun getAllIds(): List<Long>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    fun upsertAll(songs: List<CachedSongEntity>)

    @Query("DELETE FROM cached_songs WHERE id IN (:ids)")
    fun deleteByIds(ids: List<Long>)
}

@Database(
    entities = [CachedSongEntity::class],
    version = 1,
    exportSchema = false
)
abstract class SongCacheDatabase : RoomDatabase() {
    abstract fun songDao(): CachedSongDao

    companion object {
        @Volatile
        private var INSTANCE: SongCacheDatabase? = null

        fun getInstance(context: Context): SongCacheDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    SongCacheDatabase::class.java,
                    "nugget_song_cache.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
