const storage = require('../../services/storage');
const { formatDate, meterTypeLabel } = require('../../utils/util');

Page({
  data: {
    records: [],
    recordId: '',
    selectedIds: [],
    selectAll: false,
    exportJson: ''
  },

  onLoad(options) {
    if (options.id) {
      // 从单条记录进入
      this.setData({ recordId: options.id });
    }
    this.loadRecords();
  },

  loadRecords() {
    const records = storage.getAllRecords();
    this.setData({ records });
    if (this.data.recordId) {
      this.setData({
        selectedIds: [this.data.recordId],
        selectAll: false
      });
      this.updateExportJson();
    }
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    let selectedIds = [...this.data.selectedIds];
    const idx = selectedIds.indexOf(id);
    if (idx >= 0) {
      selectedIds.splice(idx, 1);
    } else {
      selectedIds.push(id);
    }
    this.setData({
      selectedIds,
      selectAll: selectedIds.length === this.data.records.length
    });
    this.updateExportJson();
  },

  toggleSelectAll() {
    if (this.data.selectAll) {
      this.setData({ selectedIds: [], selectAll: false });
    } else {
      this.setData({
        selectedIds: this.data.records.map(r => r.id),
        selectAll: true
      });
    }
    this.updateExportJson();
  },

  updateExportJson() {
    const selectedRecords = this.data.records.filter(
      r => this.data.selectedIds.includes(r.id)
    );

    const exportData = {
      version: '1.0',
      app: '抄表助手',
      exportTime: new Date().toISOString(),
      total: selectedRecords.length,
      records: selectedRecords.map(r => ({
        id: r.id,
        meterId: r.meterId,
        meterType: r.meterType,
        reading: r.reading,
        location: r.location,
        remark: r.remark,
        status: r.status,
        confidence: r.confidence,
        recordedAt: new Date(r.createdAt).toISOString()
      }))
    };

    this.setData({
      exportJson: JSON.stringify(exportData, null, 2)
    });
  },

  shareToWechat() {
    // 保存分享数据供接收方解析
    wx.setStorageSync('share_export_data', this.data.exportJson);

    wx.shareAppMessage({
      title: `抄表数据共 ${this.data.selectedIds.length} 条记录`,
      path: '/pages/share/share',
      imageUrl: '/images/tab-record.png'
    });
  },

  copyJson() {
    wx.setClipboardData({
      data: this.data.exportJson,
      success: () => {
        wx.showToast({ title: '已复制到剪贴板', icon: 'success' });
      }
    });
  },

  clearSelection() {
    this.setData({ selectedIds: [], selectAll: false, exportJson: '' });
  },

  goBack() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  onShareAppMessage() {
    return {
      title: `抄表数据共 ${this.data.selectedIds.length} 条记录`
    };
  }
});
