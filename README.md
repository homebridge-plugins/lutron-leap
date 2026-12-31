<p align="center">
   <a href="https://github.com/homebridge-plugins/lutron-leap"><img alt="lutron-leap" src="https://raw.githubusercontent.com/homebridge-plugins/lutron-leap/latest/branding/Lutron-Leap.png" width="600px"></a>
</p>

# @homebridge-plugins/lutron-leap

The library that [Homebridge Lutron](https://github.com/homebridge-plugins/homebridge-lutron) uses to talk to Lutron bridges.

This is a copy of [lutron-leap](https://github.com/thenewwazoo/lutron-leap-js) by [Brandon Matthews (@thenewwazoo)](https://github.com/thenewwazoo), who did all the hard work. Do you want to use the library in your own project? Then use the original.

## Why there is a copy

The original uses old packages with known security problems. In this copy, `npm audit --omit=dev` finds none.

## What is in it

`lutron-leap` 3.6.2, from commit [`c09a415`](https://github.com/thenewwazoo/lutron-leap-js/commit/c09a4159fa6b4058debd428934e5c191b9599eee). The code in `src` is the same as the original, apart from the changes below.

## What we changed (30 December 2026)

- Newer versions of `ip-address` and `uuid`.
- The new `ip-address` is stricter when it looks for a bridge. It does not use an IPv4 address with extra zeros, such as `010.0.0.1`, or an IPv6 address that only works on one part of the network, such as `febf::1`.
- A bridge that gets no address from the router gives itself one, such as `169.254.10.20`. The library does not use that one any more. From [#39](https://github.com/thenewwazoo/lutron-leap-js/pull/39) by [Chris Leishman (@cleishm)](https://github.com/cleishm).
- A bridge is reported again when it gets a new address. The original only does that after a restart. From [#40](https://github.com/thenewwazoo/lutron-leap-js/pull/40), also by Chris Leishman.
- The code is built with a newer version of TypeScript.
- The tests of the original are in `test/original`, and run with Vitest and not with Jest. The other tests are new.

## Licence

[GPL-3.0](LICENSE), like the original.
