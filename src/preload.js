'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('hz', {
  getState: () => ipcRenderer.invoke('get-state'),
  probe: (url) => ipcRenderer.invoke('probe', url),
  probePlaylist: (url) => ipcRenderer.invoke('probe-playlist', url),
  probeFile: (file) => ipcRenderer.invoke('probe-file', file),
  addDownload: (spec) => ipcRenderer.invoke('add-download', spec),
  addConvert: (spec) => ipcRenderer.invoke('add-convert', spec),
  jobAction: (id, action) => ipcRenderer.invoke('job-action', id, action),
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  pickFile: () => ipcRenderer.invoke('pick-file'),
  clipboardRead: () => ipcRenderer.invoke('clipboard-read'),
  clipboardDismiss: (url) => ipcRenderer.invoke('clipboard-dismiss', url),
  updateSettings: (patch) => ipcRenderer.invoke('update-settings', patch),
  resetSettings: () => ipcRenderer.invoke('reset-settings'),
  historyDelete: (id) => ipcRenderer.invoke('history-delete', id),
  historyClear: () => ipcRenderer.invoke('history-clear'),
  openPath: (p) => ipcRenderer.invoke('open-path', p),
  showInFolder: (p) => ipcRenderer.invoke('show-in-folder', p),
  scheduleAdd: (spec) => ipcRenderer.invoke('schedule-add', spec),
  scheduleToggle: (id, on) => ipcRenderer.invoke('schedule-toggle', id, on),
  scheduleDelete: (id) => ipcRenderer.invoke('schedule-delete', id),
  checkUpdate: () => ipcRenderer.invoke('check-update'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  pathForFile: (file) => { try { return webUtils.getPathForFile(file); } catch (e) { return ''; } },
  on: (channel, fn) => {
    const allowed = ['job-update', 'jobs', 'job-done', 'history', 'schedules', 'clipboard-link', 'toast'];
    if (allowed.includes(channel)) ipcRenderer.on(channel, (_e, payload) => fn(payload));
  },
});
