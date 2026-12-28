import { parseGramMeasurement } from '..';

const packet = (hex: string) => {
  const bytes = Buffer.from(hex, 'hex');
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
};

describe('parseGramMeasurement', () => {
  it.each([
    ['a502080a001e0183a100000000020001', 0, true],
    ['a502250a00ad0183a100005401020000', 34, false],
    ['a502260a00ab0183a100005401020001', 34, true],
    ['a502320a00a90183a100004803020001', 84, true],
    ['a502900a000a0183a100018804020000', -116, false],
  ])('decodes captured frame %s', (hex, grams, settled) => {
    expect(parseGramMeasurement(packet(hex))).toEqual({ grams, settled });
  });

  it.each([
    'a502260a00ab0183a1000054010200', // Truncated.
    'a502260a00ab0183a100005401020000', // Bad checksum.
    'a502260a00aa0183a100005401030001', // Volume unit, valid checksum.
    'a522810b00a90187a10000d40300020001', // Luminary measurement.
  ])('skips unsupported or malformed frame %s', (hex) => {
    expect(parseGramMeasurement(packet(hex))).toBeUndefined();
  });
});
