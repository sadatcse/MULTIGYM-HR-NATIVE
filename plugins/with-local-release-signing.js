// Local release builds (build-android.bat / build-aab.bat) for Google Play.
//
// Expo's generated android/app/build.gradle signs "release" with the DEBUG
// key, and Play Console rejects anything signed in debug mode. This plugin,
// only for builds on this PC:
//  · signs release with the upload key named in keystore.properties (next to
//    package.json — never committed, see .gitignore), when that file exists;
//  · sets versionCode from RF_VERSION_CODE when the build script passes one
//    (every Play upload needs a higher number than the last).
// EAS cloud builds don't have keystore.properties or RF_VERSION_CODE, so they
// behave exactly as before (EAS signs with the key stored in your account).
const { withAppBuildGradle } = require("expo/config-plugins");

const MARK = "// rf-local-release-signing";

module.exports = function withLocalReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let g = cfg.modResults.contents;
    if (g.includes(MARK)) return cfg;

    // 1. read ../keystore.properties (project root) if it is there
    g = g.replace(
      /^android \{/m,
      `${MARK}
def rfKeystoreFile = rootProject.file("../keystore.properties")
def rfKeystore = new Properties()
if (rfKeystoreFile.exists()) { rfKeystoreFile.withInputStream { rfKeystore.load(it) } }
def rfHasUploadKey = rfKeystoreFile.exists() && rfKeystore['storeFile']

android {`
    );

    // 2. a "release" signing config next to "debug"
    g = g.replace(
      /signingConfigs \{\s*\n(\s*)debug \{/,
      (m, indent) =>
        `signingConfigs {
${indent}release {
${indent}    if (rfHasUploadKey) {
${indent}        storeFile rootProject.file("../" + rfKeystore['storeFile'])
${indent}        storePassword rfKeystore['storePassword']
${indent}        keyAlias rfKeystore['keyAlias']
${indent}        keyPassword rfKeystore['keyPassword']
${indent}    }
${indent}}
${indent}debug {`
    );

    // 3. the release build type uses it (debug key only when there is no upload key)
    // (anchored under buildTypes — signingConfigs above now has a "release {" too)
    g = g.replace(/(buildTypes \{[\s\S]*?release \{[\s\S]*?)signingConfig signingConfigs\.debug/, "$1signingConfig rfHasUploadKey ? signingConfigs.release : signingConfigs.debug");

    // 4. version code from the build script
    const vc = parseInt(process.env.RF_VERSION_CODE || "", 10);
    if (vc > 0) g = g.replace(/versionCode \d+/, `versionCode ${vc}`);

    cfg.modResults.contents = g;
    return cfg;
  });
};
