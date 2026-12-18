package com.parts.market

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun Theme(
    content: @Composable () -> Unit,
) {
    val colorScheme = if (isSystemInDarkTheme()) darkColorScheme(
        primary = Color(0xFF18191B),
        secondary = Color(0xFFFF6B6B),
        background = Color(0xFF121212),
        surface = Color(0xFF18191B),
        onPrimary = Color(0xFFFFFFFF),
        onSecondary = Color(0xFF000000),
        onBackground = Color(0xFFE0E0E0),
        onSurface = Color(0xFFE0E0E0),
        error = Color(0xFFFF3D3D),
        onError = Color(0xFFFFFFFF),
        outline = Color(0xFFB0B0B0),
        surfaceVariant = Color(0xFF333333),
        inversePrimary = Color(0xFFFF6B6B),
        inverseSurface = Color(0xFFE0E0E0),
        inverseOnSurface = Color(0xFF18191B)
    ) else lightColorScheme(
        primary = Color(0xFF18191B),
        secondary = Color(0xFFFF6B6B),
        background = Color(0xFFFFFFFF),
        surface = Color(0xFFF5F5F5),
        onPrimary = Color(0xFFFFFFFF),
        onSecondary = Color(0xFF000000),
        onBackground = Color(0xFF18191B),
        onSurface = Color(0xFF18191B),
        error = Color(0xFFFF3D3D),
        onError = Color(0xFFFFFFFF),
        outline = Color(0xFFB0B0B0),
        surfaceVariant = Color(0xFFE0E0E0),
        inversePrimary = Color(0xFFFF6B6B),
        inverseSurface = Color(0xFFE0E0E0),
        inverseOnSurface = Color(0xFFFFFFFF)
    )

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}

object Typography {
    val headlineMedium = androidx.compose.material3.TextStyle(
        fontSize = 28.sp,
        fontWeight = androidx.compose.ui.text.font.FontWeight.Bold,
        fontFamily = androidx.compose.ui.text.font.FontFamily("Rajdhani")
    )
    val bodyMedium = androidx.compose.material3.TextStyle(
        fontSize = 14.sp,
        fontWeight = androidx.compose.ui.text.font.FontWeight.Normal,
        fontFamily = androidx.compose.ui.text.font.FontFamily("Hind Siliguri")
    )
}

@Composable
fun ThemeCardContent() {
    Card(
        modifier = Modifier.fillMaxSize(),
        colors = CardDefaults.cardColors(
            containerColor = if (isSystemInDarkTheme()) Color(0xFF333333) else Color(0xFFFFFFFF)
        )
    ) {
        Column(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = "Parts Market",
                style = MaterialTheme.typography.headlineMedium
            )
            Text(
                text = "Home",
                style = MaterialTheme.typography.bodyMedium
            )
        }
    }
}
