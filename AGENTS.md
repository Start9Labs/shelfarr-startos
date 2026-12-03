# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

- Never change `sharedVolumePath`: qBittorrent and the \*arr packages mount each volume at the same path, and Shelfarr imports by the path they record.
- Never prune `sharedVolumeNames` or read it in `main` with `.const()`: the rename rewrite needs every former name, and `main` writes it on each start.
