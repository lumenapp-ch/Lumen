import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Version kommt aus mac-app/package.json (gleiche Nummer wie am Mac)
val macVersion: String = run {
    val f = rootProject.file("../mac-app/package.json")
    Regex("\"version\"\\s*:\\s*\"([^\"]+)\"").find(f.readText())?.groupValues?.get(1) ?: "0.0.0"
}
val teile = macVersion.split(".").map { it.toIntOrNull() ?: 0 }
// Baunummer wie lib/updater.js (lumenBuild oder aus der Version). Die 3 Millionen davor halten sie über den Nummern der ersten Test-Apps.
val bau: Int = run {
    val f = rootProject.file("../mac-app/package.json")
    Regex("\"lumenBuild\"\\s*:\\s*(\\d+)").find(f.readText())?.groupValues?.get(1)?.toInt()
        ?: (teile.getOrElse(0) { 0 } * 10000 + minOf(teile.getOrElse(1) { 0 }, 99) * 100 + minOf(teile.getOrElse(2) { 0 }, 99))
}
val code = 3000000 + bau + (findProperty("testPlus")?.toString()?.toInt() ?: 0) // testPlus: neuere Test-App, um das Update zu prüfen

val signierung = Properties().apply {
    val f = rootProject.file("signierung.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "ch.lumenapp.lumen"
    compileSdk = 35
    ndkVersion = "27.2.12479018"

    defaultConfig {
        applicationId = "ch.lumenapp.lumen"
        minSdk = 29
        targetSdk = 35
        versionCode = code
        versionName = macVersion
        ndk { abiFilters += (project.findProperty("abis") as String? ?: "arm64-v8a,x86_64").split(",") }
        externalNativeBuild { cmake { cppFlags += "-std=c++17"; arguments += "-DANDROID_STL=c++_shared" } }
    }

    signingConfigs {
        if (signierung.getProperty("storeFile") != null) {
            create("lumen") {
                storeFile = rootProject.file(signierung.getProperty("storeFile"))
                storePassword = signierung.getProperty("storePassword")
                keyAlias = signierung.getProperty("keyAlias")
                keyPassword = signierung.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("lumen") ?: signingConfigs.getByName("debug")
        }
        debug {
            signingConfig = signingConfigs.findByName("lumen") ?: signingConfigs.getByName("debug")
        }
    }

    externalNativeBuild { cmake { path = file("src/main/cpp/CMakeLists.txt") } }

    packaging {
        jniLibs { useLegacyPackaging = true }
    }
    androidResources {
        // Bilder, Schriften und Seiten nicht nochmals packen
        noCompress += listOf("jpg", "jpeg", "png", "webp", "woff2", "ogg", "mp4", "pdf")
        ignoreAssetsPattern = "!.svn:!.git:!.ds_store:!*.scc:!CVS:!thumbs.db:!picasa.ini:!*~"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { buildConfig = true }
    lint { abortOnError = false; checkReleaseBuilds = false }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.biometric:biometric:1.1.0")
}
