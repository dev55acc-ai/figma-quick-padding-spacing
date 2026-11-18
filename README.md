# Padding & Spacing — free Figma plugin by Nimos

Select any number of auto-layout frames, components, or instances, enter one padding value and one gap, and normalize all of them in one click. It sets `paddingLeft/Right/Top/Bottom` and `itemSpacing` (`counterAxisSpacing` on wrap layouts). Frames that are not auto-layout are reported and left untouched.

Free. Deterministic. No AI, no accounts, no network access (`allowedDomains: ["none"]`).

## Install

1. Download `quick-padding-spacing-v1.0.0.zip` from this repository's [v1.0.0 release](../../releases/tag/v1.0.0).
2. Unzip it somewhere permanent.
3. In Figma desktop, open **Plugins → Development → Import plugin from manifest…** and select `manifest.json` from the unzipped folder.
4. Select auto-layout frames on the canvas, run **Plugins → Development → Padding & Spacing**, set padding and gap, then press **Apply**.

The plugin UI is the demonstration: mixed 4/12/24 px padding and 8/14/22 px gaps become one value on every selected frame. No hero imagery is used.

## Support

Email `laa@inbox.davidandrewfurniture.com` with the plugin name in the subject.

## Verify locally

```
node --test tests/*.cjs
```

19 deterministic tests cover the Figma node logic and the full UI ↔ plugin-thread message protocol (ready, selection summary, apply round trip, blank-gap behaviour, input rejection, close, selection changes, manifest targets).

## Files

- `quick-padding-spacing/manifest.json` — plugin manifest (`main.js`, `ui/index.html`, no network)
- `quick-padding-spacing/main.js` — plugin thread
- `quick-padding-spacing/index.html` — UI thread
- `download/quick-padding-spacing-v1.0.0.zip` — exact shipped bundle, sha256 `d269f987829061460be270ebb078511bf7df4e529454d46492b84cdaf27d9486`
- `landing.html` — marketing page (before/after shown in the canvas)

Figma Community listing: not submitted yet (requires a Figma account). This repository is the free direct-download channel.
