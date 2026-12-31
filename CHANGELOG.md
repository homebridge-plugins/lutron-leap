# Change Log

All notable changes to `@homebridge-plugins/lutron-leap` will be documented in this file.

## v1.0.1 (Pending Release)

### Changed

- docs: add a logo to the readme
- chore(github): let Dependabot check for updates once a month, with small updates together
- refactor: make the ids of requests with node.js, without the uuid package
- chore(deps): update the node.js types to v26
- fix: check that the bridge is the one that was paired
- chore: leave the version script of the release out of the lint check
- ci: check that the changelog lists each commit, and use the lint rules of the plugins
- chore(deps): update typescript to v6, with the same built files as before
- chore: use the same scripts as the plugins
- chore(deps): dependency updates

## v1.0.0 (2026-12-30)

### Changed

- feat: copy lutron-leap 3.6.2, without packages that have known security problems
- fix: skip link-local and loopback ipv4 addresses when looking for a bridge (@cleishm)
- fix: report a bridge again when its address changes (@cleishm)
