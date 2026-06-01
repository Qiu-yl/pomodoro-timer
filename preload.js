/**
 * preload.js - 预加载脚本
 *
 * 作用：在 Electron 中桥接主进程和渲染进程的安全通信
 *
 * 为什么需要这个文件？
 * - Electron 默认开启 contextIsolation（隔离上下文）和 nodeIntegration: false
 * - 这意味着渲染进程的网页无法直接访问 Node.js API 和 Electron 主进程
 * - preload.js 作为一个"桥梁"，在安全的前提下暴露有限的 API 给网页
 *
 * 工作原理：
 * - 这个脚本在 Electron 主进程创建窗口时加载
 * - 它运行在网页之前，拥有 Node.js 和 Electron API 的访问权限
 * - 通过 contextBridge 将指定的 API 暴露给 window 对象
 * - 网页只能访问通过 contextBridge 暴露的内容，无法访问其他底层 API
 */

const { contextBridge, ipcRenderer } = require('electron');

/**
 * contextBridge.exposeInMainWorld()
 * - 这是 Electron提供的安全 API
 * - 用于将一个或多个 API 绑定到 window 对象上
 * - 渲染进程（网页）可以通过 window.electronAPI访问这些方法
 *
 * 我们在这里暴露了4个方法给渲染进程使用
 */
contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * sendNotification(title, body)
   * - 用于发送桌面通知
   * - 参数：title - 通知标题，body - 通知内容
   * - 实现：通过 ipcRenderer.invoke 调用主进程的 'send-notification' 处理程序
   * - 注意：实际的 Notification 对象是在主进程中创建的
   */
  sendNotification: (title, body) => {
    ipcRenderer.invoke('send-notification', title, body);
  },

  /**
   * getStoreData(key)
   * - 用于从持久化存储中读取数据
   * - 参数：key - 存储键名（如 'pomodoroCount'）
   * - 返回：对应的值
   * - 实现：通过 ipcRenderer.invoke 调用主进程的 'get-store-data' 处理程序
   * - 主进程使用 electron-store读取数据并返回
   */
  getStoreData: (key) => {
    return ipcRenderer.invoke('get-store-data', key);
  },

  /**
   * setStoreData(key, value)
   * - 用于将数据写入持久化存储
   * - 参数：key - 存储键名，value - 要存储的值
   * - 实现：通过 ipcRenderer.invoke 调用主进程的 'set-store-data' 处理程序
   * - 主进程使用 electron-store 保存数据
   */
  setStoreData: (key, value) => {
    ipcRenderer.invoke('set-store-data', key, value);
  },

  /**
   * hideWindow()
   * - 用于隐藏主窗口（最小化到托盘）
   * - 实现：通过 ipcRenderer.invoke 调用主进程的 'hide-window' 处理程序
   * - 主进程收到后调用 window.hide() 隐藏窗口
   */
  hideWindow: () => {
    ipcRenderer.invoke('hide-window');
  }
});