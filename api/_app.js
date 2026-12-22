/* Made by scripts/build-server.mjs from src/server. Do not edit: change the source and run "npm run build:server". */
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// <define:import.meta.env>
var define_import_meta_env_default;
var init_define_import_meta_env = __esm({
  "<define:import.meta.env>"() {
    define_import_meta_env_default = {};
  }
});

// node_modules/@capacitor/core/dist/index.cjs.js
var require_index_cjs = __commonJS({
  "node_modules/@capacitor/core/dist/index.cjs.js"(exports) {
    "use strict";
    init_define_import_meta_env();
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ExceptionCode = void 0;
    (function(ExceptionCode) {
      ExceptionCode["Unimplemented"] = "UNIMPLEMENTED";
      ExceptionCode["Unavailable"] = "UNAVAILABLE";
    })(exports.ExceptionCode || (exports.ExceptionCode = {}));
    var CapacitorException = class extends Error {
      constructor(message, code, data) {
        super(message);
        this.message = message;
        this.code = code;
        this.data = data;
      }
    };
    var getPlatformId = (win) => {
      var _a, _b;
      if (win === null || win === void 0 ? void 0 : win.androidBridge) {
        return "android";
      } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
        return "ios";
      } else {
        return "web";
      }
    };
    var createCapacitor = (win) => {
      const capCustomPlatform = win.CapacitorCustomPlatform || null;
      const cap = win.Capacitor || {};
      const Plugins = cap.Plugins = cap.Plugins || {};
      const getPlatform = () => {
        return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
      };
      const isNativePlatform = () => getPlatform() !== "web";
      const isPluginAvailable = (pluginName) => {
        const plugin = registeredPlugins.get(pluginName);
        if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
          return true;
        }
        if (getPluginHeader(pluginName)) {
          return true;
        }
        return false;
      };
      const getPluginHeader = (pluginName) => {
        var _a;
        return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
      };
      const handleError = (err) => win.console.error(err);
      const registeredPlugins = /* @__PURE__ */ new Map();
      const registerPlugin2 = (pluginName, jsImplementations = {}) => {
        const registeredPlugin = registeredPlugins.get(pluginName);
        if (registeredPlugin) {
          console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
          return registeredPlugin.proxy;
        }
        const platform = getPlatform();
        const pluginHeader = getPluginHeader(pluginName);
        let jsImplementation;
        const loadPluginImplementation = async () => {
          if (!jsImplementation && platform in jsImplementations) {
            jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
          } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
            jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
          }
          return jsImplementation;
        };
        const createPluginMethod = (impl, prop) => {
          var _a, _b;
          if (pluginHeader) {
            const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
            if (methodHeader) {
              if (methodHeader.rtype === "promise") {
                return (options) => cap.nativePromise(pluginName, prop.toString(), options);
              } else {
                return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
              }
            } else if (impl) {
              return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
            }
          } else if (impl) {
            return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
          } else {
            throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, exports.ExceptionCode.Unimplemented);
          }
        };
        const createPluginMethodWrapper = (prop) => {
          let remove;
          const wrapper = (...args) => {
            const p = loadPluginImplementation().then((impl) => {
              const fn = createPluginMethod(impl, prop);
              if (fn) {
                const p2 = fn(...args);
                remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                return p2;
              } else {
                throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, exports.ExceptionCode.Unimplemented);
              }
            });
            if (prop === "addListener") {
              p.remove = async () => remove();
            }
            return p;
          };
          wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
          Object.defineProperty(wrapper, "name", {
            value: prop,
            writable: false,
            configurable: false
          });
          return wrapper;
        };
        const addListener = createPluginMethodWrapper("addListener");
        const removeListener = createPluginMethodWrapper("removeListener");
        const addListenerNative = (eventName, callback) => {
          const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
          const remove = async () => {
            const callbackId = await call;
            await removeListener({
              eventName,
              callbackId
            });
          };
          const p = new Promise((resolve2) => call.then(() => resolve2({ remove })));
          p.remove = async () => {
            console.warn(`Using addListener() without 'await' is deprecated.`);
            await remove();
          };
          return p;
        };
        const proxy = new Proxy({}, {
          get(_, prop) {
            switch (prop) {
              // https://github.com/facebook/react/issues/20030
              case "$$typeof":
                return void 0;
              case "toJSON":
                return () => ({});
              case "addListener":
                return pluginHeader ? addListenerNative : addListener;
              case "removeListener":
                return removeListener;
              default:
                return createPluginMethodWrapper(prop);
            }
          }
        });
        Plugins[pluginName] = proxy;
        registeredPlugins.set(pluginName, {
          name: pluginName,
          proxy,
          platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
        });
        return proxy;
      };
      if (!cap.convertFileSrc) {
        cap.convertFileSrc = (filePath) => filePath;
      }
      cap.getPlatform = getPlatform;
      cap.handleError = handleError;
      cap.isNativePlatform = isNativePlatform;
      cap.isPluginAvailable = isPluginAvailable;
      cap.registerPlugin = registerPlugin2;
      cap.Exception = CapacitorException;
      cap.DEBUG = !!cap.DEBUG;
      cap.isLoggingEnabled = !!cap.isLoggingEnabled;
      return cap;
    };
    var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
    var Capacitor2 = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
    var registerPlugin = Capacitor2.registerPlugin;
    var WebPlugin = class {
      constructor() {
        this.listeners = {};
        this.retainedEventArguments = {};
        this.windowListeners = {};
      }
      addListener(eventName, listenerFunc) {
        let firstListener = false;
        const listeners = this.listeners[eventName];
        if (!listeners) {
          this.listeners[eventName] = [];
          firstListener = true;
        }
        this.listeners[eventName].push(listenerFunc);
        const windowListener = this.windowListeners[eventName];
        if (windowListener && !windowListener.registered) {
          this.addWindowListener(windowListener);
        }
        if (firstListener) {
          this.sendRetainedArgumentsForEvent(eventName);
        }
        const remove = async () => this.removeListener(eventName, listenerFunc);
        const p = Promise.resolve({ remove });
        return p;
      }
      async removeAllListeners() {
        this.listeners = {};
        for (const listener in this.windowListeners) {
          this.removeWindowListener(this.windowListeners[listener]);
        }
        this.windowListeners = {};
      }
      notifyListeners(eventName, data, retainUntilConsumed) {
        const listeners = this.listeners[eventName];
        if (!listeners) {
          if (retainUntilConsumed) {
            let args = this.retainedEventArguments[eventName];
            if (!args) {
              args = [];
            }
            args.push(data);
            this.retainedEventArguments[eventName] = args;
          }
          return;
        }
        listeners.forEach((listener) => listener(data));
      }
      hasListeners(eventName) {
        var _a;
        return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
      }
      registerWindowListener(windowEventName, pluginEventName) {
        this.windowListeners[pluginEventName] = {
          registered: false,
          windowEventName,
          pluginEventName,
          handler: (event) => {
            this.notifyListeners(pluginEventName, event);
          }
        };
      }
      unimplemented(msg = "not implemented") {
        return new Capacitor2.Exception(msg, exports.ExceptionCode.Unimplemented);
      }
      unavailable(msg = "not available") {
        return new Capacitor2.Exception(msg, exports.ExceptionCode.Unavailable);
      }
      async removeListener(eventName, listenerFunc) {
        const listeners = this.listeners[eventName];
        if (!listeners) {
          return;
        }
        const index = listeners.indexOf(listenerFunc);
        if (index !== -1) {
          this.listeners[eventName].splice(index, 1);
        }
        if (!this.listeners[eventName].length) {
          this.removeWindowListener(this.windowListeners[eventName]);
        }
      }
      addWindowListener(handle) {
        window.addEventListener(handle.windowEventName, handle.handler);
        handle.registered = true;
      }
      removeWindowListener(handle) {
        if (!handle) {
          return;
        }
        window.removeEventListener(handle.windowEventName, handle.handler);
        handle.registered = false;
      }
      sendRetainedArgumentsForEvent(eventName) {
        const args = this.retainedEventArguments[eventName];
        if (!args) {
          return;
        }
        delete this.retainedEventArguments[eventName];
        args.forEach((arg) => {
          this.notifyListeners(eventName, arg);
        });
      }
    };
    var WebView = /* @__PURE__ */ registerPlugin("WebView");
    var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
    var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
    var CapacitorCookiesPluginWeb = class extends WebPlugin {
      async getCookies() {
        const cookies = document.cookie;
        const cookieMap = {};
        cookies.split(";").forEach((cookie) => {
          if (cookie.length <= 0)
            return;
          let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
          key = decode(key).trim();
          value = decode(value).trim();
          cookieMap[key] = value;
        });
        return cookieMap;
      }
      async setCookie(options) {
        try {
          const encodedKey = encode(options.key);
          const encodedValue = encode(options.value);
          const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
          const path = (options.path || "/").replace("path=", "");
          const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
          document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
        } catch (error) {
          return Promise.reject(error);
        }
      }
      async deleteCookie(options) {
        try {
          document.cookie = `${options.key}=; Max-Age=0`;
        } catch (error) {
          return Promise.reject(error);
        }
      }
      async clearCookies() {
        try {
          const cookies = document.cookie.split(";") || [];
          for (const cookie of cookies) {
            document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
          }
        } catch (error) {
          return Promise.reject(error);
        }
      }
      async clearAllCookies() {
        try {
          await this.clearCookies();
        } catch (error) {
          return Promise.reject(error);
        }
      }
    };
    var CapacitorCookies = registerPlugin("CapacitorCookies", {
      web: () => new CapacitorCookiesPluginWeb()
    });
    var readBlobAsBase64 = async (blob) => new Promise((resolve2, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result;
        resolve2(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(blob);
    });
    var normalizeHttpHeaders = (headers = {}) => {
      const originalKeys = Object.keys(headers);
      const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
      const normalized = loweredKeys.reduce((acc, key, index) => {
        acc[key] = headers[originalKeys[index]];
        return acc;
      }, {});
      return normalized;
    };
    var buildUrlParams = (params, shouldEncode = true) => {
      if (!params)
        return null;
      const output = Object.entries(params).reduce((accumulator, entry) => {
        const [key, value] = entry;
        let encodedValue;
        let item;
        if (Array.isArray(value)) {
          item = "";
          value.forEach((str) => {
            encodedValue = shouldEncode ? encodeURIComponent(str) : str;
            item += `${key}=${encodedValue}&`;
          });
          item.slice(0, -1);
        } else {
          encodedValue = shouldEncode ? encodeURIComponent(value) : value;
          item = `${key}=${encodedValue}`;
        }
        return `${accumulator}&${item}`;
      }, "");
      return output.substr(1);
    };
    var buildRequestInit = (options, extra = {}) => {
      const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
      const headers = normalizeHttpHeaders(options.headers);
      const type = headers["content-type"] || "";
      if (typeof options.data === "string") {
        output.body = options.data;
      } else if (type.includes("application/x-www-form-urlencoded")) {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(options.data || {})) {
          params.set(key, value);
        }
        output.body = params.toString();
      } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
        const form = new FormData();
        if (options.data instanceof FormData) {
          options.data.forEach((value, key) => {
            form.append(key, value);
          });
        } else {
          for (const key of Object.keys(options.data)) {
            form.append(key, options.data[key]);
          }
        }
        output.body = form;
        const headers2 = new Headers(output.headers);
        headers2.delete("content-type");
        output.headers = headers2;
      } else if (type.includes("application/json") || typeof options.data === "object") {
        output.body = JSON.stringify(options.data);
      }
      return output;
    };
    var CapacitorHttpPluginWeb = class extends WebPlugin {
      /**
       * Perform an Http request given a set of options
       * @param options Options to build the HTTP request
       */
      async request(options) {
        const requestInit = buildRequestInit(options, options.webFetchExtra);
        const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
        const url = urlParams ? `${options.url}?${urlParams}` : options.url;
        const response = await fetch(url, requestInit);
        const contentType = response.headers.get("content-type") || "";
        let { responseType = "text" } = response.ok ? options : {};
        if (contentType.includes("application/json")) {
          responseType = "json";
        }
        let data;
        let blob;
        switch (responseType) {
          case "arraybuffer":
          case "blob":
            blob = await response.blob();
            data = await readBlobAsBase64(blob);
            break;
          case "json":
            data = await response.json();
            break;
          case "document":
          case "text":
          default:
            data = await response.text();
        }
        const headers = {};
        response.headers.forEach((value, key) => {
          headers[key] = value;
        });
        return {
          data,
          headers,
          status: response.status,
          url: response.url
        };
      }
      /**
       * Perform an Http GET request given a set of options
       * @param options Options to build the HTTP request
       */
      async get(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
      }
      /**
       * Perform an Http POST request given a set of options
       * @param options Options to build the HTTP request
       */
      async post(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
      }
      /**
       * Perform an Http PUT request given a set of options
       * @param options Options to build the HTTP request
       */
      async put(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
      }
      /**
       * Perform an Http PATCH request given a set of options
       * @param options Options to build the HTTP request
       */
      async patch(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
      }
      /**
       * Perform an Http DELETE request given a set of options
       * @param options Options to build the HTTP request
       */
      async delete(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
      }
    };
    var CapacitorHttp = registerPlugin("CapacitorHttp", {
      web: () => new CapacitorHttpPluginWeb()
    });
    exports.SystemBarsStyle = void 0;
    (function(SystemBarsStyle) {
      SystemBarsStyle["Dark"] = "DARK";
      SystemBarsStyle["Light"] = "LIGHT";
      SystemBarsStyle["Default"] = "DEFAULT";
    })(exports.SystemBarsStyle || (exports.SystemBarsStyle = {}));
    exports.SystemBarType = void 0;
    (function(SystemBarType) {
      SystemBarType["StatusBar"] = "StatusBar";
      SystemBarType["NavigationBar"] = "NavigationBar";
    })(exports.SystemBarType || (exports.SystemBarType = {}));
    var SystemBarsPluginWeb = class extends WebPlugin {
      async setStyle() {
        this.unavailable("not available for web");
      }
      async setAnimation() {
        this.unavailable("not available for web");
      }
      async show() {
        this.unavailable("not available for web");
      }
      async hide() {
        this.unavailable("not available for web");
      }
    };
    var SystemBars = registerPlugin("SystemBars", {
      web: () => new SystemBarsPluginWeb()
    });
    exports.Capacitor = Capacitor2;
    exports.CapacitorCookies = CapacitorCookies;
    exports.CapacitorException = CapacitorException;
    exports.CapacitorHttp = CapacitorHttp;
    exports.SystemBars = SystemBars;
    exports.WebPlugin = WebPlugin;
    exports.WebView = WebView;
    exports.buildRequestInit = buildRequestInit;
    exports.registerPlugin = registerPlugin;
  }
});

// node_modules/@capacitor/browser/dist/plugin.cjs.js
var require_plugin_cjs = __commonJS({
  "node_modules/@capacitor/browser/dist/plugin.cjs.js"(exports) {
    "use strict";
    init_define_import_meta_env();
    var core = require_index_cjs();
    var Browser2 = core.registerPlugin("Browser", {
      web: () => Promise.resolve().then(function() {
        return web;
      }).then((m) => new m.BrowserWeb())
    });
    var BrowserWeb = class extends core.WebPlugin {
      constructor() {
        super();
        this._lastWindow = null;
      }
      async open(options) {
        this._lastWindow = window.open(options.url, options.windowName || "_blank");
      }
      async close() {
        return new Promise((resolve2, reject) => {
          if (this._lastWindow != null) {
            this._lastWindow.close();
            this._lastWindow = null;
            resolve2();
          } else {
            reject("No active window to close!");
          }
        });
      }
    };
    new BrowserWeb();
    var web = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      BrowserWeb
    });
    exports.Browser = Browser2;
  }
});

// node_modules/@capacitor/synapse/dist/synapse.cjs
var require_synapse = __commonJS({
  "node_modules/@capacitor/synapse/dist/synapse.cjs"(exports) {
    "use strict";
    init_define_import_meta_env();
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    function s(t) {
      t.CapacitorUtils.Synapse = new Proxy({}, { get(a, o) {
        return new Proxy({}, { get(d, n) {
          return (c, p, r) => {
            const e = t.Capacitor.Plugins[o];
            if (e === void 0) {
              r(new Error(`Capacitor plugin ${o} not found`));
              return;
            }
            if (typeof e[n] != "function") {
              r(new Error(`Method ${n} not found in Capacitor plugin ${o}`));
              return;
            }
            (async () => {
              try {
                const i = await e[n](c);
                p(i);
              } catch (i) {
                r(i);
              }
            })();
          };
        } });
      } });
    }
    function u(t) {
      t.CapacitorUtils.Synapse = new Proxy({}, { get(a, o) {
        return t.cordova.plugins[o];
      } });
    }
    function y(t = false) {
      typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
    }
    exports.exposeSynapse = y;
  }
});

