'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ans', v => ipcRenderer.send('prompt:ans', 0, v));
