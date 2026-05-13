/**
 * 配置同步云函数（预留）
 * 用于同步小程序配置参数，如 OCR 提供商切换、版本信息等
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const { action } = event;

  switch (action) {
    case 'getConfig':
      return {
        success: true,
        data: {
          ocrProvider: process.env.OCR_PROVIDER || 'mock',
          appVersion: '1.0.0',
          features: {
            videoCapture: true,
            imageCapture: true,
            batchShare: true
          }
        }
      };
    default:
      return { success: false, error: '未知操作' };
  }
};