// node_modules/@capacitor/filesystem/dist/plugin.cjs.js
var require_plugin_cjs2 = __commonJS({
  "node_modules/@capacitor/filesystem/dist/plugin.cjs.js"(exports) {
    "use strict";
    init_define_import_meta_env();
    var core = require_index_cjs();
    var synapse = require_synapse();
    exports.Directory = void 0;
    (function(Directory2) {
      Directory2["Documents"] = "DOCUMENTS";
      Directory2["Data"] = "DATA";
      Directory2["Library"] = "LIBRARY";
      Directory2["Cache"] = "CACHE";
      Directory2["External"] = "EXTERNAL";
      Directory2["ExternalStorage"] = "EXTERNAL_STORAGE";
      Directory2["ExternalCache"] = "EXTERNAL_CACHE";
      Directory2["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
      Directory2["Temporary"] = "TEMPORARY";
    })(exports.Directory || (exports.Directory = {}));
    exports.Encoding = void 0;
    (function(Encoding2) {
      Encoding2["UTF8"] = "utf8";
      Encoding2["ASCII"] = "ascii";
      Encoding2["UTF16"] = "utf16";
    })(exports.Encoding || (exports.Encoding = {}));
    var FilesystemDirectory = exports.Directory;
    var FilesystemEncoding = exports.Encoding;
    var Filesystem2 = core.registerPlugin("Filesystem", {
      web: () => Promise.resolve().then(function() {
        return web;
      }).then((m) => new m.FilesystemWeb())
    });
    synapse.exposeSynapse();
    function resolve2(path) {
      const posix = path.split("/").filter((item) => item !== ".");
      const newPosix = [];
      posix.forEach((item) => {
        if (item === ".." && newPosix.length > 0 && newPosix[newPosix.length - 1] !== "..") {
          newPosix.pop();
        } else {
          newPosix.push(item);
        }
      });
      return newPosix.join("/");
    }
    function isPathParent(parent, children) {
      parent = resolve2(parent);
      children = resolve2(children);
      const pathsA = parent.split("/");
      const pathsB = children.split("/");
      return parent !== children && pathsA.every((value, index) => value === pathsB[index]);
    }
    var FilesystemWeb = class _FilesystemWeb extends core.WebPlugin {
      constructor() {
        super(...arguments);
        this.DB_VERSION = 1;
        this.DB_NAME = "Disc";
        this._writeCmds = ["add", "put", "delete"];
        this.downloadFile = async (options) => {
          var _a, _b;
          const requestInit = core.buildRequestInit(options, options.webFetchExtra);
          const response = await fetch(options.url, requestInit);
          let blob;
          if (!options.progress)
            blob = await response.blob();
          else if (!(response === null || response === void 0 ? void 0 : response.body))
            blob = new Blob();
          else {
            const reader = response.body.getReader();
            let bytes2 = 0;
            const chunks = [];
            const contentType = response.headers.get("content-type");
            const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
            while (true) {
              const { done, value } = await reader.read();
              if (done)
                break;
              chunks.push(value);
              bytes2 += (value === null || value === void 0 ? void 0 : value.length) || 0;
              const status = {
                url: options.url,
                bytes: bytes2,
                contentLength
              };
              this.notifyListeners("progress", status);
            }
            const allChunks = new Uint8Array(bytes2);
            let position = 0;
            for (const chunk of chunks) {
              if (typeof chunk === "undefined")
                continue;
              allChunks.set(chunk, position);
              position += chunk.length;
            }
            blob = new Blob([allChunks.buffer], { type: contentType || void 0 });
          }
          const result = await this.writeFile({
            path: options.path,
            directory: (_a = options.directory) !== null && _a !== void 0 ? _a : void 0,
            recursive: (_b = options.recursive) !== null && _b !== void 0 ? _b : false,
            data: blob
          });
          return { path: result.uri, blob };
        };
      }
      readFileInChunks(_options, _callback) {
        throw this.unavailable("Method not implemented.");
      }
      async initDb() {
        if (this._db !== void 0) {
          return this._db;
        }
        if (!("indexedDB" in window)) {
          throw this.unavailable("This browser doesn't support IndexedDB");
        }
        return new Promise((resolve3, reject) => {
          const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
          request.onupgradeneeded = _FilesystemWeb.doUpgrade;
          request.onsuccess = () => {
            this._db = request.result;
            resolve3(request.result);
          };
          request.onerror = () => reject(request.error);
          request.onblocked = () => {
            console.warn("db blocked");
          };
        });
      }
      static doUpgrade(event) {
        const eventTarget = event.target;
        const db = eventTarget.result;
        switch (event.oldVersion) {
          case 0:
          case 1:
          default: {
            if (db.objectStoreNames.contains("FileStorage")) {
              db.deleteObjectStore("FileStorage");
            }
            const store = db.createObjectStore("FileStorage", { keyPath: "path" });
            store.createIndex("by_folder", "folder");
          }
        }
      }
      async dbRequest(cmd, args) {
        const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
        return this.initDb().then((conn) => {
          return new Promise((resolve3, reject) => {
            const tx = conn.transaction(["FileStorage"], readFlag);
            const store = tx.objectStore("FileStorage");
            const req = store[cmd](...args);
            req.onsuccess = () => resolve3(req.result);
            req.onerror = () => reject(req.error);
          });
        });
      }
      async dbIndexRequest(indexName, cmd, args) {
        const readFlag = this._writeCmds.indexOf(cmd) !== -1 ? "readwrite" : "readonly";
        return this.initDb().then((conn) => {
          return new Promise((resolve3, reject) => {
            const tx = conn.transaction(["FileStorage"], readFlag);
            const store = tx.objectStore("FileStorage");
            const index = store.index(indexName);
            const req = index[cmd](...args);
            req.onsuccess = () => resolve3(req.result);
            req.onerror = () => reject(req.error);
          });
        });
      }
      getPath(directory, uriPath) {
        const cleanedUriPath = uriPath !== void 0 ? uriPath.replace(/^[/]+|[/]+$/g, "") : "";
        let fsPath = "";
        if (directory !== void 0)
          fsPath += "/" + directory;
        if (uriPath !== "")
          fsPath += "/" + cleanedUriPath;
        return fsPath;
      }
      async clear() {
        const conn = await this.initDb();
        const tx = conn.transaction(["FileStorage"], "readwrite");
        const store = tx.objectStore("FileStorage");
        store.clear();
      }
      /**
       * Read a file from disk
       * @param options options for the file read
       * @return a promise that resolves with the read file data result
       */
      async readFile(options) {
        const path = this.getPath(options.directory, options.path);
        const entry = await this.dbRequest("get", [path]);
        if (entry === void 0)
          throw Error("File does not exist.");
        return { data: entry.content ? entry.content : "" };
      }
      /**
       * Write a file to disk in the specified location on device
       * @param options options for the file write
       * @return a promise that resolves with the file write result
       */
      async writeFile(options) {
        const path = this.getPath(options.directory, options.path);
        let data = options.data;
        const encoding = options.encoding;
        const doRecursive = options.recursive;
        const occupiedEntry = await this.dbRequest("get", [path]);
        if (occupiedEntry && occupiedEntry.type === "directory")
          throw Error("The supplied path is a directory.");
        const parentPath = path.substr(0, path.lastIndexOf("/"));
        const parentEntry = await this.dbRequest("get", [parentPath]);
        if (parentEntry === void 0) {
          const subDirIndex = parentPath.indexOf("/", 1);
          if (subDirIndex !== -1) {
            const parentArgPath = parentPath.substr(subDirIndex);
            await this.mkdir({
              path: parentArgPath,
              directory: options.directory,
              recursive: doRecursive
            });
          }
        }
        if (!encoding && !(data instanceof Blob)) {
          data = data.indexOf(",") >= 0 ? data.split(",")[1] : data;
          if (!this.isBase64String(data))
            throw Error("The supplied data is not valid base64 content.");
        }
        const now = Date.now();
        const pathObj = {
          path,
          folder: parentPath,
          type: "file",
          size: data instanceof Blob ? data.size : data.length,
          ctime: now,
          mtime: now,
          content: data
        };
        await this.dbRequest("put", [pathObj]);
        return {
          uri: pathObj.path
        };
      }
      /**
       * Append to a file on disk in the specified location on device
       * @param options options for the file append
       * @return a promise that resolves with the file write result
       */
      async appendFile(options) {
        const path = this.getPath(options.directory, options.path);
        let data = options.data;
        const encoding = options.encoding;
        const parentPath = path.substr(0, path.lastIndexOf("/"));
        const now = Date.now();
        let ctime = now;
        const occupiedEntry = await this.dbRequest("get", [path]);
        if (occupiedEntry && occupiedEntry.type === "directory")
          throw Error("The supplied path is a directory.");
        const parentEntry = await this.dbRequest("get", [parentPath]);
        if (parentEntry === void 0) {
          const subDirIndex = parentPath.indexOf("/", 1);
          if (subDirIndex !== -1) {
            const parentArgPath = parentPath.substr(subDirIndex);
            await this.mkdir({
              path: parentArgPath,
              directory: options.directory,
              recursive: true
            });
          }
        }
        if (!encoding && !this.isBase64String(data))
          throw Error("The supplied data is not valid base64 content.");
        if (occupiedEntry !== void 0) {
          if (occupiedEntry.content instanceof Blob) {
            throw Error("The occupied entry contains a Blob object which cannot be appended to.");
          }
          if (occupiedEntry.content !== void 0 && !encoding) {
            data = btoa(atob(occupiedEntry.content) + atob(data));
          } else {
            data = occupiedEntry.content + data;
          }
          ctime = occupiedEntry.ctime;
        }
        const pathObj = {
          path,
          folder: parentPath,
          type: "file",
          size: data.length,
          ctime,
          mtime: now,
          content: data
        };
        await this.dbRequest("put", [pathObj]);
      }
      /**
       * Delete a file from disk
       * @param options options for the file delete
       * @return a promise that resolves with the deleted file data result
       */
      async deleteFile(options) {
        const path = this.getPath(options.directory, options.path);
        const entry = await this.dbRequest("get", [path]);
        if (entry === void 0)
          throw Error("File does not exist.");
        const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
        if (entries.length !== 0)
          throw Error("Folder is not empty.");
        await this.dbRequest("delete", [path]);
      }
      /**
       * Create a directory.
       * @param options options for the mkdir
       * @return a promise that resolves with the mkdir result
       */
      async mkdir(options) {
        const path = this.getPath(options.directory, options.path);
        const doRecursive = options.recursive;
        const parentPath = path.substr(0, path.lastIndexOf("/"));
        const depth = (path.match(/\//g) || []).length;
        const parentEntry = await this.dbRequest("get", [parentPath]);
        const occupiedEntry = await this.dbRequest("get", [path]);
        if (depth === 1)
          throw Error("Cannot create Root directory");
        if (occupiedEntry !== void 0)
          throw Error("Current directory does already exist.");
        if (!doRecursive && depth !== 2 && parentEntry === void 0)
          throw Error("Parent directory must exist");
        if (doRecursive && depth !== 2 && parentEntry === void 0) {
          const parentArgPath = parentPath.substr(parentPath.indexOf("/", 1));
          await this.mkdir({
            path: parentArgPath,
            directory: options.directory,
            recursive: doRecursive
          });
        }
        const now = Date.now();
        const pathObj = {
          path,
          folder: parentPath,
          type: "directory",
          size: 0,
          ctime: now,
          mtime: now
        };
        await this.dbRequest("put", [pathObj]);
      }
      /**
       * Remove a directory
       * @param options the options for the directory remove
       */
      async rmdir(options) {
        const { path, directory, recursive } = options;
        const fullPath = this.getPath(directory, path);
        const entry = await this.dbRequest("get", [fullPath]);
        if (entry === void 0)
          throw Error("Folder does not exist.");
        if (entry.type !== "directory")
          throw Error("Requested path is not a directory");
        const readDirResult = await this.readdir({ path, directory });
        if (readDirResult.files.length !== 0 && !recursive)
          throw Error("Folder is not empty");
        for (const entry2 of readDirResult.files) {
          const entryPath = `${path}/${entry2.name}`;
          const entryObj = await this.stat({ path: entryPath, directory });
          if (entryObj.type === "file") {
            await this.deleteFile({ path: entryPath, directory });
          } else {
            await this.rmdir({ path: entryPath, directory, recursive });
          }
        }
        await this.dbRequest("delete", [fullPath]);
      }
      /**
       * Return a list of files from the directory (not recursive)
       * @param options the options for the readdir operation
       * @return a promise that resolves with the readdir directory listing result
       */
      async readdir(options) {
        const path = this.getPath(options.directory, options.path);
        const entry = await this.dbRequest("get", [path]);
        if (options.path !== "" && entry === void 0)
          throw Error("Folder does not exist.");
        const entries = await this.dbIndexRequest("by_folder", "getAllKeys", [IDBKeyRange.only(path)]);
        const files = await Promise.all(entries.map(async (e) => {
          let subEntry = await this.dbRequest("get", [e]);
          if (subEntry === void 0) {
            subEntry = await this.dbRequest("get", [e + "/"]);
          }
          return {
            name: e.substring(path.length + 1),
            type: subEntry.type,
            size: subEntry.size,
            ctime: subEntry.ctime,
            mtime: subEntry.mtime,
            uri: subEntry.path
          };
        }));
        return { files };
      }
      /**
       * Return full File URI for a path and directory
       * @param options the options for the stat operation
       * @return a promise that resolves with the file stat result
       */
      async getUri(options) {
        const path = this.getPath(options.directory, options.path);
        let entry = await this.dbRequest("get", [path]);
        if (entry === void 0) {
          entry = await this.dbRequest("get", [path + "/"]);
        }
        return {
          uri: (entry === null || entry === void 0 ? void 0 : entry.path) || path
        };
      }
      /**
       * Return data about a file
       * @param options the options for the stat operation
       * @return a promise that resolves with the file stat result
       */
      async stat(options) {
        const path = this.getPath(options.directory, options.path);
        let entry = await this.dbRequest("get", [path]);
        if (entry === void 0) {
          entry = await this.dbRequest("get", [path + "/"]);
        }
        if (entry === void 0)
          throw Error("Entry does not exist.");
        return {
          name: entry.path.substring(path.length + 1),
          type: entry.type,
          size: entry.size,
          ctime: entry.ctime,
          mtime: entry.mtime,
          uri: entry.path
        };
      }
      /**
       * Rename a file or directory
       * @param options the options for the rename operation
       * @return a promise that resolves with the rename result
       */
      async rename(options) {
        await this._copy(options, true);
        return;
      }
      /**
       * Copy a file or directory
       * @param options the options for the copy operation
       * @return a promise that resolves with the copy result
       */
      async copy(options) {
        return this._copy(options, false);
      }
      async requestPermissions() {
        return { publicStorage: "granted" };
      }
      async checkPermissions() {
        return { publicStorage: "granted" };
      }
      /**
       * Function that can perform a copy or a rename
       * @param options the options for the rename operation
       * @param doRename whether to perform a rename or copy operation
       * @return a promise that resolves with the result
       */
      async _copy(options, doRename = false) {
        let { toDirectory } = options;
        const { to, from, directory: fromDirectory } = options;
        if (!to || !from) {
          throw Error("Both to and from must be provided");
        }
        if (!toDirectory) {
          toDirectory = fromDirectory;
        }
        const fromPath = this.getPath(fromDirectory, from);
        const toPath = this.getPath(toDirectory, to);
        if (fromPath === toPath) {
          return {
            uri: toPath
          };
        }
        if (isPathParent(fromPath, toPath)) {
          throw Error("To path cannot contain the from path");
        }
        let toObj;
        try {
          toObj = await this.stat({
            path: to,
            directory: toDirectory
          });
        } catch (e) {
          const toPathComponents = to.split("/");
          toPathComponents.pop();
          const toPath2 = toPathComponents.join("/");
          if (toPathComponents.length > 0) {
            const toParentDirectory = await this.stat({
              path: toPath2,
              directory: toDirectory
            });
            if (toParentDirectory.type !== "directory") {
              throw new Error("Parent directory of the to path is a file");
            }
          }
        }
        if (toObj && toObj.type === "directory") {
          throw new Error("Cannot overwrite a directory with a file");
        }
        const fromObj = await this.stat({
          path: from,
          directory: fromDirectory
        });
        const updateTime = async (path, ctime2, mtime) => {
          const fullPath = this.getPath(toDirectory, path);
          const entry = await this.dbRequest("get", [fullPath]);
          entry.ctime = ctime2;
          entry.mtime = mtime;
          await this.dbRequest("put", [entry]);
        };
        const ctime = fromObj.ctime ? fromObj.ctime : Date.now();
        switch (fromObj.type) {
          // The "from" object is a file
          case "file": {
            const file = await this.readFile({
              path: from,
              directory: fromDirectory
            });
            if (doRename) {
              await this.deleteFile({
                path: from,
                directory: fromDirectory
              });
            }
            let encoding;
            if (!(file.data instanceof Blob) && !this.isBase64String(file.data)) {
              encoding = exports.Encoding.UTF8;
            }
            const writeResult = await this.writeFile({
              path: to,
              directory: toDirectory,
              data: file.data,
              encoding
            });
            if (doRename) {
              await updateTime(to, ctime, fromObj.mtime);
            }
            return writeResult;
          }
          case "directory": {
            if (toObj) {
              throw Error("Cannot move a directory over an existing object");
            }
            try {
              await this.mkdir({
                path: to,
                directory: toDirectory,
                recursive: false
              });
              if (doRename) {
                await updateTime(to, ctime, fromObj.mtime);
              }
            } catch (e) {
            }
            const contents = (await this.readdir({
              path: from,
              directory: fromDirectory
            })).files;
            for (const filename of contents) {
              await this._copy({
                from: `${from}/${filename.name}`,
                to: `${to}/${filename.name}`,
                directory: fromDirectory,
                toDirectory
              }, doRename);
            }
            if (doRename) {
              await this.rmdir({
                path: from,
                directory: fromDirectory
              });
            }
          }
        }
        return {
          uri: toPath
        };
      }
      isBase64String(str) {
        try {
          return btoa(atob(str)) == str;
        } catch (err) {
          return false;
        }
      }
    };
    FilesystemWeb._debug = true;
    var web = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      FilesystemWeb
    });
    exports.Filesystem = Filesystem2;
    exports.FilesystemDirectory = FilesystemDirectory;
    exports.FilesystemEncoding = FilesystemEncoding;
  }
});

// node_modules/@capacitor/share/dist/plugin.cjs.js
var require_plugin_cjs3 = __commonJS({
  "node_modules/@capacitor/share/dist/plugin.cjs.js"(exports) {
    "use strict";
    init_define_import_meta_env();
    var core = require_index_cjs();
    var Share2 = core.registerPlugin("Share", {
      web: () => Promise.resolve().then(function() {
        return web;
      }).then((m) => new m.ShareWeb())
    });
    var ShareWeb = class extends core.WebPlugin {
      async canShare() {
        if (typeof navigator === "undefined" || !navigator.share) {
          return { value: false };
        } else {
          return { value: true };
        }
      }
      async share(options) {
        if (typeof navigator === "undefined" || !navigator.share) {
          throw this.unavailable("Share API not available in this browser");
        }
        await navigator.share({
          title: options.title,
          text: options.text,
          url: options.url
        });
        return {};
      }
    };
    var web = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      ShareWeb
    });
    exports.Share = Share2;
  }
});

// node_modules/@capacitor/preferences/dist/plugin.cjs.js
var require_plugin_cjs4 = __commonJS({
  "node_modules/@capacitor/preferences/dist/plugin.cjs.js"(exports) {
    "use strict";
    init_define_import_meta_env();
    var core = require_index_cjs();
    var Preferences2 = core.registerPlugin("Preferences", {
      web: () => Promise.resolve().then(function() {
        return web;
      }).then((m) => new m.PreferencesWeb())
    });
    var PreferencesWeb = class extends core.WebPlugin {
      constructor() {
        super(...arguments);
        this.group = "CapacitorStorage";
      }
      async configure({ group }) {
        if (typeof group === "string") {
          this.group = group;
        }
      }
      async get(options) {
        const value = this.impl.getItem(this.applyPrefix(options.key));
        return { value };
      }
      async set(options) {
        this.impl.setItem(this.applyPrefix(options.key), options.value);
      }
      async remove(options) {
        this.impl.removeItem(this.applyPrefix(options.key));
      }
      async keys() {
        const keys = this.rawKeys().map((k) => k.substring(this.prefix.length));
        return { keys };
      }
      async clear() {
        for (const key of this.rawKeys()) {
          this.impl.removeItem(key);
        }
      }
      async migrate() {
        var _a;
        const migrated = [];
        const existing = [];
        const oldprefix = "_cap_";
        const keys = Object.keys(this.impl).filter((k) => k.indexOf(oldprefix) === 0);
        for (const oldkey of keys) {
          const key = oldkey.substring(oldprefix.length);
          const value = (_a = this.impl.getItem(oldkey)) !== null && _a !== void 0 ? _a : "";
          const { value: currentValue } = await this.get({ key });
          if (typeof currentValue === "string") {
            existing.push(key);
          } else {
            await this.set({ key, value });
            migrated.push(key);
          }
        }
        return { migrated, existing };
      }
      async removeOld() {
        const oldprefix = "_cap_";
        const keys = Object.keys(this.impl).filter((k) => k.indexOf(oldprefix) === 0);
        for (const oldkey of keys) {
          this.impl.removeItem(oldkey);
        }
      }
      get impl() {
        return window.localStorage;
      }
      get prefix() {
        return this.group === "NativeStorage" ? "" : `${this.group}.`;
      }
      rawKeys() {
        return Object.keys(this.impl).filter((k) => k.indexOf(this.prefix) === 0);
      }
      applyPrefix(key) {
        return this.prefix + key;
      }
    };
    var web = /* @__PURE__ */ Object.freeze({
      __proto__: null,
      PreferencesWeb
    });
    exports.Preferences = Preferences2;
  }
});

// src/server/calendar.ts
init_define_import_meta_env();

// src/data/rights/index.ts
init_define_import_meta_env();

// src/data/rights/ca.ts
init_define_import_meta_env();

// src/data/teams.ts
init_define_import_meta_env();

