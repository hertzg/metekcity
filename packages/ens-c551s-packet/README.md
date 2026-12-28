# Etekcity Choice ENS-C551S weight notifications

The [Etekcity Choice Smart Nutrition Scale (ENS-C551S-SUS)](https://etekcity.com/products/ens-c551s-sus-choice-smart-nutrition-scale)
tested on macOS (hardware `1.0.00`, software `R0010V1003`) advertised as
**Etekcity Nutrition Scale** and connected without pairing. Subscribe to characteristic `0xFFF1` under service `0xFFF0`.
The scale emitted weight notifications without a write to `0xFFF2`.

`parseGramMeasurement` accepts a single notification as a `DataView`. It returns
`{ grams, settled }` for recognized gram frames, or `undefined` for other frames.
Live display readings confirmed settled 0 g, 34 g, and 84 g. Other unit modes and
automatic reconnection have not been verified.

| Zero-based byte | Meaning |
| --- | --- |
| 0 | Frame marker `0xA5` |
| 3–4 | Length after the six-byte header, little endian |
| 5 | Checksum byte. The sum of all frame bytes modulo 256 is `0xFF`. |
| 6–9 | Measurement marker `01 83 A1 00` |
| 10 | Sign, with zero indicating positive |
| 11–12 | Magnitude in tenths of a gram, little endian |
| 13 | Unit. `0x02` is grams. |
| 15 | `0x01` indicates a settled reading. |

The [Luminary protocol notes](https://www.nickgregorich.com/posts/liberating-ble-data/#decoding-the-measurements)
helped identify the sign, magnitude, and settled fields. The ENS-C551S frame
captured here is 16 bytes, and the field offsets differ after the magnitude.
