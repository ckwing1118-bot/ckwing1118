const storage = require('../../services/storage');
const { formatDate, formatDateShort, meterTypeLabel } = require('../../utils/util');

Page({
  data: {
    records: [],
    stats: { total: 0, today: 0, verified: 0, pending: 0 }
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const records = storage.getAllRecords();
    const stats = storage.getStats();
    this.setData({ records, stats });
  },

  startCapture(e) {
    const meterType = e.currentTarget.dataset.type;
    if (meterType === 'image') {
      wx.navigateTo({ url: '/pages/capture/image/image' });
    } else {
      wx.navigateTo({
        url: `/pages/capture/video/video?type=${meterType}`
      });
    }
  },

  goToShare() {
    wx.navigateTo({ url: '/pages/share/share' });
  },

  viewRecord(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/record-detail/record-detail?id=${id}`
    });
  }
});