// src/data/famous.ts
init_define_import_meta_env();
var CODES = {
  // MLS
  1608: "ATL",
  16489: "ATX",
  1614: "MTL",
  18310: "CLT",
  1607: "CHI",
  1610: "COL",
  1613: "CLB",
  1615: "DC",
  2242: "CIN",
  1597: "DAL",
  1600: "HOU",
  9568: "MIA",
  1616: "LAFC",
  1605: "LA",
  1612: "MIN",
  9569: "NSH",
  1609: "NE",
  1604: "NYC",
  1602: "RBNY",
  1598: "ORL",
  1599: "PHI",
  1617: "POR",
  1606: "RSL",
  25484: "SD",
  1596: "SJ",
  1595: "SEA",
  1611: "SKC",
  20787: "STL",
  1601: "TOR",
  1603: "VAN",
  // NWSL
  18450: "ACFC",
  22943: "BAY",
  27377: "BOS",
  2997: "CHI",
  27378: "DEN",
  2998: "HOU",
  16487: "KC",
  3003: "GFC",
  2999: "NC",
  3e3: "ORL",
  3001: "POR",
  16488: "LOU",
  18451: "SD",
  3002: "SEA",
  3004: "UTA",
  3005: "WAS",
  // Liga MX
  2287: "AME",
  2278: "GDL",
  2295: "CAZ",
  2286: "PUM",
  2279: "TIG",
  2282: "MTY",
  2281: "TOL",
  2283: "ATS",
  2289: "LEO",
  2292: "PAC",
  2285: "SAN",
  2280: "TIJ",
  2288: "NEC",
  2290: "QRO",
  2291: "PUE",
  2314: "ASL",
  2298: "JUA",
  2312: "ATE",
  // England
  66: "AVL",
  51: "BHA",
  65: "NFO",
  39: "WOL",
  48: "WHU",
  60: "WBA",
  62: "SHU",
  72: "QPR",
  1837: "WXM",
  // Women's national teams
  1718: "USA",
  1729: "MEX",
  1717: "CAN",
  1721: "ENG",
  1736: "ESP",
  1726: "BRA"
};
var MEN = [
  ["Spain", "laliga", [[541, "Real Madrid", "madrid|rmcf|los blancos"], [529, "Barcelona", "barca|barsa|fcb|fc barcelona|blaugrana"]]],
  ["England", "epl", [
    [33, "Manchester United", "man utd|man united|man u|manu|mufc|manchester utd"],
    [40, "Liverpool", "lfc|liverpool fc"],
    [42, "Arsenal", "gunners|afc|arsenal fc"],
    [50, "Manchester City", "man city|mcfc|manchester c"],
    [49, "Chelsea", "cfc|chelsea fc"],
    [47, "Tottenham Hotspur", "spurs|thfc|tottenham"]
  ]],
  ["USA", "mls", [[9568, "Inter Miami", "miami|messi|inter miami cf|imcf"]]],
  ["France", "ligue1", [[85, "Paris Saint-Germain", "psg|paris sg|paris st germain|paris saint germain"]]],
  ["Germany", "bundesliga", [[157, "Bayern Munich", "bayern munchen|fc bayern|fcb|bayern"], [165, "Borussia Dortmund", "bvb|dortmund"]]],
  ["Italy", "seriea", [[496, "Juventus", "juve|juventus fc"], [489, "AC Milan", "milan|acm|rossoneri"], [505, "Inter Milan", "inter|internazionale|inter milano|nerazzurri"], [492, "Napoli", "ssc napoli|naples"], [497, "AS Roma", "roma|rome"]]],
  ["Mexico", "ligamx", [
    [2287, "Club Am\xE9rica", "america|club america|aguilas"],
    [2278, "Chivas Guadalajara", "chivas|guadalajara|chivas de guadalajara"],
    [2295, "Cruz Azul", "la maquina"],
    [2286, "Pumas UNAM", "pumas|unam"],
    [2279, "Tigres UANL", "tigres|uanl"],
    [2282, "Monterrey", "rayados|cf monterrey"],
    [2281, "Toluca", "diablos rojos"],
    [2283, "Atlas", "atlas fc"],
    [2289, "Le\xF3n", "leon|club leon"],
    [2292, "Pachuca", "cf pachuca|tuzos"],
    [2285, "Santos Laguna", "santos"],
    [2280, "Tijuana", "xolos|club tijuana"],
    [2288, "Necaxa"],
    [2290, "Quer\xE9taro", "queretaro|gallos blancos"],
    [2291, "Puebla", "club puebla"],
    [2314, "Atl\xE9tico San Luis", "san luis|atletico de san luis"],
    [2298, "FC Ju\xE1rez", "juarez|bravos"],
    [2312, "Atlante", "atlante fc"]
  ]],
  ["Saudi Arabia", "saudipro", [[2939, "Al-Nassr", "al nassr|nassr|ronaldo|cristiano"], [2932, "Al-Hilal", "al hilal|hilal"], [2938, "Al-Ittihad", "al ittihad|ittihad"], [2929, "Al-Ahli", "al ahli|ahli"]]],
  ["Spain", "laliga", [[530, "Atl\xE9tico Madrid", "atletico|atleti|atletico madrid|atletico de madrid"], [543, "Real Betis", "betis"], [531, "Athletic Club", "athletic bilbao|bilbao"], [536, "Sevilla", "sevilla fc"], [533, "Villarreal"], [532, "Valencia", "valencia cf"], [548, "Real Sociedad", "la real|sociedad"]]],
  ["USA", "mls", [
    [1605, "LA Galaxy", "la galaxy|galaxy|los angeles galaxy"],
    [1616, "LAFC", "lafc|los angeles fc|la fc"],
    [1604, "New York City FC", "nycfc|nyc fc|new york city"],
    [1602, "New York Red Bulls", "rbny|red bulls|ny red bulls|nyrb"],
    [1595, "Seattle Sounders", "sounders|seattle"],
    [1608, "Atlanta United", "atlanta|atl utd|atlanta utd"],
    [1617, "Portland Timbers", "timbers|portland"],
    [1613, "Columbus Crew", "crew|columbus"],
    [1599, "Philadelphia Union", "philly union|union|philadelphia"],
    [2242, "FC Cincinnati", "cincinnati|fcc"],
    [1598, "Orlando City", "orlando|orlando city sc"],
    [16489, "Austin FC", "austin"],
    [18310, "Charlotte FC", "charlotte"],
    [9569, "Nashville SC", "nashville"],
    [25484, "San Diego FC", "san diego"],
    [20787, "St. Louis City", "st louis|saint louis|stl city|st louis city sc"],
    [1607, "Chicago Fire", "chicago"],
    [1610, "Colorado Rapids", "rapids|colorado"],
    [1615, "D.C. United", "dc united|dcu|dc utd"],
    [1597, "FC Dallas", "dallas"],
    [1600, "Houston Dynamo", "dynamo|houston"],
    [1612, "Minnesota United", "loons|minnesota|mnufc"],
    [1609, "New England Revolution", "revs|revolution|new england"],
    [1606, "Real Salt Lake", "rsl|salt lake"],
    [1596, "San Jose Earthquakes", "quakes|san jose|earthquakes"],
    [1611, "Sporting Kansas City", "sporting kc|skc|kansas city"]
  ]],
  ["Canada", "mls", [[1601, "Toronto FC", "tfc|toronto"], [1603, "Vancouver Whitecaps", "whitecaps|vancouver|vwfc"], [1614, "CF Montr\xE9al", "montreal|cf montreal|impact"]]],
  ["England", "epl", [
    [34, "Newcastle United", "newcastle|nufc|magpies|toon"],
    [66, "Aston Villa", "villa|avfc"],
    [45, "Everton", "efc|toffees"],
    [51, "Brighton & Hove Albion", "brighton|bhafc|brighton and hove albion"],
    [52, "Crystal Palace", "palace|cpfc"],
    [63, "Leeds United", "leeds|lufc"],
    [65, "Nottingham Forest", "forest|nottm forest|nffc"],
    [36, "Fulham", "fulham fc"],
    [35, "Bournemouth", "afc bournemouth|cherries"],
    [55, "Brentford"],
    [746, "Sunderland", "safc"],
    [64, "Hull City", "hull"],
    [57, "Ipswich Town", "ipswich"],
    [1346, "Coventry City", "coventry"]
  ]],
  ["England", "championship", [[1837, "Wrexham", "wrexham afc|ryan reynolds"], [48, "West Ham United", "west ham|whufc|hammers"], [39, "Wolverhampton Wanderers", "wolves|wwfc|wolverhampton"], [41, "Southampton", "saints"], [44, "Burnley"], [71, "Norwich City", "norwich"], [54, "Birmingham City", "birmingham"], [62, "Sheffield United", "sheffield utd|sheff utd|blades"], [72, "Queens Park Rangers", "qpr"], [60, "West Bromwich Albion", "west brom|wba"], [70, "Middlesbrough", "boro"]]],
  ["Germany", "bundesliga", [[168, "Bayer Leverkusen", "leverkusen"], [173, "RB Leipzig", "leipzig"], [169, "Eintracht Frankfurt", "frankfurt"], [172, "VfB Stuttgart", "stuttgart"], [163, "Borussia M\xF6nchengladbach", "gladbach|monchengladbach"], [175, "Hamburger SV", "hamburg|hsv"], [174, "Schalke 04", "schalke"], [182, "Union Berlin"], [162, "Werder Bremen", "bremen|werder"], [192, "1. FC K\xF6ln", "koln|cologne|fc koln"]]],
  ["Italy", "seriea", [[487, "Lazio", "ss lazio"], [499, "Atalanta"], [502, "Fiorentina", "viola"], [500, "Bologna"], [895, "Como", "como 1907"]]],
  ["France", "ligue1", [[81, "Marseille", "om|olympique marseille|olympique de marseille"], [80, "Lyon", "ol|olympique lyonnais"], [91, "Monaco", "as monaco"], [79, "Lille", "losc"], [84, "Nice", "ogc nice"]]],
  ["Netherlands", "eredivisie", [[194, "Ajax", "ajax amsterdam"], [197, "PSV Eindhoven", "psv"], [209, "Feyenoord"]]],
  ["Portugal", "primeira", [[211, "Benfica", "slb"], [212, "FC Porto", "porto"], [228, "Sporting CP", "sporting lisbon|sporting|sporting clube de portugal"]]],
  ["Scotland", "spfl", [[247, "Celtic", "glasgow celtic"], [257, "Rangers", "glasgow rangers"]]],
  ["Turkey", "superlig", [[645, "Galatasaray", "gala"], [611, "Fenerbah\xE7e", "fenerbahce|fener"], [549, "Be\u015Fikta\u015F", "besiktas"]]],
  ["Argentina", "argprimera", [[451, "Boca Juniors", "boca"], [435, "River Plate", "river"], [436, "Racing Club", "racing"], [453, "Independiente"], [460, "San Lorenzo"]]],
  ["Brazil", "brasileirao", [[127, "Flamengo", "mengao"], [121, "Palmeiras", "verdao"], [131, "Corinthians", "timao"], [126, "S\xE3o Paulo", "sao paulo|spfc"], [128, "Santos", "santos fc|neymar"], [124, "Fluminense", "flu"], [120, "Botafogo"], [133, "Vasco da Gama", "vasco"], [130, "Gr\xEAmio", "gremio"], [119, "Internacional"], [135, "Cruzeiro"], [1062, "Atl\xE9tico Mineiro", "atletico mg|atletico mineiro|galo"]]],
  ["Canada", "canpl", [[3830, "Forge FC", "forge"], [2619, "Cavalry FC", "cavalry"], [10169, "Atl\xE9tico Ottawa", "atletico ottawa|ottawa"], [2622, "Pacific FC", "pacific"], [2621, "HFX Wanderers", "halifax"], [20881, "Vancouver FC"], [2623, "York United", "york"]]]
];
var NATIONS = [
  [2384, "USA", "usmnt|united states|us men|usa men|team usa|us soccer|us national team|america national team"],
  [16, "Mexico", "el tri|mexico national team|seleccion mexicana"],
  [5529, "Canada", "canmnt|canada national team|les rouges"],
  [26, "Argentina", "albiceleste"],
  [6, "Brazil", "brasil|selecao"],
  [10, "England", "three lions"],
  [9, "Spain", "espana|la roja"],
  [2, "France", "les bleus"],
  [27, "Portugal"],
  [25, "Germany", "deutschland"],
  [768, "Italy", "italia|azzurri"],
  [1118, "Netherlands", "holland|oranje"],
  [8, "Colombia"],
  [7, "Uruguay"],
  [12, "Japan", "samurai blue"],
  [17, "South Korea", "korea|korea republic"],
  [31, "Morocco", "atlas lions"]
];
var WOMEN = [
  ["USA", "other", [[1718, "USA Women", "uswnt|us women|usa w|united states women|us womens national team|usa womens"]]],
  ["USA", "nwsl", [
    [18450, "Angel City", "angel city fc|acfc"],
    [3003, "Gotham FC", "gotham|nj ny gotham|ny nj gotham"],
    [16487, "Kansas City Current", "kc current|current"],
    [3005, "Washington Spirit", "spirit"],
    [3e3, "Orlando Pride", "pride"],
    [18451, "San Diego Wave", "wave"],
    [3001, "Portland Thorns", "thorns"],
    [3002, "Seattle Reign", "reign|ol reign"],
    [2997, "Chicago Stars", "chicago red stars|red stars"],
    [2998, "Houston Dash", "dash"],
    [2999, "North Carolina Courage", "nc courage|courage"],
    [3004, "Utah Royals", "royals"],
    [16488, "Racing Louisville", "louisville"],
    [22943, "Bay FC", "bay"],
    [27377, "Boston Legacy", "legacy"],
    [27378, "Denver Summit", "summit"]
  ]],
  ["Mexico", "other", [[1729, "Mexico Women", "mexico femenil|mexico w|el tri femenil"]]],
  ["Canada", "other", [[1717, "Canada Women", "canwnt|canada w"]]],
  ["England", "other", [[1721, "England Women", "lionesses|england w"]]],
  ["Spain", "other", [[1736, "Spain Women", "spain w|espana femenina"]]],
  ["Brazil", "other", [[1726, "Brazil Women", "brazil w|brasil feminino"]]],
  ["Spain", "ligaf", [[1918, "Barcelona Women", "barca femeni|barcelona femeni|barca women|barcelona w"], [15224, "Real Madrid Women", "real madrid femenino|real madrid w"], [1910, "Atl\xE9tico Madrid Women", "atletico madrid femenino|atletico madrid w"]]],
  ["England", "wsl", [
    [1853, "Chelsea Women", "chelsea w"],
    [1850, "Arsenal Women", "arsenal w"],
    [1854, "Manchester City Women", "man city women|manchester city w"],
    [4898, "Manchester United Women", "man utd women|man united women|manchester united w"],
    [1847, "Liverpool Women", "liverpool w"],
    [4899, "Tottenham Hotspur Women", "spurs women|tottenham women|tottenham hotspur w"],
    [14219, "Aston Villa Women", "aston villa w"],
    [15406, "London City Lionesses", "london city"]
  ]],
  ["Mexico", "femenil", [[14884, "Tigres UANL Femenil", "tigres femenil|tigres w"], [14868, "Am\xE9rica Femenil", "america femenil|club america femenil"], [14876, "Chivas Femenil", "chivas femenil|guadalajara femenil"], [14879, "Monterrey Femenil", "rayadas|monterrey femenil"], [14881, "Pachuca Femenil", "pachuca femenil"]]],
  ["USA", "wusl", [[24657, "Brooklyn FC Women", "brooklyn"], [24658, "Carolina Ascent", "ascent"], [24659, "DC Power", "dc power"], [24660, "Dallas Trinity", "trinity"], [24661, "Fort Lauderdale United", "fort lauderdale"], [24664, "Lexington SC Women", "lexington"], [25855, "Sporting JAX Women", "jacksonville|jax"], [24663, "Tampa Bay Sun", "tampa bay"]]],
  ["Canada", "nsl", [[25896, "AFC Toronto"], [25897, "Calgary Wild"], [25898, "Halifax Tides"], [25899, "Montr\xE9al Roses", "montreal roses"], [25900, "Ottawa Rapid"], [25901, "Vancouver Rise"]]]
];
function build() {
  const out = [];
  const add = (country, leagueId, women, [id, name, also]) => out.push({ id: String(id), name, country, leagueId, also: also ? also.split("|") : [], women, rank: out.length, code: CODES[id] });
  for (const row of NATIONS.slice(0, 3)) add(row[1], "other", false, row);
  for (const [country, leagueId, rows] of WOMEN.slice(0, 1)) for (const row of rows) add(country, leagueId, true, row);
  for (const [country, leagueId, rows] of MEN) for (const row of rows) add(country, leagueId, false, row);
  for (const row of NATIONS.slice(3)) add(row[1], "other", false, row);
  for (const [country, leagueId, rows] of WOMEN.slice(1)) for (const row of rows) add(country, leagueId, true, row);
  return out;
}
var FAMOUS = build();
var FAMOUS_BY_ID = new Map(FAMOUS.map((f) => [f.id, f]));

