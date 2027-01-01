/* ==========================================================
   JSON 阅读器 — 自动分组 Web Worker
   计算全部在本机浏览器内完成，提示词不会上传到任何服务器。
   ========================================================== */
importScripts('./grouping-core.js');

self.addEventListener('message', function (event) {
  const data = event.data || {};
  if (data.type !== 'cluster') return;
  const requestId = data.requestId;
  let lastProgressAt = 0;

  try {
    const result = self.JRGrouping.clusterPrompts(data.prompts || [], {
      thresholdPercent: data.thresholdPercent,
      onProgress: function (progress) {
        const now = Date.now();
        if (now - lastProgressAt < 80 && progress.checked < progress.total) return;
        lastProgressAt = now;
        self.postMessage({
          type: 'progress',
          requestId: requestId,
          checked: progress.checked,
          total: progress.total,
        });
      },
    });
    self.postMessage({ type: 'result', requestId: requestId, result: result });
  } catch (error) {
    self.postMessage({
      type: 'error',
      requestId: requestId,
      message: error && error.message ? error.message : String(error),
    });
  }
});
