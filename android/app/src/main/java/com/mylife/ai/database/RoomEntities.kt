package com.mylife.ai.database

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "tasks")
data class TaskEntity(
    @PrimaryKey val id: String,
    val title: String,
    val notes: String,
    val priority: String,
    val dueDate: String,
    val dueTime: String,
    val completed: Boolean,
    val createdAt: Long
)

@Entity(tableName = "reminders")
data class ReminderEntity(
    @PrimaryKey val id: String,
    val title: String,
    val scheduledAt: String,
    val recurring: String,
    val active: Boolean,
    val createdAt: Long
)

@Entity(tableName = "memories")
data class MemoryEntity(
    @PrimaryKey val id: String,
    val category: String,
    val title: String,
    val content: String,
    val source: String,
    val updatedAt: Long
)

@Entity(tableName = "knowledge_docs")
data class KnowledgeDocumentEntity(
    @PrimaryKey val id: String,
    val title: String,
    val category: String,
    val fileType: String,
    val chunkCount: Int,
    val sizeBytes: Int,
    val createdAt: Long
)

@Entity(tableName = "knowledge_chunks")
data class KnowledgeChunkEntity(
    @PrimaryKey val id: String,
    val docId: String,
    val docTitle: String,
    val category: String,
    val content: String,
    val chunkIndex: Int
)

@Entity(tableName = "fitness_logs")
data class FitnessLogEntity(
    @PrimaryKey val id: String,
    val date: String,
    val steps: Int,
    val activityType: String,
    val durationMinutes: Int,
    val calories: Int,
    val notes: String,
    val createdAt: Long
)

@Entity(tableName = "transactions")
data class TransactionEntity(
    @PrimaryKey val id: String,
    val type: String,
    val amount: Double,
    val category: String,
    val description: String,
    val date: String,
    val createdAt: Long
)

@Entity(tableName = "budgets")
data class BudgetRuleEntity(
    @PrimaryKey val category: String,
    val monthlyLimit: Double
)

@Entity(tableName = "study_subjects")
data class StudySubjectEntity(
    @PrimaryKey val id: String,
    val name: String,
    val targetHours: Int
)

@Entity(tableName = "study_sessions")
data class StudySessionEntity(
    @PrimaryKey val id: String,
    val subjectId: String,
    val subjectName: String,
    val durationMinutes: Int,
    val topic: String,
    val date: String,
    val createdAt: Long
)

@Entity(tableName = "chat_messages")
data class ChatMessageEntity(
    @PrimaryKey val id: String,
    val role: String,
    val content: String,
    val citationsSummary: String,
    val actionsSummary: String,
    val isError: Boolean,
    val timestamp: Long
)

@Dao
interface MyLifeDao {
    @Query("SELECT * FROM tasks ORDER BY createdAt DESC")
    fun observeTasks(): Flow<List<TaskEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTask(task: TaskEntity)

    @Query("DELETE FROM tasks WHERE id = :id")
    suspend fun deleteTaskById(id: String)

    @Query("SELECT * FROM reminders ORDER BY createdAt DESC")
    fun observeReminders(): Flow<List<ReminderEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertReminder(reminder: ReminderEntity)

    @Query("DELETE FROM reminders WHERE id = :id")
    suspend fun deleteReminderById(id: String)

    @Query("SELECT * FROM memories ORDER BY updatedAt DESC")
    fun observeMemories(): Flow<List<MemoryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMemory(memory: MemoryEntity)

    @Query("DELETE FROM memories WHERE id = :id")
    suspend fun deleteMemoryById(id: String)

    @Query("SELECT * FROM knowledge_docs ORDER BY createdAt DESC")
    fun observeKnowledgeDocs(): Flow<List<KnowledgeDocumentEntity>>

    @Query("SELECT * FROM knowledge_chunks")
    fun observeKnowledgeChunks(): Flow<List<KnowledgeChunkEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertKnowledgeDoc(doc: KnowledgeDocumentEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertKnowledgeChunks(chunks: List<KnowledgeChunkEntity>)

    @Query("DELETE FROM knowledge_docs WHERE id = :docId")
    suspend fun deleteKnowledgeDoc(docId: String)

    @Query("DELETE FROM knowledge_chunks WHERE docId = :docId")
    suspend fun deleteKnowledgeChunks(docId: String)

    @Query("SELECT * FROM fitness_logs ORDER BY createdAt DESC")
    fun observeFitnessLogs(): Flow<List<FitnessLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertFitnessLog(log: FitnessLogEntity)

    @Query("DELETE FROM fitness_logs WHERE id = :id")
    suspend fun deleteFitnessLog(id: String)

    @Query("SELECT * FROM transactions ORDER BY createdAt DESC")
    fun observeTransactions(): Flow<List<TransactionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTransaction(tx: TransactionEntity)

    @Query("DELETE FROM transactions WHERE id = :id")
    suspend fun deleteTransaction(id: String)

    @Query("SELECT * FROM budgets")
    fun observeBudgets(): Flow<List<BudgetRuleEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBudget(rule: BudgetRuleEntity)

    @Query("SELECT * FROM study_subjects")
    fun observeStudySubjects(): Flow<List<StudySubjectEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertStudySubject(subject: StudySubjectEntity)

    @Query("SELECT * FROM study_sessions ORDER BY createdAt DESC")
    fun observeStudySessions(): Flow<List<StudySessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertStudySession(session: StudySessionEntity)

    @Query("DELETE FROM study_sessions WHERE id = :id")
    suspend fun deleteStudySession(id: String)

    @Query("SELECT * FROM chat_messages ORDER BY timestamp ASC")
    fun observeMessages(): Flow<List<ChatMessageEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMessage(msg: ChatMessageEntity)

    @Query("DELETE FROM chat_messages")
    suspend fun clearMessages()

    @Query("DELETE FROM tasks")
    suspend fun clearTasks()

    @Query("DELETE FROM reminders")
    suspend fun clearReminders()

    @Query("DELETE FROM memories")
    suspend fun clearMemories()

    @Query("DELETE FROM knowledge_docs")
    suspend fun clearKnowledgeDocs()

    @Query("DELETE FROM knowledge_chunks")
    suspend fun clearKnowledgeChunks()

    @Query("DELETE FROM fitness_logs")
    suspend fun clearFitnessLogs()

    @Query("DELETE FROM transactions")
    suspend fun clearTransactions()

    @Query("DELETE FROM study_subjects")
    suspend fun clearStudySubjects()

    @Query("DELETE FROM study_sessions")
    suspend fun clearStudySessions()

    @Query("DELETE FROM budgets")
    suspend fun clearBudgets()
}

@Database(
    entities = [
        TaskEntity::class,
        ReminderEntity::class,
        MemoryEntity::class,
        KnowledgeDocumentEntity::class,
        KnowledgeChunkEntity::class,
        FitnessLogEntity::class,
        TransactionEntity::class,
        BudgetRuleEntity::class,
        StudySubjectEntity::class,
        StudySessionEntity::class,
        ChatMessageEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class MyLifeDatabase : RoomDatabase() {
    abstract fun dao(): MyLifeDao

    companion object {
        @Volatile
        private var INSTANCE: MyLifeDatabase? = null

        fun getInstance(context: android.content.Context): MyLifeDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    MyLifeDatabase::class.java,
                    "mylife_ai.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