// src/data/leagues.ts
init_define_import_meta_env();
var LEAGUES = {
  mls: {
    id: "mls",
    name: "Major League Soccer",
    shortName: "MLS",
    code: "MLS",
    accent: "#FF6A00",
    providerId: "253",
    currentSeason: 2026
  },
  epl: {
    id: "epl",
    name: "Premier League",
    shortName: "Premier League",
    code: "EPL",
    accent: "#3D195B",
    providerId: "39",
    currentSeason: 2026
  },
  laliga: {
    id: "laliga",
    name: "La Liga",
    shortName: "La Liga",
    accent: "#EE4749",
    providerId: "140",
    currentSeason: 2026
  },
  seriea: {
    id: "seriea",
    name: "Serie A",
    shortName: "Serie A",
    accent: "#024494",
    providerId: "135",
    currentSeason: 2026
  },
  ligue1: {
    id: "ligue1",
    name: "Ligue 1",
    shortName: "Ligue 1",
    accent: "#12233F",
    providerId: "61",
    currentSeason: 2026
  },
  ucl: {
    id: "ucl",
    name: "UEFA Champions League",
    shortName: "Champions League",
    code: "UCL",
    accent: "#1B2A6B",
    providerId: "2",
    currentSeason: 2026
  },
  bundesliga: {
    id: "bundesliga",
    name: "Bundesliga",
    shortName: "Bundesliga",
    accent: "#D20515",
    providerId: "78",
    currentSeason: 2026
  },
  eredivisie: {
    id: "eredivisie",
    name: "Eredivisie",
    shortName: "Eredivisie",
    accent: "#EE7812",
    providerId: "88",
    currentSeason: 2026
  },
  primeira: {
    id: "primeira",
    name: "Primeira Liga",
    shortName: "Liga Portugal",
    accent: "#006633",
    providerId: "94",
    currentSeason: 2026
  },
  eflcup: { id: "eflcup", name: "EFL Cup", shortName: "League Cup", code: "EFL", accent: "#0A3D62", providerId: "48", currentSeason: 2026 },
  facup: { id: "facup", name: "FA Cup", shortName: "FA Cup", accent: "#B4172D", providerId: "45", currentSeason: 2026 },
  communityshield: { id: "communityshield", name: "Community Shield", shortName: "Community Shield", accent: "#B4172D", providerId: "528", currentSeason: 2026 },
  uel: { id: "uel", name: "UEFA Europa League", shortName: "Europa League", code: "UEL", accent: "#F58220", providerId: "3", currentSeason: 2026 },
  uecl: { id: "uecl", name: "UEFA Conference League", shortName: "Conference League", code: "UECL", accent: "#2F7D32", providerId: "848", currentSeason: 2026 },
  uefasupercup: { id: "uefasupercup", name: "UEFA Super Cup", shortName: "UEFA Super Cup", code: "USC", accent: "#1B2A6B", providerId: "531", currentSeason: 2026 },
  copadelrey: { id: "copadelrey", name: "Copa del Rey", shortName: "Copa del Rey", accent: "#C8102E", providerId: "143", currentSeason: 2026 },
  supercopa: { id: "supercopa", name: "Supercopa de Espa\xF1a", shortName: "Supercopa de Espa\xF1a", code: "SCE", accent: "#C8102E", providerId: "556", currentSeason: 2026 },
  coppaitalia: { id: "coppaitalia", name: "Coppa Italia", shortName: "Coppa Italia", accent: "#024494", providerId: "137", currentSeason: 2026 },
  supercoppa: { id: "supercoppa", name: "Supercoppa Italiana", shortName: "Supercoppa Italiana", code: "SCI", accent: "#024494", providerId: "547", currentSeason: 2026 },
  dfbpokal: { id: "dfbpokal", name: "DFB-Pokal", shortName: "DFB-Pokal", accent: "#000000", providerId: "81", currentSeason: 2026 },
  leaguescup: { id: "leaguescup", name: "Leagues Cup", shortName: "Leagues Cup", accent: "#FF6A00", providerId: "772", currentSeason: 2027 },
  usopencup: { id: "usopencup", name: "U.S. Open Cup", shortName: "U.S. Open Cup", code: "USOC", accent: "#0B3D91", providerId: "257", currentSeason: 2026 },
  // More leagues with U.S. rights worth mapping by hand
  ligamx: { id: "ligamx", name: "Liga MX", shortName: "Liga MX", accent: "#0B7A3B", providerId: "262", currentSeason: 2026 },
  brasileirao: { id: "brasileirao", name: "Brasileir\xE3o S\xE9rie A", shortName: "Brasileir\xE3o", accent: "#0A7C3E", providerId: "71", currentSeason: 2026 },
  spfl: { id: "spfl", name: "Scottish Premiership", shortName: "Scottish Premiership", code: "SPFL", accent: "#1B3F8B", providerId: "179", currentSeason: 2026 },
  superlig: { id: "superlig", name: "Turkish S\xFCper Lig", shortName: "S\xFCper Lig", accent: "#C8102E", providerId: "203", currentSeason: 2026 },
  argprimera: { id: "argprimera", name: "Argentine Primera Divisi\xF3n", shortName: "Liga Argentina", code: "ARG", accent: "#6CACE4", providerId: "128", currentSeason: 2026 },
  saudipro: { id: "saudipro", name: "Saudi Pro League", shortName: "Saudi Pro League", code: "SPL", accent: "#1C7A3C", providerId: "307", currentSeason: 2026 },
  championship: { id: "championship", name: "EFL Championship", shortName: "Championship", code: "EFLC", accent: "#1B3F8B", providerId: "40", currentSeason: 2026 },
  canpl: { id: "canpl", name: "Canadian Premier League", shortName: "Canadian Premier League", code: "CPL", accent: "#B4172D", providerId: "479", currentSeason: 2026 },
  uslc: { id: "uslc", name: "USL Championship", shortName: "USL Championship", code: "USL", accent: "#0B3D91", providerId: "255", currentSeason: 2026 },
  // Women's competitions
  wwc: { id: "wwc", name: "FIFA Women's World Cup", shortName: "Women's World Cup", code: "WWC", accent: "#0E7C7B", providerId: "8", currentSeason: 2027 },
  nwsl: { id: "nwsl", name: "National Women's Soccer League", shortName: "NWSL", code: "NWSL", accent: "#0B3D91", providerId: "254", currentSeason: 2027 },
  wsl: { id: "wsl", name: "Women's Super League \xB7 England", shortName: "Women's Super League", code: "WSL", accent: "#6B2D5C", providerId: "44", currentSeason: 2026 },
  uwcl: { id: "uwcl", name: "UEFA Women's Champions League", shortName: "Women's Champions League", code: "UWCL", accent: "#1B2A6B", providerId: "525", currentSeason: 2026 },
  ligaf: { id: "ligaf", name: "Liga F \xB7 Spain", shortName: "Liga F", code: "LF", accent: "#C8102E", providerId: "142", currentSeason: 2026 },
  femenil: { id: "femenil", name: "Liga MX Femenil", shortName: "Liga MX Femenil", code: "MXF", accent: "#0B7A3B", providerId: "673", currentSeason: 2026 },
  wusl: { id: "wusl", name: "USL Super League", shortName: "USL Super League", code: "USLS", accent: "#B64132", providerId: "1130", currentSeason: 2026 },
  nsl: { id: "nsl", name: "Northern Super League \xB7 Canada", shortName: "Northern Super League", code: "NSL", accent: "#4A4A8A", providerId: "1182", currentSeason: 2026 },
  wcc: { id: "wcc", name: "CONCACAF W Champions Cup", shortName: "CONCACAF W Champions Cup", code: "WCC", accent: "#0B3D91", providerId: "1136", currentSeason: 2025 },
  // National-team and continental tournaments
  asiancup: { id: "asiancup", name: "AFC Asian Cup", shortName: "Asian Cup", accent: "#8A5A00", providerId: "7", currentSeason: 2027 },
  afcon: { id: "afcon", name: "Africa Cup of Nations", shortName: "Africa Cup of Nations", code: "AFCON", accent: "#1C7A3C", providerId: "6", currentSeason: 2027 },
  sudamericana: { id: "sudamericana", name: "Copa Sudamericana", shortName: "Copa Sudamericana", code: "SUD", accent: "#0A3D62", providerId: "11", currentSeason: 2027 },
  worldcup: { id: "worldcup", name: "FIFA World Cup", shortName: "World Cup", accent: "#1B2A6B", providerId: "1", currentSeason: 2026 },
  euros: { id: "euros", name: "UEFA European Championship", shortName: "European Championship", code: "EURO", accent: "#0E4C92", providerId: "4", currentSeason: 2024 },
  copaamerica: { id: "copaamerica", name: "Copa Am\xE9rica", shortName: "Copa Am\xE9rica", accent: "#C8102E", providerId: "9", currentSeason: 2024 },
  goldcup: { id: "goldcup", name: "CONCACAF Gold Cup", shortName: "Gold Cup", accent: "#B8860B", providerId: "22", currentSeason: 2025 },
  uefanations: { id: "uefanations", name: "UEFA Nations League", shortName: "UEFA Nations League", code: "UNL", accent: "#0E4C92", providerId: "5", currentSeason: 2026 },
  concacafnations: { id: "concacafnations", name: "CONCACAF Nations League", shortName: "CONCACAF Nations League", code: "CNL", accent: "#0B3D91", providerId: "536", currentSeason: 2025 },
  clubworldcup: { id: "clubworldcup", name: "FIFA Club World Cup", shortName: "Club World Cup", accent: "#1B2A6B", providerId: "15", currentSeason: 2025 },
  libertadores: { id: "libertadores", name: "Copa Libertadores", shortName: "Copa Libertadores", code: "LIB", accent: "#A6192E", providerId: "13", currentSeason: 2027 },
  concacafcc: { id: "concacafcc", name: "CONCACAF Champions Cup", shortName: "CONCACAF Champions Cup", code: "CCC", accent: "#0B3D91", providerId: "16", currentSeason: 2026 },
  wcqconcacaf: { id: "wcqconcacaf", name: "World Cup Qualifying \xB7 CONCACAF", shortName: "World Cup Qualifying \xB7 CONCACAF", code: "WCQ", accent: "#0B3D91", providerId: "31", currentSeason: 2026 },
  wcqconmebol: { id: "wcqconmebol", name: "World Cup Qualifying \xB7 CONMEBOL", shortName: "World Cup Qualifying \xB7 CONMEBOL", code: "WCQ", accent: "#A6192E", providerId: "34", currentSeason: 2026 },
  wcquefa: { id: "wcquefa", name: "World Cup Qualifying \xB7 UEFA", shortName: "World Cup Qualifying \xB7 UEFA", code: "WCQ", accent: "#0E4C92", providerId: "32", currentSeason: 2024 },
  other: {
    id: "other",
    name: "Soccer",
    shortName: "Soccer",
    accent: "#007BFF"
  }
};
var PROVIDER_LEAGUE = {
  "39": "epl",
  "140": "laliga",
  "135": "seriea",
  "78": "bundesliga",
  "61": "ligue1",
  "253": "mls",
  "88": "eredivisie",
  "94": "primeira",
  "2": "ucl",
  "3": "uel",
  "848": "uecl",
  "45": "facup",
  "48": "eflcup",
  "528": "communityshield",
  "143": "copadelrey",
  "556": "supercopa",
  "137": "coppaitalia",
  "547": "supercoppa",
  "81": "dfbpokal",
  "772": "leaguescup",
  "257": "usopencup",
  "1": "worldcup",
  "4": "euros",
  "9": "copaamerica",
  "22": "goldcup",
  "5": "uefanations",
  "536": "concacafnations",
  "15": "clubworldcup",
  "13": "libertadores",
  "16": "concacafcc",
  "531": "uefasupercup",
  "31": "wcqconcacaf",
  "34": "wcqconmebol",
  "32": "wcquefa",
  "262": "ligamx",
  "71": "brasileirao",
  "179": "spfl",
  "203": "superlig",
  "128": "argprimera",
  "307": "saudipro",
  "40": "championship",
  "479": "canpl",
  "255": "uslc",
  "8": "wwc",
  "254": "nwsl",
  "44": "wsl",
  "525": "uwcl",
  "142": "ligaf",
  "673": "femenil",
  "1130": "wusl",
  "1182": "nsl",
  "1136": "wcc",
  "7": "asiancup",
  "6": "afcon",
  "11": "sudamericana"
};
var HOME_LEAGUES = /* @__PURE__ */ new Set([
  "mls",
  "epl",
  "laliga",
  "seriea",
  "ligue1",
  "bundesliga",
  "eredivisie",
  "primeira",
  "ligamx",
  "brasileirao",
  "spfl",
  "superlig",
  "argprimera",
  "saudipro",
  "championship",
  "canpl",
  "uslc",
  "nwsl",
  "wsl",
  "ligaf",
  "femenil",
  "wusl",
  "nsl"
]);
function isHomeLeague(id) {
  return HOME_LEAGUES.has(id) || dynamic.get(id)?.kind === "League";
}
var REGISTRY_KEY = "sfp.leagueRegistry.v1";
var dynamic = /* @__PURE__ */ new Map();
var dynamicByProviderId = /* @__PURE__ */ new Map();
var leagueVersion = 0;
var leaguesRestored = false;
var ACCENTS = ["#0E3C29", "#1B2A6B", "#B64132", "#0B3D91", "#6B2D5C", "#8A5A00", "#2F6B4F", "#4A4A8A"];
function dynamicLeagueId(providerId) {
  return `l${providerId}`;
}
function isDynamicLeagueId(id) {
  return /^l\d+$/.test(id);
}
function shortLeagueName(name) {
  const cleaned = name.replace(/^(Argentinian|Argentine|Brazilian|Mexican|Scottish|Turkish|Danish|Dutch|Portuguese|Belgian|Swedish|Norwegian|Swiss|Austrian|Greek|Russian|Ukrainian|Polish|Czech|Croatian|Serbian|Japanese|Korean|Chinese|Australian|American|Canadian|Colombian|Chilean|Peruvian|Uruguayan|Ecuadorian|Paraguayan|Bolivian|Venezuelan|Egyptian|Moroccan|South African|Nigerian|Qatari|Saudi Arabian|Indian|Indonesian|Thai|Irish|Welsh|Northern Irish|English|Spanish|Italian|German|French)\s+/i, "").trim();
  return cleaned.length > 16 ? cleaned.slice(0, 15).trim() + "\u2026" : cleaned || name;
}
function registerLeagues(leagues) {
  let changed = false;
  for (const l of leagues) {
    if (!l.providerId || PROVIDER_LEAGUE[l.providerId]) continue;
    const existing = dynamicByProviderId.get(l.providerId);
    if (existing && existing.name === l.name && existing.currentSeason === l.currentSeason && existing.country === l.country && existing.kind === (l.kind ?? existing.kind)) continue;
    const merged = { ...existing, ...l, id: existing?.id ?? l.id };
    dynamic.set(merged.id, merged);
    dynamicByProviderId.set(merged.providerId, merged);
    changed = true;
  }
  if (changed) {
    leagueVersion += 1;
    persistLeagues();
  }
}
function persistLeagues() {
  if (!leaguesRestored || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(REGISTRY_KEY, JSON.stringify([...dynamic.values()].slice(-800)));
  } catch {
  }
}
function leagueFromProvider(providerId, name, country, currentSeason, kind) {
  const known = PROVIDER_LEAGUE[providerId];
  if (known) return LEAGUES[known];
  const existing = dynamicByProviderId.get(providerId);
  if (existing && (currentSeason === void 0 || existing.currentSeason === currentSeason) && (kind === void 0 || existing.kind === kind)) return existing;
  const league = {
    id: dynamicLeagueId(providerId),
    name,
    shortName: shortLeagueName(name),
    accent: ACCENTS[Number(providerId) % ACCENTS.length],
    providerId,
    country: country ?? existing?.country,
    currentSeason: currentSeason ?? existing?.currentSeason,
    kind: kind ?? existing?.kind
  };
  registerLeagues([league]);
  return league;
}
function getLeague(id) {
  const known = LEAGUES[canonicalLeagueId(id)];
  if (known) return known;
  const dyn = dynamic.get(id);
  if (dyn) return dyn;
  return { id, name: "Soccer", shortName: "Soccer", accent: "#007BFF", providerId: isDynamicLeagueId(id) ? id.slice(1) : void 0 };
}
function canonicalLeagueId(id) {
  return isDynamicLeagueId(id) ? PROVIDER_LEAGUE[id.slice(1)] ?? id : id;
}

