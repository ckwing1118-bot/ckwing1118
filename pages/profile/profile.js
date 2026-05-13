const storage = require('../../services/storage');

Page({
  data: {
    stats: { total: 0, today: 0, verified: 0, pending: 0 }
  },

  onShow() {
    this.setData({ stats: storage.getStats() });
  },

  goToShare() {
    wx.navigateTo({ url: '/pages/share/share' });
  },

  clearAllData() {
    wx.showModal({
      title: '确认清空',
      content: '将删除所有抄表记录，此操作不可恢复',
      success: (res) => {
        if (res.confirm) {
          storage.clearAll();
          this.setData({ stats: storage.getStats() });
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  }
});
