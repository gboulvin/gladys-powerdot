# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.0] - 2026-12-05

### Changed

- Declared for Portugal, Spain, Poland, France and Belgium only (`countries:
["PT", "ES", "PL", "FR", "BE"]`): the Gladys catalog of an instance located
  elsewhere no longer lists it in its browse views (the search still finds it).
  Requires Gladys 5.3.0 or later.

## [1.1.0] - 2026-12-04

### Added

- First version of the Powerdot integration: one device per followed charging station (free connectors, connectors in service), polled in the cloud.
- Scene triggers `station_available` and `station_full`, scene action `refresh_stations`, dashboard widget `stations_status`, and a `test_connection` configuration action.
- English, French, German and Spanish texts in the manifest and the documentation, and a drawn cover image.

### Removed

- The template demo devices, the Open-Meteo example driver and their manifest entries, tests and documentation.

### Changed

- Checked `@gladysassistant/integration-sdk`: 0.16.1 is already the latest version.

[Unreleased]: https://github.com/gboulvin/gladys-powerdot/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/gboulvin/gladys-powerdot/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-powerdot/releases/tag/v1.1.0
