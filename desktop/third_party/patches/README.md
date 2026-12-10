## FluentUI downstream build patch

The upstream FluentUI submodule remains pinned to
`7e33a2f672d18239ef49ab960075b1137a1d18e7`. CMake applies
`FluentUI-build-portability.patch` to a separate copy under the build directory.
The upstream checkout and its Git reference remain unchanged.

- Static Qt QML builds name the same plugin target Qt previously selected by default.
- The QR and Micro QR error-correction bit encoding produces the same `0x02` and
  `0x03` values with integer expressions.
- The existing local string-allocation fallback no longer defines the CRT's
  public `strdup` symbol; native and fallback paths retain their ownership contract.

FluentUI's MIT license, bundled libqrencode's LGPL-2.1-or-later notices, and
`THIRD_PARTY_COPYRIGHT.txt` remain intact in the pinned sources. These local
changes have not been submitted upstream. Review the patch and regenerate
the input hashes when changing the vendor pin.
