package com.parts.market.data

import androidx.datastore.preferences.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import androidx.lifecycle.ViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

// Supabase Auth endpoints
private const val AUTH_SIGN_IN = "/auth/v1/token?grant_type=password"
private const val AUTH_SIGN_UP = "/auth/v1/signup"
private const val AUTH_REFRESH = "/auth/v1/token?grant_type=refresh_token"

data class AuthTokens(
    val accessToken: String,
    val refreshToken: String,
    val expiresIn: Long,
    val tokenType: String = "bearer"
)

data class User(
    val id: String,
    val email: String,
    val role: String? = null
)

interface AuthRepository {
    suspend fun login(email: String, password: String): Result<User>
    suspend fun logout(): Result<Unit>
    val isLoggedIn: kotlinx.coroutines.flow.Flow<Boolean>
    val currentUser: kotlinx.coroutines.flow.Flow<User?>
}

// Extension for edit on DataStore<Preferences>
fun Preferences.update(data: (Preferences) -> Preferences): Preferences {
    return data(this)
}

class SupabaseAuthRepository(
    private val client: io.ktor.client.HttpClient,
    private val baseUrl: String,
    private val anonKey: String,
    private val preferences: DataStore<Preferences>
) : AuthRepository {

    private val ACCESS_TOKEN_KEY = stringPreferencesKey("access_token")
    private val REFRESH_TOKEN_KEY = stringPreferencesKey("refresh_token")
    private val USER_EMAIL_KEY = stringPreferencesKey("user_email")
    private val USER_ID_KEY = stringPreferencesKey("user_id")
    private val IS_ADMIN_KEY = stringPreferencesKey("is_admin")

    private val _isLoggedIn = MutableStateFlow(false)
    override val isLoggedIn: kotlinx.coroutines.flow.Flow<Boolean> = _isLoggedIn

    private val _currentUser = MutableStateFlow<User?>(null)
    override val currentUser: kotlinx.coroutines.flow.Flow<User?> = _currentUser

    init {
        loadSession()
    }

    private fun loadSession() {
        // Load persisted session
        kotlinx.coroutines.runBlocking {
            preferences.data.firstOrNull()
                ?.let { prefs ->
                    val accessToken = prefs[ACCESS_TOKEN_KEY]
                    val email = prefs[USER_EMAIL_KEY]
                    val userId = prefs[USER_ID_KEY]
                    val isAdmin = prefs[IS_ADMIN_KEY] ?: false

                    if (accessToken != null && email != null && userId != null) {
                        _isLoggedIn.value = true
                        _currentUser.value = User(id = userId, email = email, role = if (isAdmin) "admin" else "user")
                    }
                }
        }
    }

    override suspend fun login(email: String, password: String): Result<User> {
        return try {
            val response = client.post<Any> {
                url("$baseUrl$AUTH_SIGN_IN")
                header("apikey", anonKey)
                header("Content-Type", "application/json")
                contentType(io.ktor.http.ContentType.Application.Json)
                body = mapOf(
                    "email" to email,
                    "password" to password
                )
            }

            // Parse response for tokens and user
            val text = response.toString()
            val accessToken = extractString(text, "access_token") ?: ""
            val refreshToken = extractString(text, "refresh_token") ?: ""
            val userJson = extractJsonObject(text, "user")
            val userId = userJson?.get("id")?.let { extractString(it.toString(), it.toString()) } ?: ""
            val userEmail = userJson?.get("email")?.let { extractString(it.toString(), it.toString()) } ?: ""
            val isAdmin = userJson?.get("app_metadata")?.let { extractString(it.toString(), "admin") } == "admin"

            if (accessToken.isNotEmpty() && userId.isNotEmpty()) {
                // Persist session
                preferences.edit { it[ACCESS_TOKEN_KEY] = accessToken; it[REFRESH_TOKEN_KEY] = refreshToken; it[USER_EMAIL_KEY] = userEmail; it[USER_ID_KEY] = userId; it[IS_ADMIN_KEY] = isAdmin }
                _isLoggedIn.value = true
                val user = User(id = userId, email = userEmail, role = if (isAdmin) "admin" else "user")
                _currentUser.value = user
                Result.success(user)
            } else {
                Result.failure(IllegalStateException("Invalid response"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun logout(): Result<Unit> {
        return try {
            preferences.edit {
                it.remove(ACCESS_TOKEN_KEY)
                it.remove(REFRESH_TOKEN_KEY)
                it.remove(USER_EMAIL_KEY)
                it.remove(USER_ID_KEY)
                it.remove(IS_ADMIN_KEY)
            }
            _isLoggedIn.value = false
            _currentUser.value = null
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun extractString(json: String, key: String): String? {
        return regexExtract("\"$key\"\\s*:\\s*\"([^\"]*)\"").find(json)?.groupValues?.get(1)
    }

    private fun extractJsonObject(json: String, key: String): Map<String, String>? {
        return try {
            val start = json.indexOf("\"$key\"")
            if (start >= 0) {
                val objStart = json.indexOf("{", start)
                val objEnd = json.indexOf("}", objStart)
                if (objStart > 0 && objEnd > objStart) {
                    json.substring(objStart, objEnd + 1)
                } else null
            } else null
        } catch (e: Exception) {
            null
        }
    }

    private val regexExtract = Regex("\"([^\"]+)\"\\s*:\\s*\"([^\"]*)\"")
}

class AuthViewModel(
    private val authRepository: AuthRepository
) : ViewModel() {

    val isLoggedIn = authRepository.isLoggedIn
    val currentUser = authRepository.currentUser

    fun login(email: String, password: String) = kotlinx.coroutines.launch {
        authRepository.login(email, password)
    }

    fun logout() = kotlinx.coroutines.launch {
        authRepository.logout()
    }
}