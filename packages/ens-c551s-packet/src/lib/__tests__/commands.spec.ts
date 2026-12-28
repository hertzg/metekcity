import { encodeScaleCommand, parseScaleAcknowledgment, ScaleCommand } from '..';

const view = (hex: string): DataView => {
  const bytes = Buffer.from(hex, 'hex');
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
};

const captures: Array<[ScaleCommand, number, string, string]> = [
  [
    { kind: 'autoOff', seconds: 30 },
    7,
    'a522070600670104a1001e00',
    'a512070400970104a100',
  ],
  [
    { kind: 'autoOff', seconds: 300 },
    9,
    'a522090600560104a1002c01',
    'a512090400950104a100',
  ],
  [
    { kind: 'unitVisibility', mask: 63 },
    14,
    'a5220e0600a1010241003f00',
    'a5120e0400f201024100',
  ],
  [
    { kind: 'activeUnit', unit: 'mlWater' },
    3,
    'a522030600090180a1000301',
    'a5120304001f0180a100',
  ],
  [
    { kind: 'activeUnit', unit: 'oz' },
    4,
    'a5220406000c0180a1000000',
    'a5120404001e0180a100',
  ],
  [{ kind: 'tare' }, 5, 'a522050400080185a100', 'a512050400180185a100'],
];

describe('ENS-C551S write commands', () => {
  it.each(captures)(
    'matches captured write %j',
    (command, sequence, sent, reply) => {
      const { bytes, marker } = encodeScaleCommand(command, sequence);
      expect(Buffer.from(bytes).toString('hex')).toBe(sent);
      expect(parseScaleAcknowledgment(view(reply))).toEqual({
        sequence,
        marker,
      });
    }
  );

  it('rejects malformed replies and out-of-range command values', () => {
    expect(
      parseScaleAcknowledgment(view('a512050400190185a100'))
    ).toBeUndefined();
    expect(
      parseScaleAcknowledgment(view('a512050400180185a1'))
    ).toBeUndefined();
    expect(() =>
      encodeScaleCommand({ kind: 'autoOff', seconds: 301 }, 0)
    ).toThrow(RangeError);
    expect(() =>
      encodeScaleCommand({ kind: 'unitVisibility', mask: 128 }, 0)
    ).toThrow(RangeError);
    expect(() => encodeScaleCommand({ kind: 'tare' }, 256)).toThrow(RangeError);
  });
});
