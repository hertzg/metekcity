export interface GramMeasurement {
  grams: number;
  settled: boolean;
}

const measurementFrameLength = 16;
const gramsUnit = 0x02;

/** Decode a gram measurement from a single ENS-C551S BLE notification. */
export const parseGramMeasurement = (
  data: DataView
): GramMeasurement | undefined => {
  if (
    data.byteLength !== measurementFrameLength ||
    data.getUint8(0) !== 0xa5 ||
    data.getUint16(3, true) !== measurementFrameLength - 6 ||
    data.getUint32(6) !== 0x0183a100 ||
    data.getUint8(13) !== gramsUnit
  ) {
    return undefined;
  }

  let sum = 0;
  for (let index = 0; index < data.byteLength; index++) {
    sum += data.getUint8(index);
  }
  if ((sum & 0xff) !== 0xff) {
    return undefined;
  }

  const magnitude = data.getUint16(11, true);
  const negative = data.getUint8(10) !== 0;
  return {
    grams: (negative && magnitude !== 0 ? -magnitude : magnitude) / 10,
    settled: data.getUint8(15) === 1,
  };
};

export * from './commands';
