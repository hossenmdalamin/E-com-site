# Parts Market Android APK

This directory currently contains a minimal, buildable Jetpack Compose Android shell.
It is intended to validate the Android toolchain and produce installable debug/release
APK artifacts through GitHub Actions.

The full native commerce experience (Supabase authentication, product browsing, cart,
checkout, order tracking, and admin tools) is **not implemented in this buildable shell**.
Those features must be added and tested in follow-up changes; this APK must not be
presented as a finished mobile storefront.

## Build

GitHub Actions builds both variants on pull requests targeting `main`, pushes to
`main`, and manual `workflow_dispatch` runs. It uses JDK 17, Gradle 8.2.1,
Android Gradle Plugin 8.2.0, and Kotlin 1.9.22.

The workflow uploads the debug and release APKs as the
`parts-market-android-apks` artifact. The release variant is signed with the
standard CI debug key for sideload testing only; it is not suitable for Play Store
publishing.
