plugins {
    id("com.android.application")
}

android {
    namespace = "app.zakapp.android"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.zakapp.android"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "2.0.0-v1"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
