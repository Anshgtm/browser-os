# Strata Battery Bridge

The Web Battery API is missing or restricted in some browsers. This extension asks a small Windows native host for battery state and makes it available to Strata at `localhost:3000`.

## Install for Chromium browsers

1. Open `brave://extensions` (or `chrome://extensions` / `edge://extensions`) and enable **Developer mode**.
2. Choose **Load unpacked** and select this `battery-bridge` folder. Its stable ID is `ndbkegkoljihchcgeabkjcggjpcoefga`.
3. In PowerShell, from this folder, run:

   ```powershell
   .\install-native-host.ps1
   ```

4. Restart the browser and reload Strata.

The installer registers the host for Chrome, Brave, and Edge for the current Windows user. Python 3 must be installed and available as `python`.

## Firefox

The same extension manifest includes Firefox's background-script form. Load it temporarily from `about:debugging` → **This Firefox** → **Load Temporary Add-on**, then register the native host with:

```powershell
.\install-native-host.ps1 -IncludeFirefox
```

Firefox permits the stable extension ID in the manifest. The native host only returns Windows battery percentage and charging state. It does not access page contents or send data over the network.

Safari is not covered by this Windows extension package. Safari Web Extensions require a separately packaged Safari app and native host integration.
