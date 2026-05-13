function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
}

function formatDate(timestamp) {
  const d = new Date(timestamp);
  const Y = d.getFullYear();
  const M = String(d.getMonth() + 1).padStart(2, '0');
  const D = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${Y}-${M}-${D} ${h}:${m}`;
}

function formatDateShort(timestamp) {
  const d = new Date(timestamp);
  const M = String(d.getMonth() + 1).padStart(2, '0');
  const D = String(d.getDate()).padStart(2, '0');
  return `${M}-${D}`;
}

function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function meterTypeLabel(type) {
  const map = { water: '水表', electric: '电表', gas: '燃气表' };
  return map[type] || type;
}

function meterTypeIcon(type) {
  const map = { water: '💧', electric: '⚡', gas: '🔥' };
  return map[type] || '📋';
}

module.exports = {
  generateId,
  formatDate,
  formatDateShort,
  debounce,
  meterTypeLabel,
  meterTypeIcon
};
