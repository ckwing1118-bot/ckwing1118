const { generateId } = require('../utils/util');

const METER_TYPES = ['water', 'electric', 'gas'];
const RECORD_STATUS = { VERIFIED: 'verified', PENDING: 'pending' };

function createRecord({ meterType, sourceType, sourceFilePath }) {
  if (!METER_TYPES.includes(meterType)) {
    throw new Error(`Invalid meterType: ${meterType}`);
  }
  return {
    id: generateId(),
    meterId: '',
    meterType,
    reading: '',
    sourceType,
    sourceFilePath: sourceFilePath || '',
    keyFramePath: '',
    confidence: 0,
    location: '',
    remark: '',
    status: RECORD_STATUS.PENDING,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function validateRecord(record) {
  const errors = [];
  if (!record.meterId.trim()) errors.push('表具编号不能为空');
  if (!record.reading.trim()) errors.push('表具读数不能为空');
  if (!METER_TYPES.includes(record.meterType)) errors.push('无效的表具类型');
  return errors;
}

module.exports = {
  createRecord,
  validateRecord,
  METER_TYPES,
  RECORD_STATUS
};
