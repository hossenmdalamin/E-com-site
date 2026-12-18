package com.parts.market.navigation

import androidx.navigation.NavController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import com.parts.market.ui.customer.HomeScreen
import com.parts.market.ui.customer.ProductListScreen
import com.parts.market.ui.customer.CartScreen
import com.parts.market.ui.customer.OrdersScreen
import com.parts.market.ui.customer.ProfileScreen
import com.parts.market.ui.admin.AdminDashboardScreen
import com.parts.market.ui.admin.ProductManagementScreen
import com.parts.market.ui.admin.BikeFilterScreen
import com.parts.market.ui.admin.OrderManagementScreen

@Composable
fun PartsMarketScaffold(
    navController: androidx.navigation.NavController,
    content: @Composable () -> Unit,
) {
    NavHost(
        navController = navController,
        startDestination = "home",
    ) {
        composable("home") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { HomeScreen(navController) } }
        }
        composable("products") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { ProductListScreen(navController) } }
        }
        composable("product-detail/{id}") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { ProductDetailScreen(navController, getString("id") ?: "") } }
        }
        composable("cart") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { CartScreen(navController) } }
        }
        composable("orders") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { OrdersScreen(navController) } }
        }
        composable("profile") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { ProfileScreen(navController) } }
        }
        composable("admin-dashboard") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { AdminDashboardScreen(navController) } }
        }
        composable("product-management") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { ProductManagementScreen(navController) } }
        }
        composable("bike-filter") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { BikeFilterScreen(navController) } }
        }
        composable("order-management") {
            MaterialTheme.materialTheme { Surface(modifier = Modifier.fillMaxSize()) { OrderManagementScreen(navController) } }
        }
    }
}