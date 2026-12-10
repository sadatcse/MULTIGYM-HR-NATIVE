// Google Play: `android:screenOrientation="portrait"` makes Android imply a
// REQUIRED android.hardware.screen.portrait feature, which hides the app from
// tablets, Chromebooks/desktop and Android XR ("Required hardware feature
// declarations are restricting your app's availability"). The app still opens
// in portrait — this only tells Play the feature is optional.
const { withAndroidManifest } = require("expo/config-plugins");

const OPTIONAL = ["android.hardware.screen.portrait", "android.hardware.screen.landscape"];

module.exports = function withOptionalScreenFeatures(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$["xmlns:tools"] = manifest.$["xmlns:tools"] || "http://schemas.android.com/tools";
    const list = (manifest["uses-feature"] = manifest["uses-feature"] || []);
    for (const name of OPTIONAL) {
      const hit = list.find((f) => f.$?.["android:name"] === name);
      if (hit) {
        hit.$["android:required"] = "false";
        hit.$["tools:replace"] = "android:required";
      } else {
        list.push({ $: { "android:name": name, "android:required": "false", "tools:replace": "android:required" } });
      }
    }
    return cfg;
  });
};
