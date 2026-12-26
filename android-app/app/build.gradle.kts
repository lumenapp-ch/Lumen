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

// Fassung für Google Play (gradle bundleRelease -Pplay): ohne eigene Updates und ohne Löschschutz, siehe src/play.
// Google verlangt dort Android 16 (API 36) als Ziel. Die Fassung von der Website bleibt, wie sie ist.
val play = hasProperty("play")

val signierung = Properties().apply {
    val f = rootProject.file("signierung.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "ch.lumenapp.lumen"
    compileSdk = if (play) 36 else 35
    ndkVersion = "27.2.12479018"

    defaultConfig {
        applicationId = "ch.lumenapp.lumen"
        minSdk = 29
        targetSdk = if (play) 36 else 35
        versionCode = code
        versionName = macVersion
        buildConfigField("boolean", "PLAY", play.toString())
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

    // Was die beiden Fassungen unterscheidet. «debug» und «release» sind je nach -Pplay die Test-App und die Ausgabe
    sourceSets {
        getByName("main") {
            java.srcDir(if (play) "src/play/java" else "src/apk/java")
            if (!play) assets.srcDir("src/apk/assets") // Bilderkennung (modell/umwandeln.py)
        }
        for (t in listOf("debug", "release")) getByName(t) {
            manifest.srcFile(if (play) "src/play/AndroidManifest.xml" else "src/apk/AndroidManifest.xml")
            if (play) res.srcDir("src/play/res")
        }
    }

    externalNativeBuild { cmake { path = file("src/main/cpp/CMakeLists.txt") } }

    packaging {
        jniLibs { useLegacyPackaging = true }
    }
    androidResources {
        // Bilder, Schriften und Seiten nicht nochmals packen
        noCompress += listOf("jpg", "jpeg", "png", "webp", "woff2", "ogg", "mp4", "pdf", "tflite")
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
    if (!play) implementation("org.tensorflow:tensorflow-lite:2.16.1") // prüft Bilder in anderen Apps (Bildwaechter.kt)
}
