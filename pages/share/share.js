const storage = require('../../services/storage');
const { formatDate, meterTypeLabel } = require('../../utils/util');

Page({
  data: {
    records: [],
    recordId: '',
    selectedIds: [],
    selectAll: false,
    exportJson: '',
    exportCsv: '',
    exportText: '',
    shareReady: false
  },

  onLoad(options) {
    if (options.id) {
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
      this.updateExportData();
    }
    // 当从单条记录进入时，标记分享已就绪
    if (this.data.recordId && this.data.selectedIds.length > 0) {
      this.setData({ shareReady: true });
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
      selectAll: selectedIds.length === this.data.records.length,
      shareReady: selectedIds.length > 0
    });
    this.updateExportData();
  },

  toggleSelectAll() {
    if (this.data.selectAll) {
      this.setData({ selectedIds: [], selectAll: false, shareReady: false });
    } else {
      this.setData({
        selectedIds: this.data.records.map(r => r.id),
        selectAll: true,
        shareReady: true
      });
    }
    this.updateExportData();
  },

  getSelectedRecords() {
    return this.data.records.filter(r => this.data.selectedIds.includes(r.id));
  },

  updateExportData() {
    const selected = this.getSelectedRecords();
    if (selected.length === 0) {
      this.setData({ exportJson: '', exportCsv: '', exportText: '' });
      return;
    }

    // JSON 格式
    const exportData = {
      version: '1.0',
      app: '抄表助手',
      exportTime: new Date().toISOString(),
      total: selected.length,
      records: selected.map(r => ({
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

    // CSV 格式（Excel/WPS 可直接打开）
    const csvHeader = '表计类型,表具编号,读数,位置,状态,可信度,采集时间,备注\n';
    const csvRows = selected.map(r => {
      const type = { water: '水表', electric: '电表', gas: '燃气表' }[r.meterType] || r.meterType;
      const status = r.status === 'verified' ? '已核验' : '待核验';
      const time = formatDate(r.createdAt);
      // CSV 转义：含逗号或引号的字段用双引号包裹
      const esc = v => {
        const s = String(v || '');
        return /[,"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      return [esc(type), esc(r.meterId), esc(r.reading), esc(r.location), esc(status), esc(r.confidence + '%'), esc(time), esc(r.remark)].join(',');
    }).join('\n');

    const csv = csvHeader + csvRows;

    // 纯文本格式（适合微信聊天粘贴）
    const textLines = selected.map(r => {
      const type = { water: '水表', electric: '电表', gas: '燃气表' }[r.meterType] || r.meterType;
      return `${type} | 编号: ${r.meterId || '—'} | 读数: ${r.reading || '—'} | 位置: ${r.location || '—'}`;
    });
    const textHeader = `📊 抄表助手 - 数据导出 (${selected.length}条)\n${'─'.repeat(30)}\n`;
    const text = textHeader + textLines.join('\n') + `\n${'─'.repeat(30)}\n导出时间: ${formatDate(new Date())}`;

    this.setData({
      exportJson: JSON.stringify(exportData, null, 2),
      exportCsv: csv,
      exportText: text
    });
  },

  // === 复制 ===
  copyCsv() {
    wx.setClipboardData({
      data: this.data.exportCsv,
      success: () => {
        wx.showToast({ title: 'CSV 已复制，可粘贴到 Excel', icon: 'success' });
      }
    });
  },

  copyText() {
    wx.setClipboardData({
      data: this.data.exportText,
      success: () => {
        wx.showToast({ title: '文本已复制，可发送到微信聊天', icon: 'success' });
      }
    });
  },

  copyJson() {
    wx.setClipboardData({
      data: this.data.exportJson,
      success: () => {
        wx.showToast({ title: 'JSON 已复制', icon: 'success' });
      }
    });
  },

  // === 导出 CSV 文件 ===
  exportCsvFile() {
    const fs = wx.getFileSystemManager();
    const filePath = wx.env.USER_DATA_PATH + '/meter_reading_export.csv';

    // 加 BOM 使 Excel 正确识别 UTF-8
    const bom = '\uFEFF';
    const content = bom + this.data.exportCsv;

    try {
      fs.writeFileSync(filePath, content, 'utf8');
      wx.openDocument({
        filePath,
        fileType: 'csv',
        success: () => {
          wx.showToast({ title: '导出成功', icon: 'success' });
        },
        fail: () => {
          // 如果不能预览，尝试分享文件
          wx.shareFileMessage({
            filePath,
            fileName: '抄表数据_' + formatDate(new Date()) + '.csv',
            success: () => {},
            fail: () => {
              wx.showToast({ title: '导出失败', icon: 'none' });
            }
          });
        }
      });
    } catch (err) {
      wx.showToast({ title: '文件写入失败', icon: 'none' });
    }
  },

  // === 微信分享（由 button open-type="share" 触发） ===
  onShareAppMessage() {
    const selected = this.getSelectedRecords();
    // 保存到全局以备分享
    wx.setStorageSync('share_export_data', this.data.exportJson);

    const summary = selected.map(r => {
      const type = { water: '水表', electric: '电表', gas: '燃气表' }[r.meterType] || r.meterType;
      return `${type}: ${r.reading || '—'}`;
    }).join('；');

    return {
      title: `📊 抄表数据 ${selected.length} 条 — ${summary.slice(0, 40)}${summary.length > 40 ? '...' : ''}`,
      path: '/pages/share/share'
    };
  },

  clearSelection() {
    this.setData({
      selectedIds: [], selectAll: false, exportJson: '', exportCsv: '', exportText: '', shareReady: false
    });
  },

  goBack() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
