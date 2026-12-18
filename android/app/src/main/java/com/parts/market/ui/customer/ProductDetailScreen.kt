package com.parts.market.ui.customer

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.parts.market.R

@Composable
fun ProductDetailScreen(navController: androidx.navigation.NavController, productId: String) {
    Column(
        modifier = Modifier.fillMaxSize().padding(16.dp)
    ) {
        Text(text = stringResource(id = com.parts.market.R.string.product_name), style = MaterialTheme.typography.titleLarge)
        Text(text = "Product ID: $productId", style = MaterialTheme.typography.bodyMedium)
    }
}