// src/data/teams.ts
function crest(providerId) {
  return `https://media.api-sports.io/football/teams/${providerId}.png`;
}
var TEAMS = [
  {
    id: "mia",
    name: "Inter Miami",
    shortName: "MIA",
    leagueId: "mls",
    country: "United States",
    stadium: "Chase Stadium",
    badgeUrl: crest("9568"),
    espnId: "20232",
    providerId: "9568",
    color: "#F7B5CD",
    colorSecondary: "#231F20",
    followable: true
  },
  {
    id: "la",
    name: "LA Galaxy",
    shortName: "LA",
    leagueId: "mls",
    country: "United States",
    stadium: "Dignity Health Sports Park",
    badgeUrl: crest("1605"),
    espnId: "187",
    providerId: "1605",
    color: "#00245D",
    colorSecondary: "#FFD200",
    followable: true
  },
  {
    id: "rma",
    name: "Real Madrid",
    shortName: "RMA",
    leagueId: "laliga",
    country: "Spain",
    stadium: "Santiago Bernab\xE9u",
    badgeUrl: crest("541"),
    espnId: "86",
    providerId: "541",
    color: "#FFFFFF",
    colorSecondary: "#00529F",
    followable: true
  },
  {
    id: "atm",
    name: "Atl\xE9tico Madrid",
    shortName: "ATM",
    leagueId: "laliga",
    country: "Spain",
    stadium: "Riyadh Air Metropolitano",
    badgeUrl: crest("530"),
    espnId: "1068",
    providerId: "530",
    color: "#CB3524",
    colorSecondary: "#272E61",
    followable: true
  },
  {
    id: "bar",
    name: "Barcelona",
    shortName: "BAR",
    leagueId: "laliga",
    country: "Spain",
    stadium: "Spotify Camp Nou",
    badgeUrl: crest("529"),
    espnId: "83",
    providerId: "529",
    color: "#004D98",
    colorSecondary: "#A50044",
    followable: true
  },
  {
    id: "mci",
    name: "Manchester City",
    shortName: "MCI",
    leagueId: "epl",
    country: "England",
    stadium: "Etihad Stadium",
    badgeUrl: crest("50"),
    espnId: "382",
    providerId: "50",
    color: "#6CABDD",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "mun",
    name: "Manchester United",
    shortName: "MUN",
    leagueId: "epl",
    country: "England",
    stadium: "Old Trafford",
    badgeUrl: crest("33"),
    espnId: "360",
    providerId: "33",
    color: "#DA291C",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "liv",
    name: "Liverpool",
    shortName: "LIV",
    leagueId: "epl",
    country: "England",
    stadium: "Anfield",
    badgeUrl: crest("40"),
    espnId: "364",
    providerId: "40",
    color: "#C8102E",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "ars",
    name: "Arsenal",
    shortName: "ARS",
    leagueId: "epl",
    country: "England",
    stadium: "Emirates Stadium",
    badgeUrl: crest("42"),
    espnId: "359",
    providerId: "42",
    color: "#EF0107",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "psg",
    name: "Paris Saint-Germain",
    shortName: "PSG",
    leagueId: "ligue1",
    country: "France",
    stadium: "Parc des Princes",
    badgeUrl: crest("85"),
    espnId: "160",
    providerId: "85",
    color: "#004170",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "int",
    name: "Inter Milan",
    shortName: "INT",
    leagueId: "seriea",
    country: "Italy",
    stadium: "San Siro",
    badgeUrl: crest("505"),
    espnId: "110",
    providerId: "505",
    color: "#010E80",
    colorSecondary: "#000000",
    followable: true
  },
  {
    id: "che",
    name: "Chelsea",
    shortName: "CHE",
    leagueId: "epl",
    country: "England",
    stadium: "Stamford Bridge",
    badgeUrl: crest("49"),
    espnId: "363",
    providerId: "49",
    color: "#034694",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "tot",
    name: "Tottenham",
    shortName: "TOT",
    leagueId: "epl",
    country: "England",
    stadium: "Tottenham Hotspur Stadium",
    badgeUrl: crest("47"),
    espnId: "367",
    providerId: "47",
    color: "#132257",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "bay",
    name: "Bayern Munich",
    shortName: "BAY",
    leagueId: "bundesliga",
    country: "Germany",
    stadium: "Allianz Arena",
    badgeUrl: crest("157"),
    espnId: "132",
    providerId: "157",
    color: "#DC052D",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "dor",
    name: "Borussia Dortmund",
    shortName: "BVB",
    leagueId: "bundesliga",
    country: "Germany",
    stadium: "Signal Iduna Park",
    badgeUrl: crest("165"),
    espnId: "124",
    providerId: "165",
    color: "#FDE100",
    colorSecondary: "#000000",
    followable: true
  },
  {
    id: "juv",
    name: "Juventus",
    shortName: "JUV",
    leagueId: "seriea",
    country: "Italy",
    stadium: "Allianz Stadium",
    badgeUrl: crest("496"),
    espnId: "111",
    providerId: "496",
    color: "#000000",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "mil",
    name: "AC Milan",
    shortName: "MIL",
    leagueId: "seriea",
    country: "Italy",
    stadium: "San Siro",
    badgeUrl: crest("489"),
    espnId: "103",
    providerId: "489",
    color: "#FB090B",
    colorSecondary: "#000000",
    followable: true
  },
  {
    id: "nyc",
    name: "New York City FC",
    shortName: "NYC",
    leagueId: "mls",
    country: "United States",
    stadium: "Yankee Stadium",
    badgeUrl: crest("1604"),
    espnId: "17606",
    providerId: "1604",
    color: "#6CACE4",
    colorSecondary: "#F15524",
    followable: true
  },
  {
    id: "sea",
    name: "Seattle Sounders",
    shortName: "SEA",
    leagueId: "mls",
    country: "United States",
    stadium: "Lumen Field",
    badgeUrl: crest("1595"),
    espnId: "9726",
    providerId: "1595",
    color: "#5D9741",
    colorSecondary: "#005595",
    followable: true
  },
  {
    id: "chi",
    name: "Chicago Fire",
    shortName: "CHI",
    leagueId: "mls",
    country: "United States",
    stadium: "Soldier Field",
    badgeUrl: crest("1607"),
    espnId: "182",
    providerId: "1607",
    color: "#7CCDEF",
    colorSecondary: "#FF0000",
    followable: true
  },
  {
    id: "atl",
    name: "Atlanta United",
    shortName: "ATL",
    leagueId: "mls",
    country: "United States",
    stadium: "Mercedes-Benz Stadium",
    badgeUrl: crest("1608"),
    espnId: "18418",
    providerId: "1608",
    color: "#80000A",
    colorSecondary: "#A19060",
    followable: true
  },
  {
    id: "van",
    name: "Vancouver Whitecaps",
    shortName: "VAN",
    leagueId: "mls",
    country: "Canada",
    stadium: "BC Place",
    badgeUrl: crest("1603"),
    providerId: "1603",
    color: "#00245E",
    colorSecondary: "#9DC2EA",
    followable: true
  },
  {
    id: "ne",
    name: "New England Revolution",
    shortName: "NE",
    leagueId: "mls",
    country: "United States",
    stadium: "Gillette Stadium",
    badgeUrl: crest("1609"),
    espnId: "189",
    providerId: "1609",
    color: "#CE0E2D",
    colorSecondary: "#0A2240",
    followable: true
  },
  {
    id: "nap",
    name: "Napoli",
    shortName: "NAP",
    leagueId: "seriea",
    country: "Italy",
    stadium: "Stadio Diego Armando Maradona",
    badgeUrl: crest("492"),
    espnId: "114",
    providerId: "492",
    color: "#12A0D7",
    colorSecondary: "#003C82",
    followable: true
  },
  {
    id: "fey",
    name: "Feyenoord",
    shortName: "FEY",
    leagueId: "eredivisie",
    country: "Netherlands",
    stadium: "De Kuip",
    badgeUrl: crest("209"),
    providerId: "209",
    color: "#E2001A",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "por",
    name: "Porto",
    shortName: "POR",
    leagueId: "primeira",
    country: "Portugal",
    stadium: "Est\xE1dio do Drag\xE3o",
    badgeUrl: crest("212"),
    providerId: "212",
    color: "#00428C",
    colorSecondary: "#FFFFFF",
    followable: true
  },
  {
    id: "mon",
    name: "Monaco",
    shortName: "MON",
    leagueId: "ligue1",
    country: "Monaco",
    stadium: "Stade Louis II",
    badgeUrl: crest("91"),
    espnId: "174",
    providerId: "91",
    color: "#E51B22",
    colorSecondary: "#CB9F18",
    followable: true
  },
  {
    id: "vlr",
    name: "Villarreal",
    shortName: "VIL",
    leagueId: "laliga",
    country: "Spain",
    stadium: "Estadio de la Cer\xE1mica",
    badgeUrl: crest("533"),
    espnId: "102",
    providerId: "533",
    color: "#FFE667",
    colorSecondary: "#005187",
    followable: true
  },
  {
    id: "ray",
    name: "Rayo Vallecano",
    shortName: "RAY",
    leagueId: "laliga",
    country: "Spain",
    stadium: "Vallecas",
    badgeUrl: crest("728"),
    espnId: "101",
    providerId: "728",
    color: "#E53027",
    colorSecondary: "#FFFFFF",
    followable: false
  },
  {
    id: "cvc",
    name: "Coventry City",
    shortName: "COV",
    leagueId: "epl",
    country: "England",
    stadium: "CBS Arena",
    badgeUrl: crest("1346"),
    espnId: "388",
    providerId: "1346",
    color: "#77BBFF",
    colorSecondary: "#FFFFFF",
    followable: false
  },
  {
    id: "ips",
    name: "Ipswich Town",
    shortName: "IPS",
    leagueId: "epl",
    country: "England",
    stadium: "Portman Road",
    badgeUrl: crest("57"),
    espnId: "373",
    providerId: "57",
    color: "#3A64A3",
    colorSecondary: "#DE2C37",
    followable: false
  },
  {
    id: "sab",
    name: "Sabah",
    shortName: "SAB",
    leagueId: "other",
    country: "Azerbaijan",
    stadium: "Bank Respublika Arena",
    badgeUrl: crest("13976"),
    providerId: "13976",
    color: "#1B4B8A",
    colorSecondary: "#FFFFFF",
    followable: false
  },
  {
    id: "slb",
    name: "Slovan Bratislava",
    shortName: "SLO",
    leagueId: "other",
    country: "Slovakia",
    stadium: "Teheln\xE9 pole",
    badgeUrl: crest("656"),
    providerId: "656",
    color: "#A0112B",
    colorSecondary: "#FFFFFF",
    followable: false
  }
];
var byId = /* @__PURE__ */ new Map();
var byProviderId = /* @__PURE__ */ new Map();
var version = 0;
function initials(name) {
  const cleaned = name.normalize("NFD").replace(new RegExp("\\p{Mn}", "gu"), "").replace(/\b(FC|CF|SC|AFC|CD|UD|SD|AC|AS|SS|US|RC|RCD|Club|United|City|Women|Femenil)\b/g, "").replace(/[^A-Za-z ]/g, "").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 3) return words.map((w) => w[0]).join("").toUpperCase().slice(0, 3);
  return (words[0] ?? name).slice(0, 3).toUpperCase();
}
function friendlyName(providerId, raw, mexican = false) {
  const famous = FAMOUS_BY_ID.get(providerId);
  if (famous) return { name: famous.name, women: famous.women || void 0 };
  const side = /^(.*\S)\s+W$/.exec(raw.trim());
  if (side) return { name: `${side[1]} ${mexican ? "Femenil" : "Women"}`, women: true };
  return { name: raw, women: /\s(Women|Femenil)$/.test(raw) || void 0 };
}
var REGISTRY_KEY2 = "sfp.teamRegistry.v1";
var REGISTRY_CAP = 600;
var isFeedId = (id) => /^t\d+$/.test(id);
var restored = false;
function compact(t) {
  const out = {};
  for (const [k, v] of Object.entries(t)) {
    if (v !== "" && v !== void 0 && v !== null) out[k] = v;
  }
  return out;
}
function registerTeams(teams) {
  let changed = false;
  for (const given of teams) {
    const existing = byProviderId.get(given.providerId);
    const famous = FAMOUS_BY_ID.get(given.providerId);
    const t = isFeedId(given.id) ? { ...given, ...friendlyName(given.providerId, given.name, given.leagueId === "femenil" || given.country === "Mexico"), shortName: famous?.code ?? given.shortName, country: given.country || (famous?.country ?? "") } : given;
    const settled = isHomeLeague(t.leagueId) || t.leagueId === "national";
    const leagueId = settled ? t.leagueId : existing && existing.leagueId !== "other" ? existing.leagueId : famous?.leagueId ?? "other";
    let merged;
    if (!existing) merged = isFeedId(t.id) ? { ...t, leagueId } : t;
    else if (!isFeedId(existing.id)) merged = { ...t, ...existing, leagueId: settled ? t.leagueId : existing.leagueId, followable: true };
    else merged = { ...existing, ...compact(t), id: existing.id, leagueId };
    if (existing && JSON.stringify(existing) === JSON.stringify(merged)) continue;
    byId.set(merged.id, merged);
    byProviderId.set(merged.providerId, merged);
    changed = true;
  }
  if (changed) {
    version += 1;
    persistRegistry();
  }
}
function persistRegistry() {
  if (!restored || typeof localStorage === "undefined") return;
  try {
    const dynamic2 = [...byId.values()].filter((t) => isFeedId(t.id)).slice(-REGISTRY_CAP);
    localStorage.setItem(REGISTRY_KEY2, JSON.stringify(dynamic2));
  } catch {
  }
}
registerTeams(TEAMS);
registerTeams(
  FAMOUS.map((f) => ({
    id: `t${f.id}`,
    name: f.name,
    shortName: f.code ?? initials(f.name),
    leagueId: f.leagueId,
    country: f.country,
    stadium: "",
    badgeUrl: crest(f.id),
    providerId: f.id,
    color: "#17643F",
    colorSecondary: "#FBF8F0",
    followable: true,
    women: f.women || void 0
  }))
);
function getTeam(id) {
  return byId.get(id);
}
function teamByProviderId(providerId) {
  return byProviderId.get(providerId);
}

// src/data/rights/types.ts
init_define_import_meta_env();
var one = (id) => ({ id });
var some = (id) => ({ id, some: true });
var split = (id) => ({ id, split: true });

// src/data/rights/ca.ts
var PROVIDERS = [
  {
    id: "dazn",
    name: "DAZN",
    shortName: "DAZN",
    url: "https://www.dazn.com/en-CA/",
    app: "https://www.dazn.com/",
    kind: "subscription",
    blurb: "Champions League, Europa League, Conference League, Bundesliga, the Carabao Cup, England's Championship and the UEFA Nations League."
  },
  {
    id: "dazn-plus",
    name: "DAZN+ (with Fubo Sports)",
    shortName: "DAZN+",
    url: "https://www.dazn.com/en-CA/",
    app: "https://www.dazn.com/",
    kind: "subscription",
    blurb: "Everything on DAZN, plus the Premier League and Serie A through Fubo Sports."
  },
  {
    id: "fubo",
    name: "Fubo",
    shortName: "Fubo",
    url: "https://www.fubo.tv/ca",
    kind: "subscription",
    blurb: "Every Premier League game, and Serie A."
  },
  {
    id: "tsn",
    name: "TSN",
    shortName: "TSN",
    url: "https://www.tsn.ca/soccer",
    app: "https://www.tsn.ca/live/",
    kind: "subscription",
    blurb: "La Liga, NWSL and the Northern Super League, plus selected Champions League, MLS and Canada national-team games. On TV or in TSN's own app."
  },
  {
    id: "onesoccer",
    name: "OneSoccer",
    shortName: "OneSoccer",
    url: "https://onesoccer.ca/",
    app: "https://app.onesoccer.ca/",
    kind: "subscription",
    blurb: "The Canadian Premier League, Canada's national teams, the Concacaf Champions Cup, Nations League and Gold Cup, plus selected Bundesliga and NWSL games."
  },
  {
    id: "apple-tv-mls",
    name: "Apple TV",
    shortName: "Apple TV",
    url: "https://tv.apple.com/ca",
    kind: "subscription",
    blurb: "Every MLS game and the Leagues Cup."
  },
  {
    id: "sportsnet",
    name: "Sportsnet+",
    shortName: "Sportsnet",
    url: "https://www.sportsnet.ca/soccer/",
    kind: "subscription",
    blurb: "England's Women's Super League, plus selected FA Cup and Eredivisie games. On TV or in Sportsnet's own app."
  },
  {
    id: "bein",
    name: "beIN SPORTS",
    shortName: "beIN",
    url: "https://www.beinsports.com/",
    kind: "subscription",
    blurb: "Ligue 1, the Turkish S\xFCper Lig and Liga Portugal."
  },
  {
    id: "rds",
    name: "RDS",
    shortName: "RDS",
    url: "https://www.rds.ca/soccer",
    kind: "subscription",
    fr: true,
    blurb: "In French: selected La Liga, MLS, Northern Super League and Canada national-team games."
  },
  {
    id: "netflix",
    name: "Netflix",
    shortName: "Netflix",
    url: "https://www.netflix.com/",
    app: "https://www.netflix.com/browse",
    kind: "subscription",
    blurb: "The Women's World Cup, June 24 to July 25, 2027."
  },
  {
    id: "cable-ca",
    name: "Cable or satellite TV",
    shortName: "Cable",
    url: "https://www.tsn.ca/soccer",
    channelApps: true,
    kind: "bundle",
    blurb: "A TV package with the TSN, RDS and Sportsnet channels."
  }
];
var CARRIED_BY = {
  dazn: ["dazn-plus"],
  fubo: ["dazn-plus"],
  tsn: ["cable-ca"],
  rds: ["cable-ca"],
  sportsnet: ["cable-ca"]
};
var MAP = {
  epl: [one("fubo")],
  seriea: [one("fubo")],
  laliga: [one("tsn"), some("rds")],
  bundesliga: [one("dazn"), some("onesoccer")],
  ligue1: [one("bein")],
  superlig: [one("bein")],
  primeira: [one("bein")],
  mls: [one("apple-tv-mls"), some("tsn"), some("rds")],
  leaguescup: [one("apple-tv-mls")],
  canpl: [one("onesoccer")],
  saudipro: [one("dazn")],
  eredivisie: [some("sportsnet")],
  // Cups and continental competitions
  ucl: [one("dazn"), some("tsn"), some("onesoccer")],
  uel: [one("dazn"), some("tsn"), some("onesoccer")],
  uecl: [one("dazn")],
  uefasupercup: [one("dazn")],
  eflcup: [one("dazn")],
  championship: [one("dazn")],
  dfbpokal: [one("dazn")],
  facup: [some("sportsnet")],
  concacafcc: [one("onesoccer")],
  // Women's competitions
  wwc: [one("netflix")],
  wsl: [one("sportsnet")],
  nwsl: [some("tsn"), some("onesoccer")],
  nsl: [one("tsn"), some("rds")],
  wusl: [one("dazn")],
  wcc: [one("onesoccer")],
  // National teams
  uefanations: [one("dazn")],
  concacafnations: [one("onesoccer"), some("tsn")],
  goldcup: [one("onesoccer")]
};
function routes(fixture) {
  if (/^friendl/i.test(fixture.leagueName)) {
    const home = (getTeam(fixture.homeTeamId)?.name ?? "").toLowerCase();
    return home.startsWith("canada") ? [one("onesoccer"), some("tsn")] : [];
  }
  return MAP[fixture.leagueId] ?? [];
}
var CA = {
  country: "ca",
  name: "Canada",
  place: "Canada",
  season: "2026-27",
  reviewedOn: "2026-12-21",
  perGame: false,
  noListing: "Not listed for Canada yet",
  usual: "This competition's usual home in Canada.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  ownApp: [],
  routes,
  map: MAP,
  alsoShown: ["l10", "l41", "l42", "l79"]
};

// src/data/rights/mx.ts
init_define_import_meta_env();
var PROVIDERS2 = [
  {
    id: "univision",
    name: "ViX Premium",
    shortName: "ViX",
    url: "https://vix.com/",
    app: "https://vix.com/deportes",
    kind: "subscription",
    blurb: "Home games of Am\xE9rica, Cruz Azul, Pumas, Monterrey, Toluca, Atlas and Santos Laguna, also shown on TUDN."
  },
  {
    id: "fox",
    name: "FOX One",
    shortName: "FOX One",
    url: "https://www.fox.com/",
    kind: "subscription",
    blurb: "Half of the Champions League and the Premier League, the Bundesliga, Ligue 1, the Concacaf Champions Cup, and Liga MX home games of nine clubs."
  },
  {
    id: "hbo-max",
    name: "HBO Max",
    shortName: "HBO Max",
    url: "https://www.hbomax.com/",
    app: "https://www.hbomax.com/sports",
    kind: "subscription",
    blurb: "The other half of the Champions League and the Premier League, and the FA Cup. Some games are also on TNT."
  },
  {
    id: "disney-plus",
    name: "Disney+ Premium (ESPN)",
    shortName: "Disney+",
    url: "https://www.disneyplus.com/es-mx",
    app: "https://www.disneyplus.com/",
    kind: "subscription",
    blurb: "Serie A, the Eredivisie, the Carabao Cup, Copa Libertadores, half of the Europa League, and home games of Atl\xE9tico San Luis."
  },
  {
    id: "prime-video",
    name: "Prime Video",
    shortName: "Prime Video",
    url: "https://www.primevideo.com/",
    kind: "subscription",
    blurb: "Every home game of Chivas, and selected games of the Mexico national team."
  },
  {
    id: "apple-tv-mls",
    name: "Apple TV",
    shortName: "Apple TV",
    url: "https://tv.apple.com/mx",
    kind: "subscription",
    blurb: "Every MLS game and most of the Leagues Cup."
  },
  {
    id: "netflix",
    name: "Netflix",
    shortName: "Netflix",
    url: "https://www.netflix.com/",
    app: "https://www.netflix.com/browse",
    kind: "subscription",
    blurb: "The 2027 Gold Cup and the Concacaf Nations League finals."
  },
  {
    id: "sky-mx",
    name: "Sky Sports (Sky or izzi)",
    shortName: "Sky Sports",
    url: "https://www.sky.com.mx/",
    kind: "subscription",
    blurb: "Every La Liga game. It comes with Sky and izzi; no streaming app sells it on its own."
  },
  {
    id: "cable-mx",
    name: "Pay TV (izzi, Totalplay, Megacable\u2026)",
    shortName: "Pay TV",
    url: "https://www.tudn.com/mx",
    channelApps: true,
    kind: "bundle",
    blurb: "A TV package with the TUDN, ESPN, FOX and TNT channels. Packages differ, so check yours."
  },
  {
    id: "canal5",
    name: "Canal 5",
    shortName: "Canal 5",
    url: "https://www.tudn.com/mx",
    kind: "free",
    blurb: "Mexico national team games, and selected Liga MX and La Liga games. Free on open TV."
  },
  {
    id: "azteca7",
    name: "Azteca 7",
    shortName: "Azteca 7",
    url: "https://www.tvazteca.com/aztecadeportes/",
    kind: "free",
    blurb: "Home games of Tigres, Puebla, Ju\xE1rez and Atlante, and Mexico national team games. Free on open TV."
  },
  {
    id: "claro-sports",
    name: "Claro Sports",
    shortName: "Claro Sports",
    url: "https://www.clarosports.com/",
    kind: "free",
    blurb: "Half of the Europa League and Conference League, free on its YouTube channel."
  },
  {
    id: "tubi",
    name: "Tubi",
    shortName: "Tubi",
    url: "https://tubitv.com/",
    kind: "free",
    blurb: "Selected Liga MX Femenil games."
  },
  { id: "tudn", name: "TUDN", shortName: "TUDN", url: "https://www.tudn.com/mx", kind: "linear", blurb: "Pay-TV channel. Its Liga MX games are also on ViX Premium." },
  { id: "tnt", name: "TNT", shortName: "TNT", url: "https://www.hbomax.com/", app: "https://www.hbomax.com/sports", kind: "linear", blurb: "Pay-TV channel with some of HBO Max's games." }
];
var CARRIED_BY2 = {
  tudn: ["cable-mx", "sky-mx"],
  tnt: ["cable-mx"]
};
var MAP2 = {
  epl: [split("hbo-max"), split("fox"), some("tnt")],
  ucl: [split("hbo-max"), split("fox"), some("tnt")],
  laliga: [one("sky-mx"), some("canal5")],
  seriea: [one("disney-plus")],
  bundesliga: [one("fox")],
  ligue1: [one("fox")],
  eredivisie: [one("disney-plus")],
  mls: [one("apple-tv-mls")],
  leaguescup: [one("apple-tv-mls")],
  // Cups and continental competitions
  uel: [split("disney-plus"), split("claro-sports")],
  uecl: [split("disney-plus"), split("claro-sports")],
  facup: [one("hbo-max")],
  eflcup: [one("disney-plus")],
  championship: [some("disney-plus")],
  dfbpokal: [some("disney-plus")],
  argprimera: [some("disney-plus")],
  concacafcc: [one("fox")],
  libertadores: [one("disney-plus")],
  sudamericana: [one("disney-plus")],
  // National teams
  goldcup: [one("netflix")],
  concacafnations: [some("netflix")],
  // Women's competitions
  femenil: [some("univision"), some("disney-plus"), some("tubi")]
};
function ligaMxRoutes(fixture) {
  const home = (getTeam(fixture.homeTeamId)?.name ?? "").normalize("NFD").replace(new RegExp("\\p{Mn}", "gu"), "").toLowerCase();
  if (/guadalajara|chivas/.test(home)) return [one("prime-video")];
  if (/san luis/.test(home)) return [one("disney-plus"), some("univision")];
  if (/tigres|puebla|juarez/.test(home)) return [one("azteca7"), one("fox")];
  if (/atlante/.test(home)) return [one("azteca7")];
  if (/leon|necaxa|pachuca|queretaro|tijuana/.test(home)) return [one("fox")];
  if (/america|cruz azul/.test(home)) return [one("univision"), one("tudn"), some("canal5")];
  if (/toluca/.test(home)) return [one("univision"), one("tudn"), some("azteca7"), some("fox")];
  if (/pumas|u\.?n\.?a\.?m|monterrey|atlas|santos/.test(home)) return [one("univision"), one("tudn")];
  return [some("univision"), some("fox")];
}
function routes2(fixture) {
  if (fixture.leagueId === "ligamx") return ligaMxRoutes(fixture);
  if (/^friendl/i.test(fixture.leagueName)) {
    const names = [getTeam(fixture.homeTeamId)?.name, getTeam(fixture.awayTeamId)?.name].map((n) => (n ?? "").toLowerCase());
    return names.includes("mexico") ? [one("canal5"), one("azteca7"), some("univision"), some("prime-video")] : [];
  }
  return MAP2[fixture.leagueId] ?? [];
}
var MX = {
  country: "mx",
  name: "Mexico",
  place: "Mexico",
  season: "2026-27",
  reviewedOn: "2026-12-21",
  perGame: false,
  noListing: "Not listed for Mexico yet",
  usual: "This competition's usual home in Mexico.",
  providers: PROVIDERS2,
  carriedBy: CARRIED_BY2,
  ownApp: [],
  routes: routes2,
  map: MAP2,
  alsoShown: ["ligamx", "l10"]
};

