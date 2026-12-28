export const scaleUnits = {
  oz: [0, 0],
  lbOz: [1, 0],
  g: [2, 0],
  mlWater: [3, 1],
  mlMilk: [3, 2],
  flOzWater: [4, 1],
  flOzMilk: [4, 2],
} as const;

export type ScaleCommand =
  | { kind: 'autoOff'; seconds: number }
  | { kind: 'unitVisibility'; mask: number }
  | { kind: 'activeUnit'; unit: keyof typeof scaleUnits }
  | { kind: 'tare' };

const byteSum = (data: DataView): number => {
  let sum = 0;
  for (let offset = 0; offset < data.byteLength; offset++) {
    sum += data.getUint8(offset);
  }
  return sum & 0xff;
};

const checkedInteger = (value: number, min: number, max: number): number => {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`Expected an integer between ${min} and ${max}`);
  }
  return value;
};

function commandPayload(command: ScaleCommand): readonly number[] {
  switch (command.kind) {
    case 'autoOff': {
      const seconds = checkedInteger(command.seconds, 30, 300);
      return [1, 4, 0xa1, 0, seconds & 0xff, seconds >> 8];
    }
    case 'unitVisibility':
      return [1, 2, 0x41, 0, checkedInteger(command.mask, 1, 0x7f), 0];
    case 'activeUnit':
      return [1, 0x80, 0xa1, 0, ...scaleUnits[command.unit]];
    case 'tare':
      return [1, 0x85, 0xa1, 0];
  }
}

/** Build a value for a write-without-response to characteristic 0xFFF2. */
export const encodeScaleCommand = (command: ScaleCommand, sequence: number) => {
  const payload = commandPayload(command);
  const bytes = Uint8Array.from([
    0xa5,
    0x22,
    checkedInteger(sequence, 0, 0xff),
    payload.length,
    0,
    0,
    ...payload,
  ]);
  const view = new DataView(bytes.buffer);
  bytes[5] = 0xff - byteSum(view);
  return { bytes, marker: view.getUint32(6) };
};

/** Decode the sequence and command marker in an application acknowledgment. */
export const parseScaleAcknowledgment = (data: DataView) => {
  if (
    data.byteLength !== 10 ||
    data.getUint8(0) !== 0xa5 ||
    data.getUint8(1) !== 0x12 ||
    data.getUint16(3, true) !== 4 ||
    byteSum(data) !== 0xff
  ) {
    return undefined;
  }
  return { sequence: data.getUint8(2), marker: data.getUint32(6) };
};
