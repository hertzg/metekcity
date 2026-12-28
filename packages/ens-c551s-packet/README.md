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

## Observed setting commands

VeSync sent the following commands to characteristic `0xFFF2` on the
ENS-C551S-SUS with software revision `R0010V1003`. The frame layout is
`A5 22 <sequence> <payload length LE16> <checksum> <payload>`. The checksum
makes the sum of all frame bytes modulo 256 equal to `0xFF`. The scale sent an
application-level `A5 12` notification on `0xFFF1` with the matching sequence
and command marker after each of these writes.

| Action | Payload | Observed result |
| --- | --- | --- |
| Auto-off | `01 04 A1 00 <seconds LE16>` | VeSync writes for 30, 180, and 300 seconds were captured and acknowledged. |
| Unit visibility | `01 02 41 00 <mask LE16>` | Bits 0–6 represent oz, lb:oz, fl oz water, fl oz milk, g, mL water, and mL milk. |
| Active unit | `01 80 A1 00 <unit> <medium>` | All seven modes were acknowledged and followed by readings in the requested mode. |
| Tare | `01 85 A1 00` | The acknowledgement preceded a tare notification and a zero reading. |

`encodeScaleCommand(command, sequence)` returns the bytes and marker for a
write to `0xFFF2`. `parseScaleAcknowledgment(data)` returns the sequence and
marker from a valid reply. The Bluetooth client sends the bytes and matches
both values before treating a command as acknowledged.

Other notifications observed on `0xFFF1` include unit changes
(`01 82 A1 00`, followed by unit and medium) and tare applied
(`01 86 A1 00 01`, followed by a zero measurement). The same measurement frame
also reported values in all six non-gram display modes. Its magnitude is in
tenths for mL and hundredths for ounces, pounds and ounces (total ounces),
and fluid ounces. Medium codes `01` and `02` indicate water and milk.
No dedicated power-off command or notification has been verified.