// src/data/rights/us.ts
init_define_import_meta_env();
var PROVIDERS3 = [
  /* ---------- Streaming apps ---------- */
  {
    id: "peacock",
    name: "Peacock",
    shortName: "Peacock",
    url: "https://www.peacocktv.com/sports/premier-league",
    app: "https://www.peacocktv.com/watch/home",
    kind: "subscription",
    blurb: "About half of Premier League games live, plus every game shown on NBC. Games on USA Network are not here live."
  },
  {
    id: "paramount-plus",
    name: "Paramount+",
    shortName: "Paramount+",
    url: "https://www.paramountplus.com/sports/",
    app: "https://www.paramountplus.com/",
    kind: "subscription",
    blurb: "Champions League, Europa League, Serie A, the Carabao Cup, England's Women's Super League and the Concacaf Champions Cup."
  },
  {
    id: "espn-plus",
    name: "ESPN+ (ESPN Select)",
    shortName: "ESPN+",
    url: "https://www.espn.com/watch/",
    kind: "subscription",
    blurb: "La Liga, Eredivisie, the FA Cup and Copa del Rey, in the ESPN app."
  },
  {
    id: "espn-unlimited",
    name: "ESPN Unlimited",
    shortName: "ESPN Unlimited",
    url: "https://www.espn.com/watch/",
    kind: "subscription",
    blurb: "Everything in ESPN+, plus games on ESPN, ESPN2, ESPN Deportes and ABC, in the ESPN app."
  },
  {
    id: "apple-tv-mls",
    name: "Apple TV",
    shortName: "Apple TV",
    url: "https://tv.apple.com/us/channel/mls",
    kind: "subscription",
    blurb: "Every MLS game and the Leagues Cup, included with a standard Apple TV subscription."
  },
  {
    id: "fox",
    name: "FOX One",
    shortName: "FOX One",
    url: "https://www.fox.com/sports/",
    kind: "subscription",
    blurb: "Every game on FOX, FS1, FS2 and FOX Deportes: national-team tournaments, European qualifiers and the Concacaf Nations League."
  },
  {
    id: "hbo-max",
    name: "HBO Max",
    shortName: "HBO Max",
    url: "https://www.hbomax.com/sports",
    kind: "subscription",
    blurb: "U.S. national team games shown on TNT, TBS and truTV."
  },
  {
    id: "univision",
    name: "ViX",
    shortName: "ViX",
    url: "https://vix.com/",
    app: "https://vix.com/deportes",
    kind: "subscription",
    es: true,
    blurb: "In Spanish: most Liga MX clubs, plus games shown on Univision, UniM\xE1s and TUDN."
  },
  {
    id: "dazn",
    name: "DAZN",
    shortName: "DAZN",
    url: "https://www.dazn.com/",
    kind: "subscription",
    blurb: "FIFA Club World Cup and selected Champions League games."
  },
  {
    id: "bein",
    name: "beIN SPORTS",
    shortName: "beIN",
    url: "https://www.beinsports.com/us/",
    kind: "subscription",
    blurb: "Ligue 1, Copa Libertadores and the Turkish S\xFCper Lig. Also inside Fubo and Fanatiz."
  },
  {
    id: "fanatiz",
    name: "Fanatiz",
    shortName: "Fanatiz",
    url: "https://www.fanatiz.com/",
    kind: "subscription",
    blurb: "The beIN SPORTS channels and Argentina's league, mostly in Spanish."
  },
  {
    id: "prime-video",
    name: "Prime Video",
    shortName: "Prime Video",
    url: "https://www.amazon.com/gp/video/storefront",
    app: "https://www.primevideo.com/",
    kind: "subscription",
    blurb: "Friday NWSL games, and a few others a season. Shown on a game when it is listed there."
  },
  {
    id: "netflix",
    name: "Netflix",
    shortName: "Netflix",
    url: "https://www.netflix.com/",
    app: "https://www.netflix.com/browse",
    kind: "subscription",
    blurb: "The Women's World Cup, June 24 to July 25, 2027."
  },
  /* ---------- TV packages: one tick covers the channels they carry ---------- */
  {
    id: "youtube-tv",
    name: "YouTube TV",
    shortName: "YouTube TV",
    url: "https://tv.youtube.com/",
    app: "https://tv.youtube.com/live",
    kind: "bundle",
    blurb: "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision."
  },
  {
    id: "hulu-live",
    name: "Hulu + Live TV",
    shortName: "Hulu Live",
    url: "https://www.hulu.com/live-tv",
    app: "https://www.hulu.com/hub/sports",
    kind: "bundle",
    blurb: "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision. Includes ESPN+."
  },
  {
    id: "fubo",
    name: "Fubo",
    shortName: "Fubo",
    url: "https://www.fubo.tv/",
    kind: "bundle",
    blurb: "Carries NBC, CBS, FOX, FS1, the ESPN channels, Telemundo and beIN SPORTS. No USA Network and no TNT."
  },
  {
    id: "sling-blue",
    name: "Sling Blue",
    shortName: "Sling Blue",
    url: "https://www.sling.com/",
    app: "https://watch.sling.com/",
    kind: "bundle",
    blurb: "Carries USA Network, FS1, TNT and TBS. NBC and FOX only in some cities."
  },
  {
    id: "sling-orange",
    name: "Sling Orange",
    shortName: "Sling Orange",
    url: "https://www.sling.com/",
    app: "https://watch.sling.com/",
    kind: "bundle",
    blurb: "Carries ESPN, ESPN2, TNT and TBS."
  },
  {
    id: "directv",
    name: "DIRECTV",
    shortName: "DIRECTV",
    url: "https://www.directv.com/",
    app: "https://stream.directv.com/",
    kind: "bundle",
    blurb: "Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels and TNT."
  },
  {
    id: "cable",
    name: "Cable or satellite TV",
    shortName: "Cable",
    url: "https://www.nbcsports.com/soccer/premier-league",
    channelApps: true,
    kind: "bundle",
    blurb: "A regular TV package with the main broadcast and sports channels."
  },
  /* ---------- Free ---------- */
  {
    id: "fandango",
    name: "Fandango at Home",
    shortName: "Fandango",
    url: "https://athome.fandango.com/",
    kind: "free",
    blurb: "Most Bundesliga games, free."
  },
  {
    id: "onefootball",
    name: "OneFootball",
    shortName: "OneFootball",
    url: "https://onefootball.com/",
    app: "https://onefootball.com/en/matches",
    kind: "free",
    blurb: "MLS NEXT Pro, live and free."
  },
  {
    id: "tubi",
    name: "Tubi",
    shortName: "Tubi",
    url: "https://tubitv.com/",
    kind: "free",
    blurb: "Selected Ligue 1 games from beIN, free."
  },
  {
    id: "golazo",
    name: "CBS Sports Golazo Network",
    shortName: "Golazo",
    url: "https://www.cbssports.com/watch/golazo-network/",
    kind: "free",
    blurb: "A free soccer channel from CBS with selected live games."
  },
  /* ---------- TV channels ---------- */
  { id: "nbc", name: "NBC", shortName: "NBC", url: "https://www.nbcsports.com/soccer/premier-league", app: "https://www.nbc.com/live", kind: "linear", blurb: "Broadcast TV. Free with an antenna. Its Premier League games also stream on Peacock." },
  { id: "usa-network", name: "USA Network", shortName: "USA Network", url: "https://www.nbcsports.com/soccer/premier-league", app: "https://www.usanetwork.com/", kind: "linear", blurb: "The cable home of the Premier League: around half the games, not on Peacock live." },
  { id: "nbcsn", name: "NBC Sports Network", shortName: "NBCSN", url: "https://www.nbcsports.com/soccer/premier-league", kind: "linear", blurb: "Shows some of the games that are otherwise only on Peacock." },
  { id: "telemundo", name: "Telemundo", shortName: "Telemundo", url: "https://www.telemundo.com/deportes", kind: "linear", es: true, blurb: "In Spanish. Broadcast TV, free with an antenna." },
  { id: "universo", name: "Universo", shortName: "Universo", url: "https://www.telemundo.com/deportes", kind: "linear", es: true, blurb: "In Spanish. Cable channel from Telemundo." },
  { id: "cbs", name: "CBS", shortName: "CBS", url: "https://www.cbssports.com/soccer/", kind: "linear", blurb: "Broadcast TV. Free with an antenna." },
  { id: "cbs-sports", name: "CBS Sports Network", shortName: "CBS Sports Network", url: "https://www.cbssports.com/soccer/", kind: "linear", blurb: "Cable channel with selected Champions League and Serie A games." },
  { id: "fox-tv", name: "FOX", shortName: "FOX", url: "https://www.foxsports.com/soccer", app: "https://www.foxsports.com/live/fox", kind: "linear", blurb: "Broadcast TV. Free with an antenna." },
  { id: "fs1", name: "FS1", shortName: "FS1", url: "https://www.foxsports.com/soccer", app: "https://www.foxsports.com/live/fs1", kind: "linear", blurb: "FOX Sports cable channel." },
  { id: "fs2", name: "FS2", shortName: "FS2", url: "https://www.foxsports.com/soccer", app: "https://www.foxsports.com/live/fs2", kind: "linear", blurb: "FOX Sports cable channel." },
  { id: "fox-deportes", name: "FOX Deportes", shortName: "FOX Deportes", url: "https://www.foxdeportes.com/", kind: "linear", es: true, blurb: "In Spanish. FOX Sports cable channel." },
  { id: "espn", name: "ESPN", shortName: "ESPN", url: "https://www.espn.com/watch/", kind: "linear", blurb: "Cable channel." },
  { id: "espn2", name: "ESPN2", shortName: "ESPN2", url: "https://www.espn.com/watch/", kind: "linear", blurb: "Cable channel." },
  { id: "espn-deportes", name: "ESPN Deportes", shortName: "ESPN Deportes", url: "https://www.espn.com/watch/", kind: "linear", es: true, blurb: "In Spanish. Cable channel." },
  { id: "abc", name: "ABC", shortName: "ABC", url: "https://www.espn.com/watch/", kind: "linear", blurb: "Broadcast TV. Free with an antenna." },
  { id: "tnt", name: "TNT", shortName: "TNT", url: "https://www.tntdrama.com/sports", kind: "linear", blurb: "Cable channel. Its soccer also streams on HBO Max." },
  { id: "tbs", name: "TBS", shortName: "TBS", url: "https://www.tbs.com/sports", kind: "linear", blurb: "Cable channel. Its soccer also streams on HBO Max." },
  { id: "trutv", name: "truTV", shortName: "truTV", url: "https://www.trutv.com/sports", kind: "linear", blurb: "Cable channel. Its soccer also streams on HBO Max." },
  { id: "univision-tv", name: "Univision", shortName: "Univision", url: "https://www.tudn.com/", kind: "linear", es: true, blurb: "In Spanish. Broadcast TV, free with an antenna." },
  { id: "unimas", name: "UniM\xE1s", shortName: "UniM\xE1s", url: "https://www.tudn.com/", kind: "linear", es: true, blurb: "In Spanish. Broadcast TV, free with an antenna." },
  { id: "tudn", name: "TUDN", shortName: "TUDN", url: "https://www.tudn.com/", kind: "linear", es: true, blurb: "In Spanish. Cable sports channel from Univision." }
];
var CARRIED_BY3 = {
  nbc: ["youtube-tv", "hulu-live", "fubo", "directv", "cable"],
  "usa-network": ["youtube-tv", "hulu-live", "sling-blue", "directv", "cable"],
  nbcsn: ["youtube-tv", "fubo"],
  telemundo: ["youtube-tv", "hulu-live", "fubo", "cable"],
  universo: ["hulu-live", "fubo"],
  cbs: ["youtube-tv", "hulu-live", "fubo", "directv", "cable"],
  "cbs-sports": ["youtube-tv", "hulu-live", "fubo"],
  "fox-tv": ["fox", "youtube-tv", "hulu-live", "fubo", "directv", "cable"],
  fs1: ["fox", "youtube-tv", "hulu-live", "fubo", "sling-blue", "directv", "cable"],
  fs2: ["fox", "youtube-tv", "hulu-live", "fubo"],
  "fox-deportes": ["fox"],
  espn: ["espn-unlimited", "youtube-tv", "hulu-live", "fubo", "sling-orange", "directv", "cable"],
  espn2: ["espn-unlimited", "youtube-tv", "hulu-live", "fubo", "sling-orange", "directv", "cable"],
  "espn-deportes": ["espn-unlimited"],
  abc: ["espn-unlimited", "youtube-tv", "hulu-live", "fubo", "directv", "cable"],
  tnt: ["hbo-max", "youtube-tv", "hulu-live", "sling-blue", "sling-orange", "directv", "cable"],
  tbs: ["hbo-max", "youtube-tv", "hulu-live", "sling-blue", "sling-orange", "directv", "cable"],
  trutv: ["hbo-max", "youtube-tv", "hulu-live", "sling-blue", "directv", "cable"],
  "univision-tv": ["univision", "youtube-tv", "hulu-live", "cable"],
  unimas: ["univision", "youtube-tv", "hulu-live"],
  tudn: ["univision", "youtube-tv", "hulu-live"],
  // Services that sit inside other services.
  "espn-plus": ["espn-unlimited", "hulu-live", "fubo", "directv"],
  bein: ["fubo", "fanatiz"]
};
var FOX_SPLIT = [split("fs1"), split("fs2"), split("fox-tv"), some("univision")];
var LEAGUE_ROUTES = {
  mls: [one("apple-tv-mls"), some("fs1")],
  // NBC splits every round: roughly half on Peacock, half on USA Network, a few on NBC (which Peacock also streams).
  epl: [split("peacock"), split("usa-network"), some("nbc"), some("telemundo"), some("universo")],
  laliga: [one("espn-plus"), some("espn-deportes")],
  seriea: [one("paramount-plus"), some("cbs-sports")],
  ligue1: [one("bein"), some("tubi")],
  ucl: [one("paramount-plus"), some("cbs-sports"), some("dazn"), some("univision")],
  bundesliga: [one("fandango"), some("usa-network")],
  eredivisie: [one("espn-plus")],
  primeira: [one("paramount-plus")],
  // Cups and continental competitions
  eflcup: [one("paramount-plus")],
  facup: [one("espn-plus")],
  communityshield: [one("espn-plus")],
  uel: [one("paramount-plus"), some("cbs-sports"), some("univision")],
  uecl: [one("paramount-plus"), some("univision")],
  uefasupercup: [one("paramount-plus")],
  copadelrey: [one("espn-plus"), some("espn-deportes")],
  supercopa: [one("espn-plus")],
  coppaitalia: [one("paramount-plus")],
  supercoppa: [one("paramount-plus")],
  dfbpokal: [one("espn-plus")],
  leaguescup: [one("apple-tv-mls"), some("univision")],
  usopencup: [one("paramount-plus")],
  brasileirao: [one("paramount-plus")],
  spfl: [one("paramount-plus")],
  superlig: [one("bein")],
  argprimera: [one("paramount-plus"), some("fanatiz")],
  saudipro: [one("fubo")],
  // England's second division: selected games only, so nothing is claimed until a game is listed.
  championship: [some("paramount-plus"), some("cbs-sports")],
  // Women's competitions
  wsl: [one("paramount-plus"), some("cbs-sports")],
  wwc: [one("netflix")],
  uwcl: [one("paramount-plus"), some("cbs-sports"), some("espn-plus")],
  // National-team competitions
  worldcup: [split("fox-tv"), split("fs1"), some("telemundo")],
  euros: FOX_SPLIT,
  copaamerica: [],
  goldcup: FOX_SPLIT,
  uefanations: FOX_SPLIT,
  concacafnations: FOX_SPLIT,
  // CBS and Paramount+ hold the Champions Cup from the 2027 edition (first games in February) through 2030.
  concacafcc: [one("paramount-plus"), some("cbs"), some("cbs-sports")],
  wcquefa: FOX_SPLIT,
  wcqconcacaf: [one("paramount-plus")],
  wcqconmebol: [],
  clubworldcup: [one("dazn")],
  libertadores: [one("bein")]
};
function ligaMxRoutes2(fixture) {
  const home = (getTeam(fixture.homeTeamId)?.name ?? "").toLowerCase();
  if (/monterrey|tijuana|santos/.test(home)) return [split("fs1"), split("fs2"), split("fox-deportes")];
  if (/guadalajara|chivas/.test(home)) return [one("telemundo"), some("universo")];
  return [one("univision"), some("tudn"), some("paramount-plus")];
}
function friendlyRoutes(fixture) {
  const names = [getTeam(fixture.homeTeamId)?.name, getTeam(fixture.awayTeamId)?.name].map((n) => (n ?? "").toLowerCase());
  if (names[0] === "usa") return [split("tnt"), split("tbs"), split("trutv"), some("telemundo"), some("universo")];
  if (names.includes("mexico")) return [one("univision"), some("tudn")];
  return [];
}
function routes3(fixture) {
  if (fixture.leagueId === "ligamx") return ligaMxRoutes2(fixture);
  if (/^friendl/i.test(fixture.leagueName)) return friendlyRoutes(fixture);
  if (/mls next pro/i.test(fixture.leagueName)) return [one("onefootball")];
  return LEAGUE_ROUTES[fixture.leagueId] ?? [];
}
var US = {
  country: "us",
  name: "United States",
  place: "the U.S.",
  season: "2026-27",
  reviewedOn: "2026-12-21",
  perGame: true,
  noListing: "No U.S. listing yet",
  usual: "This competition's usual U.S. home.",
  providers: PROVIDERS3,
  carriedBy: CARRIED_BY3,
  // A streaming service that comes included with a package (ESPN+ with Hulu + Live TV, Fubo or DIRECTV) is still
  // watched in its own app, signed in with that package, so the button keeps pointing at the service.
  ownApp: ["espn-plus"],
  routes: routes3,
  map: LEAGUE_ROUTES,
  // Homes that depend on the clubs playing, or that the listings name game by game.
  alsoShown: ["ligamx", "nwsl", "wusl", "femenil", "sudamericana", "l10", "l667", "l909"]
};

