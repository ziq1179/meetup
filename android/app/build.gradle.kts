import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Signing secrets live in android/keystore.properties (git-ignored) or environment
// variables, never in this file.
val keystoreProps = Properties().apply {
    val f = rootProject.file("android/keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun secret(key: String, env: String): String? =
    keystoreProps.getProperty(key) ?: System.getenv(env)

android {
    namespace = "com.streamspace.meetup"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.streamspace.meetup"
        minSdk = 24
        targetSdk = 34
        versionCode = 2
        versionName = "1.1"
    }

    signingConfigs {
        create("meetup") {
            val path = secret("storeFile", "MEETUP_STORE_FILE")
            if (path != null) {
                storeFile = rootProject.file(path)
                storePassword = secret("storePassword", "MEETUP_STORE_PASSWORD")
                keyAlias = secret("keyAlias", "MEETUP_KEY_ALIAS")
                keyPassword = secret("keyPassword", "MEETUP_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            val cfg = signingConfigs.getByName("meetup")
            if (cfg.storeFile != null) signingConfig = cfg
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Intentionally minimal: framework + WebView only, no external libraries.
}
