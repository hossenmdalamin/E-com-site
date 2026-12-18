package com.parts.market.data

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.withContext
import kotlinx.coroutines.flow.withContext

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