// build-aab.bat helper: turn credentials.json (downloaded from EAS with
// `eas credentials` → "Download credentials from EAS to credentials.json")
// into keystore.properties, which the local release build signs with
// (plugins/with-local-release-signing.js). Both files hold secrets and are
// git-ignored. Run from the app folder: node scripts/eas-credentials-to-keystore.js
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const src = path.join(root, "credentials.json");
const out = path.join(root, "keystore.properties");

const k = JSON.parse(fs.readFileSync(src, "utf8"))?.android?.keystore;
if (!k?.keystorePath || !k.keystorePassword || !k.keyAlias || !k.keyPassword) {
  console.error("[ERROR] credentials.json has no complete android.keystore (keystorePath, keystorePassword, keyAlias, keyPassword).");
  process.exit(1);
}
const store = String(k.keystorePath).replace(/\\/g, "/");
if (!fs.existsSync(path.join(root, store))) {
  console.error(`[ERROR] The key file ${store} named in credentials.json is not there.`);
  process.exit(1);
}
// .properties values: a backslash starts an escape, so double it
const esc = (v) => String(v).replace(/\\/g, "\\\\");
fs.writeFileSync(out, [`storeFile=${store}`, `storePassword=${esc(k.keystorePassword)}`, `keyAlias=${esc(k.keyAlias)}`, `keyPassword=${esc(k.keyPassword)}`].join("\n") + "\n");
console.log(`Made keystore.properties from credentials.json (key ${store}, alias ${k.keyAlias})`);
