const storage = require('../../services/storage');
const { formatDate, meterTypeLabel, meterTypeIcon } = require('../../utils/util');

Page({
  data: {
    record: null,
    recordId: '',
    editing: false,
    meterTypeLabel: '',
    meterTypeIcon: '',
    editCache: {}
  },

  onLoad(options) {
    const recordId = options.id;
    const editing = options.editing === '1';
    this.setData({ recordId, editing });
    this.loadRecord();
  },

  loadRecord() {
    const record = storage.getRecord(this.data.recordId);
    if (!record) {
      wx.showToast({ title: '记录不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({
      record,
      meterTypeLabel: meterTypeLabel(record.meterType),
      meterTypeIcon: meterTypeIcon(record.meterType),
      editCache: { ...record }
    });
  },

  onFieldChange(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    const editCache = { ...this.data.editCache, [field]: value };
    this.setData({ editCache });
  },

  startEdit() {
    this.setData({
      editing: true,
      editCache: { ...this.data.record }
    });
  },

  saveEdit() {
    const editCache = this.data.editCache;
    if (!editCache.meterId.trim()) {
      wx.showToast({ title: '表具编号不能为空', icon: 'none' });
      return;
    }

    storage.saveRecord(editCache);
    this.setData({
      record: editCache,
      editing: false
    });
    wx.showToast({ title: '保存成功', icon: 'success' });
  },

  cancelEdit() {
    this.setData({
      editing: false,
      editCache: { ...this.data.record }
    });
  },

  verifyRecord() {
    const record = this.data.record;
    record.status = record.status === 'verified' ? 'pending' : 'verified';
    storage.saveRecord(record);
    this.setData({ record });
    wx.showToast({
      title: record.status === 'verified' ? '已核验' : '已取消核验',
      icon: 'success'
    });
  },

  shareRecord() {
    const record = this.data.record;
    wx.setStorageSync('share_record', record);

    wx.navigateTo({
      url: `/pages/share/share?id=${record.id}`
    });
  },

  deleteRecord() {
    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，确认删除？',
      success: (res) => {
        if (res.confirm) {
          storage.deleteRecord(this.data.recordId);
          wx.showToast({ title: '已删除', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 1500);
        }
      }
    });
  },

  previewImage() {
    if (this.data.record.keyFramePath) {
      wx.previewImage({
        urls: [this.data.record.keyFramePath]
      });
    }
  },

  onShareAppMessage() {
    const record = this.data.record;
    if (!record) return {};
    const type = { water: '水表', electric: '电表', gas: '燃气表' }[record.meterType] || record.meterType;
    return {
      title: `📊 ${type} 读数: ${record.reading || '未识别'} — 抄表助手`,
      path: `/pages/record-detail/record-detail?id=${record.id}`
    };
  }
});
