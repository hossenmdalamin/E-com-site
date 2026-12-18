package com.parts.market.data

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.lifecycle.ViewModel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

data class User(
    val id: String,
    val email: String,
    val role: String? = null
)

interface AuthRepository {
    suspend fun login(email: String, password: String): Result<User>
    suspend fun logout(): Result<Unit>
    val isLoggedIn: Flow<Boolean>
    val currentUser: Flow<User?>
}

// Supabase Auth endpoints (simplified for scaffold)
private const val AUTH_SIGN_IN = "/auth/v1/token?grant_type=password"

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
    override val isLoggedIn: Flow<Boolean> = _isLoggedIn

    private val _currentUser = MutableStateFlow<User?>(null)
    override val currentUser: Flow<User?> = _currentUser

    init {
        loadSession()
    }

    private suspend fun loadSession() {
        try {
            val prefs = preferences.data.first()
            val accessToken = prefs[ACCESS_TOKEN_KEY]
            val email = prefs[USER_EMAIL_KEY]
            val userId = prefs[USER_ID_KEY]
            if (accessToken != null && email != null && userId != null) {
                _isLoggedIn.value = true
                _currentUser.value = User(id = userId, email = email, role = null)
            }
        } catch (e: Exception) {
            // No session yet
        }
    }

    override suspend fun login(email: String, password: String): Result<User> {
        return try {
            val requestBody = mapOf(
                "email" to email,
                "password" to password
            )
            val responseText = client.post<String>(baseUrl + AUTH_SIGN_IN) {
                header("apikey", anonKey)
                header("Content-Type", "application/json")
                contentType(io.ktor.http.ContentType.Application.Json)
                body = requestBody
            }

            // Extract access_token, refresh_token, user id/email from JSON response
            val accessToken = extractStringField(responseText, "access_token")
            val refreshToken = extractStringField(responseText, "refresh_token")
            val userId = extractUserField(responseText, "id")
            val userEmail = extractUserField(responseText, "email")

            if (accessToken != null && userId != null && userEmail != null) {
                // Persist session
                preferences.edit {
                    it[ACCESS_TOKEN_KEY] = accessToken
                    it[REFRESH_TOKEN_KEY] = refreshToken ?: ""
                    it[USER_EMAIL_KEY] = userEmail
                    it[USER_ID_KEY] = userId
                }
                _isLoggedIn.value = true
                _currentUser.value = User(id = userId, email = userEmail)
                Result.success(User(id = userId, email = userEmail))
            } else {
                Result.failure(IllegalStateException("Invalid login response"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    override suspend fun logout(): Result<Unit> {
        return try {
            preferences.edit {
                remove(ACCESS_TOKEN_KEY)
                remove(REFRESH_TOKEN_KEY)
                remove(USER_EMAIL_KEY)
                remove(USER_ID_KEY)
            }
            _isLoggedIn.value = false
            _currentUser.value = null
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun extractStringField(json: String, key: String): String? {
        val regex = Regex("\"$key\"\\s*:\\s*\"([^\"]*)\"")
        return regex.find(json)?.groupValues?.get(1)
    }

    private fun extractUserField(json: String, key: String): String? {
        // Extract from the "user" object in the response
        val userStart = json.indexOf("\"user\"")
        if (userStart >= 0) {
            val userObj = json.substring(userStart)
            val regex = Regex("\"$key\"\\s*:\\s*\"([^\"]*)\"")
            return regex.find(userObj)?.groupValues?.get(1)
        }
        return null
    }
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