# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-18

### Added

- First version of the Venta / Boneco / Stadler Form integration, created from the Gladys JavaScript template.
- Cloud connection (e-mail and password), with a "Test the connection" button.
- One device per humidifier or purifier: power, mode, fan speed, humidity, temperature and PM2.5 (purifiers).
- Scene triggers: water tank empty, filter to replace, device offline.
- Scene actions: turn a unit on or off, set the mode, refresh the units.
- Dashboard widget "Air units" with live humidity, unit status and a refresh button.
- Descriptions and texts in English, French, German and Spanish.
- SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The demo devices, the Open-Meteo weather example and their scene, widget and documentation entries.

[Unreleased]: https://github.com/gboulvin/gladys-venta-boneco-stadler-form/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-venta-boneco-stadler-form/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-venta-boneco-stadler-form/releases/tag/v1.1.0