// src/data/rights/index.ts
var BOOKS = { us: US, ca: CA, mx: MX };
var COUNTRIES = ["us", "ca", "mx"];
function isCountry(value) {
  return typeof value === "string" && value in BOOKS;
}

// src/data/watch.ts
init_define_import_meta_env();
var book = BOOKS.us;
function setCountry(country) {
  book = BOOKS[country];
}
function currentBook() {
  return book;
}
var byId2 = new Map(COUNTRIES.map((c) => [c, new Map(BOOKS[c].providers.map((p) => [p.id, p]))]));
function providerOf(id) {
  return byId2.get(book.country).get(id);
}
var carriersOf = (id) => book.carriedBy[id] ?? [];
var LISTING_NAMES = {
  peacock: "peacock",
  nbc: "nbc",
  "usa net": "usa-network",
  "usa network": "usa-network",
  usa: "usa-network",
  nbcsn: "nbcsn",
  "nbc sports network": "nbcsn",
  tele: "telemundo",
  telemundo: "telemundo",
  universo: "universo",
  "paramount+": "paramount-plus",
  cbs: "cbs",
  cbssn: "cbs-sports",
  "cbs sports network": "cbs-sports",
  golazo: "golazo",
  "cbs sports golazo network": "golazo",
  "espn+": "espn-plus",
  "espn select": "espn-plus",
  "espn unlimited": "espn-unlimited",
  "espn unlmtd": "espn-unlimited",
  espn: "espn",
  espn2: "espn2",
  "espn deportes": "espn-deportes",
  abc: "abc",
  fox: "fox-tv",
  fs1: "fs1",
  fs2: "fs2",
  "fox deportes": "fox-deportes",
  "fox one": "fox",
  "apple tv": "apple-tv-mls",
  "apple tv+": "apple-tv-mls",
  "mls season pass": "apple-tv-mls",
  "bein sports": "bein",
  bein: "bein",
  fandango: "fandango",
  tnt: "tnt",
  tbs: "tbs",
  trutv: "trutv",
  "hbo max": "hbo-max",
  max: "hbo-max",
  univision: "univision-tv",
  unimas: "unimas",
  "unim\xE1s": "unimas",
  tudn: "tudn",
  vix: "univision",
  dazn: "dazn",
  "prime video": "prime-video",
  "amazon prime video": "prime-video",
  netflix: "netflix",
  tubi: "tubi",
  onefootball: "onefootball",
  fanatiz: "fanatiz",
  fubo: "fubo",
  "fubo sports": "fubo"
};
function broadcastFromListing(name) {
  const clean = name.trim();
  if (!clean) return null;
  const id = LISTING_NAMES[clean.toLowerCase()];
  return id ? { id } : { id: "other-tv", name: clean };
}
function availabilityFor(status) {
  if (status === "final") return "replay";
  if (status === "live") return "live";
  if (status === "scheduled") return "upcoming";
  return "unknown";
}
var inOwnApp = (id) => book.ownApp.includes(id);
function tongue(d) {
  return d.es ? " (Spanish)" : d.fr ? " (French)" : "";
}
function reach(id, owned) {
  if (owned.has(id)) return { owned: true };
  const carrier = carriersOf(id).find((c) => owned.has(c));
  return carrier ? { owned: true, via: providerOf(carrier) } : { owned: false };
}
function noteFor(d) {
  const lead = d.es ? "Spanish-language. " : d.fr ? "French-language. " : "";
  if (d.some) return `${lead}Shows some games of this competition. Not confirmed for this one.`;
  if (d.kind === "free") return `${lead}No subscription needed.`;
  if (d.owned && d.via && inOwnApp(d.id)) {
    return `${lead}Included with ${d.via.shortName}, which you marked as yours. Watch in the ${d.shortName.replace("+", "")} app, signed in with ${d.via.shortName}.`;
  }
  if (d.owned && d.via) return `${lead}On ${d.via.shortName}, which you marked as yours. We can't check your account.`;
  if (d.owned) return `${lead}On a service you marked as yours. We can't check your account.`;
  if (d.carriers?.length) {
    return d.kind === "linear" ? `${lead}A TV channel. Carried by ${d.carriers.join(", ")}.` : `${lead}Not in your apps. Also inside ${d.carriers.join(", ")}.`;
  }
  if (d.id === "other-tv") return `${lead}Named in the listing for this game. We don't know this outlet well enough to say what it costs.`;
  return d.kind === "linear" ? `${lead}A TV channel. Needs an antenna or a TV package.` : `${lead}Not in your apps.`;
}
function plan(fixture, subscribed) {
  const owned = new Set(subscribed);
  const listed = book.perGame && Boolean(fixture.broadcasts?.length);
  let routes4;
  if (listed) {
    routes4 = fixture.broadcasts.map((b) => ({ id: b.id, name: b.name, page: b.page }));
    if (fixture.leagueId === "epl" && routes4.some((r) => r.id === "nbc") && !routes4.some((r) => r.id === "peacock")) {
      routes4.push({ id: "peacock" });
    }
    if (fixture.broadcasts.some((b) => b.by)) {
      for (const r of book.routes(fixture)) if (r.some && providerOf(r.id)?.es && !routes4.some((x) => x.id === r.id)) routes4.push(r);
    }
  } else {
    routes4 = book.routes(fixture);
  }
  const availability = routes4.length ? availabilityFor(fixture.status) : "unknown";
  const seen = /* @__PURE__ */ new Set();
  const destinations = [];
  for (const route of routes4) {
    const key = route.id === "other-tv" ? `other:${route.name}` : route.id;
    if (seen.has(key)) continue;
    seen.add(key);
    const provider = providerOf(route.id);
    const how = route.id === "other-tv" ? { owned: false } : reach(route.id, owned);
    const dest = {
      id: route.id,
      name: provider?.name ?? route.name ?? "TV",
      shortName: provider?.shortName ?? route.name ?? "TV",
      url: provider?.url ?? "https://www.google.com/search?q=" + encodeURIComponent(`${route.name ?? ""} live stream`),
      app: provider?.app,
      page: route.page,
      kind: provider?.kind ?? "linear",
      availability,
      note: "",
      owned: how.owned && !route.some,
      via: how.owned && how.via && !route.some ? { id: how.via.id, shortName: how.via.shortName, url: how.via.url, app: how.via.app, channelApps: how.via.channelApps } : void 0,
      carriers: carriersOf(route.id).map((c) => providerOf(c)?.shortName ?? c),
      es: provider?.es,
      fr: provider?.fr,
      some: route.some,
      listed: listed && !route.some
    };
    dest.note = noteFor(dest);
    destinations.push(dest);
  }
  const rank = (d) => d.some ? 6 : d.owned && !tongue(d) ? d.kind === "linear" ? 1 : 0 : d.kind === "free" && !tongue(d) ? 2 : d.owned ? 3 : tongue(d) ? 5 : 4;
  const ordered = destinations.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d) - rank(b.d) || a.i - b.i).map((x) => x.d);
  const splitIds = listed ? [] : routes4.filter((r) => r.split).map((r) => r.id);
  return { destinations: ordered, listed, splitIds };
}
var UNKNOWN = (fixture) => ({
  id: "unknown",
  name: "Unknown",
  shortName: "Unknown",
  url: "https://www.google.com/search?q=" + encodeURIComponent(`${fixture.leagueName} where to watch`),
  kind: "subscription",
  availability: "unknown",
  note: `No channel or app in ${book.place} has been listed for this game yet.`
});
function destinationsForFixture(fixture, subscribed) {
  const { destinations } = plan(fixture, subscribed);
  return destinations.length ? destinations : [UNKNOWN(fixture)];
}
function doorOf(d, mine) {
  if (!mine) return { shortName: d.shortName, url: d.url };
  const inside = d.via && !d.via.channelApps && !inOwnApp(d.id) ? d.via : null;
  return inside ? { shortName: inside.shortName, url: inside.app ?? inside.url } : { shortName: d.shortName, url: d.app ?? d.url, page: d.page };
}
function access(state, destination, label, where = destination.shortName) {
  const door = doorOf(destination, state === "owned" || state === "free");
  return { state, destination, label, openName: door.shortName, openUrl: door.url, gameUrl: door.page, where };
}
function accessFor(fixture, subscribed) {
  const { destinations, splitIds } = plan(fixture, subscribed);
  if (destinations.length === 0) {
    return access("unknown", UNKNOWN(fixture), book.noListing, "not confirmed yet");
  }
  const full = destinations.filter((d) => !d.some);
  const options = full.filter((d) => splitIds.includes(d.id));
  if (options.length) {
    const names = options.map((d) => d.shortName);
    const either = names.length > 2 ? `${names.slice(0, 2).join(", ")} or ${names[2]}` : names.join(" or ");
    if (options.every((d) => d.owned)) {
      const carrier = options[0].via?.shortName;
      const sameCarrier = Boolean(carrier) && options.every((d) => d.via?.shortName === carrier);
      const label = sameCarrier ? carrier : names.slice(0, 2).join(" or ");
      return access("owned", options[0], `In your apps \xB7 ${label}`, sameCarrier ? `${either} (on ${carrier})` : either);
    }
    const first = options.find((d) => d.owned) ?? options[0];
    if (!book.perGame) return access("pending", first, `${names.slice(0, 2).join(" or ")}`, either);
    return access("pending", first, `${names.slice(0, 2).join(" or ")} \xB7 not set yet`, `${either} (channel not set yet)`);
  }
  const whereOf = (d) => (d.via ? `${d.shortName} (${inOwnApp(d.id) ? "with" : "on"} ${d.via.shortName})` : d.shortName) + tongue(d);
  const mine = full.find((d) => d.owned && !tongue(d)) ?? null;
  if (mine) return access("owned", mine, `In your apps \xB7 ${mine.shortName}`, whereOf(mine));
  const free = full.find((d) => d.kind === "free" && !tongue(d));
  if (free) return access("free", free, `Free on ${free.shortName}`, free.shortName);
  const mineOther = full.find((d) => d.owned);
  if (mineOther) return access("owned", mineOther, `In your apps \xB7 ${mineOther.shortName}${tongue(mineOther)}`, whereOf(mineOther));
  const freeOther = full.find((d) => d.kind === "free");
  if (freeOther) return access("free", freeOther, `Free on ${freeOther.shortName}${tongue(freeOther)}`, whereOf(freeOther));
  const need = full.find((d) => !tongue(d) && d.kind !== "linear") ?? full.find((d) => !tongue(d)) ?? full[0];
  if (!need) {
    return access("unknown", UNKNOWN(fixture), book.noListing, "not confirmed yet");
  }
  if (need.id === "other-tv") return access("missing", need, `On ${need.shortName}`, whereOf(need));
  return access("missing", need, `Needs ${need.shortName}${tongue(need)}`, whereOf(need));
}

// src/lib/alertText.ts
init_define_import_meta_env();

// src/lib/time.ts
init_define_import_meta_env();

// src/lib/zones.ts
init_define_import_meta_env();
var UNITED_STATES = [
  ["America/New_York", "Eastern \xB7 New York, Miami"],
  ["America/Chicago", "Central \xB7 Chicago, Houston"],
  ["America/Denver", "Mountain \xB7 Denver"],
  ["America/Phoenix", "Arizona \xB7 Phoenix"],
  ["America/Los_Angeles", "Pacific \xB7 Los Angeles, Seattle"],
  ["America/Anchorage", "Alaska \xB7 Anchorage"],
  ["Pacific/Honolulu", "Hawaii \xB7 Honolulu"],
  ["America/Puerto_Rico", "Puerto Rico \xB7 San Juan"]
];
var CANADA = [
  ["America/Toronto", "Eastern \xB7 Toronto, Montreal"],
  ["America/Winnipeg", "Central \xB7 Winnipeg"],
  ["America/Regina", "Saskatchewan \xB7 Regina"],
  ["America/Edmonton", "Mountain \xB7 Calgary, Edmonton"],
  ["America/Vancouver", "Pacific \xB7 Vancouver"],
  ["America/Halifax", "Atlantic \xB7 Halifax"],
  ["America/St_Johns", "Newfoundland \xB7 St. John\u2019s"]
];
var MEXICO = [
  ["America/Mexico_City", "Mexico City, Guadalajara, Monterrey"],
  ["America/Cancun", "Canc\xFAn"],
  ["America/Mazatlan", "Mazatl\xE1n, La Paz"],
  ["America/Hermosillo", "Hermosillo"],
  ["America/Ciudad_Juarez", "Ciudad Ju\xE1rez"],
  ["America/Tijuana", "Tijuana"]
];
var ELSEWHERE = [
  [
    "Caribbean and Central America",
    [
      ["America/Santo_Domingo", "Santo Domingo"],
      ["America/Havana", "Havana"],
      ["America/Jamaica", "Kingston"],
      ["America/Port_of_Spain", "Port of Spain"],
      ["America/Guatemala", "Guatemala City"],
      ["America/El_Salvador", "San Salvador"],
      ["America/Tegucigalpa", "Tegucigalpa"],
      ["America/Costa_Rica", "San Jos\xE9, Costa Rica"],
      ["America/Panama", "Panama City"]
    ]
  ],
  [
    "South America",
    [
      ["America/Bogota", "Bogot\xE1"],
      ["America/Caracas", "Caracas"],
      ["America/Guayaquil", "Quito, Guayaquil"],
      ["America/Lima", "Lima"],
      ["America/La_Paz", "La Paz, Bolivia"],
      ["America/Santiago", "Santiago"],
      ["America/Asuncion", "Asunci\xF3n"],
      ["America/Buenos_Aires", "Buenos Aires"],
      ["America/Montevideo", "Montevideo"],
      ["America/Sao_Paulo", "S\xE3o Paulo, Rio de Janeiro"]
    ]
  ],
  [
    "Europe",
    [
      ["Europe/London", "London, Dublin"],
      ["Europe/Lisbon", "Lisbon"],
      ["Atlantic/Canary", "Canary Islands"],
      ["Europe/Madrid", "Madrid, Barcelona"],
      ["Europe/Paris", "Paris"],
      ["Europe/Brussels", "Brussels, Amsterdam"],
      ["Europe/Berlin", "Berlin, Munich"],
      ["Europe/Rome", "Rome, Milan"],
      ["Europe/Stockholm", "Stockholm, Copenhagen, Oslo"],
      ["Europe/Warsaw", "Warsaw"],
      ["Europe/Athens", "Athens"],
      ["Europe/Kiev", "Kyiv"],
      ["Europe/Istanbul", "Istanbul"],
      ["Europe/Moscow", "Moscow"]
    ]
  ],
  [
    "Africa and the Middle East",
    [
      ["Africa/Casablanca", "Casablanca"],
      ["Africa/Abidjan", "Abidjan, Accra, Dakar"],
      ["Africa/Lagos", "Lagos, Algiers, Tunis"],
      ["Africa/Cairo", "Cairo"],
      ["Africa/Johannesburg", "Johannesburg"],
      ["Africa/Nairobi", "Nairobi"],
      ["Asia/Riyadh", "Riyadh, Doha"],
      ["Asia/Dubai", "Dubai"]
    ]
  ],
  [
    "Asia and Oceania",
    [
      ["Asia/Karachi", "Karachi"],
      ["Asia/Calcutta", "Mumbai, Delhi"],
      ["Asia/Dhaka", "Dhaka"],
      ["Asia/Bangkok", "Bangkok"],
      ["Asia/Jakarta", "Jakarta"],
      ["Asia/Singapore", "Singapore, Kuala Lumpur"],
      ["Asia/Hong_Kong", "Hong Kong"],
      ["Asia/Shanghai", "Shanghai, Beijing"],
      ["Asia/Manila", "Manila"],
      ["Asia/Seoul", "Seoul"],
      ["Asia/Tokyo", "Tokyo"],
      ["Australia/Perth", "Perth"],
      ["Australia/Brisbane", "Brisbane"],
      ["Australia/Sydney", "Sydney, Melbourne"],
      ["Pacific/Auckland", "Auckland"]
    ]
  ]
];
var LISTED = new Map([...UNITED_STATES, ...CANADA, ...MEXICO, ...ELSEWHERE.flatMap(([, rows]) => rows)]);

// src/lib/time.ts
function phoneZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  } catch {
    return "America/New_York";
  }
}
var zone = phoneZone();
var DAY_MS = 24 * 60 * 60 * 1e3;
function parseUtc(iso) {
  return new Date(iso);
}
var MATCH_LENGTH_MS = 2.5 * 60 * 60 * 1e3;

// src/lib/alertText.ts
var ALERT_LEAD_MINUTES = 15;
function notificationId(fixtureId) {
  let h = 0;
  for (const ch of fixtureId) h = h * 31 + ch.charCodeAt(0) >>> 0;
  return h % 2e9 + 1;
}
function alertTime(fixture) {
  return new Date(parseUtc(fixture.kickoffUtc).getTime() - ALERT_LEAD_MINUTES * 6e4);
}
function alertWords(fixture, subscribed) {
  const home = getTeam(fixture.homeTeamId);
  const away = getTeam(fixture.awayTeamId);
  const access2 = accessFor(fixture, subscribed);
  const where = access2.state === "unknown" ? "Check where to watch" : `On ${access2.where}`;
  return {
    title: `${home?.shortName ?? "Home"} vs ${away?.shortName ?? "Away"} in ${ALERT_LEAD_MINUTES} min`,
    body: `${getLeague(fixture.leagueId).name}. ${where}.`,
    matchup: `${home?.name ?? "Home"} vs ${away?.name ?? "Away"}`
  };
}

// src/lib/ics.ts
init_define_import_meta_env();

// src/native/external.ts
init_define_import_meta_env();
var import_browser = __toESM(require_plugin_cjs(), 1);
var import_filesystem = __toESM(require_plugin_cjs2(), 1);
var import_share = __toESM(require_plugin_cjs3(), 1);

// src/lib/site.ts
init_define_import_meta_env();

// src/native/platform.ts
init_define_import_meta_env();
var import_core = __toESM(require_index_cjs(), 1);
function isNative() {
  return import_core.Capacitor.isNativePlatform();
}

// src/lib/site.ts
var LIVE_SITE = "https://pitchside-multibrands1.vercel.app";
var chosen = (define_import_meta_env_default?.VITE_API_BASE ?? "").replace(/\/$/, "");
var API_ORIGIN = chosen || (isNative() ? LIVE_SITE : "");
var SITE_URL = chosen || (isNative() ? LIVE_SITE : typeof window !== "undefined" ? window.location.origin : "");

// src/lib/shareGame.ts
init_define_import_meta_env();
function gameShareUrl(fixture) {
  return `${SITE_URL}/game/${fixture.id}`;
}

