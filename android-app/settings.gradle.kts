// Googles Spiegel von Maven Central zuerst: Maven Central bremst GitHub-Rechner manchmal aus (429)
pluginManagement {
    repositories { google(); maven("https://maven-central.storage-download.googleapis.com/maven2/"); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories { google(); maven("https://maven-central.storage-download.googleapis.com/maven2/"); mavenCentral() }
}
rootProject.name = "Lumen"
include(":app")
// Kleine App nur für die Prüfung im Emulator: zeigt Bilder, die Lumen erkennen oder in Ruhe lassen muss. Kommt nie heraus.
if (!providers.gradleProperty("play").isPresent) include(":pruefapp")
