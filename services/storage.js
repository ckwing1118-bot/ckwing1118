const STORAGE_KEY = 'meter_records';

function getAllRecords() {
  try {
    return wx.getStorageSync(STORAGE_KEY) || [];
  } catch {
    return [];
  }
}

function getRecord(id) {
  const records = getAllRecords();
  return records.find(r => r.id === id) || null;
}

function saveRecord(record) {
  const records = getAllRecords();
  const idx = records.findIndex(r => r.id === record.id);
  record.updatedAt = Date.now();

  if (idx >= 0) {
    records[idx] = record;
  } else {
    records.unshift(record);
  }

  wx.setStorageSync(STORAGE_KEY, records);
  return record;
}

function deleteRecord(id) {
  const records = getAllRecords().filter(r => r.id !== id);
  wx.setStorageSync(STORAGE_KEY, records);
}

function batchSaveRecords(newRecords) {
  const records = getAllRecords();
  const all = [...newRecords, ...records];

  // dedup by id
  const seen = new Set();
  const deduped = [];
  for (const r of all) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      deduped.push(r);
    }
  }

  wx.setStorageSync(STORAGE_KEY, deduped);
  return deduped;
}

function clearAll() {
  wx.setStorageSync(STORAGE_KEY, []);
}

function getStats() {
  const records = getAllRecords();
  return {
    total: records.length,
    verified: records.filter(r => r.status === 'verified').length,
    pending: records.filter(r => r.status === 'pending').length,
    today: records.filter(r => {
      const today = new Date();
      const d = new Date(r.createdAt);
      return d.toDateString() === today.toDateString();
    }).length
  };
}

module.exports = {
  getAllRecords,
  getRecord,
  saveRecord,
  deleteRecord,
  batchSaveRecords,
  clearAll,
  getStats
};