// src/lib/ics.ts
var PRODID = "-//Pitchside//Week//EN";
var UID_DOMAIN = "pitchside.app";
function stamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
function escapeIcs(text) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
var bytes = new TextEncoder();
function fold(line) {
  const out = [];
  let part = "";
  let size = 0;
  for (const letter of line) {
    const n = bytes.encode(letter).length;
    if (size + n > 74) {
      out.push(part);
      part = " ";
      size = 1;
    }
    part += letter;
    size += n;
  }
  out.push(part);
  return out.join("\r\n");
}
var tongue2 = (d) => d.es ? " (Spanish)" : d.fr ? " (French)" : "";
function outletsLine(fixture) {
  const sure = destinationsForFixture(fixture, []).filter((d) => d.id !== "unknown" && !d.some);
  const access2 = accessFor(fixture, []);
  if (access2.state === "unknown") return whereLine(fixture, []);
  if (access2.state === "pending") return `Watch: ${access2.where}`;
  return `Watch: ${[...new Set(sure.map((d) => d.shortName + tongue2(d)))].slice(0, 4).join(", ")}`;
}
function whereLine(fixture, subscribed) {
  const access2 = accessFor(fixture, subscribed);
  if (access2.state === "unknown") return `Watch: ${currentBook().noListing.replace(/^N/, "n")}`;
  if (access2.state === "pending") return `Watch: ${access2.where}`;
  return `Watch: ${access2.destination.shortName}${tongue2(access2.destination)}`;
}
function fixtureToVevent(fixture, subscribed, now = /* @__PURE__ */ new Date(), live) {
  const home = getTeam(fixture.homeTeamId)?.name ?? fixture.homeTeamId;
  const away = getTeam(fixture.awayTeamId)?.name ?? fixture.awayTeamId;
  const league = getLeague(fixture.leagueId).shortName ?? fixture.leagueName;
  const start = parseUtc(fixture.kickoffUtc);
  const link = live ? `${live.site}/game/${fixture.id}` : SITE_URL ? gameShareUrl(fixture) : "";
  const description = [
    live ? outletsLine(fixture) : whereLine(fixture, subscribed),
    live ? "This calendar follows kickoff and channel changes by itself." : "Channels and kickoffs can change. Check before the game.",
    ...link ? [link] : []
  ].join("\n");
  const off = fixture.status === "postponed" ? `${fixture.statusDetail ?? "Postponed"}: ` : "";
  const noTime = fixture.statusDetail === "Time TBD";
  const lines = [
    "BEGIN:VEVENT",
    `UID:${fixture.id}@${UID_DOMAIN}`,
    `DTSTAMP:${stamp(now)}`,
    ...noTime ? [`DTSTART;VALUE=DATE:${stamp(start).slice(0, 8)}`] : [`DTSTART:${stamp(start)}`, "DURATION:PT2H"],
    `SUMMARY:${escapeIcs(`${off}${home} vs ${away} \xB7 ${league}${noTime ? " \xB7 time to be confirmed" : ""}`)}`,
    ...fixture.venue ? [`LOCATION:${escapeIcs(fixture.venue)}`] : [],
    `DESCRIPTION:${escapeIcs(description)}`,
    ...link ? [`URL:${link}`] : [],
    "TRANSP:TRANSPARENT",
    // a game on TV does not make anyone "busy" at work
    "END:VEVENT"
  ];
  return lines.map(fold).join("\r\n");
}
function buildIcs(fixtures, subscribed, name = "My Week", now = /* @__PURE__ */ new Date(), live) {
  const head = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(name)}`,
    ...live ? [`REFRESH-INTERVAL;VALUE=DURATION:PT${live.everyHours}H`, `X-PUBLISHED-TTL:PT${live.everyHours}H`] : []
  ];
  const body = fixtures.map((f) => fixtureToVevent(f, subscribed, now, live));
  return [...head.map(fold), ...body, "END:VCALENDAR", ""].join("\r\n");
}

// src/services/apiFootball.ts
init_define_import_meta_env();

// src/lib/storage.ts
init_define_import_meta_env();
var import_preferences = __toESM(require_plugin_cjs4(), 1);

// src/lib/text.ts
init_define_import_meta_env();
function countryName(name) {
  if (!name || /^(Guinea-Bissau|Timor-Leste)$/.test(name)) return name ?? "";
  const plain = name.replace(/-/g, " ").replace(/\bAnd\b/g, "and");
  return plain === "Congo DR" ? "DR Congo" : plain;
}

// src/services/apiFootball.ts
var AF = `${API_ORIGIN}/api/football`;
var LIVE = /* @__PURE__ */ new Set(["1H", "HT", "2H", "ET", "BT", "P", "INT", "LIVE", "SUSP"]);
var FINAL = /* @__PURE__ */ new Set(["FT", "AET", "PEN"]);
var SCHEDULED = /* @__PURE__ */ new Set(["TBD", "NS"]);
var OFF = /* @__PURE__ */ new Set(["PST", "CANC", "ABD", "AWD", "WO"]);
function statusOf(short) {
  if (LIVE.has(short)) return "live";
  if (FINAL.has(short)) return "final";
  if (OFF.has(short)) return "postponed";
  return SCHEDULED.has(short) ? "scheduled" : "scheduled";
}
function detailOf(short, elapsed, extra) {
  if (short === "HT") return "HT";
  if (short === "FT") return "FT";
  if (short === "AET") return "AET";
  if (short === "PEN") return "Pens";
  if (short === "PST") return "Postponed";
  if (short === "CANC") return "Cancelled";
  if (short === "ABD") return "Abandoned";
  if (short === "TBD") return "Time TBD";
  if (LIVE.has(short) && elapsed !== null) return extra ? `${elapsed}+${extra}'` : `${elapsed}'`;
  return void 0;
}
function shortCode(name, code) {
  const given = (code ?? "").trim().toUpperCase();
  return given ? given.slice(0, 4) : initials(name);
}
function teamFromProvider(ref, leagueId = "other") {
  const providerId = String(ref.id);
  const existing = teamByProviderId(providerId);
  const learned = existing && leagueId !== "other" && existing.leagueId !== leagueId;
  if (existing && !learned && (existing.country || !ref.country)) return existing;
  const mexican = leagueId === "femenil" || ref.country === "Mexico";
  const { name, women } = friendlyName(providerId, ref.name, mexican);
  registerTeams([
    {
      id: existing?.id ?? `t${providerId}`,
      name,
      shortName: shortCode(name, ref.code),
      leagueId,
      country: ref.country ?? "",
      stadium: ref.venue ?? "",
      badgeUrl: ref.logo ?? `https://media.api-sports.io/football/teams/${providerId}.png`,
      providerId,
      color: "#17643F",
      colorSecondary: "#FBF8F0",
      followable: true,
      women
    }
  ]);
  return teamByProviderId(providerId);
}
function mapFixture(f) {
  if (!f?.fixture?.id || !f.teams?.home?.id || !f.teams?.away?.id) return null;
  const league = leagueFromProvider(String(f.league.id), f.league.name, countryName(f.league.country), void 0, /^regular season/i.test(f.league.round ?? "") ? "League" : void 0);
  const leagueId = league.id;
  const own = isHomeLeague(leagueId) ? leagueId : "other";
  const home = teamFromProvider(f.teams.home, own);
  const away = teamFromProvider(f.teams.away, own);
  const short = f.fixture.status.short;
  const status = statusOf(short);
  const kickoffUtc = new Date(f.fixture.date).toISOString();
  return {
    id: String(f.fixture.id),
    leagueId,
    leagueName: getLeague(leagueId).name,
    kickoffUtc,
    venue: f.fixture.venue?.name ?? "",
    homeTeamId: home.id,
    awayTeamId: away.id,
    homeScore: f.goals.home,
    awayScore: f.goals.away,
    status,
    statusDetail: detailOf(short, f.fixture.status.elapsed, f.fixture.status.extra),
    liveMinute: status === "live" && f.fixture.status.elapsed !== null ? f.fixture.status.elapsed : void 0,
    liveMinuteAt: status === "live" ? (/* @__PURE__ */ new Date()).toISOString() : void 0,
    livePeriod: status === "live" ? short : void 0,
    season: String(f.league.season),
    round: f.league.round ?? void 0
  };
}
var EARLY_ROUND = /qualif|prelim|extra preliminary/i;
function isWanted(row, clubs) {
  return clubs.has(String(row.teams.home.id)) || clubs.has(String(row.teams.away.id)) || !EARLY_ROUND.test(row.league.round ?? "");
}
var NEXT_TTL_MS = 12 * 60 * 60 * 1e3;
var SEASONS_TTL_MS = 24 * 60 * 60 * 1e3;

// src/services/broadcasts.ts
init_define_import_meta_env();
var SLUGS = {
  epl: "eng.1",
  laliga: "esp.1",
  seriea: "ita.1",
  bundesliga: "ger.1",
  ligue1: "fra.1",
  mls: "usa.1",
  eredivisie: "ned.1",
  primeira: "por.1",
  ucl: "uefa.champions",
  uel: "uefa.europa",
  uecl: "uefa.europa.conf",
  uefasupercup: "uefa.super_cup",
  eflcup: "eng.league_cup",
  facup: "eng.fa",
  communityshield: "eng.charity",
  copadelrey: "esp.copa_del_rey",
  supercopa: "esp.super_cup",
  coppaitalia: "ita.coppa_italia",
  supercoppa: "ita.super_cup",
  dfbpokal: "ger.dfb_pokal",
  leaguescup: "concacaf.leagues.cup",
  usopencup: "usa.open",
  ligamx: "mex.1",
  brasileirao: "bra.1",
  argprimera: "arg.1",
  spfl: "sco.1",
  superlig: "tur.1",
  saudipro: "ksa.1",
  worldcup: "fifa.world",
  euros: "uefa.euro",
  copaamerica: "conmebol.america",
  goldcup: "concacaf.gold",
  uefanations: "uefa.nations",
  concacafnations: "concacaf.nations.league",
  clubworldcup: "fifa.cwc",
  libertadores: "conmebol.libertadores",
  concacafcc: "concacaf.champions",
  wcqconcacaf: "fifa.worldq.concacaf",
  wcqconmebol: "fifa.worldq.conmebol",
  wcquefa: "fifa.worldq.uefa",
  championship: "eng.2",
  sudamericana: "conmebol.sudamericana",
  asiancup: "afc.asian.cup",
  afcon: "caf.nations",
  nwsl: "usa.nwsl",
  wsl: "eng.w.1",
  uwcl: "uefa.wchampions",
  wwc: "fifa.wwc",
  ligaf: "esp.w.1",
  femenil: "mex.w.1",
  wusl: "usa.w.usl.1",
  wcc: "concacaf.w.champions_cup",
  // Followed through "All leagues", so known by the data source's number.
  l41: "eng.3",
  l42: "eng.4",
  l64: "fra.w.1",
  l73: "bra.copa_do_brazil",
  l79: "ger.2",
  l136: "ita.2",
  l141: "esp.2",
  l188: "aus.1",
  l190: "aus.w.1",
  l541: "conmebol.recopa",
  l697: "eng.w.league_cup",
  l698: "eng.w.fa",
  l743: "uefa.weuro",
  l927: "concacaf.womens.championship",
  l1040: "uefa.w.nations",
  l1057: "concacaf.w.gold",
  l1168: "fifa.intercontinental_cup",
  l1191: "uefa.w.europa",
  l1217: "fifa.w.champions_cup"
};
function listingSlugs(fixture) {
  const known = SLUGS[fixture.leagueId];
  if (known) return [known];
  const name = fixture.leagueName.toLowerCase();
  if (/^friendlies women/.test(name)) return ["fifa.friendly.w", "fifa.shebelieves"];
  if (/women/.test(name)) return [];
  if (/^friendlies clubs|^club friendl/.test(name)) return ["club.friendly"];
  if (/^friendl/.test(name)) return ["fifa.friendly"];
  return [];
}
var ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
function easternDay(iso) {
  return ET_DAY.format(new Date(iso)).replace(/-/g, "");
}
var NOISE = /* @__PURE__ */ new Set(["fc", "cf", "afc", "sc", "ac", "as", "cd", "ud", "sd", "rc", "rcd", "ca", "club", "de", "la", "el", "the", "and", "of", "fk", "sk", "bk", "if", "sv", "vfl", "vfb", "tsg", "ssc", "us", "calcio"]);
var ALIAS = {
  man: "manchester",
  utd: "united",
  spurs: "tottenham",
  wolves: "wolverhampton",
  internazionale: "inter",
  munchen: "munich",
  koln: "cologne",
  psg: "paris",
  st: "saint",
  lafc: "los",
  nycfc: "york",
  usa: "united"
};
function nameWords(name) {
  return name.normalize("NFD").replace(new RegExp("\\p{Mn}", "gu"), "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !NOISE.has(w) && w !== "women" && w !== "femenil" && !/^\d+$/.test(w)).map((w) => ALIAS[w] ?? w);
}
function nameScore(a, b) {
  const wa = nameWords(a);
  const wb = nameWords(b);
  if (!wa.length || !wb.length) return 0;
  const set = new Set(wb);
  const hits = wa.filter((w) => set.has(w)).length;
  return hits / Math.min(wa.length, wb.length);
}
var CLOSE_MS = 20 * 60 * 1e3;
function matchListings(fixtures, events) {
  const out = /* @__PURE__ */ new Map();
  const takenEvents = /* @__PURE__ */ new Set();
  const teamName = (id) => getTeam(id)?.name ?? id;
  const pairs = [];
  for (const fixture of fixtures) {
    const kick = new Date(fixture.kickoffUtc).getTime();
    events.forEach((ev, index) => {
      if (Math.abs(new Date(ev.date).getTime() - kick) > CLOSE_MS) return;
      const best = (ours, theirs, short) => Math.max(nameScore(ours, theirs), short ? nameScore(ours, short) : 0);
      const home = best(teamName(fixture.homeTeamId), ev.home, ev.homeShort);
      const away = best(teamName(fixture.awayTeamId), ev.away, ev.awayShort);
      pairs.push({ fixture, index, score: home >= 0.5 && away >= 0.5 ? home + away : 0 });
    });
  }
  pairs.sort((a, b) => b.score - a.score);
  for (const p of pairs) {
    if (p.score < 1.5 || out.has(p.fixture.id) || takenEvents.has(p.index)) continue;
    out.set(p.fixture.id, events[p.index]);
    takenEvents.add(p.index);
  }
  for (const fixture of fixtures) {
    if (out.has(fixture.id)) continue;
    const kick = new Date(fixture.kickoffUtc).getTime();
    const near = (t) => Math.abs(new Date(t).getTime() - kick) <= CLOSE_MS;
    const freeEvents = events.map((ev, index) => ({ ev, index })).filter((x) => !takenEvents.has(x.index) && near(x.ev.date));
    const freeFixtures = fixtures.filter((f) => !out.has(f.id) && near(f.kickoffUtc));
    if (freeEvents.length === 1 && freeFixtures.length === 1) {
      out.set(fixture.id, freeEvents[0].ev);
      takenEvents.add(freeEvents[0].index);
    }
  }
  return out;
}
var AT_ESPN = /* @__PURE__ */ new Set(["espn-plus", "espn-unlimited", "espn", "espn2", "espn-deportes", "abc"]);
function broadcastsFromNames(names, by, checked, gameId) {
  const out = [];
  for (const n of names) {
    const b = broadcastFromListing(n);
    if (!b) continue;
    if (out.some((x) => x.id === b.id && x.name === b.name)) continue;
    const page = gameId && AT_ESPN.has(b.id) ? { page: `https://www.espn.com/soccer/match/_/gameId/${gameId}` } : {};
    out.push({ ...b, ...page, ...by ? { by, checked } : {} });
  }
  return out;
}
var FRESH_MS = 20 * 60 * 1e3;
var KEEP_MS = 10 * 24 * 60 * 60 * 1e3;
function groupByDay(fixtures) {
  const groups = /* @__PURE__ */ new Map();
  for (const fixture of fixtures) {
    if (fixture.status === "postponed") continue;
    const day = easternDay(fixture.kickoffUtc);
    for (const slug of listingSlugs(fixture)) {
      const key = `${slug}|${day}`;
      const g = groups.get(key) ?? { slug, day, fixtures: [] };
      g.fixtures.push(fixture);
      groups.set(key, g);
    }
  }
  return groups;
}
function resolve(groups, cache) {
  const out = {};
  for (const [key, g] of groups) {
    const entry = cache[key];
    if (!entry) continue;
    for (const [fixtureId, ev] of matchListings(g.fixtures, entry.events)) {
      const list = broadcastsFromNames(ev.names, ev.by, ev.checked, /^\d+$/.test(ev.id ?? "") ? ev.id : void 0);
      if (list.length) out[fixtureId] = list;
    }
  }
  return out;
}
function listingsNeeded(fixtures) {
  const groups = groupByDay(fixtures);
  return {
    days: [...groups.values()].map(({ slug, day }) => ({ slug, day })),
    read: (events) => resolve(groups, Object.fromEntries(Object.entries(events).map(([key, list]) => [key, { at: "", events: list }])))
  };
}
function attachBroadcasts(fixtures, tv) {
  let changed = false;
  const next = fixtures.map((f) => {
    const list = tv[f.id];
    if (!list) return f;
    changed = true;
    return { ...f, broadcasts: list };
  });
  return changed ? next : fixtures;
}

// src/server/calendar.ts
var DAY_MS2 = 24 * 60 * 60 * 1e3;
var LISTED_AHEAD_MS = 14 * DAY_MS2;
var LISTED_BEHIND_MS = 3 * DAY_MS2;
function gamesOf(rows, clubs) {
  const mine = new Set(clubs);
  const byId3 = /* @__PURE__ */ new Map();
  for (const row of rows) {
    const game = isWanted(row, mine) ? mapFixture(row) : null;
    if (game) byId3.set(game.id, game);
  }
  return [...byId3.values()].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id));
}
function planCalendar(rows, clubs, country, now = /* @__PURE__ */ new Date()) {
  setCountry(country);
  const games = gamesOf(rows, clubs);
  const near = games.filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime();
    return away < LISTED_AHEAD_MS && away > -LISTED_BEHIND_MS;
  });
  const wanted = country === "us" ? listingsNeeded(near) : { days: [], read: () => ({}) };
  return {
    games: games.length,
    listings: wanted.days,
    write: (listings, site, everyHours) => {
      setCountry(country);
      return buildIcs(attachBroadcasts(games, wanted.read(listings)), [], "Pitchside", now, { site, everyHours });
    }
  };
}
var ALERTS_AHEAD_MS = 14 * DAY_MS2;
function planKickoffs(rows, clubs, country, now = /* @__PURE__ */ new Date()) {
  setCountry(country);
  const games = gamesOf(rows, clubs).filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime();
    return away > 0 && away < ALERTS_AHEAD_MS && (g.status === "scheduled" || g.status === "postponed");
  });
  const wanted = country === "us" ? listingsNeeded(games) : { days: [], read: () => ({}) };
  return {
    listings: wanted.days,
    write: (listings) => {
      setCountry(country);
      return attachBroadcasts(games, wanted.read(listings)).map((g) => ({
        id: g.id,
        note: notificationId(g.id),
        at: alertTime(g).toISOString(),
        kickoff: g.kickoffUtc,
        ...alertWords(g, []),
        // A day without an hour has nothing to ring for yet.
        off: g.status === "postponed" || g.statusDetail === "Time TBD"
      }));
    }
  };
}
export {
  isCountry,
  planCalendar,
  planKickoffs
};